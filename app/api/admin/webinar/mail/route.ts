import { NextResponse } from 'next/server';
import { actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { senderFor } from '@/lib/crm-mailbox-db';
import { MAIL_KIND, type MailKind } from '@/lib/webinar-mail';
import { getWebinarById, webinarSettings } from '@/lib/webinar-db';
import { lastMailRun, mailCounts, mailKinds, runWebinarMail, sendTestMail, setMailKind } from '@/lib/webinar-mail-run';
import { bad, noStore, readJson, requireAny } from '@/lib/webinar-admin';

/**
 * Email tự động của webinar.
 * GET  → { enabled, sender (tên + địa chỉ gửi, không có mật khẩu), lastRun, counts (30 ngày) }
 * POST { action:'run' }                       → chạy ngay một lượt
 * POST { action:'test', to, kind, webinarId } → gửi thử một thư mẫu tới địa chỉ admin nhập
 * POST { action:'kind', kind, on }            → bật / tắt riêng một loại thư
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

export async function GET(req: Request) {
  const user = await requireAny(req, ['leads.read', 'content.read']);
  if (user instanceof Response) return user;
  const sender = await senderFor('');
  return NextResponse.json({
    enabled: (await webinarSettings()).mail,
    sender: typeof sender === 'string' ? { ready: false, label: '', error: sender } : { ready: true, label: sender.label, error: '' },
    lastRun: await lastMailRun(), counts: await mailCounts(), kinds: await mailKinds()
  }, { headers: noStore });
}

export async function POST(req: Request) {
  const user = await requireAny(req, ['leads.write', 'content.publish']);
  if (user instanceof Response) return user;
  const v = await readJson(req, 2_000);
  if (!v) return bad('Không đọc được dữ liệu gửi lên.');
  if (v.action === 'run') {
    const r = await runWebinarMail();
    return NextResponse.json(r, { headers: noStore });
  }
  if (v.action === 'test') {
    const to = typeof v.to === 'string' ? v.to.trim().slice(0, 200) : '';
    if (!EMAIL.test(to)) return bad('Nhập email nhận thử.');
    const kind = (typeof v.kind === 'string' && v.kind in MAIL_KIND ? v.kind : 'confirm') as MailKind;
    const w = typeof v.webinarId === 'string' ? await getWebinarById(v.webinarId) : null;
    if (!w) return bad('Chọn webinar.');
    const error = await sendTestMail(to, kind, w);
    await logAction(actorOf(user), 'webinar-email-gui-thu', w.slug, `${MAIL_KIND[kind]}${error ? ' — lỗi' : ''}`);
    if (error) return bad(error, 502);
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  if (v.action === 'kind') {
    if (typeof v.kind !== 'string' || !(v.kind in MAIL_KIND) || typeof v.on !== 'boolean') return bad('Loại thư không hợp lệ.');
    const actor = actorOf(user);
    const kinds = await setMailKind(v.kind as MailKind, v.on, actor.name);
    await logAction(actor, 'webinar-email-loai', v.kind, `${MAIL_KIND[v.kind as MailKind]} — ${v.on ? 'bật' : 'tắt'}`);
    return NextResponse.json({ ok: true, kinds }, { headers: noStore });
  }
  return bad('Thao tác không hợp lệ.');
}
