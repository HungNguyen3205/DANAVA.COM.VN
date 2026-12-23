/**
 * Lưu trữ phân hệ DANAVA WEBINAR (bảng ở lib/webinar-tables.ts, migration 16).
 * - Webinar đầu tiên (DANAVA Studio) được tạo một lần khi bảng còn trống (cờ `seeded`); xoá sau này sẽ không tự tạo lại.
 * - Buổi định kỳ tạo dần theo lịch của webinar (INSERT bỏ qua trùng nhờ UNIQUE(webinar_id, starts_at)); buổi đã huỷ giữ nguyên.
 * - Đăng ký trong một transaction có khoá dòng buổi (MySQL: SELECT … FOR UPDATE; SQLite: BEGIN IMMEDIATE):
 *   đếm suất và ghi trong cùng giao dịch → nhiều người bấm cùng lúc cũng không vượt sức chứa.
 */
import { randomBytes } from 'node:crypto';
import { db, saveLead, type Sql } from './database.ts';
import { upsertFromLead } from './crm-db.ts';
import { WEBINAR_TABLES } from './webinar-tables.ts';
import {
  HOLDS_SEAT, STUDIO_WEBINAR, STUDIO_WEBINAR_SLUG, normalizeWebinar, recurringStarts, regCode, sourceLabel, vnDate, vnRange,
  type RegInput, type SessionStatus, type Webinar, type WebinarSession, type WebinarStatus
} from './webinar.ts';

let ready = false;
async function sql(): Promise<Sql> {
  const s = await db();
  if (!ready) {
    // Migration 16 đã tạo bảng; chạy lại CREATE IF NOT EXISTS phòng khi database cũ chưa chạy migration
    for (const q of s.kind === 'mysql' ? WEBINAR_TABLES.mysql : WEBINAR_TABLES.sqlite) { try { await s.run(q); } catch { /* đã có */ } }
    ready = true;
  }
  return s;
}
const newId = (p: string) => `${p}_${randomBytes(8).toString('hex')}`;
const HOLD_SQL = HOLDS_SEAT.map(x => `'${x}'`).join(',');
const isDup = (e: unknown) => /duplicate|unique|ER_DUP_ENTRY|constraint failed/i.test(e instanceof Error ? e.message : String(e));

/* ───────────── Cài đặt ───────────── */

export type WebinarSettings = { enabled: boolean; home: boolean };
const DEFAULT_SETTINGS: WebinarSettings = { enabled: false, home: true };
let cached: { at: number; v: WebinarSettings } | null = null;

/** Phân hệ mặc định TẮT: trang trả 404, menu và khối trang chủ ẩn (quản trị vẫn xem trước được). */
export async function webinarSettings(): Promise<WebinarSettings> {
  if (cached && Date.now() - cached.at < 15_000) return cached.v;
  try {
    const rows = await (await sql()).all<{ name: string; value: string }>("SELECT name, value FROM webinar_settings WHERE name IN ('enabled','home')");
    const m = Object.fromEntries(rows.map(r => [r.name, r.value]));
    const v = { enabled: m.enabled ? m.enabled === '1' : DEFAULT_SETTINGS.enabled, home: m.home ? m.home === '1' : DEFAULT_SETTINGS.home };
    cached = { at: Date.now(), v };
    return v;
  } catch { return DEFAULT_SETTINGS; }
}
export async function setWebinarSetting(name: 'enabled' | 'home' | 'seeded', value: string, by = '') {
  const s = await sql();
  const up = s.kind === 'mysql' ? 'ON DUPLICATE KEY UPDATE value=VALUES(value), updated_at=VALUES(updated_at), updated_by=VALUES(updated_by)' : 'ON CONFLICT(name) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at, updated_by=excluded.updated_by';
  await s.run(`INSERT INTO webinar_settings(name, value, updated_at, updated_by) VALUES(?,?,?,?) ${up}`, [name, value, Date.now(), by]);
  cached = null;
}

/* ───────────── Webinar ───────────── */

