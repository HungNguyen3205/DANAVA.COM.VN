import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { getWorkingContent } from '@/lib/database';
import { AI_OFF, AiError, aiReady } from '@/lib/post-ai';
import { runDraft } from '@/lib/post-ai-draft';
import { DRAFT_MAX_BODY, readDraftInput } from '@/lib/post-ai-source';
import { cleanPost } from '@/lib/posts-db';
import { allowAction } from '@/lib/rate-limit';

/**
 * "Nhờ AI viết": thông tin gốc → bản nháp bài (không lưu, không đăng gì).
 * POST { mode: 'source' | 'topic', input?, pasted?, topic?, brief?, images?, options?, post? } — kiểm tra ở readDraftInput (lib/post-ai-source.ts).
 *  - input là chữ hoặc một link. Link Facebook bị chặn / trang không đọc được → { ok:false, needText:true } để người viết dán chữ (pasted).
 *  - images: tối đa 4 ảnh JPEG/PNG/WebP ≤ 4 MB (base64), chỉ gửi cho AI đọc, không lưu.
 *  - post (bài đang soạn, tùy chọn) chỉ dùng để chấm SEO bản dự kiến bằng checkPost.
 *  - Yêu cầu dạng cũ { url, text, keyword } vẫn nhận. Không ghi link, nội dung hay khóa vào log.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 90;
const json = (v: unknown, status = 200) => NextResponse.json(v, { status, headers: { 'Cache-Control': 'no-store' } });
const running = new Set<string>();

export async function POST(req: Request) {
  const user = await requirePermission(req, 'content.draft', true);
  if (user instanceof Response) return user;
  if (Number(req.headers.get('content-length') || 0) > DRAFT_MAX_BODY) return json({ ok: false, error: 'Nội dung gửi lên quá lớn. Bớt ảnh hoặc rút gọn chữ.' }, 413);
  let raw = '', parsed: unknown;
  try {
    raw = await req.text();
    if (raw.length > DRAFT_MAX_BODY) return json({ ok: false, error: 'Nội dung gửi lên quá lớn. Bớt ảnh hoặc rút gọn chữ.' }, 413);
    parsed = JSON.parse(raw);
  } catch { return json({ ok: false, error: 'Không đọc được yêu cầu.' }, 400); }
  const x = readDraftInput(parsed);
  if (typeof x === 'string') return json({ ok: false, error: x }, 400);
  if (!aiReady()) return json({ ok: false, off: true, error: AI_OFF }, 503);

  const key = createHash('sha1').update(`${user.id}|${raw}`).digest('hex');
  if (running.has(key)) return json({ ok: false, error: 'Yêu cầu này đang được xử lý.' }, 409);
  running.add(key);
  try {
    if (!(await allowAction(req, 'post-import', { minute: 4, day: 60, siteDay: 200 }))) return json({ ok: false, error: 'Đã dùng hết lượt tạo bài trong lúc này. Thử lại sau ít phút.' }, 429);
    const d = (await getWorkingContent()).data;
    const current = x.post ? cleanPost(x.post) : null;
    return json(await runDraft(x, d, current, req.signal));
  } catch (e) {
    if (e instanceof AiError) return json({ ok: false, error: e.message }, e.status === 499 ? 408 : e.status);
    console.error('[post-import] route', (e as Error)?.name);
    return json({ ok: false, error: 'Không tạo được bản nháp. Bài của bạn không bị ảnh hưởng, hãy thử lại.' }, 500);
  } finally { running.delete(key); }
}
