import { notFound } from 'next/navigation';
import '../../site-webinar.css';
import '../../site-media.css';
import '../../site-webinar-event.css';
import { breadcrumbLD, jsonLD, seo, siteURL } from '@/lib/seo';
import { webinarEventsLD } from '@/lib/webinar';
import { getSiteContent } from '@/lib/database';
import { pickMainWebinar, webinarCards, webinarPage } from '@/lib/webinar-view';
import { WebinarLanding } from '@/components/site/webinar/WebinarLanding';
import { WebinarEventPage, webinarEventMetadata } from '@/components/site/webinar/event/EventPage';

/**
 * Trang một webinar, ví dụ /webinar/danava-studio/. Lịch và số suất đọc trực tiếp từ database mỗi lần tải.
 * Webinar chính: hiện đúng trang sự kiện như /webinar/ (không còn tự chuyển xuống form đăng ký), thẻ SEO trỏ về /webinar/ để không trùng nội dung.
 */
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

const isMain = async (p: NonNullable<Awaited<ReturnType<typeof webinarPage>>>) => p.webinar.live && pickMainWebinar(await webinarCards().catch(() => []))?.slug === p.webinar.slug;

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = await webinarPage(slug).catch(() => null);
  if (!p) return { title: 'Không tìm thấy trang', robots: { index: false, follow: false } };
  if (await isMain(p)) return webinarEventMetadata();
  const c = p.webinar.content;
  return seo(c.seo.title || c.title, c.seo.description || c.summary, `/webinar/${p.webinar.slug}/`, c.seo.image || c.thumb, { noindex: p.gate.preview || !p.webinar.live });
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const [p, { data }] = await Promise.all([webinarPage(slug), getSiteContent()]);
  if (!p) notFound();
  // Webinar chính: cùng trang sự kiện với /webinar/ (UTM trên link vẫn được form đăng ký đọc từ địa chỉ trang)
  if (await isMain(p)) return <WebinarEventPage />;
  const preview = p.gate.preview || !p.webinar.live;
  const c = p.webinar.content;
  // Bản xem trước (phân hệ tắt / nháp) không khai báo sự kiện cho Google
  const ld = preview ? [] : [
    ...webinarEventsLD(p.webinar, p.sessions, siteURL, { name: 'DANAVA Solutions', url: siteURL }),
    breadcrumbLD([{ label: 'Trang chủ', href: '/' }, { label: 'Webinar', href: '/webinar/' }, { label: c.title, href: `/webinar/${p.webinar.slug}/` }])
  ];
  return (
    <>
      {ld.map((x, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLD(x) }} />)}
      <WebinarLanding webinar={p.webinar} sessions={p.sessions} data={data} preview={preview} />
    </>
  );
}
