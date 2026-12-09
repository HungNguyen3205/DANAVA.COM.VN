'use client';
/**
 * Trình chỉnh sửa website: trái (trang · thêm khối · cấu trúc) — giữa (trang đang sửa, vẽ bằng đúng bộ vẽ công khai)
 * — phải (thuộc tính). Thanh trên: trạng thái lưu, hoàn tác/làm lại, khổ màn hình, Lưu bản nháp, Xem trước, Xuất bản.
 *
 * Lưu: tự lưu sau 2,5 giây ngừng gõ + nút "Lưu bản nháp" (Ctrl+S). Mỗi lần lưu gửi kèm số bản nháp đang sửa;
 * máy chủ từ chối nếu ai đó vừa lưu bản khác (không ghi đè âm thầm). Mất mạng: giữ thay đổi trên màn hình, lưu lại khi có mạng.
 * Kéo thả bằng chuột / cảm ứng (nhấn giữ) / bàn phím; mọi thao tác kéo đều có nút thay thế (lên, xuống).
 */
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useDraggable, useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragOverEvent, type DragStartEvent
} from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowLeft, Undo2, Redo2, Save, Eye, Rocket, Loader2, Check, AlertTriangle, CloudOff, GripVertical, ChevronUp, ChevronDown, Copy, EyeOff, Trash2,
  Plus, Layers, FileText, LayoutPanelTop, Palette, Settings2, ExternalLink, History, Settings, PanelLeft, PanelRight, Monitor
} from 'lucide-react';
import { BLOCKS, BLOCK_GROUPS, checkDoc, cloneBlock, makeBlock, newId, slugify, type Block, type BlockType, type Page, type SiteDoc } from '@/lib/builder/schema';
import { BlockView, SiteRoot, type Ctx } from '../site/BwSite';
import { api, ApiError, fmtTime } from '../app/client';
import { useBuilder } from '../app/BuilderGate';
import { AssetPicker } from '../app/AssetPicker';
import { DEVICES, DeviceSwitch, type Device } from '../app/TemplatesScreen';
import { Confirm, Dialog, Menu, toast } from '../app/ui';
import { BlockInspector, PageInspector, ThemeInspector, type Patch } from './Inspector';

type Meta = { id: string; workspaceId: string; name: string; slug: string; kind: 'landing' | 'multi'; status: 'draft' | 'published' | 'changed' | 'trashed'; draftRev: number; publishedVersion: number | null; publishedAt: number | null; updatedAt: number; updatedBy: string };
type SaveState = 'saved' | 'dirty' | 'saving' | 'error' | 'offline' | 'conflict';
const SAVE_LABEL: Record<SaveState, string> = { saved: 'Đã lưu', dirty: 'Có thay đổi chưa lưu', saving: 'Đang lưu…', error: 'Lưu lỗi', offline: 'Mất mạng — chưa lưu', conflict: 'Có bản mới hơn' };

const inField = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

