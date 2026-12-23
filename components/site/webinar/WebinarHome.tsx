/**
 * Trang chủ → popup "Webinar sắp diễn ra" (components/site/webinar/WebinarPopup.tsx) (chỉ hiện khi phân hệ bật, khối trang chủ bật và có buổi còn suất).
 * Số suất còn lại tính từ dữ liệu đăng ký thật (lib/webinar-view.ts homeWebinar).
 */
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import '@/app/(site)/site-webinar.css';
import { vnDate, vnRange } from '@/lib/webinar';
import { homeWebinar } from '@/lib/webinar-view';
import { WebinarPopup } from './WebinarPopup';

export async function WebinarHome() {
  let x: Awaited<ReturnType<typeof homeWebinar>> = null;
  try { x = await homeWebinar(); } catch { return null; }
  if (!x) return null;
  const { webinar: w, next } = x;
  const c = w.content;
  const sp = c.speakers[0];
  return (
    <WebinarPopup d={{
      slug: w.slug, sessionId: next.id, title: c.title, thumb: c.thumb,
      when: `${vnDate(next.startsAt)} · ${vnRange(next.startsAt, next.endsAt)}`,
      speaker: sp ? `${sp.name} – ${sp.title}` : '', left: next.left, capacity: next.capacity,
      highlights: c.hero.highlights.slice(0, 3)
    }} />
  );
}

/** Cuối bài Blogs: lời mời webinar miễn phí gần nhất còn suất (chỉ khi phân hệ đã bật). */
export async function WebinarBlogCta() {
  let x: Awaited<ReturnType<typeof homeWebinar>> = null;
  try { x = await homeWebinar(Date.now(), { place: 'blog' }); } catch { return null; }
  if (!x) return null;
  const { webinar: w, next } = x;
  const href = `/webinar/${w.slug}/`;
  return (
    <aside className="wbb" aria-label="Webinar miễn phí sắp diễn ra">
      {w.content.thumb && <img src={w.content.thumb} alt="" width={1280} height={800} loading="lazy" />}
      <div>
        <p className="wbn-eyebrow">Webinar miễn phí · {vnDate(next.startsAt)} · {vnRange(next.startsAt, next.endsAt)}</p>
        <p className="wbb__title"><Link href={href}>{w.content.title}</Link></p>
        <p className="wbb__meta">{w.content.format} · còn {next.left}/{next.capacity} suất</p>
        <Link className="s-btn s-btn--primary" href={`${href}#dang-ky`} data-where="blog">Giữ chỗ miễn phí <ArrowRight aria-hidden="true" /></Link>
      </div>
    </aside>
  );
}
