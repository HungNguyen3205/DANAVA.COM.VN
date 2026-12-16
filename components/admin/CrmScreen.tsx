'use client';
/**
 * Khách hàng → Hồ sơ khách hàng (CRM). Hai trang trong cùng một mục:
 *  - Danh sách (/admin/crm/): ai đang dùng gì, hạn gần nhất, hợp đồng, người phụ trách; lọc nhanh sắp hết hạn / đã hết hạn.
 *  - Chi tiết (/admin/crm/?id=…): thông tin liên hệ, sản phẩm đã mua và thời hạn từng sản phẩm (gia hạn một chạm),
 *    hợp đồng (số, hiệu lực, giá trị, đã thu, file đính kèm riêng tư) và nhật ký chăm sóc.
 * Dữ liệu ở API /api/admin/crm/ (bảng crm_customers). Xem cần quyền leads.read, sửa cần leads.write.
 */
import { ArrowLeft, BellRing, Inbox, Star, CalendarPlus, Download, ExternalLink, FileSignature, Mail, MapPin, Package, Pencil, Phone, Plus, RotateCcw, Send, Trash2, Upload, UserRound, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CRM_CONTRACT_STATUS, CRM_CYCLE, CRM_ITEM_STATE, CRM_KIND, CRM_PRODUCT_HINTS, CRM_SOON_DAYS, CRM_STATE, REMIND_DAYS, addMonths, currentStage, dueReminders, dueText, remindedText, emptyContract, emptyCustomer, emptyItem, formatVnd, itemState, newSubId, renewEnd, summarize, today,
  type CrmContract, type CrmContractStatus, type CrmCustomer, type CrmCycle, type CrmFile, type CrmInput, type CrmItem, type CrmKind, type CrmState
} from '@/lib/crm';
import { LADI_FILE_ACCEPT, LADI_FILE_MAX, LADI_FILES_PER_DOC } from '@/lib/ladi-sites';
import { DEFAULT_BRAND, composeReminder } from '@/lib/crm-remind';
import { GMAIL_HOST, brandOf, type Mailbox, type MailboxInput } from '@/lib/crm-mailbox';
import { csrfToken, timeAgo } from '../adminData';
import { ActionMenu, Button, Card, DataTable, Modal, PageHeader, StatusBadge, ask, type Column } from './kit';
import { Empty, ErrorBox, Loading, SearchBar, matches, useAdminUser, useCan, usePaged, useQueryParam } from './ui';

