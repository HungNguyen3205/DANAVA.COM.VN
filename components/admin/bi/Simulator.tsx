'use client';
/** Tab Mô phỏng KPI: thanh trượt + ô số bên trái, kết quả tính ngay bên phải, công thức (nâng cao) sửa được nhưng được kiểm tra. */
import { Download, Printer, RotateCcw } from 'lucide-react';
import { BI_INPUTS, BI_OUTPUTS, DEFAULT_FORMULAS, DEFAULT_INPUTS, INPUT_KEYS, OUTPUT_KEYS, simulate, type BiInputs, type InputKey, type OutputKey } from '@/lib/bi';
import { FORMULA_MAX_LENGTH } from '@/lib/bi-formula';
import { exportFileName, simulatorTable, toCsv, toPrintHtml, type ExportTable } from '@/lib/bi-export';
import { Button, Card, FormSection } from '../kit';
import type { PlanEditor } from './BiScreen';
import { AssumptionNote, InputsPanel, ResultCards } from './shared';

/** Tải bảng xuống dạng CSV (UTF-8 có BOM) ngay trên trình duyệt. */
export function downloadCsv(t: ExportTable, kind: 'kpi' | 'ke-hoach') {
  const url = URL.createObjectURL(new Blob([toCsv(t)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = exportFileName(kind, 'csv');
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Mở hộp thoại In với bản in sạch của bảng (khung ẩn) — chọn “Lưu dưới dạng PDF” để có tệp PDF. */
export function printTable(t: ExportTable) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.title = 'Bản in';
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  frame.onload = () => {
    const w = frame.contentWindow;
    if (!w) { frame.remove(); return; }
    w.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0));
    w.focus(); w.print();
    setTimeout(() => frame.remove(), 60_000);
  };
  frame.srcdoc = toPrintHtml(t);
  document.body.appendChild(frame);
}

export function ExportButtons({ table, kind, disabled }: { table: () => ExportTable; kind: 'kpi' | 'ke-hoach'; disabled?: boolean }) {
  return (
    <>
      <Button size="sm" variant="ghost" disabled={disabled} onClick={() => downloadCsv(table(), kind)} title="Tải tệp CSV mở bằng Excel / Google Sheets"><Download size={14} aria-hidden="true" /> Xuất CSV</Button>
      <Button size="sm" variant="ghost" disabled={disabled} onClick={() => printTable(table())} title="Mở bản in, chọn “Lưu dưới dạng PDF”"><Printer size={14} aria-hidden="true" /> Xuất PDF</Button>
    </>
  );
}

export function setScenarioInput(ed: PlanEditor, id: string, k: InputKey, v: number) {
  ed.update(p => ({ ...p, scenarios: p.scenarios.map(s => (s.id === id ? { ...s, inputs: { ...s.inputs, [k]: v } } : s)) }));
}
export function setScenarioInputs(ed: PlanEditor, id: string, inputs: BiInputs) {
  ed.update(p => ({ ...p, scenarios: p.scenarios.map(s => (s.id === id ? { ...s, inputs: { ...inputs } } : s)) }));
}

export function SimulatorTab({ ed }: { ed: PlanEditor }) {
  const { plans, update } = ed;
  const sc = plans.scenarios.find(s => s.id === plans.activeScenario) || plans.scenarios[0];
  const { values, errors } = simulate(sc.inputs, plans.formulas);
  const setFormula = (k: OutputKey, v: string) => update(p => ({ ...p, formulas: { ...p.formulas, [k]: v } }));

  return (
    <div className="bi-stack">
      <AssumptionNote />
      <div className="bi-split">
        <Card title="Giả định" description={<>Đang chỉnh kịch bản <b>{sc.name}</b> (đổi kịch bản ở tab Kế hoạch kinh doanh).</>}
          actions={<Button size="sm" variant="ghost" onClick={() => setScenarioInputs(ed, sc.id, DEFAULT_INPUTS)}><RotateCcw size={14} aria-hidden="true" /> Giả định ban đầu</Button>}>
          <InputsPanel inputs={sc.inputs} onChange={(k, v) => setScenarioInput(ed, sc.id, k, v)} />
        </Card>
        <Card title="Kết quả mỗi tháng" description="Tính ngay khi đổi giả định. Dòng nhỏ dưới mỗi số là công thức bằng lời."
          actions={<ExportButtons kind="kpi" table={() => simulatorTable(sc.name, sc.inputs, plans.formulas)} />}>
          <ResultCards values={values} formulas={plans.formulas} />
        </Card>
      </div>
      <FormSection title="Công thức (nâng cao)" description="Sửa cách tính. Chỉ dùng số, tên biến bên dưới, + − × ÷ ( ) và min, max, round, ceil, floor." advanced>
        <div className="bi-formulas">
          <p className="bi-muted">Biến dùng được: {INPUT_KEYS.map(k => <code key={k} title={BI_INPUTS[k].label}>{k}</code>)} và tên các kết quả khác: {OUTPUT_KEYS.map(k => <code key={k} title={BI_OUTPUTS[k].label}>{k}</code>)}. Tỷ lệ nhập theo %, nên chia 100.</p>
          {OUTPUT_KEYS.map(k => (
            <label key={k} className="ldp-field">
              <span>{BI_OUTPUTS[k].label} <code>{k}</code></span>
              <input value={plans.formulas[k]} maxLength={FORMULA_MAX_LENGTH} spellCheck={false} aria-invalid={!!errors[k]} onChange={e => setFormula(k, e.target.value)} />
              {errors[k] && <small className="bi-error" role="alert">Lỗi: {errors[k]!.message}</small>}
            </label>
          ))}
          <div><Button size="sm" onClick={() => update(p => ({ ...p, formulas: { ...DEFAULT_FORMULAS } }))}><RotateCcw size={14} aria-hidden="true" /> Khôi phục công thức mặc định</Button></div>
          {Object.keys(errors).length > 0 && <p className="bi-error">Còn công thức lỗi — máy chủ sẽ không lưu cho tới khi sửa xong.</p>}
        </div>
      </FormSection>
    </div>
  );
}
