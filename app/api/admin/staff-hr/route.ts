import { NextResponse } from 'next/server';
import { requirePermission, actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { canManageProfiles } from '@/lib/permissions';
import { staffIdOf } from '@/lib/users';
import { listHr, saveHr } from '@/lib/staff-hr-db';
import { HR_BIRTHDAY, HR_ID, staffHrError, type StaffHr } from '@/lib/staff-hr';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });

/**
 * Hồ sơ nhân sự nội bộ (cấp bậc, phòng ban, SĐT, email, trạng thái, ngày sinh) — không thuộc nội dung website.
 * GET → quản trị/biên tập: mọi người; nhân viên: chỉ hồ sơ gắn với tài khoản của mình.
 * PUT { id, hr, birthday } → chỉ quản trị/biên tập.
 */
export async function GET(req: Request) {
  const user = await requirePermission(req, 'profile.self');
  if (user instanceof Response) return user;
  const manage = canManageProfiles(user.role);
  const mine = manage ? '' : await staffIdOf(user.id);
  const all = await listHr();
  return NextResponse.json({ manage, records: manage ? all : all.filter(r => r.id === mine) }, { headers: noStore });
}

export async function PUT(req: Request) {
  if (Number(req.headers.get('content-length') || 0) > 20_000) return new Response(null, { status: 413 });
  const user = await requirePermission(req, 'profile.self', true);
  if (user instanceof Response) return user;
  if (!canManageProfiles(user.role)) return bad('Chỉ quản trị viên hoặc biên tập viên sửa được hồ sơ nhân sự.', 403);
  let v: { id?: unknown; hr?: unknown; birthday?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  if (typeof v.id !== 'string' || !HR_ID.test(v.id)) return bad('Mã nhân sự không hợp lệ.');
  if (typeof v.birthday !== 'string' || (v.birthday && !HR_BIRTHDAY.test(v.birthday))) return bad('Ngày sinh dạng ngày/tháng, ví dụ 08/06.');
  const problem = staffHrError(v.hr);
  if (problem) return bad(problem);
  const updatedAt = await saveHr(v.id, v.hr as StaffHr, v.birthday, user.name);
  await logAction(actorOf(user), 'sua-ho-so-nhan-su', v.id, '');
  return NextResponse.json({ ok: true, updatedAt, updatedBy: user.name }, { headers: noStore });
}
