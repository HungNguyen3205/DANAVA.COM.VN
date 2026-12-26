/**
 * Nội dung bài viết: MỘT nguồn duy nhất là chữ trong Post.body; trình soạn và trang công khai cùng đọc bằng file này.
 *  - Post.format trống  → bài cũ: parseArticleBody() (giữ nguyên cách đọc trước đây, không diễn giải thêm ký hiệu nào).
 *  - Post.format === 2 → bài soạn bằng khối: parseBlocks() / serializeBlocks().
 * Bài cũ chỉ chuyển sang dạng 2 khi có người sửa nội dung (legacyToBlocks), tiêu đề và liên kết neo giữ nguyên.
 * Không có HTML thô: mọi thứ là chữ, React tự thoát ký tự; liên kết chỉ nhận đường dẫn an toàn (safeHref).
 */
export type TocItem = { id: string; title: string; level: number };
export type Img = { src: string; alt: string };
export type LegacyBlock = { type: 'heading' | 'paragraph' | 'list' | 'quote' | 'images'; id?: string; text?: string; items?: string[]; level?: number; images?: Img[] };

export const NOTE_KINDS = { meo: 'Mẹo vận hành', 'vi-du': 'Ví dụ DANAVA', 'kiem-tra': 'Điều cần kiểm tra' } as const;
export type NoteKind = keyof typeof NOTE_KINDS;
export const CTA_KINDS = {
  'tu-van': { name: 'Nhận tư vấn', label: 'Nhận tư vấn', href: '/lien-he/' },
  'giai-phap': { name: 'Xem giải pháp', label: 'Xem giải pháp', href: '/giai-phap/' },
  demo: { name: 'Đăng ký demo', label: 'Đăng ký demo', href: '/lien-he/?service=danava-studio' }
} as const;
export type CtaKind = keyof typeof CTA_KINDS;

export type ArticleImage = { src: string; alt: string; caption: string };
/** Bố cục khối ảnh: trống = rộng hết cột (như trước). Trái/phải: chữ chảy quanh ảnh trên màn rộng, điện thoại vẫn rộng hết. */
export const IMAGE_LAYOUTS = { giua: 'Giữa, vừa', trai: 'Bên trái', phai: 'Bên phải' } as const;
export type ImageLayout = keyof typeof IMAGE_LAYOUTS;
/** Khung ảnh: chỗ đặt ảnh ghi kích thước nên dùng; ảnh đã chọn được cắt vừa khung (object-fit: cover), không méo. Trống = giữ tỷ lệ gốc. */
export const IMAGE_RATIOS = {
  '16:9': { name: 'Ngang 16:9', w: 1200, h: 675 },
  '4:3': { name: 'Ngang 4:3', w: 1200, h: 900 },
  '1:1': { name: 'Vuông 1:1', w: 1080, h: 1080 },
  '3:4': { name: 'Dọc 3:4', w: 900, h: 1200 },
} as const;
export type ImageRatio = keyof typeof IMAGE_RATIOS;
/** "1200×675 px — Ngang 16:9" */
export const ratioLabel = (r: ImageRatio) => `${IMAGE_RATIOS[r].w}×${IMAGE_RATIOS[r].h} px — ${IMAGE_RATIOS[r].name}`;
export type ArticleBlock =
  | { t: 'p'; text: string }
  | { t: 'h'; level: 2 | 3; text: string }
  | { t: 'ul' | 'ol' | 'check'; items: string[] }
  /** layout: bố cục; hint: "chỗ đặt ảnh" (từ khung mẫu / AI gợi ý) — khối chưa có ảnh nào thì trang công khai bỏ qua. */
  | { t: 'images'; images: ArticleImage[]; layout?: ImageLayout; hint?: string; ratio?: ImageRatio }
  | { t: 'table'; rows: string[][] }
  | { t: 'quote'; text: string; cite: string; url: string }
  | { t: 'note'; kind: NoteKind; text: string }
  | { t: 'faq'; items: { q: string; a: string }[] }
  | { t: 'cta'; kind: CtaKind; title: string; text: string; label: string; href: string };

/** "Tiêu đề Mục 1" → "tieu-de-muc-1" */
export function anchorSlug(text: string) {
  return text
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'muc';
}

/** Cấp id neo không trùng trong một bài. */
function anchors() {
  const used = new Map<string, number>();
  return (title: string) => {
    const base = anchorSlug(title);
    const n = (used.get(base) || 0) + 1;
    used.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  };
}

/* ------------------------------------------------------------------ Bài cũ */
const IMAGE_LINE = /^!\[([^\]]*)\]\((\/assets\/[a-zA-Z0-9/_.-]+\.(?:webp|png|jpe?g))\)$/;

