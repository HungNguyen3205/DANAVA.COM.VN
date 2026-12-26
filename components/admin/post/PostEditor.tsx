'use client';
/**
 * Trình soạn bài viết (Nội dung website → Bài viết → mở một bài). Ba bước: viết (tiêu đề, tóm tắt, nội dung hoặc nhờ AI) →
 * ảnh, ảnh bìa, danh mục → xem trước, kiểm tra, xuất bản.
 * Thanh đầu trang: ← Bài viết, trạng thái lưu; Xem trước, Xuất bản/Cập nhật, menu ⋯ (Lưu nháp, Lịch sử phiên bản, Hẹn giờ, Khung bài mẫu…).
 * Cột bên có 3 tab: Thông tin bài · AI · Kiểm tra. Nút tròn ở mép trái cột bên ẩn cột (còn lại dải icon mỏng ở mép phải; bấm icon mở đúng tab).
 * Lựa chọn ẩn/hiện nhớ trong trình duyệt, không đổi dữ liệu bài.
 * Màn hình ≤ 1180px: cột bên mở thành ngăn kéo (≤ 900px: ngăn trượt từ dưới lên), Esc đóng, giữ focus bên trong.
 * Dữ liệu: usePostDoc.ts → /api/admin/posts/. Lưu và xuất bản CHỈ bài này, không đụng bản nháp khác của website.
 * Mở bài, đổi tab, đóng/mở cột bên, tập trung viết, xem trước: không gọi s.edit / s.setItems nên không đổi bài.
 */
import {
  ArrowLeft, Bold, CalendarClock, ChevronDown, Eye, EyeOff, History, ImagePlus, Italic, LayoutTemplate, Link as LinkIcon, List,
  ChevronLeft, ChevronRight, FileText, ListChecks, MoreHorizontal, PanelRightOpen, Plus, Redo2, Save, Sparkles, Undo2, X
} from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import type { Post, SiteData } from '@/lib/content';
import { safeHref, tocOf } from '@/lib/article';
import { can } from '@/lib/permissions';
import { checkPost, knownPaths } from '@/lib/post-check';
import { placeBlocks, type PlaceMode, type PostTemplate } from '@/lib/post-templates';
import { topicChoices, usedTags } from '@/lib/blog-taxonomy';
import { ActionMenu, Button, ErrorState, LoadingState, Modal, StatusBadge, TabBar, useConfirm } from '../kit';
import { useAdminUser } from '../ui';
import { AiPanel, AI_OPS, type AiAsk } from './AiPanel';
import { AiWriteDialog } from './AiWrite';
import { BlockList, duplicateItem, moveItem, setNative, wrapText, type Focus } from './BlockList';
import { editTarget, richHandleOf, type EditTarget } from './RichLine';
import { CHOICES, CONVERT, canConvert, convert, typeName } from './blockTools';
import { PreviewDialog, PublishDialog, ScheduleDialog, TemplatesDialog, VersionsDialog, vnTime } from './dialogs';
import { Grow } from './Grow';
import { IMAGE_TYPES, imageFiles, insertAt, type Place } from './placeTools';
import { SeoPanel, summarize, summaryLine, type FixTarget } from './SeoPanel';
import { SettingsPanel } from './SettingsPanel';
import { useImageUploads } from './useImageUploads';
import { NOT_FOUND, newKey, stamp, toItems, usePostDoc } from './usePostDoc';

type Panel = 'thong-tin' | 'ai' | 'kiem-tra';
type Dialog = '' | 'preview' | 'publish' | 'schedule' | 'versions' | 'templates';
const STATIC_PATHS = ['/', '/giai-phap/', '/du-an/', '/blogs/', '/lien-he/', '/dich-vu/', '/he-sinh-thai/', '/doi-tac/'];
/** Chế độ Tập trung viết: chỉ là tùy chọn giao diện của trình duyệt này */
const FOCUS_KEY = 'danava.pe.focus';
/** Dải icon khi ẩn cột bên (màn hình rộng): bấm icon mở cột bên đúng tab đó */
const RAIL: { id: Panel; label: string; icon: ReactNode }[] = [
  { id: 'thong-tin', label: 'Thông tin', icon: <FileText size={18} /> },
  { id: 'ai', label: 'AI', icon: <Sparkles size={18} /> },
  { id: 'kiem-tra', label: 'Kiểm tra', icon: <ListChecks size={18} /> }
];
/** Dưới mốc này cột bên là ngăn kéo (khớp @media trong admin-post.css) */
const NARROW = '(max-width: 1180px)';
const TEXT_BLOCKS = new Set(['p', 'h', 'quote', 'note']);
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]):not([type=file]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const m = matchMedia(NARROW), on = () => setNarrow(m.matches);
    on(); m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return narrow;
}
/** Tên kiểu khối trên thanh công cụ (đoạn văn / tiêu đề mục / tiêu đề phụ; còn lại theo typeName) */
const blockLabel = (b: Parameters<typeof typeName>[0]): { name: string; hint?: string } =>
  b.t === 'p' ? { name: 'Đoạn văn' } : b.t === 'h' ? (b.level === 3 ? { name: 'Tiêu đề phụ', hint: 'H3' } : { name: 'Tiêu đề mục', hint: 'H2' }) : { name: typeName(b) };
