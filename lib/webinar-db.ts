/**
 * Lưu trữ phân hệ DANAVA WEBINAR (bảng ở lib/webinar-tables.ts, migration 16 + 17).
 * - Webinar đầu tiên (DANAVA Studio) được tạo một lần khi bảng còn trống (cờ `seeded`); xoá sau này sẽ không tự tạo lại.
 * - Buổi định kỳ tạo dần theo lịch của webinar; buổi đã huỷ / đã dời giờ (slot_at = giờ gốc) không bị tạo lại.
 * - Đăng ký trong một transaction có khoá dòng buổi (MySQL: SELECT … FOR UPDATE; SQLite: BEGIN IMMEDIATE):
 *   đếm suất và ghi trong cùng giao dịch → nhiều người bấm cùng lúc cũng không vượt sức chứa.
 * - Phần quản trị (danh sách, sửa, lịch, người đăng ký, số liệu) dùng ở app/api/admin/webinar/*.
 */
import { randomBytes } from 'node:crypto';
import { db, saveLead, type Sql } from './database.ts';
import { getCustomer, updateCustomer, upsertFromLead } from './crm-db.ts';
import { CRM_LIMITS, newSubId, stageOf } from './crm.ts';
import { WEBINAR_MAIL_TABLE, WEBINAR_TABLES } from './webinar-tables.ts';
import {
  HOLDS_SEAT, REG_STATUS, STUDIO_WEBINAR, STUDIO_WEBINAR_SLUG, WEBINAR_STATUS, isLive, normalizeWebinar, recurringStarts, regCode, sourceLabel, vnDate, vnRange,
  type RegExtra, type RegInput, type RegStatus, type SessionStatus, type Webinar, type WebinarContent, type WebinarSession, type WebinarStatus
} from './webinar.ts';

let ready = false;
export async function sql(): Promise<Sql> {
  const s = await db();
  if (!ready) {
    // Migration 16/17 đã tạo bảng; chạy lại CREATE IF NOT EXISTS phòng khi database cũ chưa chạy migration
    for (const q of s.kind === 'mysql' ? [...WEBINAR_TABLES.mysql, ...WEBINAR_MAIL_TABLE.mysql] : [...WEBINAR_TABLES.sqlite, ...WEBINAR_MAIL_TABLE.sqlite]) { try { await s.run(q); } catch { /* đã có */ } }
    ready = true;
  }
  return s;
}
export const newId = (p: string) => `${p}_${randomBytes(8).toString('hex')}`;
const HOLD_SQL = HOLDS_SEAT.map(x => `'${x}'`).join(',');
const isDup = (e: unknown) => /duplicate|unique|ER_DUP_ENTRY|constraint failed/i.test(e instanceof Error ? e.message : String(e));
const parse = <T>(s: string | null | undefined, def: T): T => { try { return s ? JSON.parse(s) as T : def; } catch { return def; } };

/* ───────────── Cài đặt ───────────── */

/** mail: tự gửi email xác nhận / nhắc lịch / cảm ơn (lib/webinar-mail-run.ts), mặc định TẮT */
export type WebinarSettings = { enabled: boolean; home: boolean; mail: boolean };
const DEFAULT_SETTINGS: WebinarSettings = { enabled: true, home: true, mail: false };
let cached: { at: number; v: WebinarSettings } | null = null;

/**
 * Phân hệ mặc định BẬT (chủ website yêu cầu 23/12/2026). Admin tắt ở tab Cài đặt → lưu '0', giữ nguyên qua các lần cập nhật.
 * Khi tắt: trang trả 404, menu và khối trang chủ ẩn (quản trị vẫn xem trước được). Lỗi database → coi như tắt.
 */
export async function webinarSettings(): Promise<WebinarSettings> {
  if (cached && Date.now() - cached.at < 15_000) return cached.v;
  try {
    const rows = await (await sql()).all<{ name: string; value: string }>("SELECT name, value FROM webinar_settings WHERE name IN ('enabled','home','mail')");
    const m = Object.fromEntries(rows.map(r => [r.name, r.value]));
    const v = { enabled: m.enabled ? m.enabled === '1' : DEFAULT_SETTINGS.enabled, home: m.home ? m.home === '1' : DEFAULT_SETTINGS.home, mail: m.mail === '1' };
    cached = { at: Date.now(), v };
    return v;
  } catch { return { ...DEFAULT_SETTINGS, enabled: false }; }
}
export async function setWebinarSetting(name: 'enabled' | 'home' | 'seeded' | 'mail' | 'mail-run', value: string, by = '') {
  const s = await sql();
  const up = s.kind === 'mysql' ? 'ON DUPLICATE KEY UPDATE value=VALUES(value), updated_at=VALUES(updated_at), updated_by=VALUES(updated_by)' : 'ON CONFLICT(name) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at, updated_by=excluded.updated_by';
  await s.run(`INSERT INTO webinar_settings(name, value, updated_at, updated_by) VALUES(?,?,?,?) ${up}`, [name, value, Date.now(), by]);
  cached = null;
}

