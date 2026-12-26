/**
 * Trợ lý AI của trình soạn bài (chỉ máy chủ). Dùng nhà cung cấp Gemini đang có của website.
 *  - AI chỉ trả ĐỀ XUẤT; áp dụng hay không do người soạn bấm. Không có đường nào để AI tự lưu hay tự đăng.
 *  - Đầu ra được đọc lại bằng parseBlocks rồi ghi lại: không HTML, không ảnh lạ, liên kết chỉ tới trang có thật hoặc nguồn đã đọc.
 *  - Con số không có trong dữ liệu đầu vào được đưa vào danh sách cần kiểm chứng.
 *  - Không ghi khóa hay nội dung vào log.
 */
import type { Post, SiteData } from './content.ts';
import { CTA_KINDS, IMAGE_RATIOS, blockText, blocksOf, parseBlocks, plainBody, serializeBlocks, type ArticleBlock } from './article.ts';
import { HEALTH_TOPIC, MAIN_TOPICS, POST_KINDS, topicChoices, usedTags } from './blog-taxonomy.ts';
import { ARCHIVE_TOPIC } from './content-defaults.ts';
import { SEO_LIMITS, checkPost, fold, knownPaths, readBrief, seoWritingRules, slugOf, type Brief } from './post-check.ts';
import { POST_TEMPLATES } from './post-templates.ts';
import { FORMAT, RULES, SELF_CHECK, VOICE } from './post-voice.ts';
import { AI_OPS, type AiAngles, type AiBody, type AiChecks, type AiImageSpots, type AiMeta, type AiSeoFix, type AiOutline, type AiSource, type AiTask } from './post-ai-types.ts';
import { MAX_SPOTS, cleanImageSpots } from './post-image-slots.ts';
import { safeGet } from './safe-fetch.ts';

export class AiError extends Error { status: number; constructor(status: number, text: string) { super(text); this.status = status; } }
export const aiReady = () => !!process.env.GEMINI_API_KEY?.trim();

/* ---------------------------------------------------------------- Gọi Gemini */
const LITE = 'gemini-flash-lite-latest';
const MAIN = () => process.env.DANAVA_GEMINI_MODEL?.trim() || 'gemini-flash-latest';
type Schema = Record<string, unknown>;
const S = { type: 'STRING' }, L = (items: Schema): Schema => ({ type: 'ARRAY', items });
const O = (properties: Record<string, Schema>): Schema => ({ type: 'OBJECT', properties, required: Object.keys(properties) });

/** Thông báo dùng chung khi máy chủ chưa có khóa AI (không nêu tên biến môi trường). */
export const AI_OFF = 'Trợ lý AI chưa được bật. Bạn vẫn có thể tự viết hoặc dùng ChatGPT.';
export type GeminiImage = { mime: string; data: string };
export type GeminiCall = {
  prompt: string; schema: Schema; heavy: boolean; max: number; temperature?: number;
  /** Ảnh gửi kèm (base64, đã kiểm tra loại và kích thước ở lib/post-ai-source.ts) để AI đọc chữ trong ảnh */
  images?: GeminiImage[];
  /** false = không gửi giọng văn / định dạng khối chung (prompt tự mang khuôn riêng, ví dụ bài JSON) */
  system?: boolean;
  /** Thời gian chờ [model chính, model nhẹ] cho việc rất nặng (viết cả bài); mặc định theo heavy */
  ms?: [number, number];
  /** Câu trả lời bị cắt (MAX_TOKENS) thì thử model kế tiếp thay vì đọc dở */
  retryCut?: boolean;
  cutMessage?: string;
};

/**
 * Gọi Gemini bằng khóa và model của website. Khóa chỉ nằm ở header, không ghi khóa, prompt hay câu trả lời vào log.
 * Dùng chung Trợ lý AI và "Nhờ AI viết" (lib/post-facebook.ts).
 */
