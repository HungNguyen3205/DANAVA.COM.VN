import '../../site-redwell.css';
import { siteURL, ORG_ID, breadcrumbLD } from '@/lib/seo';
import { seoPage } from '@/lib/seo-page';
import { JsonLd } from '@/components/site/blocks';
import { RedWellPage } from '@/components/site/RedWellPage';
import { REDWELL, REDWELL_URL } from '@/lib/redwell';

export const generateMetadata = seoPage('/giai-phap/redwell/');

export default function Page() {
  return (
    <>
      <JsonLd value={{
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'RedWell — Liệu pháp ánh sáng đỏ cao cấp',
        description: REDWELL.hero.lead,
        url: `${siteURL}/giai-phap/redwell/`,
        publisher: { '@id': ORG_ID },
        about: { '@type': 'WebSite', name: 'Redwell Therapy', url: REDWELL_URL }
      }} />
      <JsonLd value={breadcrumbLD([{ label: 'Trang chủ', href: '/' }, { label: 'Giải pháp', href: '/giai-phap/' }, { label: 'RedWell', href: '/giai-phap/redwell/' }])} />
      <RedWellPage />
    </>
  );
}
