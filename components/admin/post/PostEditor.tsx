'use client';
/**
 * Trình soạn bài viết (Nội dung website → Bài viết → mở một bài).
 * Thanh trên: tiêu đề màn hình, trạng thái lưu, Lưu nháp, Xem trước, Xuất bản (và Hẹn giờ khi máy chủ có cron).
 * Cột chính: tiêu đề, tóm tắt, các khối nội dung. Cột phải: Trợ lý AI, SEO, Thiết lập, Đề mục (ngăn kéo trên màn hình hẹp).
 * Dữ liệu: usePostDoc.ts → /api/admin/posts/. Lưu và xuất bản CHỈ bài này, không đụng bản nháp khác của website.
 */
import {
  ArrowDown, ArrowLeft, ArrowUp, Bold, CalendarClock, ChevronDown, Copy, Eye, History, Italic, LayoutTemplate, Link as LinkIcon, ListTree, MoreHorizontal, PanelRightOpen,
  Plus, Redo2, Rocket, Save, Sparkles, Trash2, Undo2, X, EyeOff
} from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { Post, SiteData } from '@/lib/content';
import { safeHref, tocOf } from '@/lib/article';
import { can } from '@/lib/permissions';
import { checkPost, knownPaths } from '@/lib/post-check';
import { POST_TEMPLATES, type PostTemplate } from '@/lib/post-templates';
import { topicChoices, usedTags } from '@/lib/blog-taxonomy';
import { ActionMenu, Button, ErrorState, LoadingState, Modal, StatusBadge, TabBar, useConfirm } from '../kit';
import { useAdminUser } from '../ui';
import { AiPanel, AI_OPS, type AiAsk } from './AiPanel';
import { BlockList, duplicateItem, moveItem, setNative, wrapText, type Focus } from './BlockList';
import { CHOICES, CONVERT, canConvert, convert, typeName } from './blockTools';
import { PreviewDialog, PublishDialog, ScheduleDialog, VersionsDialog, vnTime } from './dialogs';
import { Grow } from './Grow';
import { SeoPanel } from './SeoPanel';
import { SettingsPanel } from './SettingsPanel';
import { newKey, stamp, toItems, usePostDoc } from './usePostDoc';

type Panel = 'ai' | 'seo' | 'thiet-lap' | 'de-muc';
type Dialog = '' | 'preview' | 'publish' | 'schedule' | 'versions' | 'templates';
const STATIC_PATHS = ['/', '/giai-phap/', '/du-an/', '/blogs/', '/lien-he/', '/dich-vu/', '/he-sinh-thai/', '/doi-tac/'];

