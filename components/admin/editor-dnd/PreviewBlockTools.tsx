'use client';
/**
 * Lớp công cụ khối trên khung xem trước của trình chỉnh sửa (chỉ dùng trong LandingPreview — trang /xem-truoc-landing/,
 * không bao giờ có trên trang công khai).
 * - Rê chuột vào khối (hoặc khối đang chọn): viền + thanh công cụ ⋮⋮ · ↑ · ↓ · nhân bản · ẩn/hiện · xoá.
 * - Kéo tay nắm ⋮⋮ (chuột hoặc chạm): vạch thả giữa các khối, tự cuộn khi gần mép, Esc huỷ.
 *   Thả → gửi { type: 'danava-lp:reorder', id, from, to } cho trình chỉnh sửa (đi qua cùng đường commit với cây khối → hoàn tác được).
 * - Bàn phím: các nút đều Tab tới được, có aria-label; trên tay nắm, phím ↑/↓ đưa khối lên/xuống.
 * Toạ độ: mọi phép đo dùng clientX/Y + getBoundingClientRect BÊN TRONG iframe nên không bị ảnh hưởng bởi scale() của khung ngoài.
 */
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, GripVertical, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { blockDef, type PageBlock } from '@/lib/page-blocks';
import { autoScrollSpeed, dropGap, gapToIndex, type PreviewAction } from '@/lib/preview-dnd';
import './preview-dnd.css';

type Drag = { id: string; from: number; pointer: number; y: number; gap: number | null };
type Box = { top: number; left: number; width: number; height: number };

const post = (msg: Record<string, unknown>) => window.parent.postMessage(msg, location.origin);
const blockEl = (id: string) => document.querySelector<HTMLElement>(`[data-block-id="${CSS.escape(id)}"]`);
const boxOf = (el: Element | null): Box | null => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: r.top, left: r.left, width: r.width, height: r.height };
};

