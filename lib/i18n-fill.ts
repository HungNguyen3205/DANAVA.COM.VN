/**
 * Tự dịch khi khách xem trang /en/, /ja/ (components/site/AutoTranslate.tsx → app/api/i18n/fill).
 * Trang gửi danh sách vùng chữ đang hiển thị (khóa data-cms); máy chủ CHỈ đọc câu tiếng Việt từ bản đã xuất bản
 * (không bao giờ dịch chữ do trình duyệt gửi lên), dịch các câu chưa có bản dịch còn đúng, lưu vào bản công khai.
 * Mỗi câu chỉ dịch một lần cho mỗi phiên bản tiếng Việt → chi phí dịch không tăng theo lượt xem.
 *
 * Giới hạn: tối đa 250 câu mỗi lần, 1.500 câu mỗi giờ toàn website; câu dịch lỗi chờ 15 phút mới thử lại;
 * cùng câu đang dịch thì các yêu cầu khác chờ chung (không gọi dịch trùng).
 */
import { getContent, addPublishedTranslations } from './database.ts';
import { readCms, validCmsPath } from './cms-paths.ts';
import { fresh, textHash, type ForeignLocale } from './i18n.ts';
import { sameText, translationsFor } from './i18n-server.ts';
import { translateTexts, translationKey } from './i18n-translate.ts';

export const FILL_MAX_PATHS = 400;
const PER_REQUEST = 250; // = một lô dịch (lib/i18n-translate.ts) → một trang thường chỉ tốn 1 lượt gọi
const PER_HOUR = 1500;
const RETRY_MS = 15 * 60_000;
const TIME_BUDGET_MS = 90_000; // một lô lớn (lib/i18n-translate.ts); khách vẫn xem trang trong lúc chờ

/** Khóa chữ (không phải ảnh, liên kết, số liên hệ) — giống nút "Dịch tự động" trong trình chỉnh. */
export const textPath = (p: string) => validCmsPath(p) && !/(image|href|focus|alt|url|logo|icon|email|phone)$/i.test(p.slice(p.lastIndexOf('.') + 1));

const failedAt = new Map<string, number>();
const inFlight = new Map<string, Promise<boolean>>();
let hour = { start: 0, used: 0 };

export type FillResult = { added: number; pending: number; reason?: 'no-key' | 'busy' };

/** Câu tiếng Việt cần dịch trên trang (đã có bản dịch còn đúng / không có chữ → bỏ). */
export function missing(data: Parameters<typeof translationsFor>[0], loc: ForeignLocale, paths: string[]): Record<string, string> {
  const have = translationsFor(data, loc);
  const todo: Record<string, string> = {};
  for (const p of new Set(paths)) {
    if (!textPath(p)) continue;
    const vi = readCms(data, p);
    if (!vi.trim() || vi.length > 6000 || !/[a-zA-ZÀ-ỹ]/.test(vi) || fresh(have[p], vi)) continue;
    todo[p] = vi;
  }
  return todo;
}

type Translate = typeof translateTexts;

/** translate: chỉ test truyền bộ dịch giả (mặc định Gemini). */
export async function fillTranslations(loc: ForeignLocale, paths: string[], now = Date.now(), translate?: Translate): Promise<FillResult> {
  const { data } = await getContent();
  const all = missing(data, loc, paths.slice(0, FILL_MAX_PATHS));
  // Câu đã từng dịch ở khóa khác (cùng nội dung) → lưu luôn bản dịch đó, không gọi dịch máy
  const same = sameText(translationsFor(data, loc));
  const reuse: Record<string, { t: string; h: string }> = {};
  for (const [k, vi] of Object.entries(all)) {
    const h = textHash(vi), tr = same.get(h);
    if (tr) { reuse[k] = { t: tr.t, h }; delete all[k]; }
  }
  const reused = Object.keys(reuse).length ? await addPublishedTranslations(loc, reuse) : 0;
  if (reused && !Object.keys(all).length) return { added: reused, pending: 0 };
  // Đang có yêu cầu khác dịch đúng các câu này → chờ chung
  const waiting: Promise<boolean>[] = [];
  const todo: Record<string, string> = {};
  for (const [k, vi] of Object.entries(all)) {
    const id = `${loc}:${k}:${textHash(vi)}`;
    const running = inFlight.get(id);
    if (running) { waiting.push(running); continue; }
    if (now - (failedAt.get(id) || 0) < RETRY_MS) continue;
    if (Object.keys(todo).length < PER_REQUEST) todo[k] = vi;
  }
  if (!Object.keys(todo).length) {
    const shared = (await Promise.all(waiting)).filter(Boolean).length;
    return { added: reused + shared, pending: Object.keys(all).length - shared };
  }
  if (!translate && !translationKey()) return { added: reused, pending: Object.keys(all).length, reason: 'no-key' };
  if (now - hour.start > 3600_000) hour = { start: now, used: 0 };
  if (hour.used >= PER_HOUR) return { added: reused, pending: Object.keys(all).length, reason: 'busy' };
  hour.used += Object.keys(todo).length;

  const job = (async () => {
    const out = await (translate || translateTexts)(loc, todo, AbortSignal.timeout(TIME_BUDGET_MS)).catch(() => ({} as Record<string, string>));
    const entries = Object.fromEntries(Object.entries(out).map(([k, t]) => [k, { t, h: textHash(todo[k]) }]));
    const added = Object.keys(entries).length ? await addPublishedTranslations(loc, entries) : 0;
    for (const [k, vi] of Object.entries(todo)) if (!(k in out)) failedAt.set(`${loc}:${k}:${textHash(vi)}`, Date.now());
    if (failedAt.size > 5000) failedAt.clear();
    return { added, done: new Set(Object.keys(out)) };
  })();
  for (const [k, vi] of Object.entries(todo)) {
    const id = `${loc}:${k}:${textHash(vi)}`;
    inFlight.set(id, job.then(r => r.done.has(k), () => false).finally(() => inFlight.delete(id)));
  }
  const [mine, shared] = await Promise.all([job.catch(() => ({ added: 0, done: new Set<string>() })), Promise.all(waiting)]);
  const added = reused + mine.added + shared.filter(Boolean).length;
  return { added, pending: Math.max(0, Object.keys(all).length - mine.done.size - shared.filter(Boolean).length) };
}
