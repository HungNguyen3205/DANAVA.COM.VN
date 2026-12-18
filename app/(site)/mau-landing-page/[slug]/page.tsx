import { TemplateDetailPage, templateDetailMetadata } from '@/components/site/TemplateDetailPage';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params) {
  return templateDetailMetadata('landing', (await params).slug);
}

/** /mau-landing-page/<slug>/ — xem trước trực tiếp một mẫu + thông tin thiết kế + mẫu khác (components/site/TemplateDetailPage.tsx). */
export default async function Page({ params }: Params) {
  return <TemplateDetailPage type="landing" slug={(await params).slug} />;
}
