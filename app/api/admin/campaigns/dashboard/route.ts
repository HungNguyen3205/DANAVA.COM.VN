import { NextResponse } from 'next/server';
import { sql } from '@/lib/campaign-db';
import { listCustomers } from '@/lib/crm-db';
import { stageOf } from '@/lib/crm';
import { buildDashboard, rangeStart, validRange, type CampaignRow, type CrmRow, type LeadRow, type RegRow, type VisitRow } from '@/lib/campaign-dashboard';
import { noStore, requireAny } from '@/lib/webinar-admin';
import { LEAD_ALIVE_SQL } from '@/lib/lead-edit';

/**
 * Quản trị → DANAVA CAMPAIGN → Chiến dịch → Tổng quan.
 * GET ?range=7|30|90|all (mặc định 30) → CampaignDashboard (lib/campaign-dashboard.ts).
 * Chỉ trả số đã gộp; số điện thoại chỉ dùng trên máy chủ để đếm người khác nhau.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX = { visits: 300_000, regs: 100_000, leads: 100_000 };

export async function GET(req: Request) {
  const user = await requireAny(req, ['content.read']);
  if (user instanceof Response) return user;
  const q = new URL(req.url).searchParams.get('range');
  const range = validRange(q) ? q : '30';
  const now = Date.now();
  const from = rangeStart(range, now);
  const s = await sql();

  const campaigns: CampaignRow[] = (await s.all<{ id: string; slug: string; name: string; status: string; published_at: number | null }>(
    'SELECT id, slug, name, status, published_at FROM campaigns ORDER BY updated_at DESC LIMIT 500'
  )).map(r => ({ id: r.id, slug: r.slug, name: r.name, status: r.status, publishedAt: r.published_at === null ? null : Number(r.published_at) }));

  const visits = await s.all<{ path: string; started: number }>(
    `SELECT path, started FROM visits WHERE started>=? AND path LIKE '/campaign/%' LIMIT ${MAX.visits}`, [from]
  ).then(rows => rows.map((r): VisitRow => ({ path: r.path, started: Number(r.started) })), () => null);

  const regs = await s.all<{ created_at: number; status: string; utm: string | null; crm_id: string | null; phone: string }>(
    `SELECT created_at, status, utm, crm_id, phone FROM webinar_registrations WHERE created_at>=? AND utm LIKE ? LIMIT ${MAX.regs}`, [from, '%"campaign":%']
  ).then(rows => rows.map((r): RegRow => ({ createdAt: Number(r.created_at), status: r.status, utm: r.utm, crmId: r.crm_id, phone: r.phone })), () => null);

  const leads = await s.all<{ source: string | null; phone: string | null; created_at: number }>(
    `SELECT source, phone, created_at FROM leads WHERE created_at>=? AND source LIKE 'campaign:%' AND ${LEAD_ALIVE_SQL} LIMIT ${MAX.leads}`, [from]
  ).then(rows => rows.map((r): LeadRow => ({ source: r.source, phone: r.phone, createdAt: Number(r.created_at) })), () => null);

  // Chỉ đọc CRM khi có người để đối chiếu
  let crm: CrmRow[] | null = [];
  if ((regs && regs.length) || (leads && leads.length)) {
    crm = await listCustomers().then(list => list.map(c => ({ id: c.id, phone: c.phone, stage: stageOf(c) })), () => null);
  }

  const data = buildDashboard({ campaigns, visits, regs, leads, crm, from, now, range });
  if (visits && visits.length >= MAX.visits) data.notes.push(`Lượt xem vượt ${MAX.visits.toLocaleString('vi-VN')} dòng trong khoảng này: chỉ đếm phần đầu, chọn khoảng ngắn hơn để có số đủ.`);
  if (regs && regs.length >= MAX.regs) data.notes.push('Số đăng ký vượt giới hạn đọc một lần: chọn khoảng ngắn hơn để có số đủ.');
  return NextResponse.json(data, { headers: noStore });
}
