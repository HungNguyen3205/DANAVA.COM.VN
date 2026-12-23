/**
 * Trang chủ → khối "Webinar sắp diễn ra" (chỉ hiện khi phân hệ bật, khối trang chủ bật và có buổi còn suất).
 * Số suất còn lại tính từ dữ liệu đăng ký thật (lib/webinar-view.ts homeWebinar).
 */
import Link from 'next/link';
import { ArrowRight, CalendarDays, Mic, Users } from 'lucide-react';
import '@/app/(site)/site-webinar.css';
import { vnDate, vnRange } from '@/lib/webinar';
import { homeWebinar } from '@/lib/webinar-view';

export async function WebinarHome() {
  let x: Awaited<ReturnType<typeof homeWebinar>> = null;
  try { x = await homeWebinar(); } catch { return null; }
  if (!x) return null;
  const { webinar: w, next } = x;
  const c = w.content;
  const href = `/webinar/${w.slug}/`;
  return (
    <section className="wbh" aria-labelledby="wbh-title">
      <div className="s-container wbh__in">
        <Link href={href} className="wbh__img" tabIndex={-1} aria-hidden="true"><img src={c.thumb} alt="" width={1280} height={800} loading="lazy" /></Link>
        <div className="wbh__body">
          <p className="wbn-eyebrow">Webinar sắp diễn ra · miễn phí</p>
          <h2 id="wbh-title"><Link href={href}>{c.title}</Link></h2>
          <ul className="wbh__meta">
            <li><CalendarDays aria-hidden="true" />{vnDate(next.startsAt)} · {vnRange(next.startsAt, next.endsAt)}</li>
            {c.speakers[0] && <li><Mic aria-hidden="true" />{c.speakers[0].name} – {c.speakers[0].title}</li>}
            <li><Users aria-hidden="true" />Còn <b>{next.left}/{next.capacity}</b> suất</li>
          </ul>
          <ul className="wbh__hl">{c.hero.highlights.slice(0, 3).map(h => <li key={h}>{h}</li>)}</ul>
          <div className="wbh__cta">
            <Link className="s-btn s-btn--primary" href={`${href}#dang-ky`}>Đăng ký miễn phí <ArrowRight aria-hidden="true" /></Link>
            <Link className="s-btn s-btn--secondary" href="/webinar/">Xem tất cả webinar</Link>
          </div>
        </div>
      </div>
    </section>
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