export async function gemini<T>(o: GeminiCall, signal: AbortSignal): Promise<T> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new AiError(503, AI_OFF);
  const parts: Record<string, unknown>[] = [{ text: o.prompt }, ...(o.images || []).map(i => ({ inlineData: { mimeType: i.mime, data: i.data } }))];
  const body = JSON.stringify({
    ...(o.system === false ? {} : { systemInstruction: { parts: [{ text: [VOICE, RULES, FORMAT, SELF_CHECK].join('\n\n') }] } }),
    contents: [{ role: 'user', parts }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: o.schema, temperature: o.temperature ?? 0.5, maxOutputTokens: o.max }
  });
  // Việc nặng: model chính trước (tối đa 25 giây) rồi chuyển model nhẹ. Việc nhỏ: model nhẹ trước.
  const tries = o.ms ? [{ model: MAIN(), ms: o.ms[0] }, { model: LITE, ms: o.ms[1] }]
    : o.heavy ? [{ model: MAIN(), ms: 25_000 }, { model: LITE, ms: 30_000 }] : [{ model: LITE, ms: 20_000 }, { model: MAIN(), ms: 30_000 }];
  let busy = false, cut = false;
  for (const t of tries) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${t.model}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body, signal: AbortSignal.any([signal, AbortSignal.timeout(t.ms)])
      });
      if (!r.ok) {
        console.error('[post-ai] gemini http', r.status);
        if (r.status === 400 || r.status === 401 || r.status === 403) throw new AiError(502, 'Khóa hoặc cấu hình AI trên máy chủ không được chấp nhận. Báo quản trị viên kiểm tra.');
        busy ||= r.status === 429 || r.status === 503;
        continue;
      }
      const v = await r.json() as { candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
      const c = v.candidates?.[0];
      cut = c?.finishReason === 'MAX_TOKENS';
      if (cut && o.retryCut) continue;
      return JSON.parse(c?.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join('') || '') as T;
    } catch (e) {
      if (e instanceof AiError) throw e;
      if (signal.aborted) throw new AiError(499, 'Đã hủy.');
      console.error('[post-ai] failed', (e as Error)?.name);
    }
  }
  throw new AiError(502, cut ? o.cutMessage || 'Phần trả lời quá dài. Thử viết từng phần thay vì cả bài.' : busy ? 'AI đang quá tải. Thử lại sau ít phút, bài của bạn không bị ảnh hưởng.' : 'AI chưa trả lời được. Thử lại, bài của bạn không bị ảnh hưởng.');
}

/* ------------------------------------------------------------- Làm sạch đầu ra */
const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const strs = (v: unknown, n: number, max = 400) => (Array.isArray(v) ? v.map(x => str(x, max)).filter(Boolean).slice(0, n) : []);
const bare = (s: string) => s.replace(/<\/?(du-lieu|nguon|bai|doan)>/gi, '');

/** Con số đáng kiểm tra: có đơn vị, phần trăm, hoặc từ 13 trở lên. Bỏ số thứ tự nhỏ ("3 bước"). */
export function strangeNumbers(out: string, input: string): string[] {
  const num = (s: string) => s.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.');
  const known = new Set((input.match(/\d+(?:[.,]\d+)*/g) || []).map(num));
  const found = new Map<string, string>();
  for (const m of out.matchAll(/(\d+(?:[.,]\d+)*)\s?(%|phần trăm|lần|tỷ|tỉ|triệu|nghìn|ngàn|đồng|vnđ|vnd|usd)?/gi)) {
    const n = num(m[1]);
    if (known.has(n) || (!m[2] && Number(n) <= 12)) continue;
    const a = Math.max(0, m.index - 40), z = Math.min(out.length, m.index + m[0].length + 40);
    if (!found.has(n)) found.set(n, out.slice(a, z).replace(/\s+/g, ' ').trim());
  }
  return [...found.values()].slice(0, 12);
}

/** Đầu ra AI → chữ khối an toàn + việc cần kiểm chứng. input: toàn bộ dữ liệu người dùng đưa vào (để đối chiếu). */
export function cleanBody(raw: unknown, input: string, allowed: (href: string) => boolean): AiBody {
  const checks: string[] = [];
  const seen = fold(input), has = (s: string) => fold(s).length > 0 && seen.includes(fold(s));
  const text = (typeof raw === 'string' ? raw : '').slice(0, 60_000).replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/(?<!!)\[((?:\\.|[^\\\]])+)\]\(([^()\s]*)\)/g, (m, t: string, h: string) => (allowed(h) ? m : t));
  const blocks = parseBlocks(text).flatMap((b): ArticleBlock[] => {
    if (b.t === 'images') return b.images.every(i => input.includes(i.src)) ? [b] : [];
    if (b.t === 'quote') {
      if (!has(blockText({ ...b, cite: '' }))) { checks.push(`AI định viết một trích dẫn không có trong dữ liệu, đã đổi thành đoạn thường: “${b.text.slice(0, 120)}”`); return [{ t: 'p', text: b.text }]; }
      return [{ ...b, url: allowed(b.url) ? b.url : '', cite: has(b.cite) ? b.cite : '' }];
    }
    if (b.t === 'cta') return [{ ...b, href: allowed(b.href) ? b.href : CTA_KINDS[b.kind].href }];
    return [b];
  });
  const body = serializeBlocks(blocks);
  for (const x of strangeNumbers(plainBody({ body, format: 2 }), input)) checks.push(`Con số chưa có trong dữ liệu bạn cung cấp: “…${x}…”`);
  for (const m of body.matchAll(/\[cần [^\]]+\]/gi)) checks.push(`Cần bổ sung: ${m[0].slice(1, -1)}`);
  return { body, checks: [...new Set(checks)].slice(0, 20) };
}

