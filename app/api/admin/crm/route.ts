import { NextResponse } from 'next/server';
import { requirePermission, actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { CRM_ID, cleanCustomer, crmFileIds, stampNotes, summarize } from '@/lib/crm';
import { addCustomer, deleteCustomer, getCustomer, listCustomers, updateCustomer } from '@/lib/crm-db';
import { removeLadiFiles } from '@/lib/ladi-files';
import { maybeAutoRun } from '@/lib/crm-remind-run';
import { listMailboxes } from '@/lib/crm-mailbox-db';

/** Hộp thư gửi khách chọn phải còn tồn tại. */
async function badMailbox(id: string) {
  return !!id && !(await listMailboxes()).some(m => m.id === id);
}

/**
 * CRM khách hàng (Quản trị → Khách hàng → Hồ sơ khách hàng). Dữ liệu nội bộ: không bao giờ lưu cache.
 * GET                         → { items }
 * GET ?count=1                → { due } số khách có sản phẩm sắp hết hạn / đã hết hạn (số trên menu)
 * GET ?id=                    → { item }
 * POST { item }               → thêm khách
 * PUT  { id, item, base }     → sửa (base = updatedAt lúc tải; người khác vừa sửa → 409)
 * DELETE ?id=                 → xoá khách (kèm file hợp đồng)
 * File hợp đồng: ./files/route.ts. Nhật ký thao tác chỉ ghi tên khách, không ghi số điện thoại / email.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });
const MAX_BODY = 600_000;

export async function GET(req: Request) {
  const user = await requirePermission(req, 'leads.read');
  if (user instanceof Response) return user;
  const q = new URL(req.url).searchParams;
  if (q.get('count')) {
    maybeAutoRun(); // gửi nhắc gia hạn hôm nay nếu chưa chạy (chạy nền, không chờ)
    const items = await listCustomers().catch(() => []);
    return NextResponse.json({ due: items.filter(c => { const s = summarize(c).state; return s === 'soon' || s === 'expired'; }).length }, { headers: noStore });
  }
  const id = q.get('id');
  if (id) {
    const item = CRM_ID.test(id) ? await getCustomer(id) : null;
    return item ? NextResponse.json({ item }, { headers: noStore }) : bad('Không tìm thấy khách hàng (có thể đã bị xoá).', 404);
  }
  return NextResponse.json({ items: await listCustomers() }, { headers: noStore });
}

async function body(req: Request) {
  if (Number(req.headers.get('content-length') || 0) > MAX_BODY) return null;
  const raw = await req.text();
  if (raw.length > MAX_BODY) return null;
  try { return JSON.parse(raw) as Record<string, unknown>; } catch { return undefined; }
}

export async function POST(req: Request) {
  const user = await requirePermission(req, 'leads.write', true);
  if (user instanceof Response) return user;
  const v = await body(req);
  if (v === null) return bad('Dữ liệu quá lớn.', 413);
  if (!v) return bad('Không đọc được dữ liệu gửi lên.');
  const x = cleanCustomer(v.item);
  if (typeof x === 'string') return bad(x);
  if (await badMailbox(x.mailbox)) return bad('Hộp thư gửi đã chọn không còn. Chọn lại hộp thư.');
  const actor = actorOf(user);
  x.notes = stampNotes(x.notes, [], actor.name);
  const item = await addCustomer(x, actor.name);
  if (!item) return bad('Sổ khách hàng đã đầy (tối đa 5.000 khách).', 409);
  await logAction(actor, 'crm-them-khach', item.id, item.name.slice(0, 120));
  return NextResponse.json({ item }, { headers: noStore });
}

export async function PUT(req: Request) {
  const user = await requirePermission(req, 'leads.write', true);
  if (user instanceof Response) return user;
  const v = await body(req);
  if (v === null) return bad('Dữ liệu quá lớn. Xoá bớt ghi chú hoặc file cũ.', 413);
  if (!v) return bad('Không đọc được dữ liệu gửi lên.');
  const id = typeof v.id === 'string' && CRM_ID.test(v.id) ? v.id : '';
  if (!id) return bad('Thiếu mã khách hàng.');
  const x = cleanCustomer(v.item);
  if (typeof x === 'string') return bad(x);
  if (await badMailbox(x.mailbox)) return bad('Hộp thư gửi đã chọn không còn. Chọn lại hộp thư.');
  const before = await getCustomer(id);
  if (!before) return bad('Không tìm thấy khách hàng (có thể đã bị xoá).', 404);
  const actor = actorOf(user);
  x.notes = stampNotes(x.notes, before.notes, actor.name);
  const item = await updateCustomer(id, x, actor.name, Number(v.base));
  if (item === 'conflict') return bad('Người khác vừa sửa khách hàng này. Tải lại để xem bản mới nhất rồi sửa tiếp.', 409);
  if (!item) return bad('Không tìm thấy khách hàng (có thể đã bị xoá).', 404);
  // File đã gỡ khỏi hợp đồng → xoá khỏi ổ đĩa
  const keep = new Set(crmFileIds(item));
  await removeLadiFiles(crmFileIds(before).filter(f => !keep.has(f)), 'crm-files');
  await logAction(actor, 'crm-sua-khach', item.id, item.name.slice(0, 120));
  return NextResponse.json({ item }, { headers: noStore });
}

export async function DELETE(req: Request) {
  const user = await requirePermission(req, 'leads.write', true);
  if (user instanceof Response) return user;
  const id = new URL(req.url).searchParams.get('id') || '';
  const before = CRM_ID.test(id) ? await getCustomer(id) : null;
  if (!before || !(await deleteCustomer(id))) return bad('Không tìm thấy khách hàng.', 404);
  await removeLadiFiles(crmFileIds(before), 'crm-files');
  await logAction(actorOf(user), 'crm-xoa-khach', id, before.name.slice(0, 120));
  return NextResponse.json({ ok: true }, { headers: noStore });
}
