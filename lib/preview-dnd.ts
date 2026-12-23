/**
 * Kéo thả & thanh công cụ khối ngay trên khung xem trước (iframe) của trình chỉnh sửa landing / chiến dịch.
 * Phần logic thuần (không DOM) để test được: tính vị trí thả, đổi chỗ, tốc độ tự cuộn, kiểm tra tin nhắn.
 *
 * Giao thức postMessage (CÙNG NGUỒN, tiền tố 'danava-lp:'):
 *   iframe → cha: { type: 'danava-lp:reorder', id, from, to }   — kéo khối `id` từ vị trí from sang to (ngữ nghĩa splice)
 *                 { type: 'danava-lp:action', id, action }       — nút trên thanh công cụ khối
 * Cha luôn kiểm tra event.origin === location.origin, event.source === iframe, và id khớp blocks[from] trước khi áp dụng.
 */

export const PREVIEW_ACTIONS = ['up', 'down', 'duplicate', 'toggle-hidden', 'remove', 'select'] as const;
export type PreviewAction = (typeof PREVIEW_ACTIONS)[number];

export type ReorderMsg = { type: 'danava-lp:reorder'; id: string; from: number; to: number };
export type ActionMsg = { type: 'danava-lp:action'; id: string; action: PreviewAction };

/**
 * Khe thả (0..n) theo toạ độ dọc con trỏ: khe i = ngay trước khối i, khe n = sau khối cuối.
 * rects: [top, bottom] của từng khối theo đúng thứ tự trên trang (cùng hệ toạ độ với y).
 */
export function dropGap(rects: readonly (readonly [number, number])[], y: number): number {
  for (let i = 0; i < rects.length; i++) {
    const [top, bottom] = rects[i];
    if (y < (top + bottom) / 2) return i;
  }
  return rects.length;
}

/** Khe thả → vị trí đích cho splice (bỏ khối ra rồi chèn lại). null = không đổi chỗ. */
export function gapToIndex(from: number, gap: number): number | null {
  const to = gap > from ? gap - 1 : gap;
  return to === from ? null : to;
}

/** Đổi chỗ không đụng mảng gốc; chỉ số sai → trả lại chính mảng đó. */
export function moveItem<T>(arr: readonly T[], from: number, to: number): T[] {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= arr.length || to >= arr.length || from === to) return arr as T[];
  const next = [...arr];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}

/**
 * Tốc độ tự cuộn (px mỗi khung hình) khi kéo gần mép trên/dưới khung xem trước.
 * Âm = cuộn lên, dương = cuộn xuống, 0 = ngoài vùng mép. Càng sát mép càng nhanh.
 */
export function autoScrollSpeed(y: number, height: number, edge = 64, max = 22): number {
  if (height <= 0 || edge <= 0) return 0;
  const e = Math.min(edge, height / 3);
  if (y < e) return -Math.ceil(max * Math.min(1, (e - y) / e));
  if (y > height - e) return Math.ceil(max * Math.min(1, (y - (height - e)) / e));
  return 0;
}

const isIdx = (v: unknown, n: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < n;

/** Kiểm tra tin nhắn đổi chỗ từ iframe so với danh sách id hiện tại (chống tin nhắn cũ / sai lệch). */
export function parseReorder(data: unknown, ids: readonly string[]): { from: number; to: number } | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  if (d.type !== 'danava-lp:reorder' || typeof d.id !== 'string') return null;
  if (!isIdx(d.from, ids.length) || !isIdx(d.to, ids.length) || d.from === d.to) return null;
  if (ids[d.from] !== d.id) return null;
  return { from: d.from, to: d.to };
}

/** Kiểm tra tin nhắn nút thanh công cụ: action trong danh sách cho phép, id có trong trang. */
export function parseAction(data: unknown, ids: readonly string[]): { id: string; action: PreviewAction } | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  if (d.type !== 'danava-lp:action' || typeof d.id !== 'string' || !ids.includes(d.id)) return null;
  if (!(PREVIEW_ACTIONS as readonly unknown[]).includes(d.action)) return null;
  return { id: d.id, action: d.action as PreviewAction };
}
