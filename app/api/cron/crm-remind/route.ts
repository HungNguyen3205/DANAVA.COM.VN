import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { anySender } from '@/lib/crm-mailbox-db';
import { runReminders } from '@/lib/crm-remind-run';

/**
 * Cron cPanel gọi mỗi ngày để gửi email nhắc gia hạn (xem docs/BAN-GIAO.md):
 *   curl -s -H "x-cron-key: <DANAVA_CRON_SECRET>" https://danava.com.vn/api/cron/crm-remind/
 * Không có DANAVA_CRON_SECRET (≥ 24 ký tự) → đường dẫn coi như không tồn tại. Chỉ trả số lượng, không trả tên / email khách.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };

function allowed(req: Request) {
  const secret = (process.env.DANAVA_CRON_SECRET || '').trim();
  if (secret.length < 24) return false;
  const got = Buffer.from(req.headers.get('x-cron-key') || '');
  const want = Buffer.from(secret);
  return got.length === want.length && timingSafeEqual(got, want);
}

async function handle(req: Request) {
  if (!allowed(req)) return new Response(null, { status: 404 });
  if (!(await anySender())) return NextResponse.json({ error: 'Chưa cài hộp thư gửi email.' }, { status: 503, headers: noStore });
  const r = await runReminders();
  return NextResponse.json({ sent: r.sent.length, failed: r.failed.length, noEmail: r.noEmail.length }, { headers: noStore });
}
export const GET = handle;
export const POST = handle;
