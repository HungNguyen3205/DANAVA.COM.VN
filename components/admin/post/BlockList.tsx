'use client';
/**
 * Danh sách khối của bài. Mỗi khối là các ô nhập thật (không contentEditable) để gõ tiếng Việt ổn định.
 * Phím tắt: Enter tách đoạn · Shift+Enter xuống dòng · Backspace ở đầu đoạn gộp/xóa · "/" ở đoạn trống mở Thêm nội dung
 *           Alt+↑/↓ đổi chỗ · Ctrl+Shift+D nhân đôi · Ctrl+B / Ctrl+I đậm, nghiêng.
 */
import { ArrowLeft, ArrowRight, ImagePlus, Plus, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import type { ArticleBlock, ArticleImage } from '@/lib/article';
import { NOTE_KINDS, safeHref } from '@/lib/article';
import { LibraryButton } from '../../MediaPicker';
import { uploadMedia } from '../../upload-media';
import { Grow } from './Grow';
import { convert, htmlToBlocks, textToBlocks, typeName } from './blockTools';
import { newKey, toItems, type Item } from './usePostDoc';

export type Focus = { key: string; at?: number | 'end' };
type Api = {
  items: Item[]; setItems: (fn: (items: Item[]) => Item[], tag?: string) => void;
  active: string; setActive: (key: string) => void;
  focus: Focus | null; setFocus: (f: Focus) => void;
  openAdd: (afterKey: string, replace?: boolean) => void;
  paths: string[];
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
  const { items, setItems, active, setActive, focus, openAdd } = api;
  const root = useRef<HTMLDivElement>(null);
  // Đưa con trỏ tới khối vừa tạo / vừa chuyển
  useEffect(() => {
    if (!focus) return;
    const box = root.current?.querySelector<HTMLElement>(`[data-key="${focus.key}"]`);
    const el = box?.querySelector<HTMLTextAreaElement | HTMLInputElement>('textarea, input:not([type=file])') || box?.querySelector<HTMLElement>('button');
    if (!el) return;
    el.focus();
    if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) { const p = focus.at === 'end' ? el.value.length : focus.at || 0; try { el.setSelectionRange(p, p); } catch {} }
    box?.scrollIntoView({ block: 'nearest' });
  }, [focus]);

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

  return (
    <div className="pe-blocks" ref={root}>
      {items.map((it, i) => (
        <div key={it.key} data-key={it.key} className={`pe-block is-${it.b.t}${it.b.t === 'h' ? ` is-h${it.b.level}` : ''}${active === it.key ? ' is-active' : ''}`}
          role="group" aria-label={`${typeName(it.b)}, khối ${i + 1} trên ${items.length}`} onFocusCapture={() => { if (active !== it.key) setActive(it.key); }} onKeyDown={e => onKeyDown(e, it)}>
          <BlockBody it={it} api={api} only={items.length === 1} />
          <button type="button" className="pe-between" onClick={() => openAdd(it.key)} aria-label={`Thêm nội dung sau khối ${i + 1}`} title="Thêm nội dung"><Plus size={14} /></button>
        </div>
      ))}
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

  if (b.t === 'p') return (
    <Grow data-rich="1" aria-label="Đoạn văn" value={b.text} placeholder={only ? 'Bắt đầu viết, hoặc bấm “Thêm nội dung” / “Khung bài mẫu” ở thanh công cụ' : 'Viết tiếp, hoặc gõ / để thêm khối'} onPaste={onPaste}
      onChange={e => {
        const v = e.target.value;
        // Gõ tắt quen thuộc ở đầu đoạn
        const m = /^(##|###|[-*]|1[.)]|>)\s$/.exec(v);
        if (m) { set(convert({ t: 'p', text: '' }, { '##': 'h2', '###': 'h3', '-': 'ul', '*': 'ul', '1.': 'ol', '1)': 'ol', '>': 'quote' }[m[1]]!), ''); setFocus({ key }); return; }
        set({ ...b, text: v });
      }}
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
        if (e.key === 'Backspace' && a === 0 && z === 0 && index > 0) {
          const prev = items[index - 1];
          if (!b.text) { e.preventDefault(); setItems(l => l.filter(x => x.key !== key)); setFocus({ key: prev.key, at: 'end' }); }
          else if (prev.b.t === 'p') {
            e.preventDefault();
            const at = prev.b.text.length, text = prev.b.text + (prev.b.text ? ' ' : '') + b.text;
            setItems(l => l.filter(x => x.key !== key).map(x => (x.key === prev.key ? { key: x.key, b: { t: 'p', text } } : x)));
            setFocus({ key: prev.key, at: at ? at + 1 : 0 });
          }
        }
      }} />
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
      <Grow data-rich="1" aria-label="Nội dung trích dẫn" value={b.text} placeholder="Lời được trích" onChange={e => set({ ...b, text: e.target.value })} />
      <div className="pe-row">
        <input aria-label="Người phát biểu hoặc tên nguồn" placeholder="Người phát biểu hoặc tên nguồn" maxLength={200} value={b.cite} onChange={e => set({ ...b, cite: e.target.value })} />
        <input aria-label="Liên kết nguồn" placeholder="https:// liên kết nguồn (nếu có)" maxLength={500} value={b.url} aria-invalid={!!b.url && !safeHref(b.url)} onChange={e => set({ ...b, url: e.target.value.trim() })} />
      </div>
    </div>
  );

  if (b.t === 'note') return (
    <div className={`pe-box pe-box--${b.kind}`}>
      <b className="pe-box__label">{NOTE_KINDS[b.kind]}</b>
      <Grow data-rich="1" aria-label={NOTE_KINDS[b.kind]} value={b.text} placeholder="Mỗi dòng một ý. Dòng bắt đầu bằng “- ” thành gạch đầu dòng." onChange={e => set({ ...b, text: e.target.value })} />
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
  return b.t === 'images' ? <ImagesBody b={b} set={set} /> : null;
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

function ImagesBody({ b, set }: { b: Extract<ArticleBlock, { t: 'images' }>; set: (b: ArticleBlock, tag?: string) => void }) {
  const input = useRef<HTMLInputElement>(null), now = useRef(b);
  now.current = b;
  const [busy, setBusy] = useState(0), [err, setErr] = useState('');
  const put = (images: ArticleImage[], tag = '') => { now.current = { ...now.current, images }; set(now.current, tag); };
  async function upload(files: FileList | null) {
    const list = [...(files || [])].slice(0, 12);
    if (!list.length) return;
    setErr(''); setBusy(list.length);
    const bad: string[] = [];
    for (const f of list) {
      try { const src = await uploadMedia(f); put([...now.current.images, { src, alt: '', caption: '' }]); }
      catch (e) { bad.push(`${f.name}: ${e instanceof Error ? e.message : 'lỗi tải ảnh'}`); }
      setBusy(x => x - 1);
    }
    setErr(bad.join(' · '));
    if (input.current) input.current.value = '';
  }
  return (
    <div className="pe-images" onDragOver={e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); }} onDrop={e => { if (e.dataTransfer.files.length) { e.preventDefault(); void upload(e.dataTransfer.files); } }}>
      {b.images.map((im, i) => {
        const upd = (p: Partial<ArticleImage>, k: string) => put(b.images.map((x, j) => (j === i ? { ...x, ...p } : x)), `i-${i}-${k}`);
        const swap = (j: number) => { const n = [...b.images]; [n[i], n[j]] = [n[j], n[i]]; put(n); };
        return (
          <figure key={i} className="pe-img">
            <img src={im.src} alt="" loading="lazy" />
            <div className="pe-img__fields">
              <label>Mô tả ảnh (alt)<input maxLength={250} value={im.alt} placeholder="Trong ảnh có gì, cho người không nhìn thấy ảnh" onChange={e => upd({ alt: e.target.value }, 'alt')} /></label>
              <label>Chú thích dưới ảnh<input maxLength={300} value={im.caption} placeholder="Không bắt buộc" onChange={e => upd({ caption: e.target.value }, 'cap')} /></label>
              <div className="pe-links">
                {b.images.length > 1 && <><button type="button" className="pe-mini" aria-label="Đưa ảnh lên trước" disabled={i === 0} onClick={() => swap(i - 1)}><ArrowLeft size={14} /></button><button type="button" className="pe-mini" aria-label="Đưa ảnh ra sau" disabled={i === b.images.length - 1} onClick={() => swap(i + 1)}><ArrowRight size={14} /></button></>}
                <button type="button" className="pe-link is-danger" onClick={() => put(b.images.filter((_, j) => j !== i))}><Trash2 size={14} /> Gỡ ảnh</button>
              </div>
            </div>
          </figure>
        );
      })}
      <div className="pe-links">
        <LibraryButton className="pe-link" onPick={src => put([...now.current.images, { src, alt: '', caption: '' }])}><ImagePlus size={15} /> Chọn từ thư viện</LibraryButton>
        <button type="button" className="pe-link" disabled={busy > 0} onClick={() => input.current?.click()}><Upload size={15} /> {busy ? `Đang tải, còn ${busy} ảnh…` : b.images.length ? 'Tải thêm ảnh' : 'Tải ảnh lên'}</button>
        {b.images.length > 1 && <small>{b.images.length} ảnh hiện thành lưới</small>}
      </div>
      <input ref={input} hidden type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={e => void upload(e.target.files)} />
      {err && <p className="pe-err" role="alert">{err}. Các phần khác của bài không bị ảnh hưởng.</p>}
    </div>
  );
}
