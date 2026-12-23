'use client';
/**
 * DANAVA CAMPAIGN → Chiến dịch: Tổng quan (?xem=tong-quan, CampaignDashboard) · danh sách (lọc, tìm, nhân bản, xem trước, xoá bản chưa từng xuất bản) và trình sửa từng chiến dịch (?id=).
 * Dữ liệu thật từ /api/admin/campaigns (components/site/campaign/contract.ts); không lưu chung với nháp website.
 */
import '../../../app/admin/campaign-admin.css';
import { useCallback, useEffect, useState } from 'react';
import { Copy, ExternalLink, Eye, Pencil, Plus, Trash2, Users } from 'lucide-react';
import type { Service } from '@/lib/content';
import { CAMPAIGN_CATEGORIES, CAMPAIGN_STATUS, hasUnpublished, publicState, type CampaignStatus } from '@/lib/campaign';
import type { CampaignListItem } from '@/lib/campaign-db';
import { Button, ErrorState, LoadingState, PageHeader, StatusBadge, TabBar, ask, type Tone } from '../kit';
import { Empty, SearchBar, matches, useCan, usePaged, useQueryParam } from '../ui';
import { campaignApi, errText, fmtTime, type CampaignListResponse } from './api';
import CreateCampaignModal from './CreateCampaignModal';
import CampaignEditorScreen from './CampaignEditorScreen';
import CampaignDashboard from './CampaignDashboard';

const VIEWS = [{ id: 'tong-quan', label: 'Tổng quan' }, { id: 'danh-sach', label: 'Danh sách' }];

export const statusTone = (s: CampaignStatus) => CAMPAIGN_STATUS[s].tone as Tone;

export default function CampaignsScreen({ services, onDirty }: { services: Service[]; onDirty?: (dirty: boolean) => void }) {
  const [id, setId] = useQueryParam('id');
  const [, setTab] = useQueryParam('tab');
  const close = () => { setTab(''); setId('', true); load(); };
  const [data, setData] = useState<CampaignListResponse | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setError('');
    campaignApi.list().then(setData, e => setError(errText(e)));
  }, []);
  useEffect(load, [load]);
  useEffect(() => { if (!id) onDirty?.(false); }, [id, onDirty]);

  if (error) return <ErrorState retry={load}>{error}</ErrorState>;
  if (!data) return <LoadingState />;
  if (id) return <CampaignEditorScreen key={id} id={id} services={services} webinars={data.webinars} onDirty={onDirty}
    onBack={close} onDeleted={close} />;
  return <CampaignList data={data} reload={load} open={cid => { setTab(''); setId(cid, true); }} />;
}

