'use client';
/**
 * Ô soạn trực quan cho chữ trong dòng (đoạn văn, trích dẫn, khung ghi chú): thấy chữ đậm / nghiêng / liên kết thay vì **, *, [ ](…).
 * Chữ lưu KHÔNG đổi định dạng: đọc / ghi qua lib/inline-edit.ts (chỉ dùng khi chữ tái tạo y nguyên được — BlockList lo phần dùng lại textarea).
 *
 * Cách làm việc:
 *  - DOM bên trong do file này tự dựng bằng createElement + textContent (không innerHTML, không dangerouslySetInnerHTML);
 *    React không quản con của div nên trình duyệt sửa DOM khi gõ mà không đụng React.
 *  - Gõ: đọc DOM → Run[] → chữ lưu, chỉ gọi onChange khi chữ lưu thật sự khác. Focus / blur không ghi gì.
 *  - Bộ gõ tiếng Việt (Telex/VNI qua IME có composition): không đọc / không dựng lại DOM khi đang ghép chữ; xong (compositionend) mới đọc.
 *    Unikey kiểu "gửi phím xóa + chữ" đi qua input thường.
 *  - Giá trị đổi từ ngoài (hoàn tác, AI, thanh công cụ): dựng lại DOM và đặt lại con trỏ theo vị trí chữ nhìn thấy.
 *  - Hoàn tác / làm lại của trình duyệt bị chặn (beforeinput historyUndo/Redo) — PostEditor lo theo lịch sử của bài.
 *  - Dán: chỉ lấy chữ (HTML không vào DOM). Clipboard chỉ có ảnh: để BlockList / useImageUploads xử lý.
 */
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, type ClipboardEvent, type DragEvent, type KeyboardEvent } from 'react';
import { safeHref } from '@/lib/article';
import {
  fmtAt, parseRich, pastedRuns, removeLink, replaceRange, runsText, sameRuns, serializeLossy, setLink, snapOffset, storedRange, toggleMark,
  type EditResult, type Mark, type Run, type Style
} from '@/lib/inline-edit';

export type Sel = { a: number; z: number };
export type RichHandle = {
  el: HTMLDivElement | null;
  /** Bật/tắt đậm / nghiêng vùng đang chọn. Trả câu báo lỗi, hoặc '' nếu xong. */
  toggle: (m: Mark) => string;
  /** Gắn (href) / gỡ (null) liên kết. label khác chữ đang chọn thì thay chữ. range mặc định = vùng chọn gần nhất. */
  link: (href: string | null, label?: string, range?: Sel) => string;
  /** Vùng chọn theo chữ nhìn thấy (vùng gần nhất nếu ô không còn focus). */
  getSelectionOffsets: () => Sel | null;
  focusAt: (offset: number | 'end') => void;
  /** Vị trí chèn ảnh: cuối vùng chọn, theo chữ nhìn thấy (dùng với Place { pos, vis: true }). */
  caret: () => number | null;
  /** Vùng chọn quy ra vị trí trong chữ lưu (chỉ khi cắt không vỡ ký hiệu), cho AI sửa đoạn được chọn. */
  storedSelection: () => { start: number; end: number } | null;
  visibleText: () => string;
};
type Props = {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  className?: string;
  /** Shift+Enter (và Enter khi không có onEnter) xuống dòng trong khối */
  multiline?: boolean;
  /** Enter: tách khối tại vùng chọn [a, z) (vị trí nhìn thấy) */
  onEnter?: (sel: Sel) => void;
  /** Backspace ở đầu ô, không bôi đen. Trả true nếu đã xử lý. */
  onBackspaceStart?: () => boolean;
  /** Gõ "/" khi ô trống */
  onSlash?: () => void;
  /** Dán: trả chuỗi (cú pháp trong dòng) để chèn tại con trỏ, hoặc null nếu bên ngoài đã xử lý (tách thành nhiều khối). */
  onPasteText?: (p: { text: string; html: string; a: number; z: number }) => string | null;
  /** Báo nhẹ cho người dùng (vd. định dạng không áp dụng được) */
  onNote?: (text: string) => void;
};

