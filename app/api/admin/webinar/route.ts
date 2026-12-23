import { NextResponse } from 'next/server';
import { actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { BLANK_WEBINAR, WEBINAR_STATUS, cleanWebinarInput, slugify, validSlug, type WebinarStatus } from '@/lib/webinar';
import { createWebinar, deleteWebinar, duplicateWebinar, getWebinarById, listSessions, listWebinars, setWebinarSetting, updateWebinar, webinarSettings } from '@/lib/webinar-db';
import { ensureMailTimer } from '@/lib/webinar-mail-run';
import { bad, noStore, readJson, requireAny, userCan } from '@/lib/webinar-admin';

/**
 * Quản trị → Khách hàng → Webinar.
 * GET                                   → { webinars (kèm số buổi sắp tới), settings }
 * POST { action:'create', title }       → tạo nháp từ mẫu trống
 * POST { action:'duplicate', id }       → nhân bản (nháp)
 * PUT  { id, base, slug, status, publishAt, content } → lưu (xuất bản / hẹn giờ cần quyền xuất bản)
 * PATCH { enabled?, home?, mail? }      → bật/tắt phân hệ, khối trang chủ (quyền xuất bản), email tự động
 * DELETE ?id=                           → xoá webinar chưa có người đăng ký
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const user = await requireAny(req, ['content.read', 'reports.read', 'leads.read']);
  if (user instanceof Response) return user;
  ensureMailTimer();
  const list = await listWebinars({ all: true });
  const sessions = await listSessions(list.map(w => w.id), Date.now());
  return NextResponse.json({
    settings: await webinarSettings(),
    webinars: list.map(w => ({ ...w, upcoming: sessions.filter(s => s.webinarId === w.id && s.status !== 'cancelled').length, taken: sessions.filter(s => s.webinarId === w.id).reduce((n, s) => n + s.taken, 0) }))
  }, { headers: noStore });
}

export async function POST(req: Request) {
  const user = await requireAny(req, ['content.draft']);
  if (user instanceof Response) return user;
  const v = await readJson(req, 10_000);
  if (!v) return bad('Không đọc được dữ liệu gửi lên.');
  if (v.action === 'duplicate' && typeof v.id === 'string') {
    const w = await duplicateWebinar(v.id, user.name);
    if (!w) return bad('Không tìm thấy webinar.', 404);
    await logAction(actorOf(user), 'nhan-ban-webinar', w.slug, w.content.title);
    return NextResponse.json({ webinar: w }, { headers: noStore });
  }
  if (v.action === 'create') {
    const title = typeof v.title === 'string' ? v.title.trim().slice(0, 150) : '';
    if (title.length < 3) return bad('Nhập tiêu đề webinar (ít nhất 3 ký tự).');
    const base = slugify(title) || 'webinar';
    for (let i = 1; i < 30; i++) {
      const w = await createWebinar({ ...BLANK_WEBINAR, title, hero: { ...BLANK_WEBINAR.hero, headline: title }, seo: { ...BLANK_WEBINAR.seo, title } }, i > 1 ? `${base}-${i}` : base, user.name);
      if (w !== 'slug') {
        await logAction(actorOf(user), 'tao-webinar', w.slug, title);
        return NextResponse.json({ webinar: w }, { headers: noStore });
      }
    }
    return bad('Đường dẫn bị trùng, hãy đổi tiêu đề.');
  }
  return bad('Thao tác không hợp lệ.');
}

export async function PUT(req: Request) {
  const user = await requireAny(req, ['content.draft']);
  if (user instanceof Response) return user;
  const v = await readJson(req);
  if (!v) return bad('Nội dung quá dài hoặc không đọc được.', 413);
  if (typeof v.id !== 'string' || typeof v.base !== 'number') return bad('Thiếu mã webinar.');
  if (!validSlug(v.slug)) return bad('Đường dẫn chỉ gồm chữ thường không dấu, số và dấu gạch ngang (vd. van-hanh-phong-tap).');
  const status = (typeof v.status === 'string' && v.status in WEBINAR_STATUS ? v.status : 'draft') as WebinarStatus;
  const before = await getWebinarById(v.id);
  if (!before) return bad('Không tìm thấy webinar (có thể đã bị xoá).', 404);
  if ((status !== 'draft' || before.status !== 'draft') && status !== before.status && !userCan(user, 'content.publish')) return bad('Tài khoản của bạn chỉ lưu được bản nháp; người có quyền xuất bản sẽ xuất bản.', 403);
  const publishAt = typeof v.publishAt === 'number' ? Math.floor(v.publishAt) : 0;
  if (status === 'scheduled' && publishAt <= Date.now()) return bad('Giờ hẹn xuất bản phải ở tương lai.');
  const content = cleanWebinarInput(v.content);
  if (typeof content === 'string') return bad(content);
  const w = await updateWebinar(v.id, { content, slug: v.slug, status, publishAt }, user.name, v.base);
  if (w === 'conflict') return bad('Người khác vừa lưu webinar này. Tải lại để xem bản mới rồi sửa tiếp.', 409);
  if (w === 'slug') return bad('Đường dẫn này đã có webinar khác dùng.', 409);
  if (!w) return bad('Không tìm thấy webinar.', 404);
  await logAction(actorOf(user), status !== before.status ? `webinar-${status}` : 'sua-webinar', w.slug, w.content.title);
  return NextResponse.json({ webinar: w }, { headers: noStore });
}

export async function PATCH(req: Request) {
  const user = await requireAny(req, ['content.publish', 'leads.write']);
  if (user instanceof Response) return user;
  const v = await readJson(req, 2_000);
  if (!v) return bad('Không đọc được dữ liệu gửi lên.');
  // Bật phân hệ / khối trang chủ: quyền xuất bản. Email tự động: quyền khách hàng hoặc xuất bản.
  if ((typeof v.enabled === 'boolean' || typeof v.home === 'boolean') && !userCan(user, 'content.publish')) return bad('Chỉ người có quyền xuất bản bật/tắt được phân hệ.', 403);
  const ACTION = { enabled: 'bat-tat-webinar', home: 'webinar-khoi-trang-chu', mail: 'webinar-email-tu-dong' } as const;
  for (const k of ['enabled', 'home', 'mail'] as const) {
    if (typeof v[k] !== 'boolean') continue;
    await setWebinarSetting(k, v[k] ? '1' : '0', user.name);
    await logAction(actorOf(user), ACTION[k], '', v[k] ? 'Bật' : 'Tắt');
  }
  return NextResponse.json({ settings: await webinarSettings() }, { headers: noStore });
}

export async function DELETE(req: Request) {
  const user = await requireAny(req, ['content.publish']);
  if (user instanceof Response) return user;
  const id = new URL(req.url).searchParams.get('id') || '';
  const w = await getWebinarById(id);
  if (!w) return bad('Không tìm thấy webinar.', 404);
  const r = await deleteWebinar(id);
  if (r === 'has-reg') return bad('Webinar đã có người đăng ký nên không xoá được (giữ dữ liệu khách). Hãy chuyển về Nháp để ẩn.', 409);
  await logAction(actorOf(user), 'xoa-webinar', w.slug, w.content.title);
  return NextResponse.json({ ok: r }, { headers: noStore });
}
