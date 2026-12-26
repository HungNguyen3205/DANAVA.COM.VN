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

export type AiTask = 'goc' | 'dan-y' | 'viet-phan' | 'viet-bai' | 'seo' | 'kiem-chung' | 'sua' | 'nguon' | 'cho-anh' | 'sua-seo';
export type AiAngles = { angles: { angle: string; adds: string; titles: string[] }[] };
export type AiOutline = { gain: string; outline: string; missing: string[] };
export type AiBody = { body: string; checks: string[] };
export type AiMeta = { title: string; topicId: string; excerpt: string; seoTitle: string; seoDescription: string; tags: string[]; links: { path: string; label: string; anchor: string; why: string }[] };
export type AiChecks = { checks: string[] };
export type AiSource = { url: string; title: string; excerpt: string; readAt: number };
/** Gợi ý chỗ đặt ảnh: afterHeading = chữ đúng của một đề mục H2/H3 trong bài ('' = sau đoạn mở đầu); hint = ảnh nên chụp/chọn; ratio = khung ảnh (16:9 | 4:3 | 1:1 | 3:4). */
export type AiImageSpots = { spots: { afterHeading: string; hint: string; ratio: '16:9' | '4:3' | '1:1' | '3:4' }[] };
/** Sửa theo gợi ý SEO: findings = gợi ý máy chủ đã chạy lại; trường rỗng = không đề xuất. fixes: chữ mới cho một đoạn/đề mục (before = chữ cũ, để kiểm tra đã đổi chưa). */
export type AiSeoFix = { findings: string[]; seoTitle: string; seoDescription: string; excerpt: string; slug: string; fixes: { block: number; kind: 'p' | 'h'; before: string; text: string; why: string }[] };
