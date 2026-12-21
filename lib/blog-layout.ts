/** Bố cục thẻ trên /blogs/. Thiếu cấu hình = giao diện tạp chí hiện có. */
import type { SiteData } from './content.ts';

export type BlogLayout = {
  mode: 'magazine' | 'grid' | 'list';
  columns: 2 | 3 | 4;
  gap: 'compact' | 'normal' | 'airy';
  imageRatio: 'original' | '16-9' | '4-3' | 'square';
  showExcerpt: boolean;
  showDate: boolean;
  showReadingTime: boolean;
  featuredPostId: string;
};

export const DEFAULT_BLOG_LAYOUT: Readonly<BlogLayout> = {
  mode: 'magazine', columns: 3, gap: 'normal', imageRatio: 'original',
  showExcerpt: true, showDate: true, showReadingTime: true, featuredPostId: ''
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
