import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { actorOf, requirePermission } from '@/lib/auth';
import { cronReady } from '@/lib/cron-auth';
import { can } from '@/lib/permissions';
import { POST_ID, POST_MAX, cleanPost, pendingPosts, postState, postVersion, postVersions, savePost, saveWork, schedulePost, unschedulePost } from '@/lib/posts-db';

/**
 * Soạn từng bài viết.
 * GET ?id=             → bản nháp, bản công khai, bản tự lưu, brief, lịch đăng
 * GET ?id=&versions=1  → các phiên bản; ?id=&version= → nội dung một phiên bản
 * GET (không id)       → bài viết dở chưa lưu nháp + bài đã hẹn giờ
 * PUT                  → tự lưu { post, brief, rev, base, session, force } (website và bản nháp chung không đổi)
 * POST { action }      → save | publish | schedule | unschedule
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const json = (v: unknown, status = 200) => NextResponse.json(v, { status, headers: { 'Cache-Control': 'no-store' } });
const bad = (error: string, status = 400) => json({ error }, status);
const YEAR = 366 * 86400_000;

export async function GET(req: Request) {
  const user = await requirePermission(req, 'content.read');
  if (user instanceof Response) return user;
  const q = new URL(req.url).searchParams, id = q.get('id') || '';
  if (!id) return json({ ...(await pendingPosts()), cron: cronReady() });
  if (!POST_ID.test(id)) return bad('Mã bài không hợp lệ.');
  if (q.get('versions')) return json({ versions: await postVersions(id) });
  const v = q.get('version');
  if (v) { const post = await postVersion(id, v); return post ? json({ post }) : bad('Không tìm thấy phiên bản.', 404); }
  return json({ ...(await postState(id)), cron: cronReady() });
}

async function body(req: Request): Promise<Record<string, unknown> | Response> {
  const max = POST_MAX + 150_000;
  if (Number(req.headers.get('content-length') || 0) > max * 3) return bad('Bài quá dài.', 413);
  try {
    const raw = await req.text();
    if (raw.length > max) return bad('Bài quá dài.', 413);
    const v = JSON.parse(raw);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : bad('Không đọc được dữ liệu gửi lên.');
  } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
}
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

export async function PUT(req: Request) {
  const user = await requirePermission(req, 'content.draft', true);
  if (user instanceof Response) return user;
  const v = await body(req);
  if (v instanceof Response) return v;
  const post = cleanPost(v.post);
  if (!post || !Number.isSafeInteger(v.rev)) return bad('Thiếu thông tin bài viết.');
  try {
    const r = await saveWork(post.id, { post, brief: v.brief, rev: v.rev as number, base: text(v.base, 40), session: text(v.session, 40), force: v.force === true }, actorOf(user));
    return 'conflict' in r ? json({ ...r, error: 'Bài này đang được sửa ở phiên khác.' }, 409) : json(r);
  } catch (e) {
    return (e as Error).message === 'too-large' ? bad('Bài hoặc ghi chú biên tập quá dài để tự lưu.', 413) : bad('Máy chủ chưa lưu được. Nội dung vẫn còn trong trình duyệt.', 500);
  }
}

export async function POST(req: Request) {
  const user = await requirePermission(req, 'content.draft', true);
  if (user instanceof Response) return user;
  const v = await body(req);
  if (v instanceof Response) return v;
  const actor = actorOf(user);
  if (v.action !== 'save' && !can(user.role, 'content.publish')) return bad('Tài khoản của bạn lưu nháp được nhưng chưa có quyền xuất bản.', 403);

  if (v.action === 'unschedule') {
    const id = text(v.id, 100);
    if (!POST_ID.test(id)) return bad('Mã bài không hợp lệ.');
    await unschedulePost(id, actor);
    return json(await postState(id));
  }
  const post = cleanPost(v.post);
  if (!post || typeof v.base !== 'string') return bad('Thiếu thông tin bài viết.');
  const session = text(v.session, 40);
  try {
    if (v.action === 'schedule') {
      const at = Number(v.at);
      if (!Number.isSafeInteger(at) || at < Date.now() + 60_000 || at > Date.now() + YEAR) return bad('Chọn thời điểm đăng sau hiện tại ít nhất 1 phút và trong vòng một năm.');
      const saved = await savePost({ post, base: v.base, mode: 'draft', session }, actor);
      if (!saved.ok) return json(saved, saved.status);
      const problem = await schedulePost(saved.post, at, actor);
      return problem ? bad(problem) : json({ ...saved, schedule: (await postState(post.id)).schedule });
    }
    if (v.action !== 'save' && v.action !== 'publish') return bad('Thao tác không hợp lệ.');
    const r = await savePost({ post, base: v.base, mode: v.action === 'publish' ? 'publish' : 'draft', session }, actor);
    if (!r.ok) return json(r, r.status);
    if (v.action === 'publish') {
      await unschedulePost(post.id, actor); // đã đăng tay thì lịch cũ không còn ý nghĩa
      try { revalidatePath('/', 'layout'); } catch {}
    }
    return json(r);
  } catch {
    return bad('Máy chủ chưa lưu được. Nội dung của bạn vẫn còn trong khung soạn.', 500);
  }
}
