import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageView } from '@/components/builder/site/BwSite';
import { publishedBySlug } from '@/lib/builder/store';
import { siteURL } from '@/lib/seo';

export const dynamic = 'force-dynamic';
type P = { params: Promise<{ site: string; path?: string[] }> };

async function load({ params }: P) {
  const { site, path = [] } = await params;
  if (path.length > 1) return null;
  const pub = await publishedBySlug(site).catch(() => null);
  if (!pub) return null;
  const page = pub.doc.pages.find(p => p.path === (path[0] || ''));
  return page ? { ...pub, page, slug: site } : null;
}

export async function generateMetadata(props: P): Promise<Metadata> {
  const x = await load(props);
  if (!x) return { title: 'Không tìm thấy trang', robots: { index: false, follow: false } };
  const { page, doc, slug } = x;
  const url = `${siteURL}/s/${slug}/${page.path ? page.path + '/' : ''}`;
  const title = page.seo.title || (page.path ? `${page.title} | ${doc.theme.brand}` : doc.theme.brand);
  const image = page.seo.image || doc.pages[0]?.seo.image || '';
  return {
    // Tiêu đề tuyệt đối: không gắn hậu tố "| DANAVA Solutions" của website chính
    title: { absolute: title },
    description: page.seo.description || undefined,
    alternates: { canonical: url },
    // Môi trường thử nghiệm: không cho lập chỉ mục. Bản chính thức (tên miền riêng) sẽ bỏ noindex và có sitemap riêng.
    robots: { index: false, follow: false },
    openGraph: { title, description: page.seo.description || undefined, url, siteName: doc.theme.brand, ...(image ? { images: [{ url: image }] } : {}) },
    icons: doc.theme.logo ? { icon: doc.theme.logo } : undefined
  };
}

export default async function Page(props: P) {
  const x = await load(props);
  if (!x) notFound();
  return <PageView ctx={{ doc: x.doc, page: x.page, base: `/s/${x.slug}`, mode: 'public', slug: x.slug }} />;
}
