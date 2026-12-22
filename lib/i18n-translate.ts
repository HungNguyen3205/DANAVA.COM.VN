/**
 * Dịch máy (máy chủ) các câu tiếng Việt của website sang ngôn ngữ khác bằng Gemini (cùng GEMINI_API_KEY với ANNA).
 * Dùng cho: nút "Dịch tự động" (app/api/admin/translate) và tự dịch khi xuất bản (lib/i18n-auto.ts).
 * Câu dịch hỏng (mất phần *nhấn mạnh*, rỗng, quá dài) bị bỏ → website giữ tiếng Việt cho câu đó, không hiện bản dịch sai.
 */
import { LOCALE_INFO, type ForeignLocale } from './i18n.ts';

const MODELS = () => [process.env.DANAVA_GEMINI_MODEL?.trim() || 'gemini-flash-latest', 'gemini-flash-lite-latest'];
/**
 * Gộp lô lớn để tiết kiệm lượt gọi (gói miễn phí Gemini tính theo SỐ LẦN GỌI mỗi ngày, không theo số câu):
 * tối đa 250 câu hoặc ~24.000 ký tự mỗi lô → đa số trang chỉ tốn 1 lượt. Câu trùng nhau chỉ gửi một lần.
 */
const BATCH_ITEMS = 250;
const BATCH_CHARS = 24_000;
const REQUEST_TIMEOUT_MS = 120_000;
/** Model vừa báo hết lượt (429) → bỏ qua tới thời điểm này, gọi thẳng model dự phòng (không tốn thêm một lần gọi hỏng) */
const resting = new Map<string, number>();
const REST_MS = 30 * 60_000;
const stars = (s: string) => (s.match(/\*[^*]+\*/g) || []).length;

const STYLE: Record<ForeignLocale, string> = {
  en: 'US English, natural professional marketing tone for business customers.',
  ja: 'Japanese, polite です/ます business style, natural (not literal).'
};

export const translationKey = () => process.env.GEMINI_API_KEY?.trim() || '';

async function batchTranslate(apiKey: string, loc: ForeignLocale, batch: Record<string, string>, signal?: AbortSignal): Promise<Record<string, string>> {
  const prompt = [
    `Translate the Vietnamese website texts in the JSON object below into ${LOCALE_INFO[loc].label}.`,
    `Style: ${STYLE[loc]}`,
    'Context: DANAVA Solutions (Da Nang, Vietnam) — studio management software (DANAVA Studio), website design, digital marketing, events & travel (DANAVA GO), AI assistant ANNA.',
    'Rules: keep the same keys; keep *emphasis* segments (same number of *…* pairs); keep line breaks and placeholders like {plan}; keep brand/product names, people/company names, URLs, emails, numbers and prices unchanged;',
    'Vietnamese place names: English without diacritics (Da Nang, Ho Chi Minh City), Japanese in katakana; short UI labels stay short; never leave Vietnamese text.',
    'Return ONLY a JSON object with the same keys and translated string values.',
    JSON.stringify(batch)
  ].join('\n');
  let res: Response | undefined;
  const models = MODELS();
  const ready = models.filter(m => (resting.get(m) || 0) < Date.now());
  for (const model of ready.length ? ready : models) {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } }),
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]) : AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });
    if (res.status === 429) resting.set(model, Date.now() + REST_MS);
    if (res.status !== 503 && res.status !== 429) break;
  }
  if (!res?.ok) throw Error(`Dịch máy lỗi (${res?.status ?? 'mạng'}).`);
  const body = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = body.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  const parsed = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '')) as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed)) {
    if (!(k in batch) || typeof v !== 'string' || !v.trim() || v.length > 12000) continue;
    if (stars(batch[k]) !== stars(v)) continue; // mất / thừa phần nhấn mạnh → bỏ, giữ tiếng Việt
    out[k] = v.trim();
  }
  return out;
}

/** Dịch { khóa: câu tiếng Việt } → { khóa: bản dịch }; câu / lô lỗi bị bỏ qua (không ném lỗi trừ khi thiếu khóa API). */
export async function translateTexts(loc: ForeignLocale, items: Record<string, string>, signal?: AbortSignal): Promise<Record<string, string>> {
  const apiKey = translationKey();
  if (!apiKey) throw Error('Máy chủ chưa cấu hình dịch tự động (GEMINI_API_KEY).');
  // Câu trùng → một mã ngắn (s1, s2…): ít chữ gửi đi hơn, bản dịch dùng lại cho mọi khóa cùng câu
  const ids = new Map<string, string>(), keysOf = new Map<string, string[]>();
  for (const [k, vi] of Object.entries(items)) {
    let id = ids.get(vi);
    if (!id) { id = `s${ids.size + 1}`; ids.set(vi, id); keysOf.set(id, []); }
    keysOf.get(id)!.push(k);
  }
  const batches: Record<string, string>[] = [];
  let cur: Record<string, string> = {}, n = 0, chars = 0;
  for (const [vi, id] of ids) {
    if (n && (n >= BATCH_ITEMS || chars + vi.length > BATCH_CHARS)) { batches.push(cur); cur = {}; n = 0; chars = 0; }
    cur[id] = vi; n++; chars += vi.length;
  }
  if (n) batches.push(cur);
  const out: Record<string, string> = {};
  for (const batch of batches) {
    if (signal?.aborted) break;
    try {
      for (const [id, t] of Object.entries(await batchTranslate(apiKey, loc, batch, signal))) for (const k of keysOf.get(id) || []) out[k] = t;
    } catch { /* lô lỗi: các câu này giữ tiếng Việt */ }
  }
  return out;
}
