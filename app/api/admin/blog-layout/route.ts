import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { actorOf, requirePermission } from '@/lib/auth';
import { blogLayout, planBlogLayout, validBlogLayout } from '@/lib/blog-layout';
import { getContent, getWorkingContent, logAction, writeContent } from '@/lib/database';

export const dynamic = 'force-dynamic';
const json = (value: unknown, status = 200) => NextResponse.json(value, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET(req: Request) {
  const user = await requirePermission(req, 'content.read');
  if (user instanceof Response) return user;
  const [working, live] = await Promise.all([getWorkingContent(), getContent()]);
  return json({ revision: working.revision, layout: blogLayout(working.data.blogLayout), published: blogLayout(live.data.blogLayout) });
}

/** Lưu/xuất bản bố cục mà không xuất bản bản nháp các khu vực khác. */
export async function PUT(req: Request) {
  // Kiểm tra phiên và CSRF trước khi xử lý dữ liệu cấu hình.
  const editor = await requirePermission(req, 'content.draft', true);
  if (editor instanceof Response) return editor;
  if (Number(req.headers.get('content-length') || 0) > 8000) return json({ error: 'Cấu hình quá dài.' }, 413);
  let value: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 8000) return json({ error: 'Cấu hình quá dài.' }, 413);
    value = JSON.parse(raw);
  } catch { return json({ error: 'Không đọc được cấu hình.' }, 400); }
  if (!value || typeof value !== 'object' || Array.isArray(value) || !validBlogLayout(value.layout)
    || !Number.isSafeInteger(value.revision) || Number(value.revision) < 0 || (value.mode !== 'draft' && value.mode !== 'publish'))
    return json({ error: 'Cấu hình bố cục không hợp lệ.' }, 400);
  if (value.mode === 'publish') {
    const publisher = await requirePermission(req, 'content.publish', true);
    if (publisher instanceof Response) return publisher;
  }
  const [working, live] = await Promise.all([getWorkingContent(), getContent()]);
  if (working.revision !== value.revision || working.revision !== live.revision) return json({ error: 'Nội dung đã được lưu ở phiên khác. Tải lại bố cục trước khi lưu; thay đổi đang chọn vẫn được giữ.' }, 409);
  const layout = blogLayout(value.layout);
  const plan = planBlogLayout(live.data, working.data, layout);
  try {
    const revision = await writeContent(value.mode === 'draft' ? { ...working.data, blogLayout: layout } : plan.data, working.revision,
      { actor: actorOf(editor), note: 'Bố cục trang Blogs', draftOnly: value.mode === 'draft', keepDraft: value.mode === 'publish' ? plan.keepDraft : undefined });
    if (revision === null) return json({ error: 'Nội dung vừa được lưu ở phiên khác. Tải lại trước khi lưu.' }, 409);
    await logAction(actorOf(editor), value.mode === 'publish' ? 'xuat-ban' : 'luu-nhap', 'Bố cục trang Blogs');
    if (value.mode === 'publish') { try { revalidatePath('/blogs/'); } catch {} }
    return json({ revision, layout, published: value.mode === 'publish' ? layout : blogLayout(live.data.blogLayout) });
  } catch { return json({ error: 'Chưa lưu được bố cục. Các lựa chọn của bạn vẫn còn trên màn hình.' }, 500); }
}
