'use client';
/**
 * Nội dung webinar: danh sách (tạo, nhân bản, xoá, xem trước) + trình sửa đủ 12 phần của trang đăng ký.
 * Lưu kèm mốc updatedAt lúc mở (base): người khác vừa lưu thì máy chủ báo, không ghi đè.
 * Xuất bản / hẹn giờ cần quyền xuất bản; tài khoản soạn bài chỉ lưu nháp.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, Check, CircleAlert, Copy, Download, ExternalLink, Eye, EyeOff, FileSpreadsheet, FileVideo, Images, LayoutTemplate, Link2, SearchCheck, Share2, ListChecks, Megaphone, MessageCircleQuestion, Pencil, Plus, Save, Star, Trash2, Upload, UserRound } from 'lucide-react';
import { WEBINAR_KIND, WEBINAR_STATUS, WEBINAR_TOPICS, scheduleText, slugify, validSlug, type WebinarContent, type WebinarKind, type WebinarStatus, type WebinarTopic } from '@/lib/webinar';
import { ActionMenu, Button, StatusBadge, ask, type Tone } from '../kit';
import { useCan } from '../ui';
import { Switch } from '../../AdminContentEditors';
import { errText, fromLocalInput, toLocalInput, wapi } from './api';
import { csrfToken } from '@/components/adminData';
import { Area, ImageField, Lines, Rows, Text } from './fields';
import type { AdminWebinar, useWebinars } from './WebinarAdmin';
import { useSite } from '../../SiteStore';
import { block } from '@/lib/blocks';
import { homePartners } from '@/lib/site-queries';
import { markOf } from '@/lib/partner-marks';
import { videoSource, visibleMedia } from '@/lib/media-library';
import { uploadVideo } from '../../upload-media';

const STATUS_TONE: Record<WebinarStatus, Tone> = { draft: 'neutral', published: 'success', scheduled: 'info' };
const DAYS = [{ d: 1, l: 'T2' }, { d: 2, l: 'T3' }, { d: 3, l: 'T4' }, { d: 4, l: 'T5' }, { d: 5, l: 'T6' }, { d: 6, l: 'T7' }, { d: 0, l: 'CN' }];

export function WebinarContentScreen({ list }: { list: ReturnType<typeof useWebinars> }) {
  const [editing, setEditing] = useState<string | null>(null);
  // Mở thẳng một webinar từ link khác (vd. tab Cài đặt → "Chọn logo & video"): ?id=<webinar>&mo=<tab trình sửa>
  const [startTab, setStartTab] = useState<EdTab | undefined>();
  useEffect(() => {
    const q = new URLSearchParams(location.search), id = q.get('id'), mo = q.get('mo');
    if (!id) return;
    setEditing(id);
    if (mo && ED_TABS.some(t => t.id === mo)) setStartTab(mo as EdTab);
    q.delete('id'); q.delete('mo');
    history.replaceState(history.state, '', `${location.pathname}${q.size ? `?${q}` : ''}`);
  }, []);
  const webinars = list.data!.webinars;
  const current = webinars.find(w => w.id === editing);
  if (current) return <WebinarEditor key={`${current.id}-${current.updatedAt}`} w={current} startTab={startTab} onBack={() => { setEditing(null); setStartTab(undefined); }} onSaved={w => list.setData({ ...list.data!, webinars: webinars.map(x => (x.id === w.id ? { ...x, ...w } : x)) })} reload={list.load} />;
  return <WebinarListView webinars={webinars} onEdit={setEditing} reload={list.load} />;
}

function WebinarListView({ webinars, onEdit, reload }: { webinars: AdminWebinar[]; onEdit: (id: string) => void; reload: () => void }) {
  const canDraft = useCan('content.draft'), canPublish = useCan('content.publish');
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true); setMsg('');
    try { await fn(); if (ok) setMsg(ok); reload(); } catch (e) { setMsg(errText(e)); } finally { setBusy(false); }
  };
  const xlsxInput = useRef<HTMLInputElement>(null);
  /** Nhập file Excel (mẫu tải ở nút bên cạnh) → máy chủ tạo webinar nháp → mở trình sửa để thêm ảnh và xem lại */
  const importXlsx = (file?: File) => { if (file) run(async () => {
    if (file.size > 2 * 1024 * 1024) throw new Error('File quá lớn (tối đa 2 MB).');
    const r = await fetch('/api/admin/webinar/excel/', { method: 'POST', headers: { 'x-csrf-token': await csrfToken(), 'content-type': 'application/octet-stream' }, body: file });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(typeof j.error === 'string' ? j.error : `Lỗi máy chủ (${r.status}).`);
    reload(); onEdit(j.webinar.id);
  }); };
  const create = () => run(async () => {
    const r = await wapi<{ webinar: AdminWebinar }>('/', 'POST', { action: 'create', title });
    setTitle(''); reload(); onEdit(r.webinar.id);
  });
  return (
    <div className="wa-stack">
      {canDraft && (
        // Nút luôn bấm được: chưa đủ tiêu đề thì nhắc và đưa con trỏ vào ô (trước đây nút mờ, trông như bị khoá)
        <form className="wa-create" onSubmit={e => { e.preventDefault(); if (title.trim().length >= 3) create(); else { setMsg('Nhập tiêu đề webinar mới (ít nhất 3 ký tự) rồi bấm Tạo webinar.'); (e.currentTarget.elements.namedItem('title') as HTMLInputElement | null)?.focus(); } }}>
          <input name="title" value={title} maxLength={150} placeholder="Nhập tiêu đề webinar mới, vd. Workshop vận hành phòng Pilates" onChange={e => { setTitle(e.target.value); setMsg(''); }} aria-label="Tiêu đề webinar mới" />
          <Button type="submit" variant="primary" loading={busy}><Plus size={15} /> Tạo webinar</Button>
        </form>
      )}
      {canDraft && (
        <div className="wa-excel">
          <FileSpreadsheet size={18} aria-hidden="true" />
          <p><b>Tạo nhanh từ Excel</b><span>File mẫu gọn, chỉ 10 ô (tên, lịch, giờ, số chỗ…) và có sẵn ví dụ. Chỉ bắt buộc điền tên webinar. Nhập xong hệ thống tạo bản nháp, ảnh, ưu đãi và SEO bạn thêm sau trong trình sửa.</span></p>
          <a className="ax-btn ax-btn--secondary ax-btn--sm" href="/api/admin/webinar/excel/" download><Download size={14} /> Tải file Excel mẫu</a>
          <Button size="sm" variant="secondary" loading={busy} onClick={() => xlsxInput.current?.click()}><Upload size={14} /> Nhập từ Excel</Button>
          <input ref={xlsxInput} type="file" hidden accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={e => { importXlsx(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
      )}
      {msg && <p className="wa-hint" role="status">{msg}</p>}
      <div className="wa-list">
        {webinars.map(w => (
          <article key={w.id} className="wa-item">
            {w.content.thumb || w.content.hero.image ? <img src={w.content.thumb || w.content.hero.image} alt="" /> : <span className="wa-item__ph" aria-hidden="true">{WEBINAR_KIND[w.content.kind]}</span>}
            <div className="wa-item__body">
              <div className="wa-item__tags">
                <StatusBadge tone={STATUS_TONE[w.status]}>{w.status === 'scheduled' && w.live ? 'Đã tới giờ, đang hiện' : WEBINAR_STATUS[w.status]}</StatusBadge>
                <span>{WEBINAR_KIND[w.content.kind]}</span>
                {w.content.featured && <span className="wa-item__star"><Star size={12} /> Nổi bật</span>}
              </div>
              <h3>{w.content.title}</h3>
              <p>/webinar/{w.slug}/ · {w.content.recurring ? scheduleText(w.content.schedule) : 'Buổi lẻ'} · <b>{w.upcoming}</b> buổi sắp tới · <b>{w.taken}</b> suất đã giữ</p>
              <small>Sửa lần cuối {new Date(w.updatedAt).toLocaleString('vi-VN')}{w.updatedBy ? ` bởi ${w.updatedBy}` : ''}</small>
            </div>
            <div className="wa-item__acts">
              <Button size="sm" variant="primary" onClick={() => onEdit(w.id)}><Pencil size={14} /> Sửa</Button>
              <a className="ax-btn ax-btn--secondary ax-btn--sm" href={`/webinar/${w.slug}/`} target="_blank" rel="noopener"><Eye size={14} /> {w.live ? 'Xem' : 'Xem trước'}</a>
              {/* Thao tác ít dùng gom vào nút ⋯ để các nút luôn nằm một hàng */}
              {(canDraft || canPublish) && <ActionMenu label={`Thao tác khác với ${w.content.title}`} actions={[
                { label: 'Nhân bản thành bản nháp', icon: <Copy size={15} />, hidden: !canDraft, onSelect: () => { if (!busy) run(() => wapi('/', 'POST', { action: 'duplicate', id: w.id }), 'Đã nhân bản thành bản nháp.'); } },
                { label: 'Xoá webinar', icon: <Trash2 size={15} />, danger: true, hidden: !canPublish, onSelect: async () => {
                  if (await ask(`Xoá webinar "${w.content.title}"?`, { body: 'Chỉ xoá được webinar chưa có người đăng ký. Không hoàn tác.', confirmLabel: 'Xoá' })) run(() => wapi(`/?id=${encodeURIComponent(w.id)}`, 'DELETE'), 'Đã xoá webinar.');
                } }
              ]} />}
            </div>
          </article>
        ))}
        {!webinars.length && <p className="wa-empty">Chưa có webinar nào.</p>}
      </div>
    </div>
  );
}

function WebinarEditor({ w, startTab, onBack, onSaved, reload }: { w: AdminWebinar; startTab?: EdTab; onBack: () => void; onSaved: (w: AdminWebinar) => void; reload: () => void }) {
  const canDraft = useCan('content.draft'), canPublish = useCan('content.publish');
  const [c, setC] = useState<WebinarContent>(w.content);
  const [slug, setSlug] = useState(w.slug);
  const [status, setStatus] = useState<WebinarStatus>(w.status);
  const [publishAt, setPublishAt] = useState(toLocalInput(w.publishAt));
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [ok, setOk] = useState('');
  const start = useMemo(() => JSON.stringify([w.content, w.slug, w.status, toLocalInput(w.publishAt)]), [w]);
  const dirty = JSON.stringify([c, slug, status, publishAt]) !== start;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const up = (p: Partial<WebinarContent>) => { setOk(''); setC(x => ({ ...x, ...p })); };
  const sub = <K extends 'hero' | 'pains' | 'features' | 'endCta' | 'offers' | 'seo' | 'schedule'>(k: K, p: Partial<WebinarContent[K]>) => { setOk(''); setC(x => ({ ...x, [k]: { ...x[k], ...p } })); };
  const slugOk = validSlug(slug);

  const save = async () => {
    setBusy(true); setErr(''); setOk('');
    try {
      const r = await wapi<{ webinar: AdminWebinar }>('/', 'PUT', { id: w.id, base: w.updatedAt, slug, status, publishAt: fromLocalInput(publishAt), content: c });
      onSaved({ ...w, ...r.webinar });
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  const back = async () => { if (!dirty || await ask('Bỏ các thay đổi chưa lưu?', { confirmLabel: 'Bỏ thay đổi' })) onBack(); };

  const [tab, setTab] = useState<EdTab>(startTab || 'dau-trang');
  const openTab = (t: EdTab) => { setTab(t); document.querySelector('.wed-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const filled: Record<EdTab, boolean> = {
    'dau-trang': !!(c.hero.headline || c.hero.sub),
    'noi-dung': !!(c.pains.items.length || c.features.items.length || c.agenda.length || c.benefits.length || c.audience.length),
    'dien-gia': c.speakers.length > 0,
    'hoi-dap': c.faq.length > 0,
    'cuoi-trang': !!(c.endCta.title || c.offers.enabled),
    'sau-buoi': !!(c.recordingUrl || c.documents.length),
    'logo-video': !!(c.logos.length || c.customLogos.length || c.videos.length),
    'seo': !!(c.seo.title && c.seo.description && c.seo.image)
  };

  return (
    <div className="wed">
      {/* Thanh trên: quay lại · trạng thái lưu · xem trước · lưu (giống trình soạn bài Blog) */}
      <div className="wed-top">
        <Button size="sm" variant="ghost" onClick={back}><ArrowLeft size={15} /> Danh sách</Button>
        <div className="wed-top__state">
          <StatusBadge tone={STATUS_TONE[w.status]}>{WEBINAR_STATUS[w.status]}</StatusBadge>
          <span className={`wed-sync${dirty ? ' is-dirty' : ''}`} role="status">{busy ? 'Đang lưu…' : dirty ? 'Có thay đổi chưa lưu' : 'Đã lưu'}</span>
        </div>
        <a className="ax-btn ax-btn--secondary ax-btn--sm" href={`/webinar/${w.slug}/`} target="_blank" rel="noopener"><Eye size={14} /> Xem trước</a>
        {canDraft && <Button variant="primary" size="sm" loading={busy} disabled={!dirty || !slugOk} onClick={save}><Save size={14} /> Lưu</Button>}
      </div>
      {err && <p className="ldp-err" role="alert">{err} {err.includes('vừa lưu') && <button type="button" className="wa-linkbtn" onClick={reload}>Tải lại</button>}</p>}
      {ok && <p className="wa-hint" role="status">{ok}</p>}

      <div className="wed-grid">
        <div className="wed-main">
          <div className="wed-paper">
            <textarea className="wed-title" rows={1} value={c.title} maxLength={150} placeholder="Tiêu đề webinar" aria-label="Tiêu đề webinar" onChange={e => up({ title: e.target.value.replace(/\n/g, ' ') })} />
            <textarea className="wed-sum" rows={2} value={c.summary} maxLength={300} placeholder="Mô tả ngắn hiện trên thẻ danh sách webinar…" aria-label="Mô tả ngắn" onChange={e => up({ summary: e.target.value })} />
          </div>

          <div className="wed-tabs" role="tablist" aria-label="Các phần của trang webinar">
            {ED_TABS.map(t => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'is-on' : ''} onClick={() => setTab(t.id)}>
                <t.icon size={15} aria-hidden="true" /> {t.label}{filled[t.id] && <i className="wed-dot" aria-label="đã có nội dung" />}
              </button>
            ))}
          </div>

          <div className="wed-panel" role="tabpanel">
            {tab === 'dau-trang' && <>
              <p className="wed-help">Phần khách thấy đầu tiên: tiêu đề lớn, mô tả, nút đăng ký và ảnh.</p>
              <div className="ldp-form">
                <Text wide label="Tiêu đề lớn" value={c.hero.headline} placeholder="Để trống = dùng tiêu đề webinar" onChange={v => sub('hero', { headline: v })} />
                <Area label="Mô tả" value={c.hero.sub} onChange={v => sub('hero', { sub: v })} />
                <Lines label="Điểm nổi bật (mỗi dòng một ý)" value={c.hero.highlights} rows={3} onChange={v => sub('hero', { highlights: v })} />
                <Text label="Dòng nhỏ phía trên tiêu đề" value={c.hero.kicker} onChange={v => sub('hero', { kicker: v })} />
                <Text label="Chữ nút đăng ký" value={c.hero.primary} onChange={v => sub('hero', { primary: v })} />
                <ImageField label="Ảnh chính" value={c.hero.image} onChange={v => sub('hero', { image: v })} />
                <ImageField label="Ảnh điện thoại (lồng lên)" value={c.hero.phone} onChange={v => sub('hero', { phone: v })} />
              </div>
              <details className="wed-more"><summary>Nút phụ (tuỳ chọn)</summary>
                <div className="ldp-form">
                  <Text label="Chữ nút phụ" value={c.hero.secondary.label} hint="Để trống nếu không cần" onChange={v => sub('hero', { secondary: { ...c.hero.secondary, label: v } })} />
                  <Text label="Đường dẫn" value={c.hero.secondary.href} placeholder="/ hoặc https://" onChange={v => sub('hero', { secondary: { ...c.hero.secondary, href: v } })} />
                </div>
              </details>
            </>}

            {tab === 'noi-dung' && <>
              <WedBlock title="Vấn đề khách đang gặp" count={c.pains.items.length}>
                <div className="ldp-form">
                  <Text wide label="Tiêu đề phần" value={c.pains.title} onChange={v => sub('pains', { title: v })} />
                  <Lines label="Các vấn đề (mỗi dòng một ý)" value={c.pains.items} onChange={v => sub('pains', { items: v })} />
                  <Area label="Thông điệp kết" value={c.pains.message} rows={2} onChange={v => sub('pains', { message: v })} />
                </div>
              </WedBlock>
              <WedBlock title="Tính năng sẽ demo" hint="Chỉ đưa tính năng đã có thật trên sản phẩm" count={c.features.items.length}>
                <Text wide label="Tiêu đề phần" value={c.features.title} onChange={v => sub('features', { title: v })} />
                <Rows items={c.features.items} onChange={v => sub('features', { items: v })} addLabel="Thêm tính năng" label={x => x.title} blank={() => ({ title: '', text: '', image: '' })}
                  render={(x, set) => <>
                    <Text label="Tên" value={x.title} onChange={v => set({ title: v })} />
                    <ImageField label="Ảnh chụp màn hình" value={x.image} onChange={v => set({ image: v })} />
                    <Area label="Mô tả" value={x.text} rows={2} onChange={v => set({ text: v })} />
                  </>} />
              </WedBlock>
              <WedBlock title="Chương trình (agenda)" hint={`Tổng ${c.agenda.reduce((n, a) => n + (Number(a.minutes) || 0), 0)}/${c.durationMin} phút`} count={c.agenda.length}>
                <Rows items={c.agenda} onChange={v => up({ agenda: v })} addLabel="Thêm mục" label={x => `${x.minutes}′ · ${x.title}`} blank={() => ({ minutes: 5, title: '' })}
                  render={(x, set) => <>
                    <Text type="number" label="Số phút" value={String(x.minutes)} onChange={v => set({ minutes: Number(v) || 1 })} />
                    <Text label="Nội dung" value={x.title} onChange={v => set({ title: v })} />
                  </>} />
              </WedBlock>
              <WedBlock title="Lợi ích & ai nên tham gia" count={c.benefits.length + c.audience.length}>
                <div className="ldp-form">
                  <Lines label="Người tham gia nhận được" value={c.benefits} onChange={v => up({ benefits: v })} />
                  <Lines label="Ai nên tham gia" value={c.audience} onChange={v => up({ audience: v })} />
                </div>
              </WedBlock>
            </>}

            {tab === 'dien-gia' && <>
              <p className="wed-help">Người trình bày buổi webinar. Chỉ đưa người thật, thông tin đúng.</p>
              <Rows items={c.speakers} onChange={v => up({ speakers: v })} addLabel="Thêm diễn giả" max={6} label={x => x.name || 'Diễn giả mới'} blank={() => ({ name: '', title: '', image: '', bio: [] })}
                render={(x, set) => <>
                  <Text label="Họ tên" value={x.name} onChange={v => set({ name: v })} />
                  <Text label="Chức danh" value={x.title} onChange={v => set({ title: v })} />
                  <ImageField label="Ảnh" value={x.image} onChange={v => set({ image: v })} />
                  <Lines label="Giới thiệu ngắn (mỗi dòng một ý)" value={x.bio} rows={3} onChange={v => set({ bio: v })} />
                </>} />
            </>}

            {tab === 'hoi-dap' && <>
              <p className="wed-help">Câu hỏi thường gặp hiện cuối trang; ANNA cũng dùng để trả lời khách.</p>
              <Rows items={c.faq} onChange={v => up({ faq: v })} addLabel="Thêm câu hỏi" label={x => x.q || 'Câu hỏi mới'} blank={() => ({ q: '', a: '' })}
                render={(x, set) => <>
                  <Text wide label="Câu hỏi" value={x.q} onChange={v => set({ q: v })} />
                  <Area label="Trả lời" value={x.a} rows={2} onChange={v => set({ a: v })} />
                </>} />
            </>}

            {tab === 'cuoi-trang' && <>
              <div className="ldp-form">
                <Text wide label="Tiêu đề kêu gọi cuối trang" value={c.endCta.title} onChange={v => sub('endCta', { title: v })} />
                <Area label="Mô tả" value={c.endCta.text} rows={2} onChange={v => sub('endCta', { text: v })} />
              </div>
              <div className="wed-switch"><Switch on={c.offers.enabled} title="Hiện khối ưu đãi" sub="Chỉ dùng giá đã công bố; giá combo lấy trực tiếp từ trang Combo phòng tập" onChange={v => sub('offers', { enabled: v })} /></div>
              {c.offers.enabled && <>
                <Text wide label="Tiêu đề khối ưu đãi" value={c.offers.title} onChange={v => sub('offers', { title: v })} />
                <Rows items={c.offers.items} onChange={v => sub('offers', { items: v })} max={6} addLabel="Thêm ưu đãi" label={x => x.title || 'Ưu đãi mới'} blank={() => ({ enabled: true, title: '', price: '', note: '', href: '/', source: '' as const })}
                  head={(x, set) => <button type="button" className={`wa-vis${x.enabled ? ' is-on' : ''}`} aria-pressed={x.enabled} title={x.enabled ? 'Bấm để ẩn ưu đãi này' : 'Bấm để hiện ưu đãi này'} onClick={() => set({ enabled: !x.enabled })}>{x.enabled ? <Eye size={14} /> : <EyeOff size={14} />} {x.enabled ? 'Đang hiện' : 'Đang ẩn'}</button>}
                  render={(x, set) => <>
                    <Text label="Tên" value={x.title} onChange={v => set({ title: v })} />
                    <label className="ldp-field"><span>Giá lấy từ</span>
                      <select value={x.source || ''} onChange={e => set({ source: e.target.value as typeof x.source })}>
                        <option value="">Tự nhập</option><option value="combo-landing">Combo Landing (trang Combo phòng tập)</option><option value="combo-marketing">Combo Marketing (trang Combo phòng tập)</option>
                      </select>
                    </label>
                    {!x.source && <><Text label="Giá" value={x.price} onChange={v => set({ price: v })} /><Text label="Ghi chú giá" value={x.note} onChange={v => set({ note: v })} /></>}
                    <Text wide label="Đường dẫn khi bấm" value={x.href} placeholder="/combo-phong-tap/" onChange={v => set({ href: v })} />
                  </>} />
              </>}
            </>}

            {tab === 'logo-video' && <>
              <h4 className="wed-h">Video trên trang</h4>
              <p className="wed-help">Băng chuyền video “Giới thiệu về DANAVA Studio”. Chọn từ Hình ảnh &amp; Video, dán link (YouTube, TikTok, Facebook) hoặc tải video từ máy. Không chọn gì = tự lấy nhóm “DANAVA”.</p>
              <VideoPicker value={c.videos} onChange={v => up({ videos: v })} />

              <h4 className="wed-h">Logo chạy dưới ảnh đầu trang</h4>
              <div className="wed-switch"><Switch on={c.showClients} title="Hiện dải logo" sub="Tắt là ẩn cả dải logo trên trang webinar" onChange={v => up({ showClients: v })} /></div>
              {c.showClients && <>
                <p className="wed-help">Bấm để chọn logo đối tác cần hiện (số trên góc là thứ tự). Logo đối tác sai hình thì sửa ở Thương hiệu → Đối tác.</p>
                <LogoPicker value={c.logos} onChange={v => up({ logos: v })} />
                <h4 className="wed-h wed-h--sub">Logo riêng của webinar</h4>
                <p className="wed-help">Thêm logo không có trong danh sách đối tác: nhập tên, tải ảnh logo (nên vuông, nền trong). Logo riêng hiện sau các logo đã chọn; chưa chọn logo đối tác nào thì chỉ hiện logo riêng.</p>
                <Rows items={c.customLogos} onChange={v => up({ customLogos: v })} max={20} addLabel="Thêm logo riêng" label={x => x.name || 'Logo mới'} blank={() => ({ name: '', logo: '' })}
                  render={(x, set) => <>
                    <Text label="Tên hiển thị" value={x.name} max={80} onChange={v => set({ name: v })} />
                    <ImageField label="Ảnh logo" value={x.logo} onChange={v => set({ logo: v })} />
                  </>} />
              </>}
            </>}

            {tab === 'seo' && <SeoPanel c={c} slug={slug} live={w.status === 'published'} onSeo={p => sub('seo', p)} />}

            {tab === 'sau-buoi' && <>
              <p className="wed-help">Sau khi buổi diễn ra: có link video thì thẻ webinar chuyển sang “Có video xem lại”.</p>
              <Text wide label="Link video xem lại" value={c.recordingUrl} placeholder="https://www.youtube.com/watch?v=…" onChange={v => up({ recordingUrl: v })} />
              <Rows items={c.documents} onChange={v => up({ documents: v })} max={10} addLabel="Thêm tài liệu" label={x => x.title || 'Tài liệu mới'} blank={() => ({ title: '', href: '' })}
                render={(x, set) => <>
                  <Text label="Tên tài liệu" value={x.title} onChange={v => set({ title: v })} />
                  <Text label="Đường dẫn" value={x.href} placeholder="/ hoặc https://" onChange={v => set({ href: v })} />
                </>} />
            </>}
          </div>
        </div>

        {/* Cột phải: thiết lập (luôn nằm cạnh khi cuộn) */}
        <aside className="wed-side" aria-label="Thiết lập webinar">
          <section className="wed-card">
            <h3>Xuất bản</h3>
            <label className="ldp-field"><span>Trạng thái</span>
              <select value={status} disabled={!canPublish} onChange={e => setStatus(e.target.value as WebinarStatus)}>{Object.entries(WEBINAR_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              {!canPublish && <small>Chỉ người có quyền xuất bản đổi được.</small>}
            </label>
            {status === 'scheduled' && <Text type="datetime-local" label="Giờ tự xuất bản" value={publishAt} onChange={setPublishAt} />}
            <Text label="Đường dẫn" value={slug} max={120} onChange={v => setSlug(v.toLowerCase())} hint={slugOk ? `/webinar/${slug}/` : <span className="wa-err">Chữ thường không dấu, số, dấu gạch. <button type="button" className="wa-linkbtn" onClick={() => setSlug(slugify(c.title))}>Tạo từ tiêu đề</button></span>} />
            <Switch on={c.featured} title="Webinar nổi bật" sub="Đầu danh sách và popup trang chủ" onChange={v => up({ featured: v })} />
          </section>

          <section className="wed-card">
            <h3>Ảnh thẻ</h3>
            <ImageField label="Ảnh hiện ở danh sách webinar" value={c.thumb} onChange={v => up({ thumb: v })} />
          </section>

          <section className="wed-card">
            <h3>Thông tin buổi</h3>
            <div className="wed-2">
              <label className="ldp-field"><span>Loại</span>
                <select value={c.kind} onChange={e => up({ kind: e.target.value as WebinarKind })}>{Object.entries(WEBINAR_KIND).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              </label>
              <Text type="number" label="Thời lượng (phút)" value={String(c.durationMin)} onChange={v => up({ durationMin: Number(v) || 45 })} />
            </div>
            <Text label="Hình thức" value={c.format} onChange={v => up({ format: v })} />
            <fieldset className="wa-chips wed-chips"><legend>Chủ đề</legend>
              {WEBINAR_TOPICS.map(t => {
                const on = c.topics.includes(t.id);
                return <label key={t.id} className={on ? 'is-on' : ''}><input type="checkbox" checked={on} onChange={() => up({ topics: on ? c.topics.filter(x => x !== t.id) : [...c.topics, t.id as WebinarTopic] })} /> {t.label}</label>;
              })}
            </fieldset>
          </section>

          <section className="wed-card">
            <h3>Lịch định kỳ</h3>
            <Switch on={c.recurring} title="Tự tạo buổi hàng tuần" sub={c.recurring ? scheduleText(c.schedule) : 'Tắt: thêm buổi lẻ ở tab Lịch buổi'} onChange={v => up({ recurring: v })} />
            {c.recurring && <>
              <fieldset className="wa-chips wed-chips"><legend>Ngày trong tuần</legend>
                {DAYS.map(({ d, l }) => {
                  const on = c.schedule.days.includes(d);
                  return <label key={d} className={on ? 'is-on' : ''}><input type="checkbox" checked={on} onChange={() => sub('schedule', { days: on ? c.schedule.days.filter(x => x !== d) : [...c.schedule.days, d].sort() })} /> {l}</label>;
                })}
              </fieldset>
              <div className="wed-2">
                <Text type="time" label="Bắt đầu" value={c.schedule.start} onChange={v => sub('schedule', { start: v })} />
                <Text type="time" label="Kết thúc" value={c.schedule.end} onChange={v => sub('schedule', { end: v })} />
                <Text type="number" label="Số suất / buổi" value={String(c.schedule.capacity)} onChange={v => sub('schedule', { capacity: Math.floor(Number(v)) || 1 })} />
                <Text type="number" label="Tạo trước (tuần)" value={String(c.schedule.weeksAhead)} onChange={v => sub('schedule', { weeksAhead: Math.floor(Number(v)) || 1 })} />
              </div>
              <small className="wed-note">Đổi lịch chỉ áp dụng cho buổi tạo mới; buổi đã có sửa ở tab Lịch buổi.</small>
            </>}
          </section>

          <section className="wed-card">
            <h3>Logo & video trên trang</h3>
            <MediaSummary label="Logo" off={!c.showClients} count={c.logos.length + c.customLogos.length} auto="Tự động: mọi đối tác" onOpen={() => openTab('logo-video')} />
            <MediaSummary label="Video" count={c.videos.length} auto='Tự động: nhóm "DANAVA"' onOpen={() => openTab('logo-video')} />
          </section>

          <section className="wed-card">
            <h3>SEO & chia sẻ</h3>
            <SeoScore c={c} slug={slug} />
            <Button size="sm" variant="secondary" onClick={() => openTab('seo')}><SearchCheck size={14} /> Sửa SEO & chia sẻ</Button>
          </section>
        </aside>
      </div>

    </div>
  );
}

type EdTab = 'dau-trang' | 'noi-dung' | 'dien-gia' | 'hoi-dap' | 'logo-video' | 'cuoi-trang' | 'sau-buoi' | 'seo';
const ED_TABS: { id: EdTab; label: string; icon: typeof Eye }[] = [
  { id: 'dau-trang', label: 'Đầu trang', icon: LayoutTemplate },
  { id: 'noi-dung', label: 'Nội dung', icon: ListChecks },
  { id: 'dien-gia', label: 'Diễn giả', icon: UserRound },
  { id: 'hoi-dap', label: 'Hỏi đáp', icon: MessageCircleQuestion },
  { id: 'logo-video', label: 'Logo & video', icon: Images },
  { id: 'cuoi-trang', label: 'Cuối trang & ưu đãi', icon: Megaphone },
  { id: 'sau-buoi', label: 'Sau buổi', icon: FileVideo },
  { id: 'seo', label: 'SEO & chia sẻ', icon: SearchCheck }
];

/* ───────── SEO & chia sẻ: tiêu đề, mô tả, ảnh chia sẻ + xem trước Google / Facebook + kiểm tra nhanh + nút chia sẻ ───────── */

const seoTitle = (c: WebinarContent) => c.seo.title.trim() || c.title.trim();
const seoDesc = (c: WebinarContent) => c.seo.description.trim() || c.summary.trim();
/** Ảnh khi chia sẻ: ảnh chia sẻ → ảnh thẻ → ảnh đầu trang mặc định của /webinar/ */
const seoImage = (c: WebinarContent) => c.seo.image || c.thumb || '/assets/webinar/hero-1280.webp';

function seoChecks(c: WebinarContent, slug: string) {
  const t = seoTitle(c).length, d = seoDesc(c).length;
  return [
    { ok: t >= 30 && t <= 60, label: 'Tiêu đề 30–60 ký tự', now: `${t} ký tự${!c.seo.title.trim() ? ' (đang dùng tiêu đề webinar)' : ''}` },
    { ok: d >= 70 && d <= 160, label: 'Mô tả 70–160 ký tự', now: `${d} ký tự${!c.seo.description.trim() ? ' (đang dùng mô tả ngắn)' : ''}` },
    { ok: !!c.seo.image, label: 'Có ảnh chia sẻ riêng', now: c.seo.image ? 'Đã có' : 'Chưa có: Facebook/Zalo dùng ảnh thẻ hoặc ảnh mặc định' },
    { ok: validSlug(slug) && slug.length <= 60, label: 'Đường dẫn ngắn, không dấu', now: `/webinar/${slug}/` },
    { ok: c.faq.length >= 3, label: 'Có ít nhất 3 câu hỏi đáp', now: `${c.faq.length} câu` }
  ];
}

function SeoScore({ c, slug }: { c: WebinarContent; slug: string }) {
  const checks = seoChecks(c, slug), good = checks.filter(x => x.ok).length;
  return <p className={`wsp-score${good === checks.length ? ' is-ok' : ''}`}>{good === checks.length ? <Check size={14} /> : <CircleAlert size={14} />} Đạt {good}/{checks.length} tiêu chí SEO</p>;
}

function SeoPanel({ c, slug, live, onSeo }: { c: WebinarContent; slug: string; live: boolean; onSeo: (p: Partial<WebinarContent['seo']>) => void }) {
  const [origin, setOrigin] = useState('https://danava.com.vn');
  const [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(location.origin), []);
  const url = `${origin}/webinar/${slug}/`;
  const host = origin.replace(/^https?:\/\//, '');
  const t = seoTitle(c), d = seoDesc(c);
  const count = (n: number, lo: number, hi: number) => <span className={n === 0 ? '' : n < lo || n > hi ? 'wsp-bad' : 'wsp-good'}>{n}/{hi} ký tự</span>;
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { prompt('Sao chép link webinar:', url); } };
  return (
    <div className="wsp">
      <p className="wed-help">Nội dung Google và Facebook/Zalo hiện khi có người tìm kiếm hoặc chia sẻ link webinar. Để trống thì lấy tiêu đề và mô tả ngắn của webinar.</p>
      <div className="ldp-form">
        <Text wide label="Tiêu đề SEO" value={c.seo.title} max={80} placeholder={c.title} onChange={v => onSeo({ title: v })} hint={<>{count(seoTitle(c).length, 30, 60)} · nên có từ khoá chính, vd. “phòng tập”, “webinar miễn phí”</>} />
        <Area label="Mô tả SEO" value={c.seo.description} max={220} rows={3} placeholder={c.summary} onChange={v => onSeo({ description: v })} hint={<>{count(seoDesc(c).length, 70, 160)} · nói rõ lợi ích, thời gian, miễn phí hay không</>} />
        <ImageField label="Ảnh bìa khi chia sẻ (nên 1200×630)" value={c.seo.image} onChange={v => onSeo({ image: v })} />
      </div>

      <div className="wsp-previews">
        <figure className="wsp-g" aria-label="Xem trước trên Google">
          <figcaption>Trên Google</figcaption>
          <span className="wsp-g__url">{host} › webinar › {slug}</span>
          <b className="wsp-g__t">{t.length > 62 ? t.slice(0, 60) + '…' : t || 'Tiêu đề webinar'}</b>
          <span className="wsp-g__d">{d.length > 162 ? d.slice(0, 160) + '…' : d || 'Mô tả webinar…'}</span>
        </figure>
        <figure className="wsp-fb" aria-label="Xem trước khi chia sẻ Facebook, Zalo">
          <figcaption>Khi chia sẻ Facebook / Zalo</figcaption>
          <div className="wsp-fb__card">
            <img src={seoImage(c)} alt="" />
            <span className="wsp-fb__host">{host.toUpperCase()}</span>
            <b>{t || 'Tiêu đề webinar'}</b>
            <span>{d}</span>
          </div>
        </figure>
      </div>

      <h4 className="wed-h">Kiểm tra nhanh</h4>
      <ul className="wsp-checks">
        {seoChecks(c, slug).map(x => <li key={x.label} className={x.ok ? 'is-ok' : ''}>{x.ok ? <Check size={15} /> : <CircleAlert size={15} />}<b>{x.label}</b><small>{x.now}</small></li>)}
      </ul>

      <h4 className="wed-h">Chia sẻ webinar</h4>
      {!live && <p className="wa-hint">Webinar chưa xuất bản: khách mở link sẽ chưa xem được. Xuất bản rồi hãy chia sẻ.</p>}
      <div className="wsp-share">
        <span className="wsp-share__link"><Link2 size={15} /><span title={url}>{url.replace(/^https?:\/\//, '')}</span></span>
        <Button size="sm" variant={copied ? 'primary' : 'secondary'} onClick={copy}>{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Đã chép' : 'Sao chép link'}</Button>
        <a className="ax-btn ax-btn--secondary ax-btn--sm" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer"><Share2 size={14} /> Facebook</a>
        <a className="ax-btn ax-btn--secondary ax-btn--sm" href={url} target="_blank" rel="noopener"><ExternalLink size={14} /> Mở trang</a>
      </div>
      <small className="wed-note">Đổi ảnh hoặc tiêu đề mà Facebook vẫn hiện bản cũ: dán link vào công cụ “Sharing Debugger” của Facebook và bấm “Scrape Again”.</small>
    </div>
  );
}

/** Khối gập trong tab Nội dung: tiêu đề + số mục, bấm để mở */
function WedBlock({ title, hint, count, children }: { title: string; hint?: string; count: number; children: ReactNode }) {
  return (
    <details className="wed-block">
      <summary><b>{title}</b><em className="wed-block__meta">{hint || (count ? `${count} mục` : 'Chưa có')}<i className="wed-chev" aria-hidden="true" /></em></summary>
      <div className="wed-block__body">{children}</div>
    </details>
  );
}

/** Tóm tắt logo / video đã chọn ở cột phải + nút mở hộp chọn */
function MediaSummary({ label, count, auto, off, onOpen }: { label: string; count: number; auto: string; off?: boolean; onOpen: () => void }) {
  return (
    <div className="wed-media">
      <span><b>{label}</b><small>{off ? 'Đang ẩn' : count ? `Đã chọn ${count}` : auto}</small></span>
      <Button size="sm" variant="secondary" onClick={onOpen}>Chọn</Button>
    </div>
  );
}

/* ───────── Chọn logo / video hiện trên trang webinar (bấm để chọn; số trên thẻ = thứ tự hiện; không chọn gì = tự động) ───────── */

type PickItem = { key: string; name: string; thumb: string; fill?: boolean; sub?: string };

const PICK_MAX = 40; // lib/webinar.ts → normalizeWebinar giữ tối đa 40 mục
const PAGE = 24;

function PickGrid({ items, value, onChange, kind, autoText, empty }: { items: PickItem[]; value: string[]; onChange: (v: string[]) => void; kind: 'logo' | 'video'; autoText: string; empty: string }) {
  const [q, setQ] = useState(''), [limit, setLimit] = useState(PAGE);
  // Mục đã chọn lúc mở được xếp lên đầu; bấm chọn sau đó không làm thẻ nhảy chỗ dưới tay
  const [first] = useState(() => new Set(value));
  const keys = new Set(items.map(i => i.key));
  const picked = value.filter(k => keys.has(k));
  const full = picked.length >= PICK_MAX;
  const toggle = (k: string) => onChange(picked.includes(k) ? picked.filter(x => x !== k) : full ? picked : [...picked, k]);
  if (!items.length) return <p className="wa-muted">{empty}</p>;
  const term = q.trim().toLowerCase();
  const ordered = [...items.filter(i => first.has(i.key)), ...items.filter(i => !first.has(i.key))];
  const shown = term ? ordered.filter(i => `${i.name} ${i.sub || ''}`.toLowerCase().includes(term)) : ordered;
  const many = items.length > PAGE;
  return (
    <div className="wpk">
      <div className="wpk-bar">
        <span>{picked.length ? <>Đã chọn <b>{picked.length}</b>/{Math.min(items.length, PICK_MAX)} — hiện theo thứ tự đã bấm{full && ' (tối đa ' + PICK_MAX + ')'}</> : autoText}</span>
        {picked.length > 0 && <button type="button" className="wa-linkbtn" onClick={() => onChange([])}>Bỏ chọn hết (về tự động)</button>}
        {!many && picked.length < items.length && <button type="button" className="wa-linkbtn" onClick={() => onChange([...picked, ...items.map(i => i.key).filter(k => !picked.includes(k))].slice(0, PICK_MAX))}>Chọn tất cả</button>}
      </div>
      {many && <input className="wpk-search" type="search" value={q} placeholder={kind === 'video' ? 'Tìm video theo tên…' : 'Tìm theo tên…'} aria-label="Tìm" onChange={e => { setQ(e.target.value); setLimit(PAGE); }} />}
      <ul className={`wpk-grid wpk-grid--${kind}`}>
        {shown.slice(0, Math.max(limit, first.size)).map(i => {
          const n = picked.indexOf(i.key) + 1;
          return (
            <li key={i.key}>
              <button type="button" className={`wpk-item${n ? ' is-on' : ''}`} aria-pressed={!!n} disabled={!n && full} onClick={() => toggle(i.key)} title={i.name}>
                <span className={`wpk-thumb${i.fill ? ' is-fill' : ''}`}>{i.thumb ? <img src={i.thumb} alt="" loading="lazy" /> : <span>{i.name.slice(0, 1)}</span>}</span>
                <span className="wpk-name"><span className="wpk-t">{i.name}</span>{i.sub && <small>{i.sub}</small>}</span>
                <span className="wpk-check" aria-hidden="true">{n ? n : <Check size={12} />}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {!shown.length && <p className="wa-muted">Không có mục nào khớp “{q}”.</p>}
      {shown.length > Math.max(limit, first.size) && <Button size="sm" variant="secondary" onClick={() => setLimit(l => l + PAGE * 2)}>Xem thêm ({shown.length - Math.max(limit, first.size)})</Button>}
    </div>
  );
}

function LogoPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { data } = useSite();
  const items = useMemo<PickItem[]>(() => homePartners(data).filter(p => p.logo).map(p => { const m = markOf(p.logo!); return { key: p.name.trim(), name: p.name, thumb: m.src, fill: m.fill }; }), [data]);
  // Lưu theo tên đối tác; so khớp không phân biệt hoa thường như trang webinar
  const norm = value.map(v => items.find(i => i.key.toLowerCase() === v.trim().toLowerCase())?.key || v);
  return <PickGrid kind="logo" items={items} value={norm} onChange={onChange} autoText="Chưa chọn: hiện mọi đối tác đang bật trên trang chủ. Bấm logo để chỉ hiện những logo đúng ngành." empty="Chưa có đối tác nào có logo (Thương hiệu → Đối tác & khách hàng)." />;
}

const PLATFORM: Record<string, string> = { tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook', upload: 'Video tải lên' };

/** Chọn video: từ Hình ảnh & Video, hoặc dán link / tải file mới ngay tại đây (chỉ dùng cho trang webinar, không thêm vào /thu-vien/). */
function VideoPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { data } = useSite();
  const [url, setUrl] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const library = useMemo<PickItem[]>(() => visibleMedia(block(data, 'media')).videos.map(v => ({ key: v.url.trim(), name: v.title || 'Video chưa đặt tên', thumb: v.cover || v.thumb || '', sub: [PLATFORM[v.platform], v.publishedAt].filter(Boolean).join(' · ') })), [data]);
  // Video thêm riêng cho webinar (link hoặc file tải lên, không có trong thư viện): hiện đầu lưới
  const extra = value.filter(k => !library.some(i => i.key === k)).flatMap<PickItem>(k => { const src = videoSource(k); return src ? [{ key: k, name: src.platform === 'upload' ? k.split('/').pop() || 'Video tải lên' : `Video ${PLATFORM[src.platform]}`, thumb: src.thumb, sub: `${PLATFORM[src.platform]} · thêm riêng cho webinar` }] : []; });
  const items = [...extra, ...library];
  const add = (u: string) => { if (!value.includes(u)) onChange([...value, u].slice(0, PICK_MAX)); };
  const addUrl = () => {
    const u = url.trim();
    if (!videoSource(u) || !/^https:\/\//.test(u)) { setErr('Chưa nhận diện được link. Dán link 1 video YouTube, Facebook hoặc TikTok (https://…).'); return; }
    setErr(''); add(u); setUrl('');
  };
  const upload = async (f?: File) => {
    if (!f) return;
    setBusy(true); setErr('');
    try { add(await uploadVideo(f)); } catch (e) { setErr(e instanceof Error ? e.message : 'Không tải được video.'); }
    setBusy(false);
  };
  return (
    <>
      <div className="wpk-add">
        <input type="url" value={url} placeholder="Dán link video YouTube, Facebook, TikTok…" aria-label="Link video" onChange={e => { setUrl(e.target.value); setErr(''); }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addUrl(); } }} />
        <Button size="sm" variant="secondary" disabled={!url.trim() || value.length >= PICK_MAX} onClick={addUrl}><Plus size={14} /> Thêm link</Button>
        <span className="wpk-add__or">hoặc</span>
        <Button size="sm" variant="secondary" loading={busy} disabled={value.length >= PICK_MAX} onClick={() => file.current?.click()}><Upload size={14} /> Tải video từ máy</Button>
        <input ref={file} type="file" hidden accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" onChange={e => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      <p className="wa-muted wpk-note">Video thêm ở đây chỉ hiện trên trang webinar (.mp4, .webm, .mov tối đa 50 MB). Muốn video có cả trên /thu-vien/ thì thêm ở Nội dung website → Hình ảnh & Video.</p>
      {err && <p className="ldp-err" role="alert">{err}</p>}
      <PickGrid kind="video" items={items} value={value} onChange={onChange} autoText='Chưa chọn: tự lấy video nhóm "DANAVA". Bấm video để tự chọn video và thứ tự hiện.' empty="Chưa có video nào. Dán link hoặc tải video lên ở trên." />
    </>
  );
}