/** Cách đọc bài cũ (văn bản thuần). KHÔNG đổi: bài đang công khai phải hiển thị y như trước. */
export function parseArticleBody(rawBody: string): { blocks: LegacyBlock[]; toc: TocItem[]; wordCount: number } {
  const blocks: LegacyBlock[] = [];
  const toc: TocItem[] = [];
  const idFor = anchors();
  let list: string[] = [];
  let wordCount = 0;
  const flush = () => { if (list.length) { blocks.push({ type: 'list', items: list }); list = []; } };
  const heading = (title: string, level: number) => {
    flush();
    const id = idFor(title);
    toc.push({ id, title, level });
    blocks.push({ type: 'heading', id, text: title, level });
  };

  for (const line of rawBody.split('\n')) {
    const t = line.trim();
    if (!t) { flush(); continue; }

    // Ảnh: `![mô tả](/assets/...)`; các ảnh liền nhau được gom thành một lưới.
    const img = t.match(IMAGE_LINE);
    if (img) {
      flush();
      const last = blocks[blocks.length - 1];
      if (last?.type === 'images') last.images!.push({ alt: img[1], src: img[2] });
      else blocks.push({ type: 'images', images: [{ alt: img[1], src: img[2] }] });
      continue;
    }

    const words = t.split(/\s+/).filter(Boolean).length;
    wordCount += words;

    // Tiêu đề tường minh kiểu Markdown: `## Tiêu đề`, `### Tiêu đề phụ`.
    const md = t.match(/^(#{2,3})\s+(.+)/);
    if (md) { heading(md[2], md[1].length); continue; }

    if (/^[-*+]\s+/.test(t)) { list.push(t.replace(/^[-*+]\s+/, '')); continue; }
    if (/^\d+\.\d+\s+/.test(t)) { list.push(t); continue; }

    const numbered = /^(\d+|[IVX]+)[.)]\s+(.+)/.test(t);
    const step = /^Bước\s+\d+[:\-]\s+(.+)/i.test(t);
    const caps = t.length >= 6 && t.length <= 85 && t === t.toUpperCase() && !t.endsWith('.') && !t.includes(':') && words >= 2;
    if (numbered || step || caps) { heading(t, numbered || step ? 2 : 3); continue; }
    if (t.startsWith('>') || (t.startsWith('“') && t.endsWith('”'))) {
      flush();
      blocks.push({ type: 'quote', text: t.replace(/^>\s*/, '') });
      continue;
    }
    flush();
    blocks.push({ type: 'paragraph', text: t });
  }
  flush();
  return { blocks, toc, wordCount };
}

/** Bài cũ → khối. Chữ trùng ký hiệu định dạng mới được thoát để hiển thị y nguyên. */
export function legacyToBlocks(body: string): ArticleBlock[] {
  return parseArticleBody(body).blocks.map((b): ArticleBlock => {
    switch (b.type) {
      case 'heading': return { t: 'h', level: b.level === 3 ? 3 : 2, text: b.text! };
      case 'list': return { t: 'ul', items: b.items!.map(escapeInline) };
      case 'quote': return { t: 'quote', text: escapeInline(b.text!), cite: '', url: '' };
      case 'images': return { t: 'images', images: b.images!.map(i => ({ src: i.src, alt: i.alt, caption: i.alt })) };
      default: return { t: 'p', text: escapeInline(b.text!) };
    }
  });
}

/* ------------------------------------------------------------- Chữ trong dòng */
export type Inline = { k: 't'; v: string } | { k: 'b' | 'i'; c: Inline[] } | { k: 'a'; href: string; c: Inline[] };

/** Chỉ nhận: đường dẫn trong website, http(s), mailto, tel, neo trong trang. Khác → '' (hiện chữ, không thành liên kết). */
export function safeHref(v: string): string {
  const s = v.trim();
  if (!s || s.length > 500 || /[\s"'<>\\\u0000-\u001f]/.test(s)) return '';
  return /^(\/(?!\/)|#|https?:\/\/[^/]|mailto:[^@]+@|tel:[+\d])/i.test(s) ? s : '';
}

export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let buf = '';
  const push = () => { if (buf) { out.push({ k: 't', v: buf }); buf = ''; } };
  for (let i = 0; i < src.length;) {
    const ch = src[i];
    if (ch === '\\' && '\\*[]'.includes(src[i + 1] || ' ')) { buf += src[i + 1]; i += 2; continue; }
    const rest = src.slice(i);
    const bold = /^\*\*(?=\S)((?:\\.|[^\\])+?)\*\*/s.exec(rest);
    if (bold) { push(); out.push({ k: 'b', c: parseInline(bold[1]) }); i += bold[0].length; continue; }
    const it = /^\*(?=[^\s*])((?:\\.|[^\\*])+?)\*(?!\*)/s.exec(rest);
    if (it && !/\s$/.test(it[1])) { push(); out.push({ k: 'i', c: parseInline(it[1]) }); i += it[0].length; continue; }
    const a = /^\[((?:\\.|[^\\\]])+)\]\(([^()\s]*)\)/s.exec(rest);
    if (a) {
      push();
      const href = safeHref(a[2]), c = parseInline(a[1]);
      if (href) out.push({ k: 'a', href, c }); else out.push(...c);
      i += a[0].length;
      continue;
    }
    buf += ch; i++;
  }
  push();
  return out;
}
export const inlineText = (src: string): string => {
  const walk = (n: Inline[]): string => n.map(x => (x.k === 't' ? x.v : walk(x.c))).join('');
  return walk(parseInline(src));
};
export function escapeInline(text: string): string {
  const p = parseInline(text);
  if (!text || (p.length === 1 && p[0].k === 't' && p[0].v === text)) return text;
  return text.replace(/[\\*[\]]/g, '\\$&');
}

/* ------------------------------------------------------------------ Bài khối */
const V2_IMAGE = /^!\[((?:\\.|[^\\\]])*)\]\((\/assets\/[a-zA-Z0-9/_.-]+\.(?:webp|png|jpe?g))(?: "((?:\\.|[^\\"])*)")?\)$/;
const SPECIAL = /^(\\|#{1,6}\s|[-*+]\s|\d+[.)]\s|>|!\[|\||:::|—\s|\?\s)/;
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
const textLines = (s: string) => s.split('\n').map(x => x.trim()).filter(Boolean);
const guard = (line: string) => (SPECIAL.test(line) ? '\\' + line : line);
const unguard = (line: string) => (line.startsWith('\\') ? line.slice(1) : line);
const escQ = (s: string, q: string) => oneLine(s).replace(/\\/g, '\\\\').split(q).join('\\' + q);
const unQ = (s: string) => s.replace(/\\(.)/g, '$1');
const item = (s: string) => { const x = oneLine(s); return /^(\\|\[[ xX]\]\s)/.test(x) ? '\\' + x : x; };
const cells = (line: string) => line.replace(/^\|/, '').replace(/(?<!\\)\|\s*$/, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));

