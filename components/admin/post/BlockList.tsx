'use client';
/**
 * Danh sách khối của bài. Đoạn văn / trích dẫn / khung ghi chú dùng ô soạn trực quan (RichLine: thấy chữ đậm, nghiêng, liên kết)
 * khi chữ tái tạo y nguyên được (lib/inline-edit.ts); không thì dùng lại textarea như cũ. Các khối khác vẫn là ô nhập thật.
 * Nút + giữa hai khối mở Thêm nội dung đúng chỗ đó. Kéo ảnh từ máy vào bài: vạch xanh báo chỗ sẽ chèn. Dán ảnh: chèn tại con trỏ.
 * Phím tắt: Enter tách đoạn · Shift+Enter xuống dòng · Backspace ở đầu đoạn gộp/xóa · "/" ở đoạn trống mở Thêm nội dung
 *           Alt+↑/↓ đổi chỗ · Ctrl+Shift+D nhân đôi · Ctrl+B / Ctrl+I đậm, nghiêng.
 */
import { ArrowLeft, ArrowRight, ImageIcon, ImagePlus, Loader2, Plus, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { Fragment, useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import type { ArticleBlock, ArticleImage } from '@/lib/article';
import { IMAGE_LAYOUTS, IMAGE_RATIOS, NOTE_KINDS, ratioLabel, safeHref, type ImageLayout, type ImageRatio } from '@/lib/article';
import { isRichSafe, joinStored, sliceStored } from '@/lib/inline-edit';
import { LibraryButton } from '../../MediaPicker';
import { Grow } from './Grow';
import { RichLine, richHandleOf } from './RichLine';
import { convert, htmlToBlocks, textToBlocks, typeName } from './blockTools';
import { cropsMuch, imageFiles, nearestGap, type ImagesBlock, type Place } from './placeTools';
import type { Uploads } from './useImageUploads';
import { newKey, toItems, type Item } from './usePostDoc';

/** at: vị trí trong chữ lưu (textarea); vis: vị trí chữ nhìn thấy cho ô soạn trực quan (không có thì dùng at). */
export type Focus = { key: string; at?: number | 'end'; vis?: number };
type Api = {
  items: Item[]; setItems: (fn: (items: Item[]) => Item[], tag?: string) => void;
  active: string; setActive: (key: string) => void;
  focus: Focus | null; setFocus: (f: Focus) => void;
  openAdd: (afterKey: string, replace?: boolean) => void;
  /** Mở menu Thêm nội dung nhắm vào một khe giữa hai khối */
  openAddAt: (place: Place) => void;
  paths: string[];
  up: Uploads;
  say: (text: string) => void;
};

export const moveItem = (items: Item[], key: string, by: number): Item[] => {
  const i = items.findIndex(x => x.key === key), j = i + by;
  if (i < 0 || j < 0 || j >= items.length) return items;
  const next = [...items]; [next[i], next[j]] = [next[j], next[i]];
  return next;
};
export const duplicateItem = (items: Item[], key: string, fresh: string): Item[] => items.flatMap(x => (x.key === key ? [x, { key: fresh, b: structuredClone(x.b) }] : [x]));

/** Bọc phần chữ đang bôi đen bằng ký hiệu (đậm **, nghiêng *); bọc rồi thì gỡ. */
export function wrapText(el: HTMLTextAreaElement, mark: string): { value: string; start: number; end: number } {
  const { value, selectionStart: a, selectionEnd: b } = el, n = mark.length;
  if (value.slice(a - n, a) === mark && value.slice(b, b + n) === mark && a >= n) return { value: value.slice(0, a - n) + value.slice(a, b) + value.slice(b + n), start: a - n, end: b - n };
  const raw = value.slice(a, b), lead = raw.length - raw.trimStart().length, tail = raw.trimEnd().length;
  if (!raw.trim()) return { value, start: a, end: b };
  return { value: value.slice(0, a + lead) + mark + raw.trim() + mark + value.slice(a + tail), start: a + lead + n, end: a + tail + n };
}
/** Đổi giá trị ô đang nhập rồi báo cho React như người dùng gõ. */
export function setNative(el: HTMLTextAreaElement | HTMLInputElement, value: string, start?: number, end = start) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  if (start !== undefined) { el.focus(); el.setSelectionRange(start, end!); }
}

export function BlockList(api: Api) {
  const { items, setItems, active, setActive, focus, openAdd, openAddAt, up } = api;
  const root = useRef<HTMLDivElement>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  // Đưa con trỏ tới khối vừa tạo / vừa chuyển
  useEffect(() => {
    if (!focus) return;
    const box = root.current?.querySelector<HTMLElement>(`[data-key="${focus.key}"]`);
    const el = box?.querySelector<HTMLElement>('[data-richline], textarea, input:not([type=file])') || box?.querySelector<HTMLElement>('button');
    if (!el) return;
    const rich = el.dataset.richline ? richHandleOf(el) : null;
    if (rich) { rich.focusAt(focus.vis ?? focus.at ?? 0); box?.scrollIntoView({ block: 'nearest' }); return; }
    el.focus();
    if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) { const p = focus.at === 'end' ? el.value.length : focus.at || 0; try { el.setSelectionRange(p, p); } catch {} }
    box?.scrollIntoView({ block: 'nearest' });
  }, [focus]);

  /** Khe thứ i: trước khối i; khe cuối: sau khối cuối. */
  const placeOf = (i: number): Place => (i < items.length ? { key: items[i].key, side: 'before' } : { key: items[items.length - 1].key, side: 'after' });
  const gapAt = (y: number) => nearestGap([...(root.current?.querySelectorAll<HTMLElement>(':scope > .pe-block') || [])].map(el => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; }), y);
  const hasFiles = (e: DragEvent) => e.dataTransfer.types.includes('Files');

  function onKeyDown(e: KeyboardEvent, it: Item) {
    if (e.nativeEvent.isComposing) return;
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      const el = e.target as HTMLElement, by = e.key === 'ArrowUp' ? -1 : 1;
      setItems(l => moveItem(l, it.key, by));
      requestAnimationFrame(() => { el.focus(); el.closest('[data-key]')?.scrollIntoView({ block: 'nearest' }); });
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') { e.preventDefault(); const k = newKey(); setItems(l => duplicateItem(l, it.key, k)); api.setFocus({ key: k }); }
    const el = e.target;
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && /^[bi]$/i.test(e.key) && el instanceof HTMLTextAreaElement && el.dataset.rich) {
      e.preventDefault();
      const r = wrapText(el, e.key.toLowerCase() === 'b' ? '**' : '*');
      setNative(el, r.value, r.start, r.end);
    }
  }
  /** Dán ảnh (chụp màn hình, "Sao chép hình ảnh") → chèn tại con trỏ. Clipboard có chữ (Word kèm ảnh chụp đoạn chữ) thì dán chữ như thường. */
  function onPasteImage(e: ClipboardEvent, it: Item) {
    const cd = e.clipboardData, files = imageFiles(cd.files);
    if (!files.length || cd.getData('text/plain').trim()) return;
    e.preventDefault(); e.stopPropagation();
    const t = e.target;
    if (it.b.t === 'images') { up.start({ into: it.key }, files); return; }
    const rich = it.b.t === 'p' && t instanceof Element ? richHandleOf(t) : null, at = rich?.caret();
    up.start(it.b.t === 'p' && t instanceof HTMLTextAreaElement ? { key: it.key, pos: t.selectionEnd }
      : rich && at != null ? { key: it.key, pos: at, vis: true } : { key: it.key, side: 'after' }, files);
  }
  const gap = (i: number) => (
    <div key={`gap-${i}`} className={`pe-gap${dropAt === i ? ' is-drop' : ''}${i === items.length ? ' is-last' : ''}`}>
      <button type="button" className="pe-gap__btn" onClick={() => openAddAt(placeOf(i))} title="Thêm nội dung vào đây"
        aria-label={i === 0 ? 'Thêm nội dung trước khối đầu tiên' : i === items.length ? 'Thêm nội dung sau khối cuối cùng' : `Thêm nội dung giữa khối ${i} và khối ${i + 1}`}><Plus size={14} /></button>
    </div>
  );

  return (
    <div className={`pe-blocks${dropAt !== null ? ' is-dragging' : ''}`} ref={root}
      onDragOver={e => {
        if (!hasFiles(e)) return;
        e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
        setDropAt((e.target as HTMLElement).closest('.pe-images') ? null : gapAt(e.clientY));
      }}
      onDragLeave={e => { if (!root.current?.contains(e.relatedTarget as Node | null)) setDropAt(null); }}
      onDrop={e => {
        const at = dropAt; setDropAt(null);
        if (!hasFiles(e) || e.defaultPrevented) return; // thả vào khối ảnh: khối ảnh tự xử lý (thêm vào khối)
        e.preventDefault();
        const files = imageFiles(e.dataTransfer.files);
        if (!files.length) return api.say('Chỉ nhận ảnh PNG, JPEG hoặc WebP.');
        up.start(placeOf(at ?? gapAt(e.clientY)), files);
      }}>
      {items.map((it, i) => (<Fragment key={it.key}>
        {gap(i)}
        <div data-key={it.key} className={`pe-block is-${it.b.t}${it.b.t === 'h' ? ` is-h${it.b.level}` : ''}${active === it.key ? ' is-active' : ''}`}
          role="group" aria-label={`${typeName(it.b)}, khối ${i + 1} trên ${items.length}`} onFocusCapture={() => { if (active !== it.key) setActive(it.key); }} onKeyDown={e => onKeyDown(e, it)} onPasteCapture={e => onPasteImage(e, it)}>
          <BlockBody it={it} api={api} only={items.length === 1} />
        </div>
      </Fragment>))}
      {gap(items.length)}
      {dropAt !== null && <span className="pe-sr" role="status">Thả để chèn ảnh vào vị trí đang đánh dấu</span>}
    </div>
  );
}

