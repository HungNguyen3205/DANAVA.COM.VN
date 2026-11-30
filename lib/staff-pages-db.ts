/**
 * Lưu hồ sơ năng lực (bảng staff_pages) — tách khỏi nội dung website để nhân viên tự soạn hồ sơ của mình
 * mà không cần quyền sửa nội dung chung. Hồ sơ hiện trên website ngay khi bật "Hiển thị".
 */
import { db } from './database.ts';
import { cleanPage, staffPageError, type StaffPage } from './staff-page.ts';

export type StoredPage = { page: StaffPage; published: boolean; updatedAt: number; updatedBy: string };
type Row = { staff_id: string; json: string; published: number; updated_at: number; updated_by: string | null };

const toStored = (r: Row): StoredPage | null => {
  try {
    const page = JSON.parse(r.json) as StaffPage;
    if (staffPageError(page)) return null;
    return { page, published: !!Number(r.published), updatedAt: Number(r.updated_at), updatedBy: r.updated_by || '' };
  } catch { return null; }
};

export async function getStaffPage(staffId: string): Promise<StoredPage | null> {
  const r = await (await db()).get<Row>('SELECT * FROM staff_pages WHERE staff_id=?', [staffId]);
  return r ? toStored(r) : null;
}

/** Hồ sơ đang hiển thị trên website (null khi chưa soạn, đang tắt hoặc không đọc được database → website hiện danh thiếp tự động). */
export async function publicStaffPage(staffId: string): Promise<StaffPage | null> {
  try {
    const s = await getStaffPage(staffId);
    if (!s?.published) return null;
    return s.page.layout === 'card' || s.page.blocks.some(b => !b.hidden) ? s.page : null;
  } catch { return null; }
}

export async function listStaffPages(): Promise<Record<string, Omit<StoredPage, 'page'>>> {
  const rows = await (await db()).all<Omit<Row, 'json'>>('SELECT staff_id, published, updated_at, updated_by FROM staff_pages');
  return Object.fromEntries(rows.map(r => [r.staff_id, { published: !!Number(r.published), updatedAt: Number(r.updated_at), updatedBy: r.updated_by || '' }]));
}

export async function saveStaffPage(staffId: string, page: StaffPage, published: boolean, by: string) {
  const sql = await db();
  const json = JSON.stringify(cleanPage(page)).normalize('NFC');
  const now = Date.now();
  if (await sql.get('SELECT staff_id FROM staff_pages WHERE staff_id=?', [staffId])) {
    await sql.run('UPDATE staff_pages SET json=?, published=?, updated_at=?, updated_by=? WHERE staff_id=?', [json, published ? 1 : 0, now, by.slice(0, 150), staffId]);
  } else {
    await sql.run('INSERT INTO staff_pages(staff_id, json, published, updated_at, updated_by) VALUES(?, ?, ?, ?, ?)', [staffId, json, published ? 1 : 0, now, by.slice(0, 150)]);
  }
  return now;
}

export async function deleteStaffPage(staffId: string) {
  await (await db()).run('DELETE FROM staff_pages WHERE staff_id=?', [staffId]);
}