/** Giá trị thô của một cài đặt (vd. 'mail-run': JSON lần chạy email gần nhất). */
export async function webinarSettingValue(name: string): Promise<string> {
  try { return (await (await sql()).get<{ value: string }>('SELECT value FROM webinar_settings WHERE name=?', [name]))?.value || ''; } catch { return ''; }
}

/* ───────────── Webinar ───────────── */

type WRow = { id: string; slug: string; status: string; publish_at: number | null; json: string; updated_at: number; updated_by: string | null };
const W_COLS = 'id, slug, status, publish_at, json, updated_at, updated_by';
const toWebinar = (r: WRow, now = Date.now()): Webinar => {
  const status = (r.status in WEBINAR_STATUS ? r.status : 'draft') as WebinarStatus;
  const publishAt = Number(r.publish_at) || 0;
  return { id: r.id, slug: r.slug, status, publishAt, live: isLive(status, publishAt, now), content: normalizeWebinar(parse(r.json, {})), updatedAt: Number(r.updated_at), updatedBy: r.updated_by || '' };
};

async function ensureSeed(s: Sql) {
  const seeded = await s.get<{ value: string }>("SELECT value FROM webinar_settings WHERE name='seeded'");
  if (seeded) return;
  const now = Date.now();
  try {
    await s.run('INSERT INTO webinars(id, slug, status, json, created_at, updated_at, updated_by) VALUES(?,?,?,?,?,?,?)',
      [newId('wb'), STUDIO_WEBINAR_SLUG, 'published', JSON.stringify(STUDIO_WEBINAR), now, now, 'Hệ thống']);
  } catch (e) { if (!isDup(e)) throw e; }
  await setWebinarSetting('seeded', '1', 'Hệ thống');
}

/** Mặc định: chỉ webinar đang hiện cho khách. all: mọi webinar (quản trị). */
export async function listWebinars(opts: { all?: boolean } = {}): Promise<Webinar[]> {
  const s = await sql();
  await ensureSeed(s);
  const rows = await s.all<WRow>(`SELECT ${W_COLS} FROM webinars ${opts.all ? '' : "WHERE status IN ('published','scheduled')"} ORDER BY updated_at DESC LIMIT 300`);
  const list = rows.map(r => toWebinar(r));
  return opts.all ? list : list.filter(w => w.live);
}

export async function getWebinar(slug: string, opts: { preview?: boolean } = {}): Promise<Webinar | null> {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  const s = await sql();
  await ensureSeed(s);
  const r = await s.get<WRow>(`SELECT ${W_COLS} FROM webinars WHERE slug=?`, [slug]);
  if (!r) return null;
  const w = toWebinar(r);
  return w.live || opts.preview ? w : null;
}

export async function getWebinarById(id: string): Promise<Webinar | null> {
  const r = await (await sql()).get<WRow>(`SELECT ${W_COLS} FROM webinars WHERE id=?`, [id]);
  return r ? toWebinar(r) : null;
}

export async function createWebinar(content: WebinarContent, slug: string, by: string): Promise<Webinar | 'slug'> {
  const s = await sql();
  const id = newId('wb'), now = Date.now();
  try {
    await s.run('INSERT INTO webinars(id, slug, status, json, created_at, updated_at, updated_by) VALUES(?,?,?,?,?,?,?)', [id, slug, 'draft', JSON.stringify(content), now, now, by]);
  } catch (e) { if (isDup(e)) return 'slug'; throw e; }
  return (await getWebinarById(id))!;
}

export type WebinarPatch = { content: WebinarContent; slug: string; status: WebinarStatus; publishAt: number };
/** base: updated_at lúc mở để sửa — người khác vừa lưu thì báo 'conflict', không ghi đè */
export async function updateWebinar(id: string, p: WebinarPatch, by: string, base: number): Promise<Webinar | 'conflict' | 'slug' | null> {
  const s = await sql();
  const cur = await s.get<{ updated_at: number }>('SELECT updated_at FROM webinars WHERE id=?', [id]);
  if (!cur) return null;
  if (Number(cur.updated_at) !== base) return 'conflict';
  const now = Math.max(Date.now(), base + 1);
  try {
    await s.run('UPDATE webinars SET slug=?, status=?, publish_at=?, json=?, updated_at=?, updated_by=? WHERE id=? AND updated_at=?',
      [p.slug, p.status, p.status === 'scheduled' ? p.publishAt : null, JSON.stringify(p.content), now, by, id, base]);
  } catch (e) { if (isDup(e)) return 'slug'; throw e; }
  const w = await getWebinarById(id);
  if (w && w.updatedAt !== now) return 'conflict';
  lastEnsure.delete(id);
  return w;
}

