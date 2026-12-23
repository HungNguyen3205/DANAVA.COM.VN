/**
 * DANAVA CAMPAIGN → Tổng quan chiến dịch: gộp số thật theo từng chiến dịch trong một khoảng thời gian.
 * File thuần (không import gì của máy chủ) để kiểm thử bằng dữ liệu mẫu; máy chủ đọc database ở
 * app/api/admin/campaigns/dashboard/route.ts rồi gọi buildDashboard().
 *
 * Nguyên tắc số liệu:
 *  - Mọi con số đếm từ database. null = hệ thống không có dữ liệu cho chỉ số đó (hiện "chưa có dữ liệu"), không phải 0.
 *  - Đăng ký = số điện thoại khác nhau (chỉ dùng trên máy chủ để đếm, không bao giờ trả về).
 *  - Tham dự = người đăng ký trong khoảng đã được điểm danh "Đã tham dự"; chưa điểm danh ai → null.
 *  - Tỷ lệ chỉ tính khi mẫu số > 0.
 */

export const DASHBOARD_RANGES = { '7': '7 ngày qua', '30': '30 ngày qua', '90': '90 ngày qua', all: 'Toàn bộ' } as const;
export type DashboardRange = keyof typeof DASHBOARD_RANGES;
export const validRange = (v: unknown): v is DashboardRange => typeof v === 'string' && Object.hasOwn(DASHBOARD_RANGES, v);

const DAY = 86_400_000;
const VN = 7 * 3600_000;

/** Ngày theo giờ Việt Nam: YYYY-MM-DD */
export const vnDay = (ms: number) => new Date(ms + VN).toISOString().slice(0, 10);
export const vnMonth = (ms: number) => new Date(ms + VN).toISOString().slice(0, 7);
/** 0h (giờ Việt Nam) của ngày chứa ms */
export const vnDayStart = (ms: number) => Math.floor((ms + VN) / DAY) * DAY - VN;

/** Mốc bắt đầu của khoảng (0 = toàn bộ). 7 ngày = hôm nay + 6 ngày trước, tính từ 0h giờ Việt Nam. */
export function rangeStart(range: DashboardRange, now = Date.now()): number {
  if (range === 'all') return 0;
  return vnDayStart(now) - (Number(range) - 1) * DAY;
}

/* ------------------------------------------------------------ Dữ liệu vào (dòng database) */
export type CampaignRow = { id: string; slug: string; name: string; status: string; publishedAt: number | null };
export type VisitRow = { path: string; started: number };
export type RegRow = { createdAt: number; status: string; utm: string | null; crmId: string | null; phone: string };
export type LeadRow = { source: string | null; phone: string | null; createdAt: number };
/** Khách CRM rút gọn: bước hiện tại (lib/crm.ts stageOf) */
export type CrmRow = { id: string; phone: string; stage: string };

export type DashboardInput = {
  campaigns: CampaignRow[];
  /** null = không đọc được bảng (chưa có dữ liệu) */
  visits: VisitRow[] | null;
  regs: RegRow[] | null;
  leads: LeadRow[] | null;
  crm: CrmRow[] | null;
  from: number;
  now: number;
  range: DashboardRange;
};

/* ------------------------------------------------------------ Dữ liệu ra (không có thông tin cá nhân) */
export type CrmProgress = { linked: number; contacted: number; won: number };
export type CampaignStat = {
  id: string; slug: string; name: string; status: string;
  views: number | null;
  registrations: number | null;
  attended: number | null;
  leads: number | null;
  /** Người liên hệ khác nhau (đăng ký webinar ∪ form tư vấn) */
  contacts: number | null;
  crm: CrmProgress | null;
  /** contacts / views */
  conversion: number | null;
  /** attended / registrations */
  attendRate: number | null;
  /** won / linked */
  winRate: number | null;
};
export type SeriesPoint = { key: string; label: string; views: number | null; registrations: number | null };
export type DashboardTotals = Omit<CampaignStat, 'id' | 'slug' | 'name' | 'status'> & { campaigns: number; active: number };
export type CampaignDashboard = {
  range: DashboardRange; from: number; to: number;
  bucket: 'day' | 'month';
  totals: DashboardTotals;
  campaigns: CampaignStat[];
  series: SeriesPoint[];
  notes: string[];
};

/* ------------------------------------------------------------ Hàm phụ */
/** Số điện thoại chỉ còn chữ số, bỏ mã 84 / số 0 đầu để "0905…" và "+84905…" là một người */
export function phoneKey(p: string | null | undefined): string {
  const d = String(p || '').replace(/\D/g, '');
  if (!d) return '';
  return d.replace(/^84(?=\d{9,10}$)/, '').replace(/^0+/, '');
}