export function PreviewBlockTools({ blocks, selected }: { blocks: PageBlock[]; selected?: string }) {
  const [hover, setHover] = useState('');
  const [pinned, setPinned] = useState(''); // khối có thanh công cụ đang được focus bằng bàn phím
  const [drag, setDrag] = useState<Drag | null>(null);
  const [, setTick] = useState(0);
  const dragRef = useRef<Drag | null>(null);
  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;
  const raf = useRef(0);

  const ids = blocks.map(b => b.id);
  const active = drag?.id || pinned || hover || (selected && ids.includes(selected) ? selected : '');
  const idx = ids.indexOf(active);
  const block = idx >= 0 ? blocks[idx] : undefined;
  const box = active ? boxOf(blockEl(active)) : null;

  /* ---------- Rê chuột: tìm khối dưới con trỏ ---------- */
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (dragRef.current) return;
      const t = e.target as Element | null;
      if (t?.closest?.('.lpdnd-bar')) return; // đang ở trên thanh công cụ: giữ khối hiện tại
      const id = t?.closest?.<HTMLElement>('[data-block-id]')?.dataset.blockId || '';
      setHover(id && blocksRef.current.some(b => b.id === id) ? id : '');
    };
    const onLeave = (e: MouseEvent) => { if (!e.relatedTarget && !dragRef.current) setHover(''); };
    // Cuộn / đổi cỡ / nội dung đổi → đo lại vị trí viền (gộp theo khung hình)
    const remeasure = () => {
      if (raf.current) return;
      raf.current = requestAnimationFrame(() => { raf.current = 0; setTick(t => t + 1); });
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseout', onLeave);
    addEventListener('scroll', remeasure, { passive: true });
    addEventListener('resize', remeasure);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(remeasure) : null;
    ro?.observe(document.body);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseout', onLeave);
      removeEventListener('scroll', remeasure);
      removeEventListener('resize', remeasure);
      ro?.disconnect();
      if (raf.current) cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, []);

  /* ---------- Kéo thả ---------- */
  const rects = () => blocksRef.current.map(b => {
    const r = blockEl(b.id)?.getBoundingClientRect();
    return [r?.top ?? 0, r?.bottom ?? 0] as const;
  });
  const updateGap = useCallback(() => {
    const d = dragRef.current;
    if (!d) return;
    const gap = dropGap(rects(), d.y);
    dragRef.current = { ...d, gap };
    setDrag(dragRef.current);
  }, []);
  const stop = useCallback((commit: boolean) => {
    const d = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    document.documentElement.classList.remove('lpdnd-dragging');
    if (!commit || !d || d.gap === null) return;
    const to = gapToIndex(d.from, d.gap);
    if (to !== null) post({ type: 'danava-lp:reorder', id: d.id, from: d.from, to });
  }, []);

  // Tự cuộn gần mép + Esc huỷ trong lúc kéo
  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    let frame = 0;
    const loop = () => {
      const d = dragRef.current;
      if (!d) return;
      const speed = autoScrollSpeed(d.y, innerHeight, Math.max(48, innerHeight * 0.08));
      if (speed) { scrollBy(0, speed); updateGap(); }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop(false); } };
    document.addEventListener('keydown', onKey, true);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('keydown', onKey, true); };
  }, [dragging, stop, updateGap]);

  const onHandleDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!block || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { id: block.id, from: idx, pointer: e.pointerId, y: e.clientY, gap: null };
    setDrag(dragRef.current);
    document.documentElement.classList.add('lpdnd-dragging');
  };
  const onHandleMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d || d.pointer !== e.pointerId) return;
    dragRef.current = { ...d, y: e.clientY };
    updateGap();
  };
  const onHandleUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (dragRef.current?.pointer !== e.pointerId) return;
    stop(true);
  };
  const onHandleKey = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!block) return;
    if (e.key === 'ArrowUp' && idx > 0) { e.preventDefault(); act('up'); }
    if (e.key === 'ArrowDown' && idx < blocks.length - 1) { e.preventDefault(); act('down'); }
  };

  const act = (action: PreviewAction) => block && post({ type: 'danava-lp:action', id: block.id, action });

  if (!block || !box) return null;
  // Khối nằm ngoài khung nhìn (ví dụ khối đang chọn đã cuộn khuất): không treo thanh công cụ lơ lửng
  if (!drag && (box.top + box.height < 24 || box.top > innerHeight - 24)) return null;

  // Vạch thả: chỉ hiện khi thả ở đó thực sự đổi chỗ
  let line: number | null = null;
  if (drag && drag.gap !== null && gapToIndex(drag.from, drag.gap) !== null) {
    const r = rects();
    line = drag.gap < r.length ? r[drag.gap][0] : r[r.length - 1][1];
  }
  const label = blockDef(block.type)?.label || block.type;
  // Thanh công cụ bám góc trên phải của khối, luôn nằm trong khung nhìn
  const barTop = Math.min(Math.max(box.top + 8, 8), Math.max(8, box.top + box.height - 40));
  const barRight = Math.max(8, innerWidth - (box.left + box.width) + 8);

  return (
    <div className="lpdnd" aria-live="off">
      <div className={`lpdnd-outline${drag ? ' is-drag' : ''}`} style={{ top: box.top, left: box.left, width: box.width, height: box.height }} aria-hidden />
      {line !== null && <div className="lpdnd-line" style={{ top: Math.round(line) - 2 }} aria-hidden><span>Thả vào đây</span></div>}
      <div className="lpdnd-bar" role="toolbar" aria-label={`Công cụ khối “${label}”`} style={{ top: barTop, right: barRight }}
        onFocus={() => setPinned(block.id)}
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPinned(''); }}>
        <button type="button" className="lpdnd-handle" aria-label={`Kéo để sắp xếp khối “${label}” (hoặc dùng phím mũi tên lên/xuống)`} title="Kéo để đổi chỗ"
          onPointerDown={onHandleDown} onPointerMove={onHandleMove} onPointerUp={onHandleUp} onPointerCancel={() => stop(false)} onLostPointerCapture={() => dragRef.current && stop(true)}
          onKeyDown={onHandleKey}>
          <GripVertical size={14} />
        </button>
        <span className="lpdnd-name">{label}{block.hidden ? ' · đang ẩn' : ''}</span>
        <button type="button" aria-label="Đưa khối lên" title="Đưa lên" disabled={idx === 0} onClick={() => act('up')}><ArrowUp size={14} /></button>
        <button type="button" aria-label="Đưa khối xuống" title="Đưa xuống" disabled={idx === blocks.length - 1} onClick={() => act('down')}><ArrowDown size={14} /></button>
        <button type="button" aria-label="Nhân bản khối" title="Nhân bản" onClick={() => act('duplicate')}><Copy size={14} /></button>
        <button type="button" aria-label={block.hidden ? 'Hiện khối' : 'Ẩn khối'} title={block.hidden ? 'Hiện khối' : 'Ẩn khối'} onClick={() => act('toggle-hidden')}>{block.hidden ? <EyeOff size={14} /> : <Eye size={14} />}</button>
        <button type="button" className="is-danger" aria-label="Xoá khối" title="Xoá khối" onClick={() => act('remove')}><Trash2 size={14} /></button>
      </div>
    </div>
  );
}
