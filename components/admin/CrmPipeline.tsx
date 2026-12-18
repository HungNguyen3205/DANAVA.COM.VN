'use client';
/**
 * Quy trình chăm sóc khách hàng (Hồ sơ khách hàng → chế độ xem "Quy trình"):
 *  TRƯỚC (khách hàng tiềm năng, kanban) → TRONG (đang thực hiện) → SAU (hậu mãi, khách thân thiết).
 *  - PipelineBoard: kanban kéo thả giữa các bước (hoặc bấm "→" để sang bước kế); mở thẻ = mở hồ sơ khách.
 *  - CareCard: trong hồ sơ khách — thanh 3 giai đoạn, chọn bước, việc chăm sóc gợi ý (đánh dấu đã làm), nút tải báo giá.
 * Lưu bằng PUT /api/admin/crm/ như các thao tác khác của hồ sơ khách (lib/crm.ts: stage, stageAt, care).
 */
import { ArrowRight, Check, ChevronRight, FileText, Flag, Phone, Wrench, Search, Trophy, Upload, UserRound } from 'lucide-react';
import { useMemo, useState, type DragEvent } from 'react';
import { CRM_CARE, CRM_FLOW, CRM_PHASE, CRM_STAGE, billing, formatVnd, newSubId, stageOf, type CrmCustomer, type CrmInput, type CrmPhase, type CrmStage } from '@/lib/crm';
import { csrfToken } from '../adminData';

const input = (c: CrmCustomer): CrmInput => {
  const { id: _i, createdAt: _c, updatedAt: _u, updatedBy: _b, ...rest } = c;
  return rest;
};
const QUOTE = /b[aá]o[\s_-]*gi[aá]|quotation|quote/i;
const hasQuote = (c: CrmCustomer) => c.docs.some(f => QUOTE.test(f.name));
const initialOf = (name: string) => (name.trim().split(/[\s.]+/).filter(Boolean).pop() || '?').charAt(0).toUpperCase();
const daysIn = (c: CrmCustomer) => Math.max(0, Math.floor((Date.now() - (c.stageAt || c.createdAt)) / 86400_000));

/** Chuyển bước: ghi luôn một dòng nhật ký để biết ai chuyển, lúc nào (máy chủ đóng dấu người viết + thời gian). */
export function moveTo(c: CrmCustomer, stage: CrmStage): CrmInput {
  const base = input(c);
  const from = stageOf(c);
  const text = `Chuyển bước: ${CRM_STAGE[from].label} → ${CRM_STAGE[stage].label}`;
  return { ...base, stage, stageAt: Date.now(), notes: [...base.notes, { id: newSubId('nt'), at: 0, by: '', text }] };
}

async function put(c: CrmCustomer, item: CrmInput): Promise<CrmCustomer> {
  const r = await fetch('/api/admin/crm/', { method: 'PUT', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() }, body: JSON.stringify({ id: c.id, item, base: c.updatedAt }) });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(v.error || (r.status === 409 ? 'Hồ sơ vừa được người khác sửa. Tải lại trang rồi thử lại.' : 'Không lưu được.'));
  return v.item as CrmCustomer;
}

const PHASES = Object.keys(CRM_PHASE) as CrmPhase[];
const PHASE_ICON: Record<CrmPhase, typeof Flag> = { truoc: Flag, trong: Wrench, sau: Trophy };

