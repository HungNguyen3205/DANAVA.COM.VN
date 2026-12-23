'use client';
/**
 * Tab Kế hoạch kinh doanh: chọn / nhân bản kịch bản, giả định bên trái, phễu kế hoạch bên phải, kết quả bên dưới,
 * bảng kế hoạch – thực tế – % đạt theo tháng. Thực tế = số thật trong hệ thống; ô trống hệ thống không có thì nhập tay (gắn nhãn).
 */
import { Copy, Plus, Trash2 } from 'lucide-react';
import { BI_LIMITS, MANUAL_KEYS, spendSourceLabel, MANUAL_LABELS, actualCells, completion, duplicateScenario, funnelRows, monthKey, nextMonths, simulate, type BiActuals, type ManualKey, type MonthPlan } from '@/lib/bi';
import { Button, Card, ask } from '../kit';
import type { PlanEditor } from './BiScreen';
import { fmtMoney, fmtNum, fmtPct, monthLabel } from './api';
import { AssumptionNote, FunnelChart, InputsPanel, ResultCards } from './shared';
import { ExportButtons, setScenarioInput } from './Simulator';
import { plannerTable } from '@/lib/bi-export';

const COLS = [
  { key: 'leads', label: 'Đăng ký', money: false },
  { key: 'attendees', label: 'Tham dự', money: false },
  { key: 'trials', label: 'Dùng thử', money: false },
  { key: 'contracts', label: 'Hợp đồng', money: false },
  { key: 'revenue', label: 'Giá trị HĐ', money: true }
] as const;

