import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { sendTest } from '@/lib/admin-push';

/** POST → gửi thông báo thử tới các thiết bị của chính người bấm. Trả về số thiết bị đã nhận. */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const user = await requirePermission(req, 'leads.read');
  if (user instanceof Response) return user;
  try {
    return NextResponse.json({ sent: await sendTest(user.id) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Chưa gửi được thông báo thử. Thử lại sau.' }, { status: 503 });
  }
}
