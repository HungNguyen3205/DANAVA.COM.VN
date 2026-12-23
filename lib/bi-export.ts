/**
 * Xuất số liệu Tăng trưởng (BI) ra CSV và bản in (lưu PDF). Thuần: không đụng DOM, không gọi mạng.
 * - CSV: UTF-8 có BOM (Excel mở đúng tiếng Việt), phân cách `,`, số để nguyên (không định dạng), ô trống = chưa có dữ liệu.
 * - Bản in: HTML tĩnh tự chứa (không script), người dùng bấm In → Lưu dưới dạng PDF.
 */
import { BI_INPUTS, BI_OUTPUTS, INPUT_KEYS, OUTPUT_KEYS, actualCells, completion, simulate, type ActualCell, type BiActuals, type BiInputs, type BiOutputs, type BiPlans, type OutputKey } from './bi.ts';

export type ColKind = 'text' | 'num' | 'pct';
export type ExportColumn = { label: string; kind: ColKind; /** false = chỉ có trong CSV, ẩn ở bản in */ print?: boolean };
export type ExportCell = string | number | null;
export type ExportRow = { cells: ExportCell[]; /** nhãn nhỏ hiện cạnh ô ở bản in, theo chỉ số cột */ tags?: Record<number, string>; total?: boolean };
export type ExportTable = { title: string; subtitle?: string; columns: ExportColumn[]; rows: ExportRow[]; notes?: string[] };

export const TAG_MANUAL = 'nhập tay';
export const SOURCE_DATA = 'thực tế (hệ thống)';
export const SOURCE_MANUAL = 'nhập tay';
export const SOURCE_LEDGER = 'thực tế (sổ chi phí)';
type From = ActualCell['from'];
/** Nhãn nguồn cho một ô thực tế; mọi nguồn khác "nhập tay" đều là số thật. */
export const sourceLabel = (from: From | string): string => (from === 'manual' ? SOURCE_MANUAL : from === 'ledger' ? SOURCE_LEDGER : SOURCE_DATA);

/* ------------------------------------------------------------ CSV */
const round = (n: number, d = 4) => { const f = 10 ** d; return Math.round(n * f) / f; };

