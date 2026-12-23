import { notFound } from 'next/navigation';
import '../../site-webinar.css';
import { seo } from '@/lib/seo';
import { getSiteContent } from '@/lib/database';
import { webinarPage } from '@/lib/webinar-view';
import { WebinarLanding } from '@/components/site/webinar/WebinarLanding';

/** Trang một webinar, ví dụ /webinar/danava-studio/. Lịch và số suất đọc trực tiếp từ database mỗi lần tải. */
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = await webinarPage(slug).catch(() => null);
  if (!p) return { title: 'Không tìm thấy trang', robots: { index: false, follow: false } };
  const c = p.webinar.content;
  return seo(c.seo.title || c.title, c.seo.description || c.summary, `/webinar/${p.webinar.slug}/`, c.seo.image || c.thumb, { noindex: p.gate.preview || p.webinar.status !== 'published' });
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const [p, { data }] = await Promise.all([webinarPage(slug), getSiteContent()]);
  if (!p) notFound();
  return <WebinarLanding webinar={p.webinar} sessions={p.sessions} data={data} preview={p.gate.preview || p.webinar.status !== 'published'} />;
}
