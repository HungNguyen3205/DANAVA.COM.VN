'use client';
/** Khách liên hệ: dữ liệu form gửi từ các website đã xuất bản trong không gian làm việc. Lọc theo website, trạng thái; tìm kiếm. */
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, RefreshCw, AlertTriangle, Phone, Mail, Info } from 'lucide-react';
import { api, ApiError, fmtDate, fold } from './client';
import { canEdit, useBuilder } from './BuilderGate';
import { EmptyArt, toast } from './ui';

type Lead = { id: string; siteId: string; siteName: string; pagePath: string; name: string; phone: string; email: string; message: string; status: 'new' | 'contacting' | 'done'; createdAt: number; updatedBy: string };
const STATUS = [{ value: 'new', label: 'Mới' }, { value: 'contacting', label: 'Đang liên hệ' }, { value: 'done', label: 'Đã xử lý' }] as const;

export function LeadsScreen() {
  const { ws } = useBuilder();
  const params = useSearchParams();
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [q, setQ] = useState('');
  const [site, setSite] = useState(params.get('site') || '');
  const [status, setStatus] = useState<'' | Lead['status']>('');
  const editable = canEdit(ws);

  const load = useCallback(async () => {
    if (!ws) return;
    setError(null);
    try { setLeads((await api<{ leads: Lead[] }>(`/api/builder/leads/?ws=${ws.id}`)).leads); }
    catch (e) { setError(e as ApiError); }
  }, [ws]);
  useEffect(() => { setLeads(null); load(); }, [load]);

  const sites = useMemo(() => [...new Map((leads || []).map(l => [l.siteId, l.siteName])).entries()], [leads]);
  const shown = useMemo(() => {
    const k = fold(q.trim());
    return (leads || []).filter(l => (!site || l.siteId === site) && (!status || l.status === status) && (!k || fold(`${l.name} ${l.phone} ${l.email} ${l.message}`).includes(k)));
  }, [leads, q, site, status]);

  async function setLeadStatus(l: Lead, s: Lead['status']) {
    const prev = l.status;
    setLeads(x => x?.map(y => (y.id === l.id ? { ...y, status: s } : y)) || null);
    try { await api('/api/builder/leads/', { method: 'PATCH', body: { id: l.id, status: s } }); }
    catch (e) { setLeads(x => x?.map(y => (y.id === l.id ? { ...y, status: prev } : y)) || null); toast((e as Error).message, 'error'); }
  }

  return (
    <div className="bd-page">
      <div className="bd-page__head">
        <div>
          <h1>Khách liên hệ</h1>
          <p>Thông tin khách để lại qua form trên các website đã xuất bản. Dữ liệu được lưu trước khi báo “gửi thành công” cho khách.</p>
        </div>
        <button className="bd-btn" onClick={load}><RefreshCw aria-hidden="true" /> Làm mới</button>
      </div>
      <p className="bd-note"><Info aria-hidden="true" /><span>Email thông báo khi có khách mới: <b>chưa cấu hình</b>. Khách liên hệ vẫn được lưu đầy đủ tại đây.</span></p>
      <div className="bd-toolbar">
        <label className="bd-search"><Search aria-hidden="true" /><span className="bd-sr">Tìm khách</span><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm theo tên, số điện thoại, nội dung" /></label>
        <label className="bd-inline-select"><span>Website</span><select value={site} onChange={e => setSite(e.target.value)}><option value="">Tất cả website</option>{sites.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <div className="bd-chips" role="group" aria-label="Lọc theo trạng thái">
          <button className={`bd-chip ${!status ? 'is-on' : ''}`} aria-pressed={!status} onClick={() => setStatus('')}>Tất cả</button>
          {STATUS.map(s => <button key={s.value} className={`bd-chip ${status === s.value ? 'is-on' : ''}`} aria-pressed={status === s.value} onClick={() => setStatus(s.value)}>{s.label} ({(leads || []).filter(l => l.status === s.value && (!site || l.siteId === site)).length})</button>)}
        </div>
      </div>
      {error ? (
        <div className="bd-state" role="alert"><AlertTriangle aria-hidden="true" className="bd-state__icon" /><h2>Chưa tải được khách liên hệ</h2><p>{error.message}</p><button className="bd-btn" onClick={load}>Thử lại</button></div>
      ) : !leads ? (
        <p className="bd-muted" role="status">Đang tải…</p>
      ) : !leads.length ? (
        <div className="bd-empty"><EmptyArt kind="leads" /><h2>Chưa có khách liên hệ</h2><p>Khi website đã xuất bản có khối “Form liên hệ”, thông tin khách gửi sẽ xuất hiện ở đây.</p></div>
      ) : !shown.length ? (
        <div className="bd-empty bd-empty--small"><EmptyArt kind="search" /><h2>Không có khách phù hợp</h2><button className="bd-btn" onClick={() => { setQ(''); setSite(''); setStatus(''); }}>Bỏ lọc</button></div>
      ) : (
        <ul className="bd-leads">
          {shown.map(l => (
            <li key={l.id} className={`bd-lead bd-lead--${l.status}`}>
              <div className="bd-lead__who">
                <strong>{l.name}</strong>
                <a href={`tel:${l.phone.replace(/[^0-9+]/g, '')}`}><Phone aria-hidden="true" /> {l.phone}</a>
                {l.email && <a href={`mailto:${l.email}`}><Mail aria-hidden="true" /> {l.email}</a>}
              </div>
              <div className="bd-lead__msg">{l.message ? <p>{l.message}</p> : <p className="bd-muted">Không có nội dung.</p>}
                <small>{l.siteName} · trang {l.pagePath ? `/${l.pagePath}/` : 'chủ'} · {fmtDate(l.createdAt)}</small>
              </div>
              <label className="bd-lead__status"><span className="bd-sr">Trạng thái của {l.name}</span>
                <select value={l.status} disabled={!editable} onChange={e => setLeadStatus(l, e.target.value as Lead['status'])}>{STATUS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select>
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
