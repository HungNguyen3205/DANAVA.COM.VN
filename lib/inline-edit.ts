/**
 * Cầu nối giữa chữ lưu trong bài (cú pháp trong dòng của lib/article.ts: **đậm**, *nghiêng*, [chữ](link), thoát \* \[ \] \\)
 * và mô hình "đoạn chữ có định dạng" (Run[]) mà ô soạn trực quan (RichLine) dùng. Không DOM, không React — có test ở tests/inline-edit.test.ts.
 *
 * Nguyên tắc giữ dữ liệu:
 *  - parseRich(x).safe chỉ đúng khi serializeRuns(parseRich(x).runs) === x (tái tạo y nguyên từng ký tự).
 *    Không đúng (cú pháp lạ, lồng cùng loại, liên kết bị chặn, cách thoát ký tự khác thường…) → ô soạn dùng lại textarea, không chuẩn hóa.
 *  - Mọi chuỗi do serializeRuns trả về đều được đọc lại bằng parseInline và so với mô hình trước khi dùng: sai là trả null, không đoán.
 *  - Vị trí (offset) trong các hàm dưới đây là vị trí trong chữ NHÌN THẤY (không tính ký hiệu), đơn vị UTF-16 như String.length.
 */
import { parseInline, safeHref, type Inline } from './article.ts';

export type Mark = 'b' | 'i';
export type Run = { text: string; b?: true; i?: true; href?: string };
/** Thứ tự lồng ký hiệu khi ghi ra chữ, ngoài → trong. 'a' = liên kết. */
export type Order = readonly ('a' | 'b' | 'i')[];
/** Cách ghi: thứ tự lồng + thoát ký tự đặc biệt (thô / thoát hết). Giữ cách của chữ gốc để sửa một chỗ không đổi cả đoạn. */
export type Style = { order: Order; esc: boolean };
export type Rich = { runs: Run[]; safe: boolean; style: Style };

const ORDERS: Order[] = [['a', 'b', 'i'], ['b', 'a', 'i'], ['a', 'i', 'b'], ['i', 'a', 'b'], ['b', 'i', 'a'], ['i', 'b', 'a']];

type Fmt = { b: boolean; i: boolean; href: string };
const run = (text: string, f: Fmt): Run => ({ text, ...(f.b ? { b: true as const } : {}), ...(f.i ? { i: true as const } : {}), ...(f.href ? { href: f.href } : {}) });
const fmt = (r: Run): Fmt => ({ b: !!r.b, i: !!r.i, href: r.href || '' });
const sameFmt = (a: Fmt, b: Fmt) => a.b === b.b && a.i === b.i && a.href === b.href;

/** Bỏ đoạn rỗng, gộp các đoạn liền nhau cùng định dạng. */
export function mergeRuns(runs: Run[]): Run[] {
  const out: Run[] = [];
  for (const r of runs) {
    if (!r.text) continue;
    const last = out[out.length - 1];
    if (last && sameFmt(fmt(last), fmt(r))) out[out.length - 1] = run(last.text + r.text, fmt(r));
    else out.push(run(r.text, fmt(r)));
  }
  return out;
}
export const runsText = (runs: Run[]) => runs.map(r => r.text).join('');
export const sameRuns = (a: Run[], b: Run[]) => {
  const x = mergeRuns(a), y = mergeRuns(b);
  return x.length === y.length && x.every((r, k) => r.text === y[k].text && sameFmt(fmt(r), fmt(y[k])));
};

/** Cây parseInline → Run[]. Lồng cùng loại (đậm trong đậm, liên kết trong liên kết) → null: mô hình không biểu diễn được. */
function treeRuns(nodes: Inline[], f: Fmt = { b: false, i: false, href: '' }, out: Run[] = []): Run[] | null {
  for (const n of nodes) {
    if (n.k === 't') { out.push(run(n.v, f)); continue; }
    if (n.k === 'b' ? f.b : n.k === 'i' ? f.i : !!f.href) return null;
    const next = n.k === 'a' ? { ...f, href: n.href } : { ...f, [n.k]: true };
    if (!treeRuns(n.c, next, out)) return null;
  }
  return out;
}
const readBack = (s: string): Run[] | null => { const r = treeRuns(parseInline(s)); return r && mergeRuns(r); };

/* ------------------------------------------------------------ Ghi ra chữ */
const ESC = /[\\*[\]]/g;
type Key = (r: Run) => string;
const KEYS: Record<'a' | 'b' | 'i', Key> = { a: r => r.href || '', b: r => (r.b ? '1' : ''), i: r => (r.i ? '1' : '') };

