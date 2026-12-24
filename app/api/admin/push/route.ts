import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { isSubscribed, subscribe, unsubscribe, validEndpoint, vapidPublicKey } from '@/lib/admin-push';

/**
 * Thông báo khách mới trên thiết bị (lib/admin-push.ts).
 * GET ?endpoint= → { publicKey, subscribed } · POST { subscription, device } bật · DELETE { endpoint } tắt trên máy này.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };

export async function GET(req: Request) {
  const user = await requirePermission(req, 'leads.read');
  if (user instanceof Response) return user;
  const endpoint = new URL(req.url).searchParams.get('endpoint') || '';
  try {
    return NextResponse.json({ publicKey: await vapidPublicKey(), subscribed: validEndpoint(endpoint) ? await isSubscribed(user.id, endpoint) : false }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: 'Máy chủ chưa đọc được dữ liệu thông báo. Thử lại sau.' }, { status: 503, headers: noStore });
  }
}

export async function POST(req: Request) {
  if (Number(req.headers.get('content-length') || 0) > 5_000) return new Response(null, { status: 413 });
  const user = await requirePermission(req, 'leads.read');
  if (user instanceof Response) return user;
  let v: { subscription?: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }; device?: unknown };
  try { v = await req.json(); } catch { return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400, headers: noStore }); }
  const sub = v.subscription;
  const p256dh = sub?.keys?.p256dh, auth = sub?.keys?.auth;
  if (!sub || !validEndpoint(sub.endpoint) || typeof p256dh !== 'string' || typeof auth !== 'string' || !/^[\w-]{20,200}$/.test(p256dh) || !/^[\w-]{8,100}$/.test(auth)) {
    return NextResponse.json({ error: 'Trình duyệt này chưa hỗ trợ thông báo đẩy.' }, { status: 400, headers: noStore });
  }
  try {
    await subscribe(user.id, { endpoint: sub.endpoint, keys: { p256dh, auth } }, typeof v.device === 'string' ? v.device : '');
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: 'Chưa lưu được. Thử lại sau.' }, { status: 503, headers: noStore });
  }
}

export async function DELETE(req: Request) {
  const user = await requirePermission(req, 'leads.read');
  if (user instanceof Response) return user;
  let v: { endpoint?: unknown };
  try { v = await req.json(); } catch { v = {}; }
  if (!validEndpoint(v.endpoint)) return NextResponse.json({ ok: true }, { headers: noStore });
  try { await unsubscribe(user.id, v.endpoint); } catch { return NextResponse.json({ error: 'Chưa tắt được. Thử lại sau.' }, { status: 503, headers: noStore }); }
  return NextResponse.json({ ok: true }, { headers: noStore });
}
