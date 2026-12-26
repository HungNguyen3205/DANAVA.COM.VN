/**
 * Kiểm tra biên tập & SEO cho một bài (chạy ở trình duyệt, không gọi dịch vụ nào).
 *  - 'chan'  : lỗi chặn xuất bản (dữ liệu bắt buộc sai). Máy chủ kiểm tra lại (lib/posts-db.ts → postProblem).
 *  - 'goi-y' : khuyến nghị biên tập, KHÔNG chặn.
 * Không chấm điểm, không chặn theo số chữ hay mật độ từ khóa. Kết quả Lighthouse / SEOnaut nằm riêng (lib/post-audit.ts).
 */
import type { Post, SiteData } from './content.ts';
import { blockText, blocksOf, countWords, linksOf, plainBody } from './article.ts';
import { HEALTH_TOPIC } from './blog-taxonomy.ts';
import { recordUrls } from './content-check.ts';

export type Source = { url: string; title: string; excerpt?: string; readAt?: number; error?: string };
export type Brief = {
  topic: string; audience: string; goal: string; keyword: string; keywords: string; intent: string; problem: string; facts: string;
  template: string; tone: string; cta: string; angle: string; outline: string; sources: Source[]; checks: { text: string; done: boolean }[];
};
export const emptyBrief = (): Brief => ({ topic: '', audience: '', goal: '', keyword: '', keywords: '', intent: '', problem: '', facts: '', template: '', tone: '', cta: '', angle: '', outline: '', sources: [], checks: [] });
/** Dữ liệu brief đã lưu (có thể từ bản cũ hơn) → đủ trường, đúng kiểu. */
export function readBrief(v: unknown): Brief {
  const b = emptyBrief();
  if (!v || typeof v !== 'object') return b;
  const x = v as Record<string, unknown>;
  for (const k of Object.keys(b) as (keyof Brief)[]) if (typeof b[k] === 'string' && typeof x[k] === 'string') (b as Record<string, unknown>)[k] = x[k];
  if (Array.isArray(x.sources)) b.sources = x.sources.filter(s => s && typeof s.url === 'string').slice(0, 10);
  if (Array.isArray(x.checks)) b.checks = x.checks.filter(s => s && typeof s.text === 'string').slice(0, 40);
  return b;
}

export type Finding = { level: 'chan' | 'goi-y'; id: string; text: string; block?: number };
export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const slugOf = (s: string) => fold(s).replace(/ /g, '-').slice(0, 90).replace(/-+$/, '');
const STOP = new Set('va la cua cho cac nhung voi trong khi de co khong nhu the nao gi mot tu den ve theo cach tai sao huong dan ban'.split(' '));
const keyWords = (s: string) => new Set(fold(s).split(' ').filter(w => w.length > 1 && !STOP.has(w)));

/** Bài khác có thể nhắm cùng mục đích tìm kiếm: trùng từ khóa chính hoặc tiêu đề giống nhau nhiều. */
export function similarPosts(p: Post, keyword: string, posts: Post[]): Post[] {
  const mine = keyWords(p.title), key = fold(keyword);
  return posts.filter(o => {
    if (o.id === p.id || o.archived) return false;
    if (key.length > 4 && ` ${fold(o.title)} `.includes(` ${key} `)) return true;
    const other = keyWords(o.title), both = [...mine].filter(w => other.has(w)).length;
    return both >= 3 && both / Math.min(mine.size, other.size) >= 0.6;
  }).slice(0, 5);
}

/** Đường dẫn của các bản ghi → có trang công khai không. */
export function knownPaths(d: SiteData): Map<string, boolean> {
  const m = new Map<string, boolean>();
  for (const r of recordUrls(d)) m.set(r.url, true);
  for (const p of d.posts) m.set(`/blogs/${p.slug}/`, p.published && !p.archived);
  // Trang danh mục chỉ mở khi có từ 3 bài công khai (app/(site)/blogs/chu-de)
  for (const t of d.topics || []) m.set(`/blogs/chu-de/${t.slug}/`, t.published && d.posts.filter(p => p.published && !p.archived && p.topicId === t.id).length >= 3);
  return m;
}

