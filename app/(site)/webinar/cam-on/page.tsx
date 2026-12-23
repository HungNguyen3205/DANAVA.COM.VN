import Link from 'next/link';
import { notFound } from 'next/navigation';
import '../../site-webinar.css';
import { seo, siteURL } from '@/lib/seo';
import { getSiteContent } from '@/lib/database';
import { contactChannels } from '@/lib/contact-channels';
import { webinarGate } from '@/lib/webinar-view';
import { WebinarThanks } from '@/components/site/webinar/WebinarThanks';

/** Trang xác nhận sau đăng ký: không index, URL không chứa thông tin cá nhân (dữ liệu nằm ở sessionStorage của trình duyệt). */
export const dynamic = 'force-dynamic';
export const metadata = { ...seo('Đăng ký webinar thành công', 'Xác nhận đăng ký webinar DANAVA.', '/webinar/cam-on/'), robots: { index: false, follow: false } };

const RELATED = /(gym|studio|ph[oò]ng t[aậ]p|h[oộ]i vi[eê]n|yoga|pilates|v[aậ]n h[aà]nh|qu[aả]n l[yý]|chuy[eể]n đ[oổ]i s[oố]|wellness|marketing)/i;

export default async function Page() {
  const gate = await webinarGate();
  if (!gate.show) notFound();
  const { data } = await getSiteContent();
  const posts = data.posts.filter(p => p.published && !p.archived && RELATED.test(`${p.title} ${p.category || ''}`))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 3);
  return (
    <main id="main" className="wbn wbt">
      <section className="wbn-sec">
        <div className="s-container wbt-wrap">
          <WebinarThanks zalo={contactChannels(data).zalo} siteUrl={siteURL} />
          {posts.length > 0 && (
            <section className="wbt-posts" aria-labelledby="wbt-posts">
              <h2 id="wbt-posts">Đọc trước khi vào webinar</h2>
              <ul>
                {posts.map(p => (
                  <li key={p.id}>
                    <Link href={`/blogs/${p.slug}/`}>
                      {p.image && <img src={p.image} alt="" width={320} height={200} loading="lazy" />}
                      <span>{p.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </section>
    </main>
  );
}
