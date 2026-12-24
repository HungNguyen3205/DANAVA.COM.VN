/* Gọi Claude cho ANNA. CHỈ import từ route handler / server component: có khóa API. */
import Anthropic from '@anthropic-ai/sdk';
import type { SiteData } from './content';
import { block } from './blocks';
import { buildCoreKnowledge, buildKnowledge, buildSystem, knowledgeChunks, type SiteChunk } from './anna-knowledge';
import { allowedFacts, CheckedStream } from './anna-guard';
import { signTurn, signingKey, trustedHistory, type SignedTurn } from './anna-chat';
import { ANNA_LIMITS, type AnnaErrorCode, type AnnaEvent } from './anna-shared';
import { articlesForPrompt } from './anna-kb';
import { retrieve } from './anna-retrieve';
import { MarkerFilter } from './anna-gaps';
import { recordGap } from './anna-gaps-db';
import { HANDOFF_MARK } from './anna-handoff';
import { NO_WEBINAR, webinarKnowledge } from './anna-webinar';

const DEFAULT_MODEL = 'claude-opus-5-5';
/** Gồm cả phần suy nghĩ. Chủ động đặt thấp để chặn chi phí: câu trả lời của ANNA ngắn. */
const MAX_TOKENS = 4000;
const TOTAL_TIMEOUT_MS = 60_000;

const BLOCKED = 'Mình chưa xác minh được một thông tin trong câu trả lời (ví dụ mức giá hoặc ưu đãi) nên không hiển thị để tránh sai lệch. Bạn xem mục **Báo giá nhanh** hoặc [gửi yêu cầu](/lien-he/) để nhân viên DANAVA xác nhận giúp bạn nhé.';
const REFUSED = 'Mình không hỗ trợ được yêu cầu này. Nếu bạn cần tư vấn về giải pháp của DANAVA, hãy mô tả nhu cầu hoặc [liên hệ đội ngũ DANAVA](/lien-he/).';
const CUT = '\n\nCâu trả lời đã bị cắt do quá dài. Bạn hãy hỏi hẹp hơn hoặc [liên hệ DANAVA](/lien-he/).';

export const annaApiKey = () => process.env.GEMINI_API_KEY?.trim() || process.env.ANTHROPIC_API_KEY?.trim() || '';

let cached: { key: string; client: Anthropic } | undefined;
function clientFor(apiKey: string) {
  if (cached?.key !== apiKey) {
    // authToken: null → không vô tình dùng thông tin đăng nhập khác có trên máy chủ
    cached = { key: apiKey, client: new Anthropic({ apiKey, authToken: null, timeout: 30_000, maxRetries: 1, logLevel: 'off' }) };
  }
  return cached.client;
}

function errorCode(error: unknown): AnnaErrorCode {
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError || error instanceof Anthropic.NotFoundError) return 'unavailable';
  if (error instanceof Anthropic.RateLimitError) return 'busy';
  if (error instanceof Anthropic.APIConnectionError) return 'failed';
  if (error instanceof Anthropic.APIError) return error.status && error.status >= 500 ? 'busy' : 'failed';
  return 'failed';
}

type Input = { data: SiteData; apiKey: string; message: string; history: SignedTurn[]; signal: AbortSignal; /** Câu hỏi thử trong trang quản trị: không ghi vào hộp câu hỏi chưa có bài */ test?: boolean };

/**
 * Tài liệu liên quan tới câu hỏi, kèm câu hỏi trước đó để hiểu câu nối tiếp ("thế gói đó bao nhiêu?"):
 *  1. bài trong kho tri thức (đã duyệt, công khai, còn hiệu lực) — ưu tiên;
 *  2. đoạn trong Kho tài liệu có nhãn "Công khai · dùng ngay" và đang bật.
 * Đặt trong tin nhắn của khách, không đặt trong system (giữ bộ nhớ đệm prompt).
 * `facts`: nội dung đã đưa cho AI, cộng vào dữ liệu được phép để bộ lọc số liệu không chặn giá có trong tài liệu.
 */
/** Webinar đang xuất bản (lib/anna-webinar.ts); lỗi đọc dữ liệu webinar không được làm hỏng câu trả lời. */
async function webinarParts() {
  return webinarKnowledge().catch(error => { console.error('[anna] webinar knowledge', (error as Error)?.name); return NO_WEBINAR; });
}

