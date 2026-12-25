import { NextResponse } from 'next/server';
import { requirePermission, actorOf } from '@/lib/auth';
import { getContent, getLeadAssignee, getLeads, logAction, saveLeadAssignment } from '@/lib/database';
import { listHr } from '@/lib/staff-hr-db';
import { listUsers } from '@/lib/users';
import { LEAD_STATUSES, assignChange, assigneeError, assigneeShort, buildLeadAssignees } from '@/lib/lead-assign';

export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };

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
  const leads = await getLeads(limit);

  return NextResponse.json({ leads }, { headers: noStore });
}

/**
 * Cập nhật một yêu cầu tư vấn: { id, assigned_to?, status?, assigned_note? }.
 * assigned_to: '' = bỏ phân công. Trạng thái tính lại ở máy chủ (có người → "Đã phân công", bỏ người → "Mới").
 * Trả về { ok, lead: { assigned_to, status, assigned_note } } là dữ liệu đã lưu thật.
 */
export async function PATCH(req: Request) {
  // Thay đổi dữ liệu phải cùng nguồn gốc và có mã CSRF của phiên
  const user = await requirePermission(req, 'leads.write', true);
  if (user instanceof Response) return user;

  let body: { id?: unknown; assigned_to?: unknown; status?: unknown; assigned_note?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Không đọc được dữ liệu gửi lên.' }, { status: 400 }); }
  const { id, assigned_to, status, assigned_note } = body;
  if (!id || typeof id !== 'string' || id.length > 100) {
    return NextResponse.json({ error: 'Thiếu mã yêu cầu tư vấn.' }, { status: 400 });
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
