/**
 * DANAVA Web Builder — lưu trữ và phân quyền phía máy chủ.
 *
 * Mọi hàm nhận người dùng đã đăng nhập (từ phiên trên máy chủ) và TỰ kiểm tra quan hệ người dùng ↔ không gian làm việc ↔ website.
 * Không tin mã workspace/site do trình duyệt gửi: website không thuộc không gian người dùng được vào sẽ trả "không tìm thấy".
 *
 * Quyền:
 *  - Chủ website / Quản trị (vai trò toàn hệ thống) = quản lý mọi không gian làm việc (đội DANAVA nội bộ).
 *  - Tài khoản khác chỉ vào được không gian mình là thành viên: viewer (xem, xem khách liên hệ),
 *    editor (tạo, sửa, xuất bản, xử lý khách liên hệ), manager (thêm: thành viên, xóa vĩnh viễn).
 */
import { randomUUID } from 'node:crypto';
import { BUILDER_SCHEMA, db, type Sql } from '../database.ts';
import { cleanDoc, cloneDoc, DocError, slugify, SITE_SLUG, WORKSPACE_QUOTA, type SiteDoc, type SiteKind, type Theme, type Contact } from './schema.ts';
import { docFromTemplate, templateById } from './templates.ts';

export type BwUser = { id: string; name: string; role: string };
export type WsRole = 'manager' | 'editor' | 'viewer';
export type Need = 'view' | 'edit' | 'manage';
const RANK: Record<WsRole, number> = { viewer: 0, editor: 1, manager: 2 };
const NEED: Record<Need, number> = { view: 0, edit: 1, manage: 2 };
export const WS_ROLES: { value: WsRole; label: string; desc: string }[] = [
  { value: 'manager', label: 'Quản lý', desc: 'Toàn quyền trong không gian: thành viên, website, xóa vĩnh viễn.' },
  { value: 'editor', label: 'Biên tập', desc: 'Tạo, sửa, xuất bản website và xử lý khách liên hệ.' },
  { value: 'viewer', label: 'Chỉ xem', desc: 'Xem website và khách liên hệ, không sửa.' }
];
export const isWsRole = (v: unknown): v is WsRole => v === 'manager' || v === 'editor' || v === 'viewer';

export class BwError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
const notFound = () => new BwError(404, 'Không tìm thấy website hoặc bạn không có quyền truy cập.');
const forbidden = () => new BwError(403, 'Bạn không có quyền thực hiện thao tác này.');

const isSuper = (u: BwUser) => u.role === 'owner' || u.role === 'admin';
const uid = (prefix: string, n = 16) => prefix + randomUUID().replace(/-/g, '').slice(0, n);

let ensured: Promise<void> | null = null;
async function sql(): Promise<Sql> {
  const s = await db();
  // Server chạy từ trước khi có migration 6: tạo bảng (an toàn, IF NOT EXISTS)
  if (!ensured) ensured = (async () => { for (const st of s.kind === 'mysql' ? BUILDER_SCHEMA.mysql : BUILDER_SCHEMA.sqlite) await s.run(st); })().catch(e => { ensured = null; throw e; });
  await ensured;
  return s;
}

/* ---------- Không gian làm việc ---------- */

export type Workspace = { id: string; name: string; role: WsRole };
export const DEFAULT_WS = { id: 'ws_danavanoibo', name: 'DANAVA — Nội bộ' };

async function ensureDefault(s: Sql) {
  if (await s.get('SELECT id FROM bw_workspaces LIMIT 1')) return;
  try { await s.run('INSERT INTO bw_workspaces(id, name, created_at, created_by) VALUES(?, ?, ?, ?)', [DEFAULT_WS.id, DEFAULT_WS.name, Date.now(), 'Hệ thống']); } catch { /* tiến trình khác vừa tạo */ }
}

export async function listWorkspaces(user: BwUser): Promise<Workspace[]> {
  const s = await sql();
  if (isSuper(user)) {
    await ensureDefault(s);
    const rows = await s.all<{ id: string; name: string }>('SELECT id, name FROM bw_workspaces ORDER BY created_at');
    return rows.map(r => ({ id: r.id, name: r.name, role: 'manager' }));
  }
  const rows = await s.all<{ id: string; name: string; role: string }>('SELECT w.id, w.name, m.role FROM bw_members m JOIN bw_workspaces w ON w.id=m.workspace_id WHERE m.user_id=? ORDER BY w.created_at', [user.id]);
  return rows.filter(r => isWsRole(r.role)).map(r => ({ id: r.id, name: r.name, role: r.role as WsRole }));
}

