import { breadcrumbLD, siteURL } from '@/lib/seo';
import { seoPage } from '@/lib/seo-page';
import { getSiteContent } from '@/lib/database';
import { JsonLd } from '@/components/site/blocks';
import { TemplatesPage } from '@/components/site/TemplatesPage';
import { publishedTemplates, templateHref } from '@/lib/web-templates';

export const generateMetadata = seoPage('/mau-landing-page/');

/** /mau-landing-page/ — Kho mẫu landing page (mẫu có type 'landing', lib/web-templates.ts). */
export default async function Page() {
  const { data } = await getSiteContent();
  return (
    <>
      <JsonLd value={breadcrumbLD([{ label: 'Trang chủ', href: '/' }, { label: 'Báo giá landing page', href: '/bao-gia-web/tro-chuyen/' }, { label: 'Kho mẫu landing page', href: '/mau-landing-page/' }])} />
      <JsonLd value={{
        '@context': 'https://schema.org', '@type': 'ItemList', name: 'Kho mẫu landing page DANAVA',
        itemListElement: publishedTemplates(data, 'landing').map((t, i) => { const h = templateHref(t); return { '@type': 'ListItem', position: i + 1, name: t.name, url: h.startsWith('/') ? siteURL + h : h }; })
      }} />
      <TemplatesPage data={data} type="landing" />
    </>
  );
}
