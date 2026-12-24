import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { latestItems } from '@/lib/admin-push';

/** GET → nội dung thông báo cho service worker (public/admin-sw.js) khi máy nhận tin đẩy. Cần phiên đăng nhập có quyền xem khách. */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const user = await requirePermission(req, 'leads.read');
  if (user instanceof Response) return user;
  try {
    return NextResponse.json({ items: await latestItems(user.id) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ items: [] }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