/* ---------------------------------------------------------- Sổ tay dùng chung với PostEditor */
const handles = new WeakMap<HTMLElement, RichHandle>();
export const richHandleOf = (el: Element | null | undefined): RichHandle | null => {
  const box = el instanceof HTMLElement ? (el.closest('[data-richline]') as HTMLElement | null) : null;
  return (box && handles.get(box)) || null;
};
/** Ô chữ có định dạng được focus gần nhất trong trình soạn: ô trực quan hoặc textarea data-rich. */
let lastEditable: HTMLElement | null = null;
if (typeof document !== 'undefined') {
  document.addEventListener('focusin', e => {
    const t = e.target;
    if (t instanceof HTMLTextAreaElement && t.dataset.rich) lastEditable = t;
    else if (t instanceof HTMLElement && t.dataset.richline) lastEditable = t;
  }, true);
}
export type EditTarget = { kind: 'rich'; el: HTMLElement; h: RichHandle } | { kind: 'area'; el: HTMLTextAreaElement };
/** Đích của nút Đậm / Nghiêng / Liên kết / Ảnh: ô được focus gần nhất còn trong trang. */
export function editTarget(): EditTarget | null {
  const el = lastEditable;
  if (!el?.isConnected) return null;
  if (el instanceof HTMLTextAreaElement) return { kind: 'area', el };
  const h = handles.get(el);
  return h ? { kind: 'rich', el, h } : null;
}

/* ---------------------------------------------------------- DOM ⇄ mô hình */
const isTail = (n: Node) => n instanceof HTMLElement && n.dataset.tail === '1';
const BLOCKS = new Set(['DIV', 'P', 'LI']);

/** Đọc DOM (kể cả DOM trình duyệt tự sinh khi gõ) → Run[]. */
function readDom(root: HTMLElement): Run[] {
  const out: Run[] = [];
  const walk = (n: Node, f: { b: boolean; i: boolean; href: string }) => {
    if (n.nodeType === Node.TEXT_NODE) { const v = n.nodeValue || ''; if (v) out.push({ text: v, ...(f.b ? { b: true } : {}), ...(f.i ? { i: true } : {}), ...(f.href ? { href: f.href } : {}) }); return; }
    if (!(n instanceof HTMLElement)) return;
    if (n.tagName === 'BR') { if (!isTail(n)) out.push({ text: '\n' }); return; }
    const tag = n.tagName;
    if (BLOCKS.has(tag) && n !== root && out.length && !runsText(out).endsWith('\n')) out.push({ text: '\n' });
    const next = { b: f.b || tag === 'STRONG' || tag === 'B', i: f.i || tag === 'EM' || tag === 'I', href: tag === 'A' ? safeHref(n.getAttribute('href') || '') || f.href : f.href };
    n.childNodes.forEach(c => walk(c, next));
  };
  walk(root, { b: false, i: false, href: '' });
  // <br> trình duyệt tự chèn ở cuối (khi xóa hết chữ, hoặc giữ chỗ dòng cuối) không phải xuống dòng thật
  if (lastIsBr(root)) { const r = out[out.length - 1]; if (r?.text === '\n') out.pop(); }
  return out;
}
/** Nút cuối cùng có nghĩa (chữ khác rỗng hoặc <br>) là <br> không đánh dấu tail? */
function lastIsBr(root: HTMLElement): boolean {
  const w = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let last: Node | null = null;
  for (let n = w.nextNode(); n; n = w.nextNode()) if ((n.nodeType === Node.TEXT_NODE && n.nodeValue) || (n instanceof HTMLElement && n.tagName === 'BR' && !isTail(n))) last = n;
  return last instanceof HTMLElement && last.tagName === 'BR';
}
/** Dựng DOM từ mô hình: <a> ngoài cùng, rồi <strong>, <em>; chữ qua textContent. Dòng cuối trống: thêm <br data-tail> để có chiều cao. */
function paint(root: HTMLElement, runs: Run[]) {
  const doc = root.ownerDocument, kids: Node[] = [];
  for (const r of runs) {
    let node: Node = doc.createTextNode(r.text);
    if (r.i) { const em = doc.createElement('em'); em.appendChild(node); node = em; }
    if (r.b) { const st = doc.createElement('strong'); st.appendChild(node); node = st; }
    if (r.href) { const a = doc.createElement('a'); a.setAttribute('href', r.href); a.title = r.href; a.appendChild(node); node = a; }
    kids.push(node);
  }
  if (runsText(runs).endsWith('\n')) { const br = doc.createElement('br'); br.dataset.tail = '1'; kids.push(br); }
  root.replaceChildren(...kids);
}
const lengthOf = (n: Node): number => {
  if (n.nodeType === Node.TEXT_NODE) return (n.nodeValue || '').length;
  if (n instanceof HTMLElement && n.tagName === 'BR') return isTail(n) ? 0 : 1;
  let t = 0; n.childNodes.forEach(c => { t += lengthOf(c); }); return t;
};
/** (node, offset) của Selection → vị trí trong chữ nhìn thấy. */
function offsetOf(root: HTMLElement, node: Node, off: number): number {
  let total = 0, found = false;
  const walk = (n: Node) => {
    if (found) return;
    if (n === node) {
      found = true;
      if (n.nodeType === Node.TEXT_NODE) total += off;
      else for (let k = 0; k < off && k < n.childNodes.length; k++) total += lengthOf(n.childNodes[k]);
      return;
    }
    if (n.nodeType === Node.TEXT_NODE || (n instanceof HTMLElement && n.tagName === 'BR')) { total += lengthOf(n); return; }
    n.childNodes.forEach(walk);
  };
  walk(root);
  return found ? total : lengthOf(root);
}
/** Vị trí chữ nhìn thấy → (node, offset) để đặt Selection. */
function pointAt(root: HTMLElement, at: number): [Node, number] {
  let left = at;
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let last: [Node, number] = [root, 0];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) {
      const len = (n.nodeValue || '').length;
      if (left <= len) return [n, left];
      left -= len; last = [n, len];
    } else if (n instanceof HTMLElement && n.tagName === 'BR' && !isTail(n)) {
      const p = n.parentNode!, idx = Array.prototype.indexOf.call(p.childNodes, n);
      if (left === 0) return [p, idx];
      left -= 1; last = [p, idx + 1];
    }
  }
  return last;
}

