import type { CSSProperties, ReactNode } from 'react';
import { blogLayout, type BlogLayout } from '@/lib/blog-layout';

/** Dùng chung giữa trang thật và bản xem trước trong quản trị. Nội dung vẫn có trong HTML. */
export function BlogGrid({ layout, children }: { layout?: Partial<BlogLayout>; children: ReactNode }) {
  const options = blogLayout(layout);
  const style = {
    '--blog-columns': options.columns,
    '--blog-gap': { compact: '14px', normal: '22px', airy: '32px' }[options.gap],
    '--blog-image-ratio': { original: '16 / 10', '16-9': '16 / 9', '4-3': '4 / 3', square: '1 / 1' }[options.imageRatio]
  } as CSSProperties;
  return <ul className="bl-grid" style={style} data-blog-layout={options.mode} data-blog-ratio={options.imageRatio}
    data-blog-excerpt={options.showExcerpt} data-blog-date={options.showDate} data-blog-reading={options.showReadingTime}>{children}</ul>;
}
