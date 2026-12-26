/**
 * Chèn khối đúng chỗ (không giao diện, không phụ thuộc React — có test ở tests/post-place.test.ts).
 *  - Place: trước / sau một khối, hoặc tách đoạn văn tại vị trí con trỏ.
 *  - placeUploads: đưa ảnh tải xong vào khối theo đúng thứ tự người dùng đã chọn file, dù file nào xong trước.
 */
import type { ArticleBlock, ArticleImage } from '@/lib/article';
import { splitStoredAt } from '../../../lib/inline-edit.ts';

export type Item = { key: string; b: ArticleBlock };
/** pos: vị trí trong chữ lưu (textarea). vis: pos là vị trí chữ NHÌN THẤY (ô soạn trực quan) → tách bằng splitStoredAt, không cắt giữa ký hiệu. */
export type Place = { key: string; side: 'before' | 'after' } | { key: string; pos: number; vis?: true };
export type ImagesBlock = Extract<ArticleBlock, { t: 'images' }>;

/**
 * Chèn `add` vào vị trí `place`. Tách đoạn: chữ trước con trỏ ở lại khối cũ, chữ sau sang khối mới (khóa `fresh()`), không mất chữ.
 * Con trỏ ở đầu đoạn → chèn trước; ở cuối → chèn sau; khối không phải đoạn văn → chèn sau. Không tìm thấy khối → trả nguyên danh sách.
 */
export function insertAt(items: Item[], place: Place, add: Item[], fresh: () => string): Item[] {
  const i = items.findIndex(x => x.key === place.key);
  if (i < 0 || !add.length) return items;
  const it = items[i], at = (j: number, mid: Item[]) => [...items.slice(0, j), ...mid, ...items.slice(j)];
  if ('side' in place) return at(place.side === 'before' ? i : i + 1, add);
  if (it.b.t !== 'p') return at(i + 1, add);
  const text = it.b.text, pos = Math.max(0, Math.min(place.pos, text.length));
  let head = text.slice(0, pos).trimEnd(), tail = text.slice(pos).trimStart();
  if (place.vis) {
    const parts = splitStoredAt(text, place.pos, true);
    if (!parts) return at(i + 1, add); // chữ không đọc được bằng mô hình: chèn sau đoạn, không cắt bậy
    [head, tail] = parts;
  }
  if (!tail) return at(i + 1, add);
  if (!head) return at(i, add);
  return [...items.slice(0, i), { key: it.key, b: { t: 'p', text: head } }, ...add, { key: fresh(), b: { t: 'p', text: tail } }, ...items.slice(i + 1)];
}
/** Một file đang tải vào một khối ảnh. placed: đã nằm trong khối. */
export type UpFile = { id: string; block: string; name: string; preview: string; state: 'dang' | 'loi' | 'xong' | 'huy'; src?: string; error?: string; placed?: boolean };

/**
 * Đưa các file đã tải xong vào ảnh của khối, giữ thứ tự chọn file:
 * file i chỉ được đặt khi mọi file trước nó (cùng khối) đã xong / lỗi / hủy; vị trí = ngay sau ảnh của file đã đặt gần nhất phía trước,
 * nếu không có thì ngay trước ảnh của file đã đặt gần nhất phía sau (trường hợp Thử lại), nếu không nữa thì cuối khối.
 */
export function placeUploads(images: ArticleImage[], files: UpFile[]): { images: ArticleImage[]; placed: string[] } {
  const out = [...images], placed: string[] = [], done = new Set<string>();
  const idx = (f: UpFile) => (f.src ? out.findIndex(x => x.src === f.src) : -1);
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    if (f.state === 'dang') break;
    if (f.state !== 'xong' || !f.src || f.placed) continue;
    let pos = -1;
    for (let j = i - 1; j >= 0 && pos < 0; j--) if (files[j].placed || done.has(files[j].id)) { const k = idx(files[j]); if (k >= 0) pos = k + 1; }
    for (let j = i + 1; j < files.length && pos < 0; j++) if (files[j].placed) { const k = idx(files[j]); if (k >= 0) pos = k; }
    if (pos < 0) pos = out.length;
    out.splice(pos, 0, { src: f.src, alt: '', caption: '' });
    placed.push(f.id); done.add(f.id);
  }
  return { images: out, placed };
}
/**
 * Áp kết quả tải vào đúng khối theo khóa. Khối đã bị xóa / hoàn tác / không còn là khối ảnh → null (bỏ kết quả, không chèn lại).
 * Có ảnh rồi thì bỏ `hint`: chỗ đặt ảnh thành khối ảnh thường ở đúng vị trí đó.
 */
export function applyUploads(items: Item[], block: string, files: UpFile[]): { items: Item[]; placed: string[] } | null {
  const it = items.find(x => x.key === block);
  if (!it || it.b.t !== 'images') return null;
  const mine = files.filter(f => f.block === block), r = placeUploads(it.b.images, mine);
  if (!r.placed.length) return { items, placed: [] };
  const { hint: _hint, ...rest } = it.b;
  void _hint;
  return { items: items.map(x => (x.key === block ? { key: block, b: { ...rest, images: r.images } } : x)), placed: r.placed };
}
/** Thay một ảnh trong khối (giữ vị trí, mô tả, chú thích). Khối hoặc ảnh cũ không còn → null. */
export function replaceImage(items: Item[], block: string, oldSrc: string, at: number, src: string): Item[] | null {
  const it = items.find(x => x.key === block);
  if (!it || it.b.t !== 'images') return null;
  const imgs = it.b.images, i = imgs[at]?.src === oldSrc ? at : imgs.findIndex(x => x.src === oldSrc);
  if (i < 0) return null;
  return items.map(x => (x.key === block ? { key: block, b: { ...it.b, images: imgs.map((y, j) => (j === i ? { ...y, src } : y)) } } : x));
}
/** Chỉ nhận ảnh PNG / JPEG / WebP (như máy chủ). */
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const imageFiles = (list: Iterable<File> | ArrayLike<File> | null | undefined): File[] => Array.from(list || []).filter(f => IMAGE_TYPES.includes(f.type));
/** Khe chèn gần nhất theo tọa độ dọc: so với điểm giữa từng khối (mids tăng dần). Trả 0..mids.length. */
export const nearestGap = (mids: number[], y: number): number => { const i = mids.findIndex(m => y < m); return i < 0 ? mids.length : i; };
/** Ảnh lệch khung nhiều không (> 15% theo tỷ lệ rộng/cao) → báo nhẹ "ảnh sẽ được cắt". */
export const cropsMuch = (nw: number, nh: number, w: number, h: number): boolean => nw > 0 && nh > 0 && Math.abs((nw / nh) / (w / h) - 1) > 0.15;