export const RichLine = forwardRef<RichHandle, Props>(function RichLine(props, outer) {
  const ref = useRef<HTMLDivElement>(null);
  const p = useRef(props); p.current = props;
  /** Chữ lưu mà DOM đang thể hiện */
  const model = useRef<{ value: string; runs: Run[]; style: Style }>(null as never);
  if (!model.current) { const r = parseRich(props.value); model.current = { value: props.value, runs: r.runs, style: r.style }; }
  const composing = useRef(false), lastSel = useRef<Sel | null>(null);

  const liveSel = (): Sel | null => {
    const el = ref.current, s = el?.ownerDocument.getSelection();
    if (!el || !s || !s.rangeCount || !s.anchorNode || !el.contains(s.anchorNode) || !s.focusNode || !el.contains(s.focusNode)) return null;
    const x = offsetOf(el, s.anchorNode, s.anchorOffset), y = offsetOf(el, s.focusNode, s.focusOffset);
    return { a: Math.min(x, y), z: Math.max(x, y) };
  };
  const select = (a: number, z = a) => {
    const el = ref.current; if (!el) return;
    const s = el.ownerDocument.getSelection(); if (!s) return;
    const [n1, o1] = pointAt(el, a), [n2, o2] = pointAt(el, z);
    const r = el.ownerDocument.createRange();
    r.setStart(n1, o1); r.setEnd(n2, o2);
    s.removeAllRanges(); s.addRange(r);
    lastSel.current = { a, z };
  };
  /** Áp chữ lưu mới do chính ô này tạo (dán, định dạng, xuống dòng): dựng lại DOM, đặt con trỏ, báo ra ngoài. */
  const commit = (value: string, runs: Run[], sel: Sel) => {
    const el = ref.current; if (!el) return;
    model.current = { ...model.current, value, runs };
    paint(el, runs);
    if (el.ownerDocument.activeElement !== el) el.focus({ preventScroll: true });
    select(sel.a, sel.z);
    if (value !== p.current.value) p.current.onChange(value);
  };
  /** Đọc DOM sau khi gõ. Chỉ gọi onChange khi chữ lưu khác. */
  const sync = () => {
    const el = ref.current; if (!el || composing.current) return;
    const runs = readDom(el), m = model.current;
    if (!runsText(runs) && el.firstChild) el.replaceChildren(); // ô trống thật sự → hiện chữ gợi ý (:empty)
    if (sameRuns(runs, m.runs)) return;
    const r = serializeLossy(runs, m.style);
    if (r.lost) {
      // Tổ hợp mà cú pháp lưu không ghi được (vd. nghiêng sát chữ đậm): bỏ nghiêng chỗ vướng, chữ giữ nguyên
      const back = parseRich(r.text).runs, sel = liveSel();
      model.current = { ...m, value: r.text, runs: back };
      paint(el, back);
      if (sel) select(sel.a, sel.z);
      p.current.onNote?.('Định dạng lưu bài không cho chữ nghiêng nằm sát chữ đậm ở chỗ này, nên đã bỏ nghiêng ở đó. Chữ vẫn giữ nguyên.');
    } else model.current = { ...m, value: r.text, runs };
    if (r.text !== p.current.value) p.current.onChange(r.text);
  };
  const applyEdit = (r: EditResult): string => {
    if ('error' in r) return r.error;
    commit(r.text, r.runs, { a: r.a, z: r.z });
    return '';
  };
  const insertText = (text: string, sel?: Sel | null) => {
    sync();
    const s = sel || liveSel() || lastSel.current || { a: runsText(model.current.runs).length, z: runsText(model.current.runs).length };
    const at = fmtAt(model.current.runs, s.a);
    const r = replaceRange(model.current.runs, s.a, s.z, pastedRuns(text, at), model.current.style);
    commit(r.text, r.runs, { a: r.caret, z: r.caret });
    if (r.lost) p.current.onNote?.('Một phần chữ nghiêng đã được bỏ vì định dạng lưu bài không ghi được ở chỗ này. Chữ vẫn giữ nguyên.');
  };
  const insertPlain = (text: string, sel?: Sel | null) => {
    // Chữ dán thường: không diễn giải ký hiệu (pastedRuns với chữ đã thoát ký tự)
    insertText(text.replace(/[\\*[\]]/g, '\\$&'), sel);
  };

  // Dựng DOM lần đầu
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    paint(el, model.current.runs);
    const api = handleRef.current;
    handles.set(el, api);
    return () => { handles.delete(el); };
  }, []);
  // Giá trị đổi từ ngoài (hoàn tác, AI, chuyển khối…): dựng lại; đang ghép chữ IME thì ghi nhớ (deferred) và áp ở compositionend
  const deferred = useRef(false);
  const external = () => {
    const el = ref.current, v = p.current.value;
    if (!el) return;
    if (composing.current) { deferred.current = true; return; }
    deferred.current = false;
    if (v === model.current.value) return;
    const had = el.ownerDocument.activeElement === el ? liveSel() : null;
    const r = parseRich(v);
    model.current = { value: v, runs: r.runs, style: r.style };
    paint(el, r.runs);
    if (had) { const len = runsText(r.runs).length; select(Math.min(had.a, len), Math.min(had.z, len)); }
  };
  useLayoutEffect(external, [props.value]);
  // Nhớ vùng chọn để nút trên thanh công cụ (làm mất focus) vẫn biết chỗ
  useEffect(() => {
    const doc = ref.current?.ownerDocument; if (!doc) return;
    const on = () => { const s = liveSel(); if (s) lastSel.current = s; };
    doc.addEventListener('selectionchange', on);
    return () => doc.removeEventListener('selectionchange', on);
  }, []);

  const getSel = () => liveSel() || lastSel.current;
  const api: RichHandle = {
    get el() { return ref.current; },
    toggle: m => {
      sync();
      const s = getSel();
      if (!s) return 'Bôi đen chữ trong đoạn trước khi bấm.';
      return applyEdit(toggleMark(model.current.runs, s.a, s.z, m, model.current.style));
    },
    link: (href, label, range) => {
      sync();
      const s = range || getSel();
      if (!s) return 'Đặt con trỏ trong đoạn trước khi chèn liên kết.';
      return applyEdit(href === null ? removeLink(model.current.runs, s.a, s.z, model.current.style) : setLink(model.current.runs, s.a, s.z, href, label, model.current.style));
    },
    getSelectionOffsets: getSel,
    focusAt: at => {
      const el = ref.current; if (!el) return;
      el.focus({ preventScroll: true });
      const len = runsText(model.current.runs).length;
      const x = at === 'end' ? len : snapOffset(runsText(model.current.runs), Math.min(Math.max(0, at), len));
      select(x, x);
    },
    caret: () => { const s = getSel(); return s ? s.z : null; },
    storedSelection: () => { sync(); const s = getSel(); return s && s.z > s.a ? storedRange(model.current.value, s.a, s.z) : null; },
    visibleText: () => runsText(model.current.runs),
  };
  const handleRef = useRef(api); handleRef.current = api;
  useImperativeHandle(outer, () => handleRef.current, []);
  useLayoutEffect(() => { const el = ref.current; if (el) handles.set(el, api); });

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.shiftKey && !e.altKey && /^[bi]$/i.test(e.key)) {
      e.preventDefault();
      const err = api.toggle(e.key.toLowerCase() as Mark);
      if (err) p.current.onNote?.(err);
      return;
    }
    if (e.key === '/' && !mod && !runsText(model.current.runs) && p.current.onSlash) { e.preventDefault(); p.current.onSlash(); return; }
    if (e.key === 'Backspace' && !mod && p.current.onBackspaceStart) {
      const s = liveSel();
      if (s && s.a === 0 && s.z === 0) { sync(); if (p.current.onBackspaceStart()) e.preventDefault(); }
    }
  }
  /** beforeinput: chặn định dạng / hoàn tác / thả HTML của trình duyệt; Enter / Shift+Enter (cả bàn phím điện thoại) đi qua đây. */
  function onBeforeInput(e: InputEvent) {
    const t = e.inputType;
    if (t === 'historyUndo' || t === 'historyRedo') { e.preventDefault(); return; }
    if (t.startsWith('format')) {
      e.preventDefault();
      if (t === 'formatBold' || t === 'formatItalic') { const err = api.toggle(t === 'formatBold' ? 'b' : 'i'); if (err) p.current.onNote?.(err); }
      return;
    }
    // Dán / thả do onPaste / onDrop tự chèn chữ thuần; chặn đường chèn HTML của trình duyệt
    if (t === 'insertFromDrop' || t === 'insertFromPaste' || t === 'insertFromPasteAsQuotation' || t === 'insertFromYank') { e.preventDefault(); return; }
    if (composing.current || e.isComposing) return;
    if (t === 'insertParagraph' || t === 'insertLineBreak') {
      e.preventDefault();
      sync();
      const s = liveSel() || lastSel.current || { a: 0, z: 0 };
      if (t === 'insertParagraph' && p.current.onEnter) return p.current.onEnter(s);
      if (p.current.multiline) insertPlain('\n', s);
      else if (p.current.onEnter) p.current.onEnter(s);
    }
  }
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const h = (e: Event) => onBeforeInput(e as InputEvent);
    el.addEventListener('beforeinput', h);
    return () => el.removeEventListener('beforeinput', h);
  });

  function onPaste(e: ClipboardEvent<HTMLDivElement>) {
    const cd = e.clipboardData, text = cd.getData('text/plain'), html = cd.getData('text/html');
    // Chỉ có ảnh (không chữ): BlockList đã bắt ở pha capture; ở đây chặn để trình duyệt không chèn <img>
    e.preventDefault();
    if (!text) return;
    sync();
    const s = liveSel() || lastSel.current || { a: 0, z: 0 };
    const pick = p.current.onPasteText ? p.current.onPasteText({ text, html, a: s.a, z: s.z }) : null;
    if (p.current.onPasteText && pick === null) return; // bên ngoài đã tách khối
    if (pick !== null) insertText(p.current.multiline ? pick : pick.replace(/\s*\n\s*/g, ' '), s);
    else insertPlain(p.current.multiline ? text.replace(/\r\n?/g, '\n') : text.replace(/\s*\r?\n\s*/g, ' '), s);
  }
  function onDrop(e: DragEvent<HTMLDivElement>) {
    if (e.dataTransfer.types.includes('Files')) return; // ảnh: BlockList xử lý
    e.preventDefault();
    const text = e.dataTransfer.getData('text/plain');
    if (!text) return;
    const el = ref.current, doc = el?.ownerDocument as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null };
    const r = doc?.caretRangeFromPoint?.(e.clientX, e.clientY);
    const at = el && r && el.contains(r.startContainer) ? offsetOf(el, r.startContainer, r.startOffset) : null;
    insertPlain(p.current.multiline ? text : text.replace(/\s*\r?\n\s*/g, ' '), at === null ? null : { a: at, z: at });
  }

  return (
    <div ref={ref} data-richline="1" className={`pe-rich ${props.className || ''}`} role="textbox" aria-multiline={props.multiline ? true : undefined}
      aria-label={props.label} aria-placeholder={props.placeholder} data-placeholder={props.placeholder} contentEditable suppressContentEditableWarning
      spellCheck lang="vi" tabIndex={0}
      onInput={e => { if (!(e.nativeEvent as InputEvent).isComposing) sync(); }}
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={() => { composing.current = false; const ext = deferred.current; deferred.current = false; if (ext && p.current.value !== model.current.value) { external(); return; } sync(); }}
      onKeyDown={onKeyDown} onPaste={onPaste} onDrop={onDrop}
      onBlur={() => { const s = liveSel(); if (s) lastSel.current = s; }} />
  );
});