function BlockBody({ it, api, only }: { it: Item; api: Api; only: boolean }) {
  const { items, setItems, setFocus, openAdd } = api, { key, b } = it;
  const set = (next: ArticleBlock, tag = `b-${key}`) => setItems(l => l.map(x => (x.key === key ? { key, b: next } : x)), tag);
  const insertAfter = (blocks: ArticleBlock[], replaceSelf = false) => {
    const add = toItems(blocks);
    setItems(l => l.flatMap(x => (x.key !== key ? [x] : replaceSelf ? add : [x, ...add])));
    if (add.length) setFocus({ key: add[add.length - 1].key, at: 'end' });
  };
  const index = items.findIndex(x => x.key === key);

  /** Dán nhiều đoạn (Word, Google Docs, web, Markdown) → tách thành khối; một đoạn thì dán chữ như bình thường. */
  function onPaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    const html = e.clipboardData.getData('text/html'), text = e.clipboardData.getData('text/plain');
    const el = e.currentTarget, a = el.selectionStart, z = el.selectionEnd;
    let blocks = html ? htmlToBlocks(html) : textToBlocks(text);
    if (!blocks?.length) return;
    if (blocks.length === 1 && blocks[0].t === 'p' && b.t === 'p' && !blocks[0].text.includes('\n')) { e.preventDefault(); setNative(el, el.value.slice(0, a) + blocks[0].text + el.value.slice(z), a + blocks[0].text.length); return; }
    if (b.t !== 'p') return;
    e.preventDefault();
    const before = b.text.slice(0, a).trim(), after = b.text.slice(z).trim();
    blocks = [...(before ? [{ t: 'p' as const, text: before }] : []), ...blocks, ...(after ? [{ t: 'p' as const, text: after }] : [])];
    insertAfter(blocks, true);
  }

  const placeholder = only ? 'Bắt đầu viết hoặc dán nội dung vào đây…' : 'Viết tiếp, hoặc gõ / để thêm khối';
  /** Gõ tắt quen thuộc ở đầu đoạn (## , - , 1. , > ) — chung cho textarea và ô trực quan */
  const changeP = (v: string) => {
    const m = /^(##|###|[-*]|1[.)]|>)\s$/.exec(v);
    if (m) { set(convert({ t: 'p', text: '' }, { '##': 'h2', '###': 'h3', '-': 'ul', '*': 'ul', '1.': 'ol', '1)': 'ol', '>': 'quote' }[m[1]]!), ''); setFocus({ key }); return; }
    if (b.t === 'p') set({ ...b, text: v });
  };
  /** Backspace ở đầu đoạn: đoạn trống → xóa; trước là đoạn văn → gộp (ghép theo mô hình để ký hiệu hai bên không dính nhau). */
  const backspaceStart = (): boolean => {
    if (b.t !== 'p' || index <= 0) return false;
    const prev = items[index - 1];
    if (!b.text) { setItems(l => l.filter(x => x.key !== key)); setFocus({ key: prev.key, at: 'end' }); return true; }
    if (prev.b.t !== 'p') return false;
    const j = joinStored(prev.b.text, b.text);
    setItems(l => l.filter(x => x.key !== key).map(x => (x.key === prev.key ? { key: x.key, b: { t: 'p', text: j.text } } : x)));
    setFocus({ key: prev.key, at: j.at, vis: j.vis });
    return true;
  };

  if (b.t === 'p') return (
    <RichOrArea value={b.text} area={
      <Grow data-rich="1" aria-label="Đoạn văn" value={b.text} placeholder={placeholder} onPaste={onPaste}
        onChange={e => changeP(e.target.value)}
        onKeyDown={e => {
          if (e.nativeEvent.isComposing) return;
          const el = e.currentTarget, a = el.selectionStart, z = el.selectionEnd;
          if (e.key === '/' && !b.text) { e.preventDefault(); openAdd(key, true); }
          if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            const k = newKey(), head = b.text.slice(0, a).trimEnd(), tail = b.text.slice(z).trimStart();
            setItems(l => l.flatMap(x => (x.key === key ? [{ key, b: { t: 'p', text: head } as ArticleBlock }, { key: k, b: { t: 'p', text: tail } as ArticleBlock }] : [x])));
            setFocus({ key: k });
          }
          if (e.key === 'Backspace' && a === 0 && z === 0 && backspaceStart()) e.preventDefault();
        }} />
    }>
      <RichLine label="Đoạn văn" value={b.text} placeholder={placeholder} multiline onChange={changeP} onNote={api.say}
        onSlash={() => openAdd(key, true)} onBackspaceStart={backspaceStart}
        onEnter={({ a, z }) => {
          const parts = sliceStored(b.text, a, z, true);
          if (!parts) return;
          const k = newKey();
          setItems(l => l.flatMap(x => (x.key === key ? [{ key, b: { t: 'p', text: parts[0] } as ArticleBlock }, { key: k, b: { t: 'p', text: parts[1] } as ArticleBlock }] : [x])));
          setFocus({ key: k });
        }}
        onPasteText={({ text, html, a, z }) => {
          const blocks = html ? htmlToBlocks(html) : textToBlocks(text);
          if (!blocks?.length) return text.replace(/[\\*[\]]/g, '\\$&');
          if (blocks.length === 1 && blocks[0].t === 'p' && !blocks[0].text.includes('\n')) return blocks[0].text;
          const parts = sliceStored(b.text, a, z, true);
          if (!parts) return text.replace(/[\\*[\]]/g, '\\$&');
          insertAfter([...(parts[0] ? [{ t: 'p' as const, text: parts[0] }] : []), ...blocks, ...(parts[1] ? [{ t: 'p' as const, text: parts[1] }] : [])], true);
          return null;
        }} />
    </RichOrArea>
  );

  if (b.t === 'h') return (
    <Grow aria-label={`Đề mục cấp ${b.level}`} value={b.text} placeholder={b.level === 2 ? 'Đề mục lớn' : 'Đề mục nhỏ'} maxLength={250}
      onChange={e => set({ ...b, text: e.target.value.replace(/\n/g, ' ') })}
      onKeyDown={e => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'Enter') { e.preventDefault(); insertAfter([{ t: 'p', text: '' }]); }
        if (e.key === 'Backspace' && !b.text) { e.preventDefault(); set({ t: 'p', text: '' }, ''); setFocus({ key }); }
      }} />
  );

  if (b.t === 'ul' || b.t === 'ol' || b.t === 'check') return <ListBody b={b} set={set} exit={() => insertAfter([{ t: 'p', text: '' }])} clear={() => { set({ t: 'p', text: '' }, ''); setFocus({ key }); }} />;

  if (b.t === 'quote') return (
    <div className="pe-box pe-box--quote">
      <RichOrArea value={b.text} area={<Grow data-rich="1" aria-label="Nội dung trích dẫn" value={b.text} placeholder="Lời được trích" onChange={e => set({ ...b, text: e.target.value })} />}>
        <RichLine label="Nội dung trích dẫn" value={b.text} placeholder="Lời được trích" multiline onChange={v => set({ ...b, text: v })} onNote={api.say} />
      </RichOrArea>
      <div className="pe-row">
        <input aria-label="Người phát biểu hoặc tên nguồn" placeholder="Người phát biểu hoặc tên nguồn" maxLength={200} value={b.cite} onChange={e => set({ ...b, cite: e.target.value })} />
        <input aria-label="Liên kết nguồn" placeholder="https:// liên kết nguồn (nếu có)" maxLength={500} value={b.url} aria-invalid={!!b.url && !safeHref(b.url)} onChange={e => set({ ...b, url: e.target.value.trim() })} />
      </div>
    </div>
  );

  if (b.t === 'note') return (
    <div className={`pe-box pe-box--${b.kind}`}>
      <b className="pe-box__label">{NOTE_KINDS[b.kind]}</b>
      <RichOrArea value={b.text} lines area={<Grow data-rich="1" aria-label={NOTE_KINDS[b.kind]} value={b.text} placeholder="Mỗi dòng một ý. Dòng bắt đầu bằng “- ” thành gạch đầu dòng." onChange={e => set({ ...b, text: e.target.value })} />}>
        <RichLine label={NOTE_KINDS[b.kind]} value={b.text} placeholder="Mỗi dòng một ý. Dòng bắt đầu bằng “- ” thành gạch đầu dòng." multiline onChange={v => set({ ...b, text: v })} onNote={api.say} />
      </RichOrArea>
    </div>
  );

  if (b.t === 'faq') return (
    <div className="pe-box">
      <b className="pe-box__label">Hỏi đáp</b>
      {b.items.map((x, i) => {
        const upd = (p: Partial<typeof x>) => set({ ...b, items: b.items.map((y, j) => (j === i ? { ...y, ...p } : y)) });
        return (
          <div key={i} className="pe-faq">
            <Grow aria-label={`Câu hỏi ${i + 1}`} className="pe-faq__q" placeholder="Câu hỏi khách hay hỏi" maxLength={300} value={x.q} onChange={e => upd({ q: e.target.value.replace(/\n/g, ' ') })} />
            <Grow data-rich="1" aria-label={`Trả lời câu ${i + 1}`} placeholder="Câu trả lời" value={x.a} onChange={e => upd({ a: e.target.value })} />
            <button type="button" className="pe-mini" aria-label={`Xóa câu hỏi ${i + 1}`} disabled={b.items.length === 1} onClick={() => set({ ...b, items: b.items.filter((_, j) => j !== i) }, '')}><X size={14} /></button>
          </div>
        );
      })}
      <button type="button" className="pe-link" onClick={() => set({ ...b, items: [...b.items, { q: '', a: '' }] }, '')}><Plus size={14} /> Thêm câu hỏi</button>
    </div>
  );

  if (b.t === 'cta') return (
    <div className="pe-box pe-box--cta">
      <b className="pe-box__label">Kêu gọi hành động</b>
      <input aria-label="Câu mời" placeholder="Câu mời, ví dụ: Cần người cùng rà lại quy trình?" maxLength={160} value={b.title} onChange={e => set({ ...b, title: e.target.value })} />
      <input aria-label="Mô tả ngắn" placeholder="Mô tả ngắn (không bắt buộc)" maxLength={300} value={b.text} onChange={e => set({ ...b, text: e.target.value })} />
      <div className="pe-row">
        <input aria-label="Chữ trên nút" placeholder="Chữ trên nút" maxLength={60} value={b.label} onChange={e => set({ ...b, label: e.target.value })} />
        <input aria-label="Liên kết của nút" placeholder="/lien-he/" list="pe-paths" maxLength={500} value={b.href} aria-invalid={!!b.href && !safeHref(b.href)} onChange={e => set({ ...b, href: e.target.value.trim() })} />
      </div>
      {!!b.href && !safeHref(b.href) && <small className="pe-err">Liên kết cần bắt đầu bằng / hoặc https://</small>}
    </div>
  );

  if (b.t === 'table') return <TableBody b={b} set={set} />;
  return b.t === 'images' ? <ImagesBody k={key} b={b} up={api.up} setItems={setItems} remove={() => setItems(l => l.filter(x => x.key !== key))} /> : null;
}