/* ================================================================ Kanban */
export function PipelineBoard({ items, canWrite, onOpen, onChanged }: { items: CrmCustomer[]; canWrite: boolean; onOpen: (id: string) => void; onChanged: (c: CrmCustomer) => void }) {
  const [q, setQ] = useState('');
  const [drag, setDrag] = useState('');
  const [over, setOver] = useState<CrmStage | ''>('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [lost, setLost] = useState(false);

  const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const list = useMemo(() => items.filter(c => !q || fold(`${c.name} ${c.phone} ${c.owner} ${c.contact}`).includes(fold(q))), [items, q]);
  const by = useMemo(() => {
    const m = Object.fromEntries((Object.keys(CRM_STAGE) as CrmStage[]).map(s => [s, [] as CrmCustomer[]])) as Record<CrmStage, CrmCustomer[]>;
    for (const c of list) m[stageOf(c)].push(c);
    for (const k of Object.keys(m) as CrmStage[]) m[k].sort((a, b) => (b.stageAt || b.createdAt) - (a.stageAt || a.createdAt));
    return m;
  }, [list]);
  const phaseCount = (p: CrmPhase) => items.filter(c => CRM_STAGE[stageOf(c)].phase === p && stageOf(c) !== 'that-bai').length;
  const won = items.filter(c => CRM_STAGE[stageOf(c)].phase !== 'truoc').length;
  const lostN = items.filter(c => stageOf(c) === 'that-bai').length;
  const rate = won + lostN ? Math.round((won / (won + lostN)) * 100) : null;

  async function move(c: CrmCustomer, stage: CrmStage) {
    if (!canWrite || stageOf(c) === stage || busy) return;
    setBusy(c.id); setErr('');
    try { onChanged(await put(c, moveTo(c, stage))); }
    catch (e) { setErr(`${c.name}: ${(e as Error).message}`); }
    finally { setBusy(''); }
  }
  const drop = (stage: CrmStage) => (e: DragEvent) => {
    e.preventDefault(); setOver('');
    const c = items.find(x => x.id === (e.dataTransfer.getData('text/plain') || drag));
    setDrag('');
    if (c) move(c, stage);
  };
  const next = (s: CrmStage): CrmStage | null => { const i = CRM_FLOW.indexOf(s); return i >= 0 && i < CRM_FLOW.length - 1 ? CRM_FLOW[i + 1] : null; };

  const column = (s: CrmStage) => (
    <section key={s} className={`pl-col${over === s ? ' is-over' : ''}`} aria-label={CRM_STAGE[s].label}
      onDragOver={e => { if (canWrite) { e.preventDefault(); setOver(s); } }} onDragLeave={() => setOver(o => (o === s ? '' : o))} onDrop={drop(s)}>
      <header className="pl-col__head"><b>{CRM_STAGE[s].label}</b><em>{by[s].length}</em></header>
      <div className="pl-col__body">
        {by[s].map(c => {
          const care = CRM_CARE[s], done = care.filter(([k]) => c.care.includes(`${s}:${k}`)).length;
          const bill = billing(c);
          const nx = next(s);
          return (
            <article key={c.id} className={`pl-card${busy === c.id ? ' is-busy' : ''}${drag === c.id ? ' is-drag' : ''}`} draggable={canWrite}
              onDragStart={e => { e.dataTransfer.setData('text/plain', c.id); e.dataTransfer.effectAllowed = 'move'; setDrag(c.id); }} onDragEnd={() => { setDrag(''); setOver(''); }}>
              <button type="button" className="pl-card__open" onClick={() => onOpen(c.id)}>
                <span className="pl-card__ava" aria-hidden="true">{initialOf(c.name)}</span>
                <span className="pl-card__who"><b>{c.name}</b><small>{c.phone ? <><Phone size={11} aria-hidden="true" /> {c.phone}</> : 'Chưa có SĐT'}</small></span>
              </button>
              <div className="pl-card__tags">
                {c.owner && <span><UserRound size={11} aria-hidden="true" /> {c.owner}</span>}
                {hasQuote(c) && <span className="is-quote"><FileText size={11} aria-hidden="true" /> Có báo giá</span>}
                {bill.total > 0 && <span className="is-money">{formatVnd(bill.total)}</span>}
              </div>
              <div className="pl-card__foot">
                <span className="pl-care" title={`Đã làm ${done}/${care.length} việc chăm sóc ở bước này`}><i style={{ width: `${care.length ? (done / care.length) * 100 : 0}%` }} /></span>
                <small>{daysIn(c) ? `${daysIn(c)} ngày` : 'hôm nay'}</small>
                {canWrite && nx && <button type="button" className="pl-next" onClick={() => move(c, nx)} disabled={!!busy} title={`Chuyển sang: ${CRM_STAGE[nx].label}`} aria-label={`Chuyển ${c.name} sang ${CRM_STAGE[nx].label}`}><ArrowRight size={14} /></button>}
              </div>
            </article>
          );
        })}
        {!by[s].length && <p className="pl-col__empty">{canWrite ? 'Kéo khách vào đây' : 'Trống'}</p>}
      </div>
    </section>
  );

  return (
    <div className="pl">
      <div className="pl-sum">
        {PHASES.map(p => {
          const I = PHASE_ICON[p];
          return <div key={p} className={`pl-sum__it is-${p}`}><span aria-hidden="true"><I size={18} /></span><div><b>{phaseCount(p)}</b><small>{CRM_PHASE[p].label} · {CRM_PHASE[p].long}</small></div></div>;
        })}
        <div className="pl-sum__it is-rate"><span aria-hidden="true"><Check size={18} /></span><div><b>{rate === null ? '—' : `${rate}%`}</b><small>Tỉ lệ chốt deal{lostN ? ` · ${lostN} chưa thành` : ''}</small></div></div>
      </div>
      <div className="pl-tools">
        <label className="pl-search"><Search size={16} aria-hidden="true" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm tên, SĐT, người phụ trách…" aria-label="Tìm khách trong quy trình" /></label>
        <p className="pl-tip">{canWrite ? 'Kéo thẻ sang cột khác (hoặc bấm →) để chuyển bước. Bấm tên để mở hồ sơ, đánh dấu việc chăm sóc và tải báo giá.' : 'Bấm tên để mở hồ sơ khách.'}</p>
      </div>
      {err && <p className="crm-form-err" role="alert">{err}</p>}
      <div className="pl-board">
        {PHASES.map(p => (
          <div key={p} className={`pl-phase is-${p}`}>
            <header className="pl-phase__head"><b>{CRM_PHASE[p].label}</b><span>{CRM_PHASE[p].long}</span><small>{CRM_PHASE[p].hint}</small></header>
            <div className="pl-phase__cols">{CRM_FLOW.filter(s => CRM_STAGE[s].phase === p).map(column)}</div>
          </div>
        ))}
        <div className={`pl-phase is-lost${lost ? '' : ' is-folded'}`}>
          <header className="pl-phase__head"><button type="button" onClick={() => setLost(v => !v)} aria-expanded={lost}><b>Chưa thành công</b><em>{by['that-bai'].length}</em><ChevronRight size={14} aria-hidden="true" /></button></header>
          {lost ? <div className="pl-phase__cols">{column('that-bai')}</div>
            : <div className="pl-phase__drop" onDragOver={e => { if (canWrite) e.preventDefault(); }} onDrop={drop('that-bai')}>Thả vào đây nếu khách chưa chốt</div>}
        </div>
      </div>
    </div>
  );
}

/* ================================================================ Trong hồ sơ khách: bước + việc chăm sóc */
export function CareCard({ customer: c, canWrite, busy, onSave, onUpload }: { customer: CrmCustomer; canWrite: boolean; busy: boolean; onSave: (next: CrmInput, done: string) => Promise<true | string>; onUpload: () => void }) {
  const stage = stageOf(c);
  const phase = CRM_STAGE[stage].phase;
  const care = CRM_CARE[stage];
  const done = care.filter(([k]) => c.care.includes(`${stage}:${k}`)).length;
  const toggle = (k: string) => {
    const key = `${stage}:${k}`, base = input(c);
    const on = !c.care.includes(key);
    return onSave({ ...base, care: on ? [...base.care, key] : base.care.filter(x => x !== key) }, on ? 'Đã đánh dấu việc chăm sóc.' : 'Đã bỏ đánh dấu.');
  };
  const go = (s: CrmStage) => { if (s !== stage) onSave(moveTo(c, s), `Đã chuyển sang bước “${CRM_STAGE[s].label}”.`); };
  const idx = CRM_FLOW.indexOf(stage);
  const nx = idx >= 0 && idx < CRM_FLOW.length - 1 ? CRM_FLOW[idx + 1] : null;
  return (
    <section className="pl-care-card" aria-label="Quy trình chăm sóc">
      <ol className="pl-phases">
        {PHASES.map(p => {
          const i = PHASES.indexOf(p), cur = PHASES.indexOf(phase);
          return <li key={p} className={`is-${p}${p === phase && stage !== 'that-bai' ? ' is-on' : ''}${i < cur && stage !== 'that-bai' ? ' is-done' : ''}`}><span>{i < cur && stage !== 'that-bai' ? <Check size={14} /> : i + 1}</span><b>{CRM_PHASE[p].label}</b><small>{CRM_PHASE[p].long}</small></li>;
        })}
      </ol>
      <div className="pl-steps" role="group" aria-label="Bước hiện tại">
        {[...CRM_FLOW, 'that-bai' as CrmStage].map(s => (
          <button key={s} type="button" className={`${s === stage ? 'is-on' : ''} is-${CRM_STAGE[s].phase}${s === 'that-bai' ? ' is-lost' : ''}`} aria-pressed={s === stage} disabled={!canWrite || busy} onClick={() => go(s)}>{CRM_STAGE[s].label}</button>
        ))}
      </div>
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
