/**
 * "Gợi ý chỗ đặt ảnh" của Trợ lý AI: phần thuần (không React, không mạng), dùng chung máy chủ, trình soạn và kiểm thử.
 *  - Máy chủ: cleanImageSpots đọc lại đầu ra AI, chỉ giữ gợi ý trỏ tới đề mục CÓ THẬT trong bài, bỏ link, giới hạn số lượng.
 *  - Trình soạn: resolveSpots gắn mỗi gợi ý với khóa (key) của đề mục lúc hỏi; insertSlots chèn chỗ đặt ảnh
 *    { t: 'images', images: [], hint, ratio } NGAY SAU đề mục đó. Đề mục đã đổi/xóa → không chèn (không bao giờ chèn chỗ khác hay cuối bài).
 *  - afterHeading rỗng = sau đoạn mở đầu (đoạn văn đầu tiên, trước đề mục đầu tiên).
 *  - Không đụng tới khối ảnh có sẵn, không đổi tiêu đề.
 */
import { IMAGE_RATIOS, type ArticleBlock, type ImageRatio } from './article.ts';

/** ratio: khung ảnh (IMAGE_RATIOS), mặc định 16:9 */
export type ImageSpot = { afterHeading: string; hint: string; ratio: ImageRatio };
export const DEFAULT_RATIO: ImageRatio = '16:9';
export const readRatio = (v: unknown): ImageRatio => (typeof v === 'string' && Object.hasOwn(IMAGE_RATIOS, v.trim()) ? (v.trim() as ImageRatio) : DEFAULT_RATIO);
export const MAX_SPOTS = 8;
const HINT_MAX = 200;
const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
const URLISH = /https?:|www\.|\/\/|[a-z0-9-]+\.(com|vn|net|org|io|jpg|jpeg|png|webp|gif)\b/i;

/** Đoạn mở đầu: khối đầu tiên là đoạn văn có chữ, đứng trước mọi đề mục. */
const hasOpening = (blocks: ArticleBlock[]) => blocks[0]?.t === 'p' && !!blocks[0].text.trim();
/** Phần ngay dưới đề mục (tới đề mục kế tiếp, cấp bất kỳ) đã có khối ảnh chưa. */
function sectionHasImage(blocks: ArticleBlock[], at: number): boolean {
  for (let j = at + 1; j < blocks.length && blocks[j].t !== 'h'; j++) if (blocks[j].t === 'images') return true;
  return false;
}

/**
 * Đầu ra AI → danh sách gợi ý hợp lệ. Bỏ: đề mục không có trong bài, gợi ý có link/đường dẫn, gợi ý rỗng,
 * phần đã có ảnh, trùng đề mục; tối đa MAX_SPOTS. bad(hint) = kiểm tra thêm (ví dụ con số lạ) → true thì bỏ.
 */
export function cleanImageSpots(raw: unknown, blocks: ArticleBlock[], bad: (hint: string) => boolean = () => false): ImageSpot[] {
  const list = raw && typeof raw === 'object' && Array.isArray((raw as { spots?: unknown }).spots) ? (raw as { spots: unknown[] }).spots : [];
  const heads = blocks.map((b, i) => ({ b, i })).filter(x => x.b.t === 'h').map(x => ({ text: norm((x.b as { text: string }).text), i: x.i }));
  const out: ImageSpot[] = [], used = new Set<string>();
  for (const v of list.slice(0, 30)) {
    if (!v || typeof v !== 'object') continue;
    const x = v as Record<string, unknown>;
    const heading = typeof x.afterHeading === 'string' ? norm(x.afterHeading) : '';
    const hint = typeof x.hint === 'string' ? norm(x.hint.replace(/<[^>]*>/g, '').replace(/[<>[\]]/g, '')).slice(0, HINT_MAX) : '';
    if (!hint || URLISH.test(hint) || bad(hint) || used.has(heading)) continue;
    if (heading) {
      const h = heads.find(y => y.text === heading);
      if (!h || sectionHasImage(blocks, h.i)) continue;
    } else if (!hasOpening(blocks) || blocks[1]?.t === 'images') continue;
    used.add(heading);
    out.push({ afterHeading: heading, hint, ratio: readRatio(x.ratio) });
    if (out.length >= MAX_SPOTS) break;
  }
  return out;
}

type Item = { key: string; b: ArticleBlock };
export type SpotTarget = ImageSpot & { key: string };

/** Gắn gợi ý với khóa đề mục ở thời điểm hỏi (đề mục trùng chữ: lấy cái đầu tiên). Không tìm thấy → key rỗng. */
export function resolveSpots(items: Item[], spots: (Omit<ImageSpot, 'ratio'> & { ratio?: ImageRatio })[]): SpotTarget[] {
  return spots.map(x => ({ ...x, ratio: x.ratio || DEFAULT_RATIO })).map(s => {
    if (!s.afterHeading) { const f = items[0]; return { ...s, key: f && f.b.t === 'p' && f.b.text.trim() ? f.key : '' }; }
    const at = items.find(x => x.b.t === 'h' && norm(x.b.text) === s.afterHeading);
    return { ...s, key: at?.key || '' };
  });
}

/** Đích còn đúng không: khối còn đó và vẫn là đề mục cùng chữ (hoặc đoạn mở đầu). */
const stillThere = (items: Item[], t: SpotTarget) => {
  const at = t.key ? items.findIndex(x => x.key === t.key) : -1;
  if (at < 0) return -1;
  const b = items[at].b;
  if (t.afterHeading) return b.t === 'h' && norm(b.text) === t.afterHeading ? at : -1;
  return b.t === 'p' ? at : -1;
};

export type SlotResult = 'ok' | 'doi' | 'co-roi';
/**
 * Chèn chỗ đặt ảnh ngay sau đích của từng gợi ý. Trả danh sách mới và kết quả từng mục theo thứ tự:
 * ok = đã chèn; doi = mục đã đổi/xóa, không chèn; co-roi = ngay sau đó đã có chỗ ảnh cùng gợi ý.
 */
export function insertSlots<T extends Item>(items: T[], targets: SpotTarget[], make: (b: ArticleBlock) => T): { items: T[]; results: SlotResult[] } {
  let list = items;
  const results = targets.map((t): SlotResult => {
    const at = stillThere(list, t);
    if (at < 0) return 'doi';
    // Bỏ qua các chỗ ảnh vừa chèn ngay sau đích (giữ thứ tự khi chèn nhiều gợi ý), kiểm tra trùng gợi ý
    let j = at + 1;
    for (; j < list.length; j++) {
      const b = list[j].b;
      if (b.t !== 'images' || b.images.length) break;
      if (norm(b.hint || '') === t.hint) return 'co-roi';
    }
    list = [...list.slice(0, j), make({ t: 'images', images: [], hint: t.hint, ratio: t.ratio || DEFAULT_RATIO }), ...list.slice(j)];
    return 'ok';
  });
  return { items: list, results };
}