/** utm.campaign đã ghi khi đăng ký trên trang chiến dịch */
export function utmCampaign(utm: string | null | undefined): string {
  if (!utm) return '';
  try {
    const c = (JSON.parse(utm) as Record<string, unknown>).campaign;
    return typeof c === 'string' ? c.slice(0, 80) : '';
  } catch { return ''; }
}

/** Slug chiến dịch từ đường dẫn /campaign/<slug>/… ('' nếu không phải trang chiến dịch) */
export function campaignOfPath(path: string): string {
  const m = /^\/campaign\/([a-z0-9-]{1,80})(?:[/?#]|$)/.exec(path || '');
  return m ? m[1] : '';
}

/** Slug chiến dịch từ nguồn lead "campaign:<slug>" */
export function campaignOfSource(source: string | null | undefined): string {
  const m = /^campaign:([a-z0-9-]{1,80})$/.exec((source || '').trim());
  return m ? m[1] : '';
}

/** Tỷ lệ khi mẫu số > 0, ngược lại null */
export const rate = (num: number | null, den: number | null) => (num === null || den === null || den <= 0 ? null : num / den);

/** Bước CRM đã qua "Mới" (đã liên hệ trở lên) */
const CONTACTED_SKIP = new Set(['', 'moi']);
/** Bước đã thành khách (đã chốt, đang thực hiện, bàn giao, thân thiết) */
const WON = new Set(['chot', 'thuc-hien', 'ban-giao', 'than-thiet']);

/** Các mốc (ngày hoặc tháng) cho biểu đồ */
export function buckets(from: number, now: number, bucket: 'day' | 'month'): { key: string; label: string }[] {
  const out: { key: string; label: string }[] = [];
  if (bucket === 'day') {
    for (let t = vnDayStart(from); t <= now && out.length < 400; t += DAY) {
      const k = vnDay(t);
      out.push({ key: k, label: `${k.slice(8, 10)}/${k.slice(5, 7)}` });
    }
    return out;
  }
  const end = vnMonth(now);
  for (let k = vnMonth(from); k <= end && out.length < 240;) {
    out.push({ key: k, label: `${k.slice(5, 7)}/${k.slice(0, 4)}` });
    const [y, m] = k.split('-').map(Number);
    k = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  }
  return out;
}

/* ------------------------------------------------------------ Gộp số */
export function buildDashboard(x: DashboardInput): CampaignDashboard {
  const notes: string[] = [];
  const inRange = (t: number) => t >= x.from && t <= x.now;
  const slugs = new Set(x.campaigns.map(c => c.slug));

  // Lượt xem
  const views = new Map<string, number>();
  const visits = x.visits ? x.visits.filter(v => inRange(Number(v.started))) : null;
  if (visits) for (const v of visits) {
    const s = campaignOfPath(v.path);
    if (s && slugs.has(s)) views.set(s, (views.get(s) || 0) + 1);
  }
  else notes.push('Không đọc được thống kê truy cập nên chưa có lượt xem.');

  // Đăng ký webinar trên trang chiến dịch (theo ngày đăng ký)
  type Reg = { slug: string; phone: string; status: string; crmId: string | null; createdAt: number };
  const regs: Reg[] | null = x.regs
    ? x.regs.map(r => ({ slug: utmCampaign(r.utm), phone: phoneKey(r.phone), status: r.status, crmId: r.crmId, createdAt: Number(r.createdAt) }))
      .filter(r => r.slug && slugs.has(r.slug) && r.phone && inRange(r.createdAt))
    : null;
  if (!regs) notes.push('Không đọc được bảng đăng ký webinar.');

  // Lead từ form tư vấn trên trang chiến dịch (nguồn campaign:<slug>)
  type Lead = { slug: string; phone: string; createdAt: number };
  const leads: Lead[] | null = x.leads
    ? x.leads.map(l => ({ slug: campaignOfSource(l.source), phone: phoneKey(l.phone), createdAt: Number(l.createdAt) }))
      .filter(l => l.slug && slugs.has(l.slug) && l.phone && inRange(l.createdAt))
    : null;
  if (!leads) notes.push('Không đọc được bảng yêu cầu tư vấn (lead).');

  // CRM: theo mã khách liên kết từ đăng ký, hoặc trùng số điện thoại với lead
  const crmById = new Map<string, CrmRow>(), crmByPhone = new Map<string, CrmRow>();
  if (x.crm) for (const c of x.crm) { crmById.set(c.id, c); const p = phoneKey(c.phone); if (p && !crmByPhone.has(p)) crmByPhone.set(p, c); }
  else notes.push('Không đọc được CRM nên chưa có tiến độ chăm sóc.');

  const group = <T extends { slug: string }>(rows: T[] | null) => {
    const m = new Map<string, T[]>();
    if (rows) for (const r of rows) { const a = m.get(r.slug); if (a) a.push(r); else m.set(r.slug, [r]); }
    return m;
  };
  const regBy = group(regs), leadBy = group(leads);

  const crmOf = (rs: Reg[], ls: Lead[]): CrmProgress | null => {
    if (!x.crm) return null;
    const hit = new Map<string, CrmRow>();
    for (const r of rs) { const c = (r.crmId && crmById.get(r.crmId)) || crmByPhone.get(r.phone); if (c) hit.set(c.id, c); }
    for (const l of ls) { const c = crmByPhone.get(l.phone); if (c) hit.set(c.id, c); }
    if (!hit.size) return null;
    let contacted = 0, won = 0;
    for (const c of hit.values()) { if (!CONTACTED_SKIP.has(c.stage)) contacted++; if (WON.has(c.stage)) won++; }
    return { linked: hit.size, contacted, won };
  };

  const statOf = (rs: Reg[], ls: Lead[], v: number | null) => {
    const regPhones = new Set(rs.map(r => r.phone));
    const checked = rs.filter(r => r.status === 'attended' || r.status === 'no_show');
    const attendedPhones = new Set(rs.filter(r => r.status === 'attended').map(r => r.phone));
    const registrations = regs ? regPhones.size : null;
    const attended = regs && checked.length ? attendedPhones.size : null;
    const leadCount = leads ? new Set(ls.map(l => l.phone)).size : null;
    const contacts = regs || leads ? new Set([...rs.map(r => r.phone), ...ls.map(l => l.phone)]).size : null;
    const crm = crmOf(rs, ls);
    return {
      views: v, registrations, attended, leads: leadCount, contacts, crm,
      conversion: rate(contacts, v), attendRate: rate(attended, registrations), winRate: crm ? rate(crm.won, crm.linked) : null
    };
  };

  const campaigns: CampaignStat[] = x.campaigns.map(c => ({
    id: c.id, slug: c.slug, name: c.name, status: c.status,
    ...statOf(regBy.get(c.slug) || [], leadBy.get(c.slug) || [], visits ? views.get(c.slug) || 0 : null)
  }));
  campaigns.sort((a, b) => (b.registrations ?? -1) - (a.registrations ?? -1) || (b.contacts ?? -1) - (a.contacts ?? -1) || a.name.localeCompare(b.name, 'vi'));

  const totalViews = visits ? [...views.values()].reduce((s, n) => s + n, 0) : null;
  // Tổng: người khác nhau trên mọi chiến dịch (một người đăng ký hai chiến dịch tính một lần)
  const totals: DashboardTotals = {
    campaigns: x.campaigns.length,
    active: x.campaigns.filter(c => c.status === 'active').length,
    ...statOf(regs || [], leads || [], totalViews)
  };

  // Biểu đồ: theo ngày khi ≤ 90 ngày, theo tháng khi xem toàn bộ
  const bucket: 'day' | 'month' = x.range === 'all' ? 'month' : 'day';
  let start = x.from;
  if (x.range === 'all') {
    const times = [
      ...(visits || []).filter(v => slugs.has(campaignOfPath(v.path))).map(v => Number(v.started)),
      ...(regs || []).map(r => r.createdAt)
    ];
    start = times.length ? times.reduce((a, b) => Math.min(a, b)) : x.now;
  }
  const keyOf = bucket === 'day' ? vnDay : vnMonth;
  const vb = new Map<string, number>(), rb = new Map<string, Set<string>>();
  if (visits) for (const v of visits) { if (slugs.has(campaignOfPath(v.path))) { const k = keyOf(Number(v.started)); vb.set(k, (vb.get(k) || 0) + 1); } }
  if (regs) for (const r of regs) { const k = keyOf(r.createdAt); const s = rb.get(k) || new Set<string>(); s.add(r.phone); rb.set(k, s); }
  const series: SeriesPoint[] = buckets(start, x.now, bucket).map(b => ({
    key: b.key, label: b.label,
    views: visits ? vb.get(b.key) || 0 : null,
    registrations: regs ? rb.get(b.key)?.size || 0 : null
  }));

  if (regs && regs.length && totals.attended === null) notes.push('Chưa điểm danh người đăng ký nào (Đã tham dự / Không tham dự) nên chưa có số tham dự.');
  notes.push('Lượt xem lấy từ thống kê truy cập nội bộ của trang /campaign/…, không gồm lượt hiển thị quảng cáo.');
  if (x.crm) notes.push('Tiến độ CRM: khách liên kết từ đăng ký webinar hoặc trùng số điện thoại với lead; "đã liên hệ" = đã qua bước Mới, "thành khách" = Đã chốt trở đi.');

  return { range: x.range, from: x.from, to: x.now, bucket, totals, campaigns, series, notes };
}
