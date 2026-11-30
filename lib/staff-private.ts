/**
 * Thông tin nội bộ của thành viên Đội ngũ (bảng staff_private) — KHÔNG thuộc nội dung website (SiteData được gửi ra trình duyệt).
 * Hiện chỉ có ngày sinh (dd/mm). Chỉ API admin đọc/ghi: quản trị/biên tập với mọi người, nhân viên với chính mình.
 */
import { db } from './database.ts';

export const BIRTHDAY = /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])$/;

/** Bảng tạo bởi migration 4 (lib/database.ts); tạo lại ở đây cho server chạy từ trước khi có migration. */
async function sql() {
  const s = await db();
  await s.run(s.kind === 'mysql'
    ? 'CREATE TABLE IF NOT EXISTS staff_private (staff_id VARCHAR(100) PRIMARY KEY, birthday VARCHAR(5) NULL, updated_at BIGINT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
    : 'CREATE TABLE IF NOT EXISTS staff_private (staff_id TEXT PRIMARY KEY, birthday TEXT, updated_at INTEGER NOT NULL)');
  return s;
}

export async function birthdays(): Promise<Record<string, string>> {
  const rows = await (await sql()).all<{ staff_id: string; birthday: string | null }>('SELECT staff_id, birthday FROM staff_private');
  return Object.fromEntries(rows.filter(r => r.birthday).map(r => [r.staff_id, r.birthday as string]));
}

export async function setBirthday(staffId: string, birthday: string) {
  const s = await sql();
  if (await s.get('SELECT staff_id FROM staff_private WHERE staff_id=?', [staffId])) await s.run('UPDATE staff_private SET birthday=?, updated_at=? WHERE staff_id=?', [birthday || null, Date.now(), staffId]);
  else await s.run('INSERT INTO staff_private(staff_id, birthday, updated_at) VALUES(?, ?, ?)', [staffId, birthday || null, Date.now()]);
}