export async function workspaceRole(user: BwUser, wsId: string): Promise<WsRole | null> {
  if (typeof wsId !== 'string' || !/^ws_[a-z0-9]{6,24}$/.test(wsId)) return null;
  const s = await sql();
  const ws = await s.get<{ id: string }>('SELECT id FROM bw_workspaces WHERE id=?', [wsId]);
  if (!ws) return null;
  if (isSuper(user)) return 'manager';
  const m = await s.get<{ role: string }>('SELECT role FROM bw_members WHERE workspace_id=? AND user_id=?', [wsId, user.id]);
  return m && isWsRole(m.role) ? m.role : null;
}

/** Trả về vai trò nếu đủ quyền; ném 404 khi không phải thành viên (không tiết lộ sự tồn tại), 403 khi thiếu quyền. */
export async function requireWorkspace(user: BwUser, wsId: string, need: Need): Promise<WsRole> {
  const role = await workspaceRole(user, wsId);
  if (!role) throw new BwError(404, 'Không tìm thấy không gian làm việc hoặc bạn không có quyền truy cập.');
  if (RANK[role] < NEED[need]) throw forbidden();
  return role;
}

export async function createWorkspace(user: BwUser, name: string) {
  if (!isSuper(user)) throw forbidden();
  const n = String(name || '').trim().slice(0, 150);
  if (n.length < 2) throw new BwError(400, 'Tên không gian làm việc cần ít nhất 2 ký tự.');
  const id = uid('ws_', 12);
  await (await sql()).run('INSERT INTO bw_workspaces(id, name, created_at, created_by) VALUES(?, ?, ?, ?)', [id, n, Date.now(), user.name]);
  return { id, name: n, role: 'manager' as WsRole };
}

export async function renameWorkspace(user: BwUser, wsId: string, name: string) {
  await requireWorkspace(user, wsId, 'manage');
  const n = String(name || '').trim().slice(0, 150);
  if (n.length < 2) throw new BwError(400, 'Tên không gian làm việc cần ít nhất 2 ký tự.');
  await (await sql()).run('UPDATE bw_workspaces SET name=? WHERE id=?', [n, wsId]);
}

export type Member = { userId: string; username: string; name: string; role: WsRole; implicit?: boolean };

export async function listMembers(user: BwUser, wsId: string): Promise<{ members: Member[]; candidates: { id: string; username: string; name: string }[] }> {
  await requireWorkspace(user, wsId, 'view');
  const s = await sql();
  const rows = await s.all<{ user_id: string; role: string; username: string | null; name: string | null }>(
    'SELECT m.user_id, m.role, u.username, u.name FROM bw_members m LEFT JOIN users u ON u.id=m.user_id WHERE m.workspace_id=? ORDER BY m.created_at', [wsId]);
  const members: Member[] = rows.filter(r => isWsRole(r.role)).map(r => ({ userId: r.user_id, username: r.username || '', name: r.name || '(tài khoản đã xóa)', role: r.role as WsRole }));
  const manager = RANK[(await workspaceRole(user, wsId))!] >= RANK.manager;
  const users = manager ? await s.all<{ id: string; username: string; name: string; role: string; active: number }>('SELECT id, username, name, role, active FROM users ORDER BY name') : [];
  const ids = new Set(members.map(m => m.userId));
  return {
    members,
    // Quản trị / Chủ website đã có toàn quyền nên không cần thêm
    candidates: users.filter(u => Number(u.active) && !ids.has(u.id) && u.role !== 'admin').map(u => ({ id: u.id, username: u.username, name: u.name }))
  };
}

export async function setMember(user: BwUser, wsId: string, userId: string, role: WsRole) {
  await requireWorkspace(user, wsId, 'manage');
  if (!isWsRole(role)) throw new BwError(400, 'Vai trò không hợp lệ.');
  const s = await sql();
  const u = await s.get<{ id: string; active: number }>('SELECT id, active FROM users WHERE id=?', [String(userId || '')]);
  if (!u || !Number(u.active)) throw new BwError(400, 'Không tìm thấy tài khoản đang hoạt động.');
  const has = await s.get('SELECT user_id FROM bw_members WHERE workspace_id=? AND user_id=?', [wsId, u.id]);
  if (has) await s.run('UPDATE bw_members SET role=? WHERE workspace_id=? AND user_id=?', [role, wsId, u.id]);
  else await s.run('INSERT INTO bw_members(workspace_id, user_id, role, created_at) VALUES(?, ?, ?, ?)', [wsId, u.id, role, Date.now()]);
}

