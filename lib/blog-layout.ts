/** Bố cục thẻ trên /blogs/. Thiếu cấu hình = giao diện tạp chí hiện có. */
import type { SiteData } from './content.ts';

/** Ô quảng cáo ở cột bên trang bài viết. Có ảnh = banner ảnh bấm được; không ảnh = thẻ chữ có nút. */
export type BlogAd = { title: string; text: string; button: string; href: string; image: string; tone: 'navy' | 'orange' };
/** Cột bên trang bài viết. ads rỗng = ô "Nhận tư vấn" mặc định. ads[0] ở đầu cột, ads[1] bám theo khi cuộn. */
export type BlogSidebar = { ads: BlogAd[]; search: boolean; topics: boolean; latest: boolean };
export const DEFAULT_BLOG_SIDEBAR: Readonly<BlogSidebar> = { ads: [], search: true, topics: true, latest: true };
export const BLOG_AD_MAX = 2;
export const EMPTY_AD: Readonly<BlogAd> = { title: '', text: '', button: '', href: '/lien-he/', image: '', tone: 'navy' };

/** Đường dẫn trong website (/…) hoặc https://. Không nhận javascript:, //, http:. */
export const safeHref = (v: unknown, max = 300) => typeof v === 'string' && v.length <= max && (/^\/(?!\/)[^\s]*$/.test(v) || /^https:\/\/[^\s]+$/.test(v));
const text = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;

export function validBlogAd(v: unknown): v is BlogAd {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const a = v as Record<string, unknown>;
  return Object.keys(a).every(k => ['title', 'text', 'button', 'href', 'image', 'tone'].includes(k))
    && text(a.title, 90) && text(a.text, 240) && text(a.button, 40) && safeHref(a.href)
    && (a.image === '' || safeHref(a.image)) && (a.tone === 'navy' || a.tone === 'orange')
    && !!((a.title as string).trim() || (a.image as string)) && (!!(a.image as string) || !!(a.button as string).trim());
}

export function validBlogSidebar(v: unknown): v is BlogSidebar {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const x = v as Record<string, unknown>;
  return Object.keys(x).every(k => ['ads', 'search', 'topics', 'latest'].includes(k))
    && Array.isArray(x.ads) && x.ads.length <= BLOG_AD_MAX && x.ads.every(validBlogAd)
    && typeof x.search === 'boolean' && typeof x.topics === 'boolean' && typeof x.latest === 'boolean';
}

export type BlogLayout = {
  mode: 'magazine' | 'grid' | 'list';
  columns: 2 | 3 | 4;
  gap: 'compact' | 'normal' | 'airy';
  imageRatio: 'original' | '16-9' | '4-3' | 'square';
  showExcerpt: boolean;
  showDate: boolean;
  showReadingTime: boolean;
  featuredPostId: string;
  sidebar: BlogSidebar;
};

export const DEFAULT_BLOG_LAYOUT: Readonly<BlogLayout> = {
  mode: 'magazine', columns: 3, gap: 'normal', imageRatio: 'original',
  showExcerpt: true, showDate: true, showReadingTime: true, featuredPostId: '',
  sidebar: DEFAULT_BLOG_SIDEBAR
};

export function validBlogLayout(value: unknown): value is Partial<BlogLayout> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.entries(value).every(([key, v]) => {
    switch (key) {
      case 'mode': return v === 'magazine' || v === 'grid' || v === 'list';
      case 'columns': return v === 2 || v === 3 || v === 4;
      case 'gap': return v === 'compact' || v === 'normal' || v === 'airy';
      case 'imageRatio': return v === 'original' || v === '16-9' || v === '4-3' || v === 'square';
      case 'showExcerpt': case 'showDate': case 'showReadingTime': return typeof v === 'boolean';
      case 'featuredPostId': return typeof v === 'string' && v.length <= 100;
      case 'sidebar': return validBlogSidebar(v);
      default: return false;
    }
  });
}

export function blogLayout(value?: Partial<BlogLayout> | null): BlogLayout {
  return { ...DEFAULT_BLOG_LAYOUT, ...(validBlogLayout(value) ? value : {}) };
}

/** Xuất bản CHỈ bố cục; bản nháp của bài viết và các khu vực khác vẫn được giữ. */
export function planBlogLayout(published: SiteData, working: SiteData, layout: BlogLayout) {
  const next = { ...published, blogLayout: layout };
  const draft = { ...working, blogLayout: layout };
  return { data: next, keepDraft: JSON.stringify(next) === JSON.stringify(draft) ? null : draft };
}
