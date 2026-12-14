/**
 * Chọn tài liệu đưa cho ANNA đọc trước khi trả lời (chỉ máy chủ).
 * - Có GEMINI_API_KEY: tìm theo NGHĨA bằng Gemini Embedding (lib/gemini-embed.ts), kết hợp điểm khớp chữ (tên riêng, mã gói)
 *   bằng xếp hạng hợp nhất (RRF). Gemini hiểu câu hỏi tự nhiên, sai chính tả, không dấu, cách nói khác.
 * - Gemini lỗi / hết lượt miễn phí / chưa có khóa: tạm tìm theo chữ để ANNA vẫn có tài liệu.
 * Việc HIỂU và TRẢ LỜI luôn do AI làm (lib/anna-server.ts); ở đây chỉ chọn tài liệu liên quan nhất cho AI đọc.
 */
import { rankIndexed, searchArticles, terms, usableArticles, type Indexed, type KbArticle } from './anna-kb.ts';
import type { SiteChunk } from './anna-knowledge.ts';
import { articlesForAnna } from './anna-kb-db.ts';
import { publicPassages, type Passage } from './anna-docs-db.ts';
import { cosine, documentVectors, embedKey, queryVector } from './gemini-embed.ts';

export type Retrieved = {
  articles: { article: KbArticle; score: number }[];
  passages: { passage: Passage; score: number }[];
  /** Mảnh chi tiết của website (dịch vụ, sản phẩm, dự án, bài viết) liên quan tới câu hỏi */
  site: { chunk: SiteChunk; score: number }[];
  mode: 'semantic' | 'keyword';
};

/** Chữ đại diện của một bài / đoạn khi tính vector. */
export const articleText = (a: KbArticle) => [a.title, a.questions.join('\n'), a.answer, a.conditions, a.tags.join(', ')].filter(Boolean).join('\n');
export const passageText = (p: Passage) => `${p.name}\n${p.text}`;
export const chunkText = (c: SiteChunk) => `${c.title}\n${c.text}`;
const chunkIndex = (c: SiteChunk): Indexed => ({ fields: [{ w: 2, t: terms(c.title) }, { w: 1, t: terms(c.text) }] });

/** Ngưỡng cosine tối thiểu: thấp hơn coi như không liên quan. AI vẫn tự bỏ qua phần không khớp. */
const MIN_COS = Number(process.env.DANAVA_ANNA_MIN_SIMILARITY) || 0.55;
const RRF_K = 60;

/** Hợp nhất hai bảng xếp hạng (ngữ nghĩa + chữ). Mục chỉ có ở bảng chữ nhưng điểm thấp vẫn bị loại. */
export function fuse(semantic: { index: number; score: number }[], keyword: { index: number; score: number }[], limit: number) {
  const total = new Map<number, number>(), sim = new Map<number, number>();
  semantic.forEach((h, r) => { total.set(h.index, (total.get(h.index) || 0) + 1 / (RRF_K + r)); sim.set(h.index, h.score); });
  keyword.forEach((h, r) => total.set(h.index, (total.get(h.index) || 0) + 0.6 / (RRF_K + r)));
  return [...total].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([index]) => ({ index, score: sim.get(index) ?? 0 }));
}

function semanticRank(q: Float32Array, vecs: (Float32Array | null)[], limit: number) {
  return vecs
    .map((v, index) => ({ index, score: v ? cosine(q, v) : -1 }))
    .filter(h => h.score >= MIN_COS)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/**
 * @param query câu hỏi của khách (có thể kèm câu hỏi trước để hiểu câu nối tiếp)
 * @param budget số vector tài liệu tối đa được tính mới trong lần gọi này (giữ câu trả lời nhanh)
 */
export async function retrieve(query: string, opts: { articles?: number; passages?: number; site?: SiteChunk[]; budget?: number; signal?: AbortSignal } = {}): Promise<Retrieved> {
  const nA = opts.articles ?? 4, nP = opts.passages ?? 3, nS = 3;
  const site = opts.site || [];
  const articles = usableArticles(await articlesForAnna(), 'public');
  const passages = await publicPassages();
  const keywordA = searchArticles(articles, query, nA * 2);
  const keywordP = rankIndexed(passages, query, nP * 2, 1.5);
  const keywordS = rankIndexed(site.map(chunkIndex), query, nS * 2, 1.5);
  const keyword = (): Retrieved => ({
    articles: keywordA.slice(0, nA),
    passages: keywordP.slice(0, keywordA.length ? Math.min(2, nP) : nP).map(h => ({ passage: passages[h.index], score: h.score })),
    site: keywordS.slice(0, nS).map(h => ({ chunk: site[h.index], score: h.score })),
    mode: 'keyword'
  });
  const apiKey = embedKey();
  if (!apiKey || !query.trim() || (!articles.length && !passages.length && !site.length)) return keyword();
  try {
    const [q, vA, vP, vS] = await Promise.all([
      queryVector(query.slice(0, 2000), apiKey, opts.signal),
      documentVectors(articles.map(articleText), apiKey, opts.budget ?? 100, opts.signal),
      documentVectors(passages.map(passageText), apiKey, opts.budget ?? 100, opts.signal),
      documentVectors(site.map(chunkText), apiKey, opts.budget ?? 100, opts.signal)
    ]);
    const kwA = keywordA.map(h => ({ index: articles.indexOf(h.article), score: h.score }));
    const hitsA = fuse(semanticRank(q, vA, nA * 2), kwA, nA);
    const hitsP = fuse(semanticRank(q, vP, nP * 2), keywordP, nP);
    const hitsS = fuse(semanticRank(q, vS, nS * 2), keywordS, nS);
    return {
      articles: hitsA.map(h => ({ article: articles[h.index], score: h.score })),
      passages: hitsP.map(h => ({ passage: passages[h.index], score: h.score })),
      site: hitsS.map(h => ({ chunk: site[h.index], score: h.score })),
      mode: 'semantic'
    };
  } catch (e) {
    if (opts.signal?.aborted) throw e;
    console.error('[anna-retrieve] semantic search failed, using keyword', (e as Error)?.message);
    return keyword();
  }
}

/** Tính sẵn vector cho mọi bài đã duyệt và đoạn tài liệu công khai (gọi sau khi duyệt bài / tải tài liệu, chạy nền). */
export async function warmVectors() {
  const apiKey = embedKey();
  if (!apiKey) return;
  try {
    const articles = usableArticles(await articlesForAnna(), 'public');
    const passages = await publicPassages();
    await documentVectors(articles.map(articleText), apiKey, 2000);
    await documentVectors(passages.map(passageText), apiKey, 2000);
  } catch (e) {
    console.error('[anna-retrieve] warm failed', (e as Error)?.message);
  }
}