export async function duplicateWebinar(id: string, by: string): Promise<Webinar | null> {
  const w = await getWebinarById(id);
  if (!w) return null;
  const content = { ...w.content, title: `${w.content.title} (bản sao)`.slice(0, 150), featured: false };
  for (let i = 1; i < 30; i++) {
    const r = await createWebinar(content, `${w.slug}-ban-sao${i > 1 ? `-${i}` : ''}`.slice(0, 120), by);
    if (r !== 'slug') return r;
  }
  return null;
}

/** Chỉ xoá được webinar chưa có người đăng ký (dữ liệu khách không mất theo) */
export async function deleteWebinar(id: string): Promise<'has-reg' | boolean> {
  const s = await sql();
  const n = Number((await s.get<{ n: number }>('SELECT COUNT(*) AS n FROM webinar_registrations WHERE webinar_id=?', [id]))?.n || 0);
  if (n) return 'has-reg';
  return s.tx(async t => {
    if (!await t.get('SELECT id FROM webinars WHERE id=?', [id])) return false;
    await t.run('DELETE FROM webinar_sessions WHERE webinar_id=?', [id]);
    await t.run('DELETE FROM webinars WHERE id=?', [id]);
    return true;
  });
}

/* ───────────── Buổi ───────────── */

const lastEnsure = new Map<string, number>();
/** Tạo các buổi định kỳ còn thiếu (tối đa 5 phút / lần / webinar). Giờ gốc đã có buổi (kể cả đã huỷ / đã dời) thì bỏ qua. */
export async function ensureSessions(w: Webinar, now = Date.now(), force = false): Promise<number> {
  if (!w.content.recurring) return 0;
  if (!force && now - (lastEnsure.get(w.id) || 0) < 5 * 60_000) return 0;
  lastEnsure.set(w.id, now);
  const slots = recurringStarts(w.content.schedule, now);
  if (!slots.length) return 0;
  const s = await sql();
  const taken = new Set<number>();
  for (const r of await s.all<{ starts_at: number; slot_at: number | null }>('SELECT starts_at, slot_at FROM webinar_sessions WHERE webinar_id=? AND (starts_at>=? OR slot_at>=?)', [w.id, slots[0].startsAt, slots[0].startsAt])) {
    taken.add(Number(r.starts_at)); if (r.slot_at) taken.add(Number(r.slot_at));
  }
  const ignore = s.kind === 'mysql' ? 'INSERT IGNORE' : 'INSERT OR IGNORE';
  let added = 0;
  for (const x of slots) {
    if (taken.has(x.startsAt)) continue;
    await s.run(`${ignore} INTO webinar_sessions(id, webinar_id, starts_at, ends_at, capacity, status, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?)`,
      [newId('ws'), w.id, x.startsAt, x.endsAt, w.content.schedule.capacity, 'open', now, now]);
    added++;
  }
  return added;
}

type SRow = { id: string; webinar_id: string; starts_at: number; ends_at: number; capacity: number; status: string; taken: number };
const toSession = (r: SRow): WebinarSession => ({
  id: r.id, webinarId: r.webinar_id, startsAt: Number(r.starts_at), endsAt: Number(r.ends_at), capacity: Number(r.capacity),
  status: (['open', 'closed', 'cancelled'].includes(r.status) ? r.status : 'closed') as SessionStatus, taken: Number(r.taken) || 0
});
const SESSION_COLS = `s.id, s.webinar_id, s.starts_at, s.ends_at, s.capacity, s.status,
  (SELECT COUNT(*) FROM webinar_registrations r WHERE r.session_id=s.id AND r.status IN (${HOLD_SQL})) AS taken`;

/** Buổi của các webinar: từ `since` (mặc định 120 ngày trước) tới tương lai. Số suất đã giữ tính từ bảng đăng ký thật. */
export async function listSessions(webinarIds: string[], since = Date.now() - 120 * 86_400_000): Promise<WebinarSession[]> {
  if (!webinarIds.length) return [];
  const s = await sql();
  const rows = await s.all<SRow>(`SELECT ${SESSION_COLS} FROM webinar_sessions s WHERE s.webinar_id IN (${webinarIds.map(() => '?').join(',')}) AND s.ends_at>=? ORDER BY s.starts_at LIMIT 500`, [...webinarIds, since]);
  return rows.map(toSession);
}

