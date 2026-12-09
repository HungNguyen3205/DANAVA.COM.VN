'use client';
/** Màn hình "Website của tôi": danh sách website của không gian làm việc, tìm/lọc, thẻ hoặc danh sách, thao tác nhanh. */
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Eye, LayoutGrid, List, Settings, Copy, History, Inbox, Trash2, RotateCcw, ExternalLink, Search, RefreshCw, AlertTriangle, X } from 'lucide-react';
import type { SiteDoc } from '@/lib/builder/schema';
import { api, ApiError, fmtTime, fold } from './client';
import { canEdit, canManage, useBuilder } from './BuilderGate';
import { Confirm, EmptyArt, Menu, Thumb, toast } from './ui';

export type SiteCard = {
  id: string; name: string; slug: string; kind: 'landing' | 'multi'; template: string; status: 'draft' | 'published' | 'changed' | 'trashed';
  updatedAt: number; updatedBy: string; publishedAt: number | null; publishedVersion: number | null; newLeads: number; preview: SiteDoc; settings: { domain?: string };
};

const STATUS: Record<SiteCard['status'], { label: string; cls: string }> = {
  draft: { label: 'Bản nháp', cls: 'draft' },
  published: { label: 'Đã xuất bản', cls: 'live' },
  changed: { label: 'Có thay đổi chưa xuất bản', cls: 'changed' },
  trashed: { label: 'Trong thùng rác', cls: 'trash' }
};
const FILTERS = [
  { id: 'all', label: 'Tất cả' }, { id: 'draft', label: 'Bản nháp' }, { id: 'published', label: 'Đã xuất bản' }, { id: 'changed', label: 'Chưa xuất bản thay đổi' }, { id: 'trashed', label: 'Thùng rác' }
] as const;

export function StatusBadge({ status }: { status: SiteCard['status'] }) {
  return <span className={`bd-badge bd-badge--${STATUS[status].cls}`}>{STATUS[status].label}</span>;
}
export const publicUrl = (slug: string) => `/s/${slug}/`;

