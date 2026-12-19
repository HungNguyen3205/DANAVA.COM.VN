'use client';
/**
 * Khách hàng → Khách hàng mới: kanban 6 cột (Mới → Đã liên hệ → Hẹn demo → Dùng thử → Đã chốt / Không thành).
 *  - Khách gửi biểu mẫu trên website tự vào cột "Mới" (lib/crm-db.ts upsertFromLead); thêm tay bằng nút hoặc dấu + ở đầu cột.
 *  - Kéo thả hoặc chọn bước trên thẻ để chuyển cột; bấm thẻ để sửa nhanh; thẻ chưa ai phụ trách có nút "Nhận chăm sóc".
 * Khách chỉ vào Hồ sơ khách hàng khi sang cột "Đã chốt" (lib/crm.ts → isCustomer()).
 * Dùng chung bảng crm_customers và API /api/admin/crm/ với Hồ sơ khách hàng. Cột của khách: lib/crm.ts → boardOf().
 */
import Link from 'next/link';
import { CalendarClock, Check, ChevronDown, Ellipsis, Flame, Globe, Hand, Package, Pencil, Phone, Plus, Search, Snowflake, Sun, Trash2, UserPlus, UserRound } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { useCallback, useEffect, useMemo, useState, type DragEvent } from 'react';
import { CRM_BOARD, CRM_HEAT, CRM_PRODUCT_HINTS, CRM_STAGE, WEBSITE_AUTHOR, boardOf, daysTo, emptyCustomer, formatVnd, today, type CrmCustomer, type CrmHeat, type CrmInput, type CrmStage } from '@/lib/crm';
import { csrfToken } from '../adminData';
import { customerInput, moveTo, putCustomer } from './CrmPipeline';
import { Field, FormModal, MoneyInput } from './CrmScreen';
import { Button, ask } from './kit';
import { ErrorBox, Loading, matches, useAdminUser, useCan } from './ui';