const CONVERT_NAME: Record<string, string> = { p: 'Đoạn văn', h2: 'Tiêu đề mục (H2)', h3: 'Tiêu đề phụ (H3)' };

export function PostEditor({ id, seed, data, onBack, onSaved, onRisk, onNew }: {
  id: string; seed: Post | null; data: SiteData; onBack: () => void; onSaved: () => void; onNew?: () => void;
  /** Báo cho khung quản trị biết còn chữ chưa tới máy chủ (hỏi trước khi rời màn hình) */
  onRisk: (risky: boolean) => void;
}) {
  const s = usePostDoc(id, seed, onSaved);
  const user = useAdminUser(), confirm = useConfirm();
  const canPublish = can(user.role, 'content.publish'), canEdit = can(user.role, 'content.draft');
  const narrow = useNarrow();
  const [panel, setPanel] = useState<Panel>('thong-tin'), [drawer, setDrawer] = useState(false);
  const [aiWrite, setAiWrite] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  // Đã mở Xuất bản / Hẹn giờ ít nhất một lần: tab Kiểm tra thôi hiện lời nhắc nhẹ của bài trống
  const [tried, setTried] = useState(false);
  const [dialog, setDialog] = useState<Dialog>('');
  const [active, setActive] = useState(''), [focus, setFocus] = useState<Focus | null>(null);
  // Đích của menu Thêm nội dung: place null = chưa chọn chỗ (không tự chèn ảnh xuống cuối bài); replace = thay khối đoạn trống (gõ "/")
  const [add, setAdd] = useState<{ place: Place | null; replace: boolean } | null>(null);
  // el: textarea data-rich (a, z theo chữ lưu) hoặc ô trực quan RichLine (a, z theo chữ nhìn thấy)
  const [link, setLink] = useState<{ el: HTMLElement; a: number; z: number; text: string; href: string } | null>(null);
  const [ask, setAsk] = useState<AiAsk | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const lastEl = useRef<HTMLTextAreaElement | null>(null);
  const imgIn = useRef<HTMLInputElement>(null), imgPlace = useRef<Place | null>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null), sideRef = useRef<HTMLElement>(null), returnTo = useRef<HTMLElement | null>(null);
  const up = useImageUploads({ postId: id, current: s.current, setItems: s.setItems });

  useEffect(() => { onRisk(s.risky); return () => onRisk(false); }, [s.risky, onRisk]);
  useEffect(() => { if (!note || note.bad) return; const t = setTimeout(() => setNote(null), 7000); return () => clearTimeout(t); }, [note]);
  useEffect(() => { try { setFocusMode(localStorage.getItem(FOCUS_KEY) === '1'); } catch {} }, []);

  const deferred = useDeferredValue(s.post), brief = useDeferredValue(s.brief);
  const findings = useMemo(() => (deferred ? checkPost(deferred, data, brief) : []), [deferred, data, brief]);
  const paths = useMemo(() => [...new Set([...STATIC_PATHS, ...[...knownPaths(data)].filter(x => x[1]).map(x => x[0])])].filter(p => p !== `/blogs/${s.post?.slug}/`), [data, s.post?.slug]);
  const toc = useMemo(() => (s.doc ? tocOf(s.doc.items.map(i => i.b)) : []), [s.doc]);
  // Danh mục và thẻ thật đưa vào prompt ChatGPT (tab AI)
  const gptCats = useMemo(() => topicChoices(data).filter(t => t.published), [data]), gptTags = useMemo(() => usedTags(data).slice(0, 25), [data]);
  const summary = useMemo(() => (deferred ? summarize(deferred, findings, brief) : null), [deferred, findings, brief]);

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
  // Ngăn kéo cột bên (màn hình hẹp): Esc đóng, Tab không thoát ra ngoài, đóng thì trả focus về chỗ cũ
  const drawerOpen = narrow && drawer;
  useEffect(() => {
    if (!drawerOpen) return;
    returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const box = sideRef.current;
    box?.querySelector<HTMLElement>('.pe-side__close')?.focus();
    const onKey = (e: KeyboardEvent) => {
      // Hộp thoại / menu mở từ trong ngăn (chọn ảnh, xác nhận…) tự lo phím của nó
      if (document.querySelector('.ax-dialog, .ax-menu')) return;
      if (e.key === 'Escape') { setDrawer(false); return; }
      if (e.key !== 'Tab' || !box) return;
      const list = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => el.offsetParent !== null);
      if (!list.length) return;
      const first = list[0], last = list[list.length - 1], cur = document.activeElement;
      if (!box.contains(cur)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && cur === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus(); }
    };
    addEventListener('keydown', onKey);
    return () => { removeEventListener('keydown', onKey); const r = returnTo.current; if (r?.isConnected) r.focus({ preventScroll: true }); };
  }, [drawerOpen]);

  const back = <Button variant="ghost" onClick={onBack}><ArrowLeft size={16} /> Bài viết</Button>;
  if (s.loadError) return (
    <div className="pe-load">{back}<ErrorState retry={s.loadError === NOT_FOUND ? undefined : s.reload}>{s.loadError}</ErrorState>
      {s.loadError === NOT_FOUND && onNew && !s.rescue && <div className="pe-load__next"><Button variant="primary" onClick={onNew}><Plus size={16} /> Viết bài mới</Button></div>}
      {s.rescue && <div className="pe-banner is-info" role="status"><span>Trình duyệt này còn một bản của bài, lưu lúc {vnTime(s.rescue.at)}.</span><Button size="sm" variant="secondary" onClick={s.restoreRescue}>Mở bản đó</Button></div>}
    </div>
  );
  if (!s.doc || !s.post) return <div className="pe-load">{back}<LoadingState label="Đang mở bài…" rows={6} /></div>;

  const { doc, post } = s, items = doc.items;
  const activeItem = items.find(i => i.key === active);
  const empty = !items.some(i => i.b.t !== 'p' || i.b.text.trim());
  const calm = empty && !post.title.trim() && !tried;
  const status = s.live ? (s.unsaved || stamp(s.live) !== stamp(post) ? { tone: 'info' as const, label: 'Đang công khai · có thay đổi chưa đăng' } : { tone: 'success' as const, label: 'Đang công khai' })
    : post.archived ? { tone: 'neutral' as const, label: 'Lưu trữ' } : { tone: 'warning' as const, label: 'Chưa đăng' };
  const sync = s.sync.state === 'dang' || s.sync.state === 'cho' ? 'Đang lưu…' : s.sync.state === 'loi' ? 'Chưa lưu được'
    : s.sync.state === 'da' ? 'Đã lưu' : 'Chưa có thay đổi';
  const sideShown = narrow ? drawer : !focusMode;

  const setFocusPref = (on: boolean) => { setFocusMode(on); try { localStorage.setItem(FOCUS_KEY, on ? '1' : '0'); } catch {} };
  /** Mở cột bên: màn hình rộng → tắt Tập trung viết; màn hình hẹp → mở ngăn kéo */
  const openSide = () => { if (narrow) setDrawer(true); else setFocusPref(false); };
  const open = (p: Panel) => { setPanel(p); openSide(); };
  // "Nhờ AI viết": hộp thoại rộng (từ thông tin gốc / theo chủ đề / bài từ ChatGPT)
  const onAskAi = () => setAiWrite(true);
  const openPublish = () => { setTried(true); setDialog('publish'); };
  const fix = (t: FixTarget) => {
    if (t === 'info') return setPanel('thong-tin');
    if (t === 'ai') return setPanel('ai');
    if (t === 'slug') { setTimeout(() => document.getElementById('pe-slug')?.focus(), 30); return; }
    if (narrow) setDrawer(false);
    if (t === 'title') setTimeout(() => titleRef.current?.focus(), 30);
    else if (items[0]) { setActive(items[0].key); setFocus({ key: items[0].key }); }
  };
  /** Bấm vào khoảng trống của trang giấy (không phải vào khối nào) → đặt con trỏ cuối khối chữ cuối cùng. Không tạo khối mới. */
  const onPaperClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t !== e.currentTarget && !t.hasAttribute('data-pe-fill')) return;
    const last = [...items].reverse().find(i => TEXT_BLOCKS.has(i.b.t));
    if (last) { setActive(last.key); setFocus({ key: last.key, at: 'end' }); }
  };
  /** Vị trí con trỏ trong bài: giữa đoạn văn → tách đoạn tại đó (bôi đen → sau phần bôi đen); khối khác → sau khối; chưa chọn → null. */
  const caretPlace = (): Place | null => {
    if (!activeItem) return null;
    const t = target();
    if (activeItem.b.t === 'p' && t?.el.closest(`[data-key="${active}"]`)) {
      if (t.kind === 'area') return { key: active, pos: t.el.selectionEnd };
      const at = t.h.caret(); // vị trí chữ nhìn thấy → insertAt tách bằng splitStoredAt, không cắt giữa ký hiệu
      if (at !== null) return { key: active, pos: at, vis: true };
    }
    return { key: active, side: 'after' };
  };
  const PICK_FIRST = 'Bấm vào chỗ muốn chèn ảnh trong bài (hoặc nút + giữa hai khối) rồi chọn Ảnh.';
  const insert = (choice: string) => {
    if (!add) return;
    const make = CHOICES.find(c => c.id === choice)!.make, fresh = toItems([make()]), place = add.place;
    setAdd(null);
    if (!place) {
      if (choice === 'image') return setNote({ text: PICK_FIRST });
      s.setItems(l => [...l, ...fresh]);
    } else if (add.replace) s.setItems(l => l.flatMap(x => (x.key === place.key ? fresh : [x])));
    else s.setItems(l => insertAt(l, place, fresh, newKey));
    // Đợi hộp thoại trả focus xong rồi đưa con trỏ vào khối mới
    setTimeout(() => { setActive(fresh[0].key); setFocus({ key: fresh[0].key }); }, 60);
  };
  /** Khung bài mẫu: bài trống → dùng luôn; có chữ → cuối bài / sau khối đang chọn / thay toàn bộ (hỏi lại). Một bước hoàn tác. */
  const applyTemplate = async (t: PostTemplate, mode: PlaceMode) => {
    setDialog('');
    const cur = s.current();
    if (!cur) return;
    const empty = !cur.items.some(i => i.b.t !== 'p' || i.b.text.trim());
    if (!empty && mode === 'thay' && !(await confirm({ title: `Thay toàn bộ nội dung bằng khung “${t.name}”?`, body: 'Mọi đoạn, đề mục và ảnh đang có trong phần nội dung sẽ được thay bằng khung. Tiêu đề, tóm tắt và thiết lập giữ nguyên. Bấm Hoàn tác (Ctrl + Z) để lấy lại nội dung cũ.', confirmLabel: 'Thay toàn bộ', tone: 'danger' }))) return;
    const d = s.current() || cur, fresh = toItems(structuredClone(t.blocks));
    const r = placeBlocks(d.items, fresh, mode, active);
    s.commitDoc({ post: { ...d.post, ...(t.kind && !d.post.kind ? { kind: t.kind } : {}) }, items: r.items, touched: true });
    setNote({ text: r.where === 'thay' ? (empty ? `Đã dùng khung “${t.name}”. Điền các chỗ [cần …] và chọn ảnh cho khung nét đứt.` : `Đã thay nội dung bằng khung “${t.name}”. Bấm Hoàn tác (Ctrl + Z) để lấy lại nội dung cũ.`)
      : r.where === 'tai-cho' ? `Đã chèn khung “${t.name}” sau khối đang chọn. Có thể bấm Hoàn tác.` : `Đã thêm khung “${t.name}” vào cuối bài. Có thể bấm Hoàn tác.` });
    setTimeout(() => { setActive(fresh[0].key); setFocus({ key: fresh[0].key }); }, 60);
  };
  /** Nút Ảnh: nhớ vị trí con trỏ lúc bấm, chọn file xong mới chèn khối giữ chỗ tại đó */
  const pickImage = () => {
    const p = caretPlace();
    if (!p) return setNote({ text: PICK_FIRST });
    imgPlace.current = p; imgIn.current?.click();
  };
  const onImageFiles = (list: FileList | null) => {
    // Đọc hết tệp TRƯỚC khi xóa ô chọn: xóa value thì FileList của trình duyệt cũng rỗng theo
    const p = imgPlace.current, all = list ? [...list] : [], files = imageFiles(all);
    imgPlace.current = null;
    if (imgIn.current) imgIn.current.value = '';
    if (!p || !all.length) return;
    if (!files.length) return setNote({ text: 'Chỉ nhận ảnh PNG, JPEG hoặc WebP.', bad: true });
    if (!up.start(p, files)) setNote({ text: 'Khối đã chọn không còn trong bài. Bấm lại vào chỗ muốn chèn ảnh.', bad: true });
  };
  /** Ô chữ đích của nút định dạng: ô trực quan (RichLine) hoặc textarea data-rich được focus gần nhất. */
  const target = (): EditTarget | null => { const t = editTarget(); if (t) return t; const el = lastEl.current; return el?.isConnected && el.dataset.rich ? { kind: 'area', el } : null; };
  const mark = (m: string) => {
    const t = target();
    if (!t) return setNote({ text: 'Bôi đen chữ trong một đoạn trước khi bấm.' });
    if (t.kind === 'rich') { const err = t.h.toggle(m === '**' ? 'b' : 'i'); if (err) setNote({ text: err }); return; }
    const r = wrapText(t.el, m); setNative(t.el, r.value, r.start, r.end);
  };
  const startLink = () => {
    const t = target();
    if (!t) return setNote({ text: 'Đặt con trỏ trong một đoạn văn trước khi chèn liên kết.' });
    if (t.kind === 'rich') {
      const sel = t.h.getSelectionOffsets() || { a: t.h.visibleText().length, z: t.h.visibleText().length };
      return setLink({ el: t.el, a: sel.a, z: sel.z, text: t.h.visibleText().slice(sel.a, sel.z), href: '' });
    }
    const el = t.el, a = el.selectionStart, z = el.selectionEnd;
    setLink({ el, a, z, text: el.value.slice(a, z), href: '' });
  };
  const putLink = () => {
    if (!link) return;
    const href = safeHref(link.href), text = link.text.trim().replace(/[[\]]/g, '');
    if (!href || !text || /[()]/.test(href)) return;
    setLink(null);
    const el = link.el;
    if (!(el instanceof HTMLTextAreaElement)) {
      // Ô trực quan: chữ giữ nguyên thì giữ cả đậm / nghiêng, chỉ gắn liên kết
      setTimeout(() => { const err = richHandleOf(el)?.link(href, link.text.trim(), { a: link.a, z: link.z }); if (err) setNote({ text: err, bad: true }); }, 60);
      return;
    }
    const v = el.value, md = `[${text}](${href})`;
    setTimeout(() => setNative(el, v.slice(0, link.a) + md + v.slice(link.z), link.a + md.length), 60);
  };
  const runOp = (op: string) => {
    if (!activeItem) return;
    const t = target(), inBlock = t?.el.closest(`[data-key="${active}"]`) && activeItem.b.t === 'p';
    // Ô trực quan: quy vùng chọn ra vị trí chữ lưu (chỉ khi không cắt giữa ký hiệu; không được thì AI làm cả khối)
    const sel = !inBlock || !t ? null : t.kind === 'rich' ? t.h.storedSelection()
      : t.el.selectionEnd > t.el.selectionStart ? { start: t.el.selectionStart, end: t.el.selectionEnd } : null;
    setAsk({ op, key: active, sel, n: Date.now() });
    open('ai');
  };
  const goTo = (index: number) => { const it = items[index]; if (it) { setDrawer(false); setActive(it.key); setFocus({ key: it.key }); } };
  const blocking = findings.filter(f => f.level === 'chan').length;
  /** Đổi kiểu khối đang chọn (giữ nguyên chữ) */
  const convertTo = (c: string) => { s.setItems(l => l.map(x => (x.key === active ? { key: x.key, b: convert(x.b, c) } : x))); setFocus({ key: active }); };
  const isList = activeItem?.b.t === 'ul';
  const label = activeItem ? blockLabel(activeItem.b) : null;
  const check = summary && !calm ? { text: summaryLine(summary), tone: summary.mustFix ? 'is-stop' : summary.shouldDo ? '' : 'is-ok' } : null;
  const canSave = canEdit && s.unsaved && !s.busy;

  return (
    <div className={`pe${focusMode ? ' is-focus' : ''}`} onFocusCapture={e => { if (e.target instanceof HTMLTextAreaElement && e.target.dataset.rich) lastEl.current = e.target; }}>
      <datalist id="pe-paths">{paths.map(p => <option key={p} value={p} />)}</datalist>

      <div className="pe-top">
        <div className="pe-top__left">
          {back}
          <div className="pe-top__state">
            <span className={`pe-sync is-${s.sync.state}`} role="status" aria-live="polite" title={s.sync.state === 'loi' ? s.sync.error : s.sync.state === 'da' ? `Tự lưu lúc ${vnTime(s.sync.at, true)}` : undefined}>
              {sync}{s.sync.state === 'da' && <small> · {vnTime(s.sync.at, true)}</small>}
            </span>
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            {check && <button type="button" className={`pe-chip ${check.tone}`} onClick={() => open('kiem-tra')} title="Mở tab Kiểm tra">{check.text}</button>}
          </div>
        </div>
        <div className="pe-top__act">
          {narrow && !drawer && <Button variant="secondary" className="pe-open-side" onClick={openSide} aria-expanded={false} aria-controls="pe-side"><PanelRightOpen size={16} /><span>Mở cột bên</span></Button>}
          <Button variant="secondary" onClick={() => setDialog('preview')}><Eye size={16} /><span>Xem trước</span></Button>
          {canPublish ? <Button variant="primary" onClick={openPublish} disabled={!!s.busy}><span>{s.live ? 'Cập nhật' : 'Xuất bản'}</span></Button>
            : canEdit && <Button variant="primary" onClick={() => void save()} disabled={!canSave} loading={s.busy === 'save'} title="Ctrl + S"><span>Lưu nháp</span></Button>}
          <ActionMenu label="Thao tác khác với bài" trigger={<button type="button" className="ax-icon-btn pe-more" aria-label="Thao tác khác với bài"><MoreHorizontal size={18} /></button>} actions={[
            { label: s.busy === 'save' ? 'Đang lưu nháp…' : 'Lưu nháp (Ctrl + S)', icon: <Save size={15} />, hidden: !canPublish || !canEdit, disabled: !canSave, onSelect: () => void save() },
            { label: 'Lịch sử phiên bản', icon: <History size={15} />, onSelect: () => setDialog('versions') },
            { label: 'Hẹn giờ đăng', icon: <CalendarClock size={15} />, hidden: !canPublish || !s.cron, disabled: !!s.busy, onSelect: () => { setTried(true); setDialog('schedule'); } },
            { label: 'Khung bài mẫu', icon: <LayoutTemplate size={15} />, onSelect: () => setDialog('templates') },
            { label: 'Xem bài trên website', icon: <Eye size={15} />, hidden: !s.live, onSelect: () => window.open(`/blogs/${s.live!.slug}/`, '_blank', 'noopener') },
            { label: 'Gỡ khỏi website', icon: <EyeOff size={15} />, danger: true, hidden: !s.live || !canPublish, onSelect: async () => {
              if (!(await confirm({ title: 'Gỡ bài khỏi website?', body: `Địa chỉ /blogs/${s.live!.slug}/ sẽ báo không tìm thấy. Nội dung vẫn còn ở dạng nháp.`, confirmLabel: 'Gỡ bài', tone: 'danger' }))) return;
              const r = await s.send('publish', { published: false });
              setNote(r.ok ? { text: 'Đã gỡ bài khỏi website. Bài còn ở dạng nháp.' } : { text: r.error, bad: true });
            } }
          ]} />
        </div>
      </div>

      {s.conflict && (
        <div className="pe-banner is-warn" role="alert">
          <span><b>{s.conflict.opening ? 'Bài đã được lưu sau khi bản tự lưu này bắt đầu.' : 'Bài này vừa được sửa ở phiên khác.'}</b> {s.conflict.by && `${s.conflict.opening ? 'Bản tự lưu của' : 'Người sửa:'} ${s.conflict.by}${s.conflict.at ? `, ${vnTime(s.conflict.at)}` : ''}. `}Chưa có gì bị ghi đè. Chọn bản để làm tiếp:</span>
          <Button size="sm" variant="secondary" onClick={() => void s.takeTheirs()}>{s.conflict.opening ? 'Mở bản đã lưu' : 'Mở bản mới nhất'}</Button>
          <Button size="sm" variant="secondary" onClick={() => void s.keepMine()}>Giữ nội dung đang thấy</Button>
        </div>
      )}
      {s.sync.state === 'loi' && !s.conflict && (
        <div className="pe-banner is-warn" role="alert">
          <span><b>Chưa lưu được.</b> {s.sync.error} Nội dung vẫn còn trong khung soạn và trình duyệt này; hệ thống sẽ tự thử lại.</span>
          <Button size="sm" variant="secondary" onClick={() => void s.flush()}>Thử lại ngay</Button>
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

      <div className={`pe-grid${narrow ? ' is-solo' : sideShown ? '' : ' is-rail'}`}>
        <div className="pe-main">
          {/* Thanh công cụ áp dụng cho khối đang chọn; giữ con trỏ trong bài khi bấm chuột */}
          <div className="pe-tools" role="toolbar" aria-label="Công cụ soạn bài" onMouseDown={e => { if ((e.target as HTMLElement).closest('button')) e.preventDefault(); }}>
            <ActionMenu align="start" label="Đổi kiểu khối" trigger={
              <button type="button" className="pe-tool pe-tool--type" disabled={!activeItem || !canConvert(activeItem.b)} aria-label={`Kiểu khối: ${label ? label.name : 'chưa chọn'}`}>
                <span>{label ? label.name : 'Đoạn văn'}</span>{label?.hint && <small>{label.hint}</small>}<ChevronDown size={14} />
              </button>}
              actions={CONVERT.map(c => ({ label: CONVERT_NAME[c] || CHOICES.find(x => x.id === c)!.name, onSelect: () => convertTo(c) }))} />
            <span className="pe-tools__sep" />
            <button type="button" className="pe-tool" aria-label="Đậm" title="Đậm (Ctrl + B)" onClick={() => mark('**')}><Bold size={16} /></button>
            <button type="button" className="pe-tool" aria-label="Nghiêng" title="Nghiêng (Ctrl + I)" onClick={() => mark('*')}><Italic size={16} /></button>
            <button type="button" className="pe-tool" aria-label="Danh sách" aria-pressed={isList} title={isList ? 'Bỏ danh sách (về đoạn văn)' : 'Đổi thành danh sách'} disabled={!activeItem || !canConvert(activeItem.b)} onClick={() => convertTo(isList ? 'p' : 'ul')}><List size={16} /></button>
            <button type="button" className="pe-tool" aria-label="Chèn liên kết" title="Chèn liên kết" onClick={startLink}><LinkIcon size={16} /></button>
            <span className="pe-tools__sep" />
            <button type="button" className="pe-tool" title="Chèn ảnh tại vị trí con trỏ" onClick={pickImage}><ImagePlus size={16} /><span className="pe-tool__txt">Ảnh</span></button>
            <input ref={imgIn} hidden type="file" multiple accept={IMAGE_TYPES.join(',')} onChange={e => onImageFiles(e.target.files)} />
            <ActionMenu align="start" label="Thao tác với khối đang chọn" trigger={<button type="button" className="pe-tool" aria-label="Thao tác với khối đang chọn" title="Đưa lên, đưa xuống, nhân đôi, xóa khối" disabled={!activeItem}><MoreHorizontal size={16} /></button>} actions={[
              { label: 'Đưa lên (Alt + ↑)', disabled: !activeItem || items[0].key === active, onSelect: () => s.setItems(l => moveItem(l, active, -1)) },
              { label: 'Đưa xuống (Alt + ↓)', disabled: !activeItem || items[items.length - 1].key === active, onSelect: () => s.setItems(l => moveItem(l, active, 1)) },
              { label: 'Nhân đôi (Ctrl + Shift + D)', disabled: !activeItem, onSelect: () => { const k = newKey(); s.setItems(l => duplicateItem(l, active, k)); setFocus({ key: k }); } },
              { label: 'Xóa khối (hoàn tác được)', danger: true, disabled: !activeItem, onSelect: () => { const i = items.findIndex(x => x.key === active), next = items[i + 1] || items[i - 1]; s.setItems(l => l.filter(x => x.key !== active)); if (next) setFocus({ key: next.key }); else setActive(''); } }
            ]} />
            <ActionMenu align="start" label="AI cho khối đang chọn" trigger={<button type="button" className="pe-tool" title="AI sửa khối đang chọn" disabled={!activeItem || activeItem.b.t === 'images'}><Sparkles size={15} /><span className="pe-tool__txt">AI</span><ChevronDown size={14} /></button>}
              actions={AI_OPS.map(o => ({ label: o.name, onSelect: () => runOp(o.id) }))} />
            <span className="pe-tools__end" />
            <button type="button" className="pe-tool" aria-label="Hoàn tác" title="Hoàn tác (Ctrl + Z)" disabled={!s.canUndo} onClick={s.undo}><Undo2 size={16} /></button>
            <button type="button" className="pe-tool" aria-label="Làm lại" title="Làm lại (Ctrl + Y)" disabled={!s.canRedo} onClick={s.redo}><Redo2 size={16} /></button>
            <button type="button" className="pe-tool is-main" onClick={() => setAdd({ place: caretPlace(), replace: false })}><Plus size={16} /><span className="pe-tool__txt">Thêm nội dung</span></button>
          </div>

          <div className={`pe-paper${empty ? ' is-empty' : ''}`} onClick={onPaperClick}>
            <Grow ref={titleRef} className="pe-title" aria-label="Tiêu đề bài" placeholder="Tiêu đề bài" maxLength={250} value={post.title} onChange={e => s.edit({ title: e.target.value.replace(/\n/g, ' ') }, 'title')} />
            <Grow className="pe-excerpt" aria-label="Tóm tắt" placeholder="Tóm tắt 1–2 câu: hiện ở thẻ bài và đầu bài" maxLength={1000} value={post.excerpt || ''} onChange={e => s.edit({ excerpt: e.target.value }, 'excerpt')} />
            {empty && canEdit && (
              <div className="pe-start" role="group" aria-label="Bắt đầu nhanh">
                <span>Chưa biết bắt đầu từ đâu?</span>
                <Button size="sm" variant="secondary" onClick={onAskAi}><Sparkles size={15} /> Nhờ AI viết</Button>
                <Button size="sm" variant="secondary" onClick={() => setDialog('templates')}><LayoutTemplate size={15} /> Dùng mẫu bài</Button>
              </div>
            )}
            <BlockList items={items} setItems={s.setItems} active={active} setActive={setActive} focus={focus} setFocus={setFocus} openAdd={(key, replace = false) => setAdd({ place: { key, side: 'after' }, replace })} openAddAt={place => setAdd({ place, replace: false })}
              paths={paths} up={up} say={text => setNote({ text, bad: true })} />
            <div className="pe-fill" data-pe-fill="" aria-hidden="true" />
            <button type="button" className="pe-addend" onClick={() => setAdd({ place: { key: items[items.length - 1].key, side: 'after' }, replace: false })}><Plus size={17} /> Thêm nội dung</button>
          </div>
        </div>

        {drawerOpen && <button type="button" className="pe-scrim" aria-label="Đóng cột bên" tabIndex={-1} onClick={() => setDrawer(false)} />}
        <aside id="pe-side" ref={sideRef} className={`pe-side${drawerOpen ? ' is-open' : ''}${sideShown ? '' : ' is-hidden'}`} aria-label="Cột bên: thông tin bài, AI, kiểm tra"
          {...(drawerOpen ? { role: 'dialog', 'aria-modal': true } : {})}>
          {!narrow && <button type="button" className="pe-edge" aria-label="Ẩn cột bên" aria-expanded aria-controls="pe-side" title="Ẩn cột bên để viết rộng hơn" onClick={() => setFocusPref(true)}><ChevronRight size={16} /></button>}
          <div className="pe-side__head">
            <TabBar size="sm" value={panel} onChange={v => setPanel(v as Panel)} label="Cột bên của trình soạn" tabs={[
              { id: 'thong-tin', label: 'Thông tin bài' }, { id: 'ai', label: 'AI' },
              { id: 'kiem-tra', label: 'Kiểm tra', ...(summary && !calm && summary.mustFix ? { count: summary.mustFix } : {}) }
            ]} />
            {narrow && <button type="button" className="ax-icon-btn pe-side__close" aria-label="Đóng cột bên" title="Đóng" onClick={() => setDrawer(false)}><X size={17} /></button>}
          </div>
          <div className="pe-side__body">
            {/* Tab AI luôn được giữ để không mất đề xuất khi đổi tab hay ẩn cột bên */}
            <div hidden={panel !== 'ai'}><AiPanel s={s} ask={ask} canEdit={canEdit} topics={data.topics} cats={gptCats} tags={gptTags} findings={findings} goTo={goTo} onAskAi={onAskAi} onOpenCheck={() => open('kiem-tra')} /></div>
            {panel === 'thong-tin' && <SettingsPanel s={s} data={data} />}
            {panel === 'kiem-tra' && <SeoPanel s={s} data={data} findings={findings} goTo={goTo} calm={calm} onFix={fix} toc={toc} />}
          </div>
        </aside>
        {!narrow && !sideShown && (
          <nav className="pe-rail" aria-label="Mở cột bên">
            <button type="button" className="pe-rail__open" aria-label="Hiện cột bên" aria-expanded={false} aria-controls="pe-side" title="Hiện cột bên" onClick={openSide}><ChevronLeft size={18} /></button>
            {RAIL.map(r => (
              <button key={r.id} type="button" className={`pe-rail__item${panel === r.id ? ' is-on' : ''}`} onClick={() => open(r.id)} title={`Mở ${r.label}`}>
                <span className="pe-rail__icon">{r.icon}{r.id === 'kiem-tra' && summary && !calm && summary.mustFix > 0 && <b className="pe-rail__badge">{summary.mustFix}</b>}</span>
                <span className="pe-rail__txt">{r.label}</span>
              </button>
            ))}
          </nav>
        )}
      </div>

      <Modal open={!!add} onOpenChange={o => { if (!o) setAdd(null); }} title="Thêm nội dung" description="Chọn khối muốn thêm vào bài" size="lg">
        <div className="pe-add">
          {(['Chữ', 'Hình và bảng', 'Khung nổi bật', 'Kêu gọi hành động'] as const).map(g => (
            <section key={g}><h3>{g}</h3><div>{CHOICES.filter(c => c.group === g).map(c => <button key={c.id} type="button" autoFocus={c.id === 'p'} onClick={() => insert(c.id)}><b>{c.name}</b><small>{c.hint}</small></button>)}</div></section>
          ))}
        </div>
      </Modal>
      <TemplatesDialog open={dialog === 'templates'} onClose={() => setDialog('')} empty={empty}
        activeLabel={activeItem ? `“${typeName(activeItem.b)}”` : ''} onApply={(t, m) => void applyTemplate(t, m)} />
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
      <AiWriteDialog open={aiWrite} onOpenChange={setAiWrite} s={s} data={data} activeKey={active || null} />
      {dialog === 'publish' && <PublishDialog s={s} findings={findings} data={data} onClose={() => setDialog('')} openCheck={() => { setDialog(''); open('kiem-tra'); }} onDone={text => setNote({ text })} />}
    </div>
  );
}
