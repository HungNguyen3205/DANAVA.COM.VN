import { NextResponse } from 'next/server';
import { actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { REG_STATUS, vnDate, vnRange, type RegStatus } from '@/lib/webinar';
import { listRegistrations, listWebinars, registrationActivities, updateRegistration, type RegFilter } from '@/lib/webinar-db';
import { bad, csv, noStore, readJson, requireAny, vnDay } from '@/lib/webinar-admin';

/**
 * Người đăng ký webinar (dữ liệu cá nhân: chỉ quyền khách hàng).
 * GET ?webinar=&session=&status=&owner=&q=&campaign=&from=&to=&page=&size= → { items, total, owners }
 * GET ?activities=<id>  → nhật ký của một người
 * GET ?export=csv       → file CSV (mở bằng Excel), ghi nhật ký thao tác
 * PUT { id, status?, owner?, note?, sessionId?, log? }
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const filterOf = (q: URLSearchParams): RegFilter => ({
  webinarId: q.get('webinar') || undefined, sessionId: q.get('session') || undefined, status: q.get('status') || undefined,
  owner: q.get('owner') || undefined, q: (q.get('q') || '').trim().slice(0, 100) || undefined, campaign: (q.get('campaign') || '').trim().slice(0, 100) || undefined,
  from: vnDay(q.get('from')), to: vnDay(q.get('to'), true)
});

export async function GET(req: Request) {
  const user = await requireAny(req, ['leads.read']);
  if (user instanceof Response) return user;
  const q = new URL(req.url).searchParams;
  const act = q.get('activities');
  if (act) return NextResponse.json({ activities: await registrationActivities(act) }, { headers: noStore });
  const f = filterOf(q);
  if (q.get('export') === 'csv') {
    const { items } = await listRegistrations(f, 1, 5000);
    const titles = new Map((await listWebinars({ all: true })).map(w => [w.id, w.content.title]));
    const rows: unknown[][] = [['Mã', 'Họ tên', 'Số điện thoại', 'Email', 'Doanh nghiệp', 'Mô hình', 'Tỉnh/thành', 'Số cơ sở', 'Quy mô hội viên', 'Phần mềm đang dùng', 'Vấn đề cần tư vấn', 'Webinar', 'Buổi', 'Nguồn', 'UTM campaign', 'Trạng thái', 'Phụ trách', 'Ghi chú', 'Ngày đăng ký', 'Nội dung quan tâm', 'Câu hỏi gửi trước', 'Đồng ý nhận thông tin']];
    for (const r of items) rows.push([r.code, r.name, r.phone, r.email, r.extra.company, r.extra.model, r.extra.province, r.extra.branches, r.extra.members, r.extra.software, r.extra.need,
      titles.get(r.webinarId) || '', `${vnDate(r.startsAt)} ${vnRange(r.startsAt, r.endsAt)}`, r.source, r.utm.utm_campaign || '', REG_STATUS[r.status], r.owner, r.note,
      new Date(r.createdAt + 7 * 3600_000).toISOString().slice(0, 16).replace('T', ' '), r.extra.interest || '', r.extra.question || '', r.extra.marketing ? 'có' : '']);
    await logAction(actorOf(user), 'xuat-dang-ky-webinar', '', `${items.length} dòng`);
    return new Response(csv(rows), { headers: { ...noStore, 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="dang-ky-webinar-${new Date().toISOString().slice(0, 10)}.csv"` } });
  }
  const page = Math.max(1, Number(q.get('page')) || 1), size = Math.min(200, Math.max(10, Number(q.get('size')) || 50));
  return NextResponse.json(await listRegistrations(f, page, size), { headers: noStore });
}

export async function PUT(req: Request) {
  const user = await requireAny(req, ['leads.write']);
  if (user instanceof Response) return user;
  const v = await readJson(req, 10_000);
  if (!v || typeof v.id !== 'string') return bad('Thiếu mã đăng ký.');
  const status = typeof v.status === 'string' ? (v.status in REG_STATUS ? v.status as RegStatus : null) : undefined;
  if (status === null) return bad('Trạng thái không hợp lệ.');
  const r = await updateRegistration(v.id, {
    status, owner: typeof v.owner === 'string' ? v.owner : undefined, note: typeof v.note === 'string' ? v.note : undefined,
    sessionId: typeof v.sessionId === 'string' && v.sessionId ? v.sessionId : undefined, log: typeof v.log === 'string' ? v.log : undefined
  }, user.name);
  if (r === 'notfound') return bad('Không tìm thấy người đăng ký hoặc buổi.', 404);
  if (r === 'full') return bad('Buổi này đã đủ suất. Tăng sức chứa ở tab Lịch hoặc chọn buổi khác.', 409);
  if (r === 'dup') return bad('Số điện thoại này đã có đăng ký ở buổi đó.', 409);
  if (r === 'closed') return bad('Buổi này đã huỷ.', 409);
  await logAction(actorOf(user), 'sua-dang-ky-webinar', v.id, status ? REG_STATUS[status] : '');
  return NextResponse.json({ ok: true }, { headers: noStore });
}
