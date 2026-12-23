import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CalendarDays, Gift, MessagesSquare, MonitorPlay } from 'lucide-react';
import '../site-webinar.css';
import { seo } from '@/lib/seo';
import { getSiteContent } from '@/lib/database';
import { webinarCards, webinarGate } from '@/lib/webinar-view';
import { Crumbs } from '@/components/site/ui';
import { WebinarList } from '@/components/site/webinar/WebinarList';

/** Webinar: một trang xoay quanh Lê Tấn Thành. Các buổi webinar do quản trị tự tạo hiện ở phần "Lịch trò chuyện". Phân hệ tắt → 404 (quản trị vẫn xem trước). */
export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const gate = await webinarGate();
  return seo('Webinar cùng Lê Tấn Thành: trò chuyện miễn phí cho chủ phòng tập', 'Những buổi webinar miễn phí cùng Lê Tấn Thành, Founder & CEO DANAVA Solutions, dành cho chủ phòng Gym, Yoga, Pilates và Spa: vận hành, chuyển đổi số và hỏi đáp trực tiếp.', '/webinar/', '/assets/legacy/founder.webp', { noindex: !gate.enabled });
}

const FACTS = [
  { icon: Gift, text: 'Miễn phí' },
  { icon: MonitorPlay, text: 'Trực tuyến' },
  { icon: MessagesSquare, text: 'Hỏi đáp trực tiếp' }
];

const EXPERTISE = ['Quản trị doanh nghiệp', 'Chuyển đổi số', 'Phát triển cộng đồng Wellness'];

export default async function Page() {
  const gate = await webinarGate();
  if (!gate.show) notFound();
  const [{ data }, cards] = await Promise.all([getSiteContent(), webinarCards()]);
  return (
    <main id="main" className="wbn wbl ltt">
      {gate.preview && <p className="wbn-preview" role="status">Đang xem trước: mục Webinar đang TẮT, khách chưa thấy trang này.</p>}

      <section className="ltt-hero">
        <div className="s-container ltt-hero__grid">
          <div className="ltt-hero__txt">
            <Crumbs data={data} items={[{ label: 'Trang chủ', href: '/' }, { label: 'Webinar' }]} />
            <p className="wbn-kicker">WEBINAR CÙNG LÊ TẤN THÀNH</p>
            <h1>Bớt làm thay.<br /><em>Bắt đầu điều hành.</em></h1>
            <p className="ltt-hero__lead">Những buổi trò chuyện thẳng thắn dành cho chủ phòng Gym, Yoga, Pilates và Spa: vận hành, chuyển đổi số, và câu hỏi về chính phòng tập của bạn.</p>
            <ul className="ltt-facts">
              {FACTS.map(({ icon: I, text }) => <li key={text}><I aria-hidden="true" /> {text}</li>)}
            </ul>
            <div className="ltt-cta">
              <a className="s-btn s-btn--primary" href="#lich"><CalendarDays aria-hidden="true" /> Xem lịch & giữ chỗ</a>
              <a className="s-btn s-btn--secondary" href="#dien-gia">Về anh Thành</a>
            </div>
          </div>
          <div className="ltt-hero__art" aria-hidden="true">
            <span className="ltt-sun" />
            <span className="ltt-ring" />
            <div className="ltt-arch"><img src="/assets/team/cut/le-tan-thanh.webp" alt="" width={800} height={1200} /></div>
            <p className="ltt-tag"><b>Lê Tấn Thành</b><span>Founder & CEO · DANAVA Solutions</span></p>
          </div>
        </div>
      </section>

      <section className="wbn-sec wbn-sec--soft ltt-about" id="dien-gia" aria-labelledby="ltt-about-t">
        <div className="s-container ltt-about__grid">
          <figure className="ltt-photo"><img src="/assets/legacy/founder.webp" alt="Lê Tấn Thành, Founder & CEO DANAVA Solutions" loading="lazy" /></figure>
          <div>
            <p className="wbn-eyebrow">Người dẫn chuyện</p>
            <h2 id="ltt-about-t">Lê Tấn Thành</h2>
            <p className="ltt-role">Founder & CEO – Giám đốc điều hành DANAVA Solutions</p>
            <p className="ltt-bio">Nhà sáng lập DANAVA Solutions, có kinh nghiệm trong quản trị doanh nghiệp, chuyển đổi số, truyền thông và phát triển cộng đồng Wellness. Anh trực tiếp hoạch định chiến lược, phát triển hệ sinh thái sản phẩm và mở rộng thị trường.</p>
            <ul className="wbn-tags">{EXPERTISE.map(x => <li key={x}>{x}</li>)}</ul>
            <blockquote className="wbn-quote">“Công nghệ chỉ thực sự có ý nghĩa khi nó giải phóng con người khỏi những thao tác vụn vặt, để người làm nghề có trọn vẹn thời gian chăm sóc hội viên của mình.”</blockquote>
            <Link className="ltt-more" href="/doi-ngu/le-tan-thanh/">Xem hồ sơ anh Thành <ArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
      </section>

      <section className="wbn-sec wbl-body" id="lich" aria-labelledby="ltt-lich-t">
        <div className="s-container">
          <p className="wbn-eyebrow">Lịch trò chuyện</p>
          <h2 id="ltt-lich-t" className="ltt-h2">Các buổi webinar cùng anh Thành</h2>
          <Suspense fallback={<div className="wbl-grid">{[0, 1, 2].map(i => <div key={i} className="wbl-card wbl-card--skeleton" />)}</div>}>
            <WebinarList cards={cards} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
