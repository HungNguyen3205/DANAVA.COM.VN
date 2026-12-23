/**
 * Tăng trưởng → Sổ chi phí marketing. Hàm thuần dùng chung cho máy chủ (kiểm tra khi lưu) và giao diện (tổng hợp).
 *
 * Lưu trữ: KHÔNG có bảng riêng (không thêm migration). Mỗi tháng một dòng trong campaign_settings,
 * name = `bi.costs.YYYY-MM`, value = JSON { entries }. Cột value là TEXT (MySQL tối đa 65.535 byte) nên mỗi tháng
 * giới hạn số khoản và tổng dung lượng (COST_LIMITS).
 *
 * Nguyên tắc số liệu: chỉ là số người dùng nhập vào sổ. Tỷ lệ (CPL, CPA…) chỉ tính khi mẫu số là số thật đếm được;
 * mẫu số trống hoặc bằng 0 → null (giao diện hiện "—").
 */

export const COST_CHANNELS = {
  facebook: 'Facebook Ads',
  google: 'Google Ads',
  zalo: 'Zalo',
  tiktok: 'TikTok',
  offline: 'In ấn/Sự kiện',
  other: 'Khác'
} as const;
export type CostChannel = keyof typeof COST_CHANNELS;
export const COST_CHANNEL_KEYS = Object.keys(COST_CHANNELS) as CostChannel[];

/** date: 'YYYY-MM-DD' hoặc chỉ tháng 'YYYY-MM'. campaignId: '' = không gắn chiến dịch. at/by: lần sửa cuối. */
export type CostEntry = { id: string; date: string; channel: CostChannel; campaignId: string; amount: number; note: string; at: number; by: string };
export type CostInput = Pick<CostEntry, 'date' | 'channel' | 'campaignId' | 'amount' | 'note'>;

export const COST_LIMITS = {
  perMonth: 200, // số khoản tối đa trong một tháng
  bytesPerMonth: 60_000, // dung lượng JSON tối đa của một tháng (cột TEXT MySQL 65.535 byte)
  note: 200,
  by: 60,
  amountMax: 1_000_000_000_000, // 1.000 tỷ đồng / khoản
  futureMonths: 12, // nhập trước tối đa 12 tháng (chi phí trả trước)
  firstYear: 2020
} as const;

export const COST_KEY_PREFIX = 'bi.costs.';
export const costKey = (month: string) => `${COST_KEY_PREFIX}${month}`;
const MONTH_RE = /^(20\d\d)-(0[1-9]|1[0-2])$/;
const DAY_RE = /^(20\d\d)-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const ENTRY_ID_RE = /^c_[a-f0-9]{8,32}$/;

export const monthOfDate = (date: string) => date.slice(0, 7);
export function vnMonth(ms: number): string {
  const d = new Date(ms + 7 * 3600_000); // giờ Việt Nam
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}
/** n tháng gần nhất, kết thúc ở tháng hiện tại (giờ Việt Nam), tăng dần */
export const lastMonths = (now: number, n: number) => Array.from({ length: n }, (_, i) => addMonths(vnMonth(now), i - (n - 1)));

/** Ngày hợp lệ: 'YYYY-MM-DD' (đúng lịch) hoặc 'YYYY-MM' */
export function validCostDate(v: unknown): v is string {
  if (typeof v !== 'string') return false;
  if (MONTH_RE.test(v)) return true;
  const m = DAY_RE.exec(v);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCMonth() === Number(m[2]) - 1;
}

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');

/**
 * Kiểm tra một khoản chi trước khi lưu. Trả về câu lỗi tiếng Việt hoặc dữ liệu đã làm sạch.
 * campaignIds: mã chiến dịch đang có (null = không kiểm tra, dùng cho dữ liệu đã lưu).
 */