/** Ghi từng dòng riêng: ký hiệu không vắt qua xuống dòng (khung ghi chú đọc từng dòng một). */
function build(runs: Run[], order: Order, esc: boolean): string {
  const lines: Run[][] = [[]];
  for (const r of runs) r.text.split('\n').forEach((part, k) => { if (k) lines.push([]); if (part) lines[lines.length - 1].push(run(part, fmt(r))); });
  return lines.map(l => buildLine(l, order, esc)).join('\n');
}
function buildLine(runs: Run[], order: Order, esc: boolean): string {
  if (!order.length) return runs.map(r => (esc ? r.text.replace(ESC, '\\$&') : r.text)).join('');
  const [m, ...rest] = order, key = KEYS[m];
  let out = '';
  for (let k = 0; k < runs.length;) {
    const v = key(runs[k]);
    let j = k;
    while (j < runs.length && key(runs[j]) === v) j++;
    const inner = buildLine(runs.slice(k, j), rest, esc);
    out += !v ? inner : m === 'a' ? `[${inner}](${v})` : m === 'b' ? `**${inner}**` : `*${inner}*`;
    k = j;
  }
  return out;
}

/** Chuyển theo từng ký tự (giữ cặp UTF-16 / dấu kết hợp đi cùng nhau không cần: chỉ đổi định dạng, không cắt chữ). */
type Ch = { c: string } & Fmt;
const toChars = (runs: Run[]): Ch[] => runs.flatMap(r => Array.from(r.text, c => ({ c, ...fmt(r) })));
// Array.from tách theo code point nên cặp surrogate không bị tách
const fromChars = (cs: Ch[]): Run[] => mergeRuns(cs.map(x => run(x.c, x)));
const WS = /^\s$/u;

/**
 * Chuẩn hóa bắt buộc theo cú pháp của parseInline (không đổi chữ nhìn thấy):
 * nghiêng không được bắt đầu / kết thúc bằng khoảng trắng; đậm không được bắt đầu bằng khoảng trắng → đẩy khoảng trắng ra ngoài.
 */
export function normalizeRuns(runs: Run[]): Run[] {
  const cs = toChars(mergeRuns(runs));
  for (const x of cs) if (x.c === '\n') { x.b = false; x.i = false; x.href = ''; }
  const strip = (mark: 'b' | 'i', tail: boolean) => {
    for (let k = 0; k < cs.length;) {
      if (!cs[k][mark]) { k++; continue; }
      let j = k;
      while (j < cs.length && cs[j][mark]) j++;
      for (let x = k; x < j && WS.test(cs[x].c); x++) cs[x][mark] = false;
      if (tail) for (let x = j - 1; x >= k && WS.test(cs[x].c); x--) cs[x][mark] = false;
      k = j;
    }
  };
  strip('i', true); strip('b', false);
  // Liên kết: khoảng trắng / xuống dòng ở mép giữ nguyên (cú pháp cho phép), chỉ xuống dòng bị gỡ ở trên
  return fromChars(cs);
}

/** Thử các thứ tự lồng (ưu tiên `prefer`), mỗi thứ tự thử ghi thô rồi thoát ký tự; chỉ nhận chuỗi đọc lại đúng mô hình. */
function tryBuild(runs: Run[], prefer?: Style): string | null {
  if (!runs.length) return '';
  const special = runs.some(r => /[\\*[\]]/.test(r.text));
  const styles: Style[] = [...(prefer ? [prefer] : []), ...[false, true].flatMap(esc => ORDERS.map(order => ({ order, esc })))]
    // Không có ký tự đặc biệt thì ghi thô và thoát giống nhau: bỏ lượt thoát
    .filter(st => special || !st.esc);
  for (const st of styles) {
    const text = build(runs, st.order, st.esc), back = readBack(text);
    // Chuỗi ghi bằng build và đọc lại đúng mô hình thì parseRich cũng tái tạo được → an toàn
    if (back && sameRuns(back, runs)) { SAFE.set(text, true); return text; }
  }
  return null;
}

/** Run[] → chữ lưu. null = cú pháp không biểu diễn được tổ hợp này (vd. vừa đậm vừa nghiêng ở cuối phần đậm). */
export function serializeRuns(runs: Run[], prefer?: Style): string | null {
  return tryBuild(normalizeRuns(runs), prefer);
}

