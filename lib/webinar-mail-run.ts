/**
 * Gửi email tự động cho người đăng ký webinar (nội dung + thời điểm: lib/webinar-mail.ts). Chỉ máy chủ dùng.
 * Không bao giờ gửi trùng: GIÀNH QUYỀN trước (INSERT vào webinar_messages, UNIQUE theo người + loại thư) → gửi → ghi kết quả.
 * Gửi lỗi được thử lại tối đa 3 lần, cách nhau ≥ 10 phút. Mỗi thư ghi vào nhật ký của người đăng ký.
 * Hộp thư gửi: hộp thư mặc định của CRM (Nhắc gia hạn → Hộp thư gửi) hoặc hộp thư cPanel (DANAVA_SMTP_*).
 * Chạy khi: (1) ngay sau khi có người đăng ký, (2) cron cPanel gọi /api/cron/webinar-mail/ mỗi 10 phút,
 * (3) bộ hẹn giờ trong tiến trình web mỗi 5 phút (dự phòng khi chưa cài cron). Cài đặt "mail" tắt → không gửi gì.
 * Từng loại thư bật/tắt riêng: cài đặt 'mail-kinds' (JSON, không cần migration) — mailKinds() / setMailKind().
 * Nhắc 10 phút: cửa sổ gửi là 20 phút cuối trước giờ bắt đầu → cron 10 phút luôn có ít nhất 1 lượt rơi vào.
 * Hỏi thăm 7 ngày: bỏ qua người đã thành khách trong CRM (bước "Đã chốt" trở đi, theo crm_id của lượt đăng ký).
 */
import { logAction } from './database.ts';
import { sendWith } from './crm-mail.ts';
import { senderFor, type Sender } from './crm-mailbox-db.ts';
import { getCustomer } from './crm-db.ts';
import { CRM_STAGE, stageOf } from './crm.ts';
import { MAIL_KIND, MAIL_KINDS, composeWebinarMail, dueMails, parseMailKinds, type MailKind } from './webinar-mail.ts';
import { getWebinarById, newId, setWebinarSetting, sql, webinarSettingValue, webinarSettings } from './webinar-db.ts';
import { REG_STATUS, type RegStatus, type SessionStatus, type Webinar } from './webinar.ts';

const H = 3600_000, D = 24 * H;
const MAX_PER_RUN = 80;
const RETRY_AFTER = 10 * 60_000;
const SYSTEM = { id: 'system', name: 'Hệ thống' };

export type MailRun = { at: number; sent: number; failed: number; error?: string };

type Row = { id: string; code: string; name: string; email: string; status: string; created_at: number; webinar_id: string; starts_at: number; ends_at: number; s_status: string; meet_url: string | null; crm_id?: string | null };

/** Loại thư nào đang bật (cài đặt 'mail-kinds'; chưa chỉnh → MAIL_KIND_DEFAULT). */
export async function mailKinds(): Promise<Record<MailKind, boolean>> {
  return parseMailKinds(await webinarSettingValue('mail-kinds'));
}

/** Bật/tắt một loại thư. Ghi thẳng bảng webinar_settings (khoá 'mail-kinds'), không cần migration. */
export async function setMailKind(kind: MailKind, on: boolean, by = ''): Promise<Record<MailKind, boolean>> {
  const next = { ...(await mailKinds()), [kind]: on };
  const s = await sql();
  const up = s.kind === 'mysql' ? 'ON DUPLICATE KEY UPDATE value=VALUES(value), updated_at=VALUES(updated_at), updated_by=VALUES(updated_by)' : 'ON CONFLICT(name) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at, updated_by=excluded.updated_by';
  await s.run(`INSERT INTO webinar_settings(name, value, updated_at, updated_by) VALUES(?,?,?,?) ${up}`, ['mail-kinds', JSON.stringify(next), Date.now(), by.slice(0, 150)]);
  return next;
}

/** Người đăng ký đã thành khách trong CRM (bước "Đã chốt" trở đi) → không gửi thư hỏi thăm 7 ngày. Lỗi đọc CRM → coi như chưa (không chặn). */
async function becameCustomer(crmId: string | null | undefined): Promise<boolean> {
  if (!crmId) return false;
  try { const c = await getCustomer(crmId); return !!c && CRM_STAGE[stageOf(c)].phase !== 'truoc'; } catch { return false; }
}

const siteOrigin = () => { try { return new URL(process.env.SITE_URL || 'https://danava.com.vn').origin; } catch { return 'https://danava.com.vn'; } };

