/** Tiện ích chung cho API của Web Builder (app/api/builder/…): phiên đăng nhập, CSRF, đọc JSON, trả lỗi. */
import { NextResponse } from 'next/server';
import { session, sameOrigin } from '../auth.ts';
import { BwError, type BwUser } from './store.ts';

export const NO_STORE = { 'Cache-Control': 'no-store' };

/** Người dùng đã đăng nhập; thao tác thay đổi dữ liệu còn cần cùng nguồn gốc và đúng mã CSRF của phiên. */
export async function bwUser(req: Request, mutation = req.method !== 'GET' && req.method !== 'HEAD'): Promise<BwUser | Response> {
  const s = await session();
  if (!s) return NextResponse.json({ error: 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.' }, { status: 401, headers: NO_STORE });
  if (mutation && (!sameOrigin(req) || req.headers.get('x-csrf-token') !== s.csrf)) return NextResponse.json({ error: 'Yêu cầu không hợp lệ. Hãy tải lại trang.' }, { status: 403, headers: NO_STORE });
  return { id: s.user.id, name: s.user.name, role: s.user.role };
}

export async function readJson(req: Request, max = 64_000): Promise<Record<string, unknown>> {
  if (Number(req.headers.get('content-length') || 0) > max) throw new BwError(413, 'Dữ liệu gửi lên quá lớn.');
  const raw = await req.text();
  if (raw.length > max) throw new BwError(413, 'Dữ liệu gửi lên quá lớn.');
  try {
    const v = JSON.parse(raw);
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw 0;
    return v;
  } catch { throw new BwError(400, 'Dữ liệu không hợp lệ.'); }
}

export function ok(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export function fail(e: unknown) {
  if (e instanceof BwError) return NextResponse.json({ error: e.message }, { status: e.status, headers: NO_STORE });
  console.error('[builder]', e);
  return NextResponse.json({ error: 'Máy chủ chưa xử lý được yêu cầu. Hãy thử lại sau ít phút.' }, { status: 500, headers: NO_STORE });
}
