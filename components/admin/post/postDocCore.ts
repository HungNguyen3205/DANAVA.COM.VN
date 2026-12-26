/**
 * Phần thuần của trạng thái bài đang soạn (không React, không trình duyệt) — usePostDoc.ts dùng lại, có test ở tests/post-preserve.test.ts.
 *  - Bài cũ (format trống) chỉ đổi sang dạng khối khi nội dung thật sự bị sửa (touched); sửa thông tin bài (tiêu đề, ảnh bìa…) giữ nguyên body.
 *  - Hoàn tác / làm lại: danh sách bản chụp Doc; cùng tag trong 1,2 giây được gộp thành một bước (gõ chữ).
 */
import type { Post } from '../../../lib/content.ts';
import { blocksOf, serializeBlocks, type ArticleBlock } from '../../../lib/article.ts';

export type Item = { key: string; b: ArticleBlock };
export type Doc = { post: Post; items: Item[]; touched: boolean };

let n = 0;
export const newKey = () => `k${Date.now().toString(36)}${(n++).toString(36)}`;
export const toItems = (blocks: ArticleBlock[]): Item[] => blocks.map(b => ({ key: newKey(), b }));
/** Danh sách khối vừa đọc từ body, chưa ai sửa (mọi thao tác sửa khối đều tạo mảng mới). */
const pristine = new WeakSet<Item[]>();
/**
 * Bài gửi lên máy chủ: chưa sửa nội dung → body giữ nguyên từng ký tự (bài cũ, và cả bài khối viết chưa chuẩn — tránh báo "chưa lưu"
 * ngay khi mở và tránh viết lại body ngầm). Đã sửa → ghi lại từ các khối (bài cũ chuyển sang dạng 2).
 * Bài khối chỉ giữ body cũ khi mảng khối đúng là mảng vừa đọc ra, nên nơi nào đổi khối mà quên touched vẫn được ghi lại.
 */
export const toPost = (d: Doc): Post => (d.touched || (d.post.format === 2 && !pristine.has(d.items)) ? { ...d.post, format: 2, body: serializeBlocks(d.items.map(i => i.b)) } : d.post);
export const openDoc = (post: Post): Doc => {
  const blocks = toItems(blocksOf(post)), items = blocks.length ? blocks : toItems([{ t: 'p', text: '' }]);
  pristine.add(items);
  return { post, items, touched: false };
};

/** Nội dung bài dạng chuỗi để so sánh, không phụ thuộc thứ tự trường. */
export const stamp = (p: Post | null | undefined): string => (p ? JSON.stringify(Object.entries(p).filter(([, v]) => v !== undefined && v !== '').sort(([a], [b]) => (a < b ? -1 : 1))) : '');

/** Sửa thông tin bài (không đụng khối, không đổi touched). */
export const editMeta = (d: Doc, patch: Partial<Post>): Doc => ({ ...d, post: { ...d.post, ...patch } });
/** Sửa khối: danh sách không đổi → null (không tạo bước hoàn tác); rỗng → một đoạn trống; luôn đánh dấu touched. */
export const editItems = (d: Doc, fn: (items: Item[]) => Item[]): Doc | null => {
  const items = fn(d.items);
  return items === d.items ? null : { ...d, items: items.length ? items : toItems([{ t: 'p', text: '' }]), touched: true };
};

/* ------------------------------------------------------- Hoàn tác / làm lại */
export const HISTORY = 100;
export type History = { past: Doc[]; future: Doc[]; tag: string; at: number };
export const emptyHistory = (): History => ({ past: [], future: [], tag: '', at: 0 });
/** Ghi bước trước khi đổi `cur` thành bản mới. */
export const record = (h: History, cur: Doc, tag: string, now: number): History => ({
  past: !tag || tag !== h.tag || now - h.at > 1200 ? [...h.past.slice(-HISTORY + 1), cur] : h.past,
  future: [], tag, at: now
});
/** Lùi (undo) hoặc tiến (redo) một bước từ `cur`. Hết bước → null. */
export const stepHistory = (h: History, cur: Doc, dir: 'undo' | 'redo'): { h: History; doc: Doc } | null => {
  const from = dir === 'undo' ? h.past : h.future, to = dir === 'undo' ? h.future : h.past;
  const doc = from[from.length - 1];
  if (!doc) return null;
  const rest = from.slice(0, -1), moved = [...to, cur];
  return { doc, h: dir === 'undo' ? { past: rest, future: moved, tag: '', at: 0 } : { past: moved, future: rest, tag: '', at: 0 } };
};
