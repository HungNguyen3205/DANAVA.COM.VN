import { TemplateDetailPage, templateDetailMetadata } from '@/components/site/TemplateDetailPage';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params) {
  return templateDetailMetadata('website', (await params).slug);
}

/** /mau-website/<slug>/ — xem trước trực tiếp một mẫu + thông tin thiết kế + mẫu khác (components/site/TemplateDetailPage.tsx). */
export default async function Page({ params }: Params) {
  return <TemplateDetailPage type="website" slug={(await params).slug} />;
}