/* ---------- Khối trong vùng sửa ---------- */
function CanvasBlock({ block, ctx, selected, zoom, index, count, readOnly, dropBefore, onMove, onDuplicate, onToggle, onDelete }: {
  block: Block; ctx: Ctx; selected: boolean; zoom: number; index: number; count: number; readOnly: boolean; dropBefore: boolean;
  onMove: (d: number) => void; onDuplicate: () => void; onToggle: () => void; onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id, disabled: readOnly });
  return (
    <div ref={setNodeRef} data-bid={block.id}
      className={`bd-cb ${selected ? 'is-sel' : ''} ${block.hidden ? 'is-hidden' : ''} ${isDragging ? 'is-drag' : ''} ${dropBefore ? 'is-drop' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}>
      <BlockView block={block} ctx={ctx} />
      <span className="bd-cb__label" style={{ zoom: 1 / zoom }}>{BLOCKS[block.type].label}{block.hidden ? ' · đang ẩn' : ''}</span>
      {selected && !readOnly && (
        <div className="bd-cb__tools" style={{ zoom: 1 / zoom }} onClick={e => e.stopPropagation()}>
          <button className="bd-cb__grip" {...attributes} {...listeners} aria-label={`Kéo để di chuyển khối ${BLOCKS[block.type].label}`} title="Kéo để di chuyển"><GripVertical aria-hidden="true" /></button>
          <button onClick={() => onMove(-1)} disabled={index === 0} aria-label="Chuyển lên" title="Chuyển lên"><ChevronUp aria-hidden="true" /></button>
          <button onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Chuyển xuống" title="Chuyển xuống"><ChevronDown aria-hidden="true" /></button>
          <button onClick={onDuplicate} aria-label="Nhân bản" title="Nhân bản"><Copy aria-hidden="true" /></button>
          <button onClick={onToggle} aria-label={block.hidden ? 'Hiện khối' : 'Ẩn khối'} title={block.hidden ? 'Hiện' : 'Ẩn'}>{block.hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}</button>
          <button onClick={onDelete} aria-label="Xóa khối" title="Xóa" className="is-danger"><Trash2 aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}

function EndZone({ active, empty }: { active: boolean; empty: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'canvas-end' });
  return <div ref={setNodeRef} className={`bd-endzone ${active ? 'is-active' : ''} ${isOver ? 'is-over' : ''} ${empty ? 'is-empty' : ''}`}>{empty ? 'Trang chưa có khối — kéo khối vào đây hoặc bấm một khối ở cột trái' : active ? 'Thả vào cuối trang' : ''}</div>;
}

/* ---------- Thư viện khối (kéo vào trang hoặc bấm để thêm) ---------- */
function LibraryItem({ type, onAdd, disabled }: { type: BlockType; onAdd: () => void; disabled: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `new:${type}`, disabled });
  const def = BLOCKS[type];
  return (
    <li ref={setNodeRef} className={`bd-lib__item ${isDragging ? 'is-drag' : ''}`}>
      <button onClick={onAdd} disabled={disabled} title="Bấm để thêm sau khối đang chọn, hoặc kéo vào trang">
        <span className={`bd-lib__ico bd-lib__ico--${type}`} aria-hidden="true" />
        <span><strong>{def.label}</strong><small>{def.desc}</small></span>
      </button>
      {!disabled && <span className="bd-lib__grip" {...listeners} {...attributes} aria-label={`Kéo khối ${def.label} vào trang`}><GripVertical aria-hidden="true" /></span>}
    </li>
  );
}

/* ---------- Cấu trúc trang (danh sách khối sắp xếp được) ---------- */
function OutlineRow({ block, index, count, selected, readOnly, onSelect, onMove, onToggle }: { block: Block; index: number; count: number; selected: boolean; readOnly: boolean; onSelect: () => void; onMove: (d: number) => void; onToggle: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: `ol:${block.id}`, disabled: readOnly });
  const label = BLOCKS[block.type].label;
  const title = String(block.props.title || block.props.eyebrow || '').slice(0, 40);
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={`bd-ol__row ${selected ? 'is-sel' : ''} ${isDragging ? 'is-drag' : ''} ${block.hidden ? 'is-hidden' : ''}`}>
      {!readOnly && <span className="bd-ol__grip" {...listeners} {...attributes} aria-label={`Kéo để sắp xếp ${label}`}><GripVertical aria-hidden="true" /></span>}
      <button className="bd-ol__name" onClick={onSelect} aria-current={selected ? 'true' : undefined}><strong>{label}</strong>{title && <small>{title}</small>}</button>
      {!readOnly && <span className="bd-ol__btns">
        <button className="bd-icon-btn" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Chuyển ${label} lên`}><ChevronUp aria-hidden="true" /></button>
        <button className="bd-icon-btn" onClick={() => onMove(1)} disabled={index === count - 1} aria-label={`Chuyển ${label} xuống`}><ChevronDown aria-hidden="true" /></button>
        <button className="bd-icon-btn" onClick={onToggle} aria-label={block.hidden ? `Hiện ${label}` : `Ẩn ${label}`}>{block.hidden ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
      </span>}
    </li>
  );
}

