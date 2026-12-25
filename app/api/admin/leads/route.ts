import { NextResponse } from 'next/server';
import { requirePermission, actorOf } from '@/lib/auth';
import { createLeadManual, getContent, getLeadAssignee, getLeads, logAction, purgeLead, restoreLead, saveLeadAssignment, trashLead, updateLeadInfo } from '@/lib/database';
import { LEAD_MANUAL_SOURCE, cleanLeadInfo, editLogDetail } from '@/lib/lead-edit';
import { listHr } from '@/lib/staff-hr-db';
import { listUsers } from '@/lib/users';
import { LEAD_STATUSES, assignChange, assigneeError, assigneeShort, buildLeadAssignees } from '@/lib/lead-assign';

export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };
/** Biểu mẫu lớn nhất (lời nhắn ≤ 5.000 ký tự + các trường khác) còn xa giới hạn này. */
const MAX_BODY = 32_000;
/** Xóa vĩnh viễn (chỉ trong Thùng rác) cần quyền quản trị hệ thống — nhân viên kinh doanh chỉ xóa vào Thùng rác được. */
const PURGE_PERMISSION = 'system.manage' as const;

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });

/** Đọc JSON gửi lên, có giới hạn kích thước. Lỗi → Response. */
async function readBody(req: Request): Promise<Record<string, unknown> | Response> {
  if (Number(req.headers.get('content-length') || 0) > MAX_BODY) return bad('Nội dung quá dài.', 413);
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return bad('Nội dung quá dài.', 413);
    const v = JSON.parse(raw);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : bad('Không đọc được dữ liệu gửi lên.');
  } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
}
const validId = (id: unknown): id is string => typeof id === 'string' && !!id && id.length <= 100;

/** Người có thể nhận chăm sóc khách: Đội ngũ (bỏ người đã nghỉ việc) + tài khoản có quyền xử lý khách hàng (lib/lead-assign.ts). */
async function leadAssignees() {
  const [content, hr, users] = await Promise.all([getContent(), listHr().catch(() => []), listUsers().catch(() => [])]);
  return buildLeadAssignees(content.data.staff || [], hr, users);
}

export async function GET(req: Request) {
  const user = await requirePermission(req, 'leads.read');
  if (user instanceof Response) return user;

  const url = new URL(req.url);
  // Danh sách người chăm sóc cho ô "Người chăm sóc" (chỉ trả tên + chức danh, không có thông tin liên hệ)
  if (url.searchParams.get('view') === 'assignees') {
    return NextResponse.json({ assignees: await leadAssignees() }, { headers: noStore });
  }
  // Danh bạ và báo cáo nguồn khách cần đọc nhiều hơn danh sách thường
  const limit = Math.min(1000, Math.max(1, Number(url.searchParams.get('limit')) || 50));
  // Thùng rác: yêu cầu đã xóa mềm (status = trạng thái trước khi xóa, kèm deleted_at); danh sách thường không bao giờ có chúng
  const leads = await getLeads(limit, { trash: url.searchParams.get('view') === 'trash' });

  return NextResponse.json({ leads }, { headers: noStore });
}

/**
 * Thêm yêu cầu nhập tay (khách gọi điện…): { name, phone, email?, business_type?, service?, message?, assigned_to? }.
 * Nguồn ghi "Quản trị: nhập tay"; không gửi thông báo "khách mới". Trả về 201 { ok, lead }.
 */
export async function POST(req: Request) {
  const user = await requirePermission(req, 'leads.write', true);
  if (user instanceof Response) return user;
  const body = await readBody(req);
  if (body instanceof Response) return body;
  const info = cleanLeadInfo(body);
  if (typeof info === 'string') return bad(info);
  const assignee = body.assigned_to === undefined ? '' : body.assigned_to;
  if (typeof assignee !== 'string' || assignee.length > 150) return bad('Người phụ trách không hợp lệ.');
  try {
    if (assignee.trim()) {
      const problem = assigneeError(assignee, '', await leadAssignees());
      if (problem) return bad(problem);
    }
    const lead = await createLeadManual(info, LEAD_MANUAL_SOURCE, assignee.trim());
    // Nhật ký: không ghi tên / SĐT / email của khách — chỉ mã yêu cầu và người được giao
    await logAction(actorOf(user), 'them-khach-hang', lead.id, ['nhập tay', lead.assigned_to && `phân công: ${assigneeShort(lead.assigned_to)}`].filter(Boolean).join(', '));
    return NextResponse.json({ ok: true, message: 'Đã thêm yêu cầu tư vấn.', lead }, { status: 201, headers: noStore });
  } catch {
    return bad('Không lưu được. Thử lại sau ít phút.', 500);
  }
}