/** Giành quyền gửi một thư. true = được gửi (đã đánh dấu 'sending'). */
async function claim(regId: string, kind: MailKind, now: number): Promise<boolean> {
  const s = await sql();
  try {
    await s.run("INSERT INTO webinar_messages(id, registration_id, kind, channel, status, attempts, created_at, updated_at) VALUES(?,?,?,'email','sending',1,?,?)", [newId('wm'), regId, kind, now, now]);
    return true;
  } catch (e) {
    if (!/duplicate|unique|ER_DUP_ENTRY|constraint failed/i.test(e instanceof Error ? e.message : String(e))) throw e;
  }
  // Đã có: chỉ thử lại thư lỗi (hoặc kẹt 'sending' quá 15 phút do tiến trình chết giữa chừng), tối đa 3 lần
  return s.tx(async t => {
    const m = await t.get<{ id: string; status: string; attempts: number; updated_at: number }>(
      `SELECT id, status, attempts, updated_at FROM webinar_messages WHERE registration_id=? AND kind=? AND channel='email' ${t.kind === 'mysql' ? 'FOR UPDATE' : ''}`, [regId, kind]);
    if (!m || Number(m.attempts) >= 3) return false;
    const stale = m.status === 'failed' ? now - Number(m.updated_at) >= RETRY_AFTER : m.status === 'sending' && now - Number(m.updated_at) >= 15 * 60_000;
    if (!stale) return false;
    await t.run("UPDATE webinar_messages SET status='sending', attempts=attempts+1, updated_at=? WHERE id=?", [now, m.id]);
    return true;
  });
}

async function finish(regId: string, kind: MailKind, error: string, to: string, now: number) {
  const s = await sql();
  await s.run("UPDATE webinar_messages SET status=?, error=?, updated_at=? WHERE registration_id=? AND kind=? AND channel='email'", [error ? 'failed' : 'sent', error ? error.slice(0, 300) : null, now, regId, kind]);
  await s.run('INSERT INTO webinar_registration_activities(id, registration_id, kind, text, actor, created_at) VALUES(?,?,?,?,?,?)',
    [newId('wa'), regId, 'mail', error ? `${MAIL_KIND[kind]} tới ${to} KHÔNG gửi được: ${error}` : `Đã gửi ${MAIL_KIND[kind].toLowerCase()} tới ${to}`, 'Hệ thống', now]);
}

async function sendKind(sender: Sender, w: Webinar, r: Row, kind: MailKind): Promise<string> {
  const c = w.content;
  const mail = composeWebinarMail(kind, {
    name: r.name, code: r.code, title: c.title, format: c.format, startsAt: Number(r.starts_at), endsAt: Number(r.ends_at),
    pageUrl: `${siteOrigin()}/webinar/${w.slug}/`, meetUrl: r.meet_url || '', recordingUrl: c.recordingUrl, documents: c.documents,
    waitlist: r.status === 'waitlist', brand: { name: sender.brand.name, phone: sender.brand.phone, email: sender.brand.email }
  });
  return sendWith(sender.smtp, { to: r.email, ...mail });
}

let running: Promise<MailRun> | null = null;

