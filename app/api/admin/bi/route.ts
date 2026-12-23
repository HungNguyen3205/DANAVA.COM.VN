import { NextResponse } from 'next/server';
import { actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { campaignSetting, setCampaignSetting, sql } from '@/lib/campaign-db';
import { listCustomers } from '@/lib/crm-db';
import { stageOf } from '@/lib/crm';
import { cleanPlans, monthKey, monthlyCostTotals, parsePlans, withLedgerSpend, type BiActuals, type CampaignActual, type MonthActual } from '@/lib/bi';
import { loadAllCosts } from './costs/store';
import { bad, noStore, readJson, requireAny } from '@/lib/webinar-admin';

/**
 * Quản trị → Tăng trưởng (Phễu chuyển đổi · Mô phỏng KPI · Kế hoạch kinh doanh). Mặc định CHỈ quản trị (users.manage — Super Admin / Quản trị).
 * GET               → { plans, actuals } — actuals đếm thật trong database, null = hệ thống không có dữ liệu chỉ số đó.
 *                     actuals.months[].spend = tổng Sổ chi phí marketing của tháng (costs/route.ts), null = sổ chưa có khoản nào.
 * PUT { plans, base } → lưu kế hoạch (đã kiểm tra công thức, giới hạn); base = updatedAt đang sửa, khác → 409.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const KEY = 'bi.plans';
const PERM = ['users.manage'] as const; // trùng quyền của mục 'tang-truong' trong menu quản trị
const WINDOW_MONTHS = 12;
const TRIAL = new Set(['dung-thu']);

export async function GET(req: Request) {
  const user = await requireAny(req, [...PERM]);
  if (user instanceof Response) return user;
  const plans = parsePlans(await campaignSetting(KEY));
  return NextResponse.json({ plans, actuals: await actuals() }, { headers: noStore });
}

export async function PUT(req: Request) {
  const user = await requireAny(req, [...PERM]);
  if (user instanceof Response) return user;
  const v = await readJson(req, 100_000);
  if (!v) return bad('Dữ liệu quá dài hoặc không đọc được.', 413);
  const cur = parsePlans(await campaignSetting(KEY));
  if (typeof v.base !== 'number' || v.base !== cur.updatedAt) return bad('Người khác vừa lưu kế hoạch. Tải lại để xem bản mới rồi sửa tiếp.', 409);
  const p = cleanPlans(v.plans);
  if (typeof p === 'string') return bad(p);
  const saved = { ...p, updatedAt: Math.max(Date.now(), cur.updatedAt + 1), updatedBy: user.name.slice(0, 150) };
  await setCampaignSetting(KEY, JSON.stringify(saved), user.name);
  await logAction(actorOf(user), 'luu-ke-hoach-tang-truong', '', `${saved.scenarios.length} kịch bản, ${saved.months.length} tháng`);
  return NextResponse.json({ plans: saved }, { headers: noStore });
}

/* ------------------------------------------------------------ Số thật */
type RegRow = { created_at: number; status: string; utm: string | null; crm_id: string | null; phone: string; starts_at: number };

async function actuals(now = Date.now()): Promise<BiActuals> {
  const notes: string[] = [];
  const from = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth() - (WINDOW_MONTHS - 1), 1) - 7 * 3600_000;
  const s = await sql();
  const months = new Map<string, MonthActual>();
  const row = (m: string) => {
    let r = months.get(m);
    if (!r) { r = { month: m, views: null, leads: 0, attendees: null, trials: null, contracts: null, revenue: null }; months.set(m, r); }
    return r;
  };
  const camp = new Map<string, CampaignActual>();
  const crow = (slug: string) => {
    let r = camp.get(slug);
    if (!r) { r = { slug, name: slug, views: null, leads: 0, attendees: null }; camp.set(slug, r); }
    return r;
  };

  // Đăng ký webinar: lead = số điện thoại khác nhau trong tháng đăng ký; tham dự = điểm danh "Đã tham dự", theo tháng diễn ra buổi
  let regs: RegRow[] = [];
  try {
    regs = await s.all<RegRow>('SELECT r.created_at, r.status, r.utm, r.crm_id, r.phone, s.starts_at FROM webinar_registrations r JOIN webinar_sessions s ON s.id=r.session_id WHERE r.created_at>=? OR s.starts_at>=? LIMIT 50000', [from, from]);
    for (const m of monthsBetween(from, now)) row(m);
  } catch { notes.push('Chưa có bảng đăng ký webinar.'); }
  const phones = new Map<string, Set<string>>();
  const checked = new Set<string>(); // tháng có điểm danh
  const campPhones = new Map<string, Set<string>>();
  const campChecked = new Set<string>();
  for (const r of regs) {
    const reg = monthKey(Number(r.created_at)), ses = monthKey(Number(r.starts_at));
    let slug = '';
    try { const c = (JSON.parse(r.utm || '{}') as Record<string, unknown>).campaign; if (typeof c === 'string') slug = c.slice(0, 80); } catch { /* bỏ qua */ }
    if (Number(r.created_at) >= from) {
      const set = phones.get(reg) || new Set<string>(); set.add(r.phone); phones.set(reg, set);
      if (slug) { const cs = campPhones.get(slug) || new Set<string>(); cs.add(r.phone); campPhones.set(slug, cs); }
    }
    if (Number(r.starts_at) >= from && (r.status === 'attended' || r.status === 'no_show')) {
      checked.add(ses);
      const m = row(ses); m.attendees = (m.attendees || 0) + (r.status === 'attended' ? 1 : 0);
      if (slug) { campChecked.add(slug); const c = crow(slug); c.attendees = (c.attendees || 0) + (r.status === 'attended' ? 1 : 0); }
    }
  }
  for (const [m, set] of phones) row(m).leads = set.size;
  for (const [slug, set] of campPhones) crow(slug).leads = set.size;
  if (regs.length && !checked.size) notes.push('Chưa điểm danh buổi nào (Đã tham dự / Không tham dự) nên chưa có số tham dự thật.');

  // Lượt xem: thống kê truy cập nội bộ, trang /webinar/… và /campaign/… (không gồm lượt tiếp cận quảng cáo Facebook)
  try {
    const vs = await s.all<{ path: string; started: number }>(`SELECT path, started FROM visits WHERE started>=? AND (path LIKE '/webinar%' OR path LIKE '/campaign%') LIMIT 200000`, [from]);
    for (const v of vs) {
      const m = row(monthKey(Number(v.started))); m.views = (m.views || 0) + 1;
      const hit = /^\/campaign\/([a-z0-9-]{1,80})/.exec(v.path);
      if (hit) { const c = crow(hit[1]); c.views = (c.views || 0) + 1; }
    }
    if (vs.length) for (const m of monthsBetween(from, now)) { const r = row(m); if (r.views === null) r.views = 0; }
    else notes.push('Chưa có lượt xem trang webinar/chiến dịch trong thống kê truy cập.');
  } catch { notes.push('Chưa có bảng thống kê truy cập.'); }

  // Dùng thử / hợp đồng: khách CRM đã liên kết với người đăng ký webinar
  const linked = new Set(regs.map(r => r.crm_id).filter((x): x is string => !!x));
  if (linked.size) {
    try {
      const customers = (await listCustomers()).filter(c => linked.has(c.id));
      for (const m of monthsBetween(from, now)) { const r = row(m); r.trials ??= 0; r.contracts ??= 0; r.revenue ??= 0; }
      for (const c of customers) {
        if (TRIAL.has(stageOf(c)) && c.stageAt >= from) { const r = row(monthKey(c.stageAt)); r.trials = (r.trials || 0) + 1; }
        for (const k of c.contracts) {
          if ((k.status !== 'signed' && k.status !== 'ended') || !/^\d{4}-\d{2}/.test(k.signed)) continue;
          const m = k.signed.slice(0, 7);
          if (m < monthKey(from)) continue;
          const r = row(m); r.contracts = (r.contracts || 0) + 1; r.revenue = (r.revenue || 0) + (k.value || 0);
        }
      }
      notes.push('Dùng thử = khách CRM (liên kết từ đăng ký webinar) đang ở bước Dùng thử, theo tháng chuyển bước; hợp đồng = hợp đồng Đã ký/Đã thanh lý của các khách này, theo ngày ký.');
    } catch { notes.push('Không đọc được CRM.'); }
  } else notes.push('Chưa có người đăng ký nào liên kết CRM nên chưa có số dùng thử / hợp đồng thật.');
  notes.push('Gia hạn: hệ thống chưa ghi, nhập tay theo tháng ở Kế hoạch kinh doanh.');
  const costTotals = monthlyCostTotals(await loadAllCosts());
  notes.push(Object.keys(costTotals).length
    ? 'Chi phí quảng cáo = tổng Sổ chi phí marketing của tháng (nhãn “sổ chi phí”); tháng sổ chưa có khoản nào thì dùng ô nhập tay ở Kế hoạch kinh doanh.'
    : 'Chi phí quảng cáo: Sổ chi phí marketing chưa có khoản nào, dùng ô nhập tay ở Kế hoạch kinh doanh.');

  try {
    const names = await s.all<{ slug: string; name: string }>('SELECT slug, name FROM campaigns LIMIT 500');
    for (const n of names) if (camp.has(n.slug)) camp.get(n.slug)!.name = n.name;
  } catch { /* chưa có bảng chiến dịch */ }
  for (const slug of campPhones.keys()) if (!campChecked.has(slug)) crow(slug).attendees = null;

  return {
    months: withLedgerSpend([...months.values()].sort((a, b) => a.month.localeCompare(b.month)), costTotals),
    campaigns: [...camp.values()].sort((a, b) => b.leads - a.leads).slice(0, 100),
    notes
  };
}

function monthsBetween(from: number, to: number): string[] {
  const out: string[] = [];
  const end = monthKey(to);
  for (let m = monthKey(from); m <= end && out.length < 60;) {
    out.push(m);
    const [y, mm] = m.split('-').map(Number);
    m = mm === 12 ? `${y + 1}-01` : `${y}-${String(mm + 1).padStart(2, '0')}`;
  }
  return out;
}
