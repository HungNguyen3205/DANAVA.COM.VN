import { absoluteURL, breadcrumbLD, ORG_ID } from '@/lib/seo';
// CSS riêng của trang (không tải ở các trang khác)
import '../site-combo.css';
import { seoPage } from '@/lib/seo-page';
import { getSiteContent } from '@/lib/database';
import { block } from '@/lib/blocks';
import { visiblePlans } from '@/lib/combo-gym';
import { JsonLd, faqLD } from '@/components/site/blocks';
import { ComboGymPage } from '@/components/site/combo/ComboGymPage';

export const generateMetadata = seoPage('/combo-phong-tap/');

/** Dịch vụ → Combo giải pháp phòng tập: Digital Marketing + Landing Page + DANAVA Studio + App hội viên (components/site/combo/). */
export default async function Page() {
  const { data } = await getSiteContent();
  const c = block(data, 'combo');
  const url = absoluteURL('/combo-phong-tap/');
  const offer = (name: string, price: number, monthly: boolean) => ({
    '@type': 'Offer', name, price, priceCurrency: 'VND', url, availability: 'https://schema.org/InStock',
    ...(monthly ? { priceSpecification: { '@type': 'UnitPriceSpecification', price, priceCurrency: 'VND', unitText: 'tháng', referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' } } } : {})
  });
  const service = {
    '@context': 'https://schema.org', '@type': 'Service', name: 'Combo Marketing & Phần mềm quản lý phòng tập', url,
    serviceType: 'Digital Marketing, thiết kế Landing Page và phần mềm quản lý phòng tập',
    provider: { '@id': ORG_ID }, areaServed: { '@type': 'Country', name: 'Việt Nam' },
    audience: { '@type': 'BusinessAudience', name: 'Chủ phòng Gym, Yoga, Pilates, Spa & Wellness, bể bơi' },
    offers: [offer(c.landing.name, c.landing.price, false), ...visiblePlans(c).map(p => offer(p.name, p.price, true))]
  };
  return (
    <>
      <JsonLd value={breadcrumbLD([{ label: 'Trang chủ', href: '/' }, { label: 'Setup phòng Gym', href: '/giai-phap/setup-van-hanh-phong-gym/' }, { label: 'Combo giải pháp phòng tập', href: '/combo-phong-tap/' }])} />
      <JsonLd value={service} />
      {c.faqs.length > 0 && <JsonLd value={faqLD(c.faqs)} />}
      <ComboGymPage data={data} />
    </>
  );
}