export type AdminSession = WebinarSession & { waitlist: number; meetUrl: string; note: string; slotAt: number };
export async function listSessionsAdmin(f: { webinarId?: string; from?: number; to?: number }): Promise<AdminSession[]> {
  const s = await sql();
  const where = ['1=1'], params: unknown[] = [];
  if (f.webinarId) { where.push('s.webinar_id=?'); params.push(f.webinarId); }
  if (f.from) { where.push('s.ends_at>=?'); params.push(f.from); }
  if (f.to) { where.push('s.starts_at<=?'); params.push(f.to); }
  const rows = await s.all<SRow & { meet_url: string | null; note: string | null; slot_at: number | null; waitlist: number }>(
    `SELECT ${SESSION_COLS}, s.meet_url, s.note, s.slot_at,
      (SELECT COUNT(*) FROM webinar_registrations r WHERE r.session_id=s.id AND r.status='waitlist') AS waitlist
     FROM webinar_sessions s WHERE ${where.join(' AND ')} ORDER BY s.starts_at LIMIT 400`, params);
  return rows.map(r => ({ ...toSession(r), waitlist: Number(r.waitlist) || 0, meetUrl: r.meet_url || '', note: r.note || '', slotAt: Number(r.slot_at) || 0 }));
}

export type SessionInput = { startsAt: number; endsAt: number; capacity: number; meetUrl: string; note: string; status: SessionStatus };
const okSession = (x: SessionInput) => x.endsAt > x.startsAt && x.endsAt - x.startsAt <= 12 * 3600_000 && Number.isInteger(x.capacity) && x.capacity >= 1 && x.capacity <= 1000;

export async function createSession(webinarId: string, x: SessionInput): Promise<'dup' | 'invalid' | 'notfound' | string> {
  if (!okSession(x)) return 'invalid';
  const s = await sql();
  if (!await s.get('SELECT id FROM webinars WHERE id=?', [webinarId])) return 'notfound';
  const id = newId('ws'), now = Date.now();
  try {
    await s.run('INSERT INTO webinar_sessions(id, webinar_id, starts_at, ends_at, capacity, status, meet_url, note, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)',
      [id, webinarId, x.startsAt, x.endsAt, x.capacity, x.status, x.meetUrl || null, x.note || null, now, now]);
  } catch (e) { if (isDup(e)) return 'dup'; throw e; }
  return id;
}

/** Sửa buổi. Dời giờ buổi định kỳ: nhớ giờ gốc (slot_at) để lịch tự tạo không sinh lại buổi cũ. */
export async function updateSession(id: string, x: SessionInput): Promise<'dup' | 'invalid' | 'notfound' | 'ok'> {
  if (!okSession(x)) return 'invalid';
  const s = await sql();
  const cur = await s.get<{ starts_at: number; slot_at: number | null }>('SELECT starts_at, slot_at FROM webinar_sessions WHERE id=?', [id]);
  if (!cur) return 'notfound';
  const slot = cur.slot_at ? Number(cur.slot_at) : Number(cur.starts_at) !== x.startsAt ? Number(cur.starts_at) : null;
  try {
    await s.run('UPDATE webinar_sessions SET starts_at=?, ends_at=?, capacity=?, status=?, meet_url=?, note=?, slot_at=?, updated_at=? WHERE id=?',
      [x.startsAt, x.endsAt, x.capacity, x.status, x.meetUrl || null, x.note || null, slot, Date.now(), id]);
  } catch (e) { if (isDup(e)) return 'dup'; throw e; }
  return 'ok';
}

/* ───────────── Đăng ký (khách) ───────────── */

export type RegisterResult =
  | { ok: true; code: string; id: string; waitlist: boolean; session: WebinarSession; webinar: Webinar }
  | { ok: false; reason: 'notfound' | 'closed' | 'full' | 'dup' };

