/**
 * "Nhờ AI viết" — luồng máy chủ (app/api/admin/post-import): thông tin gốc → bản nháp bài (không lưu, không đăng gì).
 *  - Link Facebook: đọc thẻ Open Graph công khai (fetchFacebookPost); bị chặn → { needText } để người viết dán chữ ngay tại chỗ.
 *  - Link trang khác: đọc bằng readSource (lib/post-ai.ts, chống SSRF qua lib/safe-fetch.ts); không đọc được → { needText }.
 *  - Chữ / ảnh: gửi thẳng cho AI. Ảnh chỉ gửi cho AI đọc, không lưu lại trên máy chủ.
 *  - Chủ đề: AI viết bản nháp, chỗ thiếu dữ liệu ghi [cần xác minh: …].
 *  - Đầu ra đi qua validateFacebookArticle (kiểm tra chặt), rồi chấm SEO bản dự kiến bằng checkPost như tab Kiểm tra.
 *  - Không ghi link, nội dung hay khóa vào log.
 */
import { CTA_KINDS, serializeBlocks, type ArticleBlock } from './article.ts';
import { topicChoices, usedTags } from './blog-taxonomy.ts';
import type { Post, SiteData } from './content.ts';
import { ARCHIVE_TOPIC } from './content-defaults.ts';
import { AiError, readSource, strangeNumbers } from './post-ai.ts';
import { detectSource, type DraftInput } from './post-ai-source.ts';
import { checkPost, emptyBrief, seoWritingRules, slugOf } from './post-check.ts';
import { askFacebookArticle, facebookArticlePrompt, fetchFacebookPost, readPhotos, sourceLabel, validateFacebookArticle, type SourceKindAi } from './post-facebook.ts';

export const FB_BLOCKED = 'Facebook không cho đọc bài này từ máy chủ. Hãy copy nội dung bài và dán vào ô bên dưới.';
export const URL_BLOCKED = 'Không đọc được trang này từ máy chủ. Hãy copy nội dung cần dùng và dán vào ô bên dưới.';

export type DraftOk = {
  ok: true; title: string; excerpt: string; seoTitle: string; seoDescription: string; keyword: string; tags: string[]; topicId: string;
  blocks: ArticleBlock[]; checks: string[]; findings: { level: 'chan' | 'goi-y'; text: string }[]; sourceUrl: string; sourceName: string;
  /** Mô tả ảnh (alt) gợi ý cho từng ảnh đính kèm, theo thứ tự */
  photos: string[];
};
export type DraftResult = DraftOk | { ok: false; needText: true; message: string };

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

/** Ném AiError khi AI lỗi; trả { needText } khi không đọc được link (người viết dán chữ rồi gửi lại). */
export async function runDraft(x: DraftInput, d: SiteData, current: Post | null, signal: AbortSignal): Promise<DraftResult> {
  let text = '', title = '', sourceUrl = '', sourceName = '', kind: SourceKindAi = 'nguon';
  if (x.mode === 'topic') {
    kind = 'chu-de';
    text = [`Chủ đề: ${x.topic}`, x.brief && `Mô tả của người viết: ${x.brief}`].filter(Boolean).join('\n');
  } else {
    const src = detectSource(x.input);
    if (src.kind === 'facebook' && src.url) {
      kind = 'facebook'; sourceUrl = src.url; sourceName = 'Facebook';
      if (x.pasted) text = x.pasted;
      else {
        const r = await fetchFacebookPost(src.url, signal);
        if (!r.ok) return { ok: false, needText: true, message: FB_BLOCKED };
        text = r.text; title = r.title;
      }
    } else if (src.kind === 'url') {
      sourceUrl = src.url; sourceName = host(src.url);
      if (x.pasted) text = x.pasted;
      else {
        try {
          const r = await readSource(src.url);
          text = r.excerpt; title = r.title; sourceUrl = r.url; sourceName = host(r.url) || sourceName;
        } catch (e) {
          if (e instanceof AiError && e.status >= 400 && e.status < 500) return { ok: false, needText: true, message: URL_BLOCKED };
          throw e;
        }
      }
    } else {
      text = [src.kind === 'text' ? src.text : '', x.pasted].filter(Boolean).join('\n\n');
    }
    if (!text.trim() && x.images.length) text = '(Không có chữ: hãy đọc thông tin trong ảnh đính kèm.)';
  }

  const topics = topicChoices(d, current?.topicId).filter(t => t.id !== ARCHIVE_TOPIC);
  const forced = topics.some(t => t.id === x.options.topicId) ? x.options.topicId : '';
  const keyword = x.options.keyword;
  const prompt = facebookArticlePrompt(text, { topics, tags: usedTags(d), title, kind, options: x.options, images: x.images.length, seoRules: seoWritingRules({ keyword, keywords: '' }, d) });
  const raw = await askFacebookArticle(prompt, signal, x.images);
  const label = `${sourceLabel(kind)}${x.images.length ? ' (hãy đối chiếu cả với ảnh)' : ''}`;
  const out = validateFacebookArticle(raw, { topics, sourceText: `${title}\n${text}`, sourceUrl, odd: strangeNumbers, label });
  if (!out.ok) throw new AiError(502, out.error);
  const a = out.article;
  if (forced) a.topicId = forced;
  if (keyword && !a.keyword) a.keyword = keyword;
  // Lời kêu gọi đã chọn: giữ câu chữ AI viết, đổi đúng loại nút và đích
  const want = x.options.cta;
  if (want) {
    const k = CTA_KINDS[want], last = a.blocks[a.blocks.length - 1];
    if (last?.t === 'cta') a.blocks[a.blocks.length - 1] = { ...last, kind: want, label: k.label, href: k.href };
    else a.blocks.push({ t: 'cta', kind: want, title: k.name, text: '', label: k.label, href: k.href });
  }

  // Chấm SEO bản dự kiến (thay toàn bộ nội dung, ô đã điền giữ nguyên) bằng đúng trình kiểm tra của tab Kiểm tra
  const base: Post = current || { id: 'ban-nhap-ai', slug: '', title: '', category: '', date: new Date().toISOString().slice(0, 10), body: '', published: false };
  const fill = (v: string | undefined, nv: string) => (v?.trim() ? v : nv);
  const t = base.title === 'Bài viết mới' ? a.title : fill(base.title, a.title);
  const draft: Post = {
    ...base, format: 2, body: serializeBlocks(a.blocks), title: t,
    excerpt: fill(base.excerpt, a.excerpt), seoTitle: fill(base.seoTitle, a.seoTitle), seoDescription: fill(base.seoDescription, a.seoDescription),
    topicId: fill(base.topicId, a.topicId), tags: [...new Set([...(base.tags || []), ...a.tags])].slice(0, 20),
    slug: !base.slug || /^bai-viet-[0-9a-f]{6,}$/.test(base.slug) ? slugOf(t) || base.slug : base.slug
  };
  const findings = checkPost(draft, d, { ...emptyBrief(), keyword: keyword || a.keyword }).map(f => ({ level: f.level, text: f.text }));
  return {
    ok: true, title: a.title, excerpt: a.excerpt, seoTitle: a.seoTitle, seoDescription: a.seoDescription, keyword: a.keyword, tags: a.tags, topicId: a.topicId,
    blocks: a.blocks, checks: a.checks, findings, sourceUrl, sourceName, photos: readPhotos(raw, x.images.length)
  };
}