/**
 * Chọn ô soạn: trực quan khi chữ tái tạo y nguyên được (isRichSafe), không thì textarea (không chuẩn hóa, không mất chữ).
 * Chỉ đổi kiểu ô khi người dùng không đang gõ trong khối (tránh mất focus giữa chừng); đổi lại khi rời ô.
 * lines: khung ghi chú — trang công khai đọc từng dòng, nên từng dòng cũng phải an toàn.
 */
function RichOrArea({ value, lines, area, children }: { value: string; lines?: boolean; area: ReactNode; children: ReactNode }) {
  const safe = isRichSafe(value) && (!lines || value.split('\n').every(isRichSafe));
  const box = useRef<HTMLDivElement>(null), [rich, setRich] = useState(safe), [, bump] = useState(0);
  const typing = () => !!box.current && box.current.contains(box.current.ownerDocument.activeElement);
  // Chữ thành không an toàn (chỉ có thể do thay đổi từ ngoài, vd. hoàn tác) → về textarea ngay; an toàn trở lại → đợi rời ô
  if (rich && !safe) setRich(false);
  else if (!rich && safe && !typing()) setRich(true);
  return <div ref={box} className="pe-rich-wrap" onBlur={() => setTimeout(() => bump(x => x + 1), 0)}>{rich ? children : area}</div>;
}

