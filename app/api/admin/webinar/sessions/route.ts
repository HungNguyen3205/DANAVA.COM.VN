import { NextResponse } from 'next/server';
import { actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { SESSION_STATUS, vnDate, vnRange, type SessionStatus } from '@/lib/webinar';
import { createSession, ensureSessions, getWebinarById, listSessionsAdmin, updateSession, type SessionInput } from '@/lib/webinar-db';
import { bad, noStore, readJson, requireAny } from '@/lib/webinar-admin';

/**
 * Lịch buổi webinar. Xem: biên tập / kinh doanh / báo cáo. Sửa: biên tập (content.draft) hoặc kinh doanh (leads.write).
 * GET ?webinar=&from=&to=        → { sessions }
 * POST { webinarId, ...buổi }    → tạo buổi một lần
 * POST { action:'generate', webinarId } → tạo ngay các buổi định kỳ còn thiếu
 * PUT  { id, ...buổi }           → đổi giờ, sức chứa, link Meet, đóng/mở/huỷ
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const READ = ['content.read', 'reports.read', 'leads.read'] as const;
const WRITE = ['content.draft', 'leads.write'] as const;

function input(v: Record<string, unknown>): SessionInput | string {
  const startsAt = Number(v.startsAt), endsAt = Number(v.endsAt), capacity = Number(v.capacity);
  if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt) || endsAt <= startsAt) return 'Giờ kết thúc phải sau giờ bắt đầu.';
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1000) return 'Sức chứa từ 1 đến 1000 người.';
  const meetUrl = typeof v.meetUrl === 'string' ? v.meetUrl.trim() : '';
  if (meetUrl && !/^https:\/\/[^\s]{4,480}$/.test(meetUrl)) return 'Link Google Meet phải bắt đầu bằng https://';
  const status = (typeof v.status === 'string' && v.status in SESSION_STATUS ? v.status : 'open') as SessionStatus;
  return { startsAt, endsAt, capacity, meetUrl, note: typeof v.note === 'string' ? v.note.trim().slice(0, 300) : '', status };
}

export async function GET(req: Request) {
  const user = await requireAny(req, [...READ]);
  if (user instanceof Response) return user;
  const q = new URL(req.url).searchParams;
  const from = Number(q.get('from')) || Date.now() - 7 * 86_400_000, to = Number(q.get('to')) || undefined;
  return NextResponse.json({ sessions: await listSessionsAdmin({ webinarId: q.get('webinar') || undefined, from, to }) }, { headers: noStore });
}

export async function POST(req: Request) {
  const user = await requireAny(req, [...WRITE]);
  if (user instanceof Response) return user;
  const v = await readJson(req, 5_000);
  if (!v || typeof v.webinarId !== 'string') return bad('Chọn webinar.');
  const w = await getWebinarById(v.webinarId);
  if (!w) return bad('Không tìm thấy webinar.', 404);
  if (v.action === 'generate') {
    if (!w.content.recurring) return bad('Webinar này chưa bật lịch định kỳ (sửa ở tab Webinar → Lịch định kỳ).');
    const added = await ensureSessions(w, Date.now(), true);
    return NextResponse.json({ added }, { headers: noStore });
  }
  const x = input(v);
  if (typeof x === 'string') return bad(x);
  if (x.startsAt <= Date.now()) return bad('Buổi mới phải ở tương lai.');
  const r = await createSession(v.webinarId, x);
  if (r === 'dup') return bad('Webinar này đã có buổi đúng giờ đó.', 409);
  if (r === 'invalid' || r === 'notfound') return bad('Thông tin buổi chưa đúng.');
  await logAction(actorOf(user), 'tao-buoi-webinar', w.slug, `${vnDate(x.startsAt)} ${vnRange(x.startsAt, x.endsAt)}`);
  return NextResponse.json({ id: r }, { headers: noStore });
}

export async function PUT(req: Request) {
  const user = await requireAny(req, [...WRITE]);
  if (user instanceof Response) return user;
  const v = await readJson(req, 5_000);
  if (!v || typeof v.id !== 'string') return bad('Thiếu mã buổi.');
  const x = input(v);
  if (typeof x === 'string') return bad(x);
  const r = await updateSession(v.id, x);
  if (r === 'dup') return bad('Webinar này đã có buổi khác đúng giờ đó.', 409);
  if (r === 'notfound') return bad('Không tìm thấy buổi.', 404);
  if (r === 'invalid') return bad('Thông tin buổi chưa đúng.');
  await logAction(actorOf(user), 'sua-buoi-webinar', v.id, `${vnDate(x.startsAt)} ${vnRange(x.startsAt, x.endsAt)} · ${SESSION_STATUS[x.status]}`);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