export function isEmptyBlock(b: ArticleBlock): boolean {
  switch (b.t) {
    case 'p': case 'h': case 'quote': case 'note': return !b.text.trim();
    case 'ul': case 'ol': case 'check': return !b.items.some(x => x.trim());
    case 'images': return !b.images.some(i => i.src) && !b.hint?.trim();
    case 'table': return !b.rows.some(r => r.some(c => c.trim()));
    case 'faq': return !b.items.some(x => x.q.trim() || x.a.trim());
    case 'cta': return false;
  }
}

function one(b: ArticleBlock): string {
  switch (b.t) {
    case 'p': return textLines(b.text).map(guard).join('\n');
    case 'h': return `${'#'.repeat(b.level)} ${oneLine(b.text)}`;
    case 'ul': return b.items.filter(x => x.trim()).map(x => `- ${item(x)}`).join('\n');
    case 'ol': return b.items.filter(x => x.trim()).map((x, i) => `${i + 1}. ${item(x)}`).join('\n');
    case 'check': return b.items.filter(x => x.trim()).map(x => `- [ ] ${oneLine(x)}`).join('\n');
    case 'images': {
      const imgs = b.images.filter(i => i.src).map(i => `![${escQ(i.alt, ']')}](${i.src}${i.caption.trim() ? ` "${escQ(i.caption, '"')}"` : ''})`);
      const hint = b.hint ? oneLine(b.hint) : '';
      if (!b.layout && !hint && !b.ratio) return imgs.join('\n');
      // Có bố cục / chỗ đặt ảnh: bọc trong khung :::anh để giữ thiết lập (bản cũ vẫn là ảnh trơn)
      return [':::anh', ...(b.layout ? [`bo-cuc: ${b.layout}`] : []), ...(b.ratio ? [`khung: ${b.ratio}`] : []), ...(hint ? [`goi-y: ${hint}`] : []), ...imgs, ':::'].join('\n');
    }
    case 'table': {
      const w = Math.max(...b.rows.map(r => r.length));
      const row = (r: string[]) => `| ${Array.from({ length: w }, (_, i) => oneLine(r[i] || '').replace(/\|/g, '\\|')).join(' | ')} |`;
      return [row(b.rows[0]), `|${' --- |'.repeat(w)}`, ...b.rows.slice(1).map(row)].join('\n');
    }
    case 'quote': {
      const src = [oneLine(b.cite), b.url.trim()];
      return [...textLines(b.text).map(x => `> ${guard(x)}`), ...(src[0] || src[1] ? [`> — ${src[0].replace(/\|/g, '/')}${src[1] ? ` | ${src[1]}` : ''}`] : [])].join('\n');
    }
    case 'note': return [`:::${b.kind}`, ...textLines(b.text).map(x => (/^(\\|:::)/.test(x) ? '\\' + x : x)), ':::'].join('\n');
    case 'faq': return [':::hoi-dap', ...b.items.filter(x => x.q.trim() || x.a.trim()).flatMap(x => [`? ${oneLine(x.q)}`, ...textLines(x.a).map(guard)]), ':::'].join('\n');
    case 'cta': return [`:::cta-${b.kind}`, `tieu-de: ${oneLine(b.title)}`, `mo-ta: ${oneLine(b.text)}`, `nut: ${oneLine(b.label)}`, `link: ${b.href.trim()}`, ':::'].join('\n');
  }
}
/** Khối → chữ lưu trong Post.body (bỏ khối rỗng). */
export const serializeBlocks = (blocks: ArticleBlock[]): string => blocks.filter(b => !isEmptyBlock(b)).map(one).join('\n\n');

export function parseBlocks(body: string): ArticleBlock[] {
  const out: ArticleBlock[] = [];
  const lines = body.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim());
  let open = false; // dòng trước có thuộc cùng khối không (dòng trống thì đóng)
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i];
    if (!t) { open = false; continue; }
    const last = out[out.length - 1];

    const box = /^:::([a-z-]+)$/.exec(t);
    if (box) {
      const inner: string[] = [];
      for (i++; i < lines.length && lines[i] !== ':::'; i++) if (lines[i]) inner.push(lines[i]);
      open = false;
      const kind = box[1];
      if (kind in NOTE_KINDS) out.push({ t: 'note', kind: kind as NoteKind, text: inner.map(unguard).join('\n') });
      else if (kind === 'hoi-dap') {
        const items: { q: string; a: string }[] = [];
        for (const l of inner) {
          if (/^\?(\s|$)/.test(l)) items.push({ q: l.slice(1).trim(), a: '' });
          else if (items.length) { const x = items[items.length - 1]; x.a += (x.a ? '\n' : '') + unguard(l); }
        }
        out.push({ t: 'faq', items });
      } else if (kind === 'anh') {
        const block: Extract<ArticleBlock, { t: 'images' }> = { t: 'images', images: [] };
        for (const l of inner) {
          const m = V2_IMAGE.exec(l);
          if (m) block.images.push({ alt: unQ(m[1]), src: m[2], caption: unQ(m[3] || '') });
          else if (l.startsWith('bo-cuc:')) { const v = l.slice(7).trim(); if (v in IMAGE_LAYOUTS) block.layout = v as ImageLayout; }
          else if (l.startsWith('khung:')) { const v = l.slice(6).trim(); if (v in IMAGE_RATIOS) block.ratio = v as ImageRatio; }
          else if (l.startsWith('goi-y:')) { const v = l.slice(6).trim().slice(0, 200); if (v) block.hint = v; }
        }
        if (block.images.length || block.hint) out.push(block);
      } else if (kind.startsWith('cta-') && kind.slice(4) in CTA_KINDS) {
        const get = (k: string) => inner.find(l => l.startsWith(k + ':'))?.slice(k.length + 1).trim() || '';
        out.push({ t: 'cta', kind: kind.slice(4) as CtaKind, title: get('tieu-de'), text: get('mo-ta'), label: get('nut'), href: get('link') });
      } else if (inner.length) out.push({ t: 'p', text: inner.map(unguard).join('\n') });
      continue;
    }

    const img = V2_IMAGE.exec(t);
    if (img) {
      const x = { alt: unQ(img[1]), src: img[2], caption: unQ(img[3] || '') };
      if (open && last?.t === 'images') last.images.push(x); else out.push({ t: 'images', images: [x] });
      open = true; continue;
    }
    const h = /^(#{1,6})\s+(.+)/.exec(t);
    // H1 đã có ở đầu trang: "# …" dán từ nơi khác thành H2; cấp 4 trở xuống thành H3
    if (h) { out.push({ t: 'h', level: h[1].length <= 2 ? 2 : 3, text: h[2] }); open = false; continue; }
    const check = /^[-*+]\s+\[[ xX]\]\s+(.+)/.exec(t);
    const ul = check ? null : /^[-*+]\s+(.+)/.exec(t);
    const ol = /^(\d+)[.)]\s+(.+)/.exec(t);
    if (check || ul || ol) {
      const kind = check ? 'check' : ul ? 'ul' : 'ol';
      const text = check ? check[1] : unguard(ul ? ul[1] : ol![2]);
      // Danh sách đánh số bị ngắt bởi dòng trống (2., 3.…) vẫn là một danh sách
      if (last && last.t === kind && (open || (ol && Number(ol[1]) > 1))) last.items.push(text);
      else out.push({ t: kind, items: [text] });
      open = true; continue;
    }
    if (t.startsWith('|')) {
      const row = cells(t);
      if (open && last?.t === 'table') { if (!row.every(c => /^:?-{2,}:?$/.test(c))) last.rows.push(row); }
      else out.push({ t: 'table', rows: [row] });
      open = true; continue;
    }
    if (t.startsWith('>')) {
      const x = t.slice(1).trim();
      const q = open && last?.t === 'quote' ? last : { t: 'quote' as const, text: '', cite: '', url: '' };
      if (q !== last) out.push(q);
      if (/^—\s/.test(x)) { const [c, u = ''] = x.slice(1).split(' | '); q.cite = c.trim(); q.url = u.trim(); }
      else if (x) q.text += (q.text ? '\n' : '') + unguard(x);
      open = true; continue;
    }
    if (open && last?.t === 'p') last.text += '\n' + unguard(t);
    else out.push({ t: 'p', text: unguard(t) });
    open = true;
  }
  return out;
}

