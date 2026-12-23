import { notFound, redirect } from 'next/navigation';
import '../../site-webinar.css';
import { breadcrumbLD, jsonLD, seo, siteURL } from '@/lib/seo';
import { webinarEventsLD } from '@/lib/webinar';
import { getSiteContent } from '@/lib/database';
import { pickMainWebinar, webinarCards, webinarPage } from '@/lib/webinar-view';
import { WebinarLanding } from '@/components/site/webinar/WebinarLanding';

/** Trang một webinar, ví dụ /webinar/danava-studio/. Lịch và số suất đọc trực tiếp từ database mỗi lần tải. */
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }>; searchParams?: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = await webinarPage(slug).catch(() => null);
  if (!p) return { title: 'Không tìm thấy trang', robots: { index: false, follow: false } };
  const c = p.webinar.content;
  return seo(c.seo.title || c.title, c.seo.description || c.summary, `/webinar/${p.webinar.slug}/`, c.seo.image || c.thumb, { noindex: p.gate.preview || !p.webinar.live });
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const [p, { data }] = await Promise.all([webinarPage(slug), getSiteContent()]);
  if (!p) notFound();
  // Webinar chính đã gom vào trang /webinar/ (hồ sơ Lê Tấn Thành + form đăng ký)
  if (p.webinar.live && pickMainWebinar(await webinarCards())?.slug === p.webinar.slug) {
    // Giữ UTM / ref của link quảng cáo cũ khi chuyển trang
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries((await searchParams) || {})) if (typeof v === 'string' && /^(utm_[a-z]+|ref)$/.test(k)) q.set(k, v.slice(0, 120));
    const qs = q.toString();
    redirect(`/webinar/${qs ? `?${qs}` : ''}#dang-ky`);
  }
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