export function PostEditor({ id, seed, data, onBack, onSaved, onRisk }: {
  id: string; seed: Post | null; data: SiteData; onBack: () => void; onSaved: () => void;
  /** Báo cho khung quản trị biết còn chữ chưa tới máy chủ (hỏi trước khi rời màn hình) */
  onRisk: (risky: boolean) => void;
}) {
  const s = usePostDoc(id, seed, onSaved);
  const user = useAdminUser(), confirm = useConfirm();
  const canPublish = can(user.role, 'content.publish'), canEdit = can(user.role, 'content.draft');
  const [panel, setPanel] = useState<Panel>('ai'), [drawer, setDrawer] = useState(false);
  const [dialog, setDialog] = useState<Dialog>('');
  const [active, setActive] = useState(''), [focus, setFocus] = useState<Focus | null>(null);
  const [add, setAdd] = useState<{ key: string; replace: boolean } | null>(null);
  const [link, setLink] = useState<{ el: HTMLTextAreaElement; a: number; z: number; text: string; href: string } | null>(null);
  const [ask, setAsk] = useState<AiAsk | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const lastEl = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => { onRisk(s.risky); return () => onRisk(false); }, [s.risky, onRisk]);
  useEffect(() => { if (!note || note.bad) return; const t = setTimeout(() => setNote(null), 7000); return () => clearTimeout(t); }, [note]);

  const deferred = useDeferredValue(s.post), brief = useDeferredValue(s.brief);
  const findings = useMemo(() => (deferred ? checkPost(deferred, data, brief) : []), [deferred, data, brief]);
  const paths = useMemo(() => [...new Set([...STATIC_PATHS, ...[...knownPaths(data)].filter(x => x[1]).map(x => x[0])])].filter(p => p !== `/blogs/${s.post?.slug}/`), [data, s.post?.slug]);
  const toc = useMemo(() => (s.doc ? tocOf(s.doc.items.map(i => i.b)) : []), [s.doc]);
  // Danh mục và thẻ thật đưa vào prompt ChatGPT (tab Trợ lý AI)
  const gptCats = useMemo(() => topicChoices(data).filter(t => t.published), [data]), gptTags = useMemo(() => usedTags(data).slice(0, 25), [data]);

  const save = async () => {
    const r = await s.send('save');
    setNote(r.ok ? { text: 'Đã lưu nháp. Website chưa thay đổi.' } : { text: r.error, bad: true });
  };
  const saveRef = useRef(save); saveRef.current = save;
  const undoRef = useRef(s); undoRef.current = s;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 's') { e.preventDefault(); void saveRef.current(); }
      // Hoàn tác theo lịch sử của bài (chữ lẫn khối); ô nhập ngoài trình soạn giữ hoàn tác riêng của trình duyệt
      const inside = (e.target as HTMLElement)?.closest?.('.pe') || document.activeElement === document.body;
      if (inside && k === 'z') { e.preventDefault(); if (e.shiftKey) undoRef.current.redo(); else undoRef.current.undo(); }
      if (inside && k === 'y') { e.preventDefault(); undoRef.current.redo(); }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    if (!drawer) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.ax-dialog')) setDrawer(false); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [drawer]);

  const back = <Button variant="ghost" onClick={onBack}><ArrowLeft size={16} /> Bài viết</Button>;
  if (s.loadError) return (
    <div className="pe-load">{back}<ErrorState retry={s.reload}>{s.loadError}</ErrorState>
      {s.rescue && <div className="pe-banner is-info" role="status"><span>Trình duyệt này còn một bản của bài, lưu lúc {vnTime(s.rescue.at)}.</span><Button size="sm" variant="secondary" onClick={s.restoreRescue}>Mở bản đó</Button></div>}
    </div>
  );
  if (!s.doc || !s.post) return <div className="pe-load">{back}<LoadingState label="Đang mở bài…" rows={6} /></div>;

  const { doc, post } = s, items = doc.items;
  const activeItem = items.find(i => i.key === active);
  const status = s.live ? (s.unsaved || stamp(s.live) !== stamp(post) ? { tone: 'info' as const, label: 'Đang công khai, có thay đổi chưa đăng' } : { tone: 'success' as const, label: 'Đang công khai' })
    : post.archived ? { tone: 'neutral' as const, label: 'Lưu trữ' } : { tone: 'warning' as const, label: 'Chưa đăng' };
  const sync = s.sync.state === 'dang' ? 'Đang lưu…' : s.sync.state === 'cho' ? 'Đang chờ lưu…' : s.sync.state === 'loi' ? 'Lưu chưa thành công'
    : s.sync.state === 'da' ? `Đã lưu lúc ${vnTime(s.sync.at, true)}` : 'Chưa có thay đổi';

  const open = (p: Panel) => { setPanel(p); setDrawer(true); };
  const insert = (choice: string) => {
    if (!add) return;
    const make = CHOICES.find(c => c.id === choice)!.make, fresh = toItems([make()]);
    s.setItems(l => {
      if (!add.key || !l.some(x => x.key === add.key)) return [...l, ...fresh];
      return l.flatMap(x => (x.key === add.key ? (add.replace ? fresh : [x, ...fresh]) : [x]));
    });
    setAdd(null);
    // Đợi hộp thoại trả focus xong rồi đưa con trỏ vào khối mới
    setTimeout(() => { setActive(fresh[0].key); setFocus({ key: fresh[0].key }); }, 60);
  };
  const applyTemplate = async (t: PostTemplate) => {
    setDialog('');
    const empty = !items.some(i => i.b.t !== 'p' || i.b.text.trim());
    if (!empty && !(await confirm({ title: `Thêm khung “${t.name}” vào cuối bài?`, body: 'Nội dung đang có được giữ nguyên. Có thể bấm Hoàn tác.', confirmLabel: 'Thêm khung' }))) return;
    const fresh = toItems(structuredClone(t.blocks));
    s.commitDoc({ post: { ...doc.post, ...(t.kind && !doc.post.kind ? { kind: t.kind } : {}) }, items: empty ? fresh : [...items, ...fresh], touched: true });
  };
  const richEl = () => { const el = lastEl.current; return el?.isConnected && el.dataset.rich ? el : null; };
  const mark = (m: string) => { const el = richEl(); if (!el) return setNote({ text: 'Bôi đen chữ trong một đoạn trước khi bấm.' }); const r = wrapText(el, m); setNative(el, r.value, r.start, r.end); };
  const startLink = () => {
    const el = richEl();
    if (!el) return setNote({ text: 'Đặt con trỏ trong một đoạn văn trước khi chèn liên kết.' });
    const a = el.selectionStart, z = el.selectionEnd;
    setLink({ el, a, z, text: el.value.slice(a, z), href: '' });
  };
  const putLink = () => {
    if (!link) return;
    const href = safeHref(link.href), text = link.text.trim().replace(/[[\]]/g, '');
    if (!href || !text || /[()]/.test(href)) return;
    const v = link.el.value, md = `[${text}](${href})`;
    setLink(null);
    setTimeout(() => setNative(link.el, v.slice(0, link.a) + md + v.slice(link.z), link.a + md.length), 60);
  };
  const runOp = (op: string) => {
    if (!activeItem) return;
    const el = richEl(), inBlock = el && el.closest(`[data-key="${active}"]`);
    const sel = inBlock && el.selectionEnd > el.selectionStart && activeItem.b.t === 'p' ? { start: el.selectionStart, end: el.selectionEnd } : null;
    setAsk({ op, key: active, sel, n: Date.now() });
    open('ai');
  };
  const goTo = (index: number) => { const it = items[index]; if (it) { setDrawer(false); setActive(it.key); setFocus({ key: it.key }); } };
  const blocking = findings.filter(f => f.level === 'chan').length;

  return (
    <div className="pe" onFocusCapture={e => { if (e.target instanceof HTMLTextAreaElement && e.target.dataset.rich) lastEl.current = e.target; }}>
      <datalist id="pe-paths">{paths.map(p => <option key={p} value={p} />)}</datalist>

      <div className="pe-top">
        {back}
        <div className="pe-top__state">
          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          <span className={`pe-sync is-${s.sync.state}`} role="status" aria-live="polite" title={s.sync.error}>{sync}</span>
          {s.sync.state === 'loi' && !s.conflict && <button type="button" className="pe-link" onClick={() => void s.flush()}>Thử lại</button>}
        </div>
        <div className="pe-top__act">
          <Button variant="secondary" onClick={() => void save()} disabled={!canEdit || !s.unsaved || !!s.busy} loading={s.busy === 'save'} title="Ctrl + S">{s.busy !== 'save' && <Save size={16} />}<span>Lưu nháp</span></Button>
          <Button variant="secondary" onClick={() => setDialog('preview')}><Eye size={16} /><span>Xem trước</span></Button>
          {canPublish && s.cron && <Button variant="secondary" onClick={() => setDialog('schedule')} disabled={!!s.busy}><CalendarClock size={16} /><span>Hẹn giờ</span></Button>}
          {canPublish && <Button variant="primary" onClick={() => setDialog('publish')} disabled={!!s.busy}><Rocket size={16} /><span>{s.live ? 'Cập nhật' : 'Xuất bản'}</span></Button>}
          <ActionMenu label="Thao tác khác với bài" trigger={<button type="button" className="ax-icon-btn" aria-label="Thao tác khác với bài"><MoreHorizontal size={18} /></button>} actions={[
            { label: 'Phiên bản đã lưu', icon: <History size={15} />, onSelect: () => setDialog('versions') },
            { label: 'Khung bài mẫu', icon: <LayoutTemplate size={15} />, onSelect: () => setDialog('templates') },
            { label: 'Xem bài trên website', icon: <Eye size={15} />, hidden: !s.live, onSelect: () => window.open(`/blogs/${s.live!.slug}/`, '_blank', 'noopener') },
            { label: 'Gỡ khỏi website', icon: <EyeOff size={15} />, danger: true, hidden: !s.live || !canPublish, onSelect: async () => {
              if (!(await confirm({ title: 'Gỡ bài khỏi website?', body: `Địa chỉ /blogs/${s.live!.slug}/ sẽ báo không tìm thấy. Nội dung vẫn còn ở dạng nháp.`, confirmLabel: 'Gỡ bài', tone: 'danger' }))) return;
              const r = await s.send('publish', { published: false });
              setNote(r.ok ? { text: 'Đã gỡ bài khỏi website. Bài còn ở dạng nháp.' } : { text: r.error, bad: true });
            } }
          ]} />
          <button type="button" className="ax-icon-btn pe-panel-btn" aria-label="Mở ngăn trợ lý, SEO và thiết lập" aria-expanded={drawer} onClick={() => setDrawer(true)}><PanelRightOpen size={18} /></button>
        </div>
      </div>

      {s.conflict && (
        <div className="pe-banner is-warn" role="alert">
          <span><b>{s.conflict.opening ? 'Bài đã được lưu sau khi bản tự lưu này bắt đầu.' : 'Bài này vừa được sửa ở phiên khác.'}</b> {s.conflict.by && `${s.conflict.opening ? 'Bản tự lưu của' : 'Người sửa:'} ${s.conflict.by}${s.conflict.at ? `, ${vnTime(s.conflict.at)}` : ''}. `}Chưa có gì bị ghi đè. Chọn bản để làm tiếp:</span>
          <Button size="sm" variant="secondary" onClick={() => void s.takeTheirs()}>{s.conflict.opening ? 'Mở bản đã lưu' : 'Mở bản mới nhất'}</Button>
          <Button size="sm" variant="secondary" onClick={() => void s.keepMine()}>Giữ nội dung đang thấy</Button>
        </div>
      )}
      {s.rescue && (
        <div className="pe-banner is-info" role="status">
          <span>Trình duyệt này còn phần chưa gửi được lên máy chủ, lưu lúc {vnTime(s.rescue.at)}.</span>
          <Button size="sm" variant="secondary" onClick={s.restoreRescue}>Khôi phục</Button><Button size="sm" variant="ghost" onClick={s.dropRescue}>Bỏ</Button>
        </div>
      )}
      {s.schedule && s.schedule.status !== 'xong' && (
        <div className={`pe-banner ${s.schedule.status === 'loi' ? 'is-warn' : 'is-info'}`} role="status">
          <span>{s.schedule.status === 'loi' ? `Hẹn giờ lúc ${vnTime(s.schedule.at)} không đăng được: ${s.schedule.error}` : `Đã hẹn đăng lúc ${vnTime(s.schedule.at)} (giờ Việt Nam). Sửa thêm sau lúc hẹn sẽ không tự vào bản đăng; hẹn lại để cập nhật.`}</span>
          {canPublish && <Button size="sm" variant="ghost" onClick={async () => { const r = await s.send('unschedule'); setNote(r.ok ? { text: 'Đã bỏ lịch đăng.' } : { text: r.error, bad: true }); }}>Bỏ lịch</Button>}
        </div>
      )}
      {note && <div className={`pe-banner ${note.bad ? 'is-warn' : 'is-ok'}`} role={note.bad ? 'alert' : 'status'}><span>{note.text}</span>{!note.bad && s.live && <a className="pe-link" href={`/blogs/${s.live.slug}/`} target="_blank" rel="noopener">Xem bài đã đăng</a>}<button type="button" className="pe-mini" aria-label="Đóng thông báo" onClick={() => setNote(null)}><X size={14} /></button></div>}

      <div className="pe-grid">
        <div className="pe-main">
          {/* Thanh công cụ áp dụng cho khối đang chọn; giữ con trỏ trong bài khi bấm chuột */}
          <div className="pe-tools" role="toolbar" aria-label="Công cụ soạn bài" onMouseDown={e => { if ((e.target as HTMLElement).closest('button')) e.preventDefault(); }}>
            <button type="button" className="pe-tool is-main" onClick={() => setAdd({ key: active, replace: false })}><Plus size={16} /> Thêm nội dung</button>
            <span className="pe-tools__sep" />
            <button type="button" className="pe-tool" aria-label="Đậm" title="Đậm (Ctrl + B)" onClick={() => mark('**')}><Bold size={16} /></button>
            <button type="button" className="pe-tool" aria-label="Nghiêng" title="Nghiêng (Ctrl + I)" onClick={() => mark('*')}><Italic size={16} /></button>
            <button type="button" className="pe-tool" aria-label="Chèn liên kết" title="Chèn liên kết" onClick={startLink}><LinkIcon size={16} /></button>
            <span className="pe-tools__sep" />
            <ActionMenu align="start" label="Đổi kiểu khối" trigger={<button type="button" className="pe-tool" disabled={!activeItem || !canConvert(activeItem.b)}>{activeItem ? typeName(activeItem.b) : 'Kiểu khối'} <ChevronDown size={14} /></button>}
              actions={CONVERT.map(c => ({ label: CHOICES.find(x => x.id === c)!.name, onSelect: () => { s.setItems(l => l.map(x => (x.key === active ? { key: x.key, b: convert(x.b, c) } : x))); setFocus({ key: active }); } }))} />
            <button type="button" className="pe-tool" aria-label="Đưa khối lên" title="Đưa lên (Alt + ↑)" disabled={!activeItem || items[0].key === active} onClick={() => s.setItems(l => moveItem(l, active, -1))}><ArrowUp size={16} /></button>
            <button type="button" className="pe-tool" aria-label="Đưa khối xuống" title="Đưa xuống (Alt + ↓)" disabled={!activeItem || items[items.length - 1].key === active} onClick={() => s.setItems(l => moveItem(l, active, 1))}><ArrowDown size={16} /></button>
            <button type="button" className="pe-tool" aria-label="Nhân đôi khối" title="Nhân đôi (Ctrl + Shift + D)" disabled={!activeItem} onClick={() => { const k = newKey(); s.setItems(l => duplicateItem(l, active, k)); setFocus({ key: k }); }}><Copy size={16} /></button>
            <button type="button" className="pe-tool" aria-label="Xóa khối" title="Xóa khối (hoàn tác được)" disabled={!activeItem} onClick={() => { const i = items.findIndex(x => x.key === active), next = items[i + 1] || items[i - 1]; s.setItems(l => l.filter(x => x.key !== active)); if (next) setFocus({ key: next.key }); else setActive(''); }}><Trash2 size={16} /></button>
            <span className="pe-tools__sep" />
            <ActionMenu align="start" label="Trợ lý AI cho khối đang chọn" trigger={<button type="button" className="pe-tool" disabled={!activeItem || activeItem.b.t === 'images'}><Sparkles size={15} /> AI <ChevronDown size={14} /></button>}
              actions={AI_OPS.map(o => ({ label: o.name, onSelect: () => runOp(o.id) }))} />
            <span className="pe-tools__end" />
            <button type="button" className="pe-tool" aria-label="Hoàn tác" title="Hoàn tác (Ctrl + Z)" disabled={!s.canUndo} onClick={s.undo}><Undo2 size={16} /></button>
            <button type="button" className="pe-tool" aria-label="Làm lại" title="Làm lại (Ctrl + Y)" disabled={!s.canRedo} onClick={s.redo}><Redo2 size={16} /></button>
          </div>

          <div className="pe-paper">
            <Grow className="pe-title" aria-label="Tiêu đề bài" placeholder="Tiêu đề bài" maxLength={250} value={post.title} onChange={e => s.edit({ title: e.target.value.replace(/\n/g, ' ') }, 'title')} />
            <Grow className="pe-excerpt" aria-label="Tóm tắt" placeholder="Tóm tắt 1–2 câu: hiện ở thẻ bài và đầu bài" maxLength={1000} value={post.excerpt || ''} onChange={e => s.edit({ excerpt: e.target.value }, 'excerpt')} />
            <BlockList items={items} setItems={s.setItems} active={active} setActive={setActive} focus={focus} setFocus={setFocus} openAdd={(key, replace = false) => setAdd({ key, replace })} paths={paths} />
            <button type="button" className="pe-addend" onClick={() => setAdd({ key: items.at(-1)?.key || '', replace: false })}><Plus size={17} /> Thêm nội dung</button>
          </div>
        </div>

        {drawer && <button type="button" className="pe-scrim" aria-label="Đóng ngăn bên" onClick={() => setDrawer(false)} />}
        <aside className={`pe-side${drawer ? ' is-open' : ''}`} aria-label="Trợ lý, SEO và thiết lập">
          <div className="pe-side__head">
            <TabBar size="sm" value={panel} onChange={v => setPanel(v as Panel)} label="Ngăn bên của trình soạn" tabs={[{ id: 'ai', label: 'Trợ lý AI' }, { id: 'seo', label: 'SEO', ...(findings.length ? { count: findings.length } : {}) }, { id: 'thiet-lap', label: 'Thiết lập' }, { id: 'de-muc', label: 'Đề mục' }]} />
            <button type="button" className="ax-icon-btn pe-side__close" aria-label="Đóng ngăn bên" onClick={() => setDrawer(false)}><X size={17} /></button>
          </div>
          <div className="pe-side__body">
            {/* Trợ lý AI luôn được giữ để không mất đề xuất khi đổi tab */}
            <div hidden={panel !== 'ai'}><AiPanel s={s} ask={ask} canEdit={canEdit} topics={data.topics} cats={gptCats} tags={gptTags} /></div>
            {panel === 'seo' && <SeoPanel s={s} data={data} findings={findings} goTo={goTo} />}
            {panel === 'thiet-lap' && <SettingsPanel s={s} data={data} />}
            {panel === 'de-muc' && (
              <nav className="pe-toc" aria-label="Các đề mục của bài">
                {!toc.length && <p className="field-note">Chưa có đề mục. Thêm Đề mục lớn (H2) để chia bài thành các phần; mục lục trên website lấy từ đây.</p>}
                {toc.map(t => <button key={t.index} type="button" className={`is-l${t.level}`} onClick={() => goTo(t.index)}><ListTree size={14} aria-hidden="true" /> {t.title}</button>)}
              </nav>
            )}
          </div>
        </aside>
      </div>

      <Modal open={!!add} onOpenChange={o => { if (!o) setAdd(null); }} title="Thêm nội dung" description="Chọn khối muốn thêm vào bài" size="lg">
        <div className="pe-add">
          {(['Chữ', 'Hình và bảng', 'Khung nổi bật', 'Kêu gọi hành động'] as const).map(g => (
            <section key={g}><h3>{g}</h3><div>{CHOICES.filter(c => c.group === g).map(c => <button key={c.id} type="button" autoFocus={c.id === 'p'} onClick={() => insert(c.id)}><b>{c.name}</b><small>{c.hint}</small></button>)}</div></section>
          ))}
        </div>
      </Modal>
      <Modal open={dialog === 'templates'} onOpenChange={o => { if (!o) setDialog(''); }} title="Khung bài mẫu" description="Khung có sẵn đề mục và chỗ trống [cần …] để điền. Không có số liệu hay kết quả dựng sẵn." size="lg">
        <div className="pe-add"><section><div>{POST_TEMPLATES.map(t => <button key={t.id} type="button" onClick={() => void applyTemplate(t)}><b>{t.name}</b><small>{t.use}</small></button>)}</div></section></div>
      </Modal>
      <Modal open={!!link} onOpenChange={o => { if (!o) setLink(null); }} title="Chèn liên kết" size="sm"
        footer={<><Button variant="ghost" onClick={() => setLink(null)}>Hủy</Button><Button variant="primary" disabled={!link?.text.trim() || !safeHref(link.href) || /[()]/.test(link.href)} onClick={putLink}>Chèn</Button></>}>
        {link && (
          <form className="pe-form" onSubmit={e => { e.preventDefault(); putLink(); }}>
            <label>Chữ hiển thị<input autoFocus={!link.text} value={link.text} maxLength={200} onChange={e => setLink({ ...link, text: e.target.value })} /></label>
            <label>Địa chỉ<input autoFocus={!!link.text} value={link.href} list="pe-paths" maxLength={500} placeholder="/giai-phap/ hoặc https://…" onChange={e => setLink({ ...link, href: e.target.value.trim() })} /><small>Gõ / để chọn trang có sẵn của DANAVA.</small></label>
            <button type="submit" hidden />
          </form>
        )}
      </Modal>

      {dialog === 'preview' && <PreviewDialog s={s} onClose={() => setDialog('')} />}
      {dialog === 'versions' && <VersionsDialog s={s} id={id} onClose={() => setDialog('')} onRestored={() => setNote({ text: 'Đã đưa phiên bản cũ vào khung soạn. Website chưa đổi; bấm Hoàn tác để quay lại.' })} />}
      {dialog === 'schedule' && <ScheduleDialog s={s} blocking={blocking} onClose={() => setDialog('')} onDone={text => setNote({ text })} />}
      {dialog === 'publish' && <PublishDialog s={s} findings={findings} data={data} onClose={() => setDialog('')} openSeo={() => { setDialog(''); open('seo'); }} onDone={text => setNote({ text })} />}
    </div>
  );
}