function CampaignList({ data, reload, open }: { data: CampaignListResponse; reload: () => void; open: (id: string) => void }) {
  const canDraft = useCan('content.draft'), canPublish = useCan('content.publish');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [creating, setCreating] = useState(false);
  const [view, setView] = useQueryParam('xem', 'danh-sach');
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const all = data.campaigns;
  const shown = all.filter(c => matches(q, c.name, c.slug, c.category, c.owner, c.description)
    && (status ? c.status === status : c.status !== 'archived') && (!category || c.category === category));
  const { slice, pager } = usePaged(shown, 20);
  const archived = all.filter(c => c.status === 'archived').length;

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true); setMsg('');
    try { await fn(); if (ok) setMsg(ok); reload(); } catch (e) { setMsg(errText(e)); } finally { setBusy(false); }
  };
  const remove = async (c: CampaignListItem) => {
    if (await ask(`Xoá chiến dịch “${c.name}”?`, { body: 'Chỉ xoá được chiến dịch chưa từng xuất bản. Không hoàn tác.', confirmLabel: 'Xoá chiến dịch' }))
      run(() => campaignApi.remove(c.id), 'Đã xoá chiến dịch.');
  };

  return (
    <div className="wa-stack cpx">
      <PageHeader title="Chiến dịch" description="Trang chiến dịch tại /campaign/{đường-dẫn}/: dựng bằng khối, theme và SEO riêng, gắn webinar để nhận đăng ký thật. Sửa bản nháp không ảnh hưởng trang đang chạy."
        actions={canDraft && <Button variant="primary" onClick={() => setCreating(true)}><Plus size={16} /> Tạo chiến dịch</Button>} />
      <TabBar tabs={VIEWS} value={view === 'tong-quan' ? 'tong-quan' : 'danh-sach'} onChange={id => setView(id === 'danh-sach' ? '' : id)} label="Cách xem chiến dịch" />
      {view === 'tong-quan' ? <CampaignDashboard open={open} /> : <>
      <SearchBar value={q} onChange={setQ} placeholder="Tìm theo tên, đường dẫn, người phụ trách…">
        <select aria-label="Lọc theo trạng thái" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">Mọi trạng thái (trừ lưu trữ)</option>
          {(Object.keys(CAMPAIGN_STATUS) as CampaignStatus[]).map(s => <option key={s} value={s}>{CAMPAIGN_STATUS[s].label}{s === 'archived' && archived ? ` (${archived})` : ''}</option>)}
        </select>
        <select aria-label="Lọc theo danh mục" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">Mọi danh mục</option>
          {CAMPAIGN_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </SearchBar>
      {msg && <p className="wa-hint" role="status">{msg}</p>}
      {slice.length ? (
        <div className="wa-list">
          {slice.map(c => {
            const live = publicState({ ...c, published: c.publishedVersion !== null ? true : null }) === 'live';
            const neverPublished = !c.publishedAt;
            return (
              <article key={c.id} className="wa-item cpx-item">
                <button type="button" className="cpx-item__thumb" onClick={() => open(c.id)} aria-label={`Mở ${c.name}`}>
                  {c.thumb ? <img src={c.thumb} alt="" /> : <span className="wa-item__ph" aria-hidden="true">{c.category || 'Chiến dịch'}</span>}
                </button>
                <div className="wa-item__body">
                  <div className="wa-item__tags">
                    <StatusBadge tone={statusTone(c.status)}>{CAMPAIGN_STATUS[c.status].label}</StatusBadge>
                    {c.category && <span>{c.category}</span>}
                    {c.publishedVersion !== null && hasUnpublished(c) && <span className="cpx-flag">Có thay đổi chưa xuất bản</span>}
                    {c.status === 'scheduled' && c.publishAt && <span>Hẹn {fmtTime(c.publishAt)}</span>}
                  </div>
                  <h3><button type="button" className="cpx-item__name" onClick={() => open(c.id)}>{c.name}</button></h3>
                  <p>/campaign/{c.slug}/ · <Users size={13} aria-hidden="true" /> <b>{c.leads}</b> người đăng ký · {c.blocks} khối{c.owner ? ` · phụ trách: ${c.owner}` : ''}</p>
                  <small>Sửa lần cuối {fmtTime(c.updatedAt)}{c.updatedBy ? ` bởi ${c.updatedBy}` : ''}</small>
                </div>
                <div className="wa-item__acts">
                  <Button size="sm" variant="primary" onClick={() => open(c.id)}><Pencil size={14} /> Mở</Button>
                  <a className="ax-btn ax-btn--secondary ax-btn--sm" href={`/campaign/${c.slug}/?ban-nhap=1`} target="_blank" rel="noopener"><Eye size={14} /> Xem trước</a>
                  {live && <a className="ax-btn ax-btn--secondary ax-btn--sm" href={`/campaign/${c.slug}/`} target="_blank" rel="noopener"><ExternalLink size={14} /> Xem trang</a>}
                  {canDraft && <Button size="sm" disabled={busy} onClick={() => run(() => campaignApi.duplicate(c.id), 'Đã nhân bản thành bản nháp mới.')}><Copy size={14} /> Nhân bản</Button>}
                  {canPublish && neverPublished && <Button size="sm" variant="ghost" disabled={busy} onClick={() => remove(c)}><Trash2 size={14} /> Xoá</Button>}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Empty title={all.length ? 'Không có chiến dịch nào khớp bộ lọc' : 'Chưa có chiến dịch'}
          action={!all.length && canDraft && <Button variant="primary" onClick={() => setCreating(true)}><Plus size={16} /> Tạo chiến dịch đầu tiên</Button>}>
          {all.length ? 'Thử đổi từ khoá hoặc bộ lọc (chiến dịch lưu trữ chỉ hiện khi lọc “Lưu trữ”).' : 'Tạo từ mẫu có sẵn rồi chỉnh trực quan ở tab Thiết kế.'}
        </Empty>
      )}
      {pager}
      </>}
      <CreateCampaignModal open={creating} onOpenChange={setCreating} templates={data.templates} onCreated={cid => { reload(); open(cid); }} />
    </div>
  );
}
