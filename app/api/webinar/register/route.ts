import { NextResponse } from 'next/server';
import { sameOrigin } from '@/lib/origin';
import { allowAction } from '@/lib/rate-limit';
import { canPreview } from '@/lib/auth';
import { cleanRegistration } from '@/lib/webinar';
import { registerWebinar, webinarSettings } from '@/lib/webinar-db';
import { ensureMailTimer, runWebinarMail } from '@/lib/webinar-mail-run';

/**
 * Đăng ký webinar (form ở components/site/webinar/WebinarForm.tsx).
 * Kiểm tra lại toàn bộ ở máy chủ; chỉ trả thành công SAU KHI đã lưu. Không trả lại số điện thoại / email.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const H = { 'Cache-Control': 'no-store' };
const MAX_BODY = 8_000;
const fail = (error: string, status: number, extra: Record<string, unknown> = {}) => NextResponse.json({ error, ...extra }, { status, headers: H });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail('Yêu cầu không hợp lệ.', 403);
  if (!(await webinarSettings()).enabled && !(await canPreview())) return new Response(null, { status: 404 });
  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return fail('Nội dung quá dài.', 413);
    body = JSON.parse(raw);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
  } catch { return fail('Dữ liệu không hợp lệ.', 400); }
  // Bẫy bot: ô ẩn có chữ → coi như xong, không lưu
  if (typeof body.website_trap === 'string' && body.website_trap.trim()) return NextResponse.json({ ok: true, bot: true }, { status: 201, headers: H });
  if (!(await allowAction(req, 'webinar-reg', { minute: 5, day: 20, siteDay: 3000 }))) return fail('Bạn gửi quá nhiều lần. Vui lòng thử lại sau ít phút.', 429);
  const input = cleanRegistration(body);
  if (typeof input === 'string') return fail(input, 400);
  try {
    const r = await registerWebinar(input);
    if (!r.ok) {
      const msg = {
        notfound: 'Không tìm thấy buổi webinar này. Vui lòng tải lại trang và chọn buổi khác.',
        closed: 'Buổi này đã đóng đăng ký. Vui lòng chọn buổi khác.',
        full: 'Buổi này vừa đủ suất. Bạn có thể chọn buổi khác hoặc đăng ký danh sách chờ.',
        dup: 'Số điện thoại này đã đăng ký buổi này rồi. DANAVA sẽ liên hệ xác nhận với bạn.'
      }[r.reason];
      return fail(msg, r.reason === 'full' || r.reason === 'dup' ? 409 : r.reason === 'closed' ? 410 : 404, { reason: r.reason });
    }
    // Email xác nhận gửi nền (không chờ SMTP); chỉ gửi khi admin đã bật "Gửi email tự động"
    ensureMailTimer();
    runWebinarMail({ regId: r.id }).catch(e => console.error('[webinar] email xác nhận lỗi:', e instanceof Error ? e.message : 'không rõ'));
    const c = r.webinar.content;
    return NextResponse.json({
      ok: true, code: r.code, waitlist: r.waitlist,
      webinar: { title: c.title, slug: r.webinar.slug, format: c.format },
      session: { startsAt: r.session.startsAt, endsAt: r.session.endsAt }
    }, { status: 201, headers: H });
  } catch (e) {
    console.error('[webinar] đăng ký lỗi:', e instanceof Error ? e.message : 'không rõ');
    return fail('Chưa lưu được đăng ký. Vui lòng thử lại hoặc gọi hotline DANAVA.', 500);
  }
}

export async function GET() { return new Response(null, { status: 405 }); }
