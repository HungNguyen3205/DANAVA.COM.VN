import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requirePermission, actorOf, type SessionUser } from '@/lib/auth';
import { getWorkingContent, logAction, updateStaffCard, updateStaffPhoto } from '@/lib/database';
import { okImage } from '@/lib/page-blocks';
import { validCrop } from '@/lib/image-crop';
import { canManageProfiles } from '@/lib/permissions';
import { personPhoto } from '@/lib/media';
import { defaultPage, staffPageError, type StaffPage } from '@/lib/staff-page';
import { deleteStaffPage, getStaffPage, listStaffPages, saveStaffPage } from '@/lib/staff-pages-db';
import { staffIdOf } from '@/lib/users';
import { teamCard } from '@/lib/team-card';
import { BIRTHDAY, birthdays, setBirthday } from '@/lib/staff-private';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };
/** Trang công khai cập nhật ngay sau khi lưu (giống xuất bản nội dung). */
const refresh = (id: string) => { try { revalidatePath(`/doi-ngu/${id}/`); revalidatePath('/', 'layout'); } catch {} };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });

/** Người được phép sửa hồ sơ `id`: quản trị/biên tập sửa mọi hồ sơ, người khác chỉ hồ sơ được gắn với tài khoản. */
async function access(user: SessionUser, id: string) {
  const mine = await staffIdOf(user.id);
  return { mine, ok: canManageProfiles(user.role) || (!!mine && mine === id) };
}

/**
 * GET            → danh sách thành viên được phép soạn (quản trị: tất cả; nhân viên: chỉ mình)
 * GET ?id=<mã>   → hồ sơ của một người (chưa soạn → hồ sơ gợi ý, chưa hiển thị)
 */
export async function GET(req: Request) {
  const user = await requirePermission(req, 'profile.self');
  if (user instanceof Response) return user;
  const id = new URL(req.url).searchParams.get('id') || '';
  const { data } = await getWorkingContent();
  const { mine, ok } = await access(user, id);
  const manage = canManageProfiles(user.role);
  const bdays = await birthdays();
  if (!id) {
    const pages = await listStaffPages();
    const members = data.staff.filter(p => manage || p.id === mine).map(p => ({
      id: p.id, name: p.name, role: p.role, visible: p.visible, photo: personPhoto(p), crop: p.crop || '', birthday: bdays[p.id] || '',
      hasPage: !!pages[p.id], published: !!pages[p.id]?.published, updatedAt: pages[p.id]?.updatedAt || 0, updatedBy: pages[p.id]?.updatedBy || ''
    }));
    return NextResponse.json({ manage, mine, members }, { headers: noStore });
  }
  if (!ok) return bad('Bạn chỉ sửa được hồ sơ năng lực của chính mình.', 403);
  const person = data.staff.find(p => p.id === id);
  if (!person) return bad('Không tìm thấy thành viên này trong Đội ngũ.', 404);
  const stored = await getStaffPage(id);
  const member = { id: person.id, name: person.name, role: person.role, visible: person.visible, photo: personPhoto(person), crop: person.crop || '', birthday: bdays[person.id] || '',
    // Liên hệ gốc (trống = website dùng hotline / email công ty) cho khung "Thông tin danh thiếp"
    phone: person.phone || '', email: person.email || '' };
  // Dữ liệu danh thiếp (xem trước mẫu "Danh thiếp" trong trình soạn)
  const card = teamCard(data, person, stored?.page.website || '');
  return NextResponse.json(stored
    ? { member, page: stored.page, published: stored.published, updatedAt: stored.updatedAt, updatedBy: stored.updatedBy, isDefault: false, card }
    : { member, page: defaultPage(person, personPhoto(person)), published: false, updatedAt: 0, updatedBy: '', isDefault: true, card }, { headers: noStore });
}

