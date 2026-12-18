/**
 * Lưu hồ sơ nhân sự nội bộ (bảng staff_hr, migration 13). CHỈ MÁY CHỦ dùng — không import từ component trình duyệt.
 * Ngày sinh vẫn ở bảng staff_private (lib/staff-private.ts).
 * HR_SEED: danh bạ nhân sự ban đầu (từ trang Nhân sự admin.danava.vn, 18/12/2026); dùng khi người đó chưa có dòng trong bảng.
 * Lưu lần đầu → dòng trong bảng thay cho dữ liệu ban đầu.
 */
import { db } from './database.ts';
import { birthdays, setBirthday } from './staff-private.ts';
import { cleanHr, emptyHr, type StaffHr, type StaffHrRecord } from './staff-hr.ts';

export const HR_TABLE = {
  mysql: 'CREATE TABLE IF NOT EXISTS staff_hr (staff_id VARCHAR(100) PRIMARY KEY, json TEXT NOT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
  sqlite: 'CREATE TABLE IF NOT EXISTS staff_hr (staff_id TEXT PRIMARY KEY, json TEXT NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT)'
};
let ready = false;
async function sql() {
  const s = await db();
  if (!ready) { await s.run(s.kind === 'mysql' ? HR_TABLE.mysql : HR_TABLE.sqlite); ready = true; }
  return s;
}

type Seed = Partial<StaffHr> & { birthday?: string };
/** Mã = mã thành viên trên trang Đội ngũ (lib/team-seed.ts); người có name là nhân sự nội bộ (không có trên website). */
const HR_SEED: Record<string, Seed> = {
  'doan-thi-ngoc-han': { level: 'nhan-vien', dept: 'Kỹ thuật', phone: '0965508016' },
  'le-minh-nga': { level: 'lanh-dao', dept: 'Vận hành', phone: '0988020702', email: 'lee.svana@gmail.com', birthday: '04/06' },
  'le-tan-thanh': { level: 'lanh-dao', dept: 'Vận hành', phone: '0935917677', email: 'tanthanhdanava@gmail.com', birthday: '08/06' },
  'nguyen-nam-hung': { level: 'ctv', dept: 'Kỹ thuật', phone: '0971120038', email: 'namhung03022005@gmail.com', birthday: '03/02' },
  'pham-thi-nhu-y': { name: 'Phạm Thị Như Ý', role: 'Nhân viên', level: 'nhan-vien', dept: 'MKT & CSKH', phone: '0387765830', email: 'nhuypham162003@gmail.com', birthday: '06/01' },
  'pham-thi-trang': { level: 'lanh-dao', dept: 'Tài chính', phone: '0978583910', email: 'trangpt1091@gmail.com', birthday: '10/10' },
  'phan-trong-dong': { level: 'lanh-dao', dept: 'Vận hành', phone: '0931998586', birthday: '02/07' },
  'phi-manh-cuong': { level: 'quan-ly', dept: 'Kinh doanh', phone: '0983398909' },
  'tran-danh-dai': { level: 'lanh-dao', dept: 'Kỹ thuật', phone: '0376105158', email: 'daihc2011@gmail.com', code: 'DNV-002', birthday: '15/07' },
  'tran-danh-nam': { level: 'quan-ly', dept: 'Vận hành', phone: '0792591290', email: 'namxuantin@gmail.com', birthday: '16/12' },
};

type Row = { staff_id: string; json: string; updated_at: number; updated_by: string | null };

/** Toàn bộ hồ sơ nội bộ: dòng đã lưu, hoặc dữ liệu ban đầu; kèm ngày sinh */
export async function listHr(): Promise<StaffHrRecord[]> {
  const s = await sql();
  const rows = await s.all<Row>('SELECT staff_id, json, updated_at, updated_by FROM staff_hr');
  const bdays = await birthdays();
  const out = new Map<string, StaffHrRecord>();
  for (const [id, seed] of Object.entries(HR_SEED)) {
    const { birthday, ...hr } = seed;
    out.set(id, { ...emptyHr(), ...hr, id, birthday: bdays[id] || birthday || '', updatedAt: 0, updatedBy: '' });
  }
  for (const r of rows) {
    try { out.set(r.staff_id, { ...emptyHr(), ...(JSON.parse(r.json) as StaffHr), id: r.staff_id, birthday: bdays[r.staff_id] || '', updatedAt: Number(r.updated_at), updatedBy: r.updated_by || '' }); } catch { /* dòng hỏng: bỏ qua */ }
  }
  // Ngày sinh nhập ở Hồ sơ năng lực cho người chưa có hồ sơ nội bộ
  for (const [id, b] of Object.entries(bdays)) if (!out.has(id)) out.set(id, { ...emptyHr(), id, birthday: b, updatedAt: 0, updatedBy: '' });
  return [...out.values()];
}

export async function saveHr(id: string, hr: StaffHr, birthday: string, by: string) {
  const s = await sql();
  const json = JSON.stringify(cleanHr(hr)), now = Date.now();
  if (await s.get('SELECT staff_id FROM staff_hr WHERE staff_id=?', [id])) await s.run('UPDATE staff_hr SET json=?, updated_at=?, updated_by=? WHERE staff_id=?', [json, now, by, id]);
  else await s.run('INSERT INTO staff_hr(staff_id, json, updated_at, updated_by) VALUES(?, ?, ?, ?)', [id, json, now, by]);
  await setBirthday(id, birthday);
  return now;
}