/**
 * Như serializeRuns nhưng luôn ra chữ: nếu tổ hợp không ghi được thì bỏ bớt định dạng NGHIÊNG ở chỗ vướng
 * (rồi mới tới mọi nghiêng, mọi đậm, mọi liên kết). Chữ nhìn thấy không bao giờ đổi. Dùng khi gõ / tách đoạn.
 */
export function serializeLossy(runs: Run[], prefer?: Style): { text: string; lost: boolean } {
  const n = normalizeRuns(runs);
  const first = tryBuild(n, prefer);
  if (first !== null) return { text: first, lost: false };
  const ladder = [fixClashes(n), n.map(r => run(r.text, { ...fmt(r), i: false })), n.map(r => run(r.text, { b: false, i: false, href: r.href || '' }))];
  for (const r of ladder) { const t = tryBuild(normalizeRuns(r), prefer); if (t !== null) return { text: t, lost: true }; }
  return { text: runsText(n).replace(ESC, '\\$&'), lost: true };
}
/** Bỏ nghiêng ở hai chỗ cú pháp không ghi được: nghiêng nằm cuối phần đậm, và nghiêng (không đậm) đứng sát ngay trước chữ đậm. */
function fixClashes(runs: Run[]): Run[] {
  const cs = toChars(runs);
  for (let k = 0; k < cs.length; k++) {
    const next = cs[k + 1];
    if (cs[k].b && cs[k].i && (!next || !next.b)) for (let x = k; x >= 0 && cs[x].b && cs[x].i; x--) cs[x].i = false;
    else if (!cs[k].b && cs[k].i && next?.b) for (let x = k; x >= 0 && !cs[x].b && cs[x].i; x--) cs[x].i = false;
  }
  return fromChars(cs);
}

/* --------------------------------------------------------------- Đọc vào */
/** Chữ lưu → mô hình. safe = tái tạo y nguyên được; order = thứ tự lồng đã tái tạo (dùng lại khi ghi để ít thay đổi nhất). */
export function parseRich(src: string): Rich {
  const runs = readBack(src);
  if (!runs) return { runs: [{ text: src }], safe: false, style: { order: ORDERS[0], esc: false } };
  for (const esc of [false, true]) for (const order of ORDERS) {
    if (build(runs, order, esc) === src) return { runs, safe: true, style: { order, esc } };
  }
  return { runs, safe: false, style: { order: ORDERS[0], esc: false } };
}
/** Có nhớ (chữ → an toàn?) để danh sách khối không đọc lại mọi đoạn ở mỗi lần gõ. */
const SAFE = new Map<string, boolean>();
export function isRichSafe(src: string): boolean {
  let v = SAFE.get(src);
  if (v === undefined) {
    v = parseRich(src).safe;
    if (SAFE.size > 400) SAFE.clear();
    SAFE.set(src, v);
  }
  return v;
}

/* ------------------------------------------------------------- Vị trí */
const COMBINING = /[\u0300-\u036f\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\ufe20-\ufe2f]/;
/** Không cắt giữa cặp surrogate hoặc giữa chữ và dấu kết hợp (tiếng Việt dạng tổ hợp NFD): dời vị trí về sau cụm. */
export function snapOffset(text: string, at: number): number {
  let p = Math.max(0, Math.min(at, text.length));
  if (p > 0 && p < text.length && /[\udc00-\udfff]/.test(text[p]) && /[\ud800-\udbff]/.test(text[p - 1])) p++;
  while (p < text.length && p > 0 && COMBINING.test(text[p])) p++;
  return p;
}

/** Cắt mô hình theo vị trí chữ nhìn thấy [a, z). */
export function sliceRuns(runs: Run[], a: number, z = Infinity): Run[] {
  const out: Run[] = [];
  let pos = 0;
  for (const r of runs) {
    const s = pos, e = pos + r.text.length;
    pos = e;
    const x = Math.max(a, s), y = Math.min(z, e);
    if (y > x) out.push(run(r.text.slice(x - s, y - s), fmt(r)));
  }
  return mergeRuns(out);
}
/** Định dạng tại vị trí: của ký tự ngay trước (đầu đoạn → ký tự đầu). Dùng cho chữ dán / gõ mới. */
export function fmtAt(runs: Run[], at: number): Fmt {
  const r = sliceRuns(runs, Math.max(0, at - 1), Math.max(1, at))[0];
  return r ? fmt(r) : { b: false, i: false, href: '' };
}

