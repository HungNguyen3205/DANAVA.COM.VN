/**
 * Năm danh mục chính của blog, loại nội dung, thẻ gợi ý và kế hoạch chuyển từ danh mục cũ.
 * Không tự chạy: quản trị viên xem trước ở Bài viết → Danh mục rồi áp dụng vào BẢN NHÁP (applyTaxonomy), xuất bản sau.
 * Danh mục tương đương đang có được dùng lại theo mã (id) nên bài viết, bản dịch và liên kết theo mã không mất.
 */
import type { Post, SiteData, Topic } from './content.ts';
import { ARCHIVE_TOPIC } from './content-defaults.ts';

export const MAIN_TOPICS: (Omit<Topic, 'published'> & { tags: string[] })[] = [
  { id: 'van-hanh-phong-tap', slug: 'van-hanh-doanh-nghiep', name: 'Vận hành doanh nghiệp', description: 'Quy trình, biểu mẫu và kinh nghiệm vận hành cho Gym, Yoga, Pilates, Spa và doanh nghiệp dịch vụ.', serviceIds: ['studio'],
    tags: ['Quy trình SOP', 'CRM', 'Chăm sóc khách hàng', 'Quản lý hội viên', 'Báo cáo quản trị'] },
  { id: 'marketing-truyen-thong', slug: 'marketing-truyen-thong', name: 'Marketing & Truyền thông', description: 'Nội dung, mạng xã hội, quảng cáo, thương hiệu và sự kiện cho doanh nghiệp dịch vụ.', serviceIds: ['marketing', 'events'],
    tags: ['Content marketing', 'Mạng xã hội', 'Quảng cáo trực tuyến', 'Thương hiệu', 'Sự kiện doanh nghiệp'] },
  { id: 'ung-dung-ai-tu-dong-hoa', slug: 'ung-dung-ai-tu-dong-hoa', name: 'Ứng dụng AI & Tự động hóa', description: 'Cách dùng AI và tự động hóa vào công việc hằng ngày của doanh nghiệp dịch vụ.', serviceIds: ['studio', 'website'],
    tags: ['ChatGPT', 'Gemini', 'Chatbot AI', 'AI cho marketing', 'Tự động hóa công việc'] },
  { id: 'website', slug: 'website-seo', name: 'Website & SEO', description: 'Website, landing page, tên miền, SEO và đo lường cho doanh nghiệp.', serviceIds: ['website'],
    tags: ['Landing page', 'SEO nội dung', 'SEO địa phương', 'Tối ưu chuyển đổi', 'Đo lường website'] },
  { id: 'yoga-wellness', slug: 'suc-khoe-kinh-doanh-wellness', name: 'Sức khỏe & Kinh doanh Wellness', description: 'Chất lượng dịch vụ, trải nghiệm khách và kinh doanh trong ngành sức khỏe, wellness.', serviceIds: ['community'],
    tags: ['Gym', 'Yoga', 'Pilates', 'Spa', 'Wellness doanh nghiệp'] }
];
/** Danh mục chạm tới sức khỏe: cần nguồn và người có chuyên môn kiểm tra trước khi đăng. */
export const HEALTH_TOPIC = 'yoga-wellness';
export const INDUSTRY_TAGS = MAIN_TOPICS[4].tags;

export const POST_KINDS = { 'huong-dan': 'Hướng dẫn', 'bieu-mau': 'Biểu mẫu', 'case-study': 'Case study', 'tin-danava': 'Tin DANAVA' } as const;
export type PostKind = keyof typeof POST_KINDS;

const isMain = (id?: string) => MAIN_TOPICS.some(t => t.id === id);
/** Đã đủ năm danh mục đúng tên và đường dẫn chưa. */
export const taxonomyReady = (d: SiteData) => MAIN_TOPICS.every(m => (d.topics || []).some(t => t.id === m.id && t.slug === m.slug && t.name === m.name));
/** Danh mục chọn được khi viết bài: năm danh mục chính (nếu đã áp dụng) + danh mục bài đang dùng. */
export function topicChoices(d: SiteData, current?: string): Topic[] {
  const all = d.topics || [];
  return taxonomyReady(d) ? all.filter(t => isMain(t.id) || t.id === current) : all;
}

