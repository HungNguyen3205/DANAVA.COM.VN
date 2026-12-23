/**
 * Tăng trưởng (Business Intelligence): Mô phỏng KPI · Phễu chuyển đổi · Kế hoạch kinh doanh.
 * Dùng chung cho máy chủ (kiểm tra khi lưu) và giao diện (tính ngay khi kéo thanh trượt).
 *
 * Nguyên tắc số liệu:
 *  - Đầu vào mặc định = giả định lập kế hoạch anh/chị đưa ra (8 buổi × 20 chỗ, 70% tham dự, 50% dùng thử,
 *    25% ký, ngân sách 10 triệu, 10 triệu/hợp đồng). Luôn gọi là "giả định", không phải doanh thu thật.
 *  - "Thực tế" chỉ lấy từ dữ liệu thật (app/api/admin/bi/route.ts đếm trong database) hoặc ô nhập tay có nhãn "nhập tay".
 *  - Kết quả là các công thức có tên, tính bằng lib/bi-formula.ts (không eval), sửa được nhưng được kiểm tra.
 */
import { evaluateSet, parseFormula, FORMULA_MAX_LENGTH, type FormulaError } from './bi-formula.ts';
import { SPEND_SOURCE_LABEL } from './bi-costs.ts';
export { COST_CHANNELS, COST_CHANNEL_KEYS, SPEND_SOURCE_LABEL, costRatios, costsByMonth, monthlyCostTotals, safeRatio, summarizeCosts, sumActual, withLedgerSpend, type CostChannel, type CostEntry, type CostRatios, type CostSummary } from './bi-costs.ts';

/* ------------------------------------------------------------ Đầu vào */
export const BI_INPUTS = {
  sessions: { label: 'Số buổi mỗi tháng', unit: 'buổi', min: 0, max: 1000, slider: [0, 60, 1] },
  seats: { label: 'Số chỗ mỗi buổi', unit: 'chỗ', min: 0, max: 100_000, slider: [0, 200, 1] },
  attendRate: { label: 'Tỷ lệ tham dự', unit: '%', min: 0, max: 100, slider: [0, 100, 1] },
  trialRate: { label: 'Tỷ lệ dùng thử (trên người tham dự)', unit: '%', min: 0, max: 100, slider: [0, 100, 1] },
  closeRate: { label: 'Tỷ lệ ký hợp đồng (trên người dùng thử)', unit: '%', min: 0, max: 100, slider: [0, 100, 1] },
  budget: { label: 'Ngân sách quảng cáo / tháng', unit: 'đ', min: 0, max: 1e13, slider: [0, 200_000_000, 500_000] },
  revenuePerContract: { label: 'Giá trị mỗi hợp đồng', unit: 'đ', min: 0, max: 1e12, slider: [0, 100_000_000, 500_000] }
} as const satisfies Record<string, { label: string; unit: string; min: number; max: number; slider: readonly [number, number, number] }>;
export type InputKey = keyof typeof BI_INPUTS;
export type BiInputs = Record<InputKey, number>;
export const INPUT_KEYS = Object.keys(BI_INPUTS) as InputKey[];

/** Giả định lập kế hoạch ban đầu (do anh/chị đưa ra) */
export const DEFAULT_INPUTS: BiInputs = { sessions: 8, seats: 20, attendRate: 70, trialRate: 50, closeRate: 25, budget: 10_000_000, revenuePerContract: 10_000_000 };

/* ------------------------------------------------------------ Kết quả (công thức có tên) */
export const BI_OUTPUTS = {
  leads: { label: 'Lead (người đăng ký)', unit: 'người' },
  attendees: { label: 'Người tham dự', unit: 'người' },
  trials: { label: 'Dùng thử 14 ngày', unit: 'người' },
  contracts: { label: 'Hợp đồng ký', unit: 'hợp đồng' },
  revenue: { label: 'Giá trị hợp đồng dự kiến', unit: 'đ' },
  cpl: { label: 'Chi phí mỗi lead (CPL)', unit: 'đ' },
  costPerCustomer: { label: 'Chi phí mỗi khách hàng', unit: 'đ' },
  conversion: { label: 'Tỷ lệ chuyển đổi tổng (hợp đồng / lead)', unit: '%' },
  roas: { label: 'ROAS (giá trị hợp đồng / ngân sách)', unit: 'lần' }
} as const;
export type OutputKey = keyof typeof BI_OUTPUTS;
export const OUTPUT_KEYS = Object.keys(BI_OUTPUTS) as OutputKey[];
export type BiOutputs = Record<OutputKey, number | null>;

