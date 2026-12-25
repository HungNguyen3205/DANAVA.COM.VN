/**
 * Thêm / sửa / xóa Yêu cầu tư vấn trong admin (Khách hàng → Yêu cầu tư vấn).
 * Hàm thuần, dùng chung cho API (app/api/admin/leads/route.ts) và lib/database.ts; có test ở tests/lead-edit.test.ts.
 *
 * Xóa = XÓA MỀM (khôi phục được), không đổi cấu trúc database:
 *  - yêu cầu bị xóa được đánh dấu ngay ở cột status: "trash:<trạng thái cũ>:<thời điểm xóa ms>" (≤ 32 ký tự, vừa cột VARCHAR(32));
 *  - khôi phục = trả lại đúng trạng thái cũ; mọi danh sách / số đếm / thông báo đều lọc bằng LEAD_ALIVE_SQL;
 *  - chỉ "Xóa vĩnh viễn" trong Thùng rác mới thật sự xóa dòng (quyền system.manage).
 * Bản build cũ (chưa có Thùng rác) đọc được database này bình thường: yêu cầu đã xóa hiện ra với trạng thái lạ, không mất dữ liệu.
 */
import { isValidPhoneNumber } from './contact-services.ts';
import { LEAD_STATUSES } from './lead-assign.ts';

export const LEAD_TRASH_PREFIX = 'trash:';
/** Điều kiện SQL: yêu cầu chưa bị đưa vào Thùng rác (status có thể NULL ở dữ liệu rất cũ). */
export const LEAD_ALIVE_SQL = "(status IS NULL OR status NOT LIKE 'trash:%')";
/** Điều kiện SQL: yêu cầu đang nằm trong Thùng rác. */
export const LEAD_TRASH_SQL = "status LIKE 'trash:%'";
/** Nguồn ghi cho yêu cầu nhập tay trong admin (khách gọi điện, gặp trực tiếp…). */
export const LEAD_MANUAL_SOURCE = 'Quản trị: nhập tay';

/** Giá trị status khi đưa vào Thùng rác: nhớ trạng thái cũ và thời điểm xóa. */
export function trashStatus(prev: string | null | undefined, at = Date.now()): string {
  const p = (LEAD_STATUSES as string[]).includes(prev || '') ? prev! : 'new';
  return `${LEAD_TRASH_PREFIX}${p}:${Math.floor(at)}`;
}

/** Đọc status: trong Thùng rác → { prev, at }; còn hoạt động → null. */
export function parseTrash(status: string | null | undefined): { prev: string; at: number } | null {
  const m = /^trash:([a-z]*):(\d{1,15})$/.exec(status || '');
  if (!m) return (status || '').startsWith(LEAD_TRASH_PREFIX) ? { prev: 'new', at: 0 } : null;
  return { prev: (LEAD_STATUSES as string[]).includes(m[1]) ? m[1] : 'new', at: Number(m[2]) };
}

export const isTrashed = (status: string | null | undefined) => (status || '').startsWith(LEAD_TRASH_PREFIX);

/** Các trường sửa được (tên cột trong bảng leads). */
export const LEAD_EDIT_FIELDS = ['name', 'phone', 'email', 'business_type', 'service', 'message'] as const;
export type LeadEditField = (typeof LEAD_EDIT_FIELDS)[number];
export type LeadInfo = Record<LeadEditField, string>;

/** Nhãn tiếng Việt của trường (ghi nhật ký: chỉ tên trường, không ghi giá trị). */
export const LEAD_FIELD_LABEL: Record<LeadEditField, string> = {
  name: 'họ tên', phone: 'điện thoại', email: 'email', business_type: 'mô hình', service: 'nhu cầu', message: 'lời nhắn'
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : v === undefined || v === null ? '' : null);

/**
 * Kiểm tra thông tin khách (cùng quy tắc với form công khai app/api/lead/route.ts):
 * họ tên 2–150 ký tự, điện thoại bắt buộc (số Việt Nam hợp lệ hoặc 9–15 chữ số, ≤ 25 ký tự), email đúng dạng nếu có (≤ 200),
 * mô hình ≤ 150, nhu cầu ≤ 200, lời nhắn ≤ 5.000 (nhập tay trong admin: lời nhắn không bắt buộc).
 * Trả về dữ liệu sạch hoặc chuỗi lỗi tiếng Việt.
 */
export function cleanLeadInfo(body: Record<string, unknown>): LeadInfo | string {
  const v = {} as LeadInfo;
  for (const f of LEAD_EDIT_FIELDS) {
    const t = text(body[f]);
    if (t === null) return 'Dữ liệu không hợp lệ.';
    v[f] = t;
  }
  v.name = v.name.replace(/\s+/g, ' ');
  if (v.name.length < 2 || v.name.length > 150) return 'Họ và tên cần từ 2 đến 150 ký tự.';
  const digits = v.phone.replace(/\D/g, '');
  if (!v.phone || v.phone.length > 25 || !(isValidPhoneNumber(v.phone) || (digits.length >= 9 && digits.length <= 15 && /^[+\d\s.\-()]+$/.test(v.phone)))) {
    return 'Số điện thoại chưa đúng (từ 9 đến 12 chữ số, ví dụ 0935 917 677).';
  }
  v.email = v.email.toLowerCase();
  if (v.email && (v.email.length > 200 || !EMAIL.test(v.email))) return 'Địa chỉ email không đúng định dạng.';
  if (v.business_type.length > 150) return 'Mô hình kinh doanh tối đa 150 ký tự.';
  if (v.service.length > 200) return 'Nhu cầu / dịch vụ tối đa 200 ký tự.';
  if (v.message.length > 5000) return 'Lời nhắn tối đa 5.000 ký tự.';
  return v;
}

/** Tên các trường đã đổi (để ghi nhật ký và báo lại). */
export function changedFields(before: Partial<Record<LeadEditField, string | null | undefined>>, after: LeadInfo): LeadEditField[] {
  return LEAD_EDIT_FIELDS.filter(f => (before[f] || '') !== after[f]);
}

/** Chi tiết nhật ký khi sửa: chỉ tên trường đã đổi, KHÔNG ghi giá trị (không lộ SĐT / email / lời nhắn của khách). */
export function editLogDetail(changed: LeadEditField[]): string {
  return changed.length ? `sửa: ${changed.map(f => LEAD_FIELD_LABEL[f]).join(', ')}` : 'không đổi';
}
