import { notFound } from 'next/navigation';
import { SITE_PAGES, templateById } from '@/lib/web-templates';
import { getSiteContent } from '@/lib/database';
import { DEMOS } from '@/components/demo';
import { PagesBar } from '@/components/demo/PagesBar';

/**
 * /demo/<slug>/ — demo chạy thật của kho mẫu.
 * Mẫu website nhiều trang (SITE_PAGES): /demo/<slug>/<trang>/, kể cả màn hình quản trị /demo/<slug>/quan-tri/…;
 * các mẫu khác chỉ có trang gốc.
 */
type Params = { params: Promise<{ slug: string; path?: string[] }> };

export async function generateMetadata({ params }: Params) {
  const t = templateById((await getSiteContent()).data, (await params).slug);
  return t ? { title: `${t.brand} — demo ${t.name.toLowerCase()} | DANAVA`, robots: { index: false, follow: false } } : { robots: { index: false } };
}

export default async function Page({ params }: Params) {
  const { slug, path = [] } = await params;
  const Demo = DEMOS[slug];
  // Mẫu ẩn trong admin → không mở demo
  const t = templateById((await getSiteContent()).data, slug);
  if (!Demo || !t || t.kind !== 'demo' || !t.published) notFound();
  const page = path.join('/');
  const pages = SITE_PAGES[slug];
  if (page && !pages?.some(p => p.path === page)) notFound();
  return (
    <>
      <Demo page={page} />
      {pages && <PagesBar slug={slug} page={page} pages={pages} />}
    </>
  );
}
