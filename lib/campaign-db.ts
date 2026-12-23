/**
 * DANAVA CAMPAIGN PLATFORM — lưu trữ (máy chủ). Bảng ở lib/campaign-tables.ts (migration 19).
 *
 * Quy tắc:
 *  - Lưu nháp chỉ đổi cột `draft` (kèm kiểm tra phiên bản để hai người sửa cùng lúc không đè nhau).
 *  - Xuất bản chép `draft` → `published` trong một transaction và ghi một bản vào campaign_revisions.
 *  - Khôi phục: chép bản cũ vào `draft` (tuỳ chọn xuất bản luôn). Không xoá lịch sử.
 *  - Chỉ xoá được chiến dịch CHƯA từng xuất bản; còn lại dùng Lưu trữ.
 */
import { randomBytes } from 'node:crypto';
import { db, type Sql } from './database.ts';
import { CAMPAIGN_TABLES } from './campaign-tables.ts';
import { CAMPAIGN_STATUS, blankDoc, cleanCampaignDoc, type Campaign, type CampaignDoc, type CampaignMeta, type CampaignStatus } from './campaign.ts';

let ready = false;
export async function sql(): Promise<Sql> {
  const s = await db();
  if (!ready) {
    // Migration 19 đã tạo bảng; chạy lại CREATE IF NOT EXISTS phòng khi database cũ chưa chạy migration
    for (const q of s.kind === 'mysql' ? CAMPAIGN_TABLES.mysql : CAMPAIGN_TABLES.sqlite) { try { await s.run(q); } catch { /* đã có */ } }
    ready = true;
  }
  return s;
}
export const newId = (p: string) => `${p}_${randomBytes(8).toString('hex')}`;

type Row = {
  id: string; slug: string; name: string; category: string | null; owner: string | null; status: string; starts_at: number | null; ends_at: number | null; publish_at: number | null;
  webinar_id: string | null; draft: string; published: string | null; version: number; published_version: number | null; published_at: number | null; published_by: string | null;
  created_at: number; created_by: string | null; updated_at: number; updated_by: string | null;
};

/** Đọc JSON đã lưu; bản hỏng (không thể xảy ra qua API) trả về trang trống thay vì làm sập trang. */
function parseDoc(raw: string | null): CampaignDoc | null {
  if (!raw) return null;
  try { const d = cleanCampaignDoc(JSON.parse(raw)); return typeof d === 'string' ? blankDoc() : d; } catch { return blankDoc(); }
}
const n = (v: unknown) => (v === null || v === undefined ? null : Number(v));
function meta(r: Row): CampaignMeta {
  return {
    id: r.id, slug: r.slug, name: r.name, category: r.category || '', owner: r.owner || '', status: (r.status in CAMPAIGN_STATUS ? r.status : 'draft') as CampaignStatus,
    startsAt: n(r.starts_at), endsAt: n(r.ends_at), publishAt: n(r.publish_at), version: Number(r.version), publishedVersion: n(r.published_version),
    publishedAt: n(r.published_at), publishedBy: r.published_by || '', createdAt: Number(r.created_at), createdBy: r.created_by || '', updatedAt: Number(r.updated_at), updatedBy: r.updated_by || ''
  };
}
const full = (r: Row): Campaign => ({ ...meta(r), draft: parseDoc(r.draft) || blankDoc(), published: parseDoc(r.published) });

export async function getCampaign(id: string): Promise<Campaign | null> {
  const r = await (await sql()).get<Row>('SELECT * FROM campaigns WHERE id=?', [id]);
  return r ? full(r) : null;
}
export async function getCampaignBySlug(slug: string): Promise<Campaign | null> {
  const r = await (await sql()).get<Row>('SELECT * FROM campaigns WHERE slug=?', [slug]);
  return r ? full(r) : null;
}

/** Ảnh đại diện + mô tả cho danh sách: ảnh SEO, rồi ảnh của khối mở đầu */
function cover(d: CampaignDoc | null) {
  if (!d) return { thumb: '', description: '' };
  const hero = d.blocks.find(b => b.type === 'cHero' || b.type === 'hero');
  const img = d.seo.image || (hero && typeof hero.data.image === 'string' ? hero.data.image : '');
  const desc = d.seo.description || (hero && typeof hero.data.lead === 'string' ? hero.data.lead : '');
  return { thumb: img, description: desc.slice(0, 200) };
}
export type CampaignListItem = CampaignMeta & { thumb: string; description: string; webinarId: string; blocks: number; leads: number };

export async function listCampaigns(): Promise<CampaignListItem[]> {
  const s = await sql();
  const rows = await s.all<Row>('SELECT * FROM campaigns ORDER BY updated_at DESC LIMIT 500');
  const leads = await campaignLeadCounts(s);
  return rows.map(r => {
    const c = full(r);
    const d = c.published || c.draft;
    return { ...meta(r), ...cover(d), webinarId: c.draft.webinarId, blocks: c.draft.blocks.length, leads: leads.get(c.slug) || 0 };
  });
}

