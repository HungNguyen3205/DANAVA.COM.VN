import { NextResponse } from 'next/server';
import { requirePermission, actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { MAILBOX_ID, cleanAppPassword, cleanMailbox } from '@/lib/crm-mailbox';
import { deleteMailbox, listMailboxes, saveMailbox } from '@/lib/crm-mailbox-db';
import { listCustomers } from '@/lib/crm-db';

/**
 * Hộp thư gửi email nhắc gia hạn (nhiều Gmail). Xem danh sách: GET /api/admin/crm/remind/ (không có mật khẩu).
 * Thêm / sửa / xoá chỉ dành cho người có quyền quản trị hệ thống (system.manage).
 * POST { item, pass }             → thêm hộp thư (pass = mật khẩu ứng dụng Gmail, mã hoá trước khi lưu)
 * PUT  { id, item, pass }         → sửa; pass '' = giữ mật khẩu cũ
 * DELETE ?id=                     → xoá (không cho xoá khi còn khách dùng hộp thư này)
 * Nhật ký thao tác chỉ ghi tên đơn vị + địa chỉ hộp thư, không bao giờ ghi mật khẩu.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });

async function save(req: Request, edit: boolean) {
  if (Number(req.headers.get('content-length') || 0) > 10_000) return new Response(null, { status: 413 });
  const user = await requirePermission(req, 'system.manage', true);
  if (user instanceof Response) return user;
  let v: { id?: unknown; item?: unknown; pass?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  const id = edit ? (typeof v.id === 'string' && MAILBOX_ID.test(v.id) ? v.id : null) : '';
  if (id === null) return bad('Thiếu mã hộp thư.');
  const x = cleanMailbox(v.item);
  if (typeof x === 'string') return bad(x);
  let pass = '';
  if (!edit || (typeof v.pass === 'string' && v.pass.trim())) {
    const p = cleanAppPassword(v.pass, x.host);
    if (typeof p !== 'string') return bad(p.error);
    pass = p;
  }
  const actor = actorOf(user);
  const r = await saveMailbox(id, x, pass, actor.name);
  if (typeof r === 'string') return bad(r);
  await logAction(actor, edit ? 'crm-sua-hop-thu' : 'crm-them-hop-thu', `${r.name} <${r.email}>`, pass && edit ? 'Đổi mật khẩu ứng dụng' : '');
  return NextResponse.json({ item: r }, { headers: noStore });
}
export const POST = (req: Request) => save(req, false);
export const PUT = (req: Request) => save(req, true);

export async function DELETE(req: Request) {
  const user = await requirePermission(req, 'system.manage', true);
  if (user instanceof Response) return user;
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!MAILBOX_ID.test(id)) return bad('Thiếu mã hộp thư.');
  const box = (await listMailboxes()).find(m => m.id === id);
  if (!box) return bad('Không tìm thấy hộp thư.', 404);
  const using = (await listCustomers()).filter(c => c.mailbox === id);
  if (using.length) return bad(`Còn ${using.length} khách đang gửi từ hộp thư này (ví dụ: ${using.slice(0, 3).map(c => c.name).join(', ')}). Đổi hộp thư gửi cho các khách đó trước.`, 409);
  await deleteMailbox(id);
  await logAction(actorOf(user), 'crm-xoa-hop-thu', `${box.name} <${box.email}>`, '');
  return NextResponse.json({ ok: true }, { headers: noStore });
}
