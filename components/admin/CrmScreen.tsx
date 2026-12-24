'use client';
/**
 * Khách hàng → Hồ sơ khách hàng (CRM). Hai trang trong cùng một mục:
 *  - Danh sách (/admin/crm/): ai đang dùng gì, hạn gần nhất, hợp đồng, người phụ trách; lọc nhanh sắp hết hạn / đã hết hạn.
 *  - Chi tiết (/admin/crm/?id=…): thông tin liên hệ, sản phẩm đã mua và thời hạn từng sản phẩm (gia hạn một chạm),
 *    hợp đồng (số, hiệu lực, giá trị, đã thu, file đính kèm riêng tư) và nhật ký chăm sóc.
 * Dữ liệu ở API /api/admin/crm/ (bảng crm_customers). Xem cần quyền leads.read, sửa cần leads.write.
 */
import Link from 'next/link';
import { Activity, AlertTriangle, KeyRound, ArrowLeft, Building2, Hash, IdCard, NotebookPen, BellRing, CalendarDays, FolderOpen, Inbox, Link2, Search, ChevronDown, FileSpreadsheet, Sparkles, Star, UserPlus, Users, XCircle, CalendarPlus, Download, ExternalLink, FileSignature, Receipt, Mail, MapPin, Package, Pencil, Phone, Plus, RotateCcw, Send, Trash2, Upload, UserRound, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  CRM_CONTRACT_STATUS, CRM_CYCLE, CRM_ITEM_STATE, CRM_KIND, CRM_LIMITS, CRM_PRODUCT_HINTS, CRM_SOON_DAYS, CRM_STATE, REMIND_DAYS, addMonths, currentStage, daysTo, dueReminders, dueText, remindedText, emptyCustomer, emptyItem, formatVnd, itemState, newSubId, renewEnd, summarize, billing, today, CRM_STAGE, isCustomer, stageOf,
  type CrmContract, type CrmContractStatus, type CrmCustomer, type CrmCycle, type CrmFile, type CrmInput, type CrmItem, type CrmKind, type CrmState
} from '@/lib/crm';
import { LADI_FILE_ACCEPT, LADI_FILE_MAX, LADI_FILES_PER_DOC, normalizeUrl } from '@/lib/ladi-sites';
import { DEFAULT_BRAND, composeReminder } from '@/lib/crm-remind';
import { GMAIL_HOST, brandOf, type Mailbox, type MailboxInput } from '@/lib/crm-mailbox';
import { csrfToken, timeAgo } from '../adminData';
import { ContractsBoard, InvoicesBoard } from './CrmBilling';
import { CareCard } from './CrmPipeline';
import { FilterDate, FilterSelect } from './FilterMenu';
import { ActionMenu, Button, Card, Modal, StatusBadge, ask } from './kit';
import { Empty, ErrorBox, Loading, matches, useAdminUser, useCan, usePaged, useQueryParam } from './ui';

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
/** Chữ đầu của tên gọi (từ cuối, bỏ Mr./Chị…): "Mr.Lâm" → L, "Nguyễn Văn Đức" → Đ */
const initialOf = (name: string) => (name.trim().split(/[\s.]+/).filter(Boolean).pop() || '?').charAt(0).toUpperCase();
/** Phần thời gian đã dùng (0–100) từ ngày bắt đầu tới ngày hết hạn */
const usedPct = (start: string, end: string) => { const a = daysTo(start), b = daysTo(end); if (a === null || b === null) return null; const all = b - a; if (all <= 0) return 100; return Math.max(0, Math.min(100, Math.round((-a / all) * 100))); };
/** Chữ hiển thị cho link: bỏ https://, www. và dấu / cuối, cắt gọn */
const linkText = (u: string) => { const s = u.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''); return s.length > 42 ? s.slice(0, 40) + '…' : s; };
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
  // Khách vừa bấm "Chưa có SĐT" → mở chi tiết và mở luôn form sửa thông tin để điền số
  const [editId, setEditId] = useState('');
  const open = useCallback((next: string, edit = false) => { setEditId(edit ? next : ''); setId(next, true); window.scrollTo({ top: 0 }); }, [setId]);
  const changed = useCallback((c: CrmCustomer | null, removedId?: string) => {
    setItems(list => {
      if (!list) return list;
      if (removedId) return list.filter(x => x.id !== removedId);
      if (!c) return list;
      return list.some(x => x.id === c.id) ? list.map(x => (x.id === c.id ? c : x)) : [c, ...list];
    });
  }, []);

  if (id) return <CrmDetail key={id} id={id} all={items || []} startEdit={editId === id} onBack={() => open('')} onChanged={changed} />;
  return <CrmList items={items} error={error} reload={load} onOpen={open} onChanged={changed} />;
}

/* ================================================================ Trang 1: danh sách khách hàng */
type Row = CrmCustomer & { sum: ReturnType<typeof summarize>; code: string; added: string };
type Sort = 'due' | 'recent' | 'name';
type DateRange = '' | 'today' | 'yesterday' | 'week' | 'lastWeek' | 'month' | 'lastMonth' | 'custom';
type Kpi = '' | 'active' | 'soon' | 'expired' | 'new';

