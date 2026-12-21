/** Kiểu dữ liệu và danh sách thao tác của Trợ lý AI bài viết, dùng chung trình duyệt và máy chủ. */
export const AI_OPS = [
  { id: 'ro', name: 'Viết rõ hơn', mode: 'thay' },
  { id: 'gon', name: 'Rút gọn', mode: 'thay' },
  { id: 'mo-rong', name: 'Mở rộng có căn cứ', mode: 'thay' },
  { id: 'checklist', name: 'Chuyển thành checklist', mode: 'thay' },
  { id: 'bang', name: 'Chuyển thành bảng', mode: 'thay' },
  { id: 'vi-du', name: 'Gợi ý ví dụ', mode: 'them' },
  { id: 'cau-hoi', name: 'Câu hỏi độc giả hay hỏi', mode: 'them' },
  { id: 'cta', name: 'Gợi ý kêu gọi hành động', mode: 'them' },
  { id: 'nguon', name: 'Kiểm tra chỗ thiếu nguồn', mode: 'doc' }
] as const;
export type AiOp = (typeof AI_OPS)[number]['id'];

export type AiTask = 'goc' | 'dan-y' | 'viet-phan' | 'viet-bai' | 'seo' | 'kiem-chung' | 'sua' | 'nguon';
export type AiAngles = { angles: { angle: string; adds: string; titles: string[] }[] };
export type AiOutline = { gain: string; outline: string; missing: string[] };
export type AiBody = { body: string; checks: string[] };
export type AiMeta = { title: string; topicId: string; excerpt: string; seoTitle: string; seoDescription: string; tags: string[]; links: { path: string; label: string; anchor: string; why: string }[] };
export type AiChecks = { checks: string[] };
export type AiSource = { url: string; title: string; excerpt: string; readAt: number };
