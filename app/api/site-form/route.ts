import { NextResponse } from 'next/server';
import { sameOrigin } from '@/lib/origin';
import { allowAction } from '@/lib/rate-limit';
import { addLead, BwError } from '@/lib/builder/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const H = { 'Cache-Control': 'no-store' };

/**
 * Form liên hệ trên website khách đã xuất bản (Web Builder): { site: <địa chỉ>, page, name, phone, email, message, website (bẫy) }.
 * Chỉ báo thành công SAU KHI đã lưu vào cơ sở dữ liệu. Email thông báo chưa cấu hình: không gửi, dữ liệu vẫn được lưu.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Yêu cầu không hợp lệ.' }, { status: 403, headers: H });
  if (Number(req.headers.get('content-length') || 0) > 16_000) return NextResponse.json({ error: 'Nội dung quá dài.' }, { status: 413, headers: H });
  let v: Record<string, unknown>;
  try { v = await req.json(); if (!v || typeof v !== 'object') throw 0; } catch { return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400, headers: H }); }
  // Bẫy chống spam: bot điền ô ẩn → bỏ qua, không lưu (phản hồi giống thành công để bot không dò ra)
  if (typeof v.website === 'string' && v.website.trim()) return NextResponse.json({ ok: true }, { status: 201, headers: H });
  try {
    if (!(await allowAction(req, 'bw-form', { minute: 5, day: 30, siteDay: 3000 }))) return NextResponse.json({ error: 'Bạn gửi quá nhiều lần. Hãy thử lại sau ít phút.' }, { status: 429, headers: H });
    await addLead(String(v.site || ''), v);
    return NextResponse.json({ ok: true }, { status: 201, headers: H });
  } catch (e) {
    if (e instanceof BwError) return NextResponse.json({ error: e.message }, { status: e.status, headers: H });
    return NextResponse.json({ error: 'Chưa gửi được. Hãy thử lại sau ít phút.' }, { status: 500, headers: H });
  }
}