export const DEFAULT_FORMULAS: Record<OutputKey, string> = {
  leads: 'sessions * seats',
  attendees: 'leads * attendRate / 100',
  trials: 'attendees * trialRate / 100',
  contracts: 'trials * closeRate / 100',
  revenue: 'contracts * revenuePerContract',
  cpl: 'budget / leads',
  costPerCustomer: 'budget / contracts',
  conversion: 'contracts / leads * 100',
  roas: 'revenue / budget'
};

export const varLabel = (k: string) => (k in BI_INPUTS ? BI_INPUTS[k as InputKey].label : k in BI_OUTPUTS ? BI_OUTPUTS[k as OutputKey].label : k);

export function simulate(inputs: BiInputs, formulas: Record<OutputKey, string> = DEFAULT_FORMULAS): { values: BiOutputs; errors: Partial<Record<OutputKey, FormulaError>> } {
  const r = evaluateSet(formulas, inputs);
  return { values: r.values as BiOutputs, errors: r.errors as Partial<Record<OutputKey, FormulaError>> };
}

/** Kiểm tra một bộ công thức (tên biến, cú pháp, tham chiếu vòng). Trả về câu lỗi đầu tiên hoặc null. */
export function checkFormulas(f: Record<OutputKey, string>): string | null {
  const { errors } = simulate(DEFAULT_INPUTS, f);
  const k = OUTPUT_KEYS.find(x => errors[x]);
  return k ? `Công thức "${BI_OUTPUTS[k].label}": ${errors[k]!.message}` : null;
}

/* ------------------------------------------------------------ Phễu 6 tầng */
export const TIER_KEYS = ['views', 'leads', 'attendees', 'trials', 'contracts', 'renewals'] as const;
export type TierKey = (typeof TIER_KEYS)[number];
/** Tầng lấy kế hoạch từ mô phỏng (các tầng còn lại nhập tay) */
export const TIER_SOURCE: Record<TierKey, OutputKey | null> = { views: null, leads: 'leads', attendees: 'attendees', trials: 'trials', contracts: 'contracts', renewals: null };
export const DEFAULT_TIER_LABELS: Record<TierKey, string> = {
  views: 'Lượt xem trang', leads: 'Đăng ký', attendees: 'Tham dự', trials: 'Dùng thử 14 ngày', contracts: 'Ký hợp đồng', renewals: 'Gia hạn'
};
export type Tier = { key: TierKey; label: string; /** Kế hoạch nhập tay (chỉ dùng cho tầng không lấy từ mô phỏng) */ plan: number | null };
export type FunnelRow = { key: TierKey; label: string; plan: number | null; planFrom: 'sim' | 'manual'; actual: number | null; actualFrom: ActualCell['from'] | null };

export function funnelRows(tiers: Tier[], sim: BiOutputs, actual: Partial<Record<TierKey, ActualCell>>): FunnelRow[] {
  return TIER_KEYS.map(k => {
    const t = tiers.find(x => x.key === k) || { key: k, label: DEFAULT_TIER_LABELS[k], plan: null };
    const src = TIER_SOURCE[k];
    const a = actual[k];
    return { key: k, label: t.label || DEFAULT_TIER_LABELS[k], plan: src ? sim[src] : t.plan, planFrom: src ? 'sim' : 'manual', actual: a ? a.value : null, actualFrom: a ? a.from : null };
  });
}
/** Tỷ lệ chuyển từ tầng trước sang tầng này (null nếu thiếu số hoặc tầng trước = 0) */
export const stepRate = (prev: number | null, cur: number | null) => (prev === null || cur === null || prev === 0 ? null : cur / prev);

/* ------------------------------------------------------------ Kịch bản + kế hoạch theo tháng */
export type Scenario = { id: string; name: string; note: string; inputs: BiInputs };
export const MANUAL_KEYS = ['views', 'leads', 'attendees', 'trials', 'contracts', 'renewals', 'revenue', 'spend'] as const;
export type ManualKey = (typeof MANUAL_KEYS)[number];
export const MANUAL_LABELS: Record<ManualKey, string> = {
  views: 'Lượt xem trang', leads: 'Đăng ký', attendees: 'Tham dự', trials: 'Dùng thử', contracts: 'Hợp đồng', renewals: 'Gia hạn', revenue: 'Giá trị hợp đồng (đ)', spend: 'Chi phí quảng cáo (đ)'
};
export type MonthPlan = { month: string; scenarioId: string; manual: Partial<Record<ManualKey, number>> };
export type BiPlans = {
  formulas: Record<OutputKey, string>;
  tiers: Tier[];
  scenarios: Scenario[];
  activeScenario: string;
  months: MonthPlan[];
  updatedAt: number;
  updatedBy: string;
};
/** from: 'data' = đếm trong hệ thống · 'ledger' = tổng Sổ chi phí marketing (chỉ chi phí QC) · 'manual' = ô nhập tay */
export type ActualCell = { value: number; from: 'data' | 'ledger' | 'manual' };