export function cleanCostInput(v: unknown, opts: { now: number; campaignIds: ReadonlySet<string> | null }): CostInput | string {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  if (!validCostDate(o.date)) return 'Ngày không hợp lệ (chọn ngày hoặc tháng).';
  const month = monthOfDate(o.date);
  if (month < `${COST_LIMITS.firstYear}-01`) return `Chỉ nhận chi phí từ năm ${COST_LIMITS.firstYear}.`;
  if (month > addMonths(vnMonth(opts.now), COST_LIMITS.futureMonths)) return `Chỉ nhập trước tối đa ${COST_LIMITS.futureMonths} tháng.`;
  if (typeof o.channel !== 'string' || !(o.channel in COST_CHANNELS)) return 'Chọn kênh trong danh sách.';
  const amount = typeof o.amount === 'number' ? o.amount : typeof o.amount === 'string' && /^\d{1,13}$/.test(o.amount.trim()) ? Number(o.amount.trim()) : NaN;
  if (!Number.isInteger(amount) || amount < 0) return 'Số tiền phải là số nguyên đồng, không âm.';
  if (amount > COST_LIMITS.amountMax) return 'Số tiền quá lớn.';
  const campaignId = typeof o.campaignId === 'string' ? o.campaignId.trim() : '';
  if (campaignId && (!/^[A-Za-z0-9_-]{1,40}$/.test(campaignId) || (opts.campaignIds && !opts.campaignIds.has(campaignId)))) return 'Chiến dịch không tồn tại.';
  if (typeof o.note === 'string' && o.note.trim().length > COST_LIMITS.note) return `Ghi chú tối đa ${COST_LIMITS.note} ký tự.`;
  return { date: o.date, channel: o.channel as CostChannel, campaignId, amount, note: clean(o.note, COST_LIMITS.note) };
}

/* ------------------------------------------------------------ Lưu theo tháng */
/** Đọc JSON một tháng đã lưu. Bỏ qua khoản hỏng (không làm sập màn hình). */
export function parseCostMonth(raw: string, month: string): CostEntry[] {
  if (!raw) return [];
  let j: unknown;
  try { j = JSON.parse(raw); } catch { return []; }
  const list = j && typeof j === 'object' && Array.isArray((j as { entries?: unknown }).entries) ? (j as { entries: unknown[] }).entries : [];
  const out: CostEntry[] = [];
  const seen = new Set<string>();
  for (const x of list.slice(0, COST_LIMITS.perMonth)) {
    if (!x || typeof x !== 'object') continue;
    const r = x as Record<string, unknown>;
    if (typeof r.id !== 'string' || !ENTRY_ID_RE.test(r.id) || seen.has(r.id)) continue;
    if (!validCostDate(r.date) || monthOfDate(r.date) !== month) continue;
    if (typeof r.channel !== 'string' || !(r.channel in COST_CHANNELS)) continue;
    if (typeof r.amount !== 'number' || !Number.isInteger(r.amount) || r.amount < 0 || r.amount > COST_LIMITS.amountMax) continue;
    seen.add(r.id);
    out.push({
      id: r.id, date: r.date, channel: r.channel as CostChannel,
      campaignId: typeof r.campaignId === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(r.campaignId) ? r.campaignId : '',
      amount: r.amount, note: clean(r.note, COST_LIMITS.note),
      at: typeof r.at === 'number' && Number.isFinite(r.at) ? r.at : 0, by: clean(r.by, COST_LIMITS.by)
    });
  }
  return sortEntries(out);
}

/** Mới nhất trước: theo ngày giảm dần, cùng ngày thì khoản sửa sau lên trên */
export const sortEntries = (list: CostEntry[]) => [...list].sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at || a.id.localeCompare(b.id));

/** JSON để lưu một tháng, hoặc câu lỗi nếu vượt giới hạn */
export function serializeCostMonth(entries: CostEntry[]): string | { error: string } {
  if (entries.length > COST_LIMITS.perMonth) return { error: `Mỗi tháng tối đa ${COST_LIMITS.perMonth} khoản chi. Gộp bớt các khoản nhỏ.` };
  const json = JSON.stringify({ entries: sortEntries(entries) });
  if (new TextEncoder().encode(json).length > COST_LIMITS.bytesPerMonth) return { error: 'Sổ chi phí tháng này đã đầy. Rút ngắn ghi chú hoặc gộp bớt các khoản nhỏ.' };
  return json;
}