export async function registerWebinar(input: RegInput, now = Date.now()): Promise<RegisterResult> {
  const s = await sql();
  let out: RegisterResult;
  try {
    out = await s.tx(async t => {
      const row = await t.get<SRow & { w_status: string; w_publish: number | null }>(
        `SELECT s.id, s.webinar_id, s.starts_at, s.ends_at, s.capacity, s.status, 0 AS taken, w.status AS w_status, w.publish_at AS w_publish
         FROM webinar_sessions s JOIN webinars w ON w.id=s.webinar_id WHERE s.id=? ${t.kind === 'mysql' ? 'FOR UPDATE' : ''}`, [input.sessionId]);
      if (!row || !isLive(row.w_status, Number(row.w_publish) || 0, now)) return { ok: false, reason: 'notfound' } as const;
      if (row.status !== 'open' || Number(row.starts_at) <= now) return { ok: false, reason: 'closed' } as const;
      const ex = await t.get<{ id: string; code: string; status: string }>('SELECT id, code, status FROM webinar_registrations WHERE session_id=? AND phone=?', [row.id, input.phone]);
      if (ex && ex.status !== 'cancelled') return { ok: false, reason: 'dup' } as const;
      const taken = Number((await t.get<{ n: number }>(`SELECT COUNT(*) AS n FROM webinar_registrations WHERE session_id=? AND status IN (${HOLD_SQL})`, [row.id]))?.n || 0);
      const full = taken >= Number(row.capacity);
      if (full && !input.waitlist) return { ok: false, reason: 'full' } as const;
      const status = full ? 'waitlist' : 'registered';
      const extra = JSON.stringify(input.extra), utm = JSON.stringify(input.utm), source = sourceLabel(input.utm).slice(0, 250);
      let id: string, code: string;
      if (ex) {
        id = ex.id; code = ex.code;
        await t.run('UPDATE webinar_registrations SET name=?, email=?, extra=?, utm=?, source=?, status=?, updated_at=? WHERE id=?', [input.name, input.email || null, extra, utm, source, status, now, id]);
      } else {
        id = newId('wr');
        code = regCode();
        for (let i = 0; i < 5 && await t.get('SELECT id FROM webinar_registrations WHERE code=?', [code]); i++) code = regCode();
        await t.run(`INSERT INTO webinar_registrations(id, code, webinar_id, session_id, name, phone, email, extra, utm, source, status, created_at, updated_at)
          VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`, [id, code, row.webinar_id, row.id, input.name, input.phone, input.email || null, extra, utm, source, status, now, now]);
      }
      await t.run('INSERT INTO webinar_registration_activities(id, registration_id, kind, text, actor, created_at) VALUES(?,?,?,?,?,?)',
        [newId('wa'), id, status, full ? 'Đăng ký danh sách chờ trên website' : 'Đăng ký trên website', 'Website', now]);
      return { ok: true, code, id, waitlist: full, session: toSession({ ...row, taken: taken + (full ? 0 : 1) }), webinar: null as unknown as Webinar } as const;
    });
  } catch (e) {
    if (isDup(e)) return { ok: false, reason: 'dup' };
    throw e;
  }
  if (!out.ok) return out;
  const webinar = (await getWebinarById(out.session.webinarId))!;
  // Đưa vào khách tiềm năng + CRM như các form khác. Lỗi ở đây không làm mất đăng ký vừa lưu.
  try {
    const e = input.extra;
    const when = `${vnDate(out.session.startsAt)} ${vnRange(out.session.startsAt, out.session.endsAt)}`;
    const message = [
      `Đăng ký ${out.waitlist ? 'DANH SÁCH CHỜ ' : ''}webinar "${webinar.content.title}" — buổi ${when}. Mã ${out.code}.`,
      e.company && `Doanh nghiệp: ${e.company}`, e.model && `Mô hình: ${e.model}`, e.province && `Tỉnh/thành: ${e.province}`,
      e.branches && `Số cơ sở: ${e.branches}`, e.members && `Quy mô: ${e.members}`, e.software && `Phần mềm đang dùng: ${e.software}`, e.need && `Cần tư vấn: ${e.need}`,
      e.interest && `Nội dung quan tâm: ${e.interest}`, e.question && `Câu hỏi gửi trước: ${e.question}`, e.marketing && 'Đồng ý nhận thông tin chương trình của DANAVA'
    ].filter(Boolean).join('\n');
    const source = `Webinar: ${sourceLabel(input.utm)}`.slice(0, 250);
    const leadId = await saveLead({ name: input.name, phone: input.phone, email: input.email, business_type: e.model, service: `Webinar ${webinar.content.title}`.slice(0, 200), source, message });
    const crm = await upsertFromLead({ name: input.name, phone: input.phone, email: input.email, service: 'Webinar DANAVA', businessType: e.model, source, message, leadId });
    await s.run('UPDATE webinar_registrations SET lead_id=?, crm_id=? WHERE id=?', [leadId, crm?.id || null, out.id]);
  } catch (e) {
    console.error('[webinar] lưu khách tiềm năng lỗi:', e instanceof Error ? e.message : 'không rõ');
  }
  return { ...out, webinar };
}

/* ───────────── Người đăng ký (quản trị) ───────────── */