/**
 * Tách chữ lưu tại vị trí nhìn thấy → [trái, phải], cả hai là cú pháp hợp lệ (đóng / mở lại ký hiệu), ghép chữ nhìn thấy = chữ cũ.
 * Không tách giữa dấu tổ hợp. Chữ không an toàn cho mô hình → null (người gọi tự quyết, vd. chèn sau đoạn).
 */
export function splitStoredAt(text: string, visibleOffset: number, trim = false): [string, string] | null {
  return sliceStored(text, visibleOffset, visibleOffset, trim);
}
/** Như splitStoredAt nhưng bỏ phần [a, z) ở giữa (Enter khi đang bôi đen). trim: bỏ khoảng trắng ở mép chỗ cắt (như tách đoạn). */
export function sliceStored(text: string, a: number, z: number, trim = false): [string, string] | null {
  const p = parseRich(text);
  if (!p.safe) return null;
  const vis = runsText(p.runs), s = snapOffset(vis, a), e = Math.max(s, snapOffset(vis, z));
  let l = sliceRuns(p.runs, 0, s), r = sliceRuns(p.runs, e);
  if (trim) { l = trimRuns(l, false, true); r = trimRuns(r, true, false); }
  const ser = (x: Run[]) => (sameRuns(x, p.runs) ? text : serializeLossy(x, p.style).text);
  return [ser(l), ser(r)];
}
/** Bỏ khoảng trắng ở đầu / cuối mô hình. */
export function trimRuns(runs: Run[], start = true, end = true): Run[] {
  const t = runsText(runs), a = start ? t.length - t.trimStart().length : 0, z = end ? t.trimEnd().length : t.length;
  return sliceRuns(runs, a, Math.max(a, z));
}
/**
 * Vị trí nhìn thấy [a, z) → vị trí trong chữ lưu, chỉ khi cắt chữ lưu ở đó không làm vỡ ký hiệu
 * (ba phần trước / giữa / sau đọc riêng ra đúng như mô hình). Không được → null.
 */
export function storedRange(text: string, a: number, z: number): { start: number; end: number } | null {
  const p = parseRich(text);
  if (!p.safe) return null;
  const vis = runsText(p.runs);
  // Chữ lưu = chữ nhìn thấy + ký hiệu, nên vị trí lưu nằm trong [v, v + số ký tự ký hiệu]: chỉ thử trong cửa sổ đó
  const extra = text.length - vis.length;
  const map = (v: number, from: number): number | null => {
    const want = sliceRuns(p.runs, 0, v);
    for (let s = Math.max(from, v); s <= Math.min(text.length, v + extra); s++) { const back = readBack(text.slice(0, s)); if (back && sameRuns(back, want)) return s; }
    return null;
  };
  if (a < 0 || z > vis.length || a > z) return null;
  const start = map(a, 0); if (start === null) return null;
  const end = a === z ? start : map(z, start); if (end === null) return null;
  const mid = readBack(text.slice(start, end)), post = readBack(text.slice(end));
  if (!mid || !post || !sameRuns(mid, sliceRuns(p.runs, a, z)) || !sameRuns(post, sliceRuns(p.runs, z))) return null;
  return { start, end };
}

/* ------------------------------------------------------------ Thao tác */
export type EditResult = { text: string; runs: Run[]; a: number; z: number } | { error: string };
const done = (runs: Run[], a: number, z: number, prefer?: Style, err = 'Cú pháp lưu bài không thể hiện tổ hợp định dạng này ở đây.'): EditResult => {
  const n = normalizeRuns(runs), t = serializeRuns(n, prefer);
  return t === null ? { error: err } : { text: t, runs: n, a, z };
};

/** Bật/tắt đậm hoặc nghiêng trên [a, z): mọi chữ (trừ khoảng trắng) đã có thì gỡ, chưa thì thêm. Vùng rỗng → lỗi nhẹ. */
export function toggleMark(runs: Run[], a: number, z: number, mark: Mark, prefer?: Style): EditResult {
  if (z <= a) return { error: 'Bôi đen chữ cần định dạng trước.' };
  const cs = toChars(runs);
  // toChars theo code point; quy đổi vị trí UTF-16 → chỉ số ký tự
  const idx = cpIndex(runs);
  const s = idx(a), e = idx(z), part = cs.slice(s, e).filter(x => !WS.test(x.c));
  if (!part.length) return { error: 'Bôi đen chữ cần định dạng trước.' };
  const on = !part.every(x => x[mark]);
  for (let k = s; k < e; k++) cs[k][mark] = on;
  return done(fromChars(cs), a, z, prefer, mark === 'i' ? 'Không thể để chữ vừa đậm vừa nghiêng ở cuối phần chữ đậm, hoặc chữ nghiêng sát ngay trước chữ đậm (giới hạn của định dạng lưu bài). Thêm khoảng trắng hoặc chọn lại phạm vi.' : undefined);
}
const cpIndex = (runs: Run[]) => {
  const t = runsText(runs);
  return (u: number) => Array.from(t.slice(0, Math.max(0, Math.min(u, t.length)))).length;
};