/* -------------------------------------------------------------------- Đầu vào */
export type AiInput = { task: AiTask; post: Post; brief: Brief; op?: string; passage?: string; before?: string; heading?: string; url?: string };
const MAX_PASSAGE = 8000;

const briefText = (b: Brief, p: Post, d: SiteData) => {
  const row = (k: string, v: string) => (v.trim() ? `${k}: ${v.trim()}` : '');
  const topic = (d.topics || []).find(t => t.id === p.topicId);
  return bare([
    row('Danh mục', topic?.name || ''), row('Loại nội dung', p.kind ? POST_KINDS[p.kind] : ''), row('Dạng bài', POST_TEMPLATES.find(t => t.id === b.template)?.name || ''),
    row('Chủ đề', b.topic), row('Độc giả', b.audience), row('Mục tiêu', b.goal), row('Từ khóa chính', b.keyword), row('Từ khóa phụ', b.keywords),
    row('Nhu cầu tìm kiếm', b.intent), row('Vấn đề của độc giả', b.problem), row('Góc viết đã chọn', b.angle), row('Tiêu đề', p.title === 'Bài viết mới' ? '' : p.title),
    row('Giọng văn mong muốn', b.tone), row('Kêu gọi hành động mong muốn', b.cta), row('Dữ liệu thật và ghi chú', b.facts)
  ].filter(Boolean).join('\n')).slice(0, 12_000);
};
const sourceText = (b: Brief) => b.sources.filter(s => s.readAt && s.excerpt).slice(0, 6).map(s => `<nguon>\nĐịa chỉ: ${s.url}\nTiêu đề: ${bare(s.title)}\n${bare(s.excerpt || '').slice(0, 5000)}\n</nguon>`).join('\n');

/** Trang công khai được phép liên kết tới, kèm nhãn để AI chọn đúng ngữ cảnh. */
export function linkChoices(d: SiteData, skipSlug: string): { path: string; label: string }[] {
  const known = knownPaths(d), out = [{ path: '/giai-phap/', label: 'Tất cả giải pháp' }, { path: '/du-an/', label: 'Dự án đã làm' }, { path: '/lien-he/', label: 'Liên hệ tư vấn' }];
  for (const s of d.services) out.push({ path: `/giai-phap/${s.slug}/`, label: `Giải pháp: ${s.title}` });
  for (const p of d.posts) if (p.published && !p.archived && !p.noindex && p.slug !== skipSlug) out.push({ path: `/blogs/${p.slug}/`, label: `Bài: ${p.title}` });
  return out.filter(x => known.get(x.path) !== false).slice(0, 80);
}

