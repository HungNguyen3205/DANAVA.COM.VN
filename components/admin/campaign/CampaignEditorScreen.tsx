'use client';
/**
 * Trình sửa một chiến dịch: thanh công cụ (lưu nháp, xuất bản / hẹn giờ, tạm dừng, lưu trữ, xem trước) + 3 tab:
 * Thiết kế (CampaignDesigner) · Cài đặt & SEO · Phiên bản.
 * Lưu nháp gửi kèm `base` = phiên bản lúc mở: người khác vừa lưu → máy chủ trả 409, hỏi tải lại hay ghi đè.
 * Thông tin (tên, đường dẫn, danh mục, phụ trách, thời gian) lưu bằng PATCH; phần có bản nháp (khối, theme, SEO, webinar, nút dính) lưu bằng PUT.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Archive, ArchiveRestore, ArrowLeft, CalendarClock, ExternalLink, Eye, Pause, Play, Rocket, Save, Trash2 } from 'lucide-react';
import type { Service } from '@/lib/content';
import { CAMPAIGN_STATUS, hasUnpublished, validCampaignSlug, type Campaign, type CampaignDoc } from '@/lib/campaign';
import type { CampaignCtx } from '@/components/site/campaign/contract';
import CampaignDesigner from './CampaignDesigner';
import { ActionMenu, Button, ErrorState, LoadingState, Modal, StatusBadge, TabBar, ask, type MenuAction } from '../kit';
import { useCan, useQueryParam } from '../ui';
import { ApiError, campaignApi, errText, fmtTime, fromLocalInput, toLocalInput, type CampaignDetail, type WebinarOption } from './api';
import CampaignSettings, { type CampaignMetaDraft } from './CampaignSettings';
import CampaignVersions from './CampaignVersions';
import { statusTone } from './CampaignsScreen';

const TABS = [{ id: 'thiet-ke', label: 'Thiết kế' }, { id: 'cai-dat', label: 'Cài đặt & SEO' }, { id: 'phien-ban', label: 'Phiên bản' }];

const metaOf = (c: Campaign): CampaignMetaDraft => ({ name: c.name, slug: c.slug, category: c.category, owner: c.owner, startsAt: c.startsAt, endsAt: c.endsAt });

export default function CampaignEditorScreen({ id, services, webinars, onBack, onDeleted, onDirty }: {
  id: string; services: Service[]; webinars: WebinarOption[]; onBack: () => void; onDeleted: () => void; onDirty?: (dirty: boolean) => void;
}) {
  const [detail, setDetail] = useState<CampaignDetail | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setError('');
    campaignApi.get(id).then(setDetail, e => setError(errText(e)));
  }, [id]);
  useEffect(load, [load]);
  if (error) return <ErrorState retry={load}>{error}</ErrorState>;
  if (!detail) return <LoadingState label="Đang mở chiến dịch…" />;
  return <Editor detail={detail} services={services} webinars={webinars} onBack={onBack} onDeleted={onDeleted} onDirty={onDirty} />;
}

function Editor({ detail, services, webinars, onBack, onDeleted, onDirty }: {
  detail: CampaignDetail; services: Service[]; webinars: WebinarOption[]; onBack: () => void; onDeleted: () => void; onDirty?: (dirty: boolean) => void;
}) {
  const canDraft = useCan('content.draft'), canPublish = useCan('content.publish');
  const [server, setServer] = useState<Campaign>(detail.campaign);
  const [doc, setDoc] = useState<CampaignDoc>(detail.campaign.draft);
  const [meta, setMeta] = useState<CampaignMetaDraft>(metaOf(detail.campaign));
  const [tabId, setTab] = useQueryParam('tab', 'thiet-ke');
  const tab = TABS.some(t => t.id === tabId) ? tabId : 'thiet-ke';
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [ok, setOk] = useState('');
  const [conflict, setConflict] = useState<Campaign | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [versionsKey, setVersionsKey] = useState(0);

  const docDirty = useMemo(() => JSON.stringify(doc) !== JSON.stringify(server.draft), [doc, server.draft]);
  const metaDirty = JSON.stringify(meta) !== JSON.stringify(metaOf(server));
  const dirty = docDirty || metaDirty;
  const published = server.publishedVersion !== null;

  useEffect(() => { onDirty?.(dirty); }, [dirty, onDirty]);
  useEffect(() => () => onDirty?.(false), [onDirty]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  /** Bản máy chủ mới: cập nhật mốc so sánh; giữ phần người dùng còn đang sửa dở nếu muốn. */
  const adopt = (c: Campaign, keep: { doc?: boolean; meta?: boolean } = {}) => {
    setServer(c);
    if (!keep.doc) setDoc(c.draft);
    if (!keep.meta) setMeta(metaOf(c));
  };

  const ctx: CampaignCtx = useMemo(() => {
    const w = webinars.find(x => x.id === doc.webinarId);
    const same = !!detail.webinar && detail.webinar.id === doc.webinarId;
    return {
      campaign: server.slug,
      webinar: same ? detail.webinar : w ? { id: w.id, slug: w.slug, title: w.title } : null,
      sessions: same ? detail.sessions : [],
      preview: true
    };
  }, [webinars, doc.webinarId, detail.webinar, detail.sessions, server.slug]);

  /** Lưu cả thông tin (PATCH) và bản nháp (PUT). Trả bản mới nhất, hoặc null nếu lỗi / xung đột. */
  const save = async (base = server.version): Promise<Campaign | null> => {
    setBusy(true); setErr(''); setOk('');
    let cur = server;
    try {
      if (metaDirty) {
        if (!meta.name.trim()) throw new Error('Chưa nhập tên chiến dịch.');
        if (!validCampaignSlug(meta.slug)) throw new Error('Đường dẫn chỉ gồm chữ thường không dấu, số, gạch nối (3–80 ký tự).');
        const p: Parameters<typeof campaignApi.patch>[1] = {};
        const s0 = metaOf(server);
        for (const k of Object.keys(meta) as (keyof CampaignMetaDraft)[]) if (meta[k] !== s0[k]) (p as Record<string, unknown>)[k] = meta[k];
        cur = (await campaignApi.patch(server.id, p)).campaign;
        adopt(cur, { doc: true });
      }
      if (docDirty) {
        try {
          cur = (await campaignApi.saveDraft(server.id, doc, base)).campaign;
          adopt(cur);
          setConflict(null);
        } catch (e) {
          if (e instanceof ApiError && e.status === 409 && e.data.campaign) { setConflict(e.data.campaign as Campaign); setErr(e.message); return null; }
          throw e;
        }
      }
      setOk('Đã lưu bản nháp.');
      return cur;
    } catch (e) { setErr(errText(e)); return null; } finally { setBusy(false); }
  };

  const reloadLatest = async () => {
    if (!conflict) return;
    if (!(await ask('Tải bản mới nhất?', { body: 'Thay đổi chưa lưu của bạn ở Thiết kế và SEO sẽ bị bỏ.', confirmLabel: 'Tải bản mới nhất' }))) return;
    adopt(conflict, { meta: true }); setConflict(null); setErr('');
  };
  const overwrite = async () => {
    if (!conflict) return;
    if (!(await ask('Ghi đè bằng bản của bạn?', { body: `Bản người khác vừa lưu${conflict.updatedBy ? ` (${conflict.updatedBy})` : ''} sẽ bị thay bằng bản bạn đang sửa. Vẫn khôi phục được nếu bản đó đã từng xuất bản.`, confirmLabel: 'Ghi đè' }))) return;
    await save(conflict.version);
  };

  const act = async (body: Parameters<typeof campaignApi.action>[1], okText: string) => {
    setBusy(true); setErr(''); setOk('');
    try {
      const c = (await campaignApi.action(server.id, body)).campaign;
      adopt(c, { doc: docDirty, meta: metaDirty });
      setOk(okText);
      setVersionsKey(k => k + 1);
      return true;
    } catch (e) { setErr(errText(e)); return false; } finally { setBusy(false); }
  };

  const publish = async (at: number, note: string) => {
    if (dirty && !(await save())) return false;
    const done = await act({ action: 'publish', ...(at ? { at } : {}), ...(note.trim() ? { note: note.trim() } : {}) }, at ? `Đã hẹn xuất bản lúc ${fmtTime(at)}.` : 'Đã xuất bản. Trang đang chạy đã cập nhật.');
    return done;
  };

  const back = async () => { if (!dirty || await ask('Bỏ các thay đổi chưa lưu?', { confirmLabel: 'Bỏ thay đổi' })) onBack(); };

  const remove = async () => {
    if (!(await ask(`Xoá chiến dịch “${server.name}”?`, { body: 'Chỉ xoá được chiến dịch chưa từng xuất bản. Không hoàn tác.', confirmLabel: 'Xoá chiến dịch' }))) return;
    setBusy(true);
    try { await campaignApi.remove(server.id); onDirty?.(false); onDeleted(); } catch (e) { setErr(errText(e)); setBusy(false); }
  };

  const more: MenuAction[] = [
    { label: 'Tạm dừng (trang báo tạm dừng)', icon: <Pause size={15} />, hidden: !canPublish || !published || !(server.status === 'active' || server.status === 'scheduled'),
      onSelect: async () => { if (await ask('Tạm dừng chiến dịch?', { body: 'Khách vào trang sẽ thấy thông báo tạm dừng. Chạy lại bất cứ lúc nào.', confirmLabel: 'Tạm dừng', tone: 'primary' })) act({ action: 'pause' }, 'Đã tạm dừng chiến dịch.'); } },
    { label: 'Chạy lại', icon: <Play size={15} />, hidden: !canPublish || !published || server.status !== 'paused', onSelect: () => act({ action: 'resume' }, 'Chiến dịch đã chạy lại.') },
    { label: 'Lưu trữ', icon: <Archive size={15} />, hidden: !canPublish || server.status === 'archived',
      onSelect: async () => { if (await ask('Lưu trữ chiến dịch?', { body: 'Trang chiến dịch sẽ không còn hiện với khách. Bỏ lưu trữ được.', confirmLabel: 'Lưu trữ' })) act({ action: 'archive' }, 'Đã lưu trữ chiến dịch.'); } },
    { label: 'Bỏ lưu trữ', icon: <ArchiveRestore size={15} />, hidden: !canPublish || server.status !== 'archived', onSelect: () => act({ action: 'unarchive' }, published ? 'Đã bỏ lưu trữ (đang ở trạng thái Tạm dừng — bấm Chạy lại để hiện).' : 'Đã bỏ lưu trữ.') },
    { label: 'Xoá chiến dịch', icon: <Trash2 size={15} />, danger: true, hidden: !canPublish || !!server.publishedAt, onSelect: remove }
  ];

  const stateText = busy ? 'Đang lưu…' : dirty ? 'Chưa lưu' : !published ? 'Chưa xuất bản' : hasUnpublished(server) ? 'Nháp khác bản đang chạy' : 'Đã xuất bản';

  return (
    <div className={`wa-stack cpx cpx-editor${tab === 'thiet-ke' ? ' is-design' : ''}`}>
      <div className="wa-editor__bar cpx-bar">
        <Button size="sm" variant="ghost" onClick={back}><ArrowLeft size={15} /> Chiến dịch</Button>
        <b className="wa-editor__title" title={server.name}>{meta.name || server.name}</b>
        <StatusBadge tone={statusTone(server.status)}>{CAMPAIGN_STATUS[server.status].label}</StatusBadge>
        {server.status === 'scheduled' && server.publishAt && <small className="cpx-bar__note"><CalendarClock size={13} aria-hidden="true" /> {fmtTime(server.publishAt)}</small>}
        <span className={`cpx-bar__state${dirty ? ' is-dirty' : ''}`} role="status">{stateText}</span>
        <a className="ax-btn ax-btn--secondary ax-btn--sm" href={`/campaign/${server.slug}/?ban-nhap=1`} target="_blank" rel="noopener" title="Xem bản nháp đã lưu (chưa gồm thay đổi chưa lưu)"><Eye size={14} /> Xem trước</a>
        {published && (server.status === 'active' || server.status === 'scheduled' || server.status === 'paused') && (
          <a className="ax-btn ax-btn--ghost ax-btn--sm" href={`/campaign/${server.slug}/`} target="_blank" rel="noopener"><ExternalLink size={14} /> Trang thật</a>
        )}
        {canDraft && <Button size="sm" loading={busy && !publishing} disabled={!dirty || busy} onClick={() => save()}><Save size={14} /> Lưu nháp</Button>}
        {canPublish && <Button size="sm" variant="primary" disabled={busy || (!dirty && published && !hasUnpublished(server) && server.status !== 'draft')} onClick={() => setPublishing(true)}><Rocket size={14} /> Xuất bản</Button>}
        {more.some(m => !m.hidden) && <ActionMenu actions={more} label="Thao tác khác với chiến dịch" />}
      </div>
      {!canPublish && <p className="wa-hint">Tài khoản của bạn lưu được bản nháp; người có quyền xuất bản sẽ đưa lên trang thật.</p>}
      {err && (
        <p className="ldp-err" role="alert">{err}
          {conflict && <> <button type="button" className="wa-linkbtn" onClick={reloadLatest}>Tải bản mới nhất</button> · <button type="button" className="wa-linkbtn" onClick={overwrite}>Ghi đè bằng bản của tôi</button></>}
        </p>
      )}
      {ok && <p className="wa-hint cpx-ok" role="status">{ok}</p>}

      <TabBar tabs={TABS} value={tab} onChange={setTab} label="Các phần của chiến dịch" />

      {tab === 'thiet-ke' && <CampaignDesigner doc={doc} onChange={setDoc} campaign={server.slug} ctx={ctx} services={services} />}
      {tab === 'cai-dat' && <CampaignSettings campaign={server} meta={meta} onMeta={setMeta} doc={doc} onDoc={setDoc} webinars={webinars} canPublish={canPublish} />}
      {tab === 'phien-ban' && <CampaignVersions key={versionsKey} campaign={server} canPublish={canPublish} dirty={dirty}
        onRestored={(c, text) => { adopt(c, { meta: metaDirty }); setOk(text); setErr(''); setConflict(null); setVersionsKey(k => k + 1); }} />}

      <PublishModal open={publishing} onOpenChange={setPublishing} dirty={dirty} published={published} onPublish={publish} />
    </div>
  );
}