const API = '/api/admin/crm/';
async function api<T>(method: string, query = '', body?: unknown): Promise<T> {
  const r = await fetch(API + query, {
    method, cache: 'no-store',
    headers: method === 'GET' ? {} : { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(v.error || (r.status === 403 ? 'Bạn không có quyền thao tác này.' : 'Không kết nối được máy chủ.'));
  return v as T;
}

const HEAT_ICON: Record<CrmHeat, typeof Flame> = { nong: Flame, am: Sun, lanh: Snowflake };
const HEATS = Object.keys(CRM_HEAT) as CrmHeat[];
const initials = (name: string) => {
  const w = name.trim().split(/[\s.]+/).filter(Boolean);
  return ((w.length > 1 ? w[w.length - 2].charAt(0) : '') + (w.pop() || '?').charAt(0)).toUpperCase();
};
/** Mỗi khách một màu ảnh đại diện cố định theo tên */
const hue = (s: string) => [...s].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 6000, 7) % 6;
const vnDate = (d: string) => d.split('-').reverse().join('/');
/** Ngày liên hệ lại viết gọn cho thẻ: "Hôm nay", "Ngày mai", "Trễ 2 ngày" hoặc ngày/tháng */
function followText(d: string) {
  const n = daysTo(d);
  if (n === null) return vnDate(d);
  if (n < 0) return `Trễ ${-n} ngày`;
  return n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : d.slice(0, 4) === today().slice(0, 4) ? vnDate(d).slice(0, 5) : vnDate(d);
}
/** Ghi chú của nhân viên; chưa có thì lấy lời nhắn gần nhất khách gửi từ website */
const summary = (c: CrmCustomer) => c.note || [...c.notes].filter(n => n.by === WEBSITE_AUTHOR).sort((a, b) => b.at - a.at)[0]?.text.split('\n').slice(1).join(' ').trim() || '';

export function CrmNewCustomers() {
  const canWrite = useCan('leads.write');
  const user = useAdminUser();
  const [items, setItems] = useState<CrmCustomer[] | null>(null);
  const [error, setError] = useState('');
  const [err, setErr] = useState('');
  const [won, setWon] = useState<CrmCustomer | null>(null);
  const [q, setQ] = useState('');
  const [heat, setHeat] = useState<'' | CrmHeat>('');
  const [mine, setMine] = useState(false);
  const [drag, setDrag] = useState('');
  const [over, setOver] = useState<CrmStage | ''>('');
  const [busy, setBusy] = useState('');
  const [form, setForm] = useState<{ stage: CrmStage; customer?: CrmCustomer } | null>(null);

  const load = useCallback(() => {
    setError('');
    api<{ items: CrmCustomer[] }>('GET').then(v => setItems(v.items)).catch(e => setError(e.message));
  }, []);
  useEffect(load, [load]);
  const changed = (c: CrmCustomer) => setItems(list => (list?.some(x => x.id === c.id) ? list.map(x => (x.id === c.id ? c : x)) : [c, ...(list || [])]));

  const board = useMemo(() => (items || []).filter(c => boardOf(c)), [items]);
  const by = useMemo(() => {
    const m = new Map<CrmStage, CrmCustomer[]>(CRM_BOARD.map(s => [s, []]));
    for (const c of board) {
      if (heat && c.heat !== heat) continue;
      if (mine && c.owner !== user.name) continue;
      if (!matches(q, c.name, c.contact, c.phone, c.email, c.owner, c.interest, summary(c))) continue;
      m.get(boardOf(c)!)!.push(c);
    }
    for (const list of m.values()) list.sort((a, b) => (b.stageAt || b.createdAt) - (a.stageAt || a.createdAt));
    return m;
  }, [board, q, heat, mine, user.name]);

  async function save(c: CrmCustomer, next: CrmInput) {
    if (!canWrite || busy) return;
    setBusy(c.id); setErr(''); setWon(null);
    try {
      const saved = await putCustomer(c, next);
      changed(saved);
      if (boardOf(saved) === 'chot' && boardOf(c) !== 'chot') setWon(saved);
    } catch (e) { setErr(`${c.name}: ${(e as Error).message}`); }
    setBusy('');
  }
  const move = (c: CrmCustomer, s: CrmStage) => { if (boardOf(c) !== s) save(c, moveTo(c, s)); };
  const drop = (s: CrmStage) => (e: DragEvent) => {
    e.preventDefault(); setOver('');
    const c = board.find(x => x.id === (e.dataTransfer.getData('text/plain') || drag));
    setDrag('');
    if (c) move(c, s);
  };
  async function remove(c: CrmCustomer) {
    if (!(await ask(`Xoá khách “${c.name}”?`, { body: 'Xoá cả hồ sơ, file đính kèm và nhật ký chăm sóc của khách này. Không khôi phục được. Khách không chốt thì nên chuyển sang cột Không thành.', confirmLabel: 'Xoá' }))) return;
    setBusy(c.id); setErr('');
    try { await api('DELETE', `?id=${c.id}`); setItems(l => (l || []).filter(x => x.id !== c.id)); } catch (e) { setErr(`${c.name}: ${(e as Error).message}`); }
    setBusy('');
  }

  const card = (c: CrmCustomer, s: CrmStage) => {
    const H = c.heat ? HEAT_ICON[c.heat] : null;
    const open = s !== 'chot' && s !== 'that-bai';
    const due = !!c.followUp && open ? (c.followUp < today() ? 'is-late' : c.followUp === today() ? 'is-today' : '') : '';
    const text = summary(c);
    return (
      <article key={c.id} className={`nk-card${busy === c.id ? ' is-busy' : ''}${drag === c.id ? ' is-drag' : ''}`} draggable={canWrite}
        onDragStart={e => { e.dataTransfer.setData('text/plain', c.id); e.dataTransfer.effectAllowed = 'move'; setDrag(c.id); }} onDragEnd={() => { setDrag(''); setOver(''); }}>
        <div className="nk-card__top">
          <button type="button" className="nk-card__open" onClick={() => setForm({ stage: s, customer: c })} title="Xem và sửa nhanh">
            <span className={`nk-ava nk-ava--${hue(c.name)}`} aria-hidden="true">{initials(c.name)}</span>
            <span className="nk-card__who"><b title={c.name}>{c.name}</b>{c.contact && <small>{c.contact}</small>}</span>
          </button>
          {canWrite && <DropdownMenu.Root modal={false}>
            <DropdownMenu.Trigger className="nk-more" disabled={!!busy} aria-label={`Thao tác với ${c.name}`}><Ellipsis size={17} aria-hidden="true" /></DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content className="ax-menu fm-menu nk-menu" align="end" sideOffset={4} collisionPadding={12}>
                <DropdownMenu.Item className="fm-item" onSelect={() => setForm({ stage: s, customer: c })}><Pencil size={15} aria-hidden="true" /><span>Sửa thông tin</span></DropdownMenu.Item>
                <DropdownMenu.Item className="fm-item is-danger" onSelect={() => remove(c)}><Trash2 size={15} aria-hidden="true" /><span>Xoá khách</span></DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>}
        </div>
        {(H || c.expected > 0 || c.interest || c.source === 'Website') && <div className="nk-tags">
          {H && <span className={`nk-heat is-${c.heat}`}><H size={12} aria-hidden="true" />{CRM_HEAT[c.heat as CrmHeat]}</span>}
          {c.expected > 0 && <span className="is-money">{formatVnd(c.expected)}</span>}
          {c.interest && <span className="is-item">{c.interest}</span>}
          {c.source === 'Website' && <span className="is-web"><Globe size={11} aria-hidden="true" />Từ website</span>}
        </div>}
        {text && <p className="nk-note">{text}</p>}
        {c.phone && <a className="nk-phone" href={`tel:${c.phone.replace(/[^\d+]/g, '')}`} draggable={false} title="Bấm để gọi"><i aria-hidden="true"><Phone size={13} /></i>{c.phone}</a>}
        {(c.owner || c.followUp) && <div className="nk-meta">
          {c.owner && <span className="nk-owner" title={`Phụ trách: ${c.owner}`}><UserRound size={13} aria-hidden="true" /><span>{c.owner}</span></span>}
          {c.followUp && <span className={`nk-due ${due}`} title={`Liên hệ lại ngày ${vnDate(c.followUp)}`}><CalendarClock size={13} aria-hidden="true" />{open ? followText(c.followUp) : vnDate(c.followUp)}</span>}
        </div>}
        {canWrite && !c.owner && <button type="button" className="nk-take" disabled={!!busy} onClick={() => save(c, { ...customerInput(c), owner: user.name })}><Hand size={14} aria-hidden="true" /> Nhận chăm sóc</button>}
        {canWrite && <DropdownMenu.Root modal={false}>
          <DropdownMenu.Trigger className="nk-stage" disabled={!!busy} aria-label={`Bước của ${c.name}: ${CRM_STAGE[s].label}. Bấm để chuyển bước`}>
            <i aria-hidden="true" /><span>{CRM_STAGE[s].label}</span><ChevronDown size={15} aria-hidden="true" />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className="ax-menu fm-menu nk-menu" align="start" sideOffset={6} collisionPadding={12}>
              <DropdownMenu.RadioGroup value={s} onValueChange={v => move(c, v as CrmStage)} aria-label="Chuyển bước">
                {CRM_BOARD.map(x => (
                  <DropdownMenu.RadioItem key={x} value={x} textValue={CRM_STAGE[x].label} className="fm-item">
                    <i className={`nk-dot is-${x}`} aria-hidden="true" /><span>{CRM_STAGE[x].label}</span>
                    <DropdownMenu.ItemIndicator className="fm-item__check"><Check size={16} aria-hidden="true" /></DropdownMenu.ItemIndicator>
                  </DropdownMenu.RadioItem>
                ))}
              </DropdownMenu.RadioGroup>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>}
      </article>
    );
  };

  if (error) return <ErrorBox retry={load}>{error}</ErrorBox>;
  if (!items) return <Loading />;
  return (
    <div className="nk">
      <div className="nk-bar">
        <label className="nk-search"><Search size={16} aria-hidden="true" /><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm tên, SĐT, nhu cầu…" aria-label="Tìm khách hàng mới" /></label>
        <div className="nk-filter" role="group" aria-label="Lọc khách">
          <HeatButtons value={heat} onChange={setHeat} />
          <button type="button" className={`nk-mine${mine ? ' is-on' : ''}`} aria-pressed={mine} onClick={() => setMine(m => !m)}><UserRound size={14} aria-hidden="true" />Của tôi</button>
        </div>
        {canWrite && <Button variant="primary" className="nk-add" onClick={() => setForm({ stage: 'moi' })}><UserPlus size={16} /> Thêm khách mới</Button>}
      </div>
      {err && <p className="crm-form-err" role="alert">{err}</p>}
      {won && <p className="crm-flash" role="status"><span>{won.name} đã chốt và được đưa vào Hồ sơ khách hàng. <Link className="crm-link" href={`/admin/crm/?id=${won.id}`}>Mở hồ sơ để thêm dịch vụ, hợp đồng</Link></span></p>}
      <div className="nk-board">
        {CRM_BOARD.map(s => {
          const list = by.get(s)!, sum = list.reduce((n, c) => n + c.expected, 0);
          return (
            <section key={s} className={`nk-col is-${s}${over === s ? ' is-over' : ''}`} aria-label={CRM_STAGE[s].label}
              onDragOver={e => { if (canWrite) { e.preventDefault(); setOver(s); } }}
              onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(o => (o === s ? '' : o)); }} onDrop={drop(s)}>
              <header className="nk-col__head">
                <b>{CRM_STAGE[s].label}</b><em>{list.length}</em>
                {canWrite && <button type="button" aria-label={`Thêm khách vào cột ${CRM_STAGE[s].label}`} title="Thêm khách vào cột này" onClick={() => setForm({ stage: s })}><Plus size={15} /></button>}
                {sum > 0 && <strong>{formatVnd(sum)}</strong>}
              </header>
              <div className="nk-col__body">
                {list.map(c => card(c, s))}
                {!list.length && <p className="nk-empty">{q || heat || mine ? 'Không có khách khớp bộ lọc' : canWrite ? 'Kéo khách vào đây' : 'Trống'}</p>}
              </div>
            </section>
          );
        })}
      </div>
      {form && <NewCustomerForm {...form} owner={user.name} canWrite={canWrite} onClose={() => setForm(null)} onSaved={c => { changed(c); setForm(null); }} />}
    </div>
  );
}