/* ----------------------------------------------------------------- Dùng chung */
type Body = { body: string; format?: number };
export const blocksOf = (p: Body): ArticleBlock[] => (p.format === 2 ? parseBlocks(p.body || '') : legacyToBlocks(p.body || ''));

/** Tiêu đề trong bài kèm id neo (mục lục, bản đồ đề mục). */
export function tocOf(blocks: ArticleBlock[]): (TocItem & { index: number })[] {
  const idFor = anchors();
  return blocks.flatMap((b, index) => (b.t === 'h' && b.text.trim() ? [{ id: idFor(b.text.trim()), title: b.text.trim(), level: b.level, index }] : []));
}

/** Chữ người đọc nhìn thấy, không ký hiệu định dạng. */
export function blockText(b: ArticleBlock): string {
  switch (b.t) {
    case 'h': return b.text;
    case 'p': case 'note': return inlineText(b.text);
    case 'quote': return [inlineText(b.text), b.cite].filter(Boolean).join(' ');
    case 'ul': case 'ol': case 'check': return b.items.map(inlineText).join('\n');
    case 'images': return b.images.filter(i => i.src).map(i => i.caption).filter(Boolean).join('\n');
    case 'table': return b.rows.map(r => r.map(inlineText).join(' ')).join('\n');
    case 'faq': return b.items.map(x => `${x.q}\n${inlineText(x.a)}`).join('\n');
    case 'cta': return [b.title, b.text].filter(Boolean).join(' ');
  }
}
/** Bài cũ trả nguyên văn (như trước); bài khối trả chữ đã bỏ ký hiệu — dùng cho tóm tắt, tìm kiếm, đếm chữ. */
export const plainBody = (p: Body): string => (p.format === 2 ? parseBlocks(p.body || '').map(blockText).filter(Boolean).join('\n') : p.body || '');
export const countWords = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Mọi liên kết trong bài (chữ, nguồn trích dẫn, nút CTA). */
export function linksOf(blocks: ArticleBlock[]): { href: string; text: string }[] {
  const out: { href: string; text: string }[] = [];
  const walk = (n: Inline[]) => n.forEach(x => { if (x.k === 'a') out.push({ href: x.href, text: x.c.map(y => (y.k === 't' ? y.v : '')).join('') }); else if (x.k !== 't') walk(x.c); });
  const s = (v: string) => walk(parseInline(v));
  for (const b of blocks) {
    if (b.t === 'p' || b.t === 'note') s(b.text);
    else if (b.t === 'quote') { s(b.text); if (b.url) out.push({ href: b.url, text: b.cite }); }
    else if (b.t === 'ul' || b.t === 'ol' || b.t === 'check') b.items.forEach(s);
    else if (b.t === 'table') b.rows.flat().forEach(s);
    else if (b.t === 'faq') b.items.forEach(x => s(x.a));
    else if (b.t === 'cta') out.push({ href: b.href, text: b.label });
  }
  return out;
}