/** Thẻ đã dùng trong mọi bài, nhiều nhất trước (để dùng lại thay vì tạo thẻ mới). */
export function usedTags(d: Pick<SiteData, 'posts'>): string[] {
  const n = new Map<string, number>();
  for (const p of d.posts) for (const t of p.tags || []) n.set(t, (n.get(t) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).map(x => x[0]);
}

export type Review = { id: string; title: string; from: string; suggest: string; kind: PostKind | ''; why: string };

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase();

/**
 * Bài nằm ngoài năm danh mục, kèm gợi ý theo tiêu đề. Chỉ là gợi ý: người quản trị chọn từng bài.
 * Bài trong mục Lưu trữ giữ nguyên, không đưa vào danh sách.
 */
export function reviewList(d: SiteData): Review[] {
  const name = (id?: string) => (d.topics || []).find(t => t.id === id)?.name || 'Chưa phân loại';
  return d.posts.filter(p => !p.archived && p.topicId !== ARCHIVE_TOPIC && !isMain(p.topicId)).map(p => {
    const t = ` ${fold(`${p.title} ${p.category}`).replace(/[^a-z0-9]+/g, ' ')} `;
    const has = (...w: string[]) => w.some(x => t.includes(` ${x} `));
    let suggest = '', why = 'Không đủ căn cứ từ tiêu đề, cần đọc bài để quyết định';
    if (has('yoga', 'thien', 'pilates', 'gym', 'spa', 'wellness', 'cong nang luong')) { suggest = 'yoga-wellness'; why = 'Tiêu đề về yoga / wellness'; }
    else if (has('website', 'ten mien', 'seo', 'landing')) { suggest = 'website'; why = 'Tiêu đề về website'; }
    else if (has('marketing', 'quang cao', 'thuong hieu', 'truyen thong')) { suggest = 'marketing-truyen-thong'; why = 'Tiêu đề về marketing'; }
    return { id: p.id, title: p.title, from: name(p.topicId), suggest, why, kind: p.kind || (p.topicId === 'tin-hoat-dong' ? 'tin-danava' : '') };
  });
}

/**
 * Áp năm danh mục + các bài đã chọn (choice: mã bài → danh mục, loại). Chạy lại nhiều lần cho cùng kết quả.
 * Không đổi slug, nội dung, ngày của bài; không xóa danh mục cũ; không đổi trạng thái index.
 */
export function applyTaxonomy(d: SiteData, choice: Record<string, { topicId: string; kind?: PostKind | '' }> = {}): SiteData {
  const old = d.topics || [];
  const main = MAIN_TOPICS.map(({ tags: _tags, ...m }): Topic => {
    const cur = old.find(t => t.id === m.id) || old.find(t => t.slug === m.slug);
    if (!cur) return { ...m, serviceIds: m.serviceIds.filter(id => d.services.some(s => s.id === id)), published: true };
    // Đã đúng tên và đường dẫn → giữ mọi chỉnh sửa của quản trị viên
    if (cur.slug === m.slug && cur.name === m.name) return cur;
    return { ...cur, slug: m.slug, name: m.name, description: m.description, seoTitle: undefined, seoDescription: undefined };
  });
  const ids = new Set(main.map(t => t.id));
  return {
    ...d,
    topics: [...main, ...old.filter(t => !ids.has(t.id))],
    posts: d.posts.map((p): Post => {
      const c = choice[p.id];
      return c && ids.has(c.topicId) ? { ...p, topicId: c.topicId, ...(c.kind ? { kind: c.kind } : {}) } : p;
    })
  };
}
