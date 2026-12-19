/** Thao tác trên danh sách khối (không giao diện): khối mới, đổi kiểu, dán HTML. */
import { CTA_KINDS, escapeInline, inlineText, parseBlocks, safeHref, type ArticleBlock } from '@/lib/article';

export type BlockChoice = { id: string; name: string; hint: string; group: 'Chữ' | 'Hình và bảng' | 'Khung nổi bật' | 'Kêu gọi hành động'; make: () => ArticleBlock };
const cta = (kind: keyof typeof CTA_KINDS) => (): ArticleBlock => ({ t: 'cta', kind, title: '', text: '', label: CTA_KINDS[kind].label, href: CTA_KINDS[kind].href });
export const CHOICES: BlockChoice[] = [
  { id: 'p', name: 'Đoạn văn', hint: 'Chữ thường', group: 'Chữ', make: () => ({ t: 'p', text: '' }) },
  { id: 'h2', name: 'Đề mục lớn (H2)', hint: 'Mở một phần mới', group: 'Chữ', make: () => ({ t: 'h', level: 2, text: '' }) },
  { id: 'h3', name: 'Đề mục nhỏ (H3)', hint: 'Ý con trong một phần', group: 'Chữ', make: () => ({ t: 'h', level: 3, text: '' }) },
  { id: 'ul', name: 'Danh sách', hint: 'Các ý ngang nhau', group: 'Chữ', make: () => ({ t: 'ul', items: [''] }) },
  { id: 'ol', name: 'Danh sách đánh số', hint: 'Các bước theo thứ tự', group: 'Chữ', make: () => ({ t: 'ol', items: [''] }) },
  { id: 'check', name: 'Checklist', hint: 'Việc cần đánh dấu', group: 'Chữ', make: () => ({ t: 'check', items: [''] }) },
  { id: 'image', name: 'Ảnh hoặc nhóm ảnh', hint: 'Có mô tả và chú thích', group: 'Hình và bảng', make: () => ({ t: 'images', images: [] }) },
  { id: 'table', name: 'Bảng', hint: 'So sánh, biểu mẫu', group: 'Hình và bảng', make: () => ({ t: 'table', rows: [['', '', ''], ['', '', '']] }) },
  { id: 'quote', name: 'Trích dẫn có nguồn', hint: 'Lời người thật hoặc tài liệu', group: 'Khung nổi bật', make: () => ({ t: 'quote', text: '', cite: '', url: '' }) },
  { id: 'meo', name: 'Mẹo vận hành', hint: 'Kinh nghiệm áp dụng ngay', group: 'Khung nổi bật', make: () => ({ t: 'note', kind: 'meo', text: '' }) },
  { id: 'vi-du', name: 'Ví dụ DANAVA', hint: 'Ví dụ từ việc thật', group: 'Khung nổi bật', make: () => ({ t: 'note', kind: 'vi-du', text: '' }) },
  { id: 'kiem-tra', name: 'Điều cần kiểm tra', hint: 'Lưu ý trước khi làm', group: 'Khung nổi bật', make: () => ({ t: 'note', kind: 'kiem-tra', text: '' }) },
  { id: 'faq', name: 'Hỏi đáp', hint: 'Câu hỏi bấm để mở', group: 'Khung nổi bật', make: () => ({ t: 'faq', items: [{ q: '', a: '' }] }) },
  { id: 'tu-van', name: 'Nhận tư vấn', hint: 'Nút tới trang Liên hệ', group: 'Kêu gọi hành động', make: cta('tu-van') },
  { id: 'giai-phap', name: 'Xem giải pháp', hint: 'Nút tới trang Giải pháp', group: 'Kêu gọi hành động', make: cta('giai-phap') },
  { id: 'demo', name: 'Đăng ký demo', hint: 'Nút đăng ký dùng thử', group: 'Kêu gọi hành động', make: cta('demo') }
];
export const typeName = (b: ArticleBlock): string => ({
  p: 'Đoạn văn', h: b.t === 'h' && b.level === 3 ? 'Đề mục H3' : 'Đề mục H2', ul: 'Danh sách', ol: 'Danh sách đánh số', check: 'Checklist', images: 'Ảnh', table: 'Bảng',
  quote: 'Trích dẫn', note: b.t === 'note' ? { meo: 'Mẹo vận hành', 'vi-du': 'Ví dụ DANAVA', 'kiem-tra': 'Điều cần kiểm tra' }[b.kind] : '', faq: 'Hỏi đáp', cta: 'Nút kêu gọi'
}[b.t]);

const lines = (b: ArticleBlock): string[] | null => {
  switch (b.t) {
    case 'p': case 'note': case 'quote': return b.text.split('\n');
    case 'h': return [escapeInline(b.text)];
    case 'ul': case 'ol': case 'check': return b.items;
    default: return null;
  }
};
export const CONVERT = ['p', 'h2', 'h3', 'ul', 'ol', 'check', 'quote', 'meo', 'vi-du', 'kiem-tra'];
export const canConvert = (b: ArticleBlock) => lines(b) !== null;
/** Đổi kiểu khối chữ, giữ nguyên chữ. */
export function convert(b: ArticleBlock, id: string): ArticleBlock {
  const l = lines(b), c = CHOICES.find(x => x.id === id);
  if (!l || !c) return b;
  const text = l.map(x => x.replace(/^[-*+]\s+/, '')), n = c.make();
  switch (n.t) {
    case 'p': case 'note': case 'quote': return { ...n, text: n.t === 'note' ? l.join('\n') : text.join('\n') };
    case 'h': return { ...n, text: inlineText(text.join(' ')).trim() };
    case 'ul': case 'ol': case 'check': return { ...n, items: text.filter(x => x.trim()).length ? text.filter(x => x.trim()) : [''] };
    default: return b;
  }
}