function ListBody({ b, set, exit, clear }: { b: Extract<ArticleBlock, { t: 'ul' | 'ol' | 'check' }>; set: (b: ArticleBlock, tag?: string) => void; exit: () => void; clear: () => void }) {
  const box = useRef<HTMLDivElement>(null), want = useRef<{ i: number; at: number } | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const el = box.current?.querySelectorAll('textarea')[want.current.i]; const { at } = want.current; want.current = null;
    el?.focus(); el?.setSelectionRange(at, at);
  });
  const items = b.items, put = (next: string[], tag?: string) => set({ ...b, items: next }, tag);
  return (
    <div className={`pe-list is-${b.t}`} ref={box}>
      {items.map((x, i) => (
        <div key={i} className="pe-li">
          <span aria-hidden="true">{b.t === 'ol' ? `${i + 1}.` : b.t === 'check' ? '☐' : '•'}</span>
          <Grow data-rich="1" aria-label={`Ý ${i + 1}`} value={x} placeholder="Nhập ý" onChange={e => put(items.map((y, j) => (j === i ? e.target.value.replace(/\n/g, ' ') : y)))}
            onPaste={e => {
              const l = e.clipboardData.getData('text/plain').split(/\r?\n/).map(s => s.replace(/^\s*([-*•+☐]|\d+[.)])\s+/, '').trim()).filter(Boolean);
              if (l.length < 2) return;
              e.preventDefault(); put([...items.slice(0, i), ...(x.trim() ? [x] : []), ...l, ...items.slice(i + 1)], '');
            }}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing) return;
              const el = e.currentTarget, a = el.selectionStart, z = el.selectionEnd;
              if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                if (!x.trim()) { if (items.length === 1) return clear(); if (i === items.length - 1) { put(items.slice(0, -1), ''); return exit(); } }
                want.current = { i: i + 1, at: 0 };
                put([...items.slice(0, i), x.slice(0, a).trimEnd(), x.slice(z).trimStart(), ...items.slice(i + 1)], '');
              }
              if (e.key === 'Backspace' && a === 0 && z === 0) {
                e.preventDefault();
                if (i === 0) { if (!x && items.length === 1) clear(); return; }
                want.current = { i: i - 1, at: items[i - 1].length };
                put(items.flatMap((y, j) => (j === i - 1 ? [y + x] : j === i ? [] : [y])), '');
              }
            }} />
        </div>
      ))}
    </div>
  );
}