/* ------------------------------------------------------------ Tổng hợp */
export type CostSummary = { total: number; count: number; byChannel: Record<CostChannel, number>; /** '' = không gắn chiến dịch */ byCampaign: Record<string, number> };
const emptyChannels = () => Object.fromEntries(COST_CHANNEL_KEYS.map(k => [k, 0])) as Record<CostChannel, number>;
export const emptySummary = (): CostSummary => ({ total: 0, count: 0, byChannel: emptyChannels(), byCampaign: {} });

/** Tổng + theo kênh + theo chiến dịch; months = chỉ tính các tháng này (bỏ trống = tất cả) */
export function summarizeCosts(entries: readonly CostEntry[], months?: ReadonlySet<string>): CostSummary {
  const s = emptySummary();
  for (const e of entries) {
    if (months && !months.has(monthOfDate(e.date))) continue;
    s.total += e.amount; s.count++;
    s.byChannel[e.channel] += e.amount;
    s.byCampaign[e.campaignId] = (s.byCampaign[e.campaignId] || 0) + e.amount;
  }
  return s;
}

/** Tổng hợp từng tháng có khoản chi, tăng dần theo tháng */
export function costsByMonth(entries: readonly CostEntry[]): (CostSummary & { month: string })[] {
  const map = new Map<string, CostEntry[]>();
  for (const e of entries) { const m = monthOfDate(e.date); const l = map.get(m) || []; l.push(e); map.set(m, l); }
  return [...map.keys()].sort().map(month => ({ month, ...summarizeCosts(map.get(month)!) }));
}

/** Tổng chi theo tháng — chỉ các tháng CÓ khoản chi trong sổ (tháng không có khoản → không có khoá) */
export function monthlyCostTotals(entries: readonly CostEntry[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of entries) { const m = monthOfDate(e.date); out[m] = (out[m] || 0) + e.amount; }
  return out;
}

/**
 * Gắn chi phí từ sổ vào số thực tế theo tháng: spend = tổng sổ nếu tháng có khoản chi, ngược lại null
 * (khi đó Kế hoạch kinh doanh dùng ô "nhập tay" nếu có).
 */
export function withLedgerSpend<T extends { month: string; spend?: number | null }>(rows: readonly T[], totals: Readonly<Record<string, number>>): T[] {
  return rows.map(r => ({ ...r, spend: Object.prototype.hasOwnProperty.call(totals, r.month) ? totals[r.month] : null }));
}

/** num / den; null nếu thiếu số hoặc mẫu số = 0 */
export const safeRatio = (num: number | null | undefined, den: number | null | undefined): number | null =>
  typeof num !== 'number' || typeof den !== 'number' || den === 0 ? null : num / den;

type CountKey = 'leads' | 'attendees' | 'trials' | 'contracts' | 'revenue';
type CountRow = { month: string } & { [K in CountKey]?: number | null };

/**
 * Cộng một chỉ số thật qua các tháng. null nếu có tháng trong danh sách mà hệ thống không có số
 * (không có dòng hoặc giá trị null) — để tỷ lệ không bị lệch do thiếu dữ liệu.
 */
export function sumActual(rows: readonly CountRow[], key: CountKey, months: readonly string[]): number | null {
  if (!months.length) return null;
  let s = 0;
  for (const m of months) {
    const v = rows.find(r => r.month === m)?.[key];
    if (typeof v !== 'number') return null;
    s += v;
  }
  return s;
}

export type CostRatios = { cpl: number | null; perAttendee: number | null; perTrial: number | null; cpa: number | null; roas: number | null };
/** Tỷ lệ từ chi phí + số thật cùng kỳ. Mọi mẫu số trống / 0 → null. */
export function costRatios(cost: number | null, counts: { [K in CountKey]?: number | null }): CostRatios {
  return {
    cpl: safeRatio(cost, counts.leads),
    perAttendee: safeRatio(cost, counts.attendees),
    perTrial: safeRatio(cost, counts.trials),
    cpa: safeRatio(cost, counts.contracts),
    roas: safeRatio(counts.revenue, cost)
  };
}

/** Nhãn nguồn chi phí quảng cáo trong bảng thực tế */
export const SPEND_SOURCE_LABEL = { ledger: 'sổ chi phí', manual: 'nhập tay' } as const;
