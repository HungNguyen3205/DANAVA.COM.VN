/**
 * Bình luận bài blog (phần thuần, dùng được ở cả trình duyệt lẫn máy chủ — không import node:*).
 * Khách gửi bình luận → trạng thái "Chờ duyệt"; chỉ hiện công khai sau khi quản trị viên duyệt.
 * Quản trị viên duyệt / ẩn / sửa / xoá và trả lời với tên DANAVA (trả lời hiện ngay).
 * Phần lưu trữ: lib/blog-comments-db.ts. Email khách chỉ quản trị viên thấy, không bao giờ trả ra API công khai.
 */

export const COMMENT_STATUSES = ['pending', 'approved', 'hidden'] as const;
export type CommentStatus = (typeof COMMENT_STATUSES)[number];
export const COMMENT_STATUS_LABEL: Record<CommentStatus, string> = { pending: 'Chờ duyệt', approved: 'Đã duyệt', hidden: 'Đã ẩn' };
export const isCommentStatus = (v: unknown): v is CommentStatus => typeof v === 'string' && (COMMENT_STATUSES as readonly string[]).includes(v);

export const COMMENT_LIMITS = { nameMin: 2, nameMax: 80, bodyMin: 3, bodyMax: 2000, emailMax: 200, maxLinks: 3, requestBytes: 8000 } as const;
/** Tên hiển thị của câu trả lời từ quản trị viên */
export const STAFF_NAME = 'DANAVA';
/** Mã bình luận do máy chủ sinh: c_<thời gian base36>_<ngẫu nhiên> */
export const COMMENT_ID = /^c_[a-z0-9]{1,12}_[a-z0-9]{4,12}$/;

/** Bản ghi đầy đủ (chỉ quản trị viên) */
export type CommentRecord = {
  id: string; postId: string; parentId: string | null;
  name: string; email: string; body: string;
  status: CommentStatus; isStaff: boolean;
  createdAt: number; updatedAt: number; approvedBy: string;
};
/** Bình luận công khai: không có email, không có trạng thái */
export type PublicComment = { id: string; name: string; body: string; createdAt: number; isStaff: boolean; replies: PublicReply[] };
export type PublicReply = Omit<PublicComment, 'replies'>;

/** Bỏ ký tự điều khiển (giữ xuống dòng), chuẩn hoá xuống dòng, bỏ khoảng trắng thừa cuối dòng, tối đa 2 dòng trống liên tiếp. */
export function cleanBody(v: unknown): string {
  if (typeof v !== 'string') return '';
  return v.normalize('NFC')
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
/** Tên một dòng: bỏ ký tự điều khiển, gộp khoảng trắng */
export function cleanName(v: unknown): string {
  if (typeof v !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return v.normalize('NFC').replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, ' ').replace(/\s+/g, ' ').trim();
}
const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;
/** Số đường link trong văn bản (http(s)://, www., hoặc tên miền dạng abc.com/…) */
export const countLinks = (s: string) => (s.match(/(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|vn|info|biz|xyz|top|ru|cn|io|co)\b(?:\/\S*)?/gi) || []).length;

export type CommentInput = { slug: string; name: string; email: string; body: string };

/** Kiểm tra bình luận khách gửi. Trả về chuỗi = thông báo lỗi tiếng Việt. Không kiểm tra ô bẫy (route xử lý riêng). */
export function parseCommentInput(v: unknown): CommentInput | string {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return 'Dữ liệu không hợp lệ.';
  const o = v as Record<string, unknown>;
  const slug = typeof o.slug === 'string' ? o.slug : '';
  if (!slug || slug.length > 150 || !/^[a-z0-9-]+$/.test(slug)) return 'Không tìm thấy bài viết.';
  const name = cleanName(o.name);
  if (name.length < COMMENT_LIMITS.nameMin) return 'Vui lòng nhập tên (ít nhất 2 ký tự).';
  if (name.length > COMMENT_LIMITS.nameMax) return 'Tên tối đa 80 ký tự.';
  if (countLinks(name)) return 'Tên không được chứa đường link.';
  const email = typeof o.email === 'string' ? o.email.trim().toLowerCase() : '';
  if (email && (email.length > COMMENT_LIMITS.emailMax || !EMAIL.test(email))) return 'Email chưa đúng định dạng (có thể để trống).';
  const body = cleanBody(o.body);
  if (body.length < COMMENT_LIMITS.bodyMin) return 'Vui lòng nhập nội dung bình luận (ít nhất 3 ký tự).';
  if (body.length > COMMENT_LIMITS.bodyMax) return 'Bình luận tối đa 2000 ký tự.';
  if (countLinks(body) > COMMENT_LIMITS.maxLinks) return 'Bình luận có quá nhiều đường link. Vui lòng bớt link rồi gửi lại.';
  return { slug, name, email, body };
}

/** Nội dung quản trị viên sửa / trả lời: cùng giới hạn độ dài, không giới hạn số link. */
export function parseStaffBody(v: unknown): string | { error: string } {
  const body = cleanBody(v);
  if (body.length < COMMENT_LIMITS.bodyMin) return { error: 'Nội dung tối thiểu 3 ký tự.' };
  if (body.length > COMMENT_LIMITS.bodyMax) return { error: 'Nội dung tối đa 2000 ký tự.' };
  return body;
}

/**
 * Bình luận công khai của một bài: chỉ bình luận gốc đã duyệt, kèm các trả lời đã duyệt của nó (cũ → mới).
 * Trả lời mà bình luận gốc chưa duyệt / đã ẩn / đã xoá thì không hiện. Bỏ email và trạng thái.
 */
export function toPublicThreads(rows: readonly CommentRecord[]): PublicComment[] {
  const ok = rows.filter(r => r.status === 'approved');
  const pick = (r: CommentRecord): PublicReply => ({ id: r.id, name: r.isStaff ? STAFF_NAME : r.name, body: r.body, createdAt: r.createdAt, isStaff: r.isStaff });
  const byTime = (a: CommentRecord, b: CommentRecord) => a.createdAt - b.createdAt || a.id.localeCompare(b.id);
  const roots = ok.filter(r => !r.parentId).sort(byTime);
  return roots.map(r => ({ ...pick(r), replies: ok.filter(x => x.parentId === r.id).sort(byTime).map(pick) }));
}

/** Tổng số bình luận đang hiện (gốc + trả lời) */
export const publicCount = (threads: readonly PublicComment[]) => threads.reduce((n, t) => n + 1 + t.replies.length, 0);

/** Đếm theo trạng thái cho các tab admin */
export type CommentCounts = Record<CommentStatus, number> & { all: number };
export function countByStatus(rows: readonly { status: string; n: number | string }[]): CommentCounts {
  const c: CommentCounts = { pending: 0, approved: 0, hidden: 0, all: 0 };
  for (const r of rows) if (isCommentStatus(r.status)) c[r.status] += Math.max(0, Number(r.n) || 0);
  c.all = c.pending + c.approved + c.hidden;
  return c;
}

/** Mã bài (ổn định khi đổi đường dẫn) của bài ĐÃ ĐĂNG có slug này; nháp / bài lưu trữ / không có → ''. */
export function commentPostId(posts: readonly { id: string; slug: string; published: boolean; archived?: boolean }[], slug: string): string {
  if (!slug || slug.length > 150 || !/^[a-z0-9-]+$/.test(slug)) return '';
  const p = posts.find(x => x.slug === slug);
  return p && p.published && !p.archived ? p.id : '';
}
