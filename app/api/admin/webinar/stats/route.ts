import { NextResponse } from 'next/server';
import { webinarStats } from '@/lib/webinar-db';
import { noStore, requireAny, vnDay } from '@/lib/webinar-admin';

/** Số liệu tổng quan webinar: GET ?webinar=&campaign=&from=YYYY-MM-DD&to=YYYY-MM-DD. Không trả dữ liệu cá nhân. */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const user = await requireAny(req, ['reports.read', 'leads.read']);
  if (user instanceof Response) return user;
  const q = new URL(req.url).searchParams;
  return NextResponse.json(await webinarStats({
    webinarId: q.get('webinar') || undefined, campaign: (q.get('campaign') || '').trim().slice(0, 100) || undefined,
    from: vnDay(q.get('from')), to: vnDay(q.get('to'), true)
  }), { headers: noStore });
}
