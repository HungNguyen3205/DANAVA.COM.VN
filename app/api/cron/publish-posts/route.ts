import { NextResponse } from 'next/server';
import { cronAllowed } from '@/lib/cron-auth';
import { cronBeat, publishDue } from '@/lib/posts-db';

/**
 * Cron cPanel gọi mỗi 5 phút để đăng bài đã hẹn giờ, kể cả khi website đang ngủ vì vắng khách:
 *   curl -s -H "x-cron-key: <DANAVA_CRON_SECRET>" https://danava.com.vn/api/cron/publish-posts/
 * Chưa có DANAVA_CRON_SECRET (≥ 24 ký tự) → 404. Chỉ trả số lượng.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

async function handle(req: Request) {
  if (!cronAllowed(req)) return new Response(null, { status: 404 });
  await cronBeat();
  return NextResponse.json(await publishDue(), { headers: { 'Cache-Control': 'no-store' } });
}
export const GET = handle;
export const POST = handle;