async function withArticles(message: string, previous: string, site: SiteChunk[], signal?: AbortSignal) {
  // Câu trước giúp hiểu câu nối tiếp; câu hiện tại đặt sau cùng
  const found = await retrieve(previous ? `${previous}\n${message}` : message, { site, signal, budget: 60 }).catch(() => null);
  if (!found) return { prompt: message, facts: '' };
  const strip = (s: string) => s.replace(/<\/?(tai_lieu_da_duyet|tai_lieu_cong_khai|chi_tiet_website|du_lieu_website)>/gi, '');
  const parts: string[] = [];
  if (found.site.length) parts.push(`<chi_tiet_website>\n${found.site.map(h => strip(h.chunk.text)).join('\n')}\n</chi_tiet_website>`);
  if (found.articles.length) parts.push(`<tai_lieu_da_duyet>\n${strip(articlesForPrompt(found.articles.map(h => h.article)))}\n</tai_lieu_da_duyet>`);
  if (found.passages.length) parts.push(`<tai_lieu_cong_khai>\n${found.passages.map(h => strip(`### ${h.passage.name}\n${h.passage.text}`)).join('\n\n')}\n</tai_lieu_cong_khai>`);
  if (!parts.length) return { prompt: message, facts: '' };
  return { prompt: `${parts.join('\n\n')}\n\n${message}`, facts: parts.join('\n') };
}


/** Vòng học: ghi câu ANNA chưa trả lời được (chạy nền, không làm chậm hay hỏng câu trả lời). */
function noteGap(question: string, previous: string | undefined, answer: string) {
  void recordGap({ question, context: previous, answer, reason: 'gap' });
}

/* ===== Nhánh Gemini (khi có GEMINI_API_KEY): gọi REST bằng fetch, không thêm thư viện ===== */
const GEMINI_DEFAULT_MODEL = 'gemini-flash-latest';
const GEMINI_FALLBACK_MODEL = 'gemini-flash-lite-latest';
/** Model chính có lúc mất cả phút mới trả lời: quá mức này thì chuyển sang model nhẹ, và dùng model nhẹ trước trong 10 phút. */
const FIRST_BYTE_MS = 8_000;
const SLOW_FOR_MS = 10 * 60_000;
let slowUntil = 0;

async function* answerGemini({ data, apiKey, message, history, signal, test }: Input): AsyncGenerator<AnnaEvent> {
  const note = test ? () => {} : noteGap;
  const key = signingKey(apiKey);
  const web = await webinarParts();
  const knowledge = `${buildKnowledge(data)}\n${web.core}\n${web.chunks.map(c => c.text).join('\n')}`;
  const pricing = block(data, 'pricing');
  const turns = trustedHistory(key, history);
  const kb = await withArticles(message, turns.at(-1)?.q || '', [...knowledgeChunks(data), ...web.chunks], signal);
  const checked = new CheckedStream(allowedFacts(`${knowledge}\n${kb.facts}`, pricing.enabled ? pricing : null));
  const gap = new MarkerFilter(); // AI tự báo chưa có thông tin bằng mã ẩn ở cuối câu trả lời
  const handoff = new MarkerFilter(HANDOFF_MARK); // AI mời khách để lại liên hệ cho nhân viên
  const timeout = AbortSignal.timeout(TOTAL_TIMEOUT_MS);
  const main = process.env.DANAVA_GEMINI_MODEL?.trim() || GEMINI_DEFAULT_MODEL;
  const models = [...new Set(Date.now() < slowUntil ? [GEMINI_FALLBACK_MODEL, main] : [main, GEMINI_FALLBACK_MODEL])];

  const contents: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
  for (const turn of turns) {
    contents.push({ role: 'user', parts: [{ text: turn.q }] }, { role: 'model', parts: [{ text: turn.a }] });
  }
  contents.push({ role: 'user', parts: [{ text: kb.prompt }] });

  let res!: Response; // luôn được gán trong vòng lặp (models không rỗng)
  try {
    // Model đầu quá tải (503/429) hoặc quá chậm thì thử model còn lại một lần
    for (const [i, model] of models.entries()) {
      const slow = new AbortController();
      const timer = i < models.length - 1 ? setTimeout(() => slow.abort(), FIRST_BYTE_MS) : undefined;
      const attempt = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: buildSystem(data, buildCoreKnowledge(data) + (web.core ? `\n${web.core}` : '')) }] },
          contents,
          generationConfig: { maxOutputTokens: MAX_TOKENS, temperature: 0.4 }
        }),
        signal: AbortSignal.any([signal, timeout, slow.signal])
      }).catch(error => {
        if (!slow.signal.aborted || signal.aborted || timeout.aborted) throw error;
        return null;
      }).finally(() => clearTimeout(timer));
      if (!attempt) {
        if (model === main) slowUntil = Date.now() + SLOW_FOR_MS;
        console.warn('[anna] gemini slow, switching model');
        continue;
      }
      res = attempt;
      if (res.status !== 503 && res.status !== 429) break;
    }
  } catch (error) {
    if (signal.aborted) return;
    console.error('[anna] gemini request failed', timeout.aborted ? 'timeout' : (error as Error)?.name);
    yield { type: 'error', code: 'failed' };
    return;
  }

  if (!res.ok || !res.body) {
    // Không ghi khóa hay nội dung hội thoại vào log
    console.error('[anna] gemini http', res.status);
    const code: AnnaErrorCode = res.status === 401 || res.status === 403 ? 'unavailable' : res.status === 429 || res.status >= 500 ? 'busy' : 'failed';
    yield { type: 'error', code };
    return;
  }

  let finish: string | undefined;
  let buffer = '';
  const decoder = new TextDecoder();
  try {
    const reader = res.body.getReader();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let idx: number;
      while ((idx = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, idx).trim();
        buffer = buffer.slice(idx + 1);
        if (!line.startsWith('data:')) continue;
        const chunk = JSON.parse(line.slice(5)) as { candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[] };
        const cand = chunk.candidates?.[0];
        const text = (cand?.content?.parts ?? []).map(p => p.text ?? '').join('');
        if (cand?.finishReason) finish = cand.finishReason;
        if (!text) continue;
        const safe = checked.push(gap.push(handoff.push(text)));
        if (safe === null) {
          await reader.cancel();
          console.warn('[anna] blocked an answer with an unverified number');
          note(message, turns.at(-1)?.q, '(Câu trả lời bị chặn vì có số liệu chưa xác minh)');
          yield { type: 'replace', text: BLOCKED };
          yield { type: 'done' };
          return;
        }
        if (safe) yield { type: 'delta', text: safe };
      }
    }
  } catch (error) {
    if (signal.aborted) return;
    console.error('[anna] gemini stream failed', timeout.aborted ? 'timeout' : (error as Error)?.name);
    yield { type: 'error', code: 'failed' };
    return;
  }

  if (finish === 'SAFETY' || finish === 'BLOCKLIST' || finish === 'PROHIBITED_CONTENT' || finish === 'SPII') {
    yield { type: 'replace', text: REFUSED };
    yield { type: 'done' };
    return;
  }
  checked.text += gap.push(handoff.end()) + gap.end();
  const rest = checked.end();
  if (rest === null) {
    note(message, turns.at(-1)?.q, '(Câu trả lời bị chặn vì có số liệu chưa xác minh)');
    yield { type: 'replace', text: BLOCKED };
    yield { type: 'done' };
    return;
  }
  if (!checked.text.trim()) {
    yield { type: 'error', code: 'failed' };
    return;
  }
  if (rest) yield { type: 'delta', text: rest };
  if (gap.found) note(message, turns.at(-1)?.q, checked.text);
  if (finish === 'MAX_TOKENS') {
    yield { type: 'delta', text: CUT };
    yield { type: 'done', handoff: handoff.found || undefined };
    return;
  }
  yield { type: 'done', sig: checked.text.length <= ANNA_LIMITS.answer ? signTurn(key, message, checked.text) : undefined, handoff: handoff.found || undefined };
}

