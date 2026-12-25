/**
 * Phân công người chăm sóc cho Yêu cầu tư vấn (admin → Khách hàng → Yêu cầu tư vấn).
 * Hàm thuần, dùng chung cho API (app/api/admin/leads/route.ts) và lib/database.ts; có test ở tests/lead-assign.test.ts.
 *
 * Danh sách người chăm sóc lấy từ nguồn sẵn có, không tạo danh sách nhân sự mới:
 *  - Đội ngũ (nội dung đã xuất bản, data.staff) — bỏ người có hồ sơ nhân sự "Đã nghỉ việc" (bảng staff_hr);
 *  - tài khoản admin đang hoạt động có quyền xử lý khách hàng (leads.write) nhưng chưa gắn với ai trong Đội ngũ.
 * Giá trị lưu ở leads.assigned_to là chữ "Tên — Chức danh" (giống dữ liệu cũ) để phân công trước đây vẫn hiển thị đúng.
 */
import { can, type Role } from './permissions.ts';

export type LeadStatus = 'new' | 'assigned' | 'contacted' | 'completed';
export const LEAD_STATUSES: LeadStatus[] = ['new', 'assigned', 'contacted', 'completed'];

export type LeadAssignState = { assigned_to: string; status: string; assigned_note: string };
export type LeadAssignUpdate = { assigned_to?: string; status?: string; assigned_note?: string };

/** Nhãn một người chăm sóc: "Tên — Chức danh" (không có chức danh thì chỉ tên). */
export function assigneeLabel(name: string, role?: string) {
  const n = name.trim(), r = (role || '').trim();
  return r ? `${n} — ${r}` : n;
}

/** Tên ngắn để hiện trong bảng: phần trước dấu "—". */
export const assigneeShort = (v: string) => v.split('—')[0].trim();

/** Danh sách người có thể nhận chăm sóc khách. Không trùng, giữ thứ tự Đội ngũ trước, tài khoản sau. */
export function buildLeadAssignees(
  staff: { id: string; name: string; role?: string }[],
  hr: { id: string; status?: string }[],
  users: { name: string; role: Role; active: boolean; staffId?: string }[]
): string[] {
  const left = new Set(hr.filter(h => h.status === 'nghi-viec').map(h => h.id));
  const staffIds = new Set(staff.map(p => p.id));
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (label: string) => {
    const key = label.toLowerCase();
    if (!label || seen.has(key)) return;
    seen.add(key);
    out.push(label);
  };
  for (const p of staff) if (p.name?.trim() && !left.has(p.id)) add(assigneeLabel(p.name, p.role));
  // Tài khoản đã gắn với một người trong Đội ngũ thì đã có ở trên (hoặc đã nghỉ việc) → không thêm lần nữa
  for (const u of users) if (u.active && can(u.role, 'leads.write') && !(u.staffId && staffIds.has(u.staffId)) && u.name?.trim()) add(u.name.trim());
  return out;
}

/**
 * Trạng thái sau khi lưu, theo quy tắc phân công (luôn tính ở máy chủ):
 *  - có người chăm sóc mà trạng thái là "Mới" → "Đã phân công";
 *  - bỏ người chăm sóc mà trạng thái là "Đã phân công" → về "Mới";
 *  - "Đang trao đổi" / "Hoàn tất" giữ nguyên khi đổi hoặc bỏ người chăm sóc.
 */
export function nextLeadState(current: Partial<LeadAssignState>, update: LeadAssignUpdate): LeadAssignState {
  const assigned_to = (update.assigned_to !== undefined ? update.assigned_to : current.assigned_to || '').trim();
  const assigned_note = update.assigned_note !== undefined ? update.assigned_note : current.assigned_note || '';
  let status = update.status !== undefined ? update.status : current.status || 'new';
  if (assigned_to && status === 'new') status = 'assigned';
  if (!assigned_to && status === 'assigned') status = 'new';
  return { assigned_to, status, assigned_note };
}

/** Loại thay đổi người chăm sóc, để ghi nhật ký. */
export function assignChange(before: string, after: string): 'assign' | 'reassign' | 'unassign' | 'none' {
  const b = (before || '').trim(), a = (after || '').trim();
  if (a === b) return 'none';
  if (!a) return 'unassign';
  return b ? 'reassign' : 'assign';
}

/**
 * Kiểm tra người chăm sóc gửi lên: rỗng (bỏ phân công), người trong danh sách, hoặc giữ nguyên người đang phụ trách
 * (dữ liệu cũ / người đã đổi tên vẫn lưu lại được các thay đổi khác). Trả về lỗi tiếng Việt hoặc ''.
 */
export function assigneeError(value: string, current: string, allowed: string[]): string {
  const v = value.trim();
  if (!v || v === (current || '').trim()) return '';
  return allowed.includes(v) ? '' : 'Người chăm sóc không có trong danh sách nhân sự. Tải lại trang rồi chọn lại.';
}
