import { absoluteURL, breadcrumbLD, ORG_ID } from '@/lib/seo';
// CSS riêng của 3 trang báo giá video
import '../site-video-quote.css';
import { seoPage } from '@/lib/seo-page';
import { getSiteContent } from '@/lib/database';
import { txt } from '@/lib/site-text';
import { parseCount, parseVnd, videoPage } from '@/lib/video-quote';
import { JsonLd } from '@/components/site/blocks';
import { VideoQuotePage } from '@/components/site/video/VideoQuotePage';

export const generateMetadata = seoPage('/bao-gia-video-ai-yoga/');

/** Dịch vụ → Báo giá video: Video AI cho ngành Yoga (components/site/video/VideoQuotePage.tsx, lib/video-quote.ts). */
export default async function Page() {
  const { data } = await getSiteContent();
  const page = videoPage('ai');
  const url = absoluteURL(page.path);
  const offers = page.tiers.map((t, i) => ({ name: txt(data, `videoq.ai.t${i + 1}-name`, t.name), price: parseVnd(txt(data, `videoq.ai.t${i + 1}-price`, t.price)) }))
    .filter(o => Number.isFinite(o.price) && Number.isFinite(parseCount(o.name)))
    .map(o => ({ '@type': 'Offer', name: o.name, price: o.price, priceCurrency: 'VND', url, availability: 'https://schema.org/InStock' }));
  const service = {
    '@context': 'https://schema.org', '@type': 'Service', name: 'Video AI cho ngành Yoga', url, serviceType: 'Sản xuất video',
    provider: { '@id': ORG_ID }, areaServed: { '@type': 'Country', name: 'Việt Nam' }, offers
  };
  return (
    <>
      <JsonLd value={breadcrumbLD([{ label: 'Trang chủ', href: '/' }, { label: 'Video AI cho ngành Yoga', href: page.path }])} />
      <JsonLd value={service} />
      <VideoQuotePage data={data} kind="ai" />
    </>
  );
}