/** Một ô CSV: số để nguyên, chữ được bọc ngoặc kép khi cần; chặn chèn công thức Excel (=, +, -, @ ở đầu chữ). */
export function csvCell(v: ExportCell): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? String(round(v)) : '';
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(t: ExportTable): string {
  const lines = [t.columns.map(c => csvCell(c.label)).join(','), ...t.rows.map(r => t.columns.map((_, i) => csvCell(r.cells[i] ?? null)).join(','))];
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

/** Tên tệp theo ngày địa phương: danava-kpi-2026-12-24.csv */
export function exportFileName(kind: 'kpi' | 'ke-hoach', ext: 'csv' | 'pdf', d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `danava-${kind}-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.${ext}`;
}

/* ------------------------------------------------------------ Mô phỏng KPI */
export function simulatorTable(scenarioName: string, inputs: BiInputs, formulas: Record<OutputKey, string>): ExportTable {
  const { values, errors } = simulate(inputs, formulas);
  const rows: ExportRow[] = [
    ...INPUT_KEYS.map(k => ({ cells: ['Giả định', BI_INPUTS[k].label, inputs[k], BI_INPUTS[k].unit, ''] as ExportCell[] })),
    ...OUTPUT_KEYS.map(k => ({ cells: ['Kết quả', BI_OUTPUTS[k].label, values[k], BI_OUTPUTS[k].unit, errors[k] ? `Lỗi công thức: ${errors[k]!.message}` : formulas[k]] as ExportCell[] }))
  ];
  return {
    title: 'Mô phỏng KPI (mỗi tháng)',
    subtitle: `Kịch bản: ${scenarioName}`,
    columns: [{ label: 'Nhóm', kind: 'text' }, { label: 'Chỉ số', kind: 'text' }, { label: 'Giá trị', kind: 'num' }, { label: 'Đơn vị', kind: 'text' }, { label: 'Công thức', kind: 'text' }],
    rows,
    notes: ['Số mô phỏng từ giả định, không phải số thực tế. Ô trống = không tính được (vd. chia cho 0).']
  };
}

/* ------------------------------------------------------------ Kế hoạch – thực tế theo tháng */
export const PLAN_COLS = [
  { key: 'leads', label: 'Đăng ký' },
  { key: 'attendees', label: 'Tham dự' },
  { key: 'trials', label: 'Dùng thử' },
  { key: 'contracts', label: 'Hợp đồng' },
  { key: 'revenue', label: 'Giá trị HĐ (đ)' }
] as const satisfies readonly { key: keyof BiOutputs; label: string }[];

/** "2026-12" → "Tháng 12/2026" (chữ, để Excel không tự đổi thành ngày) */
export const monthText = (m: string) => { const [y, mm] = m.split('-'); return `Tháng ${Number(mm)}/${y}`; };
const sumOrNull = (xs: (number | null)[]) => { const ok = xs.filter((x): x is number => typeof x === 'number'); return ok.length ? ok.reduce((a, b) => a + b, 0) : null; };
const pct = (ratio: number | null) => (ratio === null ? null : round(ratio * 100, 2));
const sourceOf = (from: From[]) => [...new Set(from.map(sourceLabel))].join(' + ');

export function plannerTable(plans: BiPlans, actuals: BiActuals): ExportTable {
  const columns: ExportColumn[] = [{ label: 'Tháng', kind: 'text' }, { label: 'Kịch bản', kind: 'text' }];
  for (const c of PLAN_COLS) {
    columns.push({ label: `${c.label} – kế hoạch`, kind: 'num' }, { label: `${c.label} – thực tế`, kind: 'num' }, { label: `${c.label} – nguồn thực tế`, kind: 'text', print: false }, { label: `${c.label} – % đạt`, kind: 'pct' });
  }
  columns.push({ label: 'Chi phí quảng cáo (đ) – thực tế', kind: 'num' }, { label: 'Chi phí quảng cáo – nguồn', kind: 'text', print: false });

  const data = plans.months.map(m => {
    const s = plans.scenarios.find(x => x.id === m.scenarioId) || plans.scenarios[0];
    const plan = simulate(s.inputs, plans.formulas).values;
    const act = actualCells(actuals.months.find(a => a.month === m.month), m.manual);
    return { month: monthText(m.month), scenario: s?.name ?? '', plan, act };
  });

  const rows: ExportRow[] = data.map(({ month, scenario, plan, act }) => {
    const cells: ExportCell[] = [month, scenario];
    const tags: Record<number, string> = {};
    for (const c of PLAN_COLS) {
      const p = plan[c.key], a = act[c.key];
      cells.push(p, a ? a.value : null);
      if (a?.from === 'manual') tags[cells.length - 1] = TAG_MANUAL;
      cells.push(a ? sourceLabel(a.from) : '', pct(completion(p, a?.value ?? null)));
    }
    cells.push(act.spend?.value ?? null);
    if (act.spend?.from === 'manual') tags[cells.length - 1] = TAG_MANUAL;
    cells.push(act.spend ? sourceLabel(act.spend.from) : '');
    return { cells, tags };
  });

  if (data.length) {
    const cells: ExportCell[] = ['Tổng', ''];
    const tags: Record<number, string> = {};
    for (const c of PLAN_COLS) {
      const p = sumOrNull(data.map(d => d.plan[c.key]));
      const acts = data.map(d => d.act[c.key]).filter(x => !!x);
      const a = sumOrNull(acts.map(x => x!.value));
      cells.push(p, a);
      if (acts.some(x => x!.from === 'manual')) tags[cells.length - 1] = 'có nhập tay';
      cells.push(sourceOf(acts.map(x => x!.from)), pct(completion(p, a)));
    }
    const spends = data.map(d => d.act.spend).filter(x => !!x);
    cells.push(sumOrNull(spends.map(x => x!.value)));
    if (spends.some(x => x!.from === 'manual')) tags[cells.length - 1] = 'có nhập tay';
    cells.push(sourceOf(spends.map(x => x!.from)));
    rows.push({ cells, tags, total: true });
  }

  const active = plans.scenarios.find(s => s.id === plans.activeScenario);
  return {
    title: 'Kế hoạch – thực tế theo tháng',
    subtitle: active ? `Kịch bản đang chọn: ${active.name}` : undefined,
    columns,
    rows,
    notes: [
      'Kế hoạch = số mô phỏng từ kịch bản của từng tháng. Thực tế = số thật trong hệ thống (chi phí quảng cáo lấy từ Sổ chi phí nếu có); số “nhập tay” chỉ lấp chỗ hệ thống chưa có.',
      'Ô trống = chưa có dữ liệu (không phải 0). % đạt = thực tế ÷ kế hoạch. Dòng Tổng cộng các tháng có số.',
      ...actuals.notes
    ]
  };
}

/* ------------------------------------------------------------ Bản in (lưu PDF) */
const esc = (s: string) => s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);