export function PlannerTab({ ed, actuals }: { ed: PlanEditor; actuals: BiActuals }) {
  const { plans, update } = ed;
  const sc = plans.scenarios.find(s => s.id === plans.activeScenario) || plans.scenarios[0];
  const { values } = simulate(sc.inputs, plans.formulas);
  const planRows = funnelRows(plans.tiers, values, {});

  const setSc = (patch: { name?: string; note?: string }) => update(p => ({ ...p, scenarios: p.scenarios.map(s => (s.id === sc.id ? { ...s, ...patch } : s)) }));
  const dup = () => {
    const list = duplicateScenario(plans.scenarios, sc.id);
    if (typeof list === 'string') { window.alert(list); return; }
    update(p => ({ ...p, scenarios: list, activeScenario: list[list.length - 1].id }));
  };
  const remove = async () => {
    if (plans.scenarios.length < 2) return;
    if (!await ask(`Xoá kịch bản “${sc.name}”?`, { body: 'Các tháng đang dùng kịch bản này sẽ chuyển sang kịch bản đầu tiên còn lại. Chỉ có hiệu lực khi bấm Lưu.', confirmLabel: 'Xoá' })) return;
    update(p => {
      const rest = p.scenarios.filter(s => s.id !== sc.id);
      return { ...p, scenarios: rest, activeScenario: rest[0].id, months: p.months.map(m => (m.scenarioId === sc.id ? { ...m, scenarioId: rest[0].id } : m)) };
    });
  };
  const setMonth = (month: string, patch: Partial<MonthPlan>) => update(p => ({ ...p, months: p.months.map(m => (m.month === month ? { ...m, ...patch } : m)) }));
  const setManual = (month: string, k: ManualKey, raw: string) => update(p => ({
    ...p, months: p.months.map(m => {
      if (m.month !== month) return m;
      const manual = { ...m.manual };
      if (raw === '') delete manual[k]; else manual[k] = Math.max(0, Number(raw) || 0);
      return { ...m, manual };
    })
  }));
  const addMonth = () => update(p => {
    if (p.months.length >= BI_LIMITS.months) return p;
    const last = p.months[p.months.length - 1]?.month;
    const month = last ? nextMonths(last, 2)[1] : monthKey(Date.now());
    return { ...p, months: [...p.months, { month, scenarioId: p.activeScenario, manual: {} }] };
  });
  const removeMonth = (month: string) => update(p => ({ ...p, months: p.months.filter(m => m.month !== month) }));

  const table = plans.months.map(m => {
    const s = plans.scenarios.find(x => x.id === m.scenarioId) || plans.scenarios[0];
    const plan = simulate(s.inputs, plans.formulas).values;
    const act = actualCells(actuals.months.find(a => a.month === m.month), m.manual);
    return { m, plan, act, spend: act.spend?.value ?? null, spendFrom: act.spend ? spendSourceLabel(act.spend) : '' };
  });
  const maxLeads = Math.max(1, ...table.flatMap(r => [r.plan.leads || 0, r.act.leads?.value || 0]));

  return (
    <div className="bi-stack">
      <AssumptionNote />
      <Card title="Kịch bản">
        <div className="bi-scen">
          <div className="bi-scen__list" role="radiogroup" aria-label="Chọn kịch bản">
            {plans.scenarios.map(s => (
              <button key={s.id} type="button" role="radio" aria-checked={s.id === sc.id} className={`bi-chip${s.id === sc.id ? ' is-on' : ''}`} onClick={() => update(p => ({ ...p, activeScenario: s.id }))}>
                {s.id === sc.id && <span aria-hidden="true">✓ </span>}{s.name}
              </button>
            ))}
          </div>
          <div className="bi-scen__actions">
            <Button size="sm" onClick={dup} disabled={plans.scenarios.length >= BI_LIMITS.scenarios}><Copy size={14} aria-hidden="true" /> Nhân bản</Button>
            <Button size="sm" variant="ghost" onClick={remove} disabled={plans.scenarios.length < 2}><Trash2 size={14} aria-hidden="true" /> Xoá</Button>
          </div>
        </div>
        <div className="bi-scen__fields">
          <label className="ldp-field"><span>Tên kịch bản</span><input value={sc.name} maxLength={BI_LIMITS.name} onChange={e => setSc({ name: e.target.value })} /></label>
          <label className="ldp-field"><span>Ghi chú</span><input value={sc.note} maxLength={BI_LIMITS.note} onChange={e => setSc({ note: e.target.value })} /></label>
        </div>
      </Card>

      <div className="bi-split">
        <Card title="Chỉ tiêu KPI (giả định)"><InputsPanel inputs={sc.inputs} onChange={(k, v) => setScenarioInput(ed, sc.id, k, v)} /></Card>
        <Card title="Phễu kế hoạch mỗi tháng" description="Cập nhật ngay theo giả định bên trái.">
          <FunnelChart rows={planRows} caption={`Phễu kế hoạch kịch bản ${sc.name}`} showActual={false} />
        </Card>
      </div>
      <Card title="Kết quả kịch bản (mỗi tháng)"><ResultCards values={values} formulas={plans.formulas} /></Card>

      <Card title="Kế hoạch – thực tế theo tháng" description="Mỗi tháng chọn một kịch bản. Thực tế lấy từ hệ thống; “—” = chưa có dữ liệu (không phải 0)."
        actions={<>
          <ExportButtons kind="ke-hoach" disabled={!table.length} table={() => plannerTable(plans, actuals)} />
          <Button size="sm" onClick={addMonth} disabled={plans.months.length >= BI_LIMITS.months}><Plus size={14} aria-hidden="true" /> Thêm tháng</Button>
        </>}>
        {!table.length ? <p className="bi-muted">Chưa có tháng nào trong kế hoạch. Bấm “Thêm tháng”.</p> : <>
          <div className="ax-table-wrap">
            <table className="ax-table bi-table bi-pva">
              <caption className="ax-sr">Kế hoạch, thực tế và phần trăm đạt theo tháng</caption>
              <thead>
                <tr><th scope="col" rowSpan={2}>Tháng</th><th scope="col" rowSpan={2}>Kịch bản</th>{COLS.map(c => <th key={c.key} scope="colgroup" colSpan={3} className="num">{c.label}</th>)}<th scope="col" rowSpan={2} className="num">Chi phí QC</th><th scope="col" rowSpan={2}><span className="ax-sr">Thao tác</span></th></tr>
                <tr>{COLS.map(c => ['KH', 'TT', '% đạt'].map(h => <th key={c.key + h} scope="col" className="num">{h}</th>))}</tr>
              </thead>
              <tbody>
                {table.map(({ m, plan, act, spend, spendFrom }) => (
                  <tr key={m.month}>
                    <th scope="row">{monthLabel(m.month)}</th>
                    <td>
                      <select aria-label={`Kịch bản ${monthLabel(m.month)}`} value={m.scenarioId} onChange={e => setMonth(m.month, { scenarioId: e.target.value })}>
                        {plans.scenarios.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </td>
                    {COLS.map(c => {
                      const p = plan[c.key], a = act[c.key];
                      const f = c.money ? fmtMoney : fmtNum;
                      return [
                        <td key={c.key + 'p'} className="num">{f(p)}</td>,
                        <td key={c.key + 'a'} className="num">{a ? f(a.value) : '—'}{a?.from === 'manual' && <span className="bi-tag">nhập tay</span>}</td>,
                        <td key={c.key + 'c'} className="num">{fmtPct(completion(p, a?.value ?? null), 0)}</td>
                      ];
                    })}
                    <td className="num">{spend === null ? '—' : <>{fmtMoney(spend)}{spendFrom && <span className="bi-tag">{spendFrom}</span>}</>}</td>
                    <td><Button size="icon" variant="ghost" aria-label={`Bỏ ${monthLabel(m.month)} khỏi kế hoạch`} onClick={() => removeMonth(m.month)}><Trash2 size={14} /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h4 className="bi-h4">Đăng ký theo tháng: kế hoạch và thực tế</h4>
          <ul className="bi-legend" aria-hidden="true"><li><i className="bi-sw bi-sw--plan" /> Kế hoạch</li><li><i className="bi-sw bi-sw--actual" /> Thực tế</li></ul>
          <ol className="bi-trend" aria-label="Đăng ký theo tháng (số liệu đầy đủ ở bảng trên)">
            {table.map(({ m, plan, act }) => (
              <li key={m.month}>
                <span className="bi-trend__m">{monthLabel(m.month)}</span>
                <span className="bi-trend__bars">
                  <span className="bi-bar bi-bar--plan" style={{ width: `${Math.max(1, ((plan.leads || 0) / maxLeads) * 100)}%` }} title={`Kế hoạch ${fmtNum(plan.leads)}`} />
                  <span className="bi-bar bi-bar--actual" style={{ width: `${act.leads ? Math.max(1, (act.leads.value / maxLeads) * 100) : 0}%` }} title={`Thực tế ${act.leads ? fmtNum(act.leads.value) : 'chưa có'}`} />
                </span>
                <span className="bi-trend__v">KH {fmtNum(plan.leads)} · TT {act.leads ? fmtNum(act.leads.value) : '—'}</span>
              </li>
            ))}
          </ol>

          <h4 className="bi-h4">Nhập tay số hệ thống chưa có</h4>
          <p className="bi-muted">Chỉ dùng khi hệ thống không có số (vd. lượt tiếp cận quảng cáo, gia hạn, chi phí quảng cáo). Số thật trong hệ thống luôn được ưu tiên; số nhập tay hiển thị nhãn “nhập tay”.</p>
          {plans.months.map(m => (
            <details key={m.month} className="bi-manual">
              <summary>{monthLabel(m.month)}{Object.keys(m.manual).length ? ` · ${Object.keys(m.manual).length} số đã nhập` : ''}</summary>
              <div className="bi-manual__grid">
                {MANUAL_KEYS.map(k => (
                  <label key={k} className="ldp-field"><span>{MANUAL_LABELS[k]}</span>
                    <input type="number" min={0} inputMode="numeric" value={m.manual[k] ?? ''} placeholder="trống" onChange={e => setManual(m.month, k, e.target.value)} />
                  </label>
                ))}
              </div>
            </details>
          ))}
        </>}
      </Card>
    </div>
  );
}
