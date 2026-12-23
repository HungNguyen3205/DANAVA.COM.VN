/*
 * DANAVA NEWS – nút nổi bên trái màn hình (đối xứng nút Liên hệ bên phải), bấm mở bảng "Sự kiện nổi bật".
 * Lưu ở SiteData.news (trường cấp cao nhất riêng như combo/media: bản build cũ bỏ qua và giữ nguyên).
 * Sửa trong Quản trị → Website → Trang → Trang chủ → DANAVA NEWS.
 *
 * Danh sách tin trống = tự lấy các bài Blogs mới nhất (nội dung thật), không tự đặt ưu đãi hay sự kiện.
 */
import { safeHref } from './blog-layout.ts';
import { sentenceCase } from './sentence-case.ts';
import type { SiteData } from './content.ts';

export const NEWS_KINDS = [
  { value: 'su-kien', label: 'Sự kiện' },
  { value: 'tin-tuc', label: 'Tin tức' },
  { value: 'uu-dai', label: 'Ưu đãi' }
] as const;
export type NewsKind = (typeof NEWS_KINDS)[number]['value'];

export type NewsItem = { kind: string; title: string; text: string; image: string; href: string; visible: boolean };

export const NEWS_MAX_ITEMS = 8;
/** Số bài Blogs tự lấy khi chưa nhập tin */
export const NEWS_AUTO_POSTS = 3;

export const NEWS = {
  enabled: true,
  /** Chú thích cạnh nút (hiện khi rê chuột) */
  label: 'DANAVA NEWS',
  heading: 'Sự kiện nổi bật',
  allLabel: 'Xem tất cả',
  allHref: '/blogs/',
  items: [] as NewsItem[]
};
export type NewsData = typeof NEWS;

/** Mẫu cấu trúc đầy đủ (danh sách có một phần tử) để kiểm tra dữ liệu lưu (lib/blocks.ts). */
export const NEWS_SAMPLE: NewsData = { ...NEWS, items: [{ kind: 'su-kien', title: '', text: '', image: '', href: '/', visible: true }] };

const IMAGE = /^\/assets\/[a-zA-Z0-9/_.-]+\.(webp|png|jpe?g|gif|svg)$/;

export function newsError(v: NewsData): string {
  if (!Array.isArray(v.items) || v.items.length > NEWS_MAX_ITEMS) return `DANAVA NEWS: tối đa ${NEWS_MAX_ITEMS} tin.`;
  if (v.heading.length > 60 || v.label.length > 40 || v.allLabel.length > 30) return 'DANAVA NEWS: tiêu đề hoặc nhãn quá dài.';
  if (v.allHref && !safeHref(v.allHref)) return 'DANAVA NEWS: link "Xem tất cả" cần bắt đầu bằng / (trong website) hoặc https://.';
  for (const [i, x] of v.items.entries()) {
    const name = `DANAVA NEWS, tin ${i + 1}`;
    if (!NEWS_KINDS.some(k => k.value === x.kind)) return `${name}: loại tin không hợp lệ.`;
    if (!x.title.trim()) return `${name}: cần có tiêu đề.`;
    if (x.title.length > 90 || x.text.length > 160) return `${name}: tiêu đề tối đa 90 ký tự, mô tả tối đa 160 ký tự.`;
    if (!safeHref(x.href)) return `${name}: đường dẫn cần bắt đầu bằng / (trong website) hoặc https://.`;
    if (x.image && (!IMAGE.test(x.image) || x.image.includes('..'))) return `${name}: hãy tải ảnh lên hoặc dùng đường dẫn /assets/….`;
  }
  return '';
}

/** Một dòng trong bảng (đã chuẩn hóa cho giao diện). */
export type NewsRow = { kind: NewsKind; title: string; text: string; image: string; href: string };

/** Các tin đang hiện: tin quản trị viên nhập, hoặc bài Blogs mới nhất khi chưa nhập tin nào. */
export function newsRows(news: NewsData, data: Pick<SiteData, 'posts'>): NewsRow[] {
  const own = news.items.filter(x => x.visible && x.title.trim());
  if (news.items.length) return own.map(x => ({ kind: x.kind as NewsKind, title: x.title, text: x.text, image: x.image, href: x.href }));
  return data.posts
    .filter(p => p.published && !p.archived)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, NEWS_AUTO_POSTS)
    .map(p => ({ kind: 'tin-tuc' as const, title: sentenceCase(p.title), text: p.category || '', image: p.image || '', href: `/blogs/${p.slug}/` }));
}