/**
 * Xóa một yêu cầu: { id } → vào Thùng rác (khôi phục được, quyền leads.write);
 * { id, permanent: true } → xóa vĩnh viễn, chỉ yêu cầu đã ở Thùng rác (quyền system.manage).
 */
export async function DELETE(req: Request) {
  const user = await requirePermission(req, 'leads.write', true);
  if (user instanceof Response) return user;
  const body = await readBody(req);
  if (body instanceof Response) return body;
  if (!validId(body.id)) return bad('Thiếu mã yêu cầu tư vấn.');
  const id = body.id;
  try {
    if (body.permanent === true) {
      const admin = await requirePermission(req, PURGE_PERMISSION, true);
      if (admin instanceof Response) return bad('Chỉ quản trị hệ thống mới xóa vĩnh viễn được.', 403);
      if (!(await purgeLead(id))) return bad('Không tìm thấy yêu cầu trong Thùng rác.', 404);
      await logAction(actorOf(user), 'xoa-vinh-vien-khach-hang', id, 'xóa vĩnh viễn từ Thùng rác');
      return NextResponse.json({ ok: true, message: 'Đã xóa vĩnh viễn.' }, { headers: noStore });
    }
    if (!(await trashLead(id))) return bad('Không tìm thấy yêu cầu tư vấn (có thể đã ở Thùng rác).', 404);
    await logAction(actorOf(user), 'xoa-khach-hang', id, 'chuyển vào Thùng rác');
    return NextResponse.json({ ok: true, message: 'Đã chuyển vào Thùng rác.' }, { headers: noStore });
  } catch {
    return bad('Không xóa được. Thử lại sau ít phút.', 500);
  }
}

/**
 * Cập nhật một yêu cầu tư vấn. Ba kiểu:
 *  - { id, action: 'restore' } → khôi phục từ Thùng rác về trạng thái cũ; trả { ok, status };
 *  - { id, info: { name, phone, email, business_type, service, message } } → sửa thông tin khách; trả { ok, lead, changed };
 *  - { id, assigned_to?, status?, assigned_note? } → phân công / tiến độ (như cũ).
 * assigned_to: '' = bỏ phân công. Trạng thái tính lại ở máy chủ (có người → "Đã phân công", bỏ người → "Mới").
 * Trả về { ok, lead: { assigned_to, status, assigned_note } } là dữ liệu đã lưu thật.
 */
