import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { serializeBlocks } from '@/lib/article';
import { topicChoices, usedTags } from '@/lib/blog-taxonomy';
import type { Post } from '@/lib/content';
import { ARCHIVE_TOPIC } from '@/lib/content-defaults';
import { getWorkingContent } from '@/lib/database';
import { strangeNumbers } from '@/lib/post-ai';
import { checkPost, emptyBrief, seoWritingRules, slugOf } from '@/lib/post-check';
import { FbAiError, askFacebookArticle, facebookArticlePrompt, fetchFacebookPost, parseFacebookUrl, validateFacebookArticle } from '@/lib/post-facebook';
import { cleanPost } from '@/lib/posts-db';
import { allowAction } from '@/lib/rate-limit';

/**
 * Tạo bài từ link Facebook. POST { url?, text?, keyword?, post? } → bản đề xuất (không lưu, không đăng gì).
 *  - Có text (người viết dán chữ bài) → không đọc Facebook. Chỉ có url → đọc thẻ Open Graph công khai;
 *    Facebook chặn (màn đăng nhập) → { ok:false, needText:true } để người viết dán chữ.
 *  - post (bài đang soạn, tùy chọn) chỉ dùng để chấm SEO bản dự kiến bằng checkPost.
 *  - Không ghi link, nội dung hay khóa vào log.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 90;
const json = (v: unknown, status = 200) => NextResponse.json(v, { status, headers: { 'Cache-Control': 'no-store' } });
const MAX = 400_000, MAX_TEXT = 12_000;
const BLOCKED = 'Facebook không cho đọc bài này từ máy chủ. Hãy copy nội dung bài và dán vào ô bên dưới.';
const running = new Set<string>();

export async function POST(req: Request) {
  const user = await requirePermission(req, 'content.draft', true);
  if (user instanceof Response) return user;
  if (Number(req.headers.get('content-length') || 0) > MAX) return json({ ok: false, error: 'Nội dung gửi lên quá dài.' }, 413);
  let x: Record<string, unknown>, raw = '';
  try {
    raw = await req.text();
    if (raw.length > MAX) return json({ ok: false, error: 'Nội dung gửi lên quá dài.' }, 413);
    const v = JSON.parse(raw);
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('shape');
    x = v as Record<string, unknown>;
  } catch { return json({ ok: false, error: 'Không đọc được yêu cầu.' }, 400); }

  const pasted = typeof x.text === 'string' ? x.text.replace(/\r\n?/g, '\n').trim() : '';
  if (pasted.length > MAX_TEXT) return json({ ok: false, error: `Nội dung dán vào quá dài (tối đa ${MAX_TEXT.toLocaleString('vi-VN')} ký tự).` }, 400);
  const urlIn = typeof x.url === 'string' ? x.url.trim() : '';
  let sourceUrl = '';
  if (urlIn) {
    const u = parseFacebookUrl(urlIn);
    if (!u.ok) { if (!pasted) return json({ ok: false, error: u.error }, 400); }
    else sourceUrl = u.url;
  }
  if (!pasted && !sourceUrl) return json({ ok: false, error: 'Hãy dán link bài Facebook hoặc nội dung bài.' }, 400);
  if (pasted && pasted.length < 40) return json({ ok: false, error: 'Nội dung dán vào quá ngắn để viết thành bài. Hãy chép toàn bộ chữ của bài Facebook.' }, 400);
  if (!process.env.GEMINI_API_KEY?.trim()) return json({ ok: false, error: 'Trợ lý AI chưa được cấu hình trên máy chủ nên chưa tạo bài tự động được. Bạn vẫn có thể dùng “Viết bài bằng ChatGPT”.' }, 503);

  const key = createHash('sha1').update(`${user.id}|${raw}`).digest('hex');
  if (running.has(key)) return json({ ok: false, error: 'Yêu cầu này đang được xử lý.' }, 409);
  running.add(key);
  try {
    if (!(await allowAction(req, 'post-import', { minute: 4, day: 60, siteDay: 200 }))) return json({ ok: false, error: 'Đã dùng hết lượt tạo bài trong lúc này. Thử lại sau ít phút.' }, 429);
    let text = pasted, fbTitle = '';
    if (!text) {
      const r = await fetchFacebookPost(sourceUrl, req.signal);
      if (!r.ok) return json({ ok: false, needText: true, message: BLOCKED });
      text = r.text; fbTitle = r.title;
    }
    const d = (await getWorkingContent()).data;
    const current = x.post ? cleanPost(x.post) : null;
    const topics = topicChoices(d, current?.topicId).filter(t => t.id !== ARCHIVE_TOPIC);
    const wanted = typeof x.keyword === 'string' ? x.keyword.trim().slice(0, 120) : '';
    const prompt = facebookArticlePrompt(text, { topics, tags: usedTags(d), title: fbTitle, seoRules: seoWritingRules({ keyword: wanted, keywords: '' }, d) });
    const out = validateFacebookArticle(await askFacebookArticle(prompt, req.signal), { topics, sourceText: `${fbTitle}\n${text}`, sourceUrl, odd: strangeNumbers });
    if (!out.ok) return json({ ok: false, error: out.error }, 502);
    const a = out.article;

    // Chấm SEO bản dự kiến (thay toàn bộ nội dung, ô đã điền giữ nguyên) bằng đúng trình kiểm tra của tab SEO
    const base: Post = current || { id: 'nhap-tu-facebook', slug: '', title: '', category: '', date: new Date().toISOString().slice(0, 10), body: '', published: false };
    const fill = (v: string | undefined, nv: string) => (v?.trim() ? v : nv);
    const title = base.title === 'Bài viết mới' ? a.title : fill(base.title, a.title);
    const draft: Post = {
      ...base, format: 2, body: serializeBlocks(a.blocks), title,
      excerpt: fill(base.excerpt, a.excerpt), seoTitle: fill(base.seoTitle, a.seoTitle), seoDescription: fill(base.seoDescription, a.seoDescription),
      topicId: fill(base.topicId, a.topicId), tags: [...new Set([...(base.tags || []), ...a.tags])].slice(0, 20),
      slug: !base.slug || /^bai-viet-[0-9a-f]{6,}$/.test(base.slug) ? slugOf(title) || base.slug : base.slug
    };
    const findings = checkPost(draft, d, { ...emptyBrief(), keyword: wanted || a.keyword }).map(f => ({ level: f.level, text: f.text }));

    return json({
      ok: true, title: a.title, excerpt: a.excerpt, seoTitle: a.seoTitle, seoDescription: a.seoDescription, keyword: a.keyword, tags: a.tags, topicId: a.topicId,
      blocks: a.blocks, checks: a.checks, findings, sourceUrl, sourceName: sourceUrl ? 'Facebook' : ''
    });
  } catch (e) {
    if (e instanceof FbAiError) return json({ ok: false, error: e.message }, e.status === 499 ? 408 : e.status);
    console.error('[post-import] route', (e as Error)?.name);
    return json({ ok: false, error: 'Không tạo được bài. Bài của bạn không bị ảnh hưởng, hãy thử lại.' }, 500);
  } finally { running.delete(key); }
}