export async function removeMember(user: BwUser, wsId: string, userId: string) {
  await requireWorkspace(user, wsId, 'manage');
  await (await sql()).run('DELETE FROM bw_members WHERE workspace_id=? AND user_id=?', [wsId, String(userId || '')]);
}

/* ---------- Website ---------- */

export type SiteSettings = { domain?: string; noindex?: boolean };
export type SiteStatus = 'draft' | 'published' | 'changed' | 'trashed';
export type SiteMeta = {
  id: string; workspaceId: string; name: string; slug: string; kind: SiteKind; template: string;
  status: SiteStatus; draftRev: number; publishedVersion: number | null; publishedAt: number | null;
  createdAt: number; updatedAt: number; updatedBy: string; trashedAt: number | null; settings: SiteSettings;
};
type SiteRow = {
  id: string; workspace_id: string; name: string; slug: string; kind: string; template: string; draft_json: string; draft_rev: number;
  published_version: number | null; published_rev: number | null; published_at: number | null; settings_json: string | null;
  created_at: number; updated_at: number; updated_by: string | null; trashed_at: number | null;
};
const COLS = 'id, workspace_id, name, slug, kind, template, draft_json, draft_rev, published_version, published_rev, published_at, settings_json, created_at, updated_at, updated_by, trashed_at';
const META_COLS = COLS.replace('draft_json, ', '');

