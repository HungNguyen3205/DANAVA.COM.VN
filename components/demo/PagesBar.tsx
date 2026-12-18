/**
 * Thanh nổi của mẫu website nhiều trang (/demo/<slug>/…): chuyển nhanh giữa Website và Quản trị, mở danh sách mọi trang.
 * Không phải một phần của thiết kế mẫu — kiểu trung tính, đặt góc dưới trái; ẩn khi chụp ảnh thẻ (scripts/mau-thumbs.mjs).
 * Dùng <details> nên không cần JavaScript.
 */
import Link from 'next/link';
import type { SitePage } from '@/lib/web-templates';

export function PagesBar({ slug, page, pages }: { slug: string; page: string; pages: SitePage[] }) {
  const href = (p: string) => `/demo/${slug}/${p ? `${p}/` : ''}`;
  const admin = page.startsWith('quan-tri');
  const site = pages.filter(p => !p.path.startsWith('quan-tri')), adm = pages.filter(p => p.path.startsWith('quan-tri'));
  const current = pages.find(p => p.path === page);
  return (
    <nav className="dm-pages" aria-label="Các trang của mẫu">
      <div className="dm-pages__mode">
        <Link href={href('')} aria-current={!admin ? 'true' : undefined}>Website</Link>
        <Link href={href('quan-tri')} aria-current={admin ? 'true' : undefined}>Quản trị</Link>
      </div>
      <details className="dm-pages__all">
        <summary><span>{current?.label ?? 'Trang chủ'}</span><i aria-hidden="true">▴</i></summary>
        <div className="dm-pages__menu">
          <p>Website</p>
          {site.map(p => <Link key={p.path} href={href(p.path)} aria-current={p.path === page ? 'page' : undefined}>{p.label}</Link>)}
          <p>Quản trị</p>
          {adm.map(p => <Link key={p.path} href={href(p.path)} aria-current={p.path === page ? 'page' : undefined}>{p.label}</Link>)}
        </div>
      </details>
    </nav>
  );
}
