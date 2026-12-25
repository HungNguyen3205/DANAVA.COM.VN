import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { latestItems, newLeadCount } from '@/lib/admin-push';

/** GET → nội dung thông báo + badge (số khách mới chưa xử lý, -1 = không đọc được) cho service worker (public/admin-sw.js) khi máy nhận tin đẩy. Cần phiên đăng nhập có quyền xem khách. */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const user = await requirePermission(req, 'leads.read');
  if (user instanceof Response) return user;
  try {
    const [items, badge] = await Promise.all([latestItems(user.id), newLeadCount().catch(() => -1)]);
    return NextResponse.json({ items, badge }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ items: [] }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
