import { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';
import { mainWebinarLanding } from '@/lib/webinar-main';
import '../site-webinar.css';
import { seo } from '@/lib/seo';
import { getSiteContent } from '@/lib/database';
import { webinarCards, webinarGate } from '@/lib/webinar-view';
import { Crumbs } from '@/components/site/ui';
import { WebinarList } from '@/components/site/webinar/WebinarList';

/** Webinar & Workshop: danh sách, lọc theo nhóm / chủ đề, tìm kiếm. Phân hệ tắt → 404 (quản trị vẫn xem trước). */
export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const gate = await webinarGate();
  return seo('Webinar & Workshop DANAVA: miễn phí cho chủ phòng tập', 'Webinar và workshop miễn phí của DANAVA Solutions về quản lý phòng tập, Digital Marketing, AI và chuyển đổi số cho ngành Wellness.', '/webinar/', '/assets/studio/dashboard.webp', { noindex: !gate.enabled });
}

export default async function Page() {
  // Một webinar duy nhất: landing xoay quanh Lê Tấn Thành đang chạy → dẫn thẳng về đó
  const main = await mainWebinarLanding();
  if (main) redirect(main);
  const gate = await webinarGate();
  if (!gate.show) notFound();
  const [{ data }, cards] = await Promise.all([getSiteContent(), webinarCards()]);
  return (
    <main id="main" className="wbn wbl">
      {gate.preview && <p className="wbn-preview" role="status">Đang xem trước: mục Webinar đang TẮT, khách chưa thấy trang này.</p>}
      <section className="wbl-head">
        <div className="s-container">
          <Crumbs data={data} items={[{ label: 'Trang chủ', href: '/' }, { label: 'Webinar & Workshop' }]} />
          <p className="wbn-kicker">DANAVA WEBINAR & WORKSHOP</p>
          <h1>Học nhanh, làm được ngay cùng DANAVA</h1>
          <p className="wbn-lead">Webinar và workshop miễn phí cho chủ phòng tập Gym, Yoga, Pilates, Spa: vận hành, marketing, AI và chuyển đổi số. Cùng bạn phát triển – xây dựng hệ sinh thái Wellness.</p>
        </div>
      </section>
      <section className="wbn-sec wbl-body">
        <div className="s-container">
          <Suspense fallback={<div className="wbl-grid">{[0, 1, 2].map(i => <div key={i} className="wbl-card wbl-card--skeleton" />)}</div>}>
            <WebinarList cards={cards} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
