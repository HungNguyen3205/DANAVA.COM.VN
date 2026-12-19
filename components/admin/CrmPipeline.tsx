'use client';
/**
 * Chăm sóc khách trong hồ sơ: chọn bước (khách còn trên bảng Khách hàng mới) và việc gợi ý của bước hiện tại.
 * Kèm hàm lưu / chuyển bước dùng chung với components/admin/CrmNewCustomers.tsx.
 */
import { ArrowRight, Check, Upload } from 'lucide-react';
import { CRM_BOARD, CRM_CARE, CRM_FLOW, CRM_STAGE, boardOf, newSubId, stageOf, type CrmCustomer, type CrmInput, type CrmStage } from '@/lib/crm';
import { csrfToken } from '../adminData';

export const customerInput = (c: CrmCustomer): CrmInput => {
  const { id: _i, createdAt: _c, updatedAt: _u, updatedBy: _b, ...rest } = c;
  return rest;
};

/** Chuyển bước: ghi luôn một dòng nhật ký để biết ai chuyển, lúc nào (máy chủ đóng dấu người viết + thời gian). */
export function moveTo(c: CrmCustomer, stage: CrmStage): CrmInput {
  const base = customerInput(c);
  const from = stageOf(c);
  const text = `Chuyển bước: ${CRM_STAGE[from].label} → ${CRM_STAGE[stage].label}`;
  return { ...base, stage, stageAt: Date.now(), notes: [...base.notes, { id: newSubId('nt'), at: 0, by: '', text }] };
}

export async function putCustomer(c: CrmCustomer, item: CrmInput): Promise<CrmCustomer> {
  const r = await fetch('/api/admin/crm/', { method: 'PUT', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() }, body: JSON.stringify({ id: c.id, item, base: c.updatedAt }) });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(v.error || (r.status === 409 ? 'Hồ sơ vừa được người khác sửa. Tải lại trang rồi thử lại.' : 'Không lưu được.'));
  return v.item as CrmCustomer;
}

/* ================================================================ Trong hồ sơ khách: bước + việc chăm sóc */
export function CareCard({ customer: c, canWrite, busy, onSave, onUpload }: { customer: CrmCustomer; canWrite: boolean; busy: boolean; onSave: (next: CrmInput, done: string) => Promise<true | string>; onUpload: () => void }) {
  const stage = stageOf(c);
  const column = boardOf(c);
  const care = CRM_CARE[stage];
  const done = care.filter(([k]) => c.care.includes(`${stage}:${k}`)).length;
  const toggle = (k: string) => {
    const key = `${stage}:${k}`, base = customerInput(c);
    const on = !c.care.includes(key);
    return onSave({ ...base, care: on ? [...base.care, key] : base.care.filter(x => x !== key) }, on ? 'Đã đánh dấu việc chăm sóc.' : 'Đã bỏ đánh dấu.');
  };
  const go = (s: CrmStage) => { if (s !== stage) onSave(moveTo(c, s), `Đã chuyển sang bước “${CRM_STAGE[s].label}”.`); };
  const idx = CRM_FLOW.indexOf(stage);
  const nx = idx >= 0 && idx < CRM_FLOW.length - 1 ? CRM_FLOW[idx + 1] : null;
  return (
    <section className="pl-care-card" aria-label="Chăm sóc khách">
      {column && <div className="pl-steps" role="group" aria-label="Bước hiện tại">
        {CRM_BOARD.map(s => <button key={s} type="button" className={`is-${s}${s === column ? ' is-on' : ''}`} aria-pressed={s === column} disabled={!canWrite || busy} onClick={() => { if (s !== column) go(s); }}>{CRM_STAGE[s].label}</button>)}
      </div>}
      <div className="pl-todo">
        <div className="pl-todo__head">
          <b>Việc cần làm · {CRM_STAGE[stage].label}</b>
          <span>{done}/{care.length} đã làm</span>
        </div>
        <ul>
          {care.map(([k, label]) => {
            const on = c.care.includes(`${stage}:${k}`);
            return (
              <li key={k}>
                <button type="button" className={on ? 'is-on' : ''} aria-pressed={on} disabled={!canWrite || busy} onClick={() => toggle(k)}><span aria-hidden="true">{on && <Check size={13} />}</span>{label}</button>
                {k === 'gui-bg' && canWrite && <button type="button" className="pl-todo__up" onClick={onUpload} disabled={busy}><Upload size={13} /> Tải báo giá</button>}
              </li>
            );
          })}
        </ul>
        {canWrite && nx && done === care.length && <button type="button" className="pl-todo__next" onClick={() => go(nx)} disabled={busy}>Xong bước này → {CRM_STAGE[nx].label} <ArrowRight size={14} /></button>}
      </div>
    </section>
  );
}
