import { seoPage } from '@/lib/seo-page';
import { WebPricingPage } from '@/components/site/WebPricingPage';

export const generateMetadata = seoPage('/bao-gia-web/');

export default function Page() {
  return <WebPricingPage />;
}