function parseSettings(s: string | null): SiteSettings {
  try { const v = JSON.parse(s || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}

export function metaOf(r: Omit<SiteRow, 'draft_json'>): SiteMeta {
  const pv = r.published_version == null ? null : Number(r.published_version);
  const status: SiteStatus = r.trashed_at ? 'trashed' : pv == null ? 'draft' : Number(r.published_rev) === Number(r.draft_rev) ? 'published' : 'changed';
  return {
    id: r.id, workspaceId: r.workspace_id, name: r.name, slug: r.slug, kind: r.kind === 'landing' ? 'landing' : 'multi', template: r.template,
    status, draftRev: Number(r.draft_rev), publishedVersion: pv, publishedAt: r.published_at == null ? null : Number(r.published_at),
    createdAt: Number(r.created_at), updatedAt: Number(r.updated_at), updatedBy: r.updated_by || '', trashedAt: r.trashed_at == null ? null : Number(r.trashed_at),
    settings: parseSettings(r.settings_json)
  };
}

/** Website + vai trò của người dùng; ném 404 nếu không thuộc không gian người dùng được vào. */
async function siteFor(user: BwUser, siteId: string, need: Need): Promise<{ row: SiteRow; role: WsRole }> {
  if (typeof siteId !== 'string' || !/^st_[a-z0-9]{8,24}$/.test(siteId)) throw notFound();
  const s = await sql();
  const row = await s.get<SiteRow>(`SELECT ${COLS} FROM bw_sites WHERE id=?`, [siteId]);
  if (!row) throw notFound();
  const role = await workspaceRole(user, row.workspace_id);
  if (!role) throw notFound();
  if (RANK[role] < NEED[need]) throw forbidden();
  return { row, role };
}

export type SiteCard = SiteMeta & { preview: SiteDoc; newLeads: number };

export async function listSites(user: BwUser, wsId: string): Promise<SiteCard[]> {
  await requireWorkspace(user, wsId, 'view');
  const s = await sql();
  const rows = await s.all<SiteRow>(`SELECT ${COLS} FROM bw_sites WHERE workspace_id=? ORDER BY updated_at DESC`, [wsId]);
  const leads = await s.all<{ site_id: string; n: number }>("SELECT site_id, COUNT(*) AS n FROM bw_leads WHERE workspace_id=? AND status='new' GROUP BY site_id", [wsId]);
  const count = new Map(leads.map(l => [l.site_id, Number(l.n)]));
  return rows.map(r => {
    const doc = JSON.parse(r.draft_json) as SiteDoc;
    // Ảnh xem trước của thẻ: chỉ trang chủ, tối đa 3 khối đang hiện
    const home = doc.pages[0];
    const preview: SiteDoc = { theme: doc.theme, contact: doc.contact, pages: home ? [{ ...home, blocks: home.blocks.filter(b => !b.hidden).slice(0, 3) }] : [] };
    return { ...metaOf(r), preview, newLeads: count.get(r.id) || 0 };
  });
}

async function uniqueSlug(s: Sql, base: string, exceptId = '') {
  const root = slugify(base, 40) || 'website';
  for (let i = 0; i < 200; i++) {
    const slug = i ? `${root}-${i + 1}` : root;
    const hit = await s.get<{ id: string }>('SELECT id FROM bw_sites WHERE slug=?', [slug]);
    if (!hit || hit.id === exceptId) return slug;
  }
  return `${root}-${randomUUID().slice(0, 6)}`;
}

export type CreateInput = { name: string; kind: SiteKind; template: string; brand?: Partial<Theme>; contact?: Partial<Contact> };

export async function createSite(user: BwUser, wsId: string, input: CreateInput): Promise<SiteMeta> {
  await requireWorkspace(user, wsId, 'edit');
  const name = String(input.name || '').trim().slice(0, 150);
  if (name.length < 2) throw new BwError(400, 'Tên website cần ít nhất 2 ký tự.');
  const kind: SiteKind = input.kind === 'landing' ? 'landing' : 'multi';
  const tpl = templateById(String(input.template || ''));
  if (!tpl) throw new BwError(400, 'Mẫu không hợp lệ.');
  const s = await sql();
  const n = Number((await s.get<{ n: number }>('SELECT COUNT(*) AS n FROM bw_sites WHERE workspace_id=?', [wsId]))?.n || 0);
  if (n >= WORKSPACE_QUOTA.sites) throw new BwError(409, `Không gian làm việc đã đạt hạn mức ${WORKSPACE_QUOTA.sites} website. Hãy xóa website trong thùng rác hoặc liên hệ DANAVA để nâng hạn mức.`);
  const ctx = { workspaceId: wsId };
  const doc = cleanDoc(docFromTemplate(tpl, kind, input.brand, input.contact), ctx, kind);
  const id = uid('st_'), now = Date.now();
  const slug = await uniqueSlug(s, name);
  await s.run(`INSERT INTO bw_sites(id, workspace_id, name, slug, kind, template, draft_json, draft_rev, settings_json, created_at, updated_at, updated_by) VALUES(?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
    [id, wsId, name, slug, kind, tpl.id, JSON.stringify(doc), '{}', now, now, user.name]);
  return getSiteMeta(user, id);
}

export async function getSiteMeta(user: BwUser, siteId: string): Promise<SiteMeta> {
  return metaOf((await siteFor(user, siteId, 'view')).row);
}

export async function getSite(user: BwUser, siteId: string): Promise<{ meta: SiteMeta; doc: SiteDoc; role: WsRole }> {
  const { row, role } = await siteFor(user, siteId, 'view');
  return { meta: metaOf(row), doc: JSON.parse(row.draft_json), role };
}

/** Lưu bản nháp. baseRev khác bản đang lưu → 409 (người khác vừa lưu), không ghi đè âm thầm. */
export async function saveDraft(user: BwUser, siteId: string, rawDoc: unknown, baseRev: number): Promise<SiteMeta> {
  const { row } = await siteFor(user, siteId, 'edit');
  if (row.trashed_at) throw new BwError(409, 'Website đang ở thùng rác. Hãy khôi phục trước khi chỉnh sửa.');
  let doc: SiteDoc;
  try { doc = cleanDoc(rawDoc, { workspaceId: row.workspace_id }, row.kind === 'landing' ? 'landing' : 'multi'); }
  catch (e) { throw new BwError(400, e instanceof DocError ? e.message : 'Dữ liệu website không hợp lệ.'); }
  const s = await sql();
  return s.tx(async t => {
    const cur = await t.get<{ draft_rev: number }>('SELECT draft_rev FROM bw_sites WHERE id=?' + (t.kind === 'mysql' ? ' FOR UPDATE' : ''), [siteId]);
    if (!cur) throw notFound();
    if (Number(cur.draft_rev) !== Number(baseRev)) throw new BwError(409, 'Website vừa được lưu ở nơi khác. Tải lại để xem bản mới nhất trước khi lưu tiếp.');
    await t.run('UPDATE bw_sites SET draft_json=?, draft_rev=draft_rev+1, updated_at=?, updated_by=? WHERE id=?', [JSON.stringify(doc), Date.now(), user.name, siteId]);
    const r = await t.get<SiteRow>(`SELECT ${META_COLS} FROM bw_sites WHERE id=?`, [siteId]);
    return metaOf(r!);
  });
}

/** Xuất bản: chụp bản nháp hiện tại thành một phiên bản cố định, bản công khai trỏ sang phiên bản này. */
export async function publishSite(user: BwUser, siteId: string, note = '', expectRev?: number): Promise<SiteMeta> {
  const { row } = await siteFor(user, siteId, 'edit');
  if (row.trashed_at) throw new BwError(409, 'Website đang ở thùng rác.');
  const s = await sql();
  return s.tx(async t => {
    const cur = await t.get<{ draft_json: string; draft_rev: number }>('SELECT draft_json, draft_rev FROM bw_sites WHERE id=?' + (t.kind === 'mysql' ? ' FOR UPDATE' : ''), [siteId]);
    if (!cur) throw notFound();
    if (expectRev != null && Number(cur.draft_rev) !== Number(expectRev)) throw new BwError(409, 'Bản nháp vừa thay đổi. Lưu xong rồi hãy xuất bản.');
    const last = Number((await t.get<{ v: number | null }>('SELECT MAX(version) AS v FROM bw_versions WHERE site_id=?', [siteId]))?.v || 0);
    const version = last + 1, now = Date.now();
    await t.run('INSERT INTO bw_versions(id, site_id, version, json, created_at, author, note) VALUES(?, ?, ?, ?, ?, ?, ?)', [uid('ver_'), siteId, version, cur.draft_json, now, user.name, String(note || '').slice(0, 300)]);
    await t.run('UPDATE bw_sites SET published_version=?, published_rev=?, published_at=? WHERE id=?', [version, cur.draft_rev, now, siteId]);
    const r = await t.get<SiteRow>(`SELECT ${META_COLS} FROM bw_sites WHERE id=?`, [siteId]);
    return metaOf(r!);
  });
}

export type VersionInfo = { version: number; createdAt: number; author: string; note: string; live: boolean };

export async function listVersions(user: BwUser, siteId: string): Promise<VersionInfo[]> {
  const { row } = await siteFor(user, siteId, 'view');
  const rows = await (await sql()).all<{ version: number; created_at: number; author: string | null; note: string | null }>('SELECT version, created_at, author, note FROM bw_versions WHERE site_id=? ORDER BY version DESC LIMIT 50', [siteId]);
  return rows.map(r => ({ version: Number(r.version), createdAt: Number(r.created_at), author: r.author || '', note: r.note || '', live: Number(r.version) === Number(row.published_version) }));
}

/**
 * Quay lại phiên bản cũ:
 *  - mode 'draft': chép phiên bản vào bản nháp (bản công khai giữ nguyên cho tới khi xuất bản);
 *  - mode 'publish': xuất bản lại nội dung phiên bản đó thành phiên bản mới (lịch sử không bị xóa).
 */
export async function restoreVersion(user: BwUser, siteId: string, version: number, mode: 'draft' | 'publish'): Promise<SiteMeta> {
  const { row } = await siteFor(user, siteId, 'edit');
  if (row.trashed_at) throw new BwError(409, 'Website đang ở thùng rác.');
  const s = await sql();
  const v = await s.get<{ json: string }>('SELECT json FROM bw_versions WHERE site_id=? AND version=?', [siteId, Number(version)]);
  if (!v) throw new BwError(404, 'Không tìm thấy phiên bản.');
  // Phiên bản cũ có thể trỏ tới ảnh đã xóa: làm sạch lại theo quy tắc hiện hành
  const doc = cleanDoc(JSON.parse(v.json), { workspaceId: row.workspace_id }, row.kind === 'landing' ? 'landing' : 'multi');
  await s.run('UPDATE bw_sites SET draft_json=?, draft_rev=draft_rev+1, updated_at=?, updated_by=? WHERE id=?', [JSON.stringify(doc), Date.now(), user.name, siteId]);
  if (mode === 'publish') return publishSite(user, siteId, `Quay lại phiên bản ${version}`);
  return getSiteMeta(user, siteId);
}

export async function duplicateSite(user: BwUser, siteId: string): Promise<SiteMeta> {
  const { row } = await siteFor(user, siteId, 'edit');
  const s = await sql();
  const n = Number((await s.get<{ n: number }>('SELECT COUNT(*) AS n FROM bw_sites WHERE workspace_id=?', [row.workspace_id]))?.n || 0);
  if (n >= WORKSPACE_QUOTA.sites) throw new BwError(409, `Không gian làm việc đã đạt hạn mức ${WORKSPACE_QUOTA.sites} website.`);
  const doc = cloneDoc(JSON.parse(row.draft_json));
  const id = uid('st_'), now = Date.now(), name = `${row.name} (bản sao)`.slice(0, 150);
  await s.run(`INSERT INTO bw_sites(id, workspace_id, name, slug, kind, template, draft_json, draft_rev, settings_json, created_at, updated_at, updated_by) VALUES(?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
    [id, row.workspace_id, name, await uniqueSlug(s, row.slug + '-ban-sao'), row.kind, row.template, JSON.stringify(doc), '{}', now, now, user.name]);
  return getSiteMeta(user, id);
}

/** Đưa vào thùng rác: bản công khai ngừng hiển thị ngay; khôi phục được. */
export async function trashSite(user: BwUser, siteId: string, trashed: boolean): Promise<SiteMeta> {
  await siteFor(user, siteId, 'edit');
  await (await sql()).run('UPDATE bw_sites SET trashed_at=?, updated_at=?, updated_by=? WHERE id=?', [trashed ? Date.now() : null, Date.now(), user.name, siteId]);
  return getSiteMeta(user, siteId);
}

/** Xóa vĩnh viễn (chỉ website đã ở thùng rác, quyền Quản lý): xóa phiên bản; khách liên hệ đã nhận vẫn giữ lại. */
export async function destroySite(user: BwUser, siteId: string) {
  const { row } = await siteFor(user, siteId, 'manage');
  if (!row.trashed_at) throw new BwError(409, 'Chỉ xóa vĩnh viễn được website đã ở thùng rác.');
  const s = await sql();
  await s.tx(async t => {
    await t.run('DELETE FROM bw_versions WHERE site_id=?', [siteId]);
    await t.run('DELETE FROM bw_sites WHERE id=?', [siteId]);
  });
}

export async function updateSiteSettings(user: BwUser, siteId: string, v: { name?: unknown; slug?: unknown; domain?: unknown }): Promise<SiteMeta> {
  const { row } = await siteFor(user, siteId, 'edit');
  const s = await sql();
  const settings = parseSettings(row.settings_json);
  let name = row.name, slug = row.slug;
  if (v.name !== undefined) {
    name = String(v.name || '').trim().slice(0, 150);
    if (name.length < 2) throw new BwError(400, 'Tên website cần ít nhất 2 ký tự.');
  }
  if (v.slug !== undefined) {
    const want = String(v.slug || '').trim().toLowerCase();
    if (!SITE_SLUG.test(want) || want.length < 3 || want.length > 40) throw new BwError(400, 'Địa chỉ thử nghiệm chỉ gồm chữ thường không dấu, số và dấu gạch ngang (3–40 ký tự).');
    const hit = await s.get<{ id: string }>('SELECT id FROM bw_sites WHERE slug=?', [want]);
    if (hit && hit.id !== siteId) throw new BwError(409, 'Địa chỉ này đã được website khác dùng.');
    slug = want;
  }
  if (v.domain !== undefined) {
    const d = String(v.domain || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (d && !/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(d)) throw new BwError(400, 'Tên miền không hợp lệ (ví dụ: tenthuonghieu.vn).');
    if (d && /(^|\.)danava\.(com\.vn|vn)$/.test(d)) throw new BwError(400, 'Không dùng được tên miền của DANAVA.');
    if (d) settings.domain = d; else delete settings.domain;
  }
  await s.run('UPDATE bw_sites SET name=?, slug=?, settings_json=?, updated_at=?, updated_by=? WHERE id=?', [name, slug, JSON.stringify(settings), Date.now(), user.name, siteId]);
  return getSiteMeta(user, siteId);
}

/** Bản nháp để xem trước (đã kiểm tra quyền). */
export async function draftFor(user: BwUser, siteId: string) {
  const { row } = await siteFor(user, siteId, 'view');
  return { meta: metaOf(row), doc: JSON.parse(row.draft_json) as SiteDoc };
}

/** Bản công khai theo địa chỉ thử nghiệm. Không có bản xuất bản hoặc đang ở thùng rác → null. */
export async function publishedBySlug(slug: string): Promise<{ meta: SiteMeta; doc: SiteDoc; version: number } | null> {
  if (!SITE_SLUG.test(String(slug || '')) || slug.length > 60) return null;
  const s = await sql();
  const row = await s.get<SiteRow>(`SELECT ${META_COLS} FROM bw_sites WHERE slug=?`, [slug]);
  if (!row || row.trashed_at || row.published_version == null) return null;
  const v = await s.get<{ json: string }>('SELECT json FROM bw_versions WHERE site_id=? AND version=?', [row.id, row.published_version]);
  if (!v) return null;
  return { meta: metaOf(row), doc: JSON.parse(v.json), version: Number(row.published_version) };
}

/* ---------- Khách liên hệ ---------- */

export type LeadStatus = 'new' | 'contacting' | 'done';
export const LEAD_STATUS: { value: LeadStatus; label: string }[] = [
  { value: 'new', label: 'Mới' }, { value: 'contacting', label: 'Đang liên hệ' }, { value: 'done', label: 'Đã xử lý' }
];
export type Lead = { id: string; siteId: string; siteName: string; pagePath: string; name: string; phone: string; email: string; message: string; status: LeadStatus; createdAt: number; updatedAt: number | null; updatedBy: string };

/** Form trên trang đã xuất bản gửi lên: chỉ nhận cho website đang công khai và có khối form trong bản công khai. */
export async function addLead(slug: string, v: { page?: unknown; name?: unknown; phone?: unknown; email?: unknown; message?: unknown }) {
  const pub = await publishedBySlug(slug);
  if (!pub) throw new BwError(404, 'Website không còn nhận thông tin.');
  if (!pub.doc.pages.some(p => p.blocks.some(b => b.type === 'form' && !b.hidden))) throw new BwError(404, 'Website không có form liên hệ.');
  const name = String(v.name || '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 150);
  const phone = String(v.phone || '').trim().slice(0, 40);
  const email = String(v.email || '').trim().slice(0, 200);
  const message = String(v.message || '').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').trim().slice(0, 3000);
  const page = slugify(String(v.page || ''), 60);
  if (name.length < 2) throw new BwError(400, 'Vui lòng nhập họ và tên.');
  if (!/^\+?[0-9 .()-]{9,20}$/.test(phone) || phone.replace(/\D/g, '').length < 9) throw new BwError(400, 'Vui lòng nhập số điện thoại hợp lệ.');
  if (email && !/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(email)) throw new BwError(400, 'Email không đúng định dạng.');
  const s = await sql();
  const id = uid('ld_');
  await s.run('INSERT INTO bw_leads(id, site_id, workspace_id, page_path, name, phone, email, message, status, created_at) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, pub.meta.id, pub.meta.workspaceId, page, name, phone, email, message, 'new', Date.now()]);
  return id;
}

export async function listLeads(user: BwUser, wsId: string, siteId = ''): Promise<Lead[]> {
  await requireWorkspace(user, wsId, 'view');
  const s = await sql();
  const rows = await s.all<{ id: string; site_id: string; site_name: string | null; page_path: string | null; name: string; phone: string; email: string | null; message: string | null; status: string; created_at: number; updated_at: number | null; updated_by: string | null }>(
    `SELECT l.id, l.site_id, s.name AS site_name, l.page_path, l.name, l.phone, l.email, l.message, l.status, l.created_at, l.updated_at, l.updated_by
     FROM bw_leads l LEFT JOIN bw_sites s ON s.id=l.site_id WHERE l.workspace_id=?${siteId ? ' AND l.site_id=?' : ''} ORDER BY l.created_at DESC LIMIT 1000`,
    siteId ? [wsId, siteId] : [wsId]);
  return rows.map(r => ({
    id: r.id, siteId: r.site_id, siteName: r.site_name || '(website đã xóa)', pagePath: r.page_path || '', name: r.name, phone: r.phone, email: r.email || '', message: r.message || '',
    status: (['new', 'contacting', 'done'].includes(r.status) ? r.status : 'new') as LeadStatus, createdAt: Number(r.created_at), updatedAt: r.updated_at == null ? null : Number(r.updated_at), updatedBy: r.updated_by || ''
  }));
}

export async function setLeadStatus(user: BwUser, leadId: string, status: LeadStatus) {
  if (!['new', 'contacting', 'done'].includes(status)) throw new BwError(400, 'Trạng thái không hợp lệ.');
  const s = await sql();
  const lead = await s.get<{ workspace_id: string }>('SELECT workspace_id FROM bw_leads WHERE id=?', [String(leadId || '')]);
  if (!lead) throw new BwError(404, 'Không tìm thấy khách liên hệ.');
  const role = await workspaceRole(user, lead.workspace_id);
  if (!role) throw new BwError(404, 'Không tìm thấy khách liên hệ.');
  if (RANK[role] < RANK.editor) throw forbidden();
  await s.run('UPDATE bw_leads SET status=?, updated_at=?, updated_by=? WHERE id=?', [status, Date.now(), user.name, leadId]);
}

/* ---------- Thư viện ảnh ---------- */

export type Asset = { id: string; url: string; name: string; alt: string; bytes: number; width: number; height: number; createdAt: number; createdBy: string };
type AssetRow = { id: string; workspace_id: string; file: string; name: string; alt: string | null; bytes: number; width: number | null; height: number | null; created_at: number; created_by: string | null };
const assetOf = (r: AssetRow): Asset => ({ id: r.id, url: `/assets/bw/${r.workspace_id}/${r.file}`, name: r.name, alt: r.alt || '', bytes: Number(r.bytes), width: Number(r.width || 0), height: Number(r.height || 0), createdAt: Number(r.created_at), createdBy: r.created_by || '' });

export async function listAssets(user: BwUser, wsId: string): Promise<{ items: Asset[]; used: number; quota: number }> {
  await requireWorkspace(user, wsId, 'view');
  const rows = await (await sql()).all<AssetRow>('SELECT * FROM bw_assets WHERE workspace_id=? ORDER BY created_at DESC', [wsId]);
  const items = rows.map(assetOf);
  return { items, used: items.reduce((a, b) => a + b.bytes, 0), quota: WORKSPACE_QUOTA.storageBytes };
}

export async function storageUsed(wsId: string) {
  return Number((await (await sql()).get<{ n: number | null }>('SELECT SUM(bytes) AS n FROM bw_assets WHERE workspace_id=?', [wsId]))?.n || 0);
}

export async function addAsset(user: BwUser, wsId: string, v: { file: string; name: string; bytes: number; width: number; height: number }): Promise<Asset> {
  await requireWorkspace(user, wsId, 'edit');
  const id = uid('as_'), now = Date.now();
  const name = String(v.name || 'Ảnh').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 200) || 'Ảnh';
  await (await sql()).run('INSERT INTO bw_assets(id, workspace_id, file, name, alt, bytes, width, height, created_at, created_by) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id, wsId, v.file, name, '', v.bytes, v.width, v.height, now, user.name]);
  return assetOf({ id, workspace_id: wsId, file: v.file, name, alt: '', bytes: v.bytes, width: v.width, height: v.height, created_at: now, created_by: user.name });
}

async function assetFor(user: BwUser, assetId: string, need: Need) {
  const row = await (await sql()).get<AssetRow>('SELECT * FROM bw_assets WHERE id=?', [String(assetId || '')]);
  if (!row) throw new BwError(404, 'Không tìm thấy ảnh.');
  const role = await workspaceRole(user, row.workspace_id);
  if (!role) throw new BwError(404, 'Không tìm thấy ảnh.');
  if (RANK[role] < NEED[need]) throw forbidden();
  return row;
}

export async function updateAsset(user: BwUser, assetId: string, v: { alt?: unknown; name?: unknown }): Promise<Asset> {
  const row = await assetFor(user, assetId, 'edit');
  const alt = v.alt === undefined ? row.alt || '' : String(v.alt || '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 300);
  const name = v.name === undefined ? row.name : (String(v.name || '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 200) || row.name);
  await (await sql()).run('UPDATE bw_assets SET alt=?, name=? WHERE id=?', [alt, name, row.id]);
  return assetOf({ ...row, alt, name });
}

/** Xóa bản ghi ảnh; trả về tên file để route xóa file. */
export async function removeAsset(user: BwUser, assetId: string): Promise<{ workspaceId: string; file: string }> {
  const row = await assetFor(user, assetId, 'edit');
  await (await sql()).run('DELETE FROM bw_assets WHERE id=?', [row.id]);
  return { workspaceId: row.workspace_id, file: row.file };
}

/** Tổng quan hạn mức của không gian làm việc (chỉ số liệu thật). */
export async function workspaceUsage(user: BwUser, wsId: string) {
  await requireWorkspace(user, wsId, 'view');
  const s = await sql();
  const sites = Number((await s.get<{ n: number }>('SELECT COUNT(*) AS n FROM bw_sites WHERE workspace_id=?', [wsId]))?.n || 0);
  return { sites, sitesQuota: WORKSPACE_QUOTA.sites, storage: await storageUsed(wsId), storageQuota: WORKSPACE_QUOTA.storageBytes };
}