export const BI_LIMITS = { scenarios: 10, months: 24, name: 60, note: 300, label: 60 } as const;
const ASSUMPTION = 'Giả định lập kế hoạch — chỉnh lại theo thực tế.';

export function monthKey(ms: number): string {
  const d = new Date(ms + 7 * 3600_000); // giờ Việt Nam
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
export function nextMonths(start: string, n: number): string[] {
  const [y, m] = start.split('-').map(Number);
  return Array.from({ length: n }, (_, i) => { const t = (m - 1) + i; return `${y + Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`; });
}
export const validMonth = (v: unknown): v is string => typeof v === 'string' && /^20\d\d-(0[1-9]|1[0-2])$/.test(v);

export function defaultPlans(now = Date.now()): BiPlans {
  const base = (id: string, name: string, note: string): Scenario => ({ id, name, note, inputs: { ...DEFAULT_INPUTS } });
  return {
    formulas: { ...DEFAULT_FORMULAS },
    tiers: TIER_KEYS.map(k => ({ key: k, label: DEFAULT_TIER_LABELS[k], plan: null })),
    scenarios: [
      base('than-trong', 'Thận trọng', `Đang bằng Cơ sở. ${ASSUMPTION}`),
      base('co-so', 'Cơ sở', ASSUMPTION),
      base('tang-toc', 'Tăng tốc', `Đang bằng Cơ sở. ${ASSUMPTION}`)
    ],
    activeScenario: 'co-so',
    months: nextMonths(monthKey(now), 6).map(month => ({ month, scenarioId: 'co-so', manual: {} })),
    updatedAt: 0,
    updatedBy: ''
  };
}

/* ------------------------------------------------------------ Làm sạch dữ liệu lưu */
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');
const num = (v: unknown, min: number, max: number): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
};
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function cleanInputs(v: unknown): BiInputs {
  const o = obj(v);
  const out = { ...DEFAULT_INPUTS };
  for (const k of INPUT_KEYS) { const n = num(o[k], BI_INPUTS[k].min, BI_INPUTS[k].max); if (n !== null) out[k] = n; }
  return out;
}

export function cleanScenarios(v: unknown): Scenario[] | string {
  if (!Array.isArray(v) || !v.length) return 'Cần ít nhất một kịch bản.';
  if (v.length > BI_LIMITS.scenarios) return `Tối đa ${BI_LIMITS.scenarios} kịch bản.`;
  const seen = new Set<string>();
  const out: Scenario[] = [];
  for (const raw of v) {
    const o = obj(raw);
    const id = typeof o.id === 'string' && /^[a-z0-9-]{1,40}$/.test(o.id) ? o.id : '';
    if (!id) return 'Mã kịch bản không hợp lệ.';
    if (seen.has(id)) return 'Mã kịch bản bị trùng.';
    seen.add(id);
    const name = str(o.name, BI_LIMITS.name);
    if (!name) return 'Mỗi kịch bản cần có tên.';
    out.push({ id, name, note: str(o.note, BI_LIMITS.note), inputs: cleanInputs(o.inputs) });
  }
  return out;
}

export function cleanPlans(v: unknown): BiPlans | string {
  const o = obj(v);
  const scenarios = cleanScenarios(o.scenarios);
  if (typeof scenarios === 'string') return scenarios;
  const ids = new Set(scenarios.map(s => s.id));
  const fo = obj(o.formulas);
  const formulas = { ...DEFAULT_FORMULAS };
  for (const k of OUTPUT_KEYS) {
    if (fo[k] === undefined) continue;
    if (typeof fo[k] !== 'string' || (fo[k] as string).length > FORMULA_MAX_LENGTH) return `Công thức "${BI_OUTPUTS[k].label}" quá dài (tối đa ${FORMULA_MAX_LENGTH} ký tự).`;
    formulas[k] = (fo[k] as string).trim();
  }
  const bad = checkFormulas(formulas);
  if (bad) return bad;
  const to = Array.isArray(o.tiers) ? o.tiers.map(obj) : [];
  const tiers: Tier[] = TIER_KEYS.map(k => {
    const t = to.find(x => x.key === k) || {};
    return { key: k, label: str(t.label, BI_LIMITS.label) || DEFAULT_TIER_LABELS[k], plan: TIER_SOURCE[k] ? null : num(t.plan, 0, 1e12) };
  });
  const mo = Array.isArray(o.months) ? o.months : [];
  if (mo.length > BI_LIMITS.months) return `Kế hoạch tối đa ${BI_LIMITS.months} tháng.`;
  const months: MonthPlan[] = [];
  const seenM = new Set<string>();
  for (const raw of mo) {
    const m = obj(raw);
    if (!validMonth(m.month)) return 'Tháng không hợp lệ (dạng YYYY-MM).';
    if (seenM.has(m.month)) return `Tháng ${m.month} bị trùng.`;
    seenM.add(m.month);
    const mm = obj(m.manual);
    const manual: Partial<Record<ManualKey, number>> = {};
    for (const k of MANUAL_KEYS) { const n = num(mm[k], 0, 1e13); if (n !== null) manual[k] = n; }
    months.push({ month: m.month, scenarioId: typeof m.scenarioId === 'string' && ids.has(m.scenarioId) ? m.scenarioId : scenarios[0].id, manual });
  }
  months.sort((a, b) => a.month.localeCompare(b.month));
  const active = typeof o.activeScenario === 'string' && ids.has(o.activeScenario) ? o.activeScenario : scenarios[0].id;
  return { formulas, tiers, scenarios, activeScenario: active, months, updatedAt: 0, updatedBy: '' };
}

