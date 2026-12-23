/**
 * Dùng chung cho API quản trị webinar (app/api/admin/webinar/*): quyền "một trong các quyền", đọc JSON có giới hạn, CSV an toàn cho Excel.
 */
import { NextResponse } from 'next/server';
import { sameOrigin, session, type SessionUser } from './auth';
import { can, type Permission } from './permissions';

export const noStore = { 'Cache-Control': 'no-store' };
export const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });

/** Được phép nếu có MỘT trong các quyền (ví dụ lịch buổi: biên tập nội dung hoặc kinh doanh). Kiểm tra giống requirePermission. */
export async function requireAny(req: Request, perms: Permission[], mutation = req.method !== 'GET' && req.method !== 'HEAD'): Promise<SessionUser | Response> {
  const s = await session();
  if (!s) return new Response(null, { status: 401 });
  if (mutation && (!sameOrigin(req) || req.headers.get('x-csrf-token') !== s.csrf)) return new Response(null, { status: 403 });
  if (!perms.some(p => can(s.user.role, p))) return Response.json({ error: 'Tài khoản của bạn không có quyền thực hiện thao tác này.' }, { status: 403 });
  return s.user;
}
export const userCan = (u: SessionUser, p: Permission) => can(u.role, p);

export async function readJson(req: Request, max = 200_000): Promise<Record<string, unknown> | null> {
  if (Number(req.headers.get('content-length') || 0) > max) return null;
  try {
    const raw = await req.text();
    if (raw.length > max) return null;
    const v = JSON.parse(raw);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch { return null; }
}

export { csv, csvCell, vnDay } from './webinar.ts';
