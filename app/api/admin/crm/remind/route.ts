import { NextResponse } from 'next/server';
import { requirePermission, actorOf } from '@/lib/auth';
import { CRM_ID, REMIND_DAYS, emptyItem, addMonths, today } from '@/lib/crm';
import { composeReminder } from '@/lib/crm-remind';
import { mailSettings, sendMail } from '@/lib/crm-mail';
import { lastRun, runReminders, sendManual } from '@/lib/crm-remind-run';

/**
 * Nhắc gia hạn qua email (Quản trị → Khách hàng → Hồ sơ khách hàng).
 * GET                                  → { ready, from, replyTo, bcc, days, lastRun }  (không bao giờ trả mật khẩu)
 * POST { action: 'run' }               → gửi ngay cho mọi khách tới mốc nhắc
 * POST { action: 'test', to }          → gửi email mẫu để kiểm tra hộp thư gửi
 * POST { action: 'send', id, items }   → gửi tay cho một khách, các sản phẩm đã chọn → { item }
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });

export async function GET(req: Request) {
  const user = await requirePermission(req, 'leads.read');
  if (user instanceof Response) return user;
  const s = mailSettings();
  return NextResponse.json({ ready: s.ready, from: s.from, replyTo: s.replyTo, bcc: !!s.bcc, days: REMIND_DAYS, lastRun: await lastRun().catch(() => null) }, { headers: noStore });
}

export async function POST(req: Request) {
  if (Number(req.headers.get('content-length') || 0) > 10_000) return new Response(null, { status: 413 });
  const user = await requirePermission(req, 'leads.write', true);
  if (user instanceof Response) return user;
  let v: { action?: unknown; to?: unknown; id?: unknown; items?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  const actor = actorOf(user);
  if (!mailSettings().ready) return bad('Chưa cài hộp thư gửi email. Xem hướng dẫn trong ô Nhắc gia hạn.', 503);

  if (v.action === 'run') {
    const r = await runReminders(actor.name, actor);
    return NextResponse.json(r, { headers: noStore });
  }
  if (v.action === 'test') {
    const to = typeof v.to === 'string' ? v.to.trim().slice(0, 200) : '';
    // Sản phẩm mẫu hết hạn sau 1 tháng
    const sample = { ...emptyItem(), name: 'Tên miền', plan: 'vi-du.vn', price: 450000, cycle: 'year' as const, end: addMonths(today(), 1) };
    const mail = composeReminder({ name: 'Nguyễn Văn A (email thử)', email: to, kind: 'person', owner: actor.name }, [sample]);
    const error = await sendMail({ ...mail, subject: '[THỬ] ' + mail.subject });
    return error ? bad(error, 502) : NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (v.action === 'send') {
    const id = typeof v.id === 'string' && CRM_ID.test(v.id) ? v.id : '';
    const items = Array.isArray(v.items) ? v.items.filter((x): x is string => typeof x === 'string').slice(0, 100) : [];
    if (!id) return bad('Thiếu mã khách hàng.');
    const r = await sendManual(id, items, actor.name);
    if (r.error) return NextResponse.json({ error: r.error, item: r.item }, { status: 502, headers: noStore });
    return NextResponse.json({ item: r.item }, { headers: noStore });
  }
  return bad('Thao tác không hợp lệ.');
}
