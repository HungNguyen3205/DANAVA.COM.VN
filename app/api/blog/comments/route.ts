import { NextResponse } from 'next/server';
import { sameOrigin } from '@/lib/origin';
import { allowAction } from '@/lib/rate-limit';
import { getContent } from '@/lib/database';
import { COMMENT_LIMITS, commentPostId, parseCommentInput, publicCount } from '@/lib/blog-comments';
import { addComment, publicComments } from '@/lib/blog-comments-db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const H = { 'Cache-Control': 'no-store' };
const bad = (error: string, status: number) => NextResponse.json({ error }, { status, headers: H });

/**
 * Bình luận bài blog (components/site/blog/BlogComments.tsx).
 * GET ?slug=<đường dẫn bài> → { comments: [{ id, name, body, createdAt, isStaff, replies: [...] }], count }
 *   chỉ bình luận đã duyệt + trả lời đã duyệt; không bao giờ có email.
 * POST { slug, name, email?, body, website (ô bẫy, phải trống) } → 201 { ok: true, pending: true } — chỉ trả SAU KHI đã ghi database.
 *   Bình luận mới luôn ở trạng thái Chờ duyệt, quản trị viên duyệt ở Quản trị → Nội dung website → Bình luận.
 */
async function postIdOf(slug: string) {
  return commentPostId((await getContent()).data.posts, slug);
}

export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get('slug') || '';
  try {
    const id = await postIdOf(slug);
    if (!id) return bad('Không tìm thấy bài viết.', 404);
    const comments = await publicComments(id);
    return NextResponse.json({ comments, count: publicCount(comments) }, { headers: H });
  } catch {
    return bad('Chưa tải được bình luận.', 500);
  }
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return bad('Yêu cầu không hợp lệ.', 403);
  if (Number(req.headers.get('content-length') || 0) > COMMENT_LIMITS.requestBytes) return bad('Bình luận quá dài.', 413);
  let v: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > COMMENT_LIMITS.requestBytes) return bad('Bình luận quá dài.', 413);
    v = JSON.parse(text);
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw 0;
  } catch { return bad('Dữ liệu không hợp lệ.', 400); }
  // Bẫy chống spam: bot điền ô ẩn → không lưu, phản hồi giống thành công để bot không dò ra
  if (typeof v.website === 'string' && v.website.trim()) return NextResponse.json({ ok: true, pending: true }, { status: 201, headers: H });
  const input = parseCommentInput(v);
  if (typeof input === 'string') return bad(input, 400);
  try {
    if (!(await allowAction(req, 'blog-comment', { minute: 3, day: 20, siteDay: 2000 }))) return bad('Bạn gửi bình luận quá nhanh. Hãy thử lại sau ít phút.', 429);
    const id = await postIdOf(input.slug);
    if (!id) return bad('Không tìm thấy bài viết.', 404);
    await addComment(id, input);
    return NextResponse.json({ ok: true, pending: true }, { status: 201, headers: H });
  } catch {
    return bad('Chưa gửi được bình luận. Hãy thử lại sau ít phút.', 500);
  }
}
