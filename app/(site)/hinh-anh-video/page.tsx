import '../site-media.css';
import { breadcrumbLD, siteURL, ORG_ID } from '@/lib/seo';
import { seoPage } from '@/lib/seo-page';
import { getSiteContent } from '@/lib/database';
import { block } from '@/lib/blocks';
import { visibleMedia } from '@/lib/media-library';
import { JsonLd } from '@/components/site/blocks';
import { MediaPage } from '@/components/site/MediaPage';

export const generateMetadata = seoPage('/hinh-anh-video/');

export default async function Page() {
  const { data } = await getSiteContent();
  const { photos } = visibleMedia(block(data, 'media'));
  return (
    <>
      <JsonLd value={breadcrumbLD([{ label: 'Trang chủ', href: '/' }, { label: 'Về DANAVA', href: '/about/' }, { label: 'Hình ảnh & Video', href: '/hinh-anh-video/' }])} />
      <JsonLd value={{
        '@context': 'https://schema.org',
        '@type': 'ImageGallery',
        name: 'Hình ảnh & Video DANAVA',
        url: `${siteURL}/hinh-anh-video/`,
        publisher: { '@id': ORG_ID },
        image: photos.slice(0, 30).map(p => ({ '@type': 'ImageObject', contentUrl: `${siteURL}${p.image}`, ...(p.caption ? { caption: p.caption } : {}) }))
      }} />
      <MediaPage data={data} />
    </>
  );
}
