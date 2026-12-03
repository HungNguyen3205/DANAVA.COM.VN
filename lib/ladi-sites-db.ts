/**
 * Lưu sổ landing LadiPage (bảng ladi_sites, migration 5 trong lib/database.ts). Chỉ API admin gọi tới.
 * Mỗi landing một dòng, nội dung là JSON (LadiInput) để thêm trường sau này không cần đổi bảng.
 */
import { randomUUID } from 'node:crypto';
import { db } from './database.ts';
import { LADI_MAX, withDocs, type LadiInput, type LadiSite } from './ladi-sites.ts';

/** Bảng tạo bởi migration 5; tạo lại ở đây cho server đang chạy từ trước khi có migration. */
async function sql() {
  const s = await db();
  await s.run(s.kind === 'mysql'
    ? 'CREATE TABLE IF NOT EXISTS ladi_sites (id VARCHAR(40) PRIMARY KEY, json TEXT NOT NULL, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    : 'CREATE TABLE IF NOT EXISTS ladi_sites (id TEXT PRIMARY KEY, json TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT)');
  return s;
}

type Row = { id: string; json: string; created_at: number; updated_at: number; updated_by: string | null };
const toSite = (r: Row): LadiSite => ({ ...withDocs(JSON.parse(r.json) as LadiInput), id: r.id, createdAt: Number(r.created_at), updatedAt: Number(r.updated_at), updatedBy: r.updated_by || '' });

export async function listLadiSites(): Promise<LadiSite[]> {
  const rows = await (await sql()).all<Row>('SELECT id, json, created_at, updated_at, updated_by FROM ladi_sites ORDER BY updated_at DESC');
  return rows.map(toSite);
}

/** Thêm nhiều landing một lần. Trả về các landing vừa thêm, hoặc null nếu vượt giới hạn. */
export async function addLadiSites(items: LadiInput[], by: string): Promise<LadiSite[] | null> {
  const s = await sql();
  return s.tx(async t => {
    const count = Number((await t.get<{ n: number }>('SELECT COUNT(*) AS n FROM ladi_sites'))?.n || 0);
    if (count + items.length > LADI_MAX) return null;
    const now = Date.now();
    const out: LadiSite[] = [];
    for (const [i, x] of items.entries()) {
      const id = 'ldp_' + randomUUID().replace(/-/g, '').slice(0, 16);
      // Thứ tự: mục đầu tiên của lô hiện trên cùng
      const at = now + items.length - i;
      await t.run('INSERT INTO ladi_sites(id, json, created_at, updated_at, updated_by) VALUES(?, ?, ?, ?, ?)', [id, JSON.stringify(x), at, at, by]);
      out.push({ ...x, id, createdAt: at, updatedAt: at, updatedBy: by });
    }
    return out;
  });
}

export async function getLadiSite(id: string): Promise<LadiSite | null> {
  const row = await (await sql()).get<Row>('SELECT id, json, created_at, updated_at, updated_by FROM ladi_sites WHERE id=?', [id]);
  return row ? toSite(row) : null;
}

export async function updateLadiSite(id: string, x: LadiInput, by: string): Promise<LadiSite | null> {
  const s = await sql();
  const row = await s.get<Row>('SELECT id, json, created_at, updated_at, updated_by FROM ladi_sites WHERE id=?', [id]);
  if (!row) return null;
  const now = Date.now();
  await s.run('UPDATE ladi_sites SET json=?, updated_at=?, updated_by=? WHERE id=?', [JSON.stringify(x), now, by, id]);
  return { ...x, id, createdAt: Number(row.created_at), updatedAt: now, updatedBy: by };
}

export async function deleteLadiSite(id: string): Promise<boolean> {
  const s = await sql();
  if (!(await s.get('SELECT id FROM ladi_sites WHERE id=?', [id]))) return false;
  await s.run('DELETE FROM ladi_sites WHERE id=?', [id]);
  return true;
}