export type AdminReg = {
  id: string; code: string; webinarId: string; sessionId: string; startsAt: number; endsAt: number; name: string; phone: string; email: string;
  extra: RegExtra; utm: Record<string, string>; source: string; status: RegStatus; owner: string; note: string; crmId: string; createdAt: number; updatedAt: number;
};
type RRow = { id: string; code: string; webinar_id: string; session_id: string; starts_at: number; ends_at: number; name: string; phone: string; email: string | null; extra: string | null; utm: string | null; source: string | null; status: string; owner: string | null; note: string | null; crm_id: string | null; created_at: number; updated_at: number };
const R_COLS = 'r.id, r.code, r.webinar_id, r.session_id, s.starts_at, s.ends_at, r.name, r.phone, r.email, r.extra, r.utm, r.source, r.status, r.owner, r.note, r.crm_id, r.created_at, r.updated_at';
const EMPTY_EXTRA: RegExtra = { company: '', model: '', province: '', branches: '', members: '', software: '', need: '' };
const toReg = (r: RRow): AdminReg => ({
  id: r.id, code: r.code, webinarId: r.webinar_id, sessionId: r.session_id, startsAt: Number(r.starts_at), endsAt: Number(r.ends_at), name: r.name, phone: r.phone, email: r.email || '',
  extra: { ...EMPTY_EXTRA, ...parse(r.extra, {}) }, utm: parse(r.utm, {}), source: r.source || '', status: (r.status in REG_STATUS ? r.status : 'registered') as RegStatus,
  owner: r.owner || '', note: r.note || '', crmId: r.crm_id || '', createdAt: Number(r.created_at), updatedAt: Number(r.updated_at)
});

export type RegFilter = { webinarId?: string; sessionId?: string; status?: string; owner?: string; q?: string; campaign?: string; from?: number; to?: number };
function regWhere(f: RegFilter) {
  const where = ['1=1'], p: unknown[] = [];
  if (f.webinarId) { where.push('r.webinar_id=?'); p.push(f.webinarId); }
  if (f.sessionId) { where.push('r.session_id=?'); p.push(f.sessionId); }
  if (f.status && f.status in REG_STATUS) { where.push('r.status=?'); p.push(f.status); }
  if (f.owner === '-') where.push("(r.owner IS NULL OR r.owner='')");
  else if (f.owner) { where.push('r.owner=?'); p.push(f.owner); }
  if (f.from) { where.push('r.created_at>=?'); p.push(f.from); }
  if (f.to) { where.push('r.created_at<=?'); p.push(f.to); }
  if (f.campaign) { where.push('(r.source LIKE ? OR r.utm LIKE ?)'); p.push(`%${f.campaign}%`, `%${f.campaign}%`); }
  if (f.q) {
    const like = `%${f.q.replace(/[%_]/g, '')}%`, digits = f.q.replace(/\D/g, '');
    where.push('(r.name LIKE ? OR r.email LIKE ? OR r.code LIKE ? OR r.extra LIKE ?' + (digits.length >= 3 ? ' OR r.phone LIKE ?' : '') + ')');
    p.push(like, like, like, like, ...(digits.length >= 3 ? [`%${digits}%`] : []));
  }
  return { sql: where.join(' AND '), p };
}

export async function listRegistrations(f: RegFilter, page = 1, size = 50): Promise<{ items: AdminReg[]; total: number; owners: string[] }> {
  const s = await sql();
  const w = regWhere(f);
  const total = Number((await s.get<{ n: number }>(`SELECT COUNT(*) AS n FROM webinar_registrations r WHERE ${w.sql}`, w.p))?.n || 0);
  const lim = Math.max(1, Math.min(5000, Math.floor(size))), off = Math.max(0, (Math.max(1, Math.floor(page)) - 1) * lim);
  const rows = await s.all<RRow>(`SELECT ${R_COLS} FROM webinar_registrations r JOIN webinar_sessions s ON s.id=r.session_id WHERE ${w.sql} ORDER BY r.created_at DESC LIMIT ${lim} OFFSET ${off}`, w.p);
  const owners = (await s.all<{ owner: string }>("SELECT DISTINCT owner FROM webinar_registrations WHERE owner IS NOT NULL AND owner<>'' ORDER BY owner LIMIT 100")).map(r => r.owner);
  return { items: rows.map(toReg), total, owners };
}

export type Activity = { id: string; kind: string; text: string; actor: string; createdAt: number };
export async function registrationActivities(id: string): Promise<Activity[]> {
  const rows = await (await sql()).all<{ id: string; kind: string; text: string | null; actor: string | null; created_at: number }>(
    'SELECT id, kind, text, actor, created_at FROM webinar_registration_activities WHERE registration_id=? ORDER BY created_at DESC LIMIT 200', [id]);
  return rows.map(r => ({ id: r.id, kind: r.kind, text: r.text || '', actor: r.actor || '', createdAt: Number(r.created_at) }));
}