/**
 * Ngưỡng dùng chung cho checkPost (tab SEO) và quy tắc viết của AI (seoWritingRules): sửa một chỗ, hai nơi cùng đổi.
 * *Ideal = mức AI nhắm tới (thấp hơn ngưỡng nhắc một chút để không bị cắt trên Google).
 */
export const SEO_LIMITS = { title: 65, titleIdeal: 60, desc: 170, descIdeal: 155, tags: 6, keyRepeat: 8, keyDensity: 0.04, wordsNeedHeads: 350, wordsNeedLinks: 250 } as const;

/**
 * Quy tắc SEO cho AI viết bài, rút từ đúng các mục checkPost kiểm tra. Dùng trong prompt viết phần, viết cả bài,
 * gợi ý SEO, sửa theo gợi ý SEO và nhập bài từ nguồn khác (lib/post-facebook.ts). Không chứa dữ liệu bí mật.
 */
export function seoWritingRules(brief: Pick<Brief, 'keyword' | 'keywords'>, d?: SiteData): string {
  const key = brief.keyword.trim(), more = brief.keywords.trim();
  const titles = d ? d.posts.filter(p => p.published && !p.archived).map(p => p.seoTitle || p.title).slice(0, 40) : [];
  return [
    'QUY TẮC SEO (trình soạn sẽ kiểm tra lại đúng các điểm này)',
    key ? `- Từ khóa chính: “${key}”. Đưa tự nhiên vào tiêu đề, đoạn mở đầu và ít nhất một đề mục ##. Không lặp quá ${SEO_LIMITS.keyRepeat} lần hoặc quá ${SEO_LIMITS.keyDensity * 100}% số chữ; chỗ khác dùng cách nói tương đương.` : '- Chưa có từ khóa chính: dùng cụm người đọc hay gõ khi tìm đúng chủ đề, không nhồi.',
    more ? `- Từ khóa phụ (dùng khi câu cần đến): ${more}.` : '',
    '- Cấu trúc: đề mục đầu tiên là ## (H2), ### chỉ nằm dưới một ##, không nhảy cấp. Mỗi đề mục phải có nội dung ngay bên dưới. Bài dài phải chia đề mục.',
    `- Tiêu đề tìm kiếm (seoTitle) khoảng ${SEO_LIMITS.titleIdeal} ký tự trở xuống, mô tả tìm kiếm khoảng ${SEO_LIMITS.descIdeal} ký tự trở xuống, nói đúng bài trả lời điều gì. Tóm tắt 1–2 câu.`,
    titles.length ? `- Không trùng tiêu đề hay mô tả với bài đã có: ${titles.map(t => `“${t}”`).join(', ').slice(0, 2500)}.` : '',
    '- Liên kết nội bộ: chỉ tới địa chỉ trong danh sách được phép (trang có thật). Gắn vào cụm chữ mô tả đúng trang đích, không dùng "bấm vào đây".',
    `- Bài trên ${SEO_LIMITS.wordsNeedLinks} chữ nên có ít nhất một liên kết tới trang DANAVA giúp người đọc làm bước tiếp theo.`,
    '- Hỏi đáp: câu hỏi nào cũng có câu trả lời. Trích dẫn phải ghi người nói hoặc nguồn.',
    '- Chỗ đặt ảnh: mô tả rõ trong ảnh có gì (để viết được mô tả alt), không đặt tên kiểu "ảnh 1".',
    '- Số liệu phải có nguồn; không có thì ghi [cần nguồn]. Không dùng thẻ [cần …] cho chỗ đã đủ dữ liệu.'
  ].filter(Boolean).join('\n');
}