/** Chạy một lượt: mọi thư đang tới hạn (hoặc chỉ của một người: regId). Hai lần gọi cùng lúc dùng chung một lượt. */
export function runWebinarMail(opts: { regId?: string; now?: number } = {}): Promise<MailRun> {
  if (running) return opts.regId ? running.then(() => runWebinarMail(opts)) : running;
  running = (async (): Promise<MailRun> => {
    const now = opts.now ?? Date.now();
    const out: MailRun = { at: now, sent: 0, failed: 0 };
    if (!(await webinarSettings()).mail) return { ...out, error: 'Chưa bật gửi email tự động.' };
    const sender = await senderFor('');
    if (typeof sender === 'string') return { ...out, error: sender };
    const enabled = await mailKinds();
    const off = new Set(MAIL_KINDS.filter(k => !enabled[k]));
    const s = await sql();
    const rows = await s.all<Row>(
      `SELECT r.id, r.code, r.name, r.email, r.status, r.created_at, r.webinar_id, r.crm_id, s.starts_at, s.ends_at, s.status AS s_status, s.meet_url
       FROM webinar_registrations r JOIN webinar_sessions s ON s.id=r.session_id
       WHERE r.email IS NOT NULL AND r.email<>'' AND s.starts_at>=? AND (s.starts_at<=? OR r.created_at>=?) ${opts.regId ? 'AND r.id=?' : ''} ORDER BY s.starts_at LIMIT 2000`,
      // buổi trong 10 ngày qua → 2 ngày tới (nhắc lịch, cảm ơn, hỏi thăm 7 ngày) + mọi người mới đăng ký 3 ngày gần đây (xác nhận, kể cả buổi xa)
      [now - 10 * D, now + 2 * D, now - 3 * D, ...(opts.regId ? [opts.regId] : [])]);
    if (!rows.length) return out;
    const msgs = await s.all<{ registration_id: string; kind: string; status: string; attempts: number; updated_at: number }>(
      `SELECT registration_id, kind, status, attempts, updated_at FROM webinar_messages WHERE channel='email' AND created_at>=?`, [now - 15 * D]);
    const done = new Set(msgs.filter(m => m.status === 'sent' || Number(m.attempts) >= 3).map(m => `${m.registration_id}|${m.kind}`));
    const sentAt = new Map<string, Partial<Record<MailKind, number>>>();
    for (const m of msgs) if (m.status === 'sent' && m.kind in MAIL_KIND) sentAt.set(m.registration_id, { ...sentAt.get(m.registration_id), [m.kind]: Number(m.updated_at) });
    const webinars = new Map<string, Webinar | null>();
    for (const r of rows) {
      if (out.sent + out.failed >= MAX_PER_RUN) break;
      if (!webinars.has(r.webinar_id)) webinars.set(r.webinar_id, await getWebinarById(r.webinar_id));
      const w = webinars.get(r.webinar_id);
      if (!w) continue;
      const status = (r.status in REG_STATUS ? r.status : 'registered') as RegStatus;
      const kinds = dueMails({
        email: r.email, status, createdAt: Number(r.created_at), startsAt: Number(r.starts_at), endsAt: Number(r.ends_at),
        sessionStatus: r.s_status as SessionStatus, hasReplay: !!(w.content.recordingUrl || w.content.documents.length), sentAt: sentAt.get(r.id)
      }, now, off).filter(k => !off.has(k) && !done.has(`${r.id}|${k}`));
      for (const kind of kinds) {
        if (kind === 'day-7' && await becameCustomer(r.crm_id)) continue;
        if (!(await claim(r.id, kind, now))) continue;
        const error = await sendKind(sender, w, r, kind);
        await finish(r.id, kind, error, r.email, now);
        if (error) { out.failed++; out.error = error; } else out.sent++;
      }
    }
    return out;
  })().then(async r => {
    // Lưu lượt chạy gần nhất (để admin xem); nhật ký thao tác chỉ ghi số lượng, không ghi email
    if (r.sent || r.failed || !opts.regId) await setWebinarSetting('mail-run', JSON.stringify(r)).catch(() => {});
    if (r.sent || r.failed) await logAction(SYSTEM, 'webinar-email', `${r.sent} email`, JSON.stringify({ sent: r.sent, failed: r.failed })).catch(() => {});
    return r;
  }).finally(() => { running = null; });
  return running;
}

export async function lastMailRun(): Promise<MailRun | null> {
  try { const v = JSON.parse(await webinarSettingValue('mail-run')); return v && typeof v.at === 'number' ? v : null; } catch { return null; }
}

/** Gửi thử một thư mẫu tới địa chỉ admin nhập (không ghi vào người đăng ký nào). */
export async function sendTestMail(to: string, kind: MailKind, w: Webinar): Promise<string> {
  const sender = await senderFor('');
  if (typeof sender === 'string') return sender;
  const start = Date.now() + 2 * D;
  return sendKind(sender, w, { id: '', code: 'WB-THUTHU', name: 'Bạn', email: to, status: 'registered', created_at: Date.now(), webinar_id: w.id, starts_at: start, ends_at: start + w.content.durationMin * 60_000, s_status: 'open', meet_url: null }, kind);
}

/** Số thư 30 ngày gần đây theo loại và trạng thái (không có dữ liệu cá nhân). */
export async function mailCounts(now = Date.now()) {
  const rows = await (await sql()).all<{ kind: string; status: string; n: number }>(
    "SELECT kind, status, COUNT(*) AS n FROM webinar_messages WHERE channel='email' AND created_at>=? GROUP BY kind, status", [now - 30 * D]);
  return rows.map(r => ({ kind: r.kind, status: r.status, n: Number(r.n) }));
}

type G = { __danavaWebinarMail?: ReturnType<typeof setInterval> };
/** Bộ hẹn giờ trong tiến trình web (mỗi 5 phút). Gọi nhiều lần cũng chỉ tạo một. */
export function ensureMailTimer() {
  const g = globalThis as G;
  if (g.__danavaWebinarMail || process.env.NODE_ENV === 'test') return;
  g.__danavaWebinarMail = setInterval(() => { runWebinarMail().catch(e => console.error('[webinar-mail]', e instanceof Error ? e.message : 'lỗi')); }, 5 * 60_000);
  g.__danavaWebinarMail.unref?.();
}