function HeatButtons({ value, onChange }: { value: CrmHeat | ''; onChange: (h: CrmHeat | '') => void }) {
  return <>{HEATS.map(h => { const I = HEAT_ICON[h]; return <button key={h} type="button" className={`nk-heat is-${h}${value === h ? ' is-on' : ''}`} aria-pressed={value === h} onClick={() => onChange(value === h ? '' : h)}><I size={14} aria-hidden="true" />{CRM_HEAT[h]}</button>; })}</>;
}

function NewCustomerForm({ stage, customer, owner, canWrite, onClose, onSaved }: { stage: CrmStage; customer?: CrmCustomer; owner: string; canWrite: boolean; onClose: () => void; onSaved: (c: CrmCustomer) => void }) {
  const [v, setV] = useState<CrmInput>(() => (customer ? customerInput(customer) : { ...emptyCustomer(), kind: 'person', owner, stage, stageAt: Date.now() }));
  const set = (p: Partial<CrmInput>) => setV(x => ({ ...x, ...p }));
  return (
    <FormModal title={customer ? customer.name : `Thêm khách mới · ${CRM_STAGE[stage].label}`} saveLabel={customer ? 'Lưu' : 'Thêm khách'} onClose={onClose}
      onSave={async () => {
        if (!canWrite) throw Error('Bạn chỉ có quyền xem khách hàng.');
        if (!v.name.trim()) throw Error('Nhập tên khách hàng.');
        onSaved(customer ? await putCustomer(customer, v) : (await api<{ item: CrmCustomer }>('POST', '', { item: v })).item);
      }}>
      <Field label="Tên khách hàng *"><span className="crm-ifield"><UserRound size={16} aria-hidden /><input value={v.name} maxLength={160} onChange={e => set({ name: e.target.value })} autoFocus={!customer} /></span></Field>
      <Field label="Số điện thoại"><span className="crm-ifield"><Phone size={16} aria-hidden /><input type="tel" inputMode="tel" value={v.phone} maxLength={40} placeholder="09xx xxx xxx" onChange={e => set({ phone: e.target.value })} /></span></Field>
      <Field label="Cơ sở / người liên hệ"><input value={v.contact} maxLength={120} placeholder="Yoga For You" onChange={e => set({ contact: e.target.value })} /></Field>
      <Field label="Quan tâm"><span className="crm-ifield"><Package size={16} aria-hidden /><input value={v.interest} maxLength={120} list="nk-interest" placeholder="DANAVA Studio, Website…" onChange={e => set({ interest: e.target.value })} /></span>
        <datalist id="nk-interest">{CRM_PRODUCT_HINTS.map(o => <option key={o} value={o} />)}</datalist></Field>
      <div className="ldp-field ldp-field--wide"><span>Mức quan tâm</span>
        <div className="nk-filter" role="group" aria-label="Mức quan tâm"><HeatButtons value={v.heat} onChange={h => set({ heat: h })} /></div>
      </div>
      <Field label="Giá trị dự kiến"><MoneyInput value={v.expected} label="Giá trị dự kiến" onChange={expected => set({ expected })} /></Field>
      <Field label="Ngày liên hệ lại"><input type="date" value={v.followUp} onChange={e => set({ followUp: e.target.value })} /></Field>
      <Field label="Người phụ trách" wide><input value={v.owner} maxLength={80} onChange={e => set({ owner: e.target.value })} /></Field>
      <Field label="Nhu cầu, ghi chú" wide><textarea rows={3} value={v.note} maxLength={2000} onChange={e => set({ note: e.target.value })} /></Field>
      {customer && <p className="crm-hint ldp-field--wide"><Link className="crm-link" href={`/admin/crm/?id=${customer.id}`}>Mở hồ sơ đầy đủ (dịch vụ, hợp đồng, hoá đơn, nhật ký)</Link></p>}
    </FormModal>
  );
}