export async function* answer(input: Input): AsyncGenerator<AnnaEvent> {
  // Có GEMINI_API_KEY thì ANNA dùng Gemini; không thì dùng Anthropic như cũ
  if (process.env.GEMINI_API_KEY?.trim()) { yield* answerGemini(input); return; }
  const { data, apiKey, message, history, signal } = input;
  const note = input.test ? () => {} : noteGap;
  const key = signingKey(apiKey);
  const web = await webinarParts();
  const knowledge = `${buildKnowledge(data)}\n${web.core}\n${web.chunks.map(c => c.text).join('\n')}`;
  const pricing = block(data, 'pricing');
  const turns = trustedHistory(key, history);
  const kb = await withArticles(message, turns.at(-1)?.q || '', [...knowledgeChunks(data), ...web.chunks], signal);
  const checked = new CheckedStream(allowedFacts(`${knowledge}\n${kb.facts}`, pricing.enabled ? pricing : null));
  const gap = new MarkerFilter(); // AI tự báo chưa có thông tin bằng mã ẩn ở cuối câu trả lời
  const handoff = new MarkerFilter(HANDOFF_MARK); // AI mời khách để lại liên hệ cho nhân viên
  const timeout = AbortSignal.timeout(TOTAL_TIMEOUT_MS);

  const messages: Anthropic.Beta.BetaMessageParam[] = [];
  for (const turn of turns) messages.push({ role: 'user', content: turn.q }, { role: 'assistant', content: turn.a });
  messages.push({ role: 'user', content: kb.prompt });

  try {
    const stream = clientFor(apiKey).beta.messages.stream({
      model: process.env.DANAVA_AI_MODEL?.trim() || DEFAULT_MODEL,
      max_tokens: MAX_TOKENS,
      output_config: { effort: 'low' },
      // Bộ phân loại an toàn từ chối nhầm → API tự thử lại bằng model dự phòng do Anthropic chọn
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: [{ type: 'text', text: buildSystem(data, buildCoreKnowledge(data) + (web.core ? `\n${web.core}` : '')), cache_control: { type: 'ephemeral' } }],
      messages
    }, { signal: AbortSignal.any([signal, timeout]) });

    for await (const event of stream) {
      if (event.type !== 'content_block_delta' || event.delta.type !== 'text_delta') continue;
      const safe = checked.push(gap.push(handoff.push(event.delta.text)));
      if (safe === null) {
        stream.abort();
        console.warn('[anna] blocked an answer with an unverified number');
        note(message, turns.at(-1)?.q, '(Câu trả lời bị chặn vì có số liệu chưa xác minh)');
        yield { type: 'replace', text: BLOCKED };
        yield { type: 'done' };
        return;
      }
      if (safe) yield { type: 'delta', text: safe };
    }

    const final = await stream.finalMessage();
    if (final.stop_reason === 'refusal') {
      yield { type: 'replace', text: REFUSED };
      yield { type: 'done' };
      return;
    }
    checked.text += gap.push(handoff.end()) + gap.end();
    const rest = checked.end();
    if (rest === null) {
      console.warn('[anna] blocked an answer with an unverified number');
      note(message, turns.at(-1)?.q, '(Câu trả lời bị chặn vì có số liệu chưa xác minh)');
      yield { type: 'replace', text: BLOCKED };
      yield { type: 'done' };
      return;
    }
    if (!checked.text.trim()) {
      yield { type: 'error', code: 'failed' };
      return;
    }
    if (rest) yield { type: 'delta', text: rest };
    if (gap.found) note(message, turns.at(-1)?.q, checked.text);
    if (final.stop_reason !== 'end_turn' && final.stop_reason !== 'stop_sequence') {
      yield { type: 'delta', text: CUT };
      yield { type: 'done', handoff: handoff.found || undefined };
      return;
    }
    yield { type: 'done', sig: checked.text.length <= ANNA_LIMITS.answer ? signTurn(key, message, checked.text) : undefined, handoff: handoff.found || undefined };
  } catch (error) {
    if (signal.aborted) return; // khách bấm dừng / đóng tab
    const api = error instanceof Anthropic.APIError ? error : null;
    // Không ghi khóa hay nội dung hội thoại vào log
    console.error('[anna] request failed', timeout.aborted ? 'timeout' : (api?.status ?? (error as Error)?.name), api?.requestID ?? '');
    yield { type: 'error', code: errorCode(error) };
  }
}
