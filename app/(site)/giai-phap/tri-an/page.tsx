import '../../site-tri-an.css';
import { siteURL, ORG_ID, breadcrumbLD } from '@/lib/seo';
import { seoPage } from '@/lib/seo-page';
import { JsonLd } from '@/components/site/blocks';
import { TriAnPage } from '@/components/site/TriAnPage';
import { TRI_AN, TRI_AN_URL } from '@/lib/tri-an';

export const generateMetadata = seoPage('/giai-phap/tri-an/');

export default function Page() {
  return (
    <>
      <JsonLd value={{
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'TRI ÂN — Cùng bạn chăm sóc đấng sinh thành',
        description: TRI_AN.hero.lead,
        url: `${siteURL}/giai-phap/tri-an/`,
        publisher: { '@id': ORG_ID },
        about: { '@type': 'WebSite', name: 'TRI ÂN', url: TRI_AN_URL, creator: { '@id': ORG_ID } }
      }} />
      <JsonLd value={breadcrumbLD([{ label: 'Trang chủ', href: '/' }, { label: 'Giải pháp', href: '/giai-phap/' }, { label: 'TRI ÂN', href: '/giai-phap/tri-an/' }])} />
      <TriAnPage />
    </>
  );
}