export type RegPatch = { status?: RegStatus; owner?: string; note?: string; sessionId?: string; log?: string };
/** Cập nhật người đăng ký; vào lại suất (từ chờ / huỷ, hoặc đổi buổi) thì kiểm tra sức chứa trong transaction. */
export async function updateRegistration(id: string, p: RegPatch, actor: string): Promise<'ok' | 'notfound' | 'full' | 'dup' | 'closed'> {
  const s = await sql();
  let crm: { id: string; from: string; to: RegStatus } | null = null;
  let r: 'ok' | 'notfound' | 'full' | 'dup' | 'closed';
  try {
    r = await s.tx(async t => {
      const cur = await t.get<{ session_id: string; status: string; owner: string | null; note: string | null; phone: string; crm_id: string | null }>('SELECT session_id, status, owner, note, phone, crm_id FROM webinar_registrations WHERE id=?', [id]);
      if (!cur) return 'notfound';
      const sessionId = p.sessionId || cur.session_id;
      const status = p.status || cur.status as RegStatus;
      const holds = HOLDS_SEAT.includes(status);
      const moved = sessionId !== cur.session_id;
      if (holds && (moved || !HOLDS_SEAT.includes(cur.status as RegStatus))) {
        const ses = await t.get<{ capacity: number; status: string }>(`SELECT capacity, status FROM webinar_sessions WHERE id=? ${t.kind === 'mysql' ? 'FOR UPDATE' : ''}`, [sessionId]);
        if (!ses) return 'notfound';
        if (moved && ses.status === 'cancelled') return 'closed';
        const taken = Number((await t.get<{ n: number }>(`SELECT COUNT(*) AS n FROM webinar_registrations WHERE session_id=? AND id<>? AND status IN (${HOLD_SQL})`, [sessionId, id]))?.n || 0);
        if (taken >= Number(ses.capacity)) return 'full';
      }
      if (moved && await t.get('SELECT id FROM webinar_registrations WHERE session_id=? AND phone=? AND id<>?', [sessionId, cur.phone, id])) return 'dup';
      const owner = p.owner !== undefined ? p.owner.trim().slice(0, 150) : cur.owner || '';
      const note = p.note !== undefined ? p.note.slice(0, 3000) : cur.note || '';
      const now = Date.now();
      await t.run('UPDATE webinar_registrations SET session_id=?, status=?, owner=?, note=?, updated_at=? WHERE id=?', [sessionId, status, owner || null, note || null, now, id]);
      const logs: [string, string][] = [];
      if (status !== cur.status) logs.push(['status', `${REG_STATUS[cur.status as RegStatus] || cur.status} → ${REG_STATUS[status]}`]);
      if (moved) logs.push(['session', 'Đổi sang buổi khác']);
      if (owner !== (cur.owner || '')) logs.push(['owner', owner ? `Phân công: ${owner}` : 'Bỏ phân công']);
      if (p.log?.trim()) logs.push(['note', p.log.trim().slice(0, 1000)]);
      for (const [kind, text] of logs) await t.run('INSERT INTO webinar_registration_activities(id, registration_id, kind, text, actor, created_at) VALUES(?,?,?,?,?,?)', [newId('wa'), id, kind, text, actor, now]);
      if (status !== cur.status && cur.crm_id && CRM_SYNC.includes(status)) crm = { id: cur.crm_id, from: cur.status, to: status };
      return 'ok';
    });
  } catch (e) { if (isDup(e)) return 'dup'; throw e; }
  if (r === 'ok' && crm) await crmWebinarNote(id, crm, actor);
  return r;
}

/** Điểm danh / huỷ được ghi vào nhật ký chăm sóc của khách trong CRM (Hồ sơ khách hàng). */
const CRM_SYNC: RegStatus[] = ['attended', 'no_show', 'cancelled', 'confirmed'];
async function crmWebinarNote(regId: string, x: { id: string; to: RegStatus }, actor: string) {
  try {
    const row = await (await sql()).get<{ json: string; starts_at: number; ends_at: number; code: string }>(
      'SELECT w.json, s.starts_at, s.ends_at, r.code FROM webinar_registrations r JOIN webinar_sessions s ON s.id=r.session_id JOIN webinars w ON w.id=r.webinar_id WHERE r.id=?', [regId]);
    if (!row) return;
    const title = normalizeWebinar(parse(row.json, {})).title;
    const text = `Webinar "${title}" buổi ${vnDate(Number(row.starts_at))} ${vnRange(Number(row.starts_at), Number(row.ends_at))} (mã ${row.code}): ${REG_STATUS[x.to]}.`;
    for (let attempt = 0; attempt < 3; attempt++) {
      const c = await getCustomer(x.id);
      if (!c) return;
      const { id, createdAt: _c, updatedAt, updatedBy: _b, ...data } = c;
      const u = await updateCustomer(id, { ...data, notes: [{ id: newSubId('nt'), at: Date.now(), by: actor, text }, ...data.notes].slice(0, CRM_LIMITS.notes) }, actor, updatedAt);
      if (u !== 'conflict') return;
    }
  } catch (e) {
    console.error('[webinar] ghi CRM lỗi:', e instanceof Error ? e.message : 'không rõ');
  }
}