export function printCell(v: ExportCell, kind: ColKind): string {
  if (v === null || v === '') return kind === 'text' ? '' : '—';
  if (typeof v === 'number') {
    const s = v.toLocaleString('vi-VN', { maximumFractionDigits: kind === 'pct' ? 1 : 2 });
    return kind === 'pct' ? `${s}%` : s;
  }
  return v;
}

/** HTML tự chứa, chỉ có CSS (không script). `printedAt` để ghi ngày xuất. */
export function toPrintHtml(t: ExportTable, printedAt = new Date()): string {
  const idx = t.columns.map((c, i) => (c.print === false ? -1 : i)).filter(i => i >= 0);
  const wide = idx.length > 8;
  const head = idx.map(i => `<th class="${t.columns[i].kind === 'text' ? '' : 'n'}">${esc(t.columns[i].label)}</th>`).join('');
  const body = t.rows.map(r => `<tr${r.total ? ' class="t"' : ''}>${idx.map(i => {
    const c = t.columns[i];
    const tag = r.tags?.[i] ? ` <small>${esc(r.tags[i])}</small>` : '';
    return `<td class="${c.kind === 'text' ? '' : 'n'}">${esc(printCell(r.cells[i] ?? null, c.kind))}${tag}</td>`;
  }).join('')}</tr>`).join('');
  const date = printedAt.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>${esc(t.title)} – DANAVA</title><style>
@page{size:A4 ${wide ? 'landscape' : 'portrait'};margin:12mm}
*{box-sizing:border-box}body{font-family:'Be Vietnam Pro',Arial,sans-serif;color:#0f172a;margin:0;font-size:${wide ? '8.5pt' : '10.5pt'}}
h1{font-size:15pt;margin:0 0 2pt;color:#0b2a5b}p.s{margin:0 0 8pt;color:#475569}
table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:3pt 4pt;vertical-align:top;text-align:left}
th{background:#f1f5f9;font-weight:600}.n{text-align:right;white-space:nowrap}tr.t td{font-weight:700;background:#fff7ed}
small{display:inline-block;font-size:7pt;color:#c2410c;border:1px solid #fdba74;border-radius:3pt;padding:0 2pt;font-weight:500}
thead{display:table-header-group}tr{page-break-inside:avoid}ul{margin:8pt 0 0;padding-left:14pt;color:#475569;font-size:8.5pt}
</style></head><body><h1>${esc(t.title)}</h1><p class="s">DANAVA · ${t.subtitle ? `${esc(t.subtitle)} · ` : ''}Xuất ngày ${esc(date)}</p>
<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>${t.notes?.length ? `<ul>${t.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</body></html>`;
}
