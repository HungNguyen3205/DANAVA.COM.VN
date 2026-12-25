import { NextResponse } from 'next/server';
import { requirePermission, actorOf } from '@/lib/auth';
import { getWorkingContent, logAction } from '@/lib/database';
import { COMMENT_ID, isCommentStatus, parseStaffBody, type CommentRecord } from '@/lib/blog-comments';
import { deleteComment, editComment, getComment, listComments, pendingCount, replyComment, setCommentStatus } from '@/lib/blog-comments-db';

/**
 * Quản trị → Nội dung website → Bình luận (components/admin/CommentsScreen.tsx).
 * Xem: quyền content.read. Duyệt / ẩn / sửa / xoá / trả lời: quyền content.publish (bình luận duyệt xong hiện ngay trên website,
 * giống xuất bản nội dung). Nhật ký chỉ ghi mã bình luận + đường dẫn bài, không ghi tên, email hay nội dung.
 * GET ?status=pending|approved|hidden&post=<mã bài>&q=<tìm>  → { comments: [... + postTitle, postSlug], counts, posts }
 * GET ?count=1                                               → { pending } (số trên menu)
 * PATCH { id, status?, body? }                               → { comment } duyệt / ẩn / về chờ duyệt / sửa nội dung
 * POST  { parentId, body }                                   → { reply, parent, approvedParent } trả lời với tên DANAVA
 * DELETE { id }                                              → { deleted } (xoá gốc thì xoá luôn trả lời)
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const H = { 'Cache-Control': 'no-store' };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: H });

type PostRef = { id: string; slug: string; title: string; published: boolean };
async function postIndex(): Promise<Map<string, PostRef>> {
  const posts = (await getWorkingContent()).data.posts;
  return new Map(posts.map(p => [p.id, { id: p.id, slug: p.slug, title: p.title, published: p.published && !p.archived }]));
}
const withPost = (c: CommentRecord, idx: Map<string, PostRef>) => {
  const p = idx.get(c.postId);
  return { ...c, postTitle: p?.title || '(Bài đã xoá)', postSlug: p?.slug || '', postPublished: !!p?.published };
};
const slugOf = async (postId: string) => (await postIndex()).get(postId)?.slug || postId;

async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  if (Number(req.headers.get('content-length') || 0) > 10_000) return null;
  try { const v = await req.json(); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; }
}

export async function GET(req: Request) {
  const user = await requirePermission(req, 'content.read');
  if (user instanceof Response) return user;
  const sp = new URL(req.url).searchParams;
  try {
    if (sp.get('count')) return NextResponse.json({ pending: await pendingCount() }, { headers: H });
    const status = sp.get('status') || '';
    const post = (sp.get('post') || '').slice(0, 100);
    const { comments, counts } = await listComments({ status: isCommentStatus(status) ? status : '', postId: post, search: sp.get('q') || '' });
    const idx = await postIndex();
    return NextResponse.json({ comments: comments.map(c => withPost(c, idx)), counts }, { headers: H });
  } catch {
    return bad('Chưa tải được bình luận.', 500);
  }
}

export async function PATCH(req: Request) {
  const user = await requirePermission(req, 'content.publish', true);
  if (user instanceof Response) return user;
  const v = await readJson(req);
  const id = typeof v?.id === 'string' && COMMENT_ID.test(v.id) ? v.id : '';
  if (!v || !id) return bad('Dữ liệu không hợp lệ.');
  if (v.status !== undefined && !isCommentStatus(v.status)) return bad('Trạng thái không hợp lệ.');
  const body = v.body !== undefined ? parseStaffBody(v.body) : undefined;
  if (body !== undefined && typeof body !== 'string') return bad(body.error);
  const actor = actorOf(user);
  const before = await getComment(id);
  if (!before) return bad('Không tìm thấy bình luận (có thể đã bị xoá).', 404);
  const slug = await slugOf(before.postId);
  let after = before;
  if (typeof body === 'string' && body !== before.body) {
    after = (await editComment(id, body)) || after;
    await logAction(actor, 'binh-luan-sua', id, `bài ${slug}`);
  }
  if (isCommentStatus(v.status) && v.status !== before.status) {
    after = (await setCommentStatus(id, v.status, actor.name)) || after;
    const action = v.status === 'approved' ? 'binh-luan-duyet' : v.status === 'hidden' ? 'binh-luan-an' : 'binh-luan-cho-duyet';
    await logAction(actor, action, id, `bài ${slug}`);
  }
  return NextResponse.json({ comment: withPost(after, await postIndex()) }, { headers: H });
}

export async function POST(req: Request) {
  const user = await requirePermission(req, 'content.publish', true);
  if (user instanceof Response) return user;
  const v = await readJson(req);
  const parentId = typeof v?.parentId === 'string' && COMMENT_ID.test(v.parentId) ? v.parentId : '';
  if (!v || !parentId) return bad('Dữ liệu không hợp lệ.');
  const body = parseStaffBody(v.body);
  if (typeof body !== 'string') return bad(body.error);
  const actor = actorOf(user);
  const out = await replyComment(parentId, body, actor.name);
  if (!out) return bad('Không tìm thấy bình luận (có thể đã bị xoá).', 404);
  const idx = await postIndex();
  const slug = idx.get(out.parent.postId)?.slug || out.parent.postId;
  if (out.approvedParent) await logAction(actor, 'binh-luan-duyet', out.parent.id, `bài ${slug} (khi trả lời)`);
  await logAction(actor, 'binh-luan-tra-loi', out.reply.id, `trả lời ${out.parent.id} · bài ${slug}`);
  return NextResponse.json({ reply: withPost(out.reply, idx), parent: withPost(out.parent, idx), approvedParent: out.approvedParent }, { status: 201, headers: H });
}

export async function DELETE(req: Request) {
  const user = await requirePermission(req, 'content.publish', true);
  if (user instanceof Response) return user;
  const v = await readJson(req);
  const id = typeof v?.id === 'string' && COMMENT_ID.test(v.id) ? v.id : '';
  if (!id) return bad('Dữ liệu không hợp lệ.');
  const before = await getComment(id);
  if (!before) return bad('Không tìm thấy bình luận (có thể đã bị xoá).', 404);
  const deleted = await deleteComment(id);
  await logAction(actorOf(user), 'binh-luan-xoa', id, `bài ${await slugOf(before.postId)}${deleted > 1 ? ` · kèm ${deleted - 1} trả lời` : ''}`);
  return NextResponse.json({ deleted }, { headers: H });
}
