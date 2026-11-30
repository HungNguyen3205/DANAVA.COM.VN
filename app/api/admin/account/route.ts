import { NextResponse } from 'next/server';
import { actorOf, currentSessionKey, loginAllowed, clearLoginAttempts, session, sameOrigin } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { changeOwnPassword, MIN_PASSWORD } from '@/lib/users';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });

/**
 * Tự đổi mật khẩu: { current, password }. Mọi tài khoản đã đăng nhập đều dùng được (không cần quyền riêng).
 * Chủ website đổi mật khẩu trên máy chủ (DANAVA_ADMIN_PASSWORD_HASH), không đổi ở đây.
 */
export async function PATCH(req: Request) {
  if (Number(req.headers.get('content-length') || 0) > 4096) return new Response(null, { status: 413 });
  const me = await sessionUser(req);
  if (me instanceof Response) return me;
  if (me.id === 'owner') return bad('Mật khẩu chủ website được đặt trên máy chủ (biến DANAVA_ADMIN_PASSWORD_HASH), không đổi trong admin.');
  let v: { current?: unknown; password?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  if (typeof v.current !== 'string' || typeof v.password !== 'string') return bad('Nhập mật khẩu hiện tại và mật khẩu mới.');
  if (v.password.length < MIN_PASSWORD || v.password.length > 256) return bad(`Mật khẩu mới tối thiểu ${MIN_PASSWORD} ký tự.`);
  if (v.password === v.current) return bad('Mật khẩu mới phải khác mật khẩu hiện tại.');
  const key = `password:${me.id}`;
  if (!await loginAllowed(key)) return bad('Nhập sai quá nhiều lần. Hãy thử lại sau 15 phút.', 429);
  const result = await changeOwnPassword(me.id, v.current, v.password, await currentSessionKey());
  if (result === 'wrong') return bad('Mật khẩu hiện tại không đúng.', 403);
  if (result === 'missing') return bad('Không tìm thấy tài khoản.', 404);
  await clearLoginAttempts(key);
  await logAction(actorOf(me), 'doi-mat-khau', me.name);
  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}

/** Người đang đăng nhập (đúng nguồn gốc + CSRF), không xét quyền. */
async function sessionUser(req: Request) {
  const s = await session();
  if (!s) return new Response(null, { status: 401 });
  if (!sameOrigin(req) || req.headers.get('x-csrf-token') !== s.csrf) return new Response(null, { status: 403 });
  return s.user;
}
