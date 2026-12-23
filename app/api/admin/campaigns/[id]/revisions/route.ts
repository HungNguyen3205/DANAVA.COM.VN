import { NextResponse } from 'next/server';
import { getCampaign, listRevisions } from '@/lib/campaign-db';
import { bad, noStore, requireAny } from '@/lib/webinar-admin';

/** GET → { revisions }: lịch sử xuất bản / khôi phục của một chiến dịch (mới nhất trước, tối đa 100). */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAny(req, ['content.read']);
  if (user instanceof Response) return user;
  const { id } = await params;
  if (!/^[a-z0-9_]{1,40}$/i.test(id) || !(await getCampaign(id))) return bad('Không tìm thấy chiến dịch.', 404);
  return NextResponse.json({ revisions: await listRevisions(id) }, { headers: noStore });
}
