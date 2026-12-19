import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { getWorkingContent } from '@/lib/database';
import { cleanPost } from '@/lib/posts-db';
import { AiError, aiReady, readAiInput, runAi } from '@/lib/post-ai';
import { allowAction } from '@/lib/rate-limit';

/**
 * Trợ lý AI của trình soạn bài. GET → { ready }. POST → một đề xuất (không lưu, không đăng gì).
 * Trình duyệt hủy yêu cầu → lời gọi tới nhà cung cấp AI cũng dừng.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 90;
const json = (v: unknown, status = 200) => NextResponse.json(v, { status, headers: { 'Cache-Control': 'no-store' } });
const MAX = 500_000;

/** Yêu cầu đang chạy: bấm đúp hoặc gửi lặp cùng nội dung chỉ tính một lần. */
const running = new Set<string>();

export async function GET(req: Request) {
  const user = await requirePermission(req, 'content.read');
  return user instanceof Response ? user : json({ ready: aiReady() });
}

export async function POST(req: Request) {
  const user = await requirePermission(req, 'content.draft', true);
  if (user instanceof Response) return user;
  if (Number(req.headers.get('content-length') || 0) > MAX) return json({ error: 'Nội dung gửi cho AI quá dài.' }, 413);
  let input: ReturnType<typeof readAiInput>;
  let raw = '';
  try { raw = await req.text(); if (raw.length > MAX) return json({ error: 'Nội dung gửi cho AI quá dài.' }, 413); input = readAiInput(JSON.parse(raw), cleanPost); } catch { return json({ error: 'Không đọc được yêu cầu.' }, 400); }
  if (typeof input === 'string') return json({ error: input }, 400);
  if (input.task !== 'nguon' && !aiReady()) return json({ error: 'Trợ lý AI chưa được cấu hình trên máy chủ. Bạn vẫn viết, lưu và đăng bài bình thường.' }, 503);

  const key = createHash('sha1').update(`${user.id}|${raw}`).digest('hex');
  if (running.has(key)) return json({ error: 'Yêu cầu này đang được xử lý.' }, 409);
  running.add(key);
  try {
    if (!(await allowAction(req, 'post-ai', { minute: 12, day: 300, siteDay: 800 }))) return json({ error: 'Đã dùng hết lượt AI trong lúc này. Thử lại sau ít phút.' }, 429);
    return json(await runAi(input, (await getWorkingContent()).data, req.signal));
  } catch (e) {
    if (e instanceof AiError) return json({ error: e.message }, e.status === 499 ? 408 : e.status);
    console.error('[post-ai] route', (e as Error)?.name);
    return json({ error: 'Trợ lý AI gặp lỗi. Bài của bạn không bị ảnh hưởng.' }, 500);
  } finally { running.delete(key); }
}
