import { NextResponse } from 'next/server';
import { canPreview } from '@/lib/auth';
import { getWebinar, ensureSessions, listSessions, webinarSettings } from '@/lib/webinar-db';
import { publicSessions } from '@/lib/webinar-view';

/** Buổi sắp tới + số suất còn lại (tính từ bảng đăng ký) — form tải lại khi một buổi vừa đủ suất. */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const preview = !(await webinarSettings()).enabled;
  if (preview && !(await canPreview())) return new Response(null, { status: 404 });
  const slug = new URL(req.url).searchParams.get('slug') || '';
  const w = await getWebinar(slug, { preview: await canPreview() });
  if (!w) return new Response(null, { status: 404 });
  await ensureSessions(w);
  return NextResponse.json({ sessions: publicSessions(await listSessions([w.id])) }, { headers: { 'Cache-Control': 'no-store' } });
}
