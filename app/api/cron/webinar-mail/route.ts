import { NextResponse } from 'next/server';
import { cronAllowed } from '@/lib/cron-auth';
import { ensureMailTimer, runWebinarMail } from '@/lib/webinar-mail-run';

/**
 * Cron cPanel gọi mỗi 10 phút để gửi email xác nhận / nhắc lịch / cảm ơn của webinar (xem docs/BAN-GIAO.md):
 *   curl -s -H "x-cron-key: <DANAVA_CRON_SECRET>" https://danava.com.vn/api/cron/webinar-mail/
 * Không có DANAVA_CRON_SECRET (≥ 24 ký tự) → đường dẫn coi như không tồn tại. Chỉ trả số lượng.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };

async function handle(req: Request) {
  if (!cronAllowed(req)) return new Response(null, { status: 404 });
  ensureMailTimer();
  const r = await runWebinarMail();
  return NextResponse.json({ sent: r.sent, failed: r.failed, ...(r.error ? { note: r.failed ? 'Có thư gửi lỗi, xem trong quản trị.' : r.error } : {}) }, { headers: noStore });
}
export const GET = handle;
export const POST = handle;
