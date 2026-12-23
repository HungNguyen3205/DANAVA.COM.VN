'use client';
/** Phần dùng chung của mô-đun Tăng trưởng: biểu đồ phễu (kèm bảng), bảng nhập giả định, thẻ kết quả. */
import { useId, useState } from 'react';
import { formulaToText, parseFormula } from '@/lib/bi-formula';
import { BI_INPUTS, BI_OUTPUTS, INPUT_KEYS, OUTPUT_KEYS, completion, stepRate, varLabel, type BiInputs, type BiOutputs, type FunnelRow, type InputKey, type OutputKey, type TierKey } from '@/lib/bi';
import { fmtNum, fmtPct, fmtUnit } from './api';

/* ------------------------------------------------------------ Biểu đồ phễu ngang (thuôn dần) */
export function FunnelChart({ rows, caption, editable, showActual = true }: {
  rows: FunnelRow[]; caption: string; showActual?: boolean;
  editable?: { onLabel: (k: TierKey, v: string) => void; onPlan: (k: TierKey, v: number | null) => void };
}) {
  const [table, setTable] = useState(false);
  const max = Math.max(1, ...rows.flatMap(r => [r.plan || 0, showActual ? r.actual || 0 : 0]));
  const w = (n: number | null) => (n === null ? 0 : Math.max(2, (n / max) * 100));
  return (
    <div className="bi-funnel">
      <div className="bi-funnel__bar">
        <ul className="bi-legend" aria-label="Chú thích">
          <li><i className="bi-sw bi-sw--plan" aria-hidden="true" /> Kế hoạch</li>
          {showActual && <li><i className="bi-sw bi-sw--actual" aria-hidden="true" /> Thực tế</li>}
          {showActual && <li><span className="bi-tag">nhập tay</span> = số do người nhập</li>}
        </ul>
        <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" aria-pressed={table} onClick={() => setTable(t => !t)}>{table ? 'Xem biểu đồ' : 'Xem dạng bảng'}</button>
      </div>
      {table ? <FunnelTable rows={rows} caption={caption} showActual={showActual} /> : (
        <ol className="bi-tiers" aria-label={caption}>
          {rows.map((r, i) => {
            const prev = i ? rows[i - 1] : null;
            return (
              <li key={r.key} className="bi-tier">
                {prev && (
                  <p className="bi-step">
                    <span aria-hidden="true">↓</span> Chuyển từ “{prev.label}”: kế hoạch <b>{fmtPct(stepRate(prev.plan, r.plan))}</b>
                    {showActual && <> · thực tế <b>{fmtPct(stepRate(prev.actual, r.actual))}</b></>}
                  </p>
                )}
                <div className="bi-tier__head">
                  <span className="bi-tier__no" aria-hidden="true">{i + 1}</span>
                  {editable
                    ? <input className="bi-tier__label" aria-label={`Tên tầng ${i + 1}`} value={r.label} maxLength={60} onChange={e => editable.onLabel(r.key, e.target.value)} />
                    : <b className="bi-tier__name">{r.label}</b>}
                  {editable && r.planFrom === 'manual' && (
                    <label className="bi-tier__plan">Kế hoạch
                      <input type="number" min={0} inputMode="numeric" value={r.plan ?? ''} placeholder="chưa đặt" onChange={e => editable.onPlan(r.key, e.target.value === '' ? null : Math.max(0, Number(e.target.value)))} />
                    </label>
                  )}
                  {r.planFrom === 'sim' && <small className="bi-muted">kế hoạch theo Mô phỏng KPI</small>}
                </div>
                <div className="bi-bars">
                  <div className="bi-bar bi-bar--plan" style={{ width: `${w(r.plan)}%` }} title={`Kế hoạch: ${fmtNum(r.plan)}`} />
                  <span className="bi-bar__txt">Kế hoạch: <b>{r.plan === null ? 'chưa đặt' : fmtNum(r.plan)}</b></span>
                  {showActual && <>
                    <div className="bi-bar bi-bar--actual" style={{ width: `${w(r.actual)}%` }} title={`Thực tế: ${fmtNum(r.actual)}`} />
                    <span className="bi-bar__txt">Thực tế: <b>{r.actual === null ? 'chưa có dữ liệu' : fmtNum(r.actual)}</b>
                      {r.actualFrom === 'manual' && <span className="bi-tag">nhập tay</span>}
                      {r.actual !== null && r.plan ? <> · đạt {fmtPct(completion(r.plan, r.actual), 0)}</> : null}
                    </span>
                  </>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

export function FunnelTable({ rows, caption, showActual = true }: { rows: FunnelRow[]; caption: string; showActual?: boolean }) {
  return (
    <div className="ax-table-wrap">
      <table className="ax-table bi-table">
        <caption className="ax-sr">{caption}</caption>
        <thead><tr>
          <th scope="col">Tầng</th><th scope="col" className="num">Kế hoạch</th><th scope="col" className="num">Chuyển đổi KH</th>
          {showActual && <><th scope="col" className="num">Thực tế</th><th scope="col" className="num">Chuyển đổi TT</th><th scope="col" className="num">% đạt</th></>}
        </tr></thead>
        <tbody>
          {rows.map((r, i) => {
            const p = i ? rows[i - 1] : null;
            return (
              <tr key={r.key}>
                <th scope="row">{i + 1}. {r.label}</th>
                <td className="num">{r.plan === null ? 'chưa đặt' : fmtNum(r.plan)}</td>
                <td className="num">{p ? fmtPct(stepRate(p.plan, r.plan)) : '—'}</td>
                {showActual && <>
                  <td className="num">{r.actual === null ? 'chưa có dữ liệu' : fmtNum(r.actual)}{r.actualFrom === 'manual' && <span className="bi-tag">nhập tay</span>}</td>
                  <td className="num">{p ? fmtPct(stepRate(p.actual, r.actual)) : '—'}</td>
                  <td className="num">{fmtPct(completion(r.plan, r.actual), 0)}</td>
                </>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------ Thanh trượt + ô số (đồng bộ hai chiều) */
export function InputsPanel({ inputs, onChange }: { inputs: BiInputs; onChange: (k: InputKey, v: number) => void }) {
  const id = useId();
  return (
    <div className="bi-inputs">
      {INPUT_KEYS.map(k => {
        const d = BI_INPUTS[k];
        const [lo, hi, step] = d.slider;
        const set = (raw: string) => { const n = Number(raw); if (raw !== '' && Number.isFinite(n)) onChange(k, Math.min(d.max, Math.max(d.min, n))); };
        return (
          <div key={k} className="bi-input">
            <label htmlFor={`${id}-${k}`}>{d.label}</label>
            <div className="bi-input__row">
              <input type="range" min={lo} max={Math.max(hi, inputs[k])} step={step} value={inputs[k]} aria-label={`${d.label} (thanh trượt)`} onChange={e => set(e.target.value)} />
              <span className="bi-input__num">
                <input id={`${id}-${k}`} type="number" min={d.min} max={d.max} step={d.unit === 'đ' ? 100_000 : 1} value={inputs[k]} onChange={e => set(e.target.value)} />
                <span aria-hidden="true">{d.unit}</span>
              </span>
            </div>
            {d.unit === 'đ' && <small className="bi-muted">{fmtUnit(inputs[k], 'đ')}</small>}
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------ Thẻ kết quả + công thức bằng lời */
export function formulaWords(expr: string, self: OutputKey) {
  const p = parseFormula(expr, [...INPUT_KEYS, ...OUTPUT_KEYS.filter(k => k !== self)]);
  return p.ok ? formulaToText(p.ast, varLabel) : '';
}

export function ResultCards({ values, formulas, keys = OUTPUT_KEYS }: { values: BiOutputs; formulas: Record<OutputKey, string>; keys?: readonly OutputKey[] }) {
  return (
    <ul className="bi-results" aria-live="polite">
      {keys.map(k => (
        <li key={k} className="bi-result">
          <span className="bi-result__label">{BI_OUTPUTS[k].label}</span>
          <b className="bi-result__value">{values[k] === null ? 'không tính được' : fmtUnit(values[k], BI_OUTPUTS[k].unit)}</b>
          <small className="bi-result__f">= {formulaWords(formulas[k], k) || 'công thức lỗi'}</small>
        </li>
      ))}
    </ul>
  );
}

export const AssumptionNote = () => <p className="bi-note" role="note">Đây là <b>giả định lập kế hoạch</b>, không phải doanh thu hay lợi nhuận thực tế. Số thực tế chỉ lấy từ dữ liệu trong hệ thống hoặc ô nhập tay có nhãn “nhập tay”.</p>;