/* ------------------------------------------------------------------- Đọc nguồn */
export async function readSource(url: string): Promise<AiSource> {
  if (!/^https?:\/\/[^\s]{4,480}$/i.test(url)) throw new AiError(400, 'Địa chỉ nguồn phải bắt đầu bằng https://');
  const r = await safeGet(url, 'text/html,application/xhtml+xml;q=0.9,text/plain;q=0.8', true);
  if (!r) throw new AiError(422, 'Không mở được trang này (trang chặn truy cập tự động, không tồn tại hoặc không công khai). Bạn có thể dán nội dung cần dùng vào ô Dữ liệu thật.');
  if (!/^(text\/html|application\/xhtml\+xml|text\/plain)$/.test(r.type)) throw new AiError(422, 'Hiện chỉ đọc được trang web dạng chữ, chưa đọc được PDF hay ảnh.');
  const html = new TextDecoder('utf-8').decode(r.body);
  const ent = (s: string) => s.replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => { try { return String.fromCodePoint(Number(n)); } catch { return ' '; } }).replace(/&quot;/g, '"').replace(/&#x27;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const title = r.type === 'text/plain' ? '' : ent((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] || '').replace(/\s+/g, ' ').trim()).slice(0, 200);
  const main = /<article[\s\S]*?<\/article>/i.exec(html)?.[0] || /<main[\s\S]*?<\/main>/i.exec(html)?.[0] || html;
  const excerpt = ent(main.replace(/<(script|style|noscript|svg|nav|header|footer|form|iframe|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<\/(p|div|li|h[1-6]|tr|section)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' '))
    .split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n').slice(0, 5000);
  if (excerpt.length < 80) throw new AiError(422, 'Trang mở được nhưng không có phần chữ để đọc (có thể trang dựng bằng JavaScript). Dán nội dung cần dùng vào ô Dữ liệu thật.');
  return { url: r.url.href, title: title || r.url.hostname, excerpt, readAt: Date.now() };
}

/* ------------------------------------------------------------------- Thực hiện */
const OP_PROMPT: Record<string, string> = {
  ro: 'Viết lại cho rõ và dễ đọc hơn. Giữ nguyên ý, con số, tên riêng, liên kết và kiểu khối. Không thêm ý mới.',
  gon: 'Rút gọn còn khoảng một nửa. Giữ ý chính, con số, tên riêng và liên kết.',
  'mo-rong': 'Mở rộng thêm 1–3 đoạn: giải thích cách làm hoặc lý do, dựa trên dữ liệu và nguồn đã có. Chỗ thiếu dữ liệu ghi [cần …]. Giữ lại ý gốc.',
  checklist: 'Chuyển nội dung thành một checklist, mỗi dòng "- [ ] " là một việc làm được và kiểm tra được. Không thêm việc không có trong đoạn.',
  bang: 'Chuyển nội dung thành một bảng có dòng tiêu đề cột. Ô không có thông tin để trống. Không thêm dữ liệu mới.',
  'vi-du': 'Viết MỘT ví dụ ngắn (2–4 câu) giúp hiểu đoạn này, thuộc phòng Gym, Yoga, Pilates hoặc Spa. Nếu dữ liệu không có ví dụ thật, mở đầu bằng "Ví dụ giả định:". Trả về đoạn văn thường.',
  'cau-hoi': 'Nêu 3 câu hỏi người đọc có thể hỏi tiếp sau đoạn này, trong một khung ":::hoi-dap". Trả lời ngắn dựa trên bài và dữ liệu; không đủ dữ liệu thì ghi [cần …].',
  cta: 'Viết một khung kêu gọi hành động hợp với đoạn này, chọn một trong cta-tu-van, cta-giai-phap, cta-demo. Câu mời cụ thể, không thúc ép. link lấy trong danh sách được phép.',
  nguon: 'Chỉ ra những câu nêu số liệu, so sánh, khẳng định về sức khỏe, pháp lý, hiệu quả hoặc lời người khác mà chưa có nguồn. Mỗi mục: trích ngắn câu đó và cần loại nguồn gì. Không có thì trả danh sách rỗng.'
};

export async function runAi(i: AiInput, d: SiteData, signal: AbortSignal): Promise<AiAngles | AiOutline | AiBody | AiMeta | AiChecks | AiSource | AiImageSpots | AiSeoFix> {
  if (i.task === 'nguon') return readSource(i.url || '');
  if (!aiReady()) throw new AiError(503, AI_OFF);
  const { post, brief } = i, info = briefText(brief, post, d), sources = sourceText(brief), article = bare(plainBody(post)).slice(0, 30_000);
  const passage = bare(i.passage || '').slice(0, MAX_PASSAGE);
  const data = `<du-lieu>\n${info || '(chưa có)'}\n</du-lieu>\n${sources || 'Chưa có nguồn nào được đọc.'}`;
  const choices = linkChoices(d, post.slug), paths = new Set(choices.map(c => c.path));
  const input = [info, sources, post.title, post.excerpt || '', post.body, i.passage || ''].join('\n');
  const allowed = (h: string) => !!h && (paths.has(h.split(/[?#]/)[0].replace(/\/?$/, '/')) || brief.sources.some(s => s.url === h) || input.includes(`(${h})`));
  const linkList = `<lien-ket-duoc-phep>\n${choices.map(c => `${c.path} — ${c.label}`).join('\n')}\n</lien-ket-duoc-phep>`;
  const health = post.topicId === HEALTH_TOPIC ? '\nBài thuộc nhóm Sức khỏe & Wellness: áp dụng chặt quy tắc 9.' : '';
  const seoRules = seoWritingRules(brief, d);
  if (!['seo', 'kiem-chung', 'sua', 'cho-anh', 'sua-seo'].includes(i.task) && info.length < 10) throw new AiError(400, 'Điền ít nhất chủ đề bài trước khi nhờ AI.');

  switch (i.task) {
    case 'goc': {
      const r = await gemini<{ angles?: unknown[] }>({
        heavy: false, max: 4000, temperature: 0.9, schema: O({ angles: L(O({ angle: S, adds: S, titles: L(S) })) }),
        prompt: `${data}\n\nCác bài đã có trên website (tránh viết trùng):\n${d.posts.filter(p => p.published).map(p => `- ${p.title}`).join('\n').slice(0, 4000)}\n\nĐề xuất 3 góc viết khác nhau cho bài này.${health}\n- angle: một câu nêu góc nhìn.\n- adds: một câu nói bài theo góc này cho người đọc biết thêm điều gì so với bài chung chung về cùng chủ đề. Không nêu được thì đừng đề xuất góc đó.\n- titles: 3 tiêu đề dưới 65 ký tự, nói đúng nội dung, không giật tít, không hứa con số chưa có trong dữ liệu.`
      }, signal);
      const angles = (Array.isArray(r.angles) ? r.angles : []).map(a => a as Record<string, unknown>).map(a => ({ angle: str(a.angle, 400), adds: str(a.adds, 400), titles: strs(a.titles, 4, 140) })).filter(a => a.angle && a.titles.length).slice(0, 4);
      if (!angles.length) throw new AiError(502, 'AI chưa đưa ra được góc viết dùng được. Bổ sung chủ đề, độc giả rồi thử lại.');
      return { angles };
    }
    case 'dan-y': {
      const t = POST_TEMPLATES.find(x => x.id === brief.template);
      const r = await gemini<Record<string, unknown>>({
        heavy: true, max: 5000, schema: O({ gain: S, outline: L(O({ level: { type: 'INTEGER' }, title: S, points: L(S) })), missing: L(S) }),
        prompt: `${data}\n\nLập dàn ý cho bài viết.${health}${t ? `\nTheo khung “${t.name}”: ${t.blocks.filter(b => b.t === 'h').map(b => b.t === 'h' && b.text).join(' / ')}.` : ''}\n- gain: một câu nói bài này giúp người đọc làm được gì.\n- outline: 4–8 phần. level 2 cho phần chính, 3 cho ý con. title là đề mục cụ thể, không đánh số kiểu "1.". points: 1–4 gạch đầu dòng ngắn nói phần đó sẽ viết gì, dựa trên dữ liệu.\n- missing: dữ liệu, ví dụ hoặc nguồn còn thiếu mà người viết cần bổ sung.`
      }, signal);
      const outline = (Array.isArray(r.outline) ? r.outline : []).map(x => x as Record<string, unknown>).filter(x => str(x.title)).slice(0, 20)
        .map(x => [`${x.level === 3 ? '###' : '##'} ${str(x.title, 200)}`, ...strs(x.points, 6, 300).map(p => `- ${p}`)].join('\n')).join('\n\n');
      if (!outline) throw new AiError(502, 'AI chưa lập được dàn ý. Thử lại.');
      return { gain: str(r.gain, 400), outline, missing: strs(r.missing, 10) };
    }
    case 'viet-phan': case 'viet-bai': {
      const one = i.task === 'viet-phan';
      if (!brief.outline.trim()) throw new AiError(400, 'Cần có dàn ý trước khi viết.');
      const r = await gemini<Record<string, unknown>>({
        heavy: true, max: one ? 5000 : 14_000, schema: O({ body: S, checks: L(S) }),
        prompt: `${data}\n\nDàn ý:\n<du-lieu>\n${bare(brief.outline).slice(0, 8000)}\n</du-lieu>\n${linkList}\n${one ? `\nPhần bài đã viết (để nối mạch, không viết lại):\n<bai>\n${article.slice(-6000) || '(chưa có)'}\n</bai>\n\nViết DUY NHẤT phần có đề mục: “${bare(i.heading || '').slice(0, 250)}”. Bắt đầu bằng dòng đề mục đó.` : '\nViết bản nháp cả bài theo dàn ý, có đoạn mở đầu trước đề mục đầu tiên. Không viết lại tiêu đề bài.'}${health}\n\n${seoRules}\n\n- body: nội dung theo định dạng khối.\n- checks: những câu trong bài bạn vừa viết mà người biên tập cần xác minh (trích ngắn và nói cần kiểm tra gì).`
      }, signal);
      const out = cleanBody(r.body, input + brief.outline, allowed);
      if (!out.body) throw new AiError(502, 'AI trả về nội dung rỗng. Thử lại.');
      return { body: out.body, checks: [...new Set([...out.checks, ...strs(r.checks, 12)])].slice(0, 20) };
    }
    case 'seo': {
      if (article.trim().length < 80) throw new AiError(400, 'Bài cần có nội dung trước khi gợi ý tóm tắt và SEO.');
      const tags = [...new Set([...MAIN_TOPICS.flatMap(t => t.tags), ...usedTags(d)])].slice(0, 80);
      const topics = topicChoices(d, post.topicId).filter(t => t.id !== ARCHIVE_TOPIC);
      const r = await gemini<Record<string, unknown>>({
        heavy: false, max: 2500, schema: O({ title: S, topicId: S, excerpt: S, seoTitle: S, seoDescription: S, tags: L(S), links: L(O({ path: S, anchor: S, why: S })) }),
        prompt: `${data}\n<bai>\nTiêu đề: ${bare(post.title) || '(chưa có)'}\n${article}\n</bai>\n${linkList}\n\n${seoRules}\n\nDựa đúng vào bài trên:\n- title: tiêu đề bài dưới 70 ký tự, nói đúng nội dung, không giật tít.\n- topicId: mã danh mục hợp nhất, chép đúng một mã trong danh sách: ${topics.map(t => `${t.id} (${t.name})`).join('; ')}.\n- excerpt: tóm tắt 1–2 câu, dưới 220 ký tự.\n- seoTitle: dưới ${SEO_LIMITS.titleIdeal} ký tự.\n- seoDescription: dưới ${SEO_LIMITS.descIdeal} ký tự, nói bài trả lời điều gì.\n- tags: 2–4 thẻ, ưu tiên chọn trong danh sách: ${tags.join(', ')}.\n- links: 0–4 trang trong danh sách được phép thật sự giúp người đọc bài này. path chép đúng địa chỉ, anchor là cụm chữ CÓ SẴN NGUYÊN VĂN trong bài nên gắn liên kết, why là lý do ngắn. Không có trang hợp thì trả rỗng.`
      }, signal);
      const links = (Array.isArray(r.links) ? r.links : []).map(x => x as Record<string, unknown>).map(x => ({ path: str(x.path, 300), anchor: str(x.anchor, 200), why: str(x.why, 300) }))
        .filter(x => paths.has(x.path)).map(x => ({ ...x, label: choices.find(c => c.path === x.path)!.label })).slice(0, 5);
      const topicId = str(r.topicId, 100);
      const meta: AiMeta = { title: str(r.title, 140), topicId: topics.some(t => t.id === topicId) ? topicId : '', excerpt: str(r.excerpt, 400), seoTitle: str(r.seoTitle, 120), seoDescription: str(r.seoDescription, 300), tags: strs(r.tags, 4, 60).map(t => tags.find(k => fold(k) === fold(t)) || t), links };
      // Con số lạ trong phần tóm tắt: bỏ trường đó thay vì đề xuất điều chưa kiểm chứng
      for (const k of ['title', 'excerpt', 'seoTitle', 'seoDescription'] as const) if (strangeNumbers(meta[k], input).length) meta[k] = '';
      return meta;
    }
    case 'kiem-chung': {
      if (article.trim().length < 80) throw new AiError(400, 'Bài chưa có nội dung để kiểm tra.');
      const r = await gemini<Record<string, unknown>>({
        heavy: false, max: 3000, temperature: 0.2, schema: O({ checks: L(S) }),
        prompt: `${data}\n<bai>\n${article}\n</bai>\n\nLiệt kê tối đa 12 khẳng định trong bài cần con người kiểm chứng trước khi đăng: số liệu, ngày tháng, tên riêng, giá, so sánh hơn kém, sức khỏe, pháp lý, hiệu quả, lời người khác. Mỗi mục một câu: trích ngắn khẳng định và nói cần đối chiếu với gì. Điều đã có trong dữ liệu hoặc nguồn ở trên thì ghi rõ "đối chiếu với nguồn đã đọc". Không kết luận đúng hay sai.`
      }, signal);
      return { checks: strs(r.checks, 12, 500) };
    }
    case 'cho-anh': {
      // Chỉ đọc nội dung bài; AI không đổi tiêu đề, không đụng ảnh có sẵn. Gợi ý trỏ tới đề mục không có thật bị bỏ ở cleanImageSpots.
      const blocks = blocksOf(post), heads = blocks.filter(b => b.t === 'h');
      if (!heads.length) throw new AiError(400, 'Bài cần có ít nhất một đề mục (H2/H3) để gợi ý chỗ đặt ảnh.');
      const outline = blocks.map((b, n) => {
        if (b.t === 'h') return `${b.level === 2 ? '##' : '###'} ${bare(b.text).replace(/\s+/g, ' ').trim()}`;
        if (b.t === 'images') return b.images.length ? '[ĐÃ CÓ ẢNH]' : `[ĐÃ CÓ CHỖ ĐẶT ẢNH: ${bare(b.hint || '')}]`;
        const t = bare(blockText(b)).replace(/\s+/g, ' ').trim();
        return t ? `${n === 0 && b.t === 'p' ? '(Đoạn mở đầu) ' : ''}${t.slice(0, 300)}` : '';
      }).filter(Boolean).join('\n').slice(0, 20_000);
      const r = await gemini<Record<string, unknown>>({
        heavy: false, max: 2500, temperature: 0.4, schema: O({ spots: L({ ...O({ afterHeading: S, hint: S, ratio: { type: 'STRING', enum: Object.keys(IMAGE_RATIOS) } }), required: ['afterHeading', 'hint'] }) }),
        prompt: `<bai>\nTiêu đề: ${bare(post.title) || '(chưa có)'}\n${outline}\n</bai>\n\nĐề xuất tối đa ${MAX_SPOTS} chỗ nên đặt ảnh để bài sinh động, dễ theo dõi hơn.${health}\n- afterHeading: chép NGUYÊN VĂN chữ của một đề mục (dòng bắt đầu bằng ## hoặc ###, bỏ dấu #) — ảnh sẽ đặt ngay dưới đề mục đó. Ghi chuỗi rỗng nếu muốn đặt ảnh sau đoạn mở đầu. Mỗi đề mục tối đa một gợi ý. Bỏ qua phần đã có [ĐÃ CÓ ẢNH] hoặc [ĐÃ CÓ CHỖ ĐẶT ẢNH].\n- hint: dưới 150 ký tự, mô tả ảnh người viết nên chụp hoặc chọn: cảnh gì, ai hoặc cái gì trong ảnh, góc chụp, hoặc chụp màn hình thao tác nào. Ví dụ: "Ảnh minh họa bước 1 — chụp màn hình thao tác tạo gói tập". Không ghi đường dẫn hay tên tệp, không nêu số liệu, tên khách hàng, kết quả hay điều không có trong bài.\n- ratio: khung ảnh hợp với nội dung: 16:9 cho ảnh cảnh rộng, ảnh mở bài, ảnh chụp màn hình máy tính; 4:3 cho sơ đồ, ảnh thao tác cận cảnh; 3:4 cho chân dung người hoặc màn hình điện thoại; 1:1 cho ảnh sản phẩm, logo.\nChỉ đề xuất chỗ ảnh thật sự giúp người đọc hiểu; ít hơn ${MAX_SPOTS} cũng được.`
      }, signal);
      const spots = cleanImageSpots(r, blocks, hint => strangeNumbers(hint, input).length > 0);
      return { spots };
    }
    case 'sua-seo': {
      // Đề xuất sửa theo đúng các gợi ý của tab SEO (máy chủ tự chạy lại checkPost, không tin danh sách từ trình duyệt).
      if (article.trim().length < 80) throw new AiError(400, 'Bài cần có nội dung trước khi nhờ AI sửa theo gợi ý SEO.');
      const findings = checkPost(post, d, brief).map(f => f.text);
      if (!findings.length) return { findings, seoTitle: '', seoDescription: '', excerpt: '', slug: '', fixes: [] };
      const blocks = blocksOf(post);
      const list = blocks.map((b, n) => (b.t === 'p' || b.t === 'h' ? `[${n}] (${b.t === 'h' ? `đề mục H${b.level}` : 'đoạn'}) ${bare(b.text).replace(/\s+/g, ' ').slice(0, 600)}` : `[${n}] (${b.t === 'images' ? 'ảnh' : 'khối khác'}, không sửa)`)).join('\n').slice(0, 24_000);
      const r = await gemini<Record<string, unknown>>({
        heavy: false, max: 4000, temperature: 0.3, schema: O({ seoTitle: S, seoDescription: S, excerpt: S, slug: S, fixes: L(O({ block: { type: 'INTEGER' }, text: S, why: S })) }),
        prompt: `${data}\n<bai>\nTiêu đề: ${bare(post.title) || '(chưa có)'}\nTiêu đề tìm kiếm hiện tại: ${bare(post.seoTitle || '') || '(trống)'}\nMô tả tìm kiếm hiện tại: ${bare(post.seoDescription || '') || '(trống)'}\nTóm tắt hiện tại: ${bare(post.excerpt || '') || '(trống)'}\nĐường dẫn hiện tại: ${post.slug}\n${list}\n</bai>\n${linkList}\n\nCác gợi ý SEO trình soạn vừa đưa ra:\n${findings.map(f => `- ${bare(f)}`).join('\n')}\n\n${seoRules}${health}\n\nĐề xuất cách sửa ĐÚNG các gợi ý trên, giữ nguyên ý và dữ kiện của bài. Không thêm số liệu, tên, kết quả hay lời trích mới. Gợi ý nào cần dữ liệu thật (ảnh bìa, nguồn, câu trả lời hỏi đáp, nội dung còn thiếu) thì bỏ qua, người viết tự làm.\n- seoTitle, seoDescription, excerpt, slug: chỉ điền khi gợi ý liên quan tới trường đó, còn lại để chuỗi rỗng. slug: chữ thường không dấu nối bằng gạch ngang.\n- fixes: tối đa 8 khối cần sửa chữ. block là số trong ngoặc vuông, CHỈ khối (đoạn) hoặc (đề mục). text là toàn bộ chữ mới của khối đó (đề mục: một dòng, không có dấu #; đoạn: có thể có **đậm** và [liên kết](/duong-dan/) trong danh sách được phép). why: gợi ý SEO nào được sửa.`
      }, signal);
      const fixes: AiSeoFix['fixes'] = [];
      for (const v of (Array.isArray(r.fixes) ? r.fixes : []).slice(0, 20)) {
        const x = v as Record<string, unknown>, n = typeof x.block === 'number' ? x.block : -1, b = blocks[n];
        if (!b || (b.t !== 'p' && b.t !== 'h') || fixes.some(f => f.block === n)) continue;
        let text = '';
        if (b.t === 'h') text = str(x.text, 200).replace(/^#+\s*/, '');
        else { const c = parseBlocks(cleanBody(typeof x.text === 'string' ? x.text : '', input, allowed).body); text = c.length === 1 && c[0].t === 'p' ? c[0].text : ''; }
        if (!text || text === b.text || strangeNumbers(text, input).length) continue;
        fixes.push({ block: n, kind: b.t, before: b.text, text, why: str(x.why, 300) });
        if (fixes.length >= 8) break;
      }
      const meta = { seoTitle: str(r.seoTitle, SEO_LIMITS.title), seoDescription: str(r.seoDescription, SEO_LIMITS.desc), excerpt: str(r.excerpt, 400) };
      for (const k of ['seoTitle', 'seoDescription', 'excerpt'] as const) if (strangeNumbers(meta[k], input).length || meta[k] === (post[k] || '')) meta[k] = '';
      const slug = slugOf(str(r.slug, 120));
      return { findings, ...meta, slug: slug && slug !== post.slug && !d.posts.some(o => o.id !== post.id && o.slug === slug) ? slug : '', fixes };
    }
    case 'sua': {
      const op = AI_OPS.find(o => o.id === i.op);
      if (!op || !passage.trim()) throw new AiError(400, 'Chọn một đoạn có chữ trước khi nhờ AI.');
      const head = `${data}\n\nNgữ cảnh: bài “${bare(post.title)}”. Phần ngay trước:\n<bai>\n${bare(i.before || '').slice(-1500) || '(đầu bài)'}\n</bai>\n<doan>\n${passage}\n</doan>\n${op.id === 'cta' || op.id === 'mo-rong' ? linkList : ''}\n\nCHỈ làm việc với nội dung trong <doan>. ${OP_PROMPT[op.id]}${health}`;
      if (op.id === 'nguon') { const r = await gemini<Record<string, unknown>>({ heavy: false, max: 2500, temperature: 0.2, schema: O({ checks: L(S) }), prompt: head }, signal); return { checks: strs(r.checks, 12, 500) }; }
      const r = await gemini<Record<string, unknown>>({ heavy: false, max: 5000, schema: O({ body: S }), prompt: `${head}\n- body: kết quả theo định dạng khối.` }, signal);
      const out = cleanBody(r.body, input, allowed);
      if (!out.body) throw new AiError(502, 'AI trả về nội dung rỗng. Thử lại.');
      return out;
    }
  }
}

const TASKS: AiTask[] = ['goc', 'dan-y', 'viet-phan', 'viet-bai', 'seo', 'kiem-chung', 'sua', 'nguon', 'cho-anh', 'sua-seo'];
/** Kiểm tra yêu cầu từ trình duyệt. Chuỗi = câu báo lỗi. */
export function readAiInput(v: unknown, clean: (p: unknown) => Post | null): AiInput | string {
  if (!v || typeof v !== 'object') return 'Không đọc được yêu cầu.';
  const x = v as Record<string, unknown>, post = clean(x.post), s = (k: string, max: number) => (typeof x[k] === 'string' ? (x[k] as string).slice(0, max) : '');
  if (!TASKS.includes(x.task as AiTask) || !post) return 'Yêu cầu không hợp lệ.';
  if (typeof x.passage === 'string' && x.passage.length > MAX_PASSAGE) return 'Đoạn chọn quá dài. Chọn phần ngắn hơn.';
  return { task: x.task as AiTask, post, brief: readBrief(x.brief), op: s('op', 30), passage: s('passage', MAX_PASSAGE), before: s('before', 4000), heading: s('heading', 250), url: s('url', 500) };
}