const IMG = /^\/assets\/[a-zA-Z0-9/_.-]+\.(webp|png|jpe?g)$/;
/**
 * HTML dán từ Word, Google Docs, trang web → khối. Trình duyệt phân tích trong tài liệu rời (không chạy mã, không tải ảnh);
 * chỉ lấy chữ, đậm, nghiêng, liên kết an toàn, danh sách, bảng. Ảnh ngoài website bị bỏ (dùng nút Ảnh để tải lên).
 */
export function htmlToBlocks(html: string): ArticleBlock[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,meta,link,title,noscript,iframe,svg,button,form').forEach(e => e.remove());
  const esc = (s: string) => s.replace(/[\\*[\]]/g, '\\$&');
  const wrap = (s: string, m: string) => { const t = s.trim(); return t ? s.replace(t, () => `${m}${t}${m}`) : s; };
  const inline = (node: Node): string => [...node.childNodes].map(c => {
    if (c.nodeType === 3) return esc((c.textContent || '').replace(/\s+/g, ' '));
    if (c.nodeType !== 1) return '';
    const e = c as HTMLElement, tag = e.tagName;
    if (tag === 'BR') return '\n';
    if (tag === 'IMG') return '';
    const s = inline(e);
    if (tag === 'A') { const h = safeHref(e.getAttribute('href') || ''); return h && s.trim() && !/[()]/.test(h) ? `[${s.trim().replace(/\n/g, ' ')}](${h})` : s; }
    const bold = /^(B|STRONG)$/.test(tag) ? !/normal|400/.test(e.style.fontWeight) : /^(bold|[6-9]00)$/.test(e.style.fontWeight);
    if (bold && !s.includes('**')) return wrap(s, '**');
    if ((/^(I|EM)$/.test(tag) || e.style.fontStyle === 'italic') && !s.includes('*')) return wrap(s, '*');
    return s;
  }).join('');
  const clean = (s: string) => s.split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
  const out: ArticleBlock[] = [];
  let loose = '';
  const flush = () => { const t = clean(loose); if (t) out.push({ t: 'p', text: t }); loose = ''; };
  const BLOCK = 'P,DIV,H1,H2,H3,H4,H5,H6,UL,OL,TABLE,BLOCKQUOTE,SECTION,ARTICLE,MAIN,HEADER,FOOTER,FIGURE,LI,PRE';
  const items = (list: Element): string[] => [...list.children].flatMap(li => {
    if (/^(UL|OL)$/.test(li.tagName)) return items(li);
    const copy = li.cloneNode(true) as Element; copy.querySelectorAll('ul,ol').forEach(x => x.remove());
    return [clean(inline(copy)).replace(/\n/g, ' '), ...[...li.querySelectorAll(':scope > ul, :scope > ol')].flatMap(items)];
  }).filter(Boolean);
  const walk = (root: Node) => root.childNodes.forEach(c => {
    if (c.nodeType === 3) { loose += esc((c.textContent || '').replace(/\s+/g, ' ')); return; }
    if (c.nodeType !== 1) return;
    const e = c as HTMLElement, tag = e.tagName;
    if (/^H[1-6]$/.test(tag)) { flush(); const t = (e.textContent || '').replace(/\s+/g, ' ').trim(); if (t) out.push({ t: 'h', level: Number(tag[1]) <= 2 ? 2 : 3, text: t }); return; }
    if (tag === 'UL' || tag === 'OL') { flush(); const l = items(e); if (l.length) out.push({ t: tag === 'UL' ? 'ul' : 'ol', items: l }); return; }
    if (tag === 'TABLE') {
      flush();
      const rows = [...e.querySelectorAll('tr')].map(r => [...r.querySelectorAll('th,td')].map(x => clean(inline(x)).replace(/\n/g, ' '))).filter(r => r.length);
      const w = Math.max(0, ...rows.map(r => r.length));
      if (w === 1) rows.forEach(r => r[0] && out.push({ t: 'p', text: r[0] })); // bảng một cột thường chỉ để dàn trang
      else if (rows.length) out.push({ t: 'table', rows: rows.slice(0, 60).map(r => Array.from({ length: Math.min(w, 12) }, (_, i) => r[i] || '')) });
      return;
    }
    if (tag === 'BLOCKQUOTE') { flush(); const t = clean(inline(e)); if (t) out.push({ t: 'quote', text: t, cite: '', url: '' }); return; }
    if (tag === 'IMG') { const src = new URL((e as HTMLImageElement).getAttribute('src') || '', 'https://danava.com.vn').pathname; if (IMG.test(src)) { flush(); out.push({ t: 'images', images: [{ src, alt: e.getAttribute('alt') || '', caption: '' }] }); } return; }
    if (tag === 'BR') { loose += '\n'; return; }
    if (e.matches(BLOCK) || e.querySelector(BLOCK)) { if (e.matches(BLOCK)) flush(); walk(e); if (e.matches(BLOCK)) flush(); return; }
    const box = doc.createElement('span'); box.append(e.cloneNode(true)); loose += inline(box);
  });
  walk(doc.body);
  flush();
  return out;
}
/** Chữ thuần nhiều đoạn (hoặc Markdown) → khối. Một đoạn duy nhất → null: để trình duyệt dán như bình thường. */
export function textToBlocks(text: string): ArticleBlock[] | null {
  if (!/\n/.test(text.trim())) return null;
  const b = parseBlocks(text);
  return b.length > 1 ? b : null;
}