type WRow = { id: string; slug: string; status: string; json: string; updated_at: number };
const toWebinar = (r: WRow): Webinar => {
  let raw: unknown = {};
  try { raw = JSON.parse(r.json); } catch { /* nội dung hỏng → lấy mẫu */ }
  return { id: r.id, slug: r.slug, status: r.status === 'published' ? 'published' : 'draft', content: normalizeWebinar(raw), updatedAt: Number(r.updated_at) };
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

export async function listWebinars(opts: { all?: boolean } = {}): Promise<Webinar[]> {
  const s = await sql();
  await ensureSeed(s);
  const rows = await s.all<WRow>(`SELECT id, slug, status, json, updated_at FROM webinars ${opts.all ? '' : "WHERE status='published'"} ORDER BY updated_at DESC LIMIT 200`);
  return rows.map(toWebinar);
}

export async function getWebinar(slug: string, opts: { preview?: boolean } = {}): Promise<Webinar | null> {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  const s = await sql();
  await ensureSeed(s);
  const r = await s.get<WRow>('SELECT id, slug, status, json, updated_at FROM webinars WHERE slug=?', [slug]);
  if (!r) return null;
  const w = toWebinar(r);
  return w.status === 'published' || opts.preview ? w : null;
}

/* ───────────── Buổi ───────────── */

const lastEnsure = new Map<string, number>();
/** Tạo các buổi định kỳ còn thiếu cho tuần tới (tối đa 5 phút / lần / webinar). */
export async function ensureSessions(w: Webinar, now = Date.now(), force = false) {
  if (!w.content.recurring) return;
  if (!force && now - (lastEnsure.get(w.id) || 0) < 5 * 60_000) return;
  lastEnsure.set(w.id, now);
  const s = await sql();
  const ignore = s.kind === 'mysql' ? 'INSERT IGNORE' : 'INSERT OR IGNORE';
  for (const x of recurringStarts(w.content.schedule, now)) {
    await s.run(`${ignore} INTO webinar_sessions(id, webinar_id, starts_at, ends_at, capacity, status, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?)`,
      [newId('ws'), w.id, x.startsAt, x.endsAt, w.content.schedule.capacity, 'open', now, now]);
  }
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

/* ───────────── Đăng ký ───────────── */

export type RegisterResult =
  | { ok: true; code: string; id: string; waitlist: boolean; session: WebinarSession; webinar: Webinar }
  | { ok: false; reason: 'notfound' | 'closed' | 'full' | 'dup' };

export async function registerWebinar(input: RegInput, now = Date.now()): Promise<RegisterResult> {
  const s = await sql();
  let out: RegisterResult;
  try {
    out = await s.tx(async t => {
      const row = await t.get<SRow & { w_status: string }>(
        `SELECT s.id, s.webinar_id, s.starts_at, s.ends_at, s.capacity, s.status, 0 AS taken, w.status AS w_status
         FROM webinar_sessions s JOIN webinars w ON w.id=s.webinar_id WHERE s.id=? ${t.kind === 'mysql' ? 'FOR UPDATE' : ''}`, [input.sessionId]);
      if (!row || row.w_status !== 'published') return { ok: false, reason: 'notfound' } as const;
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
  const w = await s.get<WRow>('SELECT id, slug, status, json, updated_at FROM webinars WHERE id=?', [out.session.webinarId]);
  const webinar = toWebinar(w!);
  // Đưa vào khách tiềm năng + CRM như các form khác. Lỗi ở đây không làm mất đăng ký vừa lưu.
  try {
    const e = input.extra;
    const when = `${vnDate(out.session.startsAt)} ${vnRange(out.session.startsAt, out.session.endsAt)}`;
    const message = [
      `Đăng ký ${out.waitlist ? 'DANH SÁCH CHỜ ' : ''}webinar "${webinar.content.title}" — buổi ${when}. Mã ${out.code}.`,
      e.company && `Doanh nghiệp: ${e.company}`, e.model && `Mô hình: ${e.model}`, e.province && `Tỉnh/thành: ${e.province}`,
      e.branches && `Số cơ sở: ${e.branches}`, e.members && `Quy mô: ${e.members}`, e.software && `Phần mềm đang dùng: ${e.software}`, e.need && `Cần tư vấn: ${e.need}`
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

export async function setWebinarStatus(id: string, status: WebinarStatus, by: string) {
  await (await sql()).run('UPDATE webinars SET status=?, updated_at=?, updated_by=? WHERE id=?', [status, Date.now(), by, id]);
}
