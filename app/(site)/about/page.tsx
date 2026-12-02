import { breadcrumbLD } from '@/lib/seo';
import { seoPage } from '@/lib/seo-page';
import { getSiteContent } from '@/lib/database';
import { JsonLd } from '@/components/site/blocks';
import AboutPage from '@/components/site/AboutPage';

export const generateMetadata = seoPage('/about/');

export default async function Page() {
  const { data } = await getSiteContent();
  return (
    <>
      <JsonLd value={breadcrumbLD([{ label: 'Trang chủ', href: '/' }, { label: 'Về DANAVA', href: '/about/' }])} />
      <AboutPage data={data} />
    </>
  );
}
