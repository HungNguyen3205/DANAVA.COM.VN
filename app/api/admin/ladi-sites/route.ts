import { NextResponse } from 'next/server';
import { requirePermission, actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { cleanLadi, type LadiInput } from '@/lib/ladi-sites';
import { addLadiSites, deleteLadiSite, getLadiSite, listLadiSites, updateLadiSite } from '@/lib/ladi-sites-db';
import { fileIds, removeLadiFiles } from '@/lib/ladi-files';

/**
 * Sổ landing LadiPage (Quản trị → Tài nguyên → Landing LadiPage). Dữ liệu nội bộ có mật khẩu: không bao giờ lưu cache.
 * GET                 → { items }
 * POST { items: [] }  → thêm một hoặc nhiều landing (dán nhanh từ tin nhắn)
 * PUT  { id, item }   → sửa
 * DELETE ?id=         → xoá (kèm file báo giá / hợp đồng)
 * File đính kèm: ./files/route.ts
 * Nhật ký thao tác chỉ ghi tên / link, không ghi mật khẩu.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });

export async function GET(req: Request) {
  const user = await requirePermission(req, 'content.read');
  if (user instanceof Response) return user;
  return NextResponse.json({ items: await listLadiSites() }, { headers: noStore });
}

export async function POST(req: Request) {
  if (Number(req.headers.get('content-length') || 0) > 300_000) return new Response(null, { status: 413 });
  const user = await requirePermission(req, 'content.draft', true);
  if (user instanceof Response) return user;
  let v: { items?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  if (!Array.isArray(v.items) || !v.items.length || v.items.length > 200) return bad('Gửi từ 1 đến 200 landing mỗi lần.');
  const items: LadiInput[] = [];
  for (const [i, raw] of v.items.entries()) {
    const x = cleanLadi(raw);
    if (typeof x === 'string') return bad(v.items.length > 1 ? `Dòng ${i + 1}: ${x}` : x);
    items.push(x);
  }
  const added = await addLadiSites(items, user.name);
  if (!added) return bad('Sổ landing đã đầy (tối đa 2.000 mục). Xoá bớt landing đã kết thúc rồi thử lại.');
  await logAction(actorOf(user), 'them-landing-ladi', added.map(x => x.name).join(', ').slice(0, 300), `${added.length} landing`);
  return NextResponse.json({ items: added }, { headers: noStore });
}

export async function PUT(req: Request) {
  if (Number(req.headers.get('content-length') || 0) > 60_000) return new Response(null, { status: 413 });
  const user = await requirePermission(req, 'content.draft', true);
  if (user instanceof Response) return user;
  let v: { id?: unknown; item?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  if (typeof v.id !== 'string') return bad('Thiếu mã landing.');
  const x = cleanLadi(v.item);
  if (typeof x === 'string') return bad(x);
  const before = await getLadiSite(v.id);
  const item = before && await updateLadiSite(v.id, x, user.name);
  if (!before || !item) return bad('Không tìm thấy landing này (có thể đã bị xoá).', 404);
  // File đã gỡ khỏi báo giá / hợp đồng → xoá khỏi ổ đĩa
  const keep = new Set(fileIds(item));
  await removeLadiFiles(fileIds(before).filter(f => !keep.has(f)));
  await logAction(actorOf(user), 'sua-landing-ladi', item.name, item.url);
  return NextResponse.json({ item }, { headers: noStore });
}

export async function DELETE(req: Request) {
  const user = await requirePermission(req, 'content.draft', true);
  if (user instanceof Response) return user;
  const id = new URL(req.url).searchParams.get('id') || '';
  const before = await getLadiSite(id);
  if (!before || !(await deleteLadiSite(id))) return bad('Không tìm thấy landing này.', 404);
  await removeLadiFiles(fileIds(before));
  await logAction(actorOf(user), 'xoa-landing-ladi', id);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