function PublishModal({ open, onOpenChange, dirty, published, onPublish }: {
  open: boolean; onOpenChange: (o: boolean) => void; dirty: boolean; published: boolean; onPublish: (at: number, note: string) => Promise<boolean>;
}) {
  const [mode, setMode] = useState<'now' | 'at'>('now');
  const [at, setAt] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setMode('now'); setAt(''); setNote(''); } }, [open]);
  const atMs = mode === 'at' ? fromLocalInput(at) : 0;
  const atBad = mode === 'at' && (!atMs || atMs <= Date.now());
  const go = async () => {
    setBusy(true);
    const done = await onPublish(atMs, note);
    setBusy(false);
    if (done) onOpenChange(false);
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Xuất bản chiến dịch"
      description={published ? 'Bản nháp hiện tại sẽ thay bản đang chạy. Bản cũ vẫn nằm trong tab Phiên bản để khôi phục.' : 'Trang /campaign/… sẽ hiện với khách sau khi xuất bản.'}
      footer={<>
        <Button variant="ghost" onClick={() => onOpenChange(false)}>Huỷ</Button>
        <Button variant="primary" loading={busy} disabled={atBad} onClick={go}>{mode === 'at' ? <><CalendarClock size={15} /> Hẹn giờ xuất bản</> : <><Rocket size={15} /> Xuất bản ngay</>}</Button>
      </>}>
      <div className="cpx-publish">
        {dirty && <p className="wa-note">Có thay đổi chưa lưu — sẽ lưu nháp trước rồi mới xuất bản.</p>}
        <fieldset className="cpx-radios">
          <legend className="ax-sr">Thời điểm xuất bản</legend>
          <label className={mode === 'now' ? 'is-on' : ''}><input type="radio" checked={mode === 'now'} onChange={() => setMode('now')} /> Xuất bản ngay</label>
          <label className={mode === 'at' ? 'is-on' : ''}><input type="radio" checked={mode === 'at'} onChange={() => setMode('at')} /> Hẹn giờ</label>
        </fieldset>
        {mode === 'at' && (
          <label className="ldp-field"><span>Thời điểm hiện trang (giờ Việt Nam)</span>
            <input type="datetime-local" value={at} min={toLocalInput(Date.now())} onChange={e => setAt(e.target.value)} />
            {at && atBad && <small className="wa-err">Chọn thời điểm trong tương lai.</small>}
          </label>
        )}
        <label className="ldp-field"><span>Ghi chú phiên bản (không bắt buộc)</span>
          <input value={note} maxLength={300} placeholder="vd. Đổi ảnh hero, thêm buổi 11/01" onChange={e => setNote(e.target.value)} />
        </label>
      </div>
    </Modal>
  );
}