export function Editor({ siteId }: { siteId: string }) {
  const { online } = useBuilder();
  const [doc, setDoc] = useState<SiteDoc | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [role, setRole] = useState<'manager' | 'editor' | 'viewer'>('viewer');
  const [loadError, setLoadError] = useState<ApiError | null>(null);
  const [save, setSave] = useState<SaveState>('saved');
  const [saveError, setSaveError] = useState('');
  const [pageId, setPageId] = useState('');
  const [sel, setSel] = useState('');
  const [focus, setFocus] = useState<{ path: string; n: number } | null>(null);
  const [device, setDevice] = useState<Device>('desktop');
  const [left, setLeft] = useState<'blocks' | 'outline' | 'pages'>('blocks');
  const [right, setRight] = useState<'block' | 'page' | 'theme'>('theme');
  const [panel, setPanel] = useState<'left' | 'stage' | 'right'>('stage');
  const [picker, setPicker] = useState<{ current: string; done: (url: string, alt: string) => void } | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [askDelete, setAskDelete] = useState<{ kind: 'page'; id: string } | null>(null);
  const [newPage, setNewPage] = useState(false);
  const [dragType, setDragType] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  const hist = useRef<{ past: SiteDoc[]; future: SiteDoc[]; lastKey: string; lastAt: number }>({ past: [], future: [], lastKey: '', lastAt: 0 });
  const rev = useRef(0);
  const seq = useRef(0);
  const savedSeq = useRef(0);
  const saving = useRef<Promise<boolean> | null>(null);
  const docRef = useRef<SiteDoc | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  docRef.current = doc;
  const readOnly = role === 'viewer' || meta?.status === 'trashed';

  /* ----- Tải ----- */
  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const v = await api<{ meta: Meta; doc: SiteDoc; role: 'manager' | 'editor' | 'viewer' }>(`/api/builder/sites/${siteId}/`);
      setDoc(v.doc); setMeta(v.meta); setRole(v.role);
      rev.current = v.meta.draftRev; seq.current = 0; savedSeq.current = 0;
      hist.current = { past: [], future: [], lastKey: '', lastAt: 0 };
      setPageId(p => (v.doc.pages.some(x => x.id === p) ? p : v.doc.pages[0].id));
      setSave('saved'); setSaveError('');
    } catch (e) { setLoadError(e as ApiError); }
  }, [siteId]);
  useEffect(() => { load(); }, [load]);

  const page = doc?.pages.find(p => p.id === pageId) || doc?.pages[0];
  const block = page?.blocks.find(b => b.id === sel) || null;

  /* ----- Sửa (mọi thay đổi đi qua đây: có hoàn tác, đánh dấu chưa lưu) ----- */
  const patch: Patch = useCallback((fn, key) => {
    if (readOnly) return;
    setDoc(cur => {
      if (!cur) return cur;
      const h = hist.current, now = Date.now();
      // Gõ liên tục trong cùng một ô: gộp thành một bước hoàn tác
      if (!(key && key === h.lastKey && now - h.lastAt < 1200)) { h.past.push(cur); if (h.past.length > 80) h.past.shift(); }
      h.future = []; h.lastKey = key || ''; h.lastAt = now;
      const next = structuredClone(cur);
      fn(next);
      seq.current++;
      return next;
    });
    setSave(s => (s === 'conflict' ? s : 'dirty'));
  }, [readOnly]);

  const undo = useCallback(() => {
    const h = hist.current;
    if (!h.past.length || !docRef.current) return;
    h.future.push(docRef.current); setDoc(h.past.pop()!); h.lastKey = ''; seq.current++; setSave('dirty');
  }, []);
  const redo = useCallback(() => {
    const h = hist.current;
    if (!h.future.length || !docRef.current) return;
    h.past.push(docRef.current); setDoc(h.future.pop()!); h.lastKey = ''; seq.current++; setSave('dirty');
  }, []);

  /* ----- Lưu ----- */
  const doSave = useCallback(async (): Promise<boolean> => {
    if (saving.current) { await saving.current; if (seq.current === savedSeq.current) return true; }
    if (!docRef.current || readOnly) return true;
    if (!navigator.onLine) { setSave('offline'); return false; }
    const mySeq = seq.current, body = { doc: docRef.current, rev: rev.current };
    setSave('saving');
    const run = (async () => {
      try {
        const v = await api<{ meta: Meta }>(`/api/builder/sites/${siteId}/`, { method: 'PUT', body });
        rev.current = v.meta.draftRev; savedSeq.current = mySeq; setMeta(v.meta); setSaveError('');
        setSave(seq.current === mySeq ? 'saved' : 'dirty');
        return true;
      } catch (e) {
        const err = e as ApiError;
        setSaveError(err.message);
        setSave(err.status === 409 ? 'conflict' : err.status === 0 ? 'offline' : 'error');
        return false;
      } finally { saving.current = null; }
    })();
    saving.current = run;
    return run;
  }, [siteId, readOnly]);

  // Tự lưu sau 2,5 giây ngừng sửa
  useEffect(() => {
    if (save !== 'dirty' || !online) return;
    const t = setTimeout(() => { doSave(); }, 2500);
    return () => clearTimeout(t);
  }, [doc, save, online, doSave]);
  useEffect(() => { if (online && (save === 'offline')) doSave(); }, [online, save, doSave]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (seq.current !== savedSeq.current) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  async function overwrite() {
    try {
      const v = await api<{ meta: Meta }>(`/api/builder/sites/${siteId}/`);
      rev.current = v.meta.draftRev; setSave('dirty'); await doSave();
    } catch (e) { toast((e as Error).message, 'error'); }
  }

  /* ----- Thao tác khối ----- */
  const pi = doc && page ? doc.pages.indexOf(page) : -1;
  const insertBlock = useCallback((type: BlockType, at?: number) => {
    if (!page || readOnly) return;
    const b = makeBlock(type);
    patch(d => {
      const list = d.pages[pi].blocks;
      let i = at ?? (sel ? list.findIndex(x => x.id === sel) + 1 : -1);
      if (i < 0) { const f = list.findIndex(x => x.type === 'footer'); i = f >= 0 ? f : list.length; }
      list.splice(i, 0, b);
    });
    setSel(b.id); setRight('block');
    setTimeout(() => document.querySelector(`[data-bid="${b.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    toast(`Đã thêm khối ${BLOCKS[type].label}.`);
  }, [page, pi, sel, patch, readOnly]);

  const moveBlock = useCallback((id: string, d: number) => {
    patch(x => { const l = x.pages[pi].blocks; const i = l.findIndex(b => b.id === id); const j = i + d; if (i < 0 || j < 0 || j >= l.length) return; x.pages[pi].blocks = arrayMove(l, i, j); });
    setTimeout(() => document.querySelector(`[data-bid="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
  }, [patch, pi]);
  const duplicateBlock = (id: string) => { const nb = { id: '' }; patch(x => { const l = x.pages[pi].blocks; const i = l.findIndex(b => b.id === id); const c = cloneBlock(l[i]); nb.id = c.id; l.splice(i + 1, 0, c); }); setTimeout(() => setSel(nb.id), 0); toast('Đã nhân bản khối.'); };
  const toggleBlock = (id: string) => patch(x => { const b = x.pages[pi].blocks.find(y => y.id === id); if (b) b.hidden = !b.hidden || undefined; });
  const deleteBlock = (id: string) => { patch(x => { x.pages[pi].blocks = x.pages[pi].blocks.filter(b => b.id !== id); }); setSel(''); setRight('page'); toast('Đã xóa khối. Bấm Hoàn tác (Ctrl+Z) nếu muốn lấy lại.'); };

  /* ----- Phím tắt ----- */
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); doSave(); return; }
      if (inField(e.target)) return;
      if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
      if (!sel || readOnly || document.querySelector('.bd-modal')) return;
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); moveBlock(sel, e.key === 'ArrowUp' ? -1 : 1); }
      if (e.key === 'Delete') { e.preventDefault(); deleteBlock(sel); }
      if (e.key === 'Escape') { setSel(''); setRight('page'); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  /* ----- Vùng sửa: thu phóng theo khổ máy ----- */
  const devWidth = DEVICES.find(d => d.id === device)!.width;
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const fit = () => setZoom(Math.min(1, Math.max(0.3, (el.clientWidth - 48) / devWidth)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [devWidth, doc === null]);

  function canvasClick(e: React.MouseEvent) {
    const t = e.target as HTMLElement;
    if (t.closest('.bd-cb__tools')) return;
    // Trong trình sửa: không mở liên kết, không gửi form
    if (t.closest('a, button, summary, label, input, textarea')) e.preventDefault();
    const b = t.closest<HTMLElement>('[data-bid]');
    if (!b) { setSel(''); setRight('page'); return; }
    setSel(b.dataset.bid!); setRight('block');
    const f = t.closest<HTMLElement>('[data-f]');
    if (f) setFocus({ path: f.dataset.f!, n: Date.now() });
    if (window.matchMedia('(max-width: 900px)').matches) setPanel('right');
  }

  /* ----- Kéo thả ----- */
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const onDragStart = (e: DragStartEvent) => setDragType(String(e.active.id));
  const onDragOver = (e: DragOverEvent) => setOverId(e.over ? String(e.over.id) : null);
  const onDragEnd = (e: DragEndEvent) => {
    const a = String(e.active.id), o = e.over ? String(e.over.id) : '';
    setDragType(null); setOverId(null);
    if (!page || !o) return;
    if (a.startsWith('new:')) {
      const i = o === 'canvas-end' ? page.blocks.length : page.blocks.findIndex(b => b.id === o);
      if (i >= 0) insertBlock(a.slice(4) as BlockType, i);
      return;
    }
    if (a !== o) {
      const from = page.blocks.findIndex(b => b.id === a), to = o === 'canvas-end' ? page.blocks.length - 1 : page.blocks.findIndex(b => b.id === o);
      if (from >= 0 && to >= 0) patch(x => { x.pages[pi].blocks = arrayMove(x.pages[pi].blocks, from, to); });
    }
  };
  const onOutlineEnd = (e: DragEndEvent) => {
    if (!page || !e.over) return;
    const a = String(e.active.id).slice(3), o = String(e.over.id).slice(3);
    const from = page.blocks.findIndex(b => b.id === a), to = page.blocks.findIndex(b => b.id === o);
    if (from >= 0 && to >= 0 && from !== to) patch(x => { x.pages[pi].blocks = arrayMove(x.pages[pi].blocks, from, to); });
  };

  /* ----- Trang ----- */
  function addPage(title: string) {
    if (!doc) return;
    const base = slugify(title, 50) || 'trang-moi';
    let path = base, n = 2;
    while (doc.pages.some(p => p.path === path)) path = `${base}-${n++}`;
    const home = doc.pages[0];
    const head = home.blocks.find(b => b.type === 'header'), foot = home.blocks.find(b => b.type === 'footer');
    const p: Page = { id: newId(), path, title: title.trim() || 'Trang mới', seo: { title: '', description: '', image: '' }, blocks: [...(head ? [cloneBlock(head)] : []), makeBlock('text', undefined, { title: title.trim() || 'Trang mới', text: 'Nội dung của trang.' }), ...(foot ? [cloneBlock(foot)] : [])] };
    patch(d => { d.pages.push(p); });
    setPageId(p.id); setSel(''); setRight('page'); setNewPage(false);
    toast(`Đã thêm trang “${p.title}”.`);
  }
  function deletePage(id: string) {
    patch(d => { d.pages = d.pages.filter((p, i) => i === 0 || p.id !== id); });
    setPageId(doc!.pages[0].id); setAskDelete(null); setSel('');
    toast('Đã xóa trang. Bấm Hoàn tác (Ctrl+Z) nếu muốn lấy lại.');
  }

  const pickImage = (current: string, done: (url: string, alt: string) => void) => setPicker({ current, done });
  const issues = useMemo(() => (doc ? checkDoc(doc) : []), [doc]);

  /* ----- Hiển thị ----- */
  if (loadError) {
    return (
      <div className="bd-boot">
        <AlertTriangle aria-hidden="true" />
        <h1>{loadError.status === 404 ? 'Không tìm thấy website' : loadError.status === 0 ? 'Mất kết nối' : 'Chưa mở được website'}</h1>
        <p>{loadError.message}</p>
        <div className="bd-row-actions"><button className="bd-btn" onClick={load}>Thử lại</button><Link className="bd-btn bd-btn--primary" href="/builder/">Về Website của tôi</Link></div>
      </div>
    );
  }
  if (!doc || !meta || !page) return <div className="bd-boot" role="status"><Loader2 className="bd-spin" aria-hidden="true" /> Đang mở trình chỉnh sửa…</div>;

  const ctx: Ctx = { doc, page, base: '', mode: 'edit', slug: meta.slug };
  const saveIcon = { saved: <Check aria-hidden="true" />, dirty: <span className="bd-dot bd-dot--warn" aria-hidden="true" />, saving: <Loader2 className="bd-spin" aria-hidden="true" />, error: <AlertTriangle aria-hidden="true" />, offline: <CloudOff aria-hidden="true" />, conflict: <AlertTriangle aria-hidden="true" /> }[save];
  const groups = BLOCK_GROUPS.map(g => ({ g, types: (Object.keys(BLOCKS) as BlockType[]).filter(t => BLOCKS[t].group === g) }));
  const tabBtn = (id: typeof left, label: string, icon: ReactNode) => <button role="tab" aria-selected={left === id} className={left === id ? 'is-on' : ''} onClick={() => setLeft(id)}>{icon}<span>{label}</span></button>;
  const rtab = (id: typeof right, label: string, icon: ReactNode, disabled = false) => <button role="tab" aria-selected={right === id} className={right === id ? 'is-on' : ''} onClick={() => setRight(id)} disabled={disabled}>{icon}<span>{label}</span></button>;

  return (
    <div className={`bd-editor bd-editor--panel-${panel}`}>
      {/* Thanh trên */}
      <header className="bd-etop">
        <Link href="/builder/" className="bd-icon-btn" aria-label="Về Website của tôi" title="Về Website của tôi"><ArrowLeft aria-hidden="true" /></Link>
        <div className="bd-etop__title">
          <strong title={meta.name}>{meta.name}</strong>
          {doc.pages.length > 1
            ? <label className="bd-etop__page"><span className="bd-sr">Trang đang sửa</span><select value={page.id} onChange={e => { setPageId(e.target.value); setSel(''); setRight('page'); }}>{doc.pages.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
            : <small>{page.title}</small>}
        </div>
        <div className={`bd-save bd-save--${save}`} role="status" aria-live="polite" title={saveError || (save === 'saved' && meta.updatedAt ? `Lưu ${fmtTime(meta.updatedAt)}` : '')}>
          {saveIcon}<span>{readOnly ? (meta.status === 'trashed' ? 'Trong thùng rác — chỉ xem' : 'Chỉ xem') : SAVE_LABEL[save]}</span>
        </div>
        <div className="bd-etop__tools">
          <button className="bd-icon-btn" onClick={undo} disabled={readOnly || !hist.current.past.length} aria-label="Hoàn tác" title="Hoàn tác (Ctrl+Z)"><Undo2 aria-hidden="true" /></button>
          <button className="bd-icon-btn" onClick={redo} disabled={readOnly || !hist.current.future.length} aria-label="Làm lại" title="Làm lại (Ctrl+Shift+Z)"><Redo2 aria-hidden="true" /></button>
          <DeviceSwitch value={device} onChange={setDevice} />
        </div>
        <div className="bd-etop__actions">
          {!readOnly && <button className="bd-btn bd-btn--sm" onClick={() => doSave()} disabled={save === 'saving' || save === 'saved'} title="Lưu bản nháp (Ctrl+S)"><Save aria-hidden="true" /><span>Lưu bản nháp</span></button>}
          <button className="bd-btn bd-btn--sm" onClick={async () => { if (save !== 'saved' && !readOnly) await doSave(); window.open(`/builder/xem-truoc/${siteId}/${page.path ? page.path + '/' : ''}`, '_blank', 'noopener'); }}><Eye aria-hidden="true" /><span>Xem trước</span></button>
          {!readOnly && <button className="bd-btn bd-btn--sm bd-btn--cta" onClick={() => setPublishOpen(true)}><Rocket aria-hidden="true" /><span>Xuất bản</span></button>}
          <Menu label="Thêm thao tác" items={[
            ...(meta.publishedVersion ? [{ label: 'Mở trang đã xuất bản', icon: <ExternalLink aria-hidden="true" />, onClick: () => window.open(`/s/${meta.slug}/`, '_blank', 'noopener') }] : []),
            { label: 'Lịch sử phiên bản', icon: <History aria-hidden="true" />, onClick: () => { location.href = `/builder/w/${siteId}/cai-dat/#phien-ban`; } },
            { label: 'Cài đặt website', icon: <Settings aria-hidden="true" />, onClick: () => { location.href = `/builder/w/${siteId}/cai-dat/`; } }
          ]} />
        </div>
      </header>

      {(save === 'conflict' || save === 'error' || save === 'offline') && (
        <div className={`bd-ebanner ${save === 'offline' ? '' : 'bd-ebanner--error'}`} role="alert">
          {save === 'offline' ? <CloudOff aria-hidden="true" /> : <AlertTriangle aria-hidden="true" />}
          <span>{save === 'conflict' ? 'Website vừa được lưu ở nơi khác (tab khác hoặc người khác). Chọn giữ bản nào:' : save === 'offline' ? 'Mất kết nối. Thay đổi vẫn còn trên màn hình và sẽ được lưu khi có mạng.' : `Chưa lưu được: ${saveError}`}</span>
          {save === 'conflict' ? <>
            <button className="bd-btn bd-btn--sm" onClick={load}>Tải bản mới nhất (bỏ thay đổi của tôi)</button>
            <button className="bd-btn bd-btn--sm bd-btn--primary" onClick={overwrite}>Ghi bản của tôi</button>
          </> : <button className="bd-btn bd-btn--sm" onClick={() => doSave()}>Thử lưu lại</button>}
        </div>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragOver={onDragOver} onDragEnd={onDragEnd} onDragCancel={() => { setDragType(null); setOverId(null); }}>
        {/* Cột trái */}
        <aside className="bd-eleft" aria-label="Trang và khối">
          <div className="bd-tabs" role="tablist" aria-label="Bảng bên trái">
            {tabBtn('blocks', 'Thêm khối', <Plus aria-hidden="true" />)}
            {tabBtn('outline', 'Cấu trúc', <Layers aria-hidden="true" />)}
            {tabBtn('pages', 'Trang', <FileText aria-hidden="true" />)}
          </div>
          <div className="bd-eleft__body" role="tabpanel">
            {left === 'blocks' && (readOnly ? <p className="bd-muted bd-pad">Bạn đang ở chế độ chỉ xem.</p> : (
              <div className="bd-lib">
                <p className="bd-muted bd-pad">Bấm để thêm sau khối đang chọn, hoặc giữ biểu tượng <GripVertical aria-hidden="true" className="bd-inline-ico" /> và kéo vào trang.</p>
                {groups.map(({ g, types }) => (
                  <section key={g}><h3>{g}</h3><ul>{types.map(t => <LibraryItem key={t} type={t} disabled={readOnly} onAdd={() => insertBlock(t)} />)}</ul></section>
                ))}
                <p className="bd-muted bd-pad">Khối nhận xét khách hàng, bản đồ, đặt lịch: giai đoạn sau.</p>
              </div>
            ))}
            {left === 'outline' && (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onOutlineEnd}>
                <SortableContext items={page.blocks.map(b => `ol:${b.id}`)} strategy={verticalListSortingStrategy}>
                  <ol className="bd-ol" aria-label={`Các khối của trang ${page.title}`}>
                    {page.blocks.map((b, i) => <OutlineRow key={b.id} block={b} index={i} count={page.blocks.length} selected={sel === b.id} readOnly={readOnly}
                      onSelect={() => { setSel(b.id); setRight('block'); document.querySelector(`[data-bid="${b.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}
                      onMove={d => moveBlock(b.id, d)} onToggle={() => toggleBlock(b.id)} />)}
                  </ol>
                </SortableContext>
                {!page.blocks.length && <p className="bd-muted bd-pad">Trang chưa có khối nào.</p>}
              </DndContext>
            )}
            {left === 'pages' && (
              <div className="bd-pages">
                <ul>
                  {doc.pages.map((p, i) => (
                    <li key={p.id}>
                      <button className={p.id === page.id ? 'is-on' : ''} aria-current={p.id === page.id ? 'page' : undefined} onClick={() => { setPageId(p.id); setSel(''); setRight('page'); }}>
                        <FileText aria-hidden="true" /><span><strong>{p.title}</strong><small>/{p.path ? p.path + '/' : ''}{i === 0 ? ' · Trang chủ' : ''}</small></span>
                      </button>
                    </li>
                  ))}
                </ul>
                {meta.kind === 'landing'
                  ? <p className="bd-muted bd-pad">Landing page chỉ có một trang. Cần nhiều trang? Tạo website loại “Nhiều trang”.</p>
                  : !readOnly && doc.pages.length < 12 && <button className="bd-btn bd-btn--sm bd-btn--ghost" onClick={() => setNewPage(true)}><Plus aria-hidden="true" /> Thêm trang</button>}
              </div>
            )}
          </div>
        </aside>

        {/* Vùng sửa */}
        <section className="bd-stage" ref={stage} aria-label="Trang đang sửa">
          <div className={`bd-frame bd-frame--${device} bd-frame--edit`} style={{ width: devWidth, zoom }} onClickCapture={canvasClick}>
            <SiteRoot doc={doc}>
              <SortableContext items={page.blocks.map(b => b.id)} strategy={verticalListSortingStrategy}>
                {page.blocks.map((b, i) => (
                  <CanvasBlock key={b.id} block={b} ctx={ctx} selected={sel === b.id} zoom={zoom} index={i} count={page.blocks.length} readOnly={readOnly}
                    dropBefore={!!dragType?.startsWith('new:') && overId === b.id}
                    onMove={d => moveBlock(b.id, d)} onDuplicate={() => duplicateBlock(b.id)} onToggle={() => toggleBlock(b.id)} onDelete={() => deleteBlock(b.id)} />
                ))}
              </SortableContext>
              {!readOnly && <EndZone active={!!dragType} empty={!page.blocks.length} />}
            </SiteRoot>
          </div>
        </section>

        <DragOverlay dropAnimation={null}>
          {dragType ? <div className="bd-dragchip">{BLOCKS[(dragType.startsWith('new:') ? dragType.slice(4) : page.blocks.find(b => b.id === dragType)?.type || 'text') as BlockType]?.label}</div> : null}
        </DragOverlay>
      </DndContext>

      {/* Cột phải */}
      <aside className="bd-eright" aria-label="Thuộc tính">
        <div className="bd-tabs" role="tablist" aria-label="Bảng thuộc tính">
          {rtab('block', 'Khối', <LayoutPanelTop aria-hidden="true" />, !block)}
          {rtab('page', 'Trang', <Settings2 aria-hidden="true" />)}
          {rtab('theme', 'Nhận diện', <Palette aria-hidden="true" />)}
        </div>
        <div className="bd-eright__body" role="tabpanel">
          {right === 'block' && block
            ? <BlockInspector key={block.id} doc={doc} page={page} block={block} patch={patch} pickImage={pickImage} focus={focus} readOnly={readOnly}
              index={page.blocks.indexOf(block)} count={page.blocks.length}
              onMove={d => moveBlock(block.id, d)} onDuplicate={() => duplicateBlock(block.id)} onToggleHidden={() => toggleBlock(block.id)} onDelete={() => deleteBlock(block.id)} />
            : right === 'theme'
              ? <ThemeInspector doc={doc} patch={patch} pickImage={pickImage} readOnly={readOnly} />
              : <PageInspector doc={doc} page={page} patch={patch} pickImage={pickImage} readOnly={readOnly} onDelete={() => setAskDelete({ kind: 'page', id: page.id })} />}
          {right === 'block' && !block && <p className="bd-muted bd-pad">Bấm vào một khối trên trang để sửa.</p>}
        </div>
      </aside>

      {/* Điện thoại: chuyển giữa các vùng */}
      <nav className="bd-emobile" aria-label="Vùng làm việc">
        <button className={panel === 'left' ? 'is-on' : ''} onClick={() => setPanel('left')}><PanelLeft aria-hidden="true" /> Khối & trang</button>
        <button className={panel === 'stage' ? 'is-on' : ''} onClick={() => setPanel('stage')}><Monitor aria-hidden="true" /> Trang</button>
        <button className={panel === 'right' ? 'is-on' : ''} onClick={() => setPanel('right')}><PanelRight aria-hidden="true" /> Thuộc tính</button>
      </nav>

      {picker && <AssetPicker ws={meta.workspaceId} current={picker.current} onClose={() => setPicker(null)} onPick={a => { picker.done(a.url, a.alt); setPicker(null); }} />}
      {publishOpen && <PublishDialog meta={meta} issues={issues} doc={doc} dirty={save !== 'saved'} doSave={doSave} rev={() => rev.current} siteId={siteId}
        onGoto={(p, b) => { setPublishOpen(false); if (p) setPageId(p); if (b) { setSel(b); setRight('block'); setTimeout(() => document.querySelector(`[data-bid="${b}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80); } }}
        onDone={m => { setMeta(m); setPublishOpen(false); }} onClose={() => setPublishOpen(false)} />}
      {askDelete && <Confirm title="Xóa trang?" danger confirm="Xóa trang" text={<p>Trang <b>{doc.pages.find(p => p.id === askDelete.id)?.title}</b> và các khối trong trang sẽ bị xóa khỏi bản nháp. Bản đã xuất bản không đổi cho tới lần xuất bản sau.</p>} onConfirm={() => deletePage(askDelete.id)} onClose={() => setAskDelete(null)} />}
      {newPage && <NewPageDialog onAdd={addPage} onClose={() => setNewPage(false)} />}
    </div>
  );
}

function NewPageDialog({ onAdd, onClose }: { onAdd: (title: string) => void; onClose: () => void }) {
  const [t, setT] = useState('');
  return (
    <Dialog title="Thêm trang" onClose={onClose} footer={<><button className="bd-btn" onClick={onClose}>Hủy</button><button className="bd-btn bd-btn--primary" disabled={t.trim().length < 2} onClick={() => onAdd(t)}>Thêm trang</button></>}>
      <label className="bd-field"><span>Tên trang</span><input value={t} onChange={e => setT(e.target.value)} maxLength={80} placeholder="Ví dụ: Bảng giá" autoFocus onKeyDown={e => { if (e.key === 'Enter' && t.trim().length >= 2) onAdd(t); }} /><small>Đường dẫn: /{slugify(t, 50) || 'trang-moi'}/ — đổi được sau.</small></label>
      <p className="bd-muted">Trang mới có sẵn đầu trang, chân trang giống trang chủ và một đoạn nội dung để bạn bắt đầu.</p>
    </Dialog>
  );
}

function PublishDialog({ meta, issues, doc, dirty, doSave, rev, siteId, onGoto, onDone, onClose }: {
  meta: Meta; issues: ReturnType<typeof checkDoc>; doc: SiteDoc; dirty: boolean; doSave: () => Promise<boolean>; rev: () => number; siteId: string;
  onGoto: (pageId?: string, blockId?: string) => void; onDone: (m: Meta) => void; onClose: () => void;
}) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<Meta | null>(null);
  const warns = issues.filter(i => i.level === 'warn'), infos = issues.filter(i => i.level === 'info');
  async function publish() {
    setBusy(true); setError('');
    try {
      if (dirty && !(await doSave())) throw Error('Chưa lưu được bản nháp nên chưa xuất bản. Hãy kiểm tra thông báo lưu ở thanh trên.');
      const v = await api<{ meta: Meta }>(`/api/builder/sites/${siteId}/publish/`, { method: 'POST', body: { note, rev: rev() } });
      setDone(v.meta);
      toast(`Đã xuất bản phiên bản ${v.meta.publishedVersion}.`);
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  if (done) {
    return (
      <Dialog title="Đã xuất bản" onClose={() => onDone(done)} footer={<><button className="bd-btn" onClick={() => onDone(done)}>Tiếp tục chỉnh sửa</button><a className="bd-btn bd-btn--primary" href={`/s/${done.slug}/`} target="_blank" rel="noopener"><ExternalLink aria-hidden="true" /> Mở trang công khai</a></>}>
        <div className="bd-published">
          <span className="bd-published__ok"><Check aria-hidden="true" /></span>
          <p><b>{done.name}</b> đang hiển thị phiên bản <b>{done.publishedVersion}</b> tại địa chỉ thử nghiệm:</p>
          <p><code>/s/{done.slug}/</code></p>
          <p className="bd-muted">Môi trường thử nghiệm: trang có thẻ noindex (không lên Google). Tên miền riêng sẽ kết nối ở giai đoạn sau, sau khi xác minh DNS và chứng chỉ.</p>
        </div>
      </Dialog>
    );
  }
  return (
    <Dialog title="Xuất bản website" onClose={onClose} wide footer={<><button className="bd-btn" onClick={onClose}>Hủy</button><button className="bd-btn bd-btn--cta" onClick={publish} disabled={busy}>{busy ? <Loader2 className="bd-spin" aria-hidden="true" /> : <Rocket aria-hidden="true" />} {busy ? 'Đang xuất bản…' : meta.publishedVersion ? 'Xuất bản bản cập nhật' : 'Xuất bản lần đầu'}</button></>}>
      <p>Bản nháp hiện tại ({doc.pages.length} trang) sẽ được chụp thành <b>phiên bản {(meta.publishedVersion || 0) + 1}</b> và thay cho bản công khai tại <code>/s/{meta.slug}/</code>. Các phiên bản cũ vẫn được giữ để quay lại khi cần.</p>
      <section className="bd-checks" aria-label="Kiểm tra trước khi xuất bản">
        <h3>Kiểm tra nhanh {issues.length ? `(${issues.length})` : ''}</h3>
        {!issues.length ? <p className="bd-check bd-check--ok"><Check aria-hidden="true" /> Không thấy vấn đề: liên kết, mô tả ảnh, tương phản màu và mô tả trang đều ổn.</p> : (
          <ul>
            {[...warns, ...infos].slice(0, 12).map((i, k) => (
              <li key={k} className={`bd-check bd-check--${i.level}`}>
                {i.level === 'warn' ? <AlertTriangle aria-hidden="true" /> : <span className="bd-dot" aria-hidden="true" />}
                <span>{i.text}</span>
                {(i.blockId || i.pageId) && <button className="bd-link" onClick={() => onGoto(i.pageId, i.blockId)}>Sửa</button>}
              </li>
            ))}
          </ul>
        )}
        <p className="bd-muted">Đây là gợi ý, không chặn xuất bản.</p>
      </section>
      <label className="bd-field"><span>Ghi chú phiên bản (không bắt buộc)</span><input value={note} onChange={e => setNote(e.target.value)} maxLength={300} placeholder="Ví dụ: Cập nhật bảng giá tháng 12" /></label>
      {error && <p className="bd-alert bd-alert--error" role="alert">{error}</p>}
    </Dialog>
  );
}