const API = '/api/admin/crm/';
async function call<T>(method: string, body?: unknown, query = ''): Promise<T> {
  const r = await fetch(API + query, {
    method, cache: 'no-store',
    headers: method === 'GET' ? {} : { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(out.error || (r.status === 403 ? 'Bạn không có quyền thao tác này.' : r.status === 401 ? 'Phiên đăng nhập đã hết hạn.' : 'Không kết nối được máy chủ.'));
    (e as Error & { status?: number }).status = r.status;
    throw e;
  }
  return out as T;
}

const vnDate = (d: string) => (d ? d.split('-').reverse().join('/') : '');
const input = (c: CrmCustomer): CrmInput => {
  const { id: _i, createdAt: _c, updatedAt: _u, updatedBy: _b, ...rest } = c;
  return rest;
};
const fileUrl = (f: CrmFile, download = false) => `${API}files/?id=${f.id}&name=${encodeURIComponent(f.name)}${download ? '&download=1' : ''}`;
const fileSize = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/* ================================================================ Màn hình (danh sách ↔ chi tiết) */
export function CrmScreen() {
  const [id, setId] = useQueryParam('id');
  const [items, setItems] = useState<CrmCustomer[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setError('');
    call<{ items: CrmCustomer[] }>('GET').then(v => setItems(v.items)).catch(e => setError(e.message));
  }, []);
  useEffect(load, [load]);
  const open = useCallback((next: string) => { setId(next, true); window.scrollTo({ top: 0 }); }, [setId]);
  const changed = useCallback((c: CrmCustomer | null, removedId?: string) => {
    setItems(list => {
      if (!list) return list;
      if (removedId) return list.filter(x => x.id !== removedId);
      if (!c) return list;
      return list.some(x => x.id === c.id) ? list.map(x => (x.id === c.id ? c : x)) : [c, ...list];
    });
  }, []);

  if (id) return <CrmDetail key={id} id={id} all={items || []} onBack={() => open('')} onChanged={changed} />;
  return <CrmList items={items} error={error} reload={load} onOpen={open} onChanged={changed} />;
}

/* ================================================================ Trang 1: danh sách khách hàng */
type Row = CrmCustomer & { sum: ReturnType<typeof summarize> };
type Sort = 'due' | 'recent' | 'name';

function CrmList({ items, error, reload, onOpen, onChanged }: { items: CrmCustomer[] | null; error: string; reload: () => void; onOpen: (id: string) => void; onChanged: (c: CrmCustomer) => void }) {
  const canWrite = useCan('leads.write');
  const [search, setSearch] = useState('');
  const [state, setState] = useState<'' | CrmState>('');
  const [owner, setOwner] = useState('');
  const [product, setProduct] = useState('');
  const [sort, setSort] = useState<Sort>('due');
  const [adding, setAdding] = useState(false);
  const [remind, setRemind] = useState(false);
  const due = useMemo(() => dueReminders(items || []), [items]);

  const rows: Row[] = useMemo(() => (items || []).map(c => ({ ...c, sum: summarize(c) })), [items]);
  const counts = useMemo(() => rows.reduce((n, r) => ({ ...n, [r.sum.state]: (n[r.sum.state] || 0) + 1 }), {} as Record<string, number>), [rows]);
  const owners = useMemo(() => [...new Set(rows.map(r => r.owner).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi')), [rows]);
  const products = useMemo(() => [...new Set(rows.flatMap(r => r.items.map(i => i.name)))].sort((a, b) => a.localeCompare(b, 'vi')), [rows]);

  const shown = useMemo(() => {
    const list = rows.filter(r => (!state || r.sum.state === state) && (!owner || r.owner === owner) && (!product || r.items.some(i => i.name === product))
      && matches(search, r.name, r.contact, r.phone, r.email, r.taxCode, r.owner, ...r.items.map(i => `${i.name} ${i.plan}`), ...r.contracts.map(k => `${k.number} ${k.title}`)));
    const due = (r: Row) => r.sum.next?.end || '9999-12-31';
    return list.sort(sort === 'name' ? (a, b) => a.name.localeCompare(b.name, 'vi') : sort === 'recent' ? (a, b) => b.updatedAt - a.updatedAt : (a, b) => due(a).localeCompare(due(b)) || b.updatedAt - a.updatedAt);
  }, [rows, state, owner, product, search, sort]);
  const { slice, pager, reset } = usePaged(shown, 25);
  useEffect(reset, [search, state, owner, product, sort]); // eslint-disable-line react-hooks/exhaustive-deps

  const columns: Column<Row>[] = [
    {
      key: 'name', header: 'Khách hàng', primary: true, cell: r => (
        <div className="crm-who">
          <button type="button" className="crm-link" onClick={() => onOpen(r.id)}>{r.name}</button>
          <small>{[CRM_KIND[r.kind].label, r.contact, r.phone].filter(Boolean).join(' · ')}</small>
        </div>
      )
    },
    {
      key: 'using', header: 'Đang sử dụng', cell: r => r.sum.using.length ? (
        <span className="crm-chips">{r.sum.using.slice(0, 3).map(i => <span key={i.id} className="crm-chip" title={i.plan || i.name}>{i.name}</span>)}{r.sum.using.length > 3 && <span className="crm-chip crm-chip--more">+{r.sum.using.length - 3}</span>}</span>
      ) : <span className="crm-muted">—</span>
    },
    {
      key: 'due', header: 'Hạn gần nhất', cell: r => {
        const n = r.sum.next;
        if (!n) return <span className="crm-muted">{r.sum.using.length ? 'Không thời hạn' : '—'}</span>;
        const s = itemState(n);
        return <div className="crm-due"><b>{vnDate(n.end)}</b><StatusBadge tone={CRM_ITEM_STATE[s].tone}>{dueText(n.end)}</StatusBadge><small>{n.name}</small></div>;
      }
    },
    {
      key: 'contracts', header: 'Hợp đồng', hideOnMobile: true, cell: r => r.contracts.length ? (
        <div className="crm-due"><b>{r.sum.signed} đã ký{r.contracts.length > r.sum.signed ? ` / ${r.contracts.length}` : ''}</b>{r.sum.contractValue > 0 && <small>{formatVnd(r.sum.contractValue)}</small>}{r.sum.owed > 0 && <small className="crm-owed">Còn thu {formatVnd(r.sum.owed)}</small>}</div>
      ) : <span className="crm-muted">Chưa có</span>
    },
    { key: 'owner', header: 'Phụ trách', hideOnMobile: true, cell: r => r.owner || <span className="crm-muted">—</span> },
    { key: 'state', header: 'Trạng thái', cell: r => <StatusBadge tone={CRM_STATE[r.sum.state].tone}>{CRM_STATE[r.sum.state].short}</StatusBadge> }
  ];

  const stat = (key: '' | CrmState, label: string, n: number, mod = '') => (
    <button type="button" className={`ldp-stat${mod ? ' ldp-stat--' + mod : ''}${state === key ? ' is-on' : ''}`} aria-pressed={state === key} onClick={() => setState(state === key && key ? '' : key)}>
      <b>{n}</b>{label}
    </button>
  );

  return (
    <div className="crm">
      {/* Tên mục và mô tả đã có ở đầu trang quản trị (adminNav) → ở đây chỉ còn lọc nhanh + nút thêm */}
      {error ? <ErrorBox retry={reload}>{error}</ErrorBox> : !items ? <Loading /> : (
        <>
          <div className="ldp-top">
          <div className="ldp-stats" role="group" aria-label="Lọc nhanh theo trạng thái">
            {stat('', 'khách hàng', rows.length)}
            {stat('active', 'đang sử dụng', counts.active || 0, 'green')}
            {stat('soon', `sắp hết hạn (≤ ${CRM_SOON_DAYS} ngày)`, counts.soon || 0, 'amber')}
            {stat('expired', 'có sản phẩm hết hạn', counts.expired || 0, counts.expired ? 'red' : '')}
            {stat('none', 'chưa có sản phẩm', counts.none || 0)}
            {(counts.stopped || 0) > 0 && stat('stopped', 'ngừng sử dụng', counts.stopped || 0)}
          </div>
          <div className="ldp-top__actions">
            <Button onClick={() => setRemind(true)}><BellRing size={16} /> Nhắc gia hạn{due.length > 0 && <span className="crm-count">{due.length}</span>}</Button>
            {canWrite && <Button variant="primary" onClick={() => setAdding(true)}><Plus size={16} /> Thêm khách hàng</Button>}
          </div>
          </div>
          <SearchBar value={search} onChange={setSearch} placeholder="Tìm tên, số điện thoại, email, mã số thuế, sản phẩm, số hợp đồng…">
            <select aria-label="Người phụ trách" value={owner} onChange={e => setOwner(e.target.value)}>
              <option value="">Mọi người phụ trách</option>
              {owners.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
            <select aria-label="Sản phẩm" value={product} onChange={e => setProduct(e.target.value)}>
              <option value="">Mọi sản phẩm</option>
              {products.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            <select aria-label="Sắp xếp" value={sort} onChange={e => setSort(e.target.value as Sort)}>
              <option value="due">Hạn gần nhất trước</option>
              <option value="recent">Mới cập nhật</option>
              <option value="name">Tên A → Z</option>
            </select>
          </SearchBar>
          <DataTable rows={slice} columns={columns} rowKey={r => r.id} onRowClick={r => onOpen(r.id)} caption="Danh sách khách hàng"
            empty={rows.length
              ? <Empty title="Không có khách phù hợp">Thử bỏ bớt bộ lọc hoặc tìm bằng từ khác.</Empty>
              : <Empty title="Chưa có khách hàng nào" action={canWrite && <Button variant="primary" onClick={() => setAdding(true)}><Plus size={16} /> Thêm khách hàng đầu tiên</Button>}>Thêm khách, rồi ghi sản phẩm khách mua, hợp đồng và ngày hết hạn.</Empty>} />
          {pager}
        </>
      )}
      {remind && <RemindPanel due={due} canWrite={canWrite} onClose={() => setRemind(false)} onOpen={id => { setRemind(false); onOpen(id); }} onDone={reload} />}
      {adding && <CustomerForm title="Thêm khách hàng" value={emptyCustomer()} owners={owners} onClose={() => setAdding(false)}
        onSave={async v => { const r = await call<{ item: CrmCustomer }>('POST', { item: v }); onChanged(r.item); setAdding(false); onOpen(r.item.id); }} />}
    </div>
  );
}

/* ================================================================ Trang 2: chi tiết một khách hàng */
function CrmDetail({ id, all, onBack, onChanged }: { id: string; all: CrmCustomer[]; onBack: () => void; onChanged: (c: CrmCustomer | null, removedId?: string) => void }) {
  const canWrite = useCan('leads.write');
  const [cur, setCur] = useState<CrmCustomer | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState<{ text: string; bad?: boolean; reload?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [editInfo, setEditInfo] = useState(false);
  const [item, setItem] = useState<CrmItem | null>(null);
  const [contract, setContract] = useState<CrmContract | null>(null);
  const [mailing, setMailing] = useState(false);

  const load = useCallback(() => {
    setError('');
    call<{ item: CrmCustomer }>('GET', undefined, `?id=${encodeURIComponent(id)}`).then(v => { setCur(v.item); onChanged(v.item); }).catch(e => setError(e.message));
  }, [id, onChanged]);
  useEffect(load, [load]);

  /**
   * Lưu cả hồ sơ khách. Trả về true, hoặc câu báo lỗi.
   * quiet = gọi từ hộp thoại: lỗi hiện trong hộp thoại (giữ nguyên dữ liệu đang nhập), trừ lỗi người khác vừa sửa (cần tải lại).
   */
  async function save(next: CrmInput, done: string, quiet = false): Promise<true | string> {
    if (!cur) return 'Chưa tải xong khách hàng.';
    setBusy(true);
    try {
      const r = await call<{ item: CrmCustomer }>('PUT', { id: cur.id, item: next, base: cur.updatedAt });
      setCur(r.item); onChanged(r.item); setMsg({ text: done });
      return true;
    } catch (e) {
      const conflict = (e as Error & { status?: number }).status === 409;
      if (!quiet || conflict) setMsg({ text: (e as Error).message, bad: true, reload: conflict });
      return (e as Error).message;
    } finally { setBusy(false); }
  }
  /** Lưu từ hộp thoại: đóng khi xong, báo lỗi trong hộp thoại nếu hỏng. */
  async function saveFrom(next: CrmInput, done: string, close: () => void) {
    const r = await save(next, done, true);
    if (r !== true) throw Error(r);
    close();
  }

  const owners = useMemo(() => [...new Set(all.map(c => c.owner).filter(Boolean))], [all]);
  const productNames = useMemo(() => [...new Set([...CRM_PRODUCT_HINTS, ...all.flatMap(c => c.items.map(i => i.name))])], [all]);

  if (error) return <div className="crm"><BackButton onBack={onBack} /><ErrorBox retry={load}>{error}</ErrorBox></div>;
  if (!cur) return <div className="crm"><BackButton onBack={onBack} /><Loading /></div>;

  const sum = summarize(cur);
  const base = input(cur);
  const items = [...cur.items].sort((a, b) => Number(a.stopped) - Number(b.stopped) || (a.end || '9999').localeCompare(b.end || '9999'));
  const contractOf = (cid: string) => cur.contracts.find(k => k.id === cid);

  async function removeCustomer() {
    if (!cur || !(await ask(`Xoá khách hàng “${cur.name}”?`, { body: 'Xoá cả sản phẩm, hợp đồng, file đính kèm và nhật ký chăm sóc của khách này. Không khôi phục được.', confirmLabel: 'Xoá khách hàng' }))) return;
    try { await call('DELETE', undefined, `?id=${cur.id}`); onChanged(null, cur.id); onBack(); }
    catch (e) { setMsg({ text: (e as Error).message, bad: true }); }
  }
  async function removeItem(x: CrmItem) {
    if (!(await ask(`Xoá “${x.name}” khỏi danh sách sản phẩm?`, { body: 'Nếu khách chỉ ngừng dùng, chọn “Đánh dấu đã ngừng” để giữ lịch sử.', confirmLabel: 'Xoá' }))) return;
    await save({ ...base, items: base.items.filter(i => i.id !== x.id) }, `Đã xoá ${x.name}.`);
  }
  async function removeContract(k: CrmContract) {
    if (!(await ask(`Xoá hợp đồng ${k.number || k.title}?`, { body: 'File đính kèm của hợp đồng cũng bị xoá. Sản phẩm gắn với hợp đồng này vẫn giữ lại.', confirmLabel: 'Xoá hợp đồng' }))) return;
    await save({ ...base, contracts: base.contracts.filter(c => c.id !== k.id), items: base.items.map(i => (i.contractId === k.id ? { ...i, contractId: '' } : i)) }, 'Đã xoá hợp đồng.');
  }
  const renew = (x: CrmItem) => {
    const end = renewEnd(x);
    return save({ ...base, items: base.items.map(i => (i.id === x.id ? { ...i, end, stopped: false } : i)) }, `Đã gia hạn ${x.name} tới ${vnDate(end)}.`);
  };
  const toggleStop = (x: CrmItem) => save({ ...base, items: base.items.map(i => (i.id === x.id ? { ...i, stopped: !i.stopped } : i)) }, x.stopped ? `${x.name}: đã dùng lại.` : `${x.name}: đã đánh dấu ngừng sử dụng.`);

  return (
    <div className="crm">
      <BackButton onBack={onBack} />
      <PageHeader
        title={<span className="crm-title">{cur.name} <StatusBadge tone={CRM_STATE[sum.state].tone}>{CRM_STATE[sum.state].label}</StatusBadge></span>}
        description={[CRM_KIND[cur.kind].label, cur.contact, cur.owner && `Phụ trách: ${cur.owner}`].filter(Boolean).join(' · ')}
        actions={canWrite && <>
          <Button onClick={() => setEditInfo(true)}><Pencil size={15} /> Sửa thông tin</Button>
          <ActionMenu actions={[{ label: 'Xoá khách hàng', icon: <Trash2 size={15} />, danger: true, onSelect: removeCustomer }]} />
        </>} />
      {msg && (
        <p className={`adm-inline-msg${msg.bad ? ' crm-msg--bad' : ''}`} role={msg.bad ? 'alert' : 'status'}>
          {msg.text} {msg.reload && <Button size="sm" variant="ghost" onClick={() => { setMsg(null); load(); }}><RotateCcw size={14} /> Tải lại</Button>}
        </p>
      )}

      <div className="crm-kpis">
        <div className="crm-kpi"><span>Đang sử dụng</span><b>{sum.using.length} sản phẩm</b><small>{cur.items.length > sum.using.length ? `${cur.items.length} sản phẩm đã mua` : ' '}</small></div>
        <div className={`crm-kpi${sum.next ? ' crm-kpi--' + itemState(sum.next) : ''}`}><span>Hạn gần nhất</span><b>{sum.next ? vnDate(sum.next.end) : '—'}</b><small>{sum.next ? `${sum.next.name} · ${dueText(sum.next.end)}` : 'Chưa có sản phẩm có hạn'}</small></div>
        <div className="crm-kpi"><span>Giá trị hợp đồng</span><b>{formatVnd(sum.contractValue) || '0 đ'}</b><small>{sum.signed} hợp đồng đã ký</small></div>
        <div className={`crm-kpi${sum.owed ? ' crm-kpi--soon' : ''}`}><span>Còn phải thu</span><b>{formatVnd(sum.owed) || '0 đ'}</b><small>Đã thu {formatVnd(sum.paid) || '0 đ'}</small></div>
      </div>

      <div className="crm-layout">
        <div className="crm-main">
          <Card title="Sản phẩm & dịch vụ đã mua" description="Mỗi dòng là một sản phẩm khách đang hoặc đã dùng, kèm ngày hết hạn."
            actions={canWrite && <>
              {cur.items.some(i => i.end && !i.stopped) && <Button size="sm" onClick={() => setMailing(true)} disabled={busy}><Mail size={15} /> Gửi email nhắc</Button>}
              <Button size="sm" variant="primary" onClick={() => setItem(emptyItem())} disabled={busy}><Plus size={15} /> Thêm sản phẩm</Button>
            </>}>
            {!items.length ? <p className="crm-empty"><Package size={18} aria-hidden="true" /> Chưa ghi sản phẩm nào cho khách này.</p> : (
              <ul className="crm-items">
                {items.map(x => {
                  const s = itemState(x);
                  const k = contractOf(x.contractId);
                  return (
                    <li key={x.id} className={`crm-item crm-item--${s}`}>
                      <div className="crm-item__main">
                        <b>{x.name}</b>{x.plan && <span className="crm-item__plan">{x.plan}</span>}
                        <small>
                          {[x.price > 0 && `${formatVnd(x.price)}${CRM_CYCLE[x.cycle].short}`, x.cycle === 'once' ? CRM_CYCLE.once.label : '', k && `HĐ ${k.number || k.title}`].filter(Boolean).join(' · ')}
                        </small>
                        {x.note && <small className="crm-item__note">{x.note}</small>}
                        {remindedText(x) && <small className="crm-item__mail"><Mail size={12} aria-hidden="true" /> {remindedText(x)}</small>}
                      </div>
                      <div className="crm-item__time">
                        <span>{x.start ? vnDate(x.start) : '…'} → <b>{x.end ? vnDate(x.end) : 'không thời hạn'}</b></span>
                        <StatusBadge tone={CRM_ITEM_STATE[s].tone}>{s === 'stopped' ? CRM_ITEM_STATE.stopped.label : x.end ? dueText(x.end) : CRM_ITEM_STATE.forever.label}</StatusBadge>
                      </div>
                      {canWrite && (
                        <div className="crm-item__acts">
                          {x.end && !x.stopped && x.cycle !== 'once' && (
                            <Button size="sm" onClick={() => renew(x)} disabled={busy} title={`Gia hạn tới ${vnDate(renewEnd(x))}`}><CalendarPlus size={14} /> Gia hạn {CRM_CYCLE[x.cycle].short.replace('/', '1 ')}</Button>
                          )}
                          <ActionMenu label={`Thao tác với ${x.name}`} actions={[
                            { label: 'Sửa', icon: <Pencil size={15} />, onSelect: () => setItem(x) },
                            { label: x.stopped ? 'Dùng lại' : 'Đánh dấu đã ngừng', icon: <RotateCcw size={15} />, onSelect: () => { toggleStop(x); } },
                            { label: 'Xoá', icon: <Trash2 size={15} />, danger: true, onSelect: () => { removeItem(x); } }
                          ]} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card title="Hợp đồng" description="Số hợp đồng, thời gian hiệu lực, giá trị, đã thu và bản scan đã ký."
            actions={canWrite && <Button size="sm" variant="primary" onClick={() => setContract(emptyContract())} disabled={busy}><Plus size={15} /> Thêm hợp đồng</Button>}>
            {!cur.contracts.length ? <p className="crm-empty"><FileSignature size={18} aria-hidden="true" /> Chưa có hợp đồng.</p> : (
              <ul className="crm-contracts">
                {cur.contracts.map(k => {
                  const st = CRM_CONTRACT_STATUS[k.status];
                  const ended = k.status === 'signed' && k.end && k.end < today();
                  const linked = cur.items.filter(i => i.contractId === k.id);
                  return (
                    <li key={k.id} className="crm-contract">
                      <div className="crm-contract__head">
                        <div>
                          <b>{k.number ? `HĐ ${k.number}` : k.title}</b>
                          {k.number && k.title && <span>{k.title}</span>}
                        </div>
                        <div className="crm-contract__badges">
                          <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                          {ended && <StatusBadge tone="neutral">Hết hiệu lực</StatusBadge>}
                          {canWrite && <ActionMenu label={`Thao tác với hợp đồng ${k.number || k.title}`} actions={[
                            { label: 'Sửa', icon: <Pencil size={15} />, onSelect: () => setContract(k) },
                            { label: 'Xoá', icon: <Trash2 size={15} />, danger: true, onSelect: () => { removeContract(k); } }
                          ]} />}
                        </div>
                      </div>
                      <dl className="crm-dl crm-dl--grid">
                        <div><dt>Ngày ký</dt><dd>{vnDate(k.signed) || '—'}</dd></div>
                        <div><dt>Hiệu lực</dt><dd>{k.start || k.end ? `${vnDate(k.start) || '…'} → ${vnDate(k.end) || 'không thời hạn'}` : '—'}</dd></div>
                        <div><dt>Giá trị</dt><dd>{formatVnd(k.value) || '—'}</dd></div>
                        <div><dt>Đã thu</dt><dd>{formatVnd(k.paid) || '0 đ'}{k.value > k.paid && <small className="crm-owed"> · còn {formatVnd(k.value - k.paid)}</small>}</dd></div>
                      </dl>
                      {linked.length > 0 && <p className="crm-contract__items">Gồm: {linked.map(i => i.name + (i.plan ? ` (${i.plan})` : '')).join(', ')}</p>}
                      {k.note && <p className="crm-contract__note">{k.note}</p>}
                      {(k.files.length > 0 || k.link) && (
                        <ul className="ldp-filelist">
                          {k.files.map(f => (
                            <li key={f.id}>
                              <span className="ldp-filelist__ext">{(f.name.split('.').pop() || '').toUpperCase().slice(0, 4)}</span>
                              <a href={fileUrl(f)} target="_blank" rel="noopener" className="ldp-filelist__name" title={f.name}>{f.name}</a>
                              <small>{fileSize(f.size)}</small>
                              <a className="ldp-copy" href={fileUrl(f, true)} aria-label={`Tải ${f.name}`} title="Tải về"><Download size={15} /></a>
                            </li>
                          ))}
                          {k.link && <li><span className="ldp-filelist__ext">LINK</span><a href={k.link} target="_blank" rel="noopener noreferrer" className="ldp-filelist__name">{k.link}</a><ExternalLink size={15} aria-hidden="true" /></li>}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <aside className="crm-side">
          <Card title="Thông tin liên hệ" actions={canWrite && <Button size="sm" variant="ghost" onClick={() => setEditInfo(true)} aria-label="Sửa thông tin liên hệ"><Pencil size={14} /></Button>}>
            <dl className="crm-dl">
              {cur.contact && <div><dt><UserRound size={14} aria-hidden="true" /> Người liên hệ</dt><dd>{cur.contact}</dd></div>}
              <div><dt><Phone size={14} aria-hidden="true" /> Điện thoại</dt><dd>{cur.phone ? <a href={`tel:${cur.phone.replace(/[^\d+]/g, '')}`}>{cur.phone}</a> : '—'}</dd></div>
              <div><dt><Mail size={14} aria-hidden="true" /> Email</dt><dd>{cur.email ? <a href={`mailto:${cur.email}`}>{cur.email}</a> : '—'}
                {cur.noRemind ? <small className="crm-hint">Đã tắt email nhắc gia hạn tự động</small> : !cur.email && cur.items.some(i => i.end && !i.stopped) ? <small className="crm-hint crm-hint--warn">Thêm email để khách được nhắc gia hạn tự động</small> : null}</dd></div>
              <SenderRow mailbox={cur.mailbox} />
              {cur.address && <div><dt><MapPin size={14} aria-hidden="true" /> Địa chỉ</dt><dd>{cur.address}</dd></div>}
              {cur.taxCode && <div><dt>Mã số thuế</dt><dd>{cur.taxCode}</dd></div>}
              <div><dt>Người phụ trách</dt><dd>{cur.owner || '—'}</dd></div>
              {cur.source && <div><dt>Nguồn khách</dt><dd>{cur.source}</dd></div>}
              {cur.note && <div><dt>Ghi chú</dt><dd className="crm-pre">{cur.note}</dd></div>}
            </dl>
            <p className="crm-meta">Thêm ngày {new Date(cur.createdAt).toLocaleDateString('vi-VN')} · Sửa {timeAgo(cur.updatedAt)}{cur.updatedBy ? ` bởi ${cur.updatedBy}` : ''}</p>
          </Card>
          <NotesCard customer={cur} canWrite={canWrite} busy={busy} onSave={save} />
        </aside>
      </div>

      {editInfo && <CustomerForm title="Sửa thông tin khách hàng" value={base} owners={owners} onClose={() => setEditInfo(false)}
        onSave={v => saveFrom({ ...v, items: base.items, contracts: base.contracts, notes: base.notes }, 'Đã lưu thông tin khách hàng.', () => setEditInfo(false))} />}
      {item && <ItemForm value={item} isNew={!cur.items.some(i => i.id === item.id)} contracts={cur.contracts} products={productNames} onClose={() => setItem(null)}
        onSave={v => {
          const exists = base.items.some(i => i.id === v.id);
          return saveFrom({ ...base, items: exists ? base.items.map(i => (i.id === v.id ? v : i)) : [...base.items, v] }, exists ? `Đã lưu ${v.name}.` : `Đã thêm ${v.name}.`, () => setItem(null));
        }} />}
      {mailing && <SendReminder customer={cur} onClose={() => setMailing(false)} onSent={(c, text) => { setCur(c); onChanged(c); setMsg({ text }); setMailing(false); }}
        onFailed={c => { if (c) { setCur(c); onChanged(c); } }} />}
      {contract && <ContractForm value={contract} isNew={!cur.contracts.some(k => k.id === contract.id)} items={cur.items} onClose={() => setContract(null)}
        onSave={(v, linkIds) => {
          const exists = base.contracts.some(k => k.id === v.id);
          const items = base.items.map(i => (linkIds.includes(i.id) ? { ...i, contractId: v.id } : i.contractId === v.id ? { ...i, contractId: '' } : i));
          return saveFrom({ ...base, items, contracts: exists ? base.contracts.map(k => (k.id === v.id ? v : k)) : [...base.contracts, v] }, exists ? 'Đã lưu hợp đồng.' : 'Đã thêm hợp đồng.', () => setContract(null));
        }} />}
    </div>
  );
}

function BackButton({ onBack }: { onBack: () => void }) {
  return <div className="crm-back"><Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={15} /> Danh sách khách hàng</Button></div>;
}

/* ================================================================ Nhật ký chăm sóc */
function NotesCard({ customer, canWrite, busy, onSave }: { customer: CrmCustomer; canWrite: boolean; busy: boolean; onSave: (next: CrmInput, done: string) => Promise<true | string> }) {
  const user = useAdminUser();
  const [text, setText] = useState('');
  const notes = [...customer.notes].sort((a, b) => b.at - a.at);
  const base = input(customer);
  async function add() {
    const t = text.trim();
    if (!t) return;
    if (await onSave({ ...base, notes: [{ id: newSubId('nt'), at: Date.now(), by: user.name, text: t }, ...base.notes] }, 'Đã thêm ghi chú.') === true) setText('');
  }
  async function remove(id: string) {
    if (!(await ask('Xoá ghi chú này?', { confirmLabel: 'Xoá' }))) return;
    await onSave({ ...base, notes: base.notes.filter(n => n.id !== id) }, 'Đã xoá ghi chú.');
  }
  return (
    <Card title="Nhật ký chăm sóc" description="Gọi điện, gặp khách, báo giá, nhắc gia hạn…">
      {canWrite && (
        <div className="crm-note-add">
          <textarea rows={3} value={text} maxLength={2000} placeholder="Ví dụ: Đã gọi nhắc gia hạn, khách hẹn chuyển khoản thứ Sáu." aria-label="Ghi chú mới"
            onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); add(); } }} />
          <Button size="sm" variant="primary" onClick={add} disabled={!text.trim()} loading={busy && !!text.trim()}><Send size={14} /> Thêm ghi chú</Button>
        </div>
      )}
      {!notes.length ? <p className="crm-empty">Chưa có ghi chú.</p> : (
        <ol className="crm-notes">
          {notes.map(n => (
            <li key={n.id}>
              <p className="crm-pre">{n.text}</p>
              <small>{n.by || 'Không rõ'} · <time dateTime={new Date(n.at).toISOString()} title={new Date(n.at).toLocaleString('vi-VN')}>{timeAgo(n.at)}</time></small>
              {canWrite && <button type="button" className="ldp-copy crm-note__x" aria-label="Xoá ghi chú" title="Xoá ghi chú" onClick={() => remove(n.id)}><X size={14} /></button>}
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

/* ================================================================ Hộp thoại */
function Field({ label, children, wide, hint }: { label: string; children: ReactNode; wide?: boolean; hint?: string }) {
  return <label className={`ldp-field${wide ? ' ldp-field--wide' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
function MoneyInput({ value, onChange, label }: { value: number; onChange: (n: number) => void; label?: string }) {
  return (
    <span className="ldp-money">
      <input inputMode="numeric" aria-label={label} value={value ? value.toLocaleString('vi-VN') : ''} placeholder="0"
        onChange={e => { const n = Number(e.target.value.replace(/\D/g, '').slice(0, 13)); onChange(Number.isFinite(n) ? n : 0); }} />
      <span>đ</span>
    </span>
  );
}

/** Khung hộp thoại có nút Lưu: hiện lỗi máy chủ ngay trong hộp thoại, giữ nguyên dữ liệu đang nhập. */
function FormModal({ title, onClose, onSave, children, saveLabel = 'Lưu', size = 'md' }: { title: string; onClose: () => void; onSave: () => Promise<void>; children: ReactNode; saveLabel?: string; size?: 'md' | 'lg' }) {
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  async function submit() {
    setSaving(true); setErr('');
    try { await onSave(); }
    catch (e) { setErr((e as Error).message); }
    finally { setSaving(false); }
  }
  return (
    <Modal open onOpenChange={o => { if (!o && !saving) onClose(); }} title={title} size={size}
      footer={<>{err && <span className="crm-form-err" role="alert">{err}</span>}<Button onClick={onClose} disabled={saving}>Huỷ</Button><Button variant="primary" onClick={submit} loading={saving}>{saveLabel}</Button></>}>
      <form className="ldp-form" onSubmit={e => { e.preventDefault(); submit(); }}>{children}<button type="submit" hidden /></form>
    </Modal>
  );
}

function CustomerForm({ title, value, owners, onClose, onSave }: { title: string; value: CrmInput; owners: string[]; onClose: () => void; onSave: (v: CrmInput) => Promise<void> }) {
  const [v, setV] = useState(value);
  const set = (p: Partial<CrmInput>) => setV(x => ({ ...x, ...p }));
  const user = useAdminUser();
  return (
    <FormModal title={title} onClose={onClose} onSave={() => { if (!v.name.trim()) throw Error('Nhập tên khách hàng.'); return onSave(v); }} saveLabel={value.name ? 'Lưu' : 'Thêm khách hàng'}>
      <Field label="Loại khách">
        <select value={v.kind} onChange={e => set({ kind: e.target.value as CrmKind })}>
          {(Object.keys(CRM_KIND) as CrmKind[]).map(k => <option key={k} value={k}>{CRM_KIND[k].label}</option>)}
        </select>
      </Field>
      <Field label={v.kind === 'company' ? 'Tên doanh nghiệp *' : 'Họ tên khách hàng *'}><input value={v.name} maxLength={160} onChange={e => set({ name: e.target.value })} autoFocus /></Field>
      <Field label={v.kind === 'company' ? 'Người liên hệ' : 'Chức vụ / nơi làm việc'}><input value={v.contact} maxLength={120} onChange={e => set({ contact: e.target.value })} /></Field>
      <Field label="Số điện thoại"><input type="tel" value={v.phone} maxLength={40} onChange={e => set({ phone: e.target.value })} /></Field>
      <Field label="Email"><input type="email" value={v.email} maxLength={160} onChange={e => set({ email: e.target.value })} /></Field>
      <Field label="Mã số thuế"><input inputMode="numeric" value={v.taxCode} maxLength={20} onChange={e => set({ taxCode: e.target.value })} /></Field>
      <Field label="Địa chỉ" wide><input value={v.address} maxLength={300} onChange={e => set({ address: e.target.value })} /></Field>
      <Field label="Người phụ trách (DANAVA)">
        <input value={v.owner} maxLength={80} list="crm-owners" placeholder={user.name} onChange={e => set({ owner: e.target.value })} />
        <datalist id="crm-owners">{[...new Set([user.name, ...owners])].map(o => <option key={o} value={o} />)}</datalist>
      </Field>
      <Field label="Nguồn khách"><input value={v.source} maxLength={80} list="crm-sources" placeholder="Website, giới thiệu, Facebook…" onChange={e => set({ source: e.target.value })} />
        <datalist id="crm-sources">{['Website', 'Giới thiệu', 'Facebook', 'Zalo', 'Google', 'Sự kiện', 'Khách cũ'].map(o => <option key={o} value={o} />)}</datalist>
      </Field>
      <Field label="Ghi chú" wide><textarea rows={3} value={v.note} maxLength={2000} onChange={e => set({ note: e.target.value })} /></Field>
      <MailboxSelect value={v.mailbox} onChange={mailbox => set({ mailbox })} />
      <label className="crm-check ldp-field--wide"><input type="checkbox" checked={v.noRemind} onChange={e => set({ noRemind: e.target.checked })} /> Không tự gửi email nhắc gia hạn cho khách này</label>
    </FormModal>
  );
}

function ItemForm({ value, isNew, contracts, products, onClose, onSave }: { value: CrmItem; isNew: boolean; contracts: CrmContract[]; products: string[]; onClose: () => void; onSave: (v: CrmItem) => Promise<void> }) {
  const [v, setV] = useState(value);
  const set = (p: Partial<CrmItem>) => setV(x => ({ ...x, ...p }));
  const quick = (months: number) => set({ end: addMonths(v.start || today(), months) });
  return (
    <FormModal title={isNew ? 'Thêm sản phẩm / dịch vụ' : `Sửa ${value.name}`} onClose={onClose} saveLabel={isNew ? 'Thêm sản phẩm' : 'Lưu'}
      onSave={() => { if (!v.name.trim()) throw Error('Nhập tên sản phẩm / dịch vụ.'); if (v.start && v.end && v.end < v.start) throw Error('Ngày hết hạn phải sau ngày bắt đầu.'); return onSave(v); }}>
      <Field label="Sản phẩm / dịch vụ *">
        <input value={v.name} maxLength={120} list="crm-products" onChange={e => set({ name: e.target.value })} autoFocus placeholder="DANAVA Studio, Website, Tên miền…" />
        <datalist id="crm-products">{products.map(p => <option key={p} value={p} />)}</datalist>
      </Field>
      <Field label="Gói / chi tiết" hint="Ví dụ: Gói Pro 3 chi nhánh, tên miền abc.vn"><input value={v.plan} maxLength={160} onChange={e => set({ plan: e.target.value })} /></Field>
      <Field label="Cách tính tiền">
        <select value={v.cycle} onChange={e => set({ cycle: e.target.value as CrmCycle })}>
          {(Object.keys(CRM_CYCLE) as CrmCycle[]).map(c => <option key={c} value={c}>{CRM_CYCLE[c].label}</option>)}
        </select>
      </Field>
      <Field label={v.cycle === 'once' ? 'Giá' : `Giá ${CRM_CYCLE[v.cycle].short.replace('/', 'mỗi ')}`}><MoneyInput value={v.price} onChange={price => set({ price })} label="Giá" /></Field>
      <Field label="Ngày bắt đầu"><input type="date" value={v.start} onChange={e => set({ start: e.target.value })} /></Field>
      <Field label="Ngày hết hạn" hint="Để trống nếu không có thời hạn">
        <input type="date" value={v.end} min={v.start || undefined} onChange={e => set({ end: e.target.value })} />
        <span className="crm-quick">
          {[[1, '+1 tháng'], [3, '+3 tháng'], [6, '+6 tháng'], [12, '+1 năm'], [24, '+2 năm']].map(([m, l]) => <button key={m} type="button" onClick={() => quick(m as number)}>{l}</button>)}
          {v.end && <button type="button" onClick={() => set({ end: '' })}>Không thời hạn</button>}
        </span>
      </Field>
      <Field label="Thuộc hợp đồng" wide>
        <select value={v.contractId} onChange={e => set({ contractId: e.target.value })}>
          <option value="">Chưa gắn hợp đồng</option>
          {contracts.map(k => <option key={k.id} value={k.id}>{k.number ? `HĐ ${k.number}` : k.title}{k.number && k.title ? ` — ${k.title}` : ''}</option>)}
        </select>
      </Field>
      <Field label="Ghi chú" wide><textarea rows={2} value={v.note} maxLength={1000} onChange={e => set({ note: e.target.value })} /></Field>
      <label className="crm-check ldp-field--wide"><input type="checkbox" checked={v.stopped} onChange={e => set({ stopped: e.target.checked })} /> Khách đã ngừng dùng / không gia hạn</label>
    </FormModal>
  );
}

function ContractForm({ value, isNew, items, onClose, onSave }: { value: CrmContract; isNew: boolean; items: CrmItem[]; onClose: () => void; onSave: (v: CrmContract, linkIds: string[]) => Promise<void> }) {
  const [v, setV] = useState(value);
  const [links, setLinks] = useState(() => items.filter(i => i.contractId === value.id).map(i => i.id));
  const set = (p: Partial<CrmContract>) => setV(x => ({ ...x, ...p }));
  return (
    <FormModal title={isNew ? 'Thêm hợp đồng' : `Sửa hợp đồng ${value.number || value.title}`} size="lg" onClose={onClose} saveLabel={isNew ? 'Thêm hợp đồng' : 'Lưu'}
      onSave={() => {
        if (!v.number.trim() && !v.title.trim()) throw Error('Nhập số hợp đồng hoặc tên hợp đồng.');
        if (v.start && v.end && v.end < v.start) throw Error('Ngày kết thúc phải sau ngày bắt đầu.');
        return onSave(v, links);
      }}>
      <Field label="Số hợp đồng"><input value={v.number} maxLength={60} onChange={e => set({ number: e.target.value })} autoFocus placeholder="01/2026/HĐ-DANAVA" /></Field>
      <Field label="Tên hợp đồng"><input value={v.title} maxLength={160} onChange={e => set({ title: e.target.value })} placeholder="Cung cấp phần mềm DANAVA Studio" /></Field>
      <Field label="Trạng thái">
        <select value={v.status} onChange={e => set({ status: e.target.value as CrmContractStatus })}>
          {(Object.keys(CRM_CONTRACT_STATUS) as CrmContractStatus[]).map(s => <option key={s} value={s}>{CRM_CONTRACT_STATUS[s].label}</option>)}
        </select>
      </Field>
      <Field label="Ngày ký"><input type="date" value={v.signed} onChange={e => set({ signed: e.target.value })} /></Field>
      <Field label="Hiệu lực từ ngày"><input type="date" value={v.start} onChange={e => set({ start: e.target.value })} /></Field>
      <Field label="Đến ngày" hint="Để trống nếu không có thời hạn">
        <input type="date" value={v.end} min={v.start || undefined} onChange={e => set({ end: e.target.value })} />
        <span className="crm-quick">{[[6, '+6 tháng'], [12, '+1 năm'], [24, '+2 năm'], [36, '+3 năm']].map(([m, l]) => <button key={m} type="button" onClick={() => set({ end: addMonths(v.start || today(), m as number) })}>{l}</button>)}</span>
      </Field>
      <Field label="Giá trị hợp đồng"><MoneyInput value={v.value} onChange={value => set({ value })} label="Giá trị hợp đồng" /></Field>
      <Field label="Đã thu"><MoneyInput value={v.paid} onChange={paid => set({ paid })} label="Đã thu" /></Field>
      {items.length > 0 && (
        <fieldset className="ldp-field ldp-field--wide crm-links">
          <legend>Sản phẩm trong hợp đồng</legend>
          {items.map(i => (
            <label key={i.id} className="crm-check">
              <input type="checkbox" checked={links.includes(i.id)} onChange={e => setLinks(l => (e.target.checked ? [...l, i.id] : l.filter(x => x !== i.id)))} />
              {i.name}{i.plan ? ` (${i.plan})` : ''}{i.end ? ` · hết hạn ${vnDate(i.end)}` : ''}
            </label>
          ))}
        </fieldset>
      )}
      <Field label="Link hợp đồng (Google Drive…)" wide><input type="url" value={v.link} maxLength={500} placeholder="https://drive.google.com/…" onChange={e => set({ link: e.target.value })} /></Field>
      <div className="ldp-field ldp-field--wide"><span>File hợp đồng (bản scan đã ký, phụ lục…)</span><FileDrop files={v.files} onChange={files => set({ files })} /></div>
      <Field label="Ghi chú" wide><textarea rows={2} value={v.note} maxLength={1000} onChange={e => set({ note: e.target.value })} /></Field>
    </FormModal>
  );
}

async function uploadFile(file: File): Promise<CrmFile> {
  if (file.size > LADI_FILE_MAX) throw new Error(`"${file.name}" lớn hơn 15 MB.`);
  const r = await fetch(API + 'files/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', 'x-csrf-token': await csrfToken(), 'x-file-name': encodeURIComponent(file.name) },
    body: file
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`"${file.name}": ${out.error || (r.status === 413 ? 'File tối đa 15 MB.' : 'Không tải lên được.')}`);
  return out.file as CrmFile;
}

/** Kéo thả hoặc bấm chọn file hợp đồng: tải lên ngay (riêng tư), lưu khi bấm Lưu hợp đồng. */
function FileDrop({ files, onChange }: { files: CrmFile[]; onChange: (f: CrmFile[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0), [err, setErr] = useState(''), [over, setOver] = useState(false);
  const latest = useRef(files);
  latest.current = files;
  const add = async (list: FileList | null) => {
    if (!list?.length) return;
    const room = LADI_FILES_PER_DOC - latest.current.length;
    const picked = [...list].slice(0, Math.max(0, room));
    setErr(list.length > room ? `Mỗi hợp đồng tối đa ${LADI_FILES_PER_DOC} file.` : '');
    for (const f of picked) {
      setBusy(b => b + 1);
      try { const up = await uploadFile(f); latest.current = [...latest.current, up]; onChange(latest.current); }
      catch (e) { setErr(e instanceof Error ? e.message : 'Không tải lên được.'); }
      setBusy(b => b - 1);
    }
  };
  return (
    <div className="ldp-files">
      <div className={`ldp-drop${over ? ' is-over' : ''}`} role="button" tabIndex={0}
        onClick={() => ref.current?.click()} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ref.current?.click(); } }}
        onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
        <Upload size={20} aria-hidden="true" />
        <b>{busy ? `Đang tải lên ${busy} file…` : 'Kéo thả file hợp đồng vào đây'}</b>
        <small>hoặc bấm để chọn · PDF, Word, Excel, ảnh, ZIP · tối đa 15 MB/file · chỉ người đăng nhập admin mở được</small>
        <input ref={ref} type="file" multiple accept={LADI_FILE_ACCEPT} hidden onChange={e => { add(e.target.files); e.target.value = ''; }} />
      </div>
      {err && <p className="crm-form-err" role="alert">{err}</p>}
      {files.length > 0 && (
        <ul className="ldp-filelist">
          {files.map(f => (
            <li key={f.id}>
              <span className="ldp-filelist__ext">{(f.name.split('.').pop() || '').toUpperCase().slice(0, 4)}</span>
              <a href={fileUrl(f)} target="_blank" rel="noopener" className="ldp-filelist__name" title={f.name}>{f.name}</a>
              <small>{fileSize(f.size)}</small>
              <button type="button" className="ldp-copy" aria-label={`Gỡ ${f.name}`} title="Gỡ file" onClick={() => onChange(files.filter(y => y.id !== f.id))}><X size={15} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ================================================================ Nhắc gia hạn qua email */
type RemindInfo = { ready: boolean; env: { from: string; replyTo: string } | null; mailboxes: Mailbox[]; canStore: boolean; bcc: boolean; days: number[]; lastRun: { at: number; by: string; summary: { sent: number; failed: number; noEmail: number; errors?: string[] } } | null };
type RunResult = { sent: { name: string; email: string; items: string[] }[]; failed: { name: string; error: string }[]; noEmail: string[] };

async function remindCall<T>(method: string, body?: unknown): Promise<T> {
  const r = await fetch(API + 'remind/', {
    method, cache: 'no-store',
    headers: method === 'GET' ? {} : { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(out.error || 'Không kết nối được máy chủ.') as Error & { data?: unknown }; e.data = out; throw e; }
  return out as T;
}

/** Ô "Nhắc gia hạn" ở trang danh sách: trạng thái hộp thư gửi, lần chạy gần nhất, khách sẽ được nhắc, gửi ngay, gửi thử. */
function RemindPanel({ due, canWrite, onClose, onOpen, onDone }: { due: ReturnType<typeof dueReminders>; canWrite: boolean; onClose: () => void; onOpen: (id: string) => void; onDone: () => void }) {
  const user = useAdminUser();
  const [info, setInfo] = useState<RemindInfo | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const [result, setResult] = useState<RunResult | null>(null);
  const [testTo, setTestTo] = useState('');
  const [testMsg, setTestMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [testBox, setTestBox] = useState('');
  const [boxes, setBoxes] = useState(false);
  const canManage = useCan('system.manage');
  const shared = useSenders();
  useEffect(() => { if (shared.info) setInfo(shared.info); else if (shared.error) setErr(shared.error); }, [shared]);
  const withEmail = due.filter(d => d.customer.email);
  const noEmail = due.filter(d => !d.customer.email);

  async function run() {
    if (!(await ask(`Gửi email nhắc gia hạn cho ${withEmail.length} khách ngay bây giờ?`, { body: 'Mỗi mốc nhắc chỉ gửi một lần, nên hệ thống sẽ không gửi lại cho những khách này ở lần chạy tự động hôm nay.', confirmLabel: 'Gửi ngay' }))) return;
    setBusy('run'); setErr('');
    try { setResult(await remindCall<RunResult>('POST', { action: 'run' })); onDone(); refreshSenders(); }
    catch (e) { setErr((e as Error).message); }
    finally { setBusy(''); }
  }
  async function test() {
    setBusy('test'); setTestMsg(null);
    try { await remindCall('POST', { action: 'test', to: testTo.trim(), mailbox: testBox }); setTestMsg({ ok: true, text: `Đã gửi email thử tới ${testTo.trim()}. Kiểm tra hộp thư (cả mục Spam).` }); }
    catch (e) { setTestMsg({ ok: false, text: (e as Error).message }); }
    finally { setBusy(''); }
  }

  return (
    <Modal open onOpenChange={o => { if (!o && !busy) onClose(); }} title="Nhắc gia hạn qua email" size="lg"
      description={`Hệ thống tự gửi email cho khách trước ngày hết hạn ${REMIND_DAYS.join(', ')} ngày (mỗi mốc một lần, gộp các sản phẩm của cùng một khách). Gia hạn xong thì các mốc tính lại từ đầu. Mỗi lần gửi được ghi vào nhật ký chăm sóc của khách.`}
      footer={<Button onClick={onClose} disabled={!!busy}>Đóng</Button>}>
      <div className="crm-remind">
        {!info ? (err ? <p className="crm-form-err" role="alert">{err}</p> : <Loading />) : (
          <>
            <section className={`crm-remind__status${info.ready ? '' : ' is-off'}`}>
              {info.ready ? <>
                <b>Hộp thư gửi mặc định: {senderLabel(info, '')}</b>
                <span>{[info.mailboxes.length ? `${info.mailboxes.length} hộp thư Gmail` : '', info.env?.replyTo && !info.mailboxes.some(m => m.isDefault) && `Khách trả lời về ${info.env.replyTo}`, info.bcc && 'Có gửi bản sao ẩn cho nhân viên'].filter(Boolean).join(' · ') || 'Khách trả lời sẽ về chính hộp thư gửi.'}</span>
                <span>{info.lastRun ? `Lần chạy gần nhất: ${new Date(info.lastRun.at).toLocaleString('vi-VN')} · ${info.lastRun.by} · đã gửi ${info.lastRun.summary.sent}${info.lastRun.summary.failed ? `, lỗi ${info.lastRun.summary.failed}` : ''}` : 'Chưa chạy lần nào.'}</span>
                {!!info.lastRun?.summary.errors?.length && <span className="crm-form-err">Lỗi gần nhất: {info.lastRun.summary.errors[0]}</span>}
              </> : <>
                <b>Chưa có hộp thư gửi email</b>
                <span>Bấm “Hộp thư gửi” để thêm Gmail (dùng Mật khẩu ứng dụng của Google). Hoặc dùng hộp thư tên miền cPanel qua các biến <code>DANAVA_SMTP_*</code>, xem docs/BAN-GIAO.md mục 5.</span>
              </>}
              {(canManage || info.mailboxes.length > 0) && <span><Button size="sm" onClick={() => setBoxes(true)}><Inbox size={14} /> Hộp thư gửi ({info.mailboxes.length})</Button></span>}
            </section>

            <section>
              <h4 className="crm-remind__h">Sẽ được nhắc ở lần chạy tới ({withEmail.length} khách)</h4>
              {!due.length ? <p className="crm-empty">Hiện chưa có khách nào tới mốc nhắc.</p> : (
                <ul className="crm-remind__list">
                  {due.map(d => (
                    <li key={d.customer.id}>
                      <button type="button" className="crm-link" onClick={() => onOpen(d.customer.id)}>{d.customer.name}</button>
                      <small>{d.customer.email ? `${d.customer.email} · gửi từ ${senderLabel(info, d.customer.mailbox, true)}` : <span className="crm-hint--warn">Chưa có email: không gửi được</span>}</small>
                      <span>{d.items.map(i => `${i.name} · ${dueText(i.end)}`).join(' · ')}</span>
                    </li>
                  ))}
                </ul>
              )}
              {noEmail.length > 0 && <p className="crm-hint crm-hint--warn">{noEmail.length} khách chưa có email. Mở khách → Sửa thông tin để thêm email.</p>}
            </section>

            {result && (
              <section className="crm-remind__result" role="status">
                <b>Đã gửi {result.sent.length} email{result.failed.length ? `, lỗi ${result.failed.length}` : ''}.</b>
                {result.failed.map(f => <span key={f.name} className="crm-form-err">{f.name}: {f.error}</span>)}
              </section>
            )}

            {canWrite && info.ready && (
              <section className="crm-remind__actions">
                <Button variant="primary" onClick={run} loading={busy === 'run'} disabled={!withEmail.length || !!busy}><Send size={15} /> Gửi ngay cho {withEmail.length} khách</Button>
                <form className="crm-remind__test" onSubmit={e => { e.preventDefault(); if (testTo.trim()) test(); }}>
                  {info.mailboxes.length > 0 && (
                    <select aria-label="Gửi thử từ hộp thư" value={testBox} onChange={e => setTestBox(e.target.value)}>
                      <option value="">{`Mặc định: ${senderLabel(info, '', true)}`}</option>
                      {info.mailboxes.map(m => <option key={m.id} value={m.id}>{m.name} · {m.email}</option>)}
                    </select>
                  )}
                  <input type="email" value={testTo} placeholder={`Email nhận thử, ví dụ ${user.name ? 'email của bạn' : 'ban@danava.vn'}`} aria-label="Email nhận thử" onChange={e => setTestTo(e.target.value)} />
                  <Button type="submit" loading={busy === 'test'} disabled={!testTo.trim() || !!busy}>Gửi thử</Button>
                </form>
                {testMsg && <p className={testMsg.ok ? 'crm-hint' : 'crm-form-err'} role="status">{testMsg.text}</p>}
              </section>
            )}
          </>
        )}
      </div>
      {boxes && info && <MailboxManager info={info} canManage={canManage} onClose={() => setBoxes(false)} />}
    </Modal>
  );
}

/** Gửi tay email nhắc cho một khách: chọn sản phẩm, xem trước nội dung rồi gửi. */
function SendReminder({ customer, onClose, onSent, onFailed }: { customer: CrmCustomer; onClose: () => void; onSent: (c: CrmCustomer, text: string) => void; onFailed: (c?: CrmCustomer) => void }) {
  const candidates = customer.items.filter(i => i.end && !i.stopped).sort((a, b) => a.end.localeCompare(b.end));
  const [picked, setPicked] = useState<string[]>(() => {
    const near = candidates.filter(i => currentStage(i) !== null).map(i => i.id);
    return near.length ? near : candidates.slice(0, 1).map(i => i.id);
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const chosen = candidates.filter(i => picked.includes(i.id));
  const { info } = useSenders();
  const box = senderBox(info, customer.mailbox);
  const mail = chosen.length ? composeReminder(customer, chosen, Date.now(), box ? brandOf(box) : DEFAULT_BRAND) : null;
  async function send() {
    setBusy(true); setErr('');
    try {
      const r = await remindCall<{ item: CrmCustomer }>('POST', { action: 'send', id: customer.id, items: picked });
      onSent(r.item, `Đã gửi email nhắc gia hạn tới ${customer.email}.`);
    } catch (e) {
      setErr((e as Error).message);
      onFailed((e as Error & { data?: { item?: CrmCustomer } }).data?.item);
    } finally { setBusy(false); }
  }
  return (
    <Modal open onOpenChange={o => { if (!o && !busy) onClose(); }} title="Gửi email nhắc gia hạn" size="lg"
      description={customer.email ? `Gửi từ ${info ? senderLabel(info, customer.mailbox) : '…'} tới ${customer.email}. Nội dung bên dưới là đúng những gì khách nhận được.` : undefined}
      footer={<>{err && <span className="crm-form-err" role="alert">{err}</span>}<Button onClick={onClose} disabled={busy}>Huỷ</Button>
        <Button variant="primary" onClick={send} loading={busy} disabled={!customer.email || !chosen.length}><Send size={15} /> Gửi email</Button></>}>
      {!customer.email ? <p className="crm-form-err">Khách chưa có email. Đóng hộp thoại này, bấm “Sửa thông tin” để thêm email.</p> : (
        <div className="crm-remind">
          <fieldset className="crm-links">
            <legend>Nhắc cho sản phẩm</legend>
            {candidates.map(i => (
              <label key={i.id} className="crm-check">
                <input type="checkbox" checked={picked.includes(i.id)} onChange={e => setPicked(p => (e.target.checked ? [...p, i.id] : p.filter(x => x !== i.id)))} />
                {i.name}{i.plan ? ` (${i.plan})` : ''} · {dueText(i.end)}{remindedText(i) ? ` · ${remindedText(i).toLowerCase()}` : ''}
              </label>
            ))}
          </fieldset>
          {mail && (
            <div className="crm-mail-preview">
              <p><span>Tiêu đề</span><b>{mail.subject}</b></p>
              <pre>{mail.text}</pre>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ================================================================ Hộp thư gửi (nhiều Gmail, mỗi đơn vị một hộp thư) */
// Một bản dùng chung cho cả trang: danh sách hộp thư (không có mật khẩu) + hộp thư cPanel mặc định
let sendersState: { info: RemindInfo | null; error: string } = { info: null, error: '' };
let sendersLoading: Promise<void> | null = null;
const sendersListeners = new Set<() => void>();
function refreshSenders() {
  sendersLoading = remindCall<RemindInfo>('GET')
    .then(info => { sendersState = { info, error: '' }; })
    .catch(e => { sendersState = { info: sendersState.info, error: (e as Error).message }; })
    .finally(() => { sendersLoading = null; sendersListeners.forEach(f => f()); });
  return sendersLoading;
}
function useSenders() {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick(n => n + 1);
    sendersListeners.add(f);
    if (!sendersState.info && !sendersLoading) refreshSenders();
    return () => { sendersListeners.delete(f); };
  }, []);
  return sendersState;
}

/** Hộp thư dùng để gửi cho khách chọn `id` ('' = hộp thư mặc định; null = hộp thư cPanel / đã bị xoá). */
function senderBox(info: RemindInfo | null, id: string): Mailbox | null {
  if (!info) return null;
  return (id ? info.mailboxes.find(m => m.id === id) : info.mailboxes.find(m => m.isDefault)) || null;
}
function senderLabel(info: RemindInfo, id: string, short = false): string {
  const box = senderBox(info, id);
  if (box) return short ? box.name : `${box.name} <${box.email}>`;
  if (id) return 'hộp thư đã bị xoá';
  return info.env ? info.env.from : 'chưa có hộp thư';
}

function SenderRow({ mailbox }: { mailbox: string }) {
  const { info } = useSenders();
  if (!info || (!info.mailboxes.length && !mailbox)) return null;
  const box = senderBox(info, mailbox);
  return (
    <div><dt><Send size={14} aria-hidden="true" /> Gửi nhắc từ</dt>
      <dd>{senderLabel(info, mailbox, true)}{!mailbox && <small className="crm-hint">Hộp thư mặc định</small>}
        {mailbox && !box && <small className="crm-hint crm-hint--warn">Hộp thư đã bị xoá: chọn lại trong “Sửa thông tin”</small>}
        {box && !box.ok && <small className="crm-hint crm-hint--warn">Hộp thư cần nhập lại mật khẩu ứng dụng</small>}</dd></div>
  );
}

function MailboxSelect({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { info } = useSenders();
  if (!info || (!info.mailboxes.length && !value)) return null;
  const missing = value && !info.mailboxes.some(m => m.id === value);
  return (
    <Field label="Gửi email nhắc gia hạn từ" wide hint="Email nhắc gia hạn ký tên đơn vị, hotline và email liên hệ của hộp thư này.">
      <select value={value} onChange={e => onChange(e.target.value)}>
        <option value="">{`Hộp thư mặc định (${senderLabel(info, '')})`}</option>
        {info.mailboxes.map(m => <option key={m.id} value={m.id}>{m.name} · {m.email}</option>)}
        {missing && <option value={value}>(Hộp thư đã bị xoá)</option>}
      </select>
    </Field>
  );
}

async function boxCall<T>(method: string, body?: unknown, query = ''): Promise<T> {
  const r = await fetch(API + 'mailboxes/' + query, {
    method, cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(out.error || (r.status === 403 ? 'Chỉ quản trị hệ thống được thêm / sửa hộp thư gửi.' : 'Không kết nối được máy chủ.'));
  return out as T;
}

const emptyBox = (): MailboxInput => ({ name: '', email: '', host: GMAIL_HOST, port: 465, phone: '', replyTo: '', isDefault: false });

function MailboxManager({ info, canManage, onClose }: { info: RemindInfo; canManage: boolean; onClose: () => void }) {
  const [edit, setEdit] = useState<{ id: string; value: MailboxInput } | null>(null);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const boxes = useSenders().info?.mailboxes || info.mailboxes;
  async function remove(m: Mailbox) {
    if (!(await ask(`Xoá hộp thư ${m.email}?`, { body: 'Mật khẩu ứng dụng đã lưu cũng bị xoá. Nên thu hồi mật khẩu ứng dụng này trong tài khoản Google.', confirmLabel: 'Xoá' }))) return;
    try { await boxCall('DELETE', undefined, `?id=${m.id}`); await refreshSenders(); setMsg({ text: `Đã xoá ${m.email}.` }); }
    catch (e) { setMsg({ text: (e as Error).message, bad: true }); }
  }
  async function makeDefault(m: Mailbox) {
    const { id, ok: _o, updatedAt: _u, updatedBy: _b, ...value } = m;
    try { await boxCall('PUT', { id, item: { ...value, isDefault: true }, pass: '' }); await refreshSenders(); setMsg({ text: `${m.name} là hộp thư mặc định.` }); }
    catch (e) { setMsg({ text: (e as Error).message, bad: true }); }
  }
  return (
    <Modal open onOpenChange={o => { if (!o) onClose(); }} title="Hộp thư gửi email" size="lg"
      description="Mỗi đơn vị (ví dụ từng nhà xe) một hộp thư Gmail. Email nhắc gia hạn gửi từ hộp thư của đơn vị, ký tên và hotline của đơn vị đó. Khách chưa chọn hộp thư sẽ gửi từ hộp thư mặc định."
      footer={<>{canManage && <Button variant="primary" onClick={() => setEdit({ id: '', value: { ...emptyBox(), isDefault: !boxes.length && !info.env } })}><Plus size={15} /> Thêm hộp thư</Button>}<Button onClick={onClose}>Đóng</Button></>}>
      <div className="crm-remind">
        {!info.canStore && canManage && <p className="crm-form-err">Máy chủ chưa có khoá mã hoá mật khẩu. Thêm biến <code>DANAVA_MAIL_KEY</code> (chuỗi ngẫu nhiên ≥ 16 ký tự) trong cPanel → Setup Node.js App rồi RESTART.</p>}
        {msg && <p className={msg.bad ? 'crm-form-err' : 'crm-hint'} role="status">{msg.text}</p>}
        {info.env && <p className="crm-hint">Hộp thư cPanel: {info.env.from}{boxes.some(m => m.isDefault) ? '' : ' (đang là mặc định)'}</p>}
        {!boxes.length ? <p className="crm-empty">Chưa có hộp thư Gmail nào.</p> : (
          <ul className="crm-boxes">
            {boxes.map(m => (
              <li key={m.id}>
                <div>
                  <b>{m.name}{m.isDefault && <span className="crm-chip"><Star size={11} aria-hidden="true" /> Mặc định</span>}</b>
                  <small>{m.email}{m.host !== GMAIL_HOST ? ` · ${m.host}:${m.port}` : ''}{m.phone ? ` · Hotline ${m.phone}` : ''}{m.replyTo ? ` · Trả lời về ${m.replyTo}` : ''}</small>
                  {!m.ok && <small className="crm-hint--warn">Cần nhập lại mật khẩu ứng dụng (khoá mã hoá trên máy chủ đã đổi)</small>}
                </div>
                {canManage && (
                  <ActionMenu label={`Thao tác với ${m.email}`} actions={[
                    { label: 'Sửa', icon: <Pencil size={14} />, onSelect: () => { const { id, ok: _o, updatedAt: _u, updatedBy: _b, ...value } = m; setEdit({ id, value }); } },
                    { label: 'Đặt làm mặc định', icon: <Star size={14} />, hidden: m.isDefault, onSelect: () => { makeDefault(m); } },
                    { label: 'Xoá', icon: <Trash2 size={14} />, danger: true, onSelect: () => { remove(m); } }
                  ]} />
                )}
              </li>
            ))}
          </ul>
        )}
        {!canManage && <p className="crm-hint">Chỉ quản trị hệ thống được thêm, sửa hoặc xoá hộp thư gửi.</p>}
      </div>
      {edit && <MailboxForm id={edit.id} value={edit.value} onClose={() => setEdit(null)}
        onSaved={m => { setEdit(null); setMsg({ text: edit.id ? `Đã lưu ${m.email}.` : `Đã thêm ${m.email}. Nên bấm “Gửi thử” trong ô Nhắc gia hạn để kiểm tra.` }); refreshSenders(); }} />}
    </Modal>
  );
}

function MailboxForm({ id, value, onClose, onSaved }: { id: string; value: MailboxInput; onClose: () => void; onSaved: (m: Mailbox) => void }) {
  const [v, setV] = useState(value);
  const [pass, setPass] = useState('');
  const [other, setOther] = useState(value.host !== GMAIL_HOST);
  const set = (p: Partial<MailboxInput>) => setV(x => ({ ...x, ...p }));
  return (
    <FormModal title={id ? 'Sửa hộp thư gửi' : 'Thêm hộp thư Gmail'} saveLabel={id ? 'Lưu' : 'Thêm hộp thư'} onClose={onClose}
      onSave={async () => {
        const item = other ? v : { ...v, host: GMAIL_HOST, port: 465 };
        const r = await boxCall<{ item: Mailbox }>(id ? 'PUT' : 'POST', { id: id || undefined, item, pass });
        onSaved(r.item);
      }}>
      <Field label="Tên đơn vị *" wide hint="Hiện ở tên người gửi và chữ ký email, ví dụ: Nhà xe Phương Nam."><input value={v.name} maxLength={80} onChange={e => set({ name: e.target.value })} autoFocus /></Field>
      <Field label="Địa chỉ Gmail *"><input type="email" value={v.email} maxLength={160} placeholder="nhaxe@gmail.com" onChange={e => set({ email: e.target.value })} /></Field>
      <Field label={id ? 'Mật khẩu ứng dụng (để trống = giữ nguyên)' : 'Mật khẩu ứng dụng *'} hint="16 chữ cái Google cấp, không phải mật khẩu Gmail.">
        <input type="password" value={pass} maxLength={200} autoComplete="new-password" placeholder="xxxx xxxx xxxx xxxx" onChange={e => setPass(e.target.value)} />
      </Field>
      <Field label="Hotline ghi trong email"><input type="tel" value={v.phone} maxLength={40} onChange={e => set({ phone: e.target.value })} /></Field>
      <Field label="Email nhận khi khách trả lời" hint="Để trống = về chính hộp thư Gmail này."><input type="email" value={v.replyTo} maxLength={160} onChange={e => set({ replyTo: e.target.value })} /></Field>
      <label className="crm-check ldp-field--wide"><input type="checkbox" checked={v.isDefault} onChange={e => set({ isDefault: e.target.checked })} /> Hộp thư mặc định (cho khách chưa chọn hộp thư)</label>
      <label className="crm-check ldp-field--wide"><input type="checkbox" checked={other} onChange={e => { setOther(e.target.checked); if (!e.target.checked) set({ host: GMAIL_HOST, port: 465 }); }} /> Không phải Gmail (nhập máy chủ SMTP riêng)</label>
      {other && <>
        <Field label="Máy chủ SMTP"><input value={v.host} maxLength={120} placeholder="mail.tenmien.vn" onChange={e => set({ host: e.target.value })} /></Field>
        <Field label="Cổng"><select value={v.port} onChange={e => set({ port: Number(e.target.value) })}><option value={465}>465 (SSL)</option><option value={587}>587 (STARTTLS)</option></select></Field>
      </>}
      <div className="crm-hint ldp-field--wide">
        Cách lấy mật khẩu ứng dụng: đăng nhập Gmail → bật <b>Xác minh 2 bước</b> → mở <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer">myaccount.google.com/apppasswords <ExternalLink size={12} aria-hidden="true" /></a> → đặt tên “DANAVA CRM” → sao chép 16 chữ cái. Mật khẩu được mã hoá khi lưu và không hiện lại.
      </div>
    </FormModal>
  );
}