export async function PATCH(req: Request) {
  // Thay đổi dữ liệu phải cùng nguồn gốc và có mã CSRF của phiên
  const user = await requirePermission(req, 'leads.write', true);
  if (user instanceof Response) return user;

  const raw = await readBody(req);
  if (raw instanceof Response) return raw;
  const body = raw as { id?: unknown; assigned_to?: unknown; status?: unknown; assigned_note?: unknown; action?: unknown; info?: unknown };
  const { id, assigned_to, status, assigned_note } = body;
  if (!validId(id)) {
    return NextResponse.json({ error: 'Thiếu mã yêu cầu tư vấn.' }, { status: 400 });
  }

  if (body.action !== undefined) {
    if (body.action !== 'restore') return bad('Thao tác không hợp lệ.');
    try {
      const restored = await restoreLead(id);
      if (!restored) return bad('Không tìm thấy yêu cầu trong Thùng rác.', 404);
      await logAction(actorOf(user), 'khoi-phuc-khach-hang', id, `khôi phục từ Thùng rác, trạng thái: ${restored}`);
      return NextResponse.json({ ok: true, message: 'Đã khôi phục yêu cầu.', status: restored }, { headers: noStore });
    } catch { return bad('Không khôi phục được. Thử lại sau ít phút.', 500); }
  }

  if (body.info !== undefined) {
    if (!body.info || typeof body.info !== 'object' || Array.isArray(body.info)) return bad('Dữ liệu không hợp lệ.');
    const info = cleanLeadInfo(body.info as Record<string, unknown>);
    if (typeof info === 'string') return bad(info);
    try {
      const saved = await updateLeadInfo(id, info);
      if (!saved) return bad('Không tìm thấy yêu cầu tư vấn (có thể đã bị xóa).', 404);
      // Nhật ký: chỉ tên trường đã đổi, không ghi giá trị
      if (saved.changed.length) await logAction(actorOf(user), 'sua-khach-hang', id, editLogDetail(saved.changed));
      return NextResponse.json({ ok: true, message: saved.changed.length ? 'Đã lưu thông tin khách.' : 'Không có gì thay đổi.', lead: saved.lead, changed: saved.changed }, { headers: noStore });
    } catch { return bad('Không lưu được. Thử lại sau ít phút.', 500); }
  }
  // Chỉ nhận đúng các trạng thái / kiểu dữ liệu của màn Yêu cầu tư vấn (components/adminData.ts → leadStatus)
  if (status !== undefined && !(typeof status === 'string' && (LEAD_STATUSES as string[]).includes(status))) return NextResponse.json({ error: 'Trạng thái không hợp lệ.' }, { status: 400 });
  if (assigned_to !== undefined && (typeof assigned_to !== 'string' || assigned_to.length > 150)) return NextResponse.json({ error: 'Người phụ trách không hợp lệ.' }, { status: 400 });
  if (assigned_note !== undefined && (typeof assigned_note !== 'string' || assigned_note.length > 2000)) return NextResponse.json({ error: 'Ghi chú tối đa 2.000 ký tự.' }, { status: 400 });

  try {
    // Người chăm sóc mới phải có trong danh sách nhân sự (giữ nguyên người cũ hoặc bỏ phân công thì luôn được)
    if (typeof assigned_to === 'string' && assigned_to.trim()) {
      const current = await getLeadAssignee(id);
      if (current === null) return NextResponse.json({ error: 'Không tìm thấy yêu cầu tư vấn.' }, { status: 404 });
      const problem = assigneeError(assigned_to, current, await leadAssignees());
      if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    }

    const saved = await saveLeadAssignment(id, { assigned_to, status, assigned_note });
    if (!saved) return NextResponse.json({ error: 'Không tìm thấy yêu cầu tư vấn.' }, { status: 404 });
    const { before, after } = saved;

    // Nhật ký: chỉ tên người chăm sóc và trạng thái, không ghi SĐT / email của khách
    const change = assignChange(before.assigned_to, after.assigned_to);
    const parts = [
      change === 'assign' && `phân công: ${assigneeShort(after.assigned_to)}`,
      change === 'reassign' && `đổi phụ trách: ${assigneeShort(before.assigned_to)} → ${assigneeShort(after.assigned_to)}`,
      change === 'unassign' && `bỏ phân công: ${assigneeShort(before.assigned_to)}`,
      before.status !== after.status && `trạng thái: ${before.status} → ${after.status}`,
      before.assigned_note !== after.assigned_note && 'sửa ghi chú'
    ].filter(Boolean).join(', ');
    const action = change === 'assign' ? 'phan-cong-khach-hang' : change === 'reassign' ? 'doi-phu-trach-khach-hang' : change === 'unassign' ? 'bo-phan-cong-khach-hang' : 'cap-nhat-khach-hang';
    await logAction(actorOf(user), action, id, parts || 'không đổi');

    const message = change === 'unassign' ? 'Đã bỏ phân công.' : change === 'reassign' ? 'Đã đổi người chăm sóc.' : change === 'assign' ? 'Đã phân công người chăm sóc.' : 'Đã lưu.';
    return NextResponse.json({ ok: true, message, lead: after }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: 'Không lưu được. Thử lại sau ít phút.' }, { status: 500 });
  }
}