/** Số người đăng ký webinar theo chiến dịch (utm.campaign do form trên trang chiến dịch ghi) — đếm mỗi lượt đăng ký một lần */
async function campaignLeadCounts(s: Sql): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  try {
    const rows = await s.all<{ utm: string | null }>(`SELECT utm FROM webinar_registrations WHERE utm LIKE ? LIMIT 50000`, ['%"campaign":%']);
    for (const r of rows) {
      try { const c = (JSON.parse(r.utm || '{}') as Record<string, string>).campaign; if (c) out.set(c, (out.get(c) || 0) + 1); } catch { /* bỏ qua */ }
    }
  } catch { /* chưa có bảng webinar */ }
  return out;
}

export type CampaignInput = { name: string; slug: string; category: string; owner: string; doc: CampaignDoc };

export async function createCampaign(x: CampaignInput, by: string): Promise<Campaign | 'slug'> {
  const s = await sql();
  if (await s.get('SELECT id FROM campaigns WHERE slug=?', [x.slug])) return 'slug';
  const id = newId('cp'), now = Date.now();
  await s.run(`INSERT INTO campaigns(id, slug, name, category, owner, status, draft, version, webinar_id, created_at, created_by, updated_at, updated_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [id, x.slug, x.name, x.category || null, x.owner || null, 'draft', JSON.stringify(x.doc), 1, x.doc.webinarId || null, now, by, now, by]);
  return (await getCampaign(id))!;
}

/** Lưu bản nháp. base = phiên bản trình duyệt đang sửa; khác phiên bản hiện tại → 'conflict' (có người vừa lưu). */
export async function saveDraft(id: string, doc: CampaignDoc, base: number, by: string): Promise<Campaign | 'conflict' | null> {
  const s = await sql();
  const r = await s.tx(async t => {
    const cur = await t.get<{ version: number }>('SELECT version FROM campaigns WHERE id=?' + (t.kind === 'mysql' ? ' FOR UPDATE' : ''), [id]);
    if (!cur) return null;
    if (Number(cur.version) !== base) return 'conflict' as const;
    await t.run('UPDATE campaigns SET draft=?, version=version+1, updated_at=?, updated_by=? WHERE id=?', [JSON.stringify(doc), Date.now(), by, id]);
    return 'ok' as const;
  });
  return r === 'ok' ? getCampaign(id) : r;
}

export type MetaPatch = Partial<{ name: string; slug: string; category: string; owner: string; startsAt: number | null; endsAt: number | null }>;
export async function updateMeta(id: string, p: MetaPatch, by: string): Promise<Campaign | 'slug' | null> {
  const s = await sql();
  if (p.slug && await s.get('SELECT id FROM campaigns WHERE slug=? AND id<>?', [p.slug, id])) return 'slug';
  const cols: string[] = [], vals: unknown[] = [];
  const map: Record<string, string> = { name: 'name', slug: 'slug', category: 'category', owner: 'owner', startsAt: 'starts_at', endsAt: 'ends_at' };
  for (const [k, col] of Object.entries(map)) if (k in p) { cols.push(`${col}=?`); vals.push((p as Record<string, unknown>)[k] ?? null); }
  if (!cols.length) return getCampaign(id);
  await s.run(`UPDATE campaigns SET ${cols.join(', ')}, updated_at=?, updated_by=? WHERE id=?`, [...vals, Date.now(), by, id]);
  return getCampaign(id);
}

/** Xuất bản bản nháp hiện tại (at = hẹn giờ: trang chỉ hiện từ thời điểm đó). Ghi lịch sử. */
export async function publishCampaign(id: string, by: string, opts: { at?: number | null; note?: string } = {}): Promise<Campaign | null> {
  const s = await sql();
  const ok = await s.tx(async t => {
    const r = await t.get<Row>('SELECT * FROM campaigns WHERE id=?' + (t.kind === 'mysql' ? ' FOR UPDATE' : ''), [id]);
    if (!r) return false;
    const now = Date.now();
    const at = opts.at && opts.at > now ? opts.at : null;
    const webinar = parseDoc(r.draft)?.webinarId || null;
    await t.run('UPDATE campaigns SET published=?, published_version=?, published_at=?, published_by=?, status=?, publish_at=?, webinar_id=?, updated_at=?, updated_by=? WHERE id=?',
      [r.draft, r.version, now, by, at ? 'scheduled' : 'active', at, webinar, now, by, id]);
    await t.run('INSERT INTO campaign_revisions(id, campaign_id, version, kind, doc, note, created_at, created_by) VALUES(?,?,?,?,?,?,?,?)',
      [newId('cr'), id, r.version, 'publish', r.draft, (opts.note || (at ? `Hẹn xuất bản ${new Date(at).toISOString()}` : '')).slice(0, 300) || null, now, by]);
    return true;
  });
  return ok ? getCampaign(id) : null;
}

/** Tạm dừng / chạy lại / lưu trữ / khôi phục từ lưu trữ. Không đụng nội dung. */
export async function setCampaignStatus(id: string, action: 'pause' | 'resume' | 'archive' | 'unarchive', by: string): Promise<Campaign | 'unpublished' | null> {
  const c = await getCampaign(id);
  if (!c) return null;
  let status: CampaignStatus;
  if (action === 'pause') { if (!c.published) return 'unpublished'; status = 'paused'; }
  else if (action === 'resume') { if (!c.published) return 'unpublished'; status = 'active'; }
  else if (action === 'archive') status = 'archived';
  else status = c.published ? 'paused' : 'draft';
  await (await sql()).run('UPDATE campaigns SET status=?, updated_at=?, updated_by=? WHERE id=?', [status, Date.now(), by, id]);
  return getCampaign(id);
}

export type Revision = { id: string; version: number; kind: string; note: string; createdAt: number; createdBy: string; blocks: number };
export async function listRevisions(id: string): Promise<Revision[]> {
  const rows = await (await sql()).all<{ id: string; version: number; kind: string; doc: string; note: string | null; created_at: number; created_by: string | null }>(
    'SELECT id, version, kind, doc, note, created_at, created_by FROM campaign_revisions WHERE campaign_id=? ORDER BY created_at DESC LIMIT 100', [id]);
  return rows.map(r => ({ id: r.id, version: Number(r.version), kind: r.kind, note: r.note || '', createdAt: Number(r.created_at), createdBy: r.created_by || '', blocks: parseDoc(r.doc)?.blocks.length || 0 }));
}
export async function getRevisionDoc(id: string, revId: string): Promise<CampaignDoc | null> {
  const r = await (await sql()).get<{ doc: string }>('SELECT doc FROM campaign_revisions WHERE id=? AND campaign_id=?', [revId, id]);
  return r ? parseDoc(r.doc) : null;
}

/** Khôi phục một phiên bản cũ vào bản nháp; publish = xuất bản luôn (ghi lịch sử loại 'rollback'). */
export async function rollbackCampaign(id: string, revId: string, by: string, publish: boolean): Promise<Campaign | null> {
  const doc = await getRevisionDoc(id, revId);
  if (!doc) return null;
  const s = await sql();
  const cur = await s.get<{ version: number }>('SELECT version FROM campaigns WHERE id=?', [id]);
  if (!cur) return null;
  const saved = await saveDraft(id, doc, Number(cur.version), by);
  if (!saved || saved === 'conflict') return null;
  if (!publish) return saved;
  const out = await publishCampaign(id, by, { note: 'Khôi phục phiên bản trước' });
  if (out) await s.run(`UPDATE campaign_revisions SET kind='rollback' WHERE campaign_id=? AND version=? AND kind='publish'`, [id, out.version]);
  return out;
}

export async function duplicateCampaign(id: string, by: string): Promise<Campaign | null> {
  const c = await getCampaign(id);
  if (!c) return null;
  for (let i = 2; i < 50; i++) {
    const r = await createCampaign({ name: `${c.name} (bản sao)`.slice(0, 200), slug: `${c.slug.slice(0, 76).replace(/-+$/, '')}-${i}`, category: c.category, owner: c.owner, doc: c.draft }, by);
    if (r !== 'slug') return r;
  }
  return null;
}

export async function deleteCampaign(id: string): Promise<'published' | boolean> {
  const s = await sql();
  const r = await s.get<{ published_at: number | null }>('SELECT published_at FROM campaigns WHERE id=?', [id]);
  if (!r) return false;
  if (r.published_at) return 'published';
  await s.run('DELETE FROM campaign_revisions WHERE campaign_id=?', [id]);
  await s.run('DELETE FROM campaigns WHERE id=?', [id]);
  return true;
}

/* ------------------------------------------------------------ Cài đặt phân hệ */
export async function campaignSetting(name: string): Promise<string> {
  try { return (await (await sql()).get<{ value: string }>('SELECT value FROM campaign_settings WHERE name=?', [name]))?.value || ''; } catch { return ''; }
}
export async function setCampaignSetting(name: string, value: string, by = '') {
  const s = await sql(), now = Date.now();
  if (await s.get('SELECT name FROM campaign_settings WHERE name=?', [name])) await s.run('UPDATE campaign_settings SET value=?, updated_at=?, updated_by=? WHERE name=?', [value, now, by, name]);
  else await s.run('INSERT INTO campaign_settings(name, value, updated_at, updated_by) VALUES(?,?,?,?)', [name, value, now, by]);
}

/** Chiến dịch đang chạy (bản xuất bản) cho trang /campaign/ và sitemap */
export async function liveCampaigns(now = Date.now()): Promise<{ slug: string; name: string; category: string; updatedAt: number; doc: CampaignDoc }[]> {
  try {
    const rows = await (await sql()).all<Row>(`SELECT * FROM campaigns WHERE published IS NOT NULL AND (status='active' OR (status='scheduled' AND publish_at<=?)) ORDER BY published_at DESC LIMIT 100`, [now]);
    return rows.map(r => ({ slug: r.slug, name: r.name, category: r.category || '', updatedAt: Number(r.published_at || r.updated_at), doc: parseDoc(r.published)! }));
  } catch { return []; }
}
