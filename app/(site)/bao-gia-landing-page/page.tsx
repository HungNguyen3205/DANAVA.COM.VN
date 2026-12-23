import { absoluteURL, breadcrumbLD, ORG_ID } from '@/lib/seo';
// CSS riêng của trang báo giá landing page
import '../site-landing-quote.css';
import { seoPage } from '@/lib/seo-page';
import { getSiteContent } from '@/lib/database';
import { txt } from '@/lib/site-text';
import { parseVnd } from '@/lib/video-quote';
import { LANDING_PLANS } from '@/lib/landing-quote';
import { JsonLd } from '@/components/site/blocks';
import { LandingQuotePage } from '@/components/site/landing/LandingQuotePage';

const PATH = '/bao-gia-landing-page/';
export const generateMetadata = seoPage('/bao-gia-landing-page/');

/** Dịch vụ → Bảng giá thiết kế Landing Page (components/site/landing/LandingQuotePage.tsx, lib/landing-quote.ts). */
export default async function Page() {
  const { data } = await getSiteContent();
  const url = absoluteURL(PATH);
  const offers = LANDING_PLANS.map(p => ({ name: txt(data, `lpq.${p.id}.name`, p.name), price: parseVnd(txt(data, `lpq.${p.id}.price`, p.price)), from: !!txt(data, `lpq.${p.id}.from`, p.from ? 'Từ' : '').trim() }))
    .filter(o => Number.isFinite(o.price))
    .map(o => o.from
      ? { '@type': 'Offer', name: `Landing Page ${o.name}`, priceSpecification: { '@type': 'PriceSpecification', minPrice: o.price, priceCurrency: 'VND' }, url, availability: 'https://schema.org/InStock' }
      : { '@type': 'Offer', name: `Landing Page ${o.name}`, price: o.price, priceCurrency: 'VND', url, availability: 'https://schema.org/InStock' });
  const service = {
    '@context': 'https://schema.org', '@type': 'Service', name: 'Thiết kế Landing Page', url, serviceType: 'Thiết kế Landing Page',
    provider: { '@id': ORG_ID }, areaServed: { '@type': 'Country', name: 'Việt Nam' }, offers
  };
  return (
    <>
      <JsonLd value={breadcrumbLD([{ label: 'Trang chủ', href: '/' }, { label: 'Bảng giá thiết kế Landing Page', href: PATH }])} />
      <JsonLd value={service} />
      <LandingQuotePage data={data} />
    </>
  );
}