/* ───────────── Số liệu ───────────── */

const TRIAL = new Set(['dung-thu']);
const WON = new Set(['chot', 'thuc-hien', 'ban-giao', 'than-thiet']);

export type WebinarStats = {
  webinars: number; live: number; upcoming: number; total: number; byStatus: Record<RegStatus, number>;
  attendRate: number | null; trial: number; won: number; convertRate: number | null; revenue: number; crmLinked: number;
  bySource: { source: string; total: number; attended: number; won: number }[];
  byWebinar: { id: string; title: string; total: number; attended: number; won: number }[];
};

export async function webinarStats(f: RegFilter, now = Date.now()): Promise<WebinarStats> {
  const s = await sql();
  const all = await listWebinars({ all: true });
  const w = regWhere(f);
  const rows = await s.all<{ webinar_id: string; status: string; source: string | null; crm_id: string | null }>(`SELECT r.webinar_id, r.status, r.source, r.crm_id FROM webinar_registrations r WHERE ${w.sql} LIMIT 20000`, w.p);
  const upcoming = Number((await s.get<{ n: number }>(`SELECT COUNT(*) AS n FROM webinar_sessions WHERE status='open' AND starts_at>?${f.webinarId ? ' AND webinar_id=?' : ''}`, f.webinarId ? [now, f.webinarId] : [now]))?.n || 0);
  const byStatus = Object.fromEntries(Object.keys(REG_STATUS).map(k => [k, 0])) as Record<RegStatus, number>;
  for (const r of rows) if (r.status in byStatus) byStatus[r.status as RegStatus]++;
  // Bước bán hàng lấy từ CRM (khách đã liên kết); mỗi khách tính một lần
  const crmIds = [...new Set(rows.map(r => r.crm_id).filter(Boolean) as string[])].slice(0, 1500);
  const stage = new Map<string, { trial: boolean; won: boolean; revenue: number }>();
  for (const id of crmIds) {
    const c = await getCustomer(id).catch(() => null);
    if (!c) continue;
    const st = stageOf(c);
    stage.set(id, { trial: TRIAL.has(st), won: WON.has(st), revenue: c.contracts.filter(k => k.status === 'signed' || k.status === 'ended').reduce((n, k) => n + (k.value || 0), 0) });
  }
  const won = [...stage.values()].filter(x => x.won);
  const seen = byStatus.attended + byStatus.no_show;
  const group = <K extends string>(key: (r: typeof rows[number]) => K) => {
    const m = new Map<K, { total: number; attended: number; won: Set<string> }>();
    for (const r of rows) {
      const k = key(r); const g = m.get(k) || { total: 0, attended: 0, won: new Set<string>() };
      g.total++; if (r.status === 'attended') g.attended++; if (r.crm_id && stage.get(r.crm_id)?.won) g.won.add(r.crm_id);
      m.set(k, g);
    }
    return m;
  };
  const people = rows.filter(r => r.status !== 'cancelled').length;
  return {
    webinars: all.length, live: all.filter(x => x.live).length, upcoming, total: rows.length, byStatus,
    attendRate: seen ? byStatus.attended / seen : null,
    trial: [...stage.values()].filter(x => x.trial).length, won: won.length,
    convertRate: people ? won.length / people : null,
    revenue: won.reduce((n, x) => n + x.revenue, 0), crmLinked: stage.size,
    bySource: [...group(r => (r.source || 'Trực tiếp') as string)].map(([source, g]) => ({ source, total: g.total, attended: g.attended, won: g.won.size })).sort((a, b) => b.total - a.total).slice(0, 30),
    byWebinar: [...group(r => r.webinar_id)].map(([id, g]) => ({ id, title: all.find(x => x.id === id)?.content.title || id, total: g.total, attended: g.attended, won: g.won.size })).sort((a, b) => b.total - a.total)
  };
}