function TableBody({ b, set }: { b: Extract<ArticleBlock, { t: 'table' }>; set: (b: ArticleBlock, tag?: string) => void }) {
  const w = b.rows[0]?.length || 1;
  const rows = (next: string[][], tag = '') => set({ ...b, rows: next }, tag);
  return (
    <div className="pe-table">
      <div className="pe-table__scroll">
        <table>
          <thead><tr>{b.rows[0].map((_, c) => <td key={c}><button type="button" className="pe-mini" disabled={w < 2} aria-label={`Xóa cột ${c + 1}`} onClick={() => rows(b.rows.map(r => r.filter((_x, j) => j !== c)))}><X size={13} /></button></td>)}<td /></tr></thead>
          <tbody>
            {b.rows.map((r, i) => (
              <tr key={i} className={i === 0 ? 'is-head' : ''}>
                {b.rows[0].map((_, c) => <td key={c}><Grow data-rich={i ? '1' : undefined} aria-label={i ? `Dòng ${i}, cột ${c + 1}` : `Tên cột ${c + 1}`} placeholder={i ? '' : 'Tên cột'} value={r[c] || ''} onChange={e => rows(b.rows.map((x, j) => (j === i ? Array.from({ length: w }, (_y, k) => (k === c ? e.target.value.replace(/\n/g, ' ') : x[k] || '')) : x)), `t-${i}-${c}`)} /></td>)}
                <td><button type="button" className="pe-mini" disabled={b.rows.length < 2 || i === 0} aria-label={`Xóa dòng ${i}`} onClick={() => rows(b.rows.filter((_x, j) => j !== i))}><X size={13} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pe-links">
        <button type="button" className="pe-link" disabled={b.rows.length >= 60} onClick={() => rows([...b.rows, Array(w).fill('')])}><Plus size={14} /> Thêm dòng</button>
        <button type="button" className="pe-link" disabled={w >= 12} onClick={() => rows(b.rows.map(r => [...Array.from({ length: w }, (_, k) => r[k] || ''), '']))}><Plus size={14} /> Thêm cột</button>
      </div>
    </div>
  );
}

/** Khối ảnh. Không có ảnh mà có gợi ý → "Chỗ đặt ảnh" (khung nét đứt, trang công khai không hiện). */
function ImagesBody({ k, b, up, remove, setItems }: { k: string; b: ImagesBlock; up: Uploads; remove: () => void; setItems: Api['setItems'] }) {
  const input = useRef<HTMLInputElement>(null), swapIn = useRef<HTMLInputElement>(null), swapping = useRef<{ at: number; src: string } | null>(null);
  const [busy, setBusy] = useState(''), [err, setErr] = useState('');
  // Tỷ lệ thật của từng ảnh (đọc sau khi tải xong) để báo ảnh lệch khung
  const [natural, setNatural] = useState<Record<string, [number, number]>>({});
  const frame = b.ratio ? IMAGE_RATIOS[b.ratio] : null, aspect = frame ? { aspectRatio: `${frame.w} / ${frame.h}` } : undefined;
  const measure = (src: string, el: HTMLImageElement) => { const v: [number, number] = [el.naturalWidth, el.naturalHeight]; setNatural(m => (m[src]?.[0] === v[0] && m[src]?.[1] === v[1] ? m : { ...m, [src]: v })); };
  /** Sửa khối theo khóa, trên bản mới nhất (ảnh tải xong giữa chừng không bị ghi đè) */
  const patch = (fn: (x: ImagesBlock) => ImagesBlock, tag = '') => setItems(l => l.map(x => (x.key === k && x.b.t === 'images' ? { key: k, b: fn(x.b) } : x)), tag);
  const pending = up.of(k);
  const add = (list: FileList | File[] | null) => {
    const all = list ? Array.from(list) : [], files = imageFiles(all); // chép trước khi xóa ô chọn (FileList rỗng theo)
    if (input.current) input.current.value = '';
    if (!files.length) { if (all.length) setErr('Chỉ nhận ảnh PNG, JPEG hoặc WebP.'); return; }
    setErr(''); up.start({ into: k }, files);
  };
  const fromLibrary = (src: string) => patch(({ hint: _h, ...x }) => { void _h; return { ...x, images: [...x.images, { src, alt: '', caption: '' }] }; });
  async function swapFile(list: FileList | null) {
    const f = imageFiles(list)[0], s = swapping.current;
    if (swapIn.current) swapIn.current.value = '';
    swapping.current = null;
    if (!s) return;
    if (!f) { if (list?.length) setErr('Chỉ nhận ảnh PNG, JPEG hoặc WebP.'); return; }
    setErr(''); setBusy(s.src);
    const e = await up.replace(k, s.at, s.src, f);
    setBusy(x => (x === s.src ? '' : x));
    if (e) setErr(`Không thay được ảnh: ${e}`);
  }
  const drop = {
    onDragOver: (e: DragEvent) => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); },
    onDrop: (e: DragEvent) => { if (e.dataTransfer.files.length) { e.preventDefault(); add(e.dataTransfer.files); } }
  };
  const files = <>
    <input ref={input} hidden type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={e => add(e.target.files)} />
    <input ref={swapIn} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e => void swapFile(e.target.files)} />
    {err && <p className="pe-err" role="alert">{err} Các phần khác của bài không bị ảnh hưởng.</p>}
  </>;

  if (!b.images.length && b.hint && !pending.length) return (
    <div className="pe-images is-slot" {...drop}>
      <p className="pe-slot"><ImageIcon size={18} aria-hidden="true" /><span>Chỗ đặt ảnh: <b>{b.hint}</b></span></p>
      {b.ratio && <p className="pe-slot__size">Kích thước nên dùng: <b>{ratioLabel(b.ratio)}</b></p>}
      <div className={`pe-slot__frame${b.ratio ? '' : ' is-free'}`} style={frame ? { ...aspect, width: `min(100%, ${Math.round(340 * Math.min(1, frame.w / frame.h))}px)` } : undefined} aria-hidden="true"><span>{b.ratio ? `${IMAGE_RATIOS[b.ratio].w} × ${IMAGE_RATIOS[b.ratio].h}` : 'Tỷ lệ tùy ảnh'}</span></div>
      <div className="pe-links">
        <button type="button" className="pe-link" onClick={() => input.current?.click()}><Upload size={15} /> Tải ảnh lên</button>
        <LibraryButton className="pe-link" onPick={fromLibrary}><ImagePlus size={15} /> Chọn từ thư viện</LibraryButton>
        <button type="button" className="pe-link is-danger" onClick={remove}><X size={14} /> Bỏ chỗ này</button>
        <small>Chưa có ảnh thì website không hiện khung này.</small>
      </div>
      {files}
    </div>
  );

  const layout = b.layout || '';
  return (
    <div className={`pe-images${layout ? ` is-${layout}` : ''}`} {...drop}>
      <div className="pe-layout" role="group" aria-label="Bố cục ảnh">
        <span>Bố cục</span>
        {([['', 'Rộng'], ...Object.entries(IMAGE_LAYOUTS)] as [string, string][]).map(([id, name]) => (
          <button key={id || 'rong'} type="button" aria-pressed={layout === id} onClick={() => patch(x => { const { layout: _l, ...rest } = x; void _l; return id ? { ...rest, layout: id as ImageLayout } : rest; })}>
            <i className={`pe-layout__ico is-${id || 'rong'}`} aria-hidden="true" />{name}
          </button>
        ))}
        {b.hint && <small title={b.hint}>Gợi ý: {b.hint}</small>}
      </div>
      <div className="pe-layout" role="group" aria-label="Khung ảnh (cắt ảnh vừa tỷ lệ)">
        <span>Khung</span>
        {([['', 'Gốc'], ...Object.keys(IMAGE_RATIOS).map(r => [r, r])] as [string, string][]).map(([id, name]) => (
          <button key={id || 'goc'} type="button" aria-pressed={(b.ratio || '') === id} title={id ? ratioLabel(id as ImageRatio) : 'Giữ tỷ lệ gốc của ảnh'}
            onClick={() => patch(x => { const { ratio: _r, ...rest } = x; void _r; return id ? { ...rest, ratio: id as ImageRatio } : rest; })}>{name}</button>
        ))}
        {b.ratio && <small>Nên dùng {ratioLabel(b.ratio)}</small>}
      </div>
      <div className="pe-images__list">
        {b.images.map((im, i) => {
          // Khóa theo ảnh (không theo chỉ số): ảnh tải xong chèn vào giữa / đổi chỗ không dựng lại ô đang gõ mô tả
          const dup = b.images.slice(0, i).filter(y => y.src === im.src).length;
          const upd = (p: Partial<ArticleImage>, t: string) => patch(x => ({ ...x, images: x.images.map((y, j) => (j === i ? { ...y, ...p } : y)) }), `i-${k}-${i}-${t}`);
          const swap = (j: number) => patch(x => { const n = [...x.images]; [n[i], n[j]] = [n[j], n[i]]; return { ...x, images: n }; });
          return (
            <figure key={`${im.src}#${dup}`} className={`pe-img${busy === im.src ? ' is-busy' : ''}`}>
              <div className={`pe-img__pic${frame ? ' is-framed' : ''}`} style={aspect}><img src={im.src} alt="" loading="lazy" onLoad={e => measure(im.src, e.currentTarget)} />{busy === im.src && <span className="pe-img__state" role="status"><Loader2 size={16} className="pe-spin" /> Đang thay ảnh…</span>}</div>
              <div className="pe-img__fields">
                {frame && natural[im.src] && cropsMuch(natural[im.src][0], natural[im.src][1], frame.w, frame.h) && <small className="pe-img__crop">Ảnh sẽ được cắt cho vừa khung {b.ratio} (gốc {natural[im.src][0]}×{natural[im.src][1]} px). Vẫn dùng được; muốn trọn ảnh thì chọn ảnh {ratioLabel(b.ratio!)} hoặc Khung “Gốc”.</small>}
                <label>Mô tả ảnh (alt)<input maxLength={250} value={im.alt} placeholder="Trong ảnh có gì, cho người không nhìn thấy ảnh" onChange={e => upd({ alt: e.target.value }, 'alt')} /></label>
                <label>Chú thích dưới ảnh<input maxLength={300} value={im.caption} placeholder="Không bắt buộc" onChange={e => upd({ caption: e.target.value }, 'cap')} /></label>
                <div className="pe-links">
                  {b.images.length > 1 && <><button type="button" className="pe-mini" aria-label={`Đưa ảnh ${i + 1} lên trước`} disabled={i === 0} onClick={() => swap(i - 1)}><ArrowLeft size={14} /></button><button type="button" className="pe-mini" aria-label={`Đưa ảnh ${i + 1} ra sau`} disabled={i === b.images.length - 1} onClick={() => swap(i + 1)}><ArrowRight size={14} /></button></>}
                  <button type="button" className="pe-link" disabled={!!busy} onClick={() => { swapping.current = { at: i, src: im.src }; swapIn.current?.click(); }}><RefreshCw size={14} /> Thay ảnh</button>
                  <button type="button" className="pe-link is-danger" onClick={() => patch(x => ({ ...x, images: x.images.filter((y, j) => !(j === i && y.src === im.src)) }))}><Trash2 size={14} /> Gỡ ảnh</button>
                </div>
              </div>
            </figure>
          );
        })}
        {pending.map(f => (
          <figure key={f.id} className={`pe-img is-up is-${f.state}`}>
            <div className={`pe-img__pic${frame ? ' is-framed' : ''}`} style={aspect}><img src={f.preview} alt="" />{f.state === 'dang' && <span className="pe-img__state"><Loader2 size={16} className="pe-spin" /> Đang tải…</span>}</div>
            <div className="pe-img__fields">
              <b className="pe-img__name">{f.name}</b>
              {f.state === 'dang' && <span role="status">Đang tải ảnh lên. Ảnh sẽ nằm đúng chỗ này.</span>}
              {f.state === 'xong' && <span role="status">Đã tải xong, chờ các ảnh trước để giữ đúng thứ tự…</span>}
              {f.state === 'loi' && <p className="pe-err" role="alert">Không tải được: {f.error}</p>}
              <div className="pe-links">
                {f.state === 'loi' && <button type="button" className="pe-link" aria-label={`Thử lại ảnh ${f.name}`} onClick={() => up.retry(f.id)}><RefreshCw size={14} /> Thử lại</button>}
                {f.state !== 'xong' && <button type="button" className="pe-link is-danger" aria-label={`Hủy ảnh ${f.name}`} onClick={() => up.cancel(f.id)}><X size={14} /> Hủy</button>}
              </div>
            </div>
          </figure>
        ))}
      </div>
      <div className="pe-links">
        <LibraryButton className="pe-link" onPick={fromLibrary}><ImagePlus size={15} /> Chọn từ thư viện</LibraryButton>
        <button type="button" className="pe-link" onClick={() => input.current?.click()}><Upload size={15} /> {b.images.length || pending.length ? 'Tải thêm ảnh' : 'Tải ảnh lên'}</button>
        {pending.some(f => f.state === 'dang') && <small>Đang tải {pending.filter(f => f.state === 'dang').length} ảnh…</small>}
        {b.images.length > 1 && <small>{b.images.length} ảnh hiện thành lưới</small>}
        {!b.images.length && !pending.length && <small>Hoặc kéo ảnh từ máy thả vào đây.</small>}
      </div>
      {files}
    </div>
  );
}