/** Gắn liên kết cho [a, z); `label` khác chữ đang chọn (hoặc vùng rỗng) thì thay bằng label. href phải qua safeHref, không có ( ). */
export function setLink(runs: Run[], a: number, z: number, href: string, label?: string, prefer?: Style): EditResult {
  const h = safeHref(href);
  if (!h || /[()]/.test(h)) return { error: 'Liên kết cần bắt đầu bằng / , # , https:// , mailto: hoặc tel: và không có dấu ngoặc.' };
  const cur = runsText(runs).slice(a, z), text = label ?? cur;
  if (!text.trim()) return { error: 'Cần có chữ hiển thị cho liên kết.' };
  const f = { ...fmtAt(runs, z > a ? a + 1 : a), href: h };
  const mid = text === cur ? sliceRuns(runs, a, z).map(r => run(r.text, { ...fmt(r), href: h })) : [run(text, f)];
  const next = [...sliceRuns(runs, 0, a), ...mid, ...sliceRuns(runs, z)];
  return done(next, a, a + text.length, prefer);
}
/** Gỡ liên kết trên [a, z); vùng rỗng → gỡ cả liên kết chứa con trỏ. Chữ giữ nguyên. */
export function removeLink(runs: Run[], a: number, z: number, prefer?: Style): EditResult {
  let s = a, e = z;
  if (z <= a) {
    // Liên kết chứa con trỏ: ưu tiên ký tự sau con trỏ, không có thì ký tự trước
    const t = runsText(runs), hrefAt = (u: number) => (u >= 0 && u < t.length ? fmtAt(runs, u + 1).href : '');
    const h = hrefAt(a) || hrefAt(a - 1), from = hrefAt(a) ? a : a - 1;
    if (!h) return { error: 'Con trỏ không nằm trong liên kết.' };
    s = from; e = from + 1;
    while (s > 0 && hrefAt(s - 1) === h) s--;
    while (e < t.length && hrefAt(e) === h) e++;
  }
  const next = [...sliceRuns(runs, 0, s), ...sliceRuns(runs, s, e).map(r => run(r.text, { ...fmt(r), href: '' })), ...sliceRuns(runs, e)];
  return done(next, s, e, prefer);
}

/** Thay [a, z) bằng `insert` (Run[]); định dạng do người gọi quyết. Không ghi được tổ hợp → bỏ bớt nghiêng ở chỗ vướng (lost). */
export function replaceRange(runs: Run[], a: number, z: number, insert: Run[], prefer?: Style): { text: string; runs: Run[]; caret: number; lost: boolean } {
  const next = normalizeRuns([...sliceRuns(runs, 0, a), ...insert, ...sliceRuns(runs, z)]);
  const r = serializeLossy(next, prefer);
  return { text: r.text, runs: r.lost ? parseRich(r.text).runs : next, caret: a + runsText(insert).length, lost: r.lost };
}
/** Chữ dán một đoạn: có cú pháp trong dòng hợp lệ (dán từ ChatGPT / Markdown) thì giữ định dạng, không thì chữ nguyên văn; mang định dạng tại con trỏ. */
export function pastedRuns(text: string, at: Fmt): Run[] {
  const p = parseRich(text);
  const base = p.safe ? p.runs : [{ text }];
  return base.map(r => run(r.text, { b: at.b || !!r.b, i: at.i || !!r.i, href: r.href || '' }));
}

/** Ghép hai đoạn (Backspace ở đầu đoạn): ghép theo mô hình để ký hiệu hai bên không "dính" thành định dạng mới. */
export function joinStored(a: string, b: string, sep = ' '): { text: string; at: number; vis: number } {
  const x = parseRich(a), y = parseRich(b), gap = a && b ? sep : '';
  if (!x.safe || !y.safe) return { text: a + gap + b, at: a.length + gap.length, vis: runsText(x.runs).length + gap.length };
  const text = serializeLossy([...x.runs, { text: gap }, ...y.runs], x.style).text;
  return { text, at: a.length + gap.length, vis: runsText(x.runs).length + gap.length };
}