/** Lưu: { id, page, published } */
export async function PUT(req: Request) {
  if (Number(req.headers.get('content-length') || 0) > 400_000) return new Response(null, { status: 413 });
  const user = await requirePermission(req, 'profile.self', true);
  if (user instanceof Response) return user;
  let v: { id?: unknown; page?: unknown; published?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  if (typeof v.id !== 'string' || typeof v.published !== 'boolean') return bad('Thiếu thông tin hồ sơ.');
  const { ok } = await access(user, v.id);
  if (!ok) return bad('Bạn chỉ sửa được hồ sơ năng lực của chính mình.', 403);
  const { data } = await getWorkingContent();
  if (!data.staff.some(p => p.id === v.id)) return bad('Không tìm thấy thành viên này trong Đội ngũ.', 404);
  const problem = staffPageError(v.page);
  if (problem) return bad(problem);
  const updatedAt = await saveStaffPage(v.id, v.page as StaffPage, v.published, user.name);
  refresh(v.id);
  await logAction(actorOf(user), 'sua-ho-so-nang-luc', v.id, v.published ? 'đang hiển thị' : 'đang ẩn');
  return NextResponse.json({ ok: true, updatedAt, updatedBy: user.name }, { headers: noStore });
}

/** Ảnh đại diện của thành viên (dùng ở trang Đội ngũ, hồ sơ, bài viết…): { id, image, crop }. Có hiệu lực ngay. */
export async function PATCH(req: Request) {
  if (Number(req.headers.get('content-length') || 0) > 16000) return new Response(null, { status: 413 });
  const user = await requirePermission(req, 'profile.self', true);
  if (user instanceof Response) return user;
  let v: { id?: unknown; image?: unknown; crop?: unknown; birthday?: unknown; card?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  // Ngày sinh (nội bộ, chỉ hiện trong admin): { id, birthday: 'dd/mm' | '' }
  if (v.birthday !== undefined) {
    if (typeof v.id !== 'string' || typeof v.birthday !== 'string' || (v.birthday && !BIRTHDAY.test(v.birthday))) return bad('Ngày sinh dạng ngày/tháng, ví dụ 08/06.');
    if (!(await access(user, v.id)).ok) return bad('Bạn chỉ sửa được thông tin của chính mình.', 403);
    await setBirthday(v.id, v.birthday);
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  // Thông tin trên danh thiếp: { id, card: { phone, email, bio, skills[] } }
  if (v.card !== undefined) {
    const c = v.card as Record<string, unknown>;
    if (typeof v.id !== 'string' || !c || typeof c !== 'object') return bad('Thiếu thông tin danh thiếp.');
    const phone = typeof c.phone === 'string' ? c.phone.trim() : undefined;
    const email = typeof c.email === 'string' ? c.email.trim() : undefined;
    const bio = typeof c.bio === 'string' ? c.bio.trim() : undefined;
    const skills = Array.isArray(c.skills) ? c.skills.filter((x): x is string => typeof x === 'string').map(x => x.trim()).filter(Boolean) : undefined;
    if (phone !== undefined && !/^[0-9+ .()-]{0,20}$/.test(phone)) return bad('Số điện thoại chỉ gồm số, dấu + và khoảng trắng (tối đa 20 ký tự).');
    if (email && (email.length > 150 || !/^[^\s@<>"]{1,64}@[^\s@<>"]{1,80}\.[a-z]{2,}$/i.test(email))) return bad('Email chưa đúng định dạng.');
    if (bio !== undefined && bio.length > 1200) return bad('Giới thiệu tối đa 1.200 ký tự.');
    if (skills && (skills.length > 6 || skills.some(x => x.length > 60))) return bad('Tối đa 6 chuyên môn, mỗi mục tối đa 60 ký tự.');
    if (!(await access(user, v.id)).ok) return bad('Bạn chỉ sửa được danh thiếp của chính mình.', 403);
    try {
      if (!await updateStaffCard(v.id, { phone, email, bio, skills }, actorOf(user))) return bad('Không tìm thấy thành viên này trong Đội ngũ.', 404);
    } catch { return bad('Không lưu được: thông tin chưa hợp lệ.'); }
    refresh(v.id);
    await logAction(actorOf(user), 'sua-danh-thiep', v.id);
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (typeof v.id !== 'string' || typeof v.image !== 'string' || typeof v.crop !== 'string') return bad('Thiếu thông tin ảnh.');
  if (!okImage(v.image) || v.image.length > 250) return bad('Ảnh phải chọn từ Thư viện ảnh hoặc tải lên.');
  if (!validCrop(v.crop)) return bad('Vùng cắt ảnh không hợp lệ.');
  const { ok } = await access(user, v.id);
  if (!ok) return bad('Bạn chỉ đổi được ảnh của chính mình.', 403);
  if (!await updateStaffPhoto(v.id, v.image, v.crop, actorOf(user))) return bad('Không tìm thấy thành viên này trong Đội ngũ.', 404);
  refresh(v.id);
  await logAction(actorOf(user), 'doi-anh-dai-dien', v.id);
  return NextResponse.json({ ok: true }, { headers: noStore });
}

/** Xóa hồ sơ đã soạn (trang /doi-ngu/<mã>/ quay về hồ sơ mặc định): ?id=<mã> */
export async function DELETE(req: Request) {
  const user = await requirePermission(req, 'profile.self', true);
  if (user instanceof Response) return user;
  const id = new URL(req.url).searchParams.get('id') || '';
  const { ok } = await access(user, id);
  if (!ok) return bad('Bạn chỉ sửa được hồ sơ năng lực của chính mình.', 403);
  await deleteStaffPage(id);
  refresh(id);
  await logAction(actorOf(user), 'xoa-ho-so-nang-luc', id);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