export function WebsitesScreen() {
  const { ws } = useBuilder();
  const router = useRouter();
  const params = useSearchParams();
  const [sites, setSites] = useState<SiteCard[] | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [q, setQ] = useState(params.get('q') || '');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [ask, setAsk] = useState<{ site: SiteCard; action: 'trash' | 'destroy' } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setQ(params.get('q') || ''); }, [params]);
  useEffect(() => { try { const v = localStorage.getItem('bw-view'); if (v === 'list' || v === 'grid') setView(v); } catch {} }, []);
  const chooseView = (v: 'grid' | 'list') => { setView(v); try { localStorage.setItem('bw-view', v); } catch {} };

  const load = useCallback(async () => {
    if (!ws) return;
    setError(null);
    try { setSites((await api<{ sites: SiteCard[] }>(`/api/builder/sites/?ws=${ws.id}`)).sites); }
    catch (e) { setError(e as ApiError); }
  }, [ws]);
  useEffect(() => { setSites(null); load(); }, [load]);

  const shown = useMemo(() => {
    if (!sites) return [];
    const k = fold(q.trim());
    return sites.filter(s => (filter === 'trashed' ? s.status === 'trashed' : s.status !== 'trashed' && (filter === 'all' || s.status === filter)))
      .filter(s => !k || fold(`${s.name} ${s.slug} ${s.settings.domain || ''}`).includes(k));
  }, [sites, q, filter]);
  const live = sites?.filter(s => s.status !== 'trashed') || [];
  const trashCount = (sites?.length || 0) - live.length;
  const newLeads = live.reduce((a, s) => a + s.newLeads, 0);
  const editable = canEdit(ws);

  async function act(site: SiteCard, action: 'duplicate' | 'trash' | 'restore' | 'destroy') {
    setBusy(true);
    try {
      if (action === 'destroy') await api(`/api/builder/sites/${site.id}/`, { method: 'DELETE' });
      else await api(`/api/builder/sites/${site.id}/`, { method: 'PATCH', body: { action } });
      toast({ duplicate: 'Đã nhân bản website.', trash: 'Đã đưa vào thùng rác. Bản công khai đã ngừng hiển thị.', restore: 'Đã khôi phục website.', destroy: 'Đã xóa vĩnh viễn website.' }[action]);
      setAsk(null);
      await load();
    } catch (e) { toast((e as Error).message, 'error'); }
    setBusy(false);
  }

  const menuFor = (s: SiteCard) => s.status === 'trashed'
    ? [
      { label: 'Khôi phục', icon: <RotateCcw aria-hidden="true" />, onClick: () => act(s, 'restore'), disabled: !editable },
      ...(canManage(ws) ? ['sep' as const, { label: 'Xóa vĩnh viễn', icon: <Trash2 aria-hidden="true" />, danger: true, onClick: () => setAsk({ site: s, action: 'destroy' }) }] : [])
    ]
    : [
      ...(s.publishedVersion ? [{ label: 'Mở trang đã xuất bản', icon: <ExternalLink aria-hidden="true" />, onClick: () => window.open(publicUrl(s.slug), '_blank', 'noopener') }] : []),
      { label: 'Cài đặt website', icon: <Settings aria-hidden="true" />, onClick: () => router.push(`/builder/w/${s.id}/cai-dat/`) },
      { label: 'Lịch sử phiên bản', icon: <History aria-hidden="true" />, onClick: () => router.push(`/builder/w/${s.id}/cai-dat/#phien-ban`) },
      { label: 'Khách liên hệ', icon: <Inbox aria-hidden="true" />, onClick: () => router.push(`/builder/khach/?site=${s.id}`) },
      { label: 'Nhân bản', icon: <Copy aria-hidden="true" />, onClick: () => act(s, 'duplicate'), disabled: !editable },
      'sep' as const,
      { label: 'Đưa vào thùng rác', icon: <Trash2 aria-hidden="true" />, danger: true, onClick: () => setAsk({ site: s, action: 'trash' }), disabled: !editable }
    ];

  return (
    <div className="bd-page">
      <div className="bd-page__head">
        <div>
          <h1>Website của tôi</h1>
          <p>Tạo website từ mẫu, chỉnh nội dung, lưu nháp và xuất bản khi đã sẵn sàng. {ws && <span className="bd-muted">Không gian: {ws.name}</span>}</p>
        </div>
        {editable && <Link href="/builder/tao-moi/" className="bd-btn bd-btn--cta bd-btn--lg"><Plus aria-hidden="true" /> Tạo website mới</Link>}
      </div>

      {sites && live.length > 0 && (
        <ul className="bd-stats" aria-label="Tổng quan">
          <li><strong>{live.length}</strong> website</li>
          <li><strong>{live.filter(s => s.status === 'published' || s.status === 'changed').length}</strong> đã xuất bản</li>
          <li><strong>{live.filter(s => s.status === 'changed').length}</strong> có thay đổi chưa xuất bản</li>
          <li><Link href="/builder/khach/"><strong>{newLeads}</strong> khách liên hệ mới</Link></li>
        </ul>
      )}

      <div className="bd-toolbar">
        <label className="bd-search">
          <Search aria-hidden="true" />
          <span className="bd-sr">Tìm theo tên hoặc địa chỉ</span>
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm theo tên hoặc địa chỉ" />
          {q && <button className="bd-icon-btn" onClick={() => { setQ(''); router.replace('/builder/'); }} aria-label="Xóa tìm kiếm"><X aria-hidden="true" /></button>}
        </label>
        <div className="bd-chips" role="group" aria-label="Lọc theo trạng thái">
          {FILTERS.map(f => (
            <button key={f.id} className={`bd-chip ${filter === f.id ? 'is-on' : ''}`} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}{f.id === 'trashed' && trashCount > 0 ? ` (${trashCount})` : ''}
            </button>
          ))}
        </div>
        <div className="bd-seg" role="group" aria-label="Kiểu hiển thị">
          <button aria-pressed={view === 'grid'} className={view === 'grid' ? 'is-on' : ''} onClick={() => chooseView('grid')} title="Dạng thẻ"><LayoutGrid aria-hidden="true" /><span className="bd-sr">Dạng thẻ</span></button>
          <button aria-pressed={view === 'list'} className={view === 'list' ? 'is-on' : ''} onClick={() => chooseView('list')} title="Dạng danh sách"><List aria-hidden="true" /><span className="bd-sr">Dạng danh sách</span></button>
        </div>
      </div>

      {error ? (
        <div className="bd-state" role="alert">
          <AlertTriangle aria-hidden="true" className="bd-state__icon" />
          <h2>{error.status === 0 ? 'Mất kết nối' : error.status === 403 || error.status === 404 ? 'Không có quyền truy cập' : 'Chưa tải được danh sách website'}</h2>
          <p>{error.message}</p>
          <button className="bd-btn" onClick={load}><RefreshCw aria-hidden="true" /> Thử lại</button>
        </div>
      ) : !sites ? (
        <div className={view === 'grid' ? 'bd-grid' : 'bd-rows'} aria-busy="true" aria-label="Đang tải">
          {[1, 2, 3].map(i => <div key={i} className="bd-card bd-card--skeleton"><div className="bd-thumb" /><div className="bd-skel" /><div className="bd-skel bd-skel--short" /></div>)}
        </div>
      ) : live.length === 0 && filter !== 'trashed' ? (
        <div className="bd-empty">
          <EmptyArt />
          <h2>Tạo website đầu tiên</h2>
          <p>Chỉ cần 3 bước: chọn mẫu theo ngành, nhập thông tin thương hiệu, rồi chỉnh nội dung trong trình soạn thảo.</p>
          <ol className="bd-steps">
            <li><span>1</span>Chọn mẫu hoặc trang trắng</li>
            <li><span>2</span>Nhập tên, logo, màu và liên hệ</li>
            <li><span>3</span>Sửa nội dung, xem trước, xuất bản</li>
          </ol>
          {editable ? <Link href="/builder/tao-moi/" className="bd-btn bd-btn--cta bd-btn--lg"><Plus aria-hidden="true" /> Tạo website mới</Link> : <p className="bd-muted">Bạn đang có quyền Chỉ xem trong không gian này.</p>}
          <Link href="/builder/mau/" className="bd-link">Hoặc xem kho mẫu trước</Link>
        </div>
      ) : shown.length === 0 ? (
        <div className="bd-empty bd-empty--small">
          <EmptyArt kind="search" />
          <h2>{filter === 'trashed' && !q ? 'Thùng rác trống' : 'Không có website phù hợp'}</h2>
          <p>{q ? <>Không tìm thấy website nào khớp “{q}”.</> : 'Thử chọn bộ lọc khác.'}</p>
          {(q || filter !== 'all') && <button className="bd-btn" onClick={() => { setQ(''); setFilter('all'); router.replace('/builder/'); }}>Xem tất cả website</button>}
        </div>
      ) : view === 'grid' ? (
        <ul className="bd-grid">
          {shown.map(s => (
            <li key={s.id} className={`bd-card ${s.status === 'trashed' ? 'is-trashed' : ''}`}>
              {/* Ảnh thu nhỏ chứa liên kết/nút của website: không lồng trong thẻ <a>, liên kết phủ lên trên */}
              <div className="bd-card__thumb">
                <Thumb doc={s.preview} />
                {s.status !== 'trashed' && <Link href={`/builder/w/${s.id}/`} className="bd-card__cover" tabIndex={-1} aria-hidden="true" />}
                {s.newLeads > 0 && <span className="bd-card__leads">{s.newLeads} khách mới</span>}
              </div>
              <div className="bd-card__body">
                <div className="bd-card__title"><h2>{s.name}</h2><Menu items={menuFor(s)} label={`Thao tác với ${s.name}`} /></div>
                <p className="bd-card__url">{s.publishedVersion && s.status !== 'trashed' ? <a href={publicUrl(s.slug)} target="_blank" rel="noopener">{`/s/${s.slug}/`}</a> : <span>/s/{s.slug}/ · chưa xuất bản</span>}</p>
                <div className="bd-card__meta"><StatusBadge status={s.status} /><span>{s.kind === 'landing' ? 'Landing page' : 'Nhiều trang'}</span></div>
                <p className="bd-card__time">Sửa {fmtTime(s.updatedAt)}{s.updatedBy ? ` · ${s.updatedBy}` : ''}</p>
                {s.status === 'trashed'
                  ? <div className="bd-card__actions"><button className="bd-btn" onClick={() => act(s, 'restore')} disabled={!editable || busy}><RotateCcw aria-hidden="true" /> Khôi phục</button></div>
                  : <div className="bd-card__actions">
                    <Link className="bd-btn bd-btn--primary" href={`/builder/w/${s.id}/`}><Pencil aria-hidden="true" /> {editable ? 'Chỉnh sửa' : 'Mở'}</Link>
                    <a className="bd-btn" href={`/builder/xem-truoc/${s.id}/`} target="_blank" rel="noopener"><Eye aria-hidden="true" /> Xem trước</a>
                  </div>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="bd-table-wrap">
          <table className="bd-table">
            <thead><tr><th scope="col">Website</th><th scope="col">Trạng thái</th><th scope="col">Sửa lần cuối</th><th scope="col"><span className="bd-sr">Thao tác</span></th></tr></thead>
            <tbody>
              {shown.map(s => (
                <tr key={s.id}>
                  <td><div className="bd-row-site"><Thumb doc={s.preview} className="bd-thumb--mini" /><div><strong>{s.name}</strong><small>/s/{s.slug}/ · {s.kind === 'landing' ? 'Landing page' : 'Nhiều trang'}</small></div></div></td>
                  <td><StatusBadge status={s.status} />{s.newLeads > 0 && <small className="bd-muted"> · {s.newLeads} khách mới</small>}</td>
                  <td>{fmtTime(s.updatedAt)}<small className="bd-muted">{s.updatedBy}</small></td>
                  <td><div className="bd-row-actions">
                    {s.status !== 'trashed' && <Link className="bd-btn bd-btn--primary bd-btn--sm" href={`/builder/w/${s.id}/`}>{editable ? 'Chỉnh sửa' : 'Mở'}</Link>}
                    {s.status !== 'trashed' && <a className="bd-btn bd-btn--sm" href={`/builder/xem-truoc/${s.id}/`} target="_blank" rel="noopener">Xem trước</a>}
                    <Menu items={menuFor(s)} label={`Thao tác với ${s.name}`} />
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {ask && (
        <Confirm
          title={ask.action === 'trash' ? 'Đưa website vào thùng rác?' : 'Xóa vĩnh viễn website?'}
          text={ask.action === 'trash'
            ? <p><b>{ask.site.name}</b> sẽ ngừng hiển thị công khai ngay. Bạn có thể khôi phục từ mục Thùng rác bất cứ lúc nào.</p>
            : <p>Website <b>{ask.site.name}</b> và toàn bộ lịch sử phiên bản sẽ bị xóa, <b>không khôi phục được</b>. Khách liên hệ đã nhận vẫn được giữ lại.</p>}
          confirm={ask.action === 'trash' ? 'Đưa vào thùng rác' : 'Xóa vĩnh viễn'}
          danger busy={busy}
          onConfirm={() => act(ask.site, ask.action)}
          onClose={() => setAsk(null)}
        />
      )}
    </div>
  );
}
