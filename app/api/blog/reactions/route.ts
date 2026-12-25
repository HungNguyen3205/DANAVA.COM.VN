import { NextResponse } from 'next/server';
import { sameOrigin } from '@/lib/origin';
import { allowAction } from '@/lib/rate-limit';
import { getContent } from '@/lib/database';
import { isVisitorId, parseReactionBody, publishedPostId } from '@/lib/post-reactions';
import { myReaction, reactionCounts, setReaction, visitorKey } from '@/lib/post-reactions-db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const H = { 'Cache-Control': 'no-store' };
const bad = (error: string, status: number) => NextResponse.json({ error }, { status, headers: H });

/**
 * Thả cảm xúc cho bài blog (components/site/ArticleActions.tsx).
 * GET ?slug=<đường dẫn bài>  (header X-Reader-Id: mã khách ngẫu nhiên, không bắt buộc) → { counts, mine }
 * POST { slug, visitor, reaction: 'like'|'love'|'useful'|'wow'|null } → { counts, mine } — chỉ trả SAU KHI đã ghi database.
 * Mã khách không đặt trong URL (không lọt vào nhật ký truy cập); database chỉ giữ mã băm HMAC của nó.
 */
async function postIdOf(slug: string) {
  return publishedPostId((await getContent()).data.posts, slug);
}

export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get('slug') || '';
  try {
    const id = await postIdOf(slug);
    if (!id) return bad('Không tìm thấy bài viết.', 404);
    const reader = req.headers.get('x-reader-id') || '';
    const [counts, mine] = await Promise.all([reactionCounts(id), isVisitorId(reader) ? myReaction(id, visitorKey(reader)) : Promise.resolve(null)]);
    return NextResponse.json({ counts, mine }, { headers: H });
  } catch {
    return bad('Chưa tải được lượt thích.', 500);
  }
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return bad('Yêu cầu không hợp lệ.', 403);
  if (Number(req.headers.get('content-length') || 0) > 1000) return bad('Nội dung quá dài.', 413);
  let body: ReturnType<typeof parseReactionBody>;
  try {
    const text = await req.text();
    if (text.length > 1000) return bad('Nội dung quá dài.', 413);
    body = parseReactionBody(JSON.parse(text));
  } catch { body = null; }
  if (!body) return bad('Dữ liệu không hợp lệ.', 400);
  try {
    if (!(await allowAction(req, 'blog-react', { minute: 30, day: 400, siteDay: 50_000 }))) return bad('Bạn thao tác quá nhanh, thử lại sau ít phút.', 429);
    const id = await postIdOf(body.slug);
    if (!id) return bad('Không tìm thấy bài viết.', 404);
    const out = await setReaction(id, visitorKey(body.visitor), body.reaction);
    return NextResponse.json(out, { headers: H });
  } catch {
    return bad('Chưa lưu được, thử lại sau.', 500);
  }
}
