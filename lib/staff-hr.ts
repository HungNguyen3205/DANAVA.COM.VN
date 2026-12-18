/**
 * Hồ sơ nhân sự nội bộ (danh bạ admin): kiểu dữ liệu + kiểm tra. Dùng được ở trình duyệt — KHÔNG chứa dữ liệu thật.
 * Dữ liệu lưu ở bảng staff_hr (lib/staff-hr-db.ts, chỉ máy chủ), không thuộc nội dung website công khai.
 */
export const HR_LEVELS = { 'lanh-dao': 'Ban lãnh đạo', 'co-van': 'Cố vấn', 'quan-ly': 'Quản lý', 'nhan-vien': 'Nhân viên', ctv: 'Cộng tác viên (CTV)' } as const;
export type HrLevel = keyof typeof HR_LEVELS;
export const HR_STATUS = { 'dang-lam': 'Đang làm việc', 'tam-nghi': 'Tạm nghỉ', 'nghi-viec': 'Đã nghỉ việc' } as const;
export type HrStatus = keyof typeof HR_STATUS;

/** Thông tin nội bộ của một người. name/role chỉ dùng cho người không có trên trang Đội ngũ (nhân sự nội bộ). */
export type StaffHr = {
  level: HrLevel | ''; dept: string; phone: string; email: string; code: string; status: HrStatus;
  name?: string; role?: string;
};
export type StaffHrRecord = StaffHr & { id: string; birthday: string; updatedAt: number; updatedBy: string };

export const HR_ID = /^[a-z0-9][a-z0-9-]{0,99}$/;
export const HR_BIRTHDAY = /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])$/;
const PHONE = /^[0-9+ .()-]{0,20}$/;
const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,80}\.[a-z]{2,}$/i;

export const emptyHr = (): StaffHr => ({ level: '', dept: '', phone: '', email: '', code: '', status: 'dang-lam' });

/** Lỗi (tiếng Việt) hoặc '' nếu hợp lệ */
export function staffHrError(v: unknown): string {
  if (!v || typeof v !== 'object') return 'Thiếu thông tin nhân sự.';
  const x = v as Record<string, unknown>;
  const str = (k: string, max: number) => x[k] === undefined || (typeof x[k] === 'string' && (x[k] as string).length <= max);
  if (!(x.level === '' || (typeof x.level === 'string' && x.level in HR_LEVELS))) return 'Cấp bậc không hợp lệ.';
  if (!(typeof x.status === 'string' && x.status in HR_STATUS)) return 'Trạng thái không hợp lệ.';
  if (!str('dept', 80)) return 'Phòng ban tối đa 80 ký tự.';
  if (!str('code', 30)) return 'Mã nhân viên tối đa 30 ký tự.';
  if (!str('name', 150) || !str('role', 150)) return 'Họ tên / chức danh tối đa 150 ký tự.';
  if (typeof x.phone !== 'string' || !PHONE.test(x.phone)) return 'Số điện thoại chỉ gồm chữ số (tối đa 20 ký tự).';
  if (typeof x.email !== 'string' || (x.email !== '' && (x.email.length > 150 || !EMAIL.test(x.email)))) return 'Email chưa đúng định dạng.';
  return '';
}

/** Chỉ giữ các trường đã biết, cắt khoảng trắng */
export function cleanHr(v: StaffHr): StaffHr {
  const t = (s: string | undefined) => (s || '').trim();
  const out: StaffHr = { level: v.level, dept: t(v.dept), phone: t(v.phone), email: t(v.email), code: t(v.code), status: v.status };
  if (t(v.name)) out.name = t(v.name);
  if (t(v.role)) out.role = t(v.role);
  return out;
}