export function checkPost(p: Post, d: SiteData, brief: Brief): Finding[] {
  const out: Finding[] = [];
  const stop = (id: string, text: string, block?: number) => out.push({ level: 'chan', id, text, block });
  const tip = (id: string, text: string, block?: number) => out.push({ level: 'goi-y', id, text, block });
  const blocks = blocksOf(p), plain = plainBody(p), words = countWords(plain);

  if (!p.title.trim()) stop('title', 'Chưa có tiêu đề.');
  if (!blocks.length) stop('body', 'Chưa có nội dung.');
  if (!/^[a-z0-9-]+$/.test(p.slug)) stop('slug', 'Đường dẫn chỉ gồm chữ thường không dấu, số và gạch ngang.');
  const dup = d.posts.find(o => o.id !== p.id && o.slug === p.slug);
  if (dup) stop('slug', `Đường dẫn đang được bài “${dup.title}” sử dụng.`);

  const title = p.seoTitle?.trim() || p.title.trim(), desc = p.seoDescription?.trim() || p.excerpt?.trim() || '';
  if (title && d.posts.some(o => o.id !== p.id && fold(o.seoTitle || o.title) === fold(title))) tip('title-dup', 'Tiêu đề tìm kiếm trùng với một bài khác.');
  if (title.length > SEO_LIMITS.title) tip('title-len', `Tiêu đề tìm kiếm dài ${title.length} ký tự, Google có thể cắt bớt phần cuối.`);
  if (!desc) tip('desc', 'Chưa có tóm tắt hoặc mô tả tìm kiếm riêng cho bài.');
  else {
    if (d.posts.some(o => o.id !== p.id && fold(o.seoDescription || o.excerpt || '') === fold(desc))) tip('desc-dup', 'Mô tả trùng với một bài khác.');
    if (desc.length > SEO_LIMITS.desc) tip('desc-len', `Mô tả dài ${desc.length} ký tự, kết quả tìm kiếm thường chỉ hiện phần đầu.`);
  }
  if (/^bai-viet-[0-9a-f]{6,}$/.test(p.slug)) tip('slug-auto', 'Đường dẫn vẫn là tên tạm. Đặt theo chủ đề bài trước khi đăng.');
  if (!p.topicId) tip('topic', 'Chưa chọn danh mục chính.');
  if (!p.image) tip('cover', 'Chưa có ảnh bìa (thẻ bài và ảnh khi chia sẻ).');
  if ((p.tags || []).length > SEO_LIMITS.tags) tip('tags', `Đang có ${p.tags!.length} thẻ. Thường 2–4 thẻ là đủ để người đọc tìm bài cùng chủ đề.`);

  const heads = blocks.flatMap((b, i) => (b.t === 'h' ? [{ b, i }] : []));
  if (!heads.length && words > SEO_LIMITS.wordsNeedHeads) tip('heads', 'Bài dài nhưng chưa có đề mục, người đọc khó lướt và mục lục sẽ không hiện.');
  if (heads[0]?.b.level === 3) tip('head-first', 'Đề mục đầu tiên đang là cấp nhỏ (H3). Nên bắt đầu bằng H2.', heads[0].i);
  for (const { b, i } of heads) {
    const next = blocks[i + 1];
    if (!next || (next.t === 'h' && next.level <= b.level)) tip(`head-empty-${i}`, `Đề mục “${b.text}” chưa có nội dung.`, i);
  }

  const key = fold(brief.keyword);
  if (key) {
    const n = ` ${fold(`${p.title} ${p.excerpt || ''} ${plain}`)} `.split(` ${key} `).length - 1;
    if (!n) tip('key-none', `Từ khóa “${brief.keyword}” chưa xuất hiện trong tiêu đề, tóm tắt hay nội dung.`);
    else if (n > SEO_LIMITS.keyRepeat && (n * key.split(' ').length) / Math.max(1, words) > SEO_LIMITS.keyDensity) tip('key-many', `Từ khóa “${brief.keyword}” lặp ${n} lần, đọc có thể gượng. Thay bớt bằng cách nói khác.`);
  }
  const alike = similarPosts(p, brief.keyword, d.posts);
  if (alike.length) tip('alike', `Có thể trùng mục đích tìm kiếm với: ${alike.map(a => `“${a.title}”`).join(', ')}. Xem lại để mỗi bài trả lời một câu hỏi khác nhau.`);

  blocks.forEach((b, i) => {
    if (b.t === 'images') for (const im of b.images) {
      if (!im.alt.trim()) tip(`alt-${i}`, 'Ảnh chưa có mô tả (alt) cho người dùng trình đọc màn hình.', i);
      else if (/^(ảnh|hình|image|img)?[\s_\d-]*$|\.(jpe?g|png|webp)$/i.test(im.alt.trim())) tip(`alt-${i}`, `Mô tả ảnh “${im.alt}” chưa nói trong ảnh có gì.`, i);
    }
    if (b.t === 'quote' && p.format === 2 && !b.cite.trim()) tip(`cite-${i}`, 'Trích dẫn chưa ghi người phát biểu hoặc nguồn.', i);
    if (b.t === 'faq') for (const x of b.items) if (x.q.trim() && !x.a.trim()) tip(`faq-${i}`, `Câu hỏi “${x.q}” chưa có câu trả lời.`, i);
    if (/\[cần [^\]]*\]/i.test(blockText(b))) tip(`need-${i}`, 'Còn chỗ đánh dấu [cần …] chưa điền hoặc chưa kiểm chứng.', i);
  });
  const claims = blocks.flatMap((b, i) => (b.t !== 'h' && /\d+([.,]\d+)?\s?(%|phần trăm|lần|tỷ|tỉ|triệu)/i.test(blockText(b)) ? [i] : []));
  const links = linksOf(blocks);
  if (claims.length && !links.some(l => /^https?:/.test(l.href)) && !brief.sources.some(s => s.readAt)) tip('claims', `Có ${claims.length} đoạn nêu số liệu nhưng bài chưa dẫn nguồn nào. Thêm nguồn hoặc xác nhận đây là số liệu của DANAVA.`, claims[0]);
  const open = brief.checks.filter(c => !c.done).length;
  if (open) tip('facts', `Còn ${open} dữ kiện chưa xác nhận trong mục Cần kiểm chứng.`);
  if (p.topicId === HEALTH_TOPIC && /dieu tri|chua benh|giam dau|chan thuong|huyet ap|tieu duong|tri lieu|benh/.test(fold(plain))) tip('health', 'Bài có nội dung tác động sức khỏe: cần nguồn đáng tin và người có chuyên môn đọc lại trước khi đăng.');

  const known = knownPaths(d);
  const inner = links.map(l => l.href.replace(/^https?:\/\/(www\.)?danava\.com\.vn(?=\/)/i, '')).filter(h => h.startsWith('/'));
  if (words > SEO_LIMITS.wordsNeedLinks && !inner.length) tip('links', 'Chưa có liên kết tới trang nào của DANAVA. Thêm nếu có trang giúp người đọc làm bước tiếp theo.');
  for (const path of new Set(inner.map(h => h.split(/[?#]/)[0].replace(/\/?$/, '/')))) {
    if ((/^\/(blogs|du-an|lp)\/[^/]+\/$/.test(path) && !known.has(path)) || known.get(path) === false) tip(`link-${path}`, `Liên kết ${path} chưa có trang công khai.`);
  }
  if (p.canonical) tip('canonical', 'Bài đặt canonical sang địa chỉ khác nên không vào sitemap và thường không được xếp hạng.');
  if (p.noindex) tip('noindex', 'Bài đang tắt lập chỉ mục: không vào sitemap và không hiện trên Google.');
  return out;
}