/** Đọc JSON đã lưu; hỏng → mặc định (không làm sập màn hình) */
export function parsePlans(raw: string, now = Date.now()): BiPlans {
  if (!raw) return defaultPlans(now);
  try {
    const j = JSON.parse(raw) as Record<string, unknown>;
    const p = cleanPlans(j);
    if (typeof p === 'string') return defaultPlans(now);
    return { ...p, updatedAt: typeof j.updatedAt === 'number' ? j.updatedAt : 0, updatedBy: typeof j.updatedBy === 'string' ? j.updatedBy.slice(0, 150) : '' };
  } catch { return defaultPlans(now); }
}

/** Bản sao kịch bản với mã mới không trùng */
export function duplicateScenario(list: Scenario[], id: string): Scenario[] | string {
  if (list.length >= BI_LIMITS.scenarios) return `Tối đa ${BI_LIMITS.scenarios} kịch bản.`;
  const s = list.find(x => x.id === id);
  if (!s) return 'Không tìm thấy kịch bản.';
  let i = 2, nid = `${s.id}-${i}`.slice(0, 40);
  while (list.some(x => x.id === nid)) nid = `${s.id.slice(0, 34)}-${++i}`;
  return [...list, { id: nid, name: `${s.name} (bản sao)`.slice(0, BI_LIMITS.name), note: s.note, inputs: { ...s.inputs } }];
}

/* ------------------------------------------------------------ Thực tế (máy chủ trả về) */
/** Số thật theo tháng. null = hệ thống không có dữ liệu cho chỉ số đó (không phải 0). */
export type MonthActual = {
  month: string; views: number | null; leads: number; attendees: number | null; trials: number | null; contracts: number | null; revenue: number | null;
  /** Tổng Sổ chi phí marketing của tháng; null/không có = sổ chưa có khoản nào tháng đó (dùng ô nhập tay nếu có) */
  spend?: number | null;
};
export type CampaignActual = { slug: string; name: string; views: number | null; leads: number; attendees: number | null };
export type BiActuals = { months: MonthActual[]; campaigns: CampaignActual[]; notes: string[] };

/** Gộp số thật + số nhập tay của một tháng thành ô thực tế cho phễu. Số thật được ưu tiên; ô nhập tay chỉ lấp chỗ hệ thống không có. */
export function actualCells(data: MonthActual | undefined, manual: Partial<Record<ManualKey, number>> | undefined): Partial<Record<TierKey | 'revenue' | 'spend', ActualCell>> {
  const out: Partial<Record<TierKey | 'revenue' | 'spend', ActualCell>> = {};
  const keys = ['views', 'leads', 'attendees', 'trials', 'contracts', 'renewals', 'revenue', 'spend'] as const;
  for (const k of keys) {
    const d = data && k in data ? (data as unknown as Record<string, number | null>)[k] : null;
    if (typeof d === 'number') out[k] = { value: d, from: k === 'spend' ? 'ledger' : 'data' };
    else if (manual && typeof manual[k] === 'number') out[k] = { value: manual[k]!, from: 'manual' };
  }
  return out;
}

/** Nhãn nguồn chi phí quảng cáo của một ô thực tế: "sổ chi phí" / "nhập tay" (null nếu chưa có số) */
export const spendSourceLabel = (c: ActualCell | undefined): string | null => (!c ? null : c.from === 'manual' ? SPEND_SOURCE_LABEL.manual : SPEND_SOURCE_LABEL.ledger);

/** % hoàn thành = thực tế / kế hoạch */
export const completion = (plan: number | null, actual: number | null) => (plan === null || actual === null || plan === 0 ? null : actual / plan);
