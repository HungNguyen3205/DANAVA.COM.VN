import Link from 'next/link';
import { ArrowRight, Megaphone } from 'lucide-react';
import '../site-webinar.css';
import { seo, plainExcerpt } from '@/lib/seo';
import { getSiteContent } from '@/lib/database';
import { liveCampaigns } from '@/lib/campaign-db';
import type { CampaignDoc } from '@/lib/campaign';
import { Crumbs } from '@/components/site/ui';

/** Danh sách chiến dịch đang chạy (chỉ bản xuất bản). Đọc database mỗi lần tải. */
export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const list = await liveCampaigns();
  return seo('Chương trình & chiến dịch của DANAVA', 'Các chương trình, webinar và ưu đãi đang diễn ra của DANAVA Solutions dành cho doanh nghiệp Wellness: Gym, Yoga, Pilates, Spa.', '/campaign/', undefined, { noindex: list.length === 0 });
}

/** Ảnh + mô tả thẻ: ảnh SEO / mô tả SEO, rồi tới khối mở đầu */
function cover(d: CampaignDoc) {
  const hero = d.blocks.find(b => (b.type === 'cHero' || b.type === 'hero') && !b.hidden);
  const s = (v: unknown) => (typeof v === 'string' ? v : '');
  return { thumb: d.seo.image || s(hero?.data.image), description: plainExcerpt(d.seo.description || s(hero?.data.lead), 180) };
}

export default async function Page() {
  const [{ data }, list] = await Promise.all([getSiteContent(), liveCampaigns()]);
  return (
    <main id="main" className="wbn wbl">
      <section className="wbl-head">
        <div className="s-container">
          <Crumbs data={data} items={[{ label: 'Trang chủ', href: '/' }, { label: 'Chiến dịch' }]} />
          <p className="wbn-kicker">DANAVA CAMPAIGN</p>
          <h1>Chương trình đang diễn ra</h1>
          <p className="wbn-lead">Webinar, workshop và chương trình đồng hành của DANAVA dành cho chủ phòng tập Gym, Yoga, Pilates, Spa.</p>
        </div>
      </section>
      <section className="wbn-sec wbl-body">
        <div className="s-container">
          {list.length === 0 ? (
            <div className="wbl-empty">
              <Megaphone aria-hidden="true" />
              <p>Hiện chưa có chương trình nào đang diễn ra. Mời bạn xem lịch webinar & workshop của DANAVA.</p>
              <Link className="s-btn s-btn--primary" href="/webinar/">Xem Webinar & Workshop</Link>
            </div>
          ) : (
            <div className="wbl-grid">
              {list.map(c => {
                const href = `/campaign/${c.slug}/`;
                const { thumb, description } = cover(c.doc);
                return (
                  <article key={c.slug} className="wbl-card">
                    {thumb && (
                      <Link href={href} className="wbl-card__img" tabIndex={-1} aria-hidden="true">
                        <img src={thumb} alt="" width={640} height={400} loading="lazy" />
                      </Link>
                    )}
                    <div className="wbl-card__body">
                      {c.category && <p className="wbl-card__cat">{c.category}</p>}
                      <h3><Link href={href}>{c.name}</Link></h3>
                      {description && <p className="wbl-card__sum">{description}</p>}
                      <div className="wbl-card__cta">
                        <Link className="s-btn s-btn--primary" href={href}>Xem chương trình <ArrowRight aria-hidden="true" /></Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