/** Mã khách ngắn để đọc / tìm (không phải mã nội bộ đầy đủ). */
const codeOf = (id: string) => 'KH' + id.slice(4, 10).toUpperCase();
const addDays = (date: string, n: number) => { const t = new Date(date + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
/** Khoảng ngày [từ, đến] theo giờ Việt Nam; tuần bắt đầu thứ Hai. */
function rangeOf(r: DateRange, from: string, to: string): [string, string] | null {
  const t = today();
  const dow = (new Date(t + 'T00:00:00Z').getUTCDay() + 6) % 7;
  const month = t.slice(0, 8) + '01';
  switch (r) {
    case 'today': return [t, t];
    case 'yesterday': return [addDays(t, -1), addDays(t, -1)];
    case 'week': return [addDays(t, -dow), t];
    case 'lastWeek': return [addDays(t, -dow - 7), addDays(t, -dow - 1)];
    case 'month': return [month, t];
    case 'lastMonth': return [addMonths(month, -1), addDays(month, -1)];
    case 'custom': return from || to ? [from || '0000-01-01', to || '9999-12-31'] : null;
    default: return null;
  }
}
const DATE_CHIPS: [Exclude<DateRange, '' | 'custom'>, string][] = [['today', 'Hôm nay'], ['yesterday', 'Hôm qua'], ['week', 'Tuần này'], ['lastWeek', 'Tuần trước'], ['month', 'Tháng này'], ['lastMonth', 'Tháng trước']];
const STATE_TONE: Record<CrmState, 'green' | 'amber' | 'red' | 'gray' | 'blue'> = { active: 'green', soon: 'amber', expired: 'red', none: 'blue', stopped: 'gray' };
const STATE_TEXT: Record<CrmState, string> = { active: 'Đang sử dụng', soon: 'Sắp hết hạn', expired: 'Đã hết hạn', none: 'Chưa có dịch vụ', stopped: 'Ngừng sử dụng' };

function CrmList({ items, error, reload, onOpen, onChanged }: { items: CrmCustomer[] | null; error: string; reload: () => void; onOpen: (id: string, edit?: boolean) => void; onChanged: (c: CrmCustomer | null, removedId?: string) => void }) {
  const canWrite = useCan('leads.write');
  const [search, setSearch] = useState('');
  const [state, setState] = useState<'' | CrmState>('');
  const [kpi, setKpi] = useState<Kpi>('');
  const [service, setService] = useState('');
  const [owner, setOwner] = useState('');
  const [sort, setSort] = useState<Sort>('due');
  const [range, setRange] = useState<DateRange>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [remind, setRemind] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const due = useMemo(() => dueReminders(items || []), [items]);

  const rows: Row[] = useMemo(() => (items || []).filter(isCustomer).map(c => ({ ...c, sum: summarize(c), code: codeOf(c.id), added: today(c.createdAt) })), [items]);
  const month = today().slice(0, 7);
  const count = useMemo(() => ({
    all: rows.length,
    active: rows.filter(r => r.sum.state === 'active' || r.sum.state === 'soon').length,
    soon: rows.filter(r => r.sum.state === 'soon').length,
    expired: rows.filter(r => r.sum.state === 'expired').length,
    new: rows.filter(r => r.added.startsWith(month)).length
  }), [rows, month]);
  const owners = useMemo(() => [...new Set(rows.map(r => r.owner).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi')), [rows]);
  const services = useMemo(() => [...new Set(rows.flatMap(r => r.items.map(i => i.name)))].sort((a, b) => a.localeCompare(b, 'vi')), [rows]);

  const shown = useMemo(() => {
    const span = rangeOf(range, from, to);
    const list = rows.filter(r => {
      if (kpi === 'active' && !(r.sum.state === 'active' || r.sum.state === 'soon')) return false;
      if ((kpi === 'soon' || kpi === 'expired') && r.sum.state !== kpi) return false;
      if (kpi === 'new' && !r.added.startsWith(month)) return false;
      if (state && r.sum.state !== state) return false;
      if (service && !r.items.some(i => i.name === service)) return false;
      if (owner && r.owner !== owner) return false;
      if (span && (r.added < span[0] || r.added > span[1])) return false;
      return matches(search, r.name, r.code, r.contact, r.phone, r.email, r.taxCode, r.owner, ...r.items.map(i => `${i.name} ${i.plan} ${i.link}`), ...r.contracts.map(k => `${k.number} ${k.title}`));
    });
    const dueOf = (r: Row) => r.sum.next?.end || '9999-12-31';
    return list.sort(sort === 'name' ? (a, b) => a.name.localeCompare(b.name, 'vi') : sort === 'recent' ? (a, b) => b.createdAt - a.createdAt : (a, b) => dueOf(a).localeCompare(dueOf(b)) || b.createdAt - a.createdAt);
  }, [rows, kpi, state, service, owner, range, from, to, search, sort, month]);
  const { slice, pager, reset } = usePaged(shown, 25);
  useEffect(reset, [search, kpi, state, service, owner, range, from, to, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setPicked(p => p.filter(id => rows.some(r => r.id === id))); }, [rows]);
  const filtered = !!(search || kpi || state || service || owner || range);
  const clear = () => { setSearch(''); setKpi(''); setState(''); setService(''); setOwner(''); setRange(''); setFrom(''); setTo(''); };
  const order = useMemo(() => new Map(shown.map((r, i) => [r.id, i + 1])), [shown]);

  const pageIds = slice.map(r => r.id);
  const allPicked = pageIds.length > 0 && pageIds.every(id => picked.includes(id));
  const togglePage = () => setPicked(p => (allPicked ? p.filter(id => !pageIds.includes(id)) : [...new Set([...p, ...pageIds])]));
  const toggle = (id: string) => setPicked(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));

  async function removePicked() {
    const list = rows.filter(r => picked.includes(r.id));
    if (!(await ask(`Xoá ${list.length} khách hàng đã chọn?`, { body: 'Xoá cả sản phẩm, hợp đồng, file đính kèm và nhật ký chăm sóc của các khách này. Không khôi phục được.', confirmLabel: 'Xoá' }))) return;
    let ok = 0;
    for (const r of list) { try { await call('DELETE', undefined, `?id=${r.id}`); onChanged(null, r.id); ok++; } catch { /* báo tổng bên dưới */ } }
    setPicked([]);
    setMsg(ok === list.length ? { text: `Đã xoá ${ok} khách hàng.` } : { text: `Đã xoá ${ok}/${list.length} khách; một số khách chưa xoá được.`, bad: true });
  }

  const kpiCard = (key: Kpi, icon: ReactNode, label: string, n: number, tone: string, hint?: string) => (
    <button type="button" className={`crm-stat crm-stat--${tone}${kpi === key && key ? ' is-on' : ''}`} aria-pressed={kpi === key} onClick={() => setKpi(kpi === key ? '' : key)}>
      <span className="crm-stat__icon">{icon}</span>
      <span className="crm-stat__body"><b>{n.toLocaleString('vi-VN')}</b><span>{label}</span>{hint && <small>{hint}</small>}</span>
    </button>
  );

  return (
    <div className="crm">
      <div className="crm-bar">
        <div className="crm-bar__actions">
          <ActionMenu trigger={<Button><FileSpreadsheet size={16} /> Excel <ChevronDown size={15} /></Button>} actions={[
            { label: `Xuất ${shown.length} khách đang hiện`, icon: <Download size={16} />, onSelect: () => exportCsv(shown, 'danh-sach'), disabled: !shown.length },
            { label: 'Nhập từ file CSV', icon: <Upload size={16} />, onSelect: () => setImporting(true), hidden: !canWrite }
          ]} />
          <Button onClick={() => setRemind(true)}><BellRing size={16} /> Nhắc gia hạn{due.length > 0 && <span className="crm-count">{due.length}</span>}</Button>
          {canWrite && <Button variant="primary" onClick={() => setAdding(true)}><UserPlus size={16} /> Thêm khách hàng</Button>}
        </div>
      </div>
      {msg && <p className={`crm-flash${msg.bad ? ' is-bad' : ''}`} role="status">{msg.text}<button type="button" aria-label="Đóng thông báo" onClick={() => setMsg(null)}><X size={14} /></button></p>}

      {error ? <ErrorBox retry={reload}>{error}</ErrorBox> : !items ? <Loading /> : (
        <>
          <div className="crm-kpis2" role="group" aria-label="Lọc nhanh">
            {kpiCard('', <Users size={20} aria-hidden="true" />, 'Tổng khách hàng', count.all, 'navy')}
            {kpiCard('active', <Activity size={20} aria-hidden="true" />, 'Đang sử dụng', count.active, 'green')}
            {kpiCard('soon', <AlertTriangle size={20} aria-hidden="true" />, 'Sắp hết hạn', count.soon, 'amber', `trong ${CRM_SOON_DAYS} ngày`)}
            {kpiCard('expired', <XCircle size={20} aria-hidden="true" />, 'Đã hết hạn', count.expired, 'red')}
            {kpiCard('new', <Sparkles size={20} aria-hidden="true" />, 'Mới tháng này', count.new, 'blue')}
          </div>

          <div className="crm-filters">
            <label className="crm-search"><Search size={17} aria-hidden="true" />
              <input type="search" value={search} placeholder="Tìm tên, SĐT, email, mã khách…" aria-label="Tìm khách hàng" onChange={e => setSearch(e.target.value)} />
            </label>
            <FilterSelect label="Trạng thái" icon={<Activity size={17} aria-hidden="true" />} value={state} onChange={setState} options={[
              { value: '', label: 'Tất cả', count: rows.length },
              ...(Object.keys(STATE_TEXT) as CrmState[]).map(k => ({ value: k, label: STATE_TEXT[k], tone: STATE_TONE[k], count: rows.filter(r => r.sum.state === k).length }))
            ]} />
            <FilterSelect label="Dịch vụ" icon={<Package size={17} aria-hidden="true" />} value={service} onChange={setService} options={[
              { value: '', label: 'Tất cả', count: rows.length },
              ...services.map(p => ({ value: p, label: p, count: rows.filter(r => r.items.some(i => i.name === p)).length }))
            ]} />
            {owners.length > 0 && <FilterSelect label="Phụ trách" icon={<UserRound size={17} aria-hidden="true" />} value={owner} onChange={setOwner} options={[
              { value: '', label: 'Mọi người', count: rows.length },
              ...owners.map(o => ({ value: o, label: o, count: rows.filter(r => r.owner === o).length }))
            ]} />}
            <FilterDate label="Ngày thêm" presets={DATE_CHIPS} value={range} from={from} to={to}
              onPreset={v => { setRange(v); setFrom(''); setTo(''); }}
              onRange={(a, b) => { setFrom(a); setTo(b); setRange(a || b ? 'custom' : ''); }} />
          </div>

          <div className="crm-found">
            <span><b>{shown.length.toLocaleString('vi-VN')}</b>{filtered ? ` / ${rows.length.toLocaleString('vi-VN')}` : ''} khách hàng{filtered && <button type="button" className="crm-clear" onClick={clear}><X size={14} aria-hidden="true" /> Xoá bộ lọc</button>}</span>
            {!picked.length && <FilterSelect label="Sắp xếp" align="end" value={sort} defaultValue="due" onChange={setSort} options={[
              { value: 'due', label: 'Hạn gần nhất' }, { value: 'recent', label: 'Mới thêm trước' }, { value: 'name', label: 'Tên A → Z' }
            ]} />}
            {picked.length > 0 && (
              <span className="crm-found__sel">Đã chọn <b>{picked.length}</b>
                <Button size="sm" onClick={() => exportCsv(rows.filter(r => picked.includes(r.id)), 'da-chon')}><Download size={14} /> Xuất Excel</Button>
                {canWrite && <Button size="sm" variant="danger" onClick={removePicked}><Trash2 size={14} /> Xoá</Button>}
                <Button size="sm" variant="ghost" onClick={() => setPicked([])}>Bỏ chọn</Button>
              </span>
            )}
          </div>

          {!shown.length ? (rows.length
            ? <Empty title="Không có khách phù hợp">Thử bỏ bớt bộ lọc hoặc tìm bằng từ khác.</Empty>
            : <Empty title="Chưa có khách hàng nào" action={canWrite && <Button variant="primary" onClick={() => setAdding(true)}><UserPlus size={16} /> Thêm khách hàng đầu tiên</Button>}>Khách chốt ở bảng Khách hàng mới sẽ tự vào đây. Bạn cũng có thể thêm khách đang dùng dịch vụ.</Empty>
          ) : (
            <div className="crm-tbl-wrap">
              <table className="crm-tbl" aria-label="Danh sách khách hàng">
                <thead>
                  <tr>
                    <th className="crm-tbl__check"><input type="checkbox" checked={allPicked} onChange={togglePage} aria-label="Chọn tất cả trên trang này" /></th>
                    <th className="crm-tbl__no">#</th>
                    <th>Khách hàng</th>
                    <th>Dịch vụ &amp; hết hạn</th>
                    <th>Trạng thái</th>
                    <th>Ngày thêm</th>
                  </tr>
                </thead>
                <tbody>
                  {slice.map(r => {
                    const n = r.sum.next || r.sum.using[0];
                    const d = n?.end ? daysTo(n.end) : null;
                    const extra = r.items.filter(x => !x.stopped).length - 1;
                    return (
                      <tr key={r.id} className={picked.includes(r.id) ? 'is-picked' : ''} onClick={e => { if (!(e.target as HTMLElement).closest('input,button,a,label')) onOpen(r.id); }}>
                        <td className="crm-tbl__check"><input type="checkbox" checked={picked.includes(r.id)} onChange={() => toggle(r.id)} aria-label={`Chọn ${r.name}`} /></td>
                        <td className="crm-tbl__no">{order.get(r.id)}</td>
                        <td className="crm-tbl__who">
                          <div className="crm-person">
                            <span className={`crm-person__av is-${r.sum.state}`} aria-hidden="true">{initialOf(r.name)}</span>
                            <div>
                              <button type="button" className="crm-link" title={r.name} onClick={() => onOpen(r.id)}>{r.name}</button>
                              <small>
                                {r.phone ? <a className="crm-code crm-code--tel" href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} title={`Gọi ${r.phone}`}><Phone size={11} aria-hidden="true" />{r.phone}</a>
                                  : <button type="button" className="crm-code crm-code--tel is-missing" onClick={() => onOpen(r.id, canWrite)} title={canWrite ? 'Bấm để thêm số điện thoại' : 'Chưa có số điện thoại'}><Phone size={11} aria-hidden="true" />{canWrite ? 'Thêm SĐT' : 'Chưa có SĐT'}</button>}
                              </small>
                            </div>
                          </div>
                        </td>
                        <td className="crm-tbl__plan">
                          {n ? (() => {
                            const tone = d === null ? 'is-free' : d < 0 ? 'is-red' : d <= CRM_SOON_DAYS ? 'is-amber' : 'is-green';
                            const pct = usedPct(n.start, n.end);
                            return <>
                              <b><Package size={14} aria-hidden="true" />{n.name}{n.plan ? <span title={n.plan}> · {n.plan}</span> : null}{n.link && <Link2 size={13} aria-label="Có link sản phẩm" className="crm-tbl__haslink" />}{extra > 0 && <span className="crm-chip crm-chip--more">+{extra}</span>}</b>
                              {pct !== null && <span className={`crm-prog ${tone}`} aria-hidden="true"><i style={{ width: `${pct}%` }} /></span>}
                              <small className={tone}>{n.end ? <>{d !== null && d < 0 ? `Quá hạn ${-d} ngày` : `Còn ${d} ngày`}<span className="crm-dot">·</span>{vnDate(n.end)}</> : 'Không thời hạn'}</small>
                            </>;
                          })() : <span className="crm-muted">Chưa có dịch vụ</span>}
                        </td>
                        <td className="crm-tbl__state"><span className={`crm-pill is-${r.sum.state}`}>{STATE_TEXT[r.sum.state]}</span></td>
                        <td className="crm-tbl__date"><CalendarDays size={13} aria-hidden="true" />{vnDate(r.added)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {pager}
        </>
      )}
      {remind && <RemindPanel due={due} canWrite={canWrite} onClose={() => setRemind(false)} onOpen={id => { setRemind(false); onOpen(id); }} onDone={reload} />}
      {adding && <QuickAddForm services={services} onClose={() => setAdding(false)}
        onSaved={c => { onChanged(c); setAdding(false); setMsg({ text: `Đã thêm khách hàng ${c.name}.` }); }} />}
      {importing && <ImportCsv existing={items || []} onClose={() => setImporting(false)} onDone={(added, text) => { added.forEach(c => onChanged(c)); setImporting(false); setMsg({ text }); }} />}
    </div>
  );
}

/* ---------------- Thêm nhanh: chỉ tên, số điện thoại, loại dịch vụ, sản phẩm, thời gian ---------------- */
const TERMS: [number, string][] = [[1, '1 tháng'], [3, '3 tháng'], [6, '6 tháng'], [12, '1 năm'], [24, '2 năm'], [0, 'Không hạn']];
const cycleOf = (months: number): CrmCycle => (months === 1 ? 'month' : months === 3 ? 'quarter' : months === 12 || months === 24 ? 'year' : 'once');

/** Khách mới từ 5 thông tin cơ bản (thêm chi tiết sau trong trang khách). */
function quickCustomer(v: { name: string; phone: string; email?: string; service: string; product: string; link?: string; start: string; end: string; months: number }, owner: string): CrmInput {
  const name = v.service.trim() || v.product.trim();
  return {
    ...emptyCustomer(), kind: 'person', name: v.name.trim(), phone: v.phone.trim(), email: (v.email || '').trim(), owner,
    stage: 'than-thiet', stageAt: Date.now(),
    items: name ? [{ ...emptyItem(), name, plan: v.service.trim() ? v.product.trim() : '', link: normalizeUrl(v.link || ''), start: v.start, end: v.end, cycle: cycleOf(v.months) }] : []
  };
}

function QuickAddForm({ services, onClose, onSaved }: { services: string[]; onClose: () => void; onSaved: (c: CrmCustomer) => void }) {
  const user = useAdminUser();
  const [v, setV] = useState({ name: '', phone: '', service: '', product: '', link: '', start: today(), end: addMonths(today(), 12), months: 12 });
  const set = (p: Partial<typeof v>) => setV(x => ({ ...x, ...p }));
  const term = (months: number) => set({ months, end: months ? addMonths(v.start, months) : '' });
  const hints = [...new Set([...CRM_PRODUCT_HINTS, ...services])];
  return (
    <FormModal title="Thêm khách hàng" saveLabel="Thêm khách hàng" onClose={onClose}
      onSave={async () => {
        if (!v.name.trim()) throw Error('Nhập tên khách hàng.');
        if (v.end && v.start && v.end < v.start) throw Error('Ngày hết hạn phải sau ngày bắt đầu.');
        if (v.link.trim() && !normalizeUrl(v.link)) throw Error('Link sản phẩm chưa đúng (ví dụ: abc.vn hoặc https://…).');
        const r = await call<{ item: CrmCustomer }>('POST', { item: quickCustomer(v, user.name) });
        onSaved(r.item);
      }}>
      <Field label="Tên khách hàng *"><span className="crm-ifield"><UserRound size={16} aria-hidden /><input value={v.name} maxLength={160} placeholder="Kiến Gym Âu Cơ / Nguyễn Văn A" onChange={e => set({ name: e.target.value })} autoFocus /></span></Field>
      <Field label="Số điện thoại"><span className="crm-ifield"><Phone size={16} aria-hidden /><input type="tel" inputMode="tel" value={v.phone} maxLength={40} placeholder="09xx xxx xxx" onChange={e => set({ phone: e.target.value })} /></span></Field>
      <Field label="Loại dịch vụ">
        <span className="crm-ifield"><Package size={16} aria-hidden /><input value={v.service} maxLength={120} list="crm-services" placeholder="Website, DANAVA Studio…" onChange={e => set({ service: e.target.value })} /></span>
        <datalist id="crm-services">{hints.map(o => <option key={o} value={o} />)}</datalist>
      </Field>
      <Field label="Sản phẩm đã cung cấp"><span className="crm-ifield"><Sparkles size={16} aria-hidden /><input value={v.product} maxLength={160} placeholder="Gói Premium, website abc.vn" onChange={e => set({ product: e.target.value })} /></span></Field>
      {hints.length > 0 && (
        <div className="crm-picks ldp-field--wide" role="group" aria-label="Chọn nhanh loại dịch vụ">
          {hints.slice(0, 6).map(o => <button key={o} type="button" className={`crm-pick${v.service === o ? ' is-on' : ''}`} aria-pressed={v.service === o} onClick={() => set({ service: v.service === o ? '' : o })}>{o}</button>)}
        </div>
      )}
      <Field label="Link sản phẩm" wide><span className="crm-ifield"><Link2 size={16} aria-hidden /><input type="url" inputMode="url" value={v.link} maxLength={500} placeholder="abc.vn, link app, Google Drive… (không bắt buộc)" onChange={e => set({ link: e.target.value })} /></span></Field>
      <div className="ldp-field ldp-field--wide">
        <span>Thời gian sử dụng</span>
        <div className="crm-seg" role="group" aria-label="Thời hạn">
          {TERMS.map(([m, label]) => <button key={m} type="button" className={v.months === m ? 'is-on' : ''} aria-pressed={v.months === m} onClick={() => term(m)}>{label}</button>)}
        </div>
        <div className="crm-span">
          <label><small>Từ ngày</small><input type="date" value={v.start} onChange={e => set({ start: e.target.value, end: v.months > 0 ? addMonths(e.target.value, v.months) : v.end })} /></label>
          <span className="crm-span__arrow" aria-hidden>→</span>
          <label><small>Đến ngày</small><input type="date" value={v.end} min={v.start || undefined} onChange={e => set({ end: e.target.value, months: e.target.value ? -1 : 0 })} /></label>
          <p className="crm-span__sum"><CalendarDays size={14} aria-hidden />{v.end ? <>Hết hạn <b>{vnDate(v.end)}</b>{v.months > 0 && <> · {TERMS.find(t => t[0] === v.months)?.[1]}</>}</> : <b>Không thời hạn</b>}</p>
        </div>
      </div>
      <p className="crm-hint ldp-field--wide">Email, địa chỉ, hợp đồng, giá… thêm sau trong trang chi tiết khách.</p>
    </FormModal>
  );
}

/* ---------------- Xuất Excel (CSV mở được bằng Excel) / Nhập CSV ---------------- */
const CSV_HEAD = ['Mã KH', 'Tên khách hàng', 'Số điện thoại', 'Email', 'Loại dịch vụ', 'Sản phẩm', 'Từ ngày', 'Đến ngày', 'Trạng thái', 'Người phụ trách', 'Ngày thêm'];
// Ô bắt đầu bằng = + - @ bị Excel hiểu là công thức → thêm dấu ' phía trước
const csvCell = (v: string) => { const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v; return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
function download(name: string, rows: string[][]) {
  const blob = new Blob(['﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function exportCsv(list: Row[], tag: string) {
  const out: string[][] = [CSV_HEAD];
  for (const r of list) {
    const items = r.items.filter(i => !i.stopped);
    for (const it of items.length ? items : [null]) {
      out.push([r.code, r.name, r.phone, r.email, it?.name || '', it?.plan || '', it ? vnDate(it.start) : '', it ? vnDate(it.end) : '', STATE_TEXT[r.sum.state], r.owner, vnDate(r.added)]);
    }
  }
  download(`khach-hang-${tag}-${today()}.csv`, out);
}

/** Đọc CSV (dấu phẩy hoặc chấm phẩy, có ngoặc kép). */
function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const first = src.split('\n')[0];
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && src[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim()));
}
const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');
/** dd/mm/yyyy, d/m/yyyy hoặc yyyy-mm-dd → yyyy-mm-dd ('' nếu trống, null nếu sai). */
function csvDate(s: string): string | null {
  const v = s.trim();
  if (!v) return '';
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v);
  const ymd = m ? [m[1], m[2], m[3]] : (m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(v)) ? [m[3], m[2], m[1]] : null;
  if (!ymd) return null;
  const out = `${ymd[0]}-${ymd[1].padStart(2, '0')}-${ymd[2].padStart(2, '0')}`;
  const t = new Date(out + 'T00:00:00Z');
  return Number.isNaN(t.getTime()) || t.toISOString().slice(0, 10) !== out ? null : out;
}
type CsvRow = { line: number; name: string; phone: string; email: string; service: string; product: string; start: string; end: string; error: string; dup: boolean };
function readImport(text: string, existing: CrmCustomer[]): CsvRow[] {
  const [head = [], ...body] = parseCsv(text);
  const col = (...names: string[]) => head.findIndex(h => names.includes(plain(h)));
  const at = {
    name: col('tenkhachhang', 'ten', 'hoten', 'khachhang', 'name'), phone: col('sodienthoai', 'sdt', 'dienthoai', 'phone'), email: col('email'),
    service: col('loaidichvu', 'dichvu', 'service'), product: col('sanpham', 'sanphamdacungcap', 'goi', 'product'),
    start: col('tungay', 'ngaybatdau', 'batdau', 'start'), end: col('denngay', 'ngayhethan', 'hethan', 'end')
  };
  const norm = (p: string) => p.replace(/\D/g, '').replace(/^84/, '0');
  const phones = new Set(existing.map(r => norm(r.phone)).filter(Boolean));
  const get = (r: string[], i: number) => (i >= 0 ? (r[i] || '').trim() : '');
  return body.slice(0, 2000).map((r, i) => {
    const start = csvDate(get(r, at.start)), end = csvDate(get(r, at.end));
    const phone = get(r, at.phone);
    const key = norm(phone);
    const out: CsvRow = { line: i + 2, name: get(r, at.name), phone, email: get(r, at.email), service: get(r, at.service), product: get(r, at.product), start: start || '', end: end || '', error: '', dup: !!key && phones.has(key) };
    if (at.name < 0) out.error = 'File thiếu cột "Tên khách hàng".';
    else if (!out.name) out.error = 'Thiếu tên khách hàng.';
    else if (start === null || end === null) out.error = 'Ngày không đúng (dùng dd/mm/yyyy).';
    else if (out.start && out.end && out.end < out.start) out.error = 'Ngày hết hạn trước ngày bắt đầu.';
    if (key) phones.add(key);
    return out;
  });
}

function ImportCsv({ existing, onClose, onDone }: { existing: CrmCustomer[]; onClose: () => void; onDone: (added: CrmCustomer[], text: string) => void }) {
  const user = useAdminUser();
  const [rows, setRows] = useState<CsvRow[] | null>(null);
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [err, setErr] = useState('');
  const ok = (rows || []).filter(r => !r.error && !r.dup);
  async function pick(f: File | undefined) {
    setErr(''); setRows(null);
    if (!f) return;
    if (f.size > 2_000_000) { setErr('File quá lớn (tối đa 2 MB).'); return; }
    setFileName(f.name);
    const list = readImport(await f.text(), existing);
    if (!list.length) setErr('File không có dòng dữ liệu nào.');
    setRows(list);
  }
  async function run() {
    setBusy(true); setErr('');
    const added: CrmCustomer[] = [];
    const errors: string[] = [];
    for (const [i, r] of ok.entries()) {
      try {
        const res = await call<{ item: CrmCustomer }>('POST', { item: { ...quickCustomer({ ...r, months: 0 }, user.name), source: 'Nhập CSV' } });
        added.push(res.item);
      } catch (e) { errors.push(`dòng ${r.line}: ${(e as Error).message}`); }
      setProgress(i + 1);
    }
    setBusy(false);
    const skipped = (rows || []).length - ok.length;
    onDone(added, `Đã nhập ${added.length} khách hàng${skipped ? `, bỏ qua ${skipped} dòng (trùng số điện thoại hoặc thiếu thông tin)` : ''}${errors.length ? `, lỗi ${errors.length} dòng (${errors.slice(0, 2).join('; ')})` : ''}.`);
  }
  const sample = () => download('mau-nhap-khach-hang.csv', [
    ['Tên khách hàng', 'Số điện thoại', 'Email', 'Loại dịch vụ', 'Sản phẩm', 'Từ ngày', 'Đến ngày'],
    ['Nguyễn Văn A', '0905 123 456', '', 'Website', 'Website abc.vn', '01/01/2026', '01/01/2027'],
    ['Công ty B', '0914 000 000', '', 'DANAVA Studio', 'Gói Premium', '15/03/2026', '15/03/2027']
  ]);
  return (
    <Modal open onOpenChange={o => { if (!o && !busy) onClose(); }} title="Nhập khách hàng từ file CSV" size="lg"
      description="Mỗi dòng một khách. Cột: Tên khách hàng (bắt buộc), Số điện thoại, Email, Loại dịch vụ, Sản phẩm, Từ ngày, Đến ngày (dd/mm/yyyy). Từ Excel: Lưu thành → CSV UTF-8."
      footer={<>{err && <span className="crm-form-err" role="alert">{err}</span>}<Button onClick={onClose} disabled={busy}>Huỷ</Button>
        <Button variant="primary" onClick={run} loading={busy} disabled={!ok.length || busy}><Upload size={15} /> {busy ? `Đang nhập ${progress}/${ok.length}…` : `Nhập ${ok.length} khách`}</Button></>}>
      <div className="crm-remind">
        <div className="crm-import__pick">
          <label className="crm-import__file"><Upload size={15} /> Chọn file CSV<input type="file" accept=".csv,text/csv" onChange={e => pick(e.target.files?.[0])} disabled={busy} /></label>
          {fileName && <span>{fileName}</span>}
          <button type="button" className="crm-link" onClick={sample}>Tải file mẫu</button>
        </div>
        {rows && rows.length > 0 && <>
          <p className="crm-hint">{ok.length} dòng sẽ được nhập{rows.length - ok.length ? ` · ${rows.length - ok.length} dòng bỏ qua` : ''}.</p>
          <div className="crm-tbl-wrap crm-import__list">
            <table className="crm-tbl crm-tbl--plain">
              <thead><tr><th>Dòng</th><th>Tên</th><th>SĐT</th><th>Dịch vụ</th><th>Thời gian</th><th>Ghi chú</th></tr></thead>
              <tbody>
                {rows.slice(0, 200).map(r => (
                  <tr key={r.line} className={r.error || r.dup ? 'is-skip' : ''}>
                    <td>{r.line}</td><td>{r.name || '—'}</td><td>{r.phone || '—'}</td>
                    <td>{[r.service, r.product].filter(Boolean).join(' · ') || '—'}</td>
                    <td>{r.start || r.end ? `${vnDate(r.start) || '…'} → ${vnDate(r.end) || 'không hạn'}` : '—'}</td>
                    <td>{r.error || (r.dup ? 'Trùng số điện thoại đã có' : 'Nhập')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>}
      </div>
    </Modal>
  );
}

/* ================================================================ Trang 2: chi tiết một khách hàng */
type Tab = 'overview' | 'services' | 'docs' | 'invoices' | 'notes' | 'info';

function CrmDetail({ id, all, startEdit = false, onBack, onChanged }: { id: string; all: CrmCustomer[]; startEdit?: boolean; onBack: () => void; onChanged: (c: CrmCustomer | null, removedId?: string) => void }) {
  const canWrite = useCan('leads.write');
  const [cur, setCur] = useState<CrmCustomer | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState<{ text: string; bad?: boolean; reload?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [editInfo, setEditInfo] = useState(startEdit && canWrite);
  const [item, setItem] = useState<CrmItem | null>(null);
  const [contract, setContract] = useState<CrmContract | null>(null);
  const [mailing, setMailing] = useState(false);
  const [tab, setTab] = useState<Tab>('overview');
  const noteBox = useRef<HTMLTextAreaElement>(null);
  const docPicker = useRef<HTMLInputElement>(null);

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
  const bill = billing(cur);
  const base = input(cur);
  const canMail = cur.items.some(i => i.end && !i.stopped);
  const initial = initialOf(cur.name);

  async function removeCustomer() {
    if (!cur || !(await ask(`Xoá khách hàng “${cur.name}”?`, { body: 'Xoá cả sản phẩm, hợp đồng, file đính kèm và nhật ký chăm sóc của khách này. Không khôi phục được.', confirmLabel: 'Xoá khách hàng' }))) return;
    try { await call('DELETE', undefined, `?id=${cur.id}`); onChanged(null, cur.id); onBack(); }
    catch (e) { setMsg({ text: (e as Error).message, bad: true }); }
  }
  const goNotes = () => { setTab('notes'); setTimeout(() => noteBox.current?.focus(), 50); };

  const services = <ServicesCard customer={cur} canWrite={canWrite} busy={busy} onEdit={setItem} onSave={save} onMail={() => setMailing(true)} />;
  const info = <InfoCard customer={cur} canWrite={canWrite} onEdit={() => setEditInfo(true)} />;
  const TABS: [Tab, ReactNode, string, number?][] = [
    ['overview', <UserRound key="i" size={16} aria-hidden="true" />, 'Tổng quan'],
    ['services', <Package key="i" size={16} aria-hidden="true" />, 'Dịch vụ', cur.items.length],
    ['docs', <FileSignature key="i" size={16} aria-hidden="true" />, 'Hợp đồng', cur.contracts.length + cur.items.filter(i => !cur.contracts.some(k => k.id === i.contractId)).length],
    ['invoices', <Receipt key="i" size={16} aria-hidden="true" />, 'Hoá đơn', bill.bills.filter(b => b.owed > 0).length],
    ['notes', <NotebookPen key="i" size={16} aria-hidden="true" />, 'Nhật ký chăm sóc', cur.notes.length],
    ['info', <IdCard key="i" size={16} aria-hidden="true" />, 'Thông tin']
  ];

  return (
    <div className="crm">
      {isCustomer(cur) ? <BackButton onBack={onBack} /> : <div className="crm-back"><Link className="crm-link" href="/admin/khach-hang-moi/"><ArrowLeft size={15} aria-hidden="true" /> Khách hàng mới</Link></div>}
      <section className="crm-hero" aria-label="Khách hàng">
        <div className="crm-hero__top">
          <span className={`crm-hero__avatar is-${sum.state}`} aria-hidden="true">{initial}</span>
          <div className="crm-hero__who">
            <h2>{cur.phone && <span className="crm-hero__phone">{cur.phone}</span>}{cur.name}</h2>
            <div className="crm-hero__tags">
              <span className={`crm-hero__state is-${sum.state}`}>{STATE_TEXT[sum.state]}</span>
              <span className={`crm-stage is-${CRM_STAGE[stageOf(cur)].phase}`}>{CRM_STAGE[stageOf(cur)].label}</span>
              <span className="crm-tag">{CRM_KIND[cur.kind].label}</span>
              {cur.owner && <span className="crm-tag"><UserRound size={12} aria-hidden="true" /> {cur.owner}</span>}
              {cur.source && <span className="crm-tag">Nguồn: {cur.source}</span>}
              {!cur.phone && (canWrite ? <button type="button" className="crm-code crm-code--tel is-missing" onClick={() => setEditInfo(true)}><Phone size={11} aria-hidden="true" /> Thêm SĐT</button>
                : <span className="crm-code crm-code--tel is-missing"><Phone size={11} aria-hidden="true" /> Chưa có SĐT</span>)}
            </div>
          </div>
          {canWrite && (
            <div className="crm-hero__acts">
              {canMail && <Button size="sm" onClick={() => setMailing(true)} disabled={busy}><Mail size={15} /> Gửi email nhắc</Button>}
              <Button size="sm" variant="navy" onClick={() => setEditInfo(true)}><Pencil size={15} /> Sửa</Button>
              <Button size="sm" variant="danger" onClick={removeCustomer}><Trash2 size={15} /> Xoá</Button>
            </div>
          )}
        </div>
        <div className="crm-hero__bottom">
          <div className="crm-hero__next">
            {sum.next ? <><CalendarDays size={15} aria-hidden="true" /> Hạn gần nhất: <b>{sum.next.name}</b> · {vnDate(sum.next.end)} <span className={`crm-hero__due is-${itemState(sum.next)}`}>({dueText(sum.next.end)})</span></>
              : <span className="crm-muted">Chưa có dịch vụ có thời hạn</span>}
          </div>
          <div className="crm-mini">
            <div><span>Đang dùng</span><b>{sum.using.length}</b></div>
            <div><span>Dịch vụ</span><b>{cur.items.length}</b></div>
            <div><span>Tài liệu</span><b>{cur.docs.length + cur.contracts.reduce((n, k) => n + k.files.length, 0)}</b></div>
            {bill.owed > 0 ? <div className="is-owed"><span>Còn phải thu</span><b>{formatVnd(bill.owed)}</b></div>
              : <div><span>Ghi chú</span><b>{cur.notes.length}</b></div>}
          </div>
        </div>
      </section>

      {msg && (
        <p className={`crm-flash${msg.bad ? ' is-bad' : ''}`} role={msg.bad ? 'alert' : 'status'}>
          <span>{msg.text}</span>
          {msg.reload ? <Button size="sm" variant="ghost" onClick={() => { setMsg(null); load(); }}><RotateCcw size={14} /> Tải lại</Button>
            : <button type="button" aria-label="Đóng thông báo" onClick={() => setMsg(null)}><X size={14} /></button>}
        </p>
      )}

      <div className="crm-quick">
        {cur.phone ? <a className="crm-quick__btn" href={`tel:${cur.phone.replace(/[^\d+]/g, '')}`}><Phone size={15} aria-hidden="true" /> Gọi điện</a>
          : <span className="crm-quick__btn is-off" aria-disabled="true"><Phone size={15} aria-hidden="true" /> Gọi điện</span>}
        {canWrite && <button type="button" className="crm-quick__btn" onClick={() => setItem(emptyItem())} disabled={busy}><Plus size={15} aria-hidden="true" /> Thêm dịch vụ</button>}
        {canWrite && <button type="button" className="crm-quick__btn" onClick={() => { setTab('docs'); setTimeout(() => docPicker.current?.click(), 60); }} disabled={busy}><Upload size={15} aria-hidden="true" /> Tải tài liệu</button>}
        {canWrite && <button type="button" className="crm-quick__btn" onClick={() => setMailing(true)} disabled={busy || !canMail} title={canMail ? undefined : 'Chưa có dịch vụ có ngày hết hạn'}><Send size={15} aria-hidden="true" /> Gửi email nhắc</button>}
        {canWrite && <button type="button" className="crm-quick__btn" onClick={goNotes}><NotebookPen size={15} aria-hidden="true" /> Thêm ghi chú</button>}
      </div>

      <div className="crm-detail">
        <nav className="crm-tabs" aria-label="Mục thông tin khách hàng">
          {TABS.map(([k, icon, label, n]) => (
            <button key={k} type="button" className={tab === k ? 'is-on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>
              {icon}<span>{label}</span>{n ? <em>{n}</em> : null}
            </button>
          ))}
        </nav>
        <div className="crm-panel">
          {tab === 'overview' && <>
            <CareCard customer={cur} canWrite={canWrite} busy={busy} onSave={save} onUpload={() => { setTab('docs'); setTimeout(() => docPicker.current?.click(), 60); }} />
            {services}{info}
          </>}
          {tab === 'services' && services}
          {tab === 'docs' && <>
            <ContractsBoard customer={cur} />
            <DocsCard customer={cur} canWrite={canWrite} busy={busy} onSave={save} picker={docPicker} />
            {cur.contracts.length > 0 && <ContractsCard customer={cur} canWrite={canWrite} busy={busy} onEdit={setContract} onSave={save} />}
          </>}
          {tab === 'invoices' && <InvoicesBoard customer={cur} canWrite={canWrite} busy={busy} onSave={save} />}
          {tab === 'notes' && <NotesCard customer={cur} canWrite={canWrite} busy={busy} onSave={save} box={noteBox} />}
          {tab === 'info' && info}
        </div>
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
      {contract && <ContractForm value={contract} onClose={() => setContract(null)}
        onSave={v => saveFrom({ ...base, contracts: base.contracts.map(k => (k.id === v.id ? v : k)) }, 'Đã lưu tài liệu hợp đồng.', () => setContract(null))} />}
    </div>
  );
}

type SaveFn = (next: CrmInput, done: string) => Promise<true | string>;

/** Dịch vụ / sản phẩm khách đang hoặc đã dùng, kèm thời hạn, gia hạn một chạm. */
function ServicesCard({ customer: cur, canWrite, busy, onEdit, onSave: save, onMail }: { customer: CrmCustomer; canWrite: boolean; busy: boolean; onEdit: (x: CrmItem) => void; onSave: SaveFn; onMail: () => void }) {
  const base = input(cur);
  const items = [...cur.items].sort((a, b) => Number(a.stopped) - Number(b.stopped) || (a.end || '9999').localeCompare(b.end || '9999'));
  const contractOf = (cid: string) => cur.contracts.find(k => k.id === cid);
  async function removeItem(x: CrmItem) {
    if (!(await ask(`Xoá “${x.name}” khỏi danh sách dịch vụ?`, { body: 'Nếu khách chỉ ngừng dùng, chọn “Đánh dấu đã ngừng” để giữ lịch sử.', confirmLabel: 'Xoá' }))) return;
    await save({ ...base, items: base.items.filter(i => i.id !== x.id) }, `Đã xoá ${x.name}.`);
  }
  const renew = (x: CrmItem) => {
    const end = renewEnd(x);
    return save({ ...base, items: base.items.map(i => (i.id === x.id ? { ...i, end, stopped: false } : i)) }, `Đã gia hạn ${x.name} tới ${vnDate(end)}.`);
  };
  const toggleStop = (x: CrmItem) => save({ ...base, items: base.items.map(i => (i.id === x.id ? { ...i, stopped: !i.stopped } : i)) }, x.stopped ? `${x.name}: đã dùng lại.` : `${x.name}: đã đánh dấu ngừng sử dụng.`);
  return (
    <Card title={<span className="crm-card-title"><Package size={17} aria-hidden="true" /> Dịch vụ &amp; sản phẩm</span>} description="Mỗi dòng là một dịch vụ khách đang hoặc đã dùng, kèm ngày hết hạn."
      actions={canWrite && <>
        {cur.items.some(i => i.end && !i.stopped) && <Button size="sm" onClick={onMail} disabled={busy}><Mail size={15} /> Gửi email nhắc</Button>}
        <Button size="sm" variant="primary" onClick={() => onEdit(emptyItem())} disabled={busy}><Plus size={15} /> Thêm dịch vụ</Button>
      </>}>
      {!items.length ? <p className="crm-empty"><Package size={18} aria-hidden="true" /> Chưa ghi dịch vụ nào cho khách này.</p> : (
        <ul className="crm-items">
          {items.map(x => {
            const s = itemState(x);
            const k = contractOf(x.contractId);
            return (
              <li key={x.id} className={`crm-item crm-item--${s}`}>
                <div className="crm-item__main">
                  <b>{x.name}</b>{x.plan && <span className="crm-item__plan">{x.plan}</span>}
                  {x.link && <a className="crm-item__link" href={x.link} target="_blank" rel="noopener noreferrer" title={x.link}><Link2 size={13} aria-hidden="true" />{linkText(x.link)}<ExternalLink size={12} aria-hidden="true" /><span className="ax-sr"> (mở tab mới)</span></a>}
                  <small>{[x.price > 0 && `${formatVnd(x.price)}${CRM_CYCLE[x.cycle].short}`, x.cycle === 'once' ? CRM_CYCLE.once.label : '', k && `HĐ ${k.number || k.title}`].filter(Boolean).join(' · ')}</small>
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
                      { label: 'Sửa', icon: <Pencil size={15} />, onSelect: () => onEdit(x) },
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
  );
}

/** Loại file → nhãn màu */
function docKind(name: string): { ext: string; kind: string } {
  const ext = (name.split('.').pop() || '').toLowerCase();
  const kind = ext === 'pdf' ? 'pdf' : /^docx?$/.test(ext) ? 'doc' : /^xlsx?$/.test(ext) ? 'xls' : /^pptx?$/.test(ext) ? 'ppt' : /^(png|jpe?g|webp)$/.test(ext) ? 'img' : 'zip';
  return { ext: ext.toUpperCase().slice(0, 4), kind };
}
const fileDay = (at: number) => (at ? new Date(at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '');

/** Hồ sơ & tài liệu: thả file vào là lưu (hợp đồng, báo giá, hồ sơ…), không phải điền gì. */
function DocsCard({ customer: cur, canWrite, busy, onSave: save, picker }: { customer: CrmCustomer; canWrite: boolean; busy: boolean; onSave: SaveFn; picker: RefObject<HTMLInputElement | null> }) {
  const [uploading, setUploading] = useState(0), [err, setErr] = useState(''), [over, setOver] = useState(false);
  const docs = [...cur.docs].sort((a, b) => b.at - a.at);
  async function add(list: FileList | null) {
    if (!list?.length || uploading) return;
    const room = CRM_LIMITS.docs - cur.docs.length;
    const picked = [...list].slice(0, Math.max(0, room));
    setErr(list.length > room ? `Hồ sơ mỗi khách tối đa ${CRM_LIMITS.docs} file.` : '');
    const done: CrmFile[] = [];
    setUploading(picked.length);
    for (const f of picked) {
      try { done.push(await uploadFile(f)); }
      catch (e) { setErr(e instanceof Error ? e.message : 'Không tải lên được.'); }
      setUploading(n => n - 1);
    }
    setUploading(0);
    if (done.length) {
      const base = input(cur);
      await save({ ...base, docs: [...base.docs, ...done] }, done.length === 1 ? `Đã lưu “${done[0].name}”.` : `Đã lưu ${done.length} tài liệu.`);
    }
  }
  async function remove(f: CrmFile) {
    if (!(await ask(`Xoá “${f.name}”?`, { body: 'File bị xoá hẳn khỏi hồ sơ khách, không khôi phục được.', confirmLabel: 'Xoá file' }))) return;
    const base = input(cur);
    await save({ ...base, docs: base.docs.filter(d => d.id !== f.id) }, `Đã xoá “${f.name}”.`);
  }
  return (
    <Card title={<span className="crm-card-title"><FolderOpen size={17} aria-hidden="true" /> File hợp đồng &amp; tài liệu</span>} description="Bản hợp đồng đã ký, báo giá, hồ sơ… Thả file vào là lưu, không cần điền gì."
      actions={canWrite && docs.length > 0 && <Button size="sm" variant="primary" onClick={() => picker.current?.click()} disabled={busy || uploading > 0}><Upload size={15} /> Tải lên</Button>}>
      {canWrite && (
        <div className={`crm-drop${over ? ' is-over' : ''}${uploading ? ' is-busy' : ''}${docs.length ? ' is-compact' : ''}`} role="button" tabIndex={0} aria-label="Chọn file tải lên hồ sơ khách"
          onClick={() => picker.current?.click()} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); picker.current?.click(); } }}
          onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={e => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
          <span className="crm-drop__icon" aria-hidden="true"><Upload size={20} /></span>
          <span className="crm-drop__text">
            <b>{uploading ? `Đang tải lên ${uploading} file…` : over ? 'Thả file vào đây' : 'Kéo thả hợp đồng, báo giá, hồ sơ vào đây'}</b>
            <small>hoặc bấm để chọn · PDF, Word, Excel, PowerPoint, ảnh, ZIP · tối đa 15 MB/file · chỉ người quản trị mở được</small>
          </span>
          <input ref={picker} type="file" multiple accept={LADI_FILE_ACCEPT} hidden onChange={e => { add(e.target.files); e.target.value = ''; }} />
        </div>
      )}
      {err && <p className="crm-form-err" role="alert">{err}</p>}
      {docs.length > 0 ? (
        <ul className="crm-docs">
          {docs.map(f => {
            const { ext, kind } = docKind(f.name);
            return (
              <li key={f.id} className="crm-doc">
                <span className={`crm-doc__ext is-${kind}`} aria-hidden="true">{ext}</span>
                <div className="crm-doc__main">
                  <a href={fileUrl(f)} target="_blank" rel="noopener" title={f.name}>{f.name}</a>
                  <small>{/b[aá]o[\s_-]*gi[aá]|quotation|quote/i.test(f.name) && <b className="crm-doc__tag">Báo giá</b>}{[fileSize(f.size), fileDay(f.at)].filter(Boolean).join(' · ')}</small>
                </div>
                <a className="crm-doc__btn" href={fileUrl(f, true)} aria-label={`Tải ${f.name}`} title="Tải về"><Download size={15} /></a>
                {canWrite && <button type="button" className="crm-doc__btn is-del" onClick={() => remove(f)} disabled={busy} aria-label={`Xoá ${f.name}`} title="Xoá"><Trash2 size={15} /></button>}
              </li>
            );
          })}
        </ul>
      ) : !canWrite && <p className="crm-empty"><FolderOpen size={18} aria-hidden="true" /> Chưa có tài liệu.</p>}
    </Card>
  );
}

/** Hợp đồng nhập theo cách cũ (số, hiệu lực, giá trị, đã thu, file): chỉ xem / sửa / xoá. */
function ContractsCard({ customer: cur, canWrite, busy, onEdit, onSave: save }: { customer: CrmCustomer; canWrite: boolean; busy: boolean; onEdit: (k: CrmContract) => void; onSave: SaveFn }) {
  const base = input(cur);
  async function removeContract(k: CrmContract) {
    if (!(await ask(`Xoá hợp đồng ${k.number || k.title}?`, { body: 'File đính kèm của hợp đồng cũng bị xoá. Dịch vụ gắn với hợp đồng này vẫn giữ lại.', confirmLabel: 'Xoá hợp đồng' }))) return;
    await save({ ...base, contracts: base.contracts.filter(c => c.id !== k.id), items: base.items.map(i => (i.contractId === k.id ? { ...i, contractId: '' } : i)) }, 'Đã xoá hợp đồng.');
  }
  return (
    <Card title={<span className="crm-card-title"><FileSignature size={17} aria-hidden="true" /> Hợp đồng đã nhập trước đây</span>} description="Thông tin hợp đồng nhập theo cách cũ. Tài liệu mới chỉ cần thả vào khung File hợp đồng & tài liệu ở trên.">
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
                      { label: 'Thêm / gỡ tài liệu', icon: <Upload size={15} />, onSelect: () => onEdit(k) },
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
  );
}

/** Thông tin khách: lưới 2 cột như hồ sơ hội viên DANAVA Studio. */
function InfoCard({ customer: cur, canWrite, onEdit }: { customer: CrmCustomer; canWrite: boolean; onEdit: () => void }) {
  const row = (icon: ReactNode, label: string, value: ReactNode, extra?: ReactNode) => (
    <div className="crm-info__row"><dt>{icon}{label}</dt><dd>{value || '—'}{extra}</dd></div>
  );
  return (
    <Card title={<span className="crm-card-title"><IdCard size={17} aria-hidden="true" /> Thông tin khách hàng</span>}
      actions={canWrite && <Button size="sm" onClick={onEdit}><Pencil size={14} /> Sửa</Button>}>
      <dl className="crm-info">
        {row(<Phone size={15} aria-hidden="true" />, 'Điện thoại', cur.phone && <a href={`tel:${cur.phone.replace(/[^\d+]/g, '')}`}>{cur.phone}</a>)}
        {row(<Mail size={15} aria-hidden="true" />, 'Email', cur.email && <a href={`mailto:${cur.email}`}>{cur.email}</a>,
          cur.noRemind ? <small className="crm-hint">Đã tắt email nhắc gia hạn tự động</small> : !cur.email && cur.items.some(i => i.end && !i.stopped) ? <small className="crm-hint crm-hint--warn">Thêm email để khách được nhắc gia hạn tự động</small> : null)}
        {row(<UserRound size={15} aria-hidden="true" />, cur.kind === 'company' ? 'Người liên hệ' : 'Chức vụ / nơi làm việc', cur.contact)}
        {row(<Building2 size={15} aria-hidden="true" />, 'Loại khách', CRM_KIND[cur.kind].label)}
        {row(<MapPin size={15} aria-hidden="true" />, 'Địa chỉ', cur.address)}
        {row(<Hash size={15} aria-hidden="true" />, 'Mã số thuế', cur.taxCode)}
        {row(<UserRound size={15} aria-hidden="true" />, 'Người phụ trách', cur.owner)}
        {row(<Hash size={15} aria-hidden="true" />, 'Nguồn khách', cur.source)}
        {row(<CalendarDays size={15} aria-hidden="true" />, 'Ngày thêm', new Date(cur.createdAt).toLocaleDateString('vi-VN'))}
        {row(<RotateCcw size={15} aria-hidden="true" />, 'Cập nhật', `${timeAgo(cur.updatedAt)}${cur.updatedBy ? ` bởi ${cur.updatedBy}` : ''}`)}
        <SenderRow mailbox={cur.mailbox} />
        <div className="crm-info__row crm-info__row--wide"><dt><Pencil size={15} aria-hidden="true" />Ghi chú</dt><dd className="crm-pre">{cur.note || '—'}</dd></div>
      </dl>
    </Card>
  );
}

function BackButton({ onBack }: { onBack: () => void }) {
  return <div className="crm-back"><Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={15} /> Danh sách khách hàng</Button></div>;
}

/* ================================================================ Nhật ký chăm sóc */
function NotesCard({ customer, canWrite, busy, onSave, box }: { customer: CrmCustomer; canWrite: boolean; busy: boolean; onSave: (next: CrmInput, done: string) => Promise<true | string>; box?: RefObject<HTMLTextAreaElement | null> }) {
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
    <Card title={<span className="crm-card-title"><NotebookPen size={17} aria-hidden="true" /> Nhật ký chăm sóc</span>} description="Gọi điện, gặp khách, báo giá, nhắc gia hạn…">
      {canWrite && (
        <div className="crm-note-add">
          <textarea ref={box} rows={3} value={text} maxLength={2000} placeholder="Ví dụ: Đã gọi nhắc gia hạn, khách hẹn chuyển khoản thứ Sáu." aria-label="Ghi chú mới"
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
export function Field({ label, children, wide, hint }: { label: string; children: ReactNode; wide?: boolean; hint?: string }) {
  return <label className={`ldp-field${wide ? ' ldp-field--wide' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
export function MoneyInput({ value, onChange, label }: { value: number; onChange: (n: number) => void; label?: string }) {
  return (
    <span className="ldp-money">
      <input inputMode="numeric" aria-label={label} value={value ? value.toLocaleString('vi-VN') : ''} placeholder="0"
        onChange={e => { const n = Number(e.target.value.replace(/\D/g, '').slice(0, 13)); onChange(Number.isFinite(n) ? n : 0); }} />
      <span>đ</span>
    </span>
  );
}

/** Khung hộp thoại có nút Lưu: hiện lỗi máy chủ ngay trong hộp thoại, giữ nguyên dữ liệu đang nhập. */
export function FormModal({ title, onClose, onSave, children, saveLabel = 'Lưu', size = 'md' }: { title: string; onClose: () => void; onSave: () => Promise<void>; children: ReactNode; saveLabel?: string; size?: 'md' | 'lg' }) {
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
  // Thời hạn đang chọn trên thanh: số tháng, 0 = không hạn, -1 = ngày tự chọn
  const [months, setMonths] = useState(() => (!value.end ? 0 : isNew ? 12 : -1));
  const set = (p: Partial<CrmItem>) => setV(x => ({ ...x, ...p }));
  const term = (m: number) => { setMonths(m); set({ end: m ? addMonths(v.start || today(), m) : '', ...(m > 0 ? { cycle: cycleOf(m) } : {}) }); };
  const picks = products.slice(0, 6);
  return (
    <FormModal title={isNew ? 'Thêm sản phẩm / dịch vụ' : `Sửa ${value.name}`} onClose={onClose} saveLabel={isNew ? 'Thêm sản phẩm' : 'Lưu'}
      onSave={() => { if (!v.name.trim()) throw Error('Nhập tên sản phẩm / dịch vụ.'); if (v.start && v.end && v.end < v.start) throw Error('Ngày hết hạn phải sau ngày bắt đầu.'); const link = (v.link || '').trim() ? normalizeUrl(v.link) : ''; if ((v.link || '').trim() && !link) throw Error('Link sản phẩm chưa đúng (ví dụ: abc.vn hoặc https://…).'); return onSave({ ...v, link }); }}>
      <Field label="Sản phẩm / dịch vụ *">
        <span className="crm-ifield"><Package size={16} aria-hidden /><input value={v.name} maxLength={120} list="crm-products" onChange={e => set({ name: e.target.value })} autoFocus={isNew} placeholder="Website, DANAVA Studio…" /></span>
        <datalist id="crm-products">{products.map(p => <option key={p} value={p} />)}</datalist>
      </Field>
      <Field label="Gói / chi tiết"><span className="crm-ifield"><Sparkles size={16} aria-hidden /><input value={v.plan} maxLength={160} placeholder="Gói Pro, tên miền abc.vn…" onChange={e => set({ plan: e.target.value })} /></span></Field>
      {picks.length > 0 && (
        <div className="crm-picks ldp-field--wide" role="group" aria-label="Chọn nhanh sản phẩm">
          {picks.map(o => <button key={o} type="button" className={`crm-pick${v.name === o ? ' is-on' : ''}`} aria-pressed={v.name === o} onClick={() => set({ name: v.name === o ? '' : o })}>{o}</button>)}
        </div>
      )}
      <Field label="Link sản phẩm" wide><span className="crm-ifield"><Link2 size={16} aria-hidden /><input type="url" inputMode="url" value={v.link} maxLength={500} placeholder="abc.vn, link app, Google Drive… (không bắt buộc)" onChange={e => set({ link: e.target.value })} /></span></Field>
      <div className="ldp-field ldp-field--wide">
        <span>Thời gian sử dụng</span>
        <div className="crm-seg" role="group" aria-label="Thời hạn">
          {TERMS.map(([m, label]) => <button key={m} type="button" className={months === m ? 'is-on' : ''} aria-pressed={months === m} onClick={() => term(m)}>{label}</button>)}
        </div>
        <div className="crm-span">
          <label><small>Từ ngày</small><input type="date" value={v.start} onChange={e => set({ start: e.target.value, end: months > 0 ? addMonths(e.target.value, months) : v.end })} /></label>
          <span className="crm-span__arrow" aria-hidden>→</span>
          <label><small>Đến ngày</small><input type="date" value={v.end} min={v.start || undefined} onChange={e => { setMonths(e.target.value ? -1 : 0); set({ end: e.target.value }); }} /></label>
          <p className="crm-span__sum"><CalendarDays size={14} aria-hidden />{v.end ? <>Hết hạn <b>{vnDate(v.end)}</b>{months > 0 && <> · {TERMS.find(t => t[0] === months)?.[1]}</>}</> : <b>Không thời hạn</b>}</p>
        </div>
      </div>
      <Field label="Cách tính tiền">
        <select value={v.cycle} onChange={e => set({ cycle: e.target.value as CrmCycle })}>
          {(Object.keys(CRM_CYCLE) as CrmCycle[]).map(c => <option key={c} value={c}>{CRM_CYCLE[c].label}</option>)}
        </select>
      </Field>
      <Field label={v.cycle === 'once' ? 'Giá' : `Giá ${CRM_CYCLE[v.cycle].short.replace('/', 'mỗi ')}`}><MoneyInput value={v.price} onChange={price => set({ price, owed: Math.min(v.owed || 0, price) })} label="Giá" /></Field>
      {v.price > 0 && <Field label="Khách còn nợ (kỳ này)"><MoneyInput value={v.owed || 0} onChange={owed => set({ owed: Math.min(owed, v.price) })} label="Còn nợ" /></Field>}
      {contracts.length > 0 && (
        <Field label="Thuộc hợp đồng" wide>
          <select value={v.contractId} onChange={e => set({ contractId: e.target.value })}>
            <option value="">Chưa gắn hợp đồng</option>
            {contracts.map(k => <option key={k.id} value={k.id}>{k.number ? `HĐ ${k.number}` : k.title}{k.number && k.title ? ` — ${k.title}` : ''}</option>)}
          </select>
        </Field>
      )}
      <Field label="Ghi chú" wide><textarea rows={2} value={v.note} maxLength={1000} placeholder="Không bắt buộc" onChange={e => set({ note: e.target.value })} /></Field>
      <label className={`crm-switch ldp-field--wide${v.stopped ? ' is-on' : ''}`}>
        <input type="checkbox" checked={v.stopped} onChange={e => set({ stopped: e.target.checked })} />
        <span className="crm-switch__track" aria-hidden="true"><i /></span>
        <span><b>Khách đã ngừng dùng</b><small>Không gia hạn nữa, không gửi email nhắc cho dịch vụ này</small></span>
      </label>
    </FormModal>
  );
}
/** Hợp đồng nhập theo cách cũ: chỉ còn chỗ thêm / gỡ tài liệu, không phải điền thông tin. */
function ContractForm({ value, onClose, onSave }: { value: CrmContract; onClose: () => void; onSave: (v: CrmContract) => Promise<void> }) {
  const [files, setFiles] = useState(value.files);
  return (
    <FormModal title={`Tài liệu hợp đồng ${value.number || value.title}`} onClose={onClose} saveLabel="Lưu" onSave={() => onSave({ ...value, files })}>
      <div className="ldp-field ldp-field--wide"><FileDrop files={files} onChange={setFiles} /></div>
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
        <b>{busy ? `Đang tải lên ${busy} file…` : 'Kéo thả tài liệu vào đây'}</b>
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
    <div className="crm-info__row"><dt><Send size={15} aria-hidden="true" />Gửi nhắc từ</dt>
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

/** Nút "Hộp thư gửi" dùng ở nơi khác (Webinar → Cài đặt → Email tự động): cùng danh sách hộp thư với Nhắc gia hạn.
 *  Chưa có hộp thư nào → nút mở thẳng form thêm Gmail (đặt làm mặc định). onChanged chạy sau khi đóng hộp thoại. */
export function SenderMailboxButton({ onChanged }: { onChanged?: () => void }) {
  const canManage = useCan('system.manage');
  const { info, error } = useSenders();
  const [open, setOpen] = useState(false);
  if (!info) return error ? <span className="crm-hint--warn">{error}</span> : null;
  const none = !info.mailboxes.length;
  if (!canManage && none) return <span className="crm-hint">Nhờ quản trị hệ thống thêm hộp thư Gmail gửi email.</span>;
  return (
    <>
      <Button size="sm" variant={none ? 'primary' : 'secondary'} onClick={() => setOpen(true)}>
        {none ? <><Plus size={14} /> Thêm hộp thư Gmail</> : <><Inbox size={14} /> Hộp thư gửi ({info.mailboxes.length})</>}
      </Button>
      {open && <MailboxManager info={info} canManage={canManage} startAdding={none && canManage} onClose={() => { setOpen(false); onChanged?.(); }} />}
    </>
  );
}

function MailboxManager({ info, canManage, onClose, startAdding = false }: { info: RemindInfo; canManage: boolean; onClose: () => void; startAdding?: boolean }) {
  const [edit, setEdit] = useState<{ id: string; value: MailboxInput } | null>(startAdding ? { id: '', value: { ...emptyBox(), isDefault: !info.mailboxes.length && !info.env } } : null);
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
        onSaved={m => { setEdit(null); setMsg({ text: edit.id ? `Đã lưu ${m.email}.` : `Đã thêm ${m.email}. Nên bấm “Gửi thử” để kiểm tra.` }); refreshSenders(); }} />}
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
      <div className="mbx-steps">
        <b><KeyRound size={16} aria-hidden="true" /> Cách lấy mật khẩu ứng dụng Gmail</b>
        <ol>
          <li>Đăng nhập Gmail sẽ dùng để gửi</li>
          <li>Bật <b>Xác minh 2 bước</b> cho tài khoản</li>
          <li>Mở trang <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer">Mật khẩu ứng dụng <ExternalLink size={11} aria-hidden="true" /></a> của Google</li>
          <li>Đặt tên “DANAVA CRM”, sao chép 16 chữ cái</li>
        </ol>
        <small>Mật khẩu được mã hoá khi lưu và không hiện lại.</small>
      </div>
      <p className="mbx-sec">Thông tin hộp thư</p>
      <Field label="Tên đơn vị *" wide hint="Hiện ở tên người gửi và chữ ký email, ví dụ: Nhà xe Phương Nam."><input value={v.name} maxLength={80} onChange={e => set({ name: e.target.value })} autoFocus /></Field>
      <Field label={other ? 'Địa chỉ email *' : 'Địa chỉ Gmail *'}><input type="email" value={v.email} maxLength={160} placeholder="nhaxe@gmail.com" autoComplete="off" onChange={e => set({ email: e.target.value })} /></Field>
      <Field label={id ? 'Mật khẩu ứng dụng (để trống = giữ nguyên)' : 'Mật khẩu ứng dụng *'} hint="16 chữ cái Google cấp, không phải mật khẩu Gmail.">
        <input type="password" value={pass} maxLength={200} autoComplete="new-password" placeholder="xxxx xxxx xxxx xxxx" onChange={e => setPass(e.target.value)} />
      </Field>
      {other && <>
        <Field label="Máy chủ SMTP"><input value={v.host} maxLength={120} placeholder="mail.tenmien.vn" onChange={e => set({ host: e.target.value })} /></Field>
        <Field label="Cổng"><select value={v.port} onChange={e => set({ port: Number(e.target.value) })}><option value={465}>465 (SSL)</option><option value={587}>587 (STARTTLS)</option></select></Field>
      </>}
      <p className="mbx-sec">Hiển thị trong email</p>
      <Field label="Hotline ghi trong email"><input type="tel" value={v.phone} maxLength={40} placeholder="0905 xxx xxx" onChange={e => set({ phone: e.target.value })} /></Field>
      <Field label="Email nhận khi khách trả lời" hint="Để trống = về chính hộp thư này."><input type="email" value={v.replyTo} maxLength={160} placeholder="Để trống nếu dùng chính hộp thư này" onChange={e => set({ replyTo: e.target.value })} /></Field>
      <div className="mbx-opts">
        <label className="mbx-opt"><input type="checkbox" checked={v.isDefault} onChange={e => set({ isDefault: e.target.checked })} /><span>Hộp thư mặc định<small>Dùng cho khách chưa chọn hộp thư gửi</small></span></label>
        <label className="mbx-opt"><input type="checkbox" checked={other} onChange={e => { setOther(e.target.checked); if (!e.target.checked) set({ host: GMAIL_HOST, port: 465 }); }} /><span>Không phải Gmail<small>Nhập máy chủ SMTP riêng của tên miền</small></span></label>
      </div>
    </FormModal>
  );
}
