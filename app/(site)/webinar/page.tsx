import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ArrowUpRight, BadgeCheck, Cpu, Gift, HeartHandshake, MessagesSquare, MonitorPlay, Workflow } from 'lucide-react';
import '../site-webinar.css';
import { seo } from '@/lib/seo';
import { getSiteContent } from '@/lib/database';
import { activityPhotos } from '@/lib/media';
import { getStaffDetail, getStaffProfile } from '@/lib/staff';
import { vnDate, vnRange } from '@/lib/webinar';
import { pickMainWebinar, webinarCards, webinarGate, webinarPage } from '@/lib/webinar-view';
import { Crumbs } from '@/components/site/ui';
import { WebinarForm } from '@/components/site/webinar/WebinarForm';
import { WebinarList } from '@/components/site/webinar/WebinarList';

/**
 * /webinar/: hồ sơ (portfolio) Lê Tấn Thành + webinar chính có form đăng ký ngay trên trang (#dang-ky).
 * Mọi thông tin về anh Thành lấy từ dữ liệu đã đăng trên web (Đội ngũ, Dự án, Về chúng tôi). Các webinar khác do quản trị tự tạo hiện ở cuối trang.
 * Phân hệ tắt → 404 (quản trị vẫn xem trước).
 */
export const dynamic = 'force-dynamic';

const ID = 'le-tan-thanh';
const QUOTE = 'Công nghệ chỉ thực sự có ý nghĩa khi nó giải phóng con người khỏi những thao tác vụn vặt, để người làm nghề có trọn vẹn thời gian chăm sóc hội viên của mình.';
const AREA_ICONS = [Workflow, Cpu, HeartHandshake];

export async function generateMetadata() {
  const gate = await webinarGate();
  return seo('Lê Tấn Thành: Founder & CEO DANAVA Solutions | Webinar miễn phí', 'Hồ sơ Lê Tấn Thành, Founder & CEO DANAVA Solutions, và những buổi webinar miễn phí anh trò chuyện cùng chủ phòng Gym, Yoga, Pilates, Spa về vận hành và chuyển đổi số.', '/webinar/', '/assets/legacy/founder.webp', { noindex: !gate.enabled });
}

export default async function Page() {
  const gate = await webinarGate();
  if (!gate.show) notFound();
  const [{ data }, cards] = await Promise.all([getSiteContent(), webinarCards()]);
  const mainCard = pickMainWebinar(cards);
  const main = mainCard ? await webinarPage(mainCard.slug) : null;
  const others = cards.filter(c => c.slug !== mainCard?.slug);

  const person = data.staff?.find(p => p.id === ID);
  const detail = person ? getStaffDetail(person) : null;
  const profile = person ? getStaffProfile(person, data.projects || []) : null;
  const role = person?.role || 'Founder & CEO – Giám đốc điều hành';
  const bio = detail?.bio || 'Nhà sáng lập DANAVA Solutions, có kinh nghiệm trong quản trị doanh nghiệp, chuyển đổi số, truyền thông và phát triển cộng đồng Wellness.';
  const areas = (detail?.expertise?.length ? detail.expertise : ['Quản trị doanh nghiệp', 'Chuyển đổi số', 'Phát triển cộng đồng Wellness']).slice(0, 3);
  const projects = (profile?.projects || []).slice(0, 3);
  const years = profile?.experienceYears?.match(/\d+\+?/)?.[0] || '';

  const c = main?.webinar.content;
  const next = main?.sessions.find(s => s.open && s.left > 0);
  const cta = 'Giữ chỗ miễn phí';

  return (
    <main id="main" className="wbn wbl ltt">
      {gate.preview && <p className="wbn-preview" role="status">Đang xem trước: mục Webinar đang TẮT, khách chưa thấy trang này.</p>}

      {/* Mở đầu: tên + chân dung */}
      <section className="ltt-hero">
        <div className="s-container ltt-hero__grid">
          <div className="ltt-hero__txt">
            <Crumbs data={data} items={[{ label: 'Trang chủ', href: '/' }, { label: 'Webinar' }]} />
            <p className="ltt-overline"><span />{role.split('–')[0].trim()} · DANAVA Solutions</p>
            <h1 className="ltt-name">Lê Tấn<br /><em>Thành</em></h1>
            <p className="ltt-hero__lead">Nhà sáng lập DANAVA Solutions, hệ sinh thái giải pháp số cho ngành Wellness. Anh trực tiếp trò chuyện miễn phí cùng chủ phòng Gym, Yoga, Pilates và Spa qua những buổi webinar về vận hành và chuyển đổi số.</p>
            <dl className="ltt-stats">
              {years && <div><dt>{years}</dt><dd>năm kinh nghiệm</dd></div>}
              {projects.length > 0 && <div><dt>{projects.length}</dt><dd>dự án tiêu biểu</dd></div>}
              <div><dt>{areas.length}</dt><dd>lĩnh vực chuyên sâu</dd></div>
            </dl>
            <div className="ltt-cta">
              <a className="s-btn s-btn--primary" href="#dang-ky">{c ? 'Đăng ký webinar cùng anh Thành' : 'Liên hệ anh Thành'} <ArrowRight aria-hidden="true" /></a>
              <a className="s-btn s-btn--secondary" href="#ve-anh-thanh">Xem hồ sơ</a>
            </div>
          </div>
          <div className="ltt-hero__art" aria-hidden="true">
            <span className="ltt-sun" />
            <span className="ltt-ring" />
            <div className="ltt-arch"><img src="/assets/team/cut/le-tan-thanh.webp" alt="" width={800} height={1200} /></div>
            {next && <p className="ltt-tag"><b>Webinar sắp tới</b><span>{vnDate(next.startsAt)} · {vnRange(next.startsAt, next.endsAt)}</span></p>}
          </div>
        </div>
      </section>

      {/* 01 · Về anh Thành */}
      <section className="wbn-sec ltt-sec" id="ve-anh-thanh" aria-labelledby="ltt-about-t">
        <div className="s-container ltt-about__grid">
          <figure className="ltt-photo"><img src="/assets/legacy/founder.webp" alt="Lê Tấn Thành, Founder & CEO DANAVA Solutions" loading="lazy" width={750} height={900} /></figure>
          <div>
            <p className="ltt-num"><b>01</b> Về anh Thành</p>
            <h2 id="ltt-about-t">Người đứng sau DANAVA Solutions</h2>
            <p className="ltt-role">{role}</p>
            <p className="ltt-bio">{bio}</p>
            <blockquote className="ltt-quote"><p>“{QUOTE}”</p><cite>Lê Tấn Thành</cite></blockquote>
            <Link className="ltt-more" href={`/doi-ngu/${ID}/`}>Hồ sơ đầy đủ trên trang Đội ngũ <ArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
      </section>

      {/* 02 · Lĩnh vực */}
      <section className="wbn-sec wbn-sec--soft ltt-sec" aria-labelledby="ltt-area-t">
        <div className="s-container">
          <p className="ltt-num"><b>02</b> Lĩnh vực chuyên sâu</p>
          <h2 id="ltt-area-t" className="ltt-h2">Những điều anh Thành theo đuổi</h2>
          <ol className="ltt-areas">
            {areas.map((a, i) => { const I = AREA_ICONS[i % AREA_ICONS.length]; return <li key={a}><span className="ltt-areas__i"><I aria-hidden="true" /></span><small>0{i + 1}</small><b>{a}</b></li>; })}
          </ol>
        </div>
      </section>

      {/* 03 · Dự án */}
      {projects.length > 0 && (
        <section className="wbn-sec ltt-sec" aria-labelledby="ltt-proj-t">
          <div className="s-container">
            <p className="ltt-num"><b>03</b> Dấu ấn dự án</p>
            <h2 id="ltt-proj-t" className="ltt-h2">Những dự án anh trực tiếp chỉ đạo</h2>
            <div className="ltt-projects">
              {projects.map(p => (
                <Link key={p.projectId} className="ltt-project" href={`/du-an/${p.projectSlug}/`}>
                  <span className="ltt-project__img">{p.image && <img src={p.image} alt="" loading="lazy" />}</span>
                  <span className="ltt-project__txt">
                    <small>{p.category}</small>
                    <b>{p.projectTitle}</b>
                    <em>Vai trò: {p.roleInProject}</em>
                    <span className="ltt-project__go">Xem dự án <ArrowUpRight aria-hidden="true" /></span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 04 · Hoạt động */}
      <section className="wbn-sec wbn-sec--soft ltt-sec" aria-labelledby="ltt-act-t">
        <div className="s-container">
          <p className="ltt-num"><b>{projects.length > 0 ? '04' : '03'}</b> Cộng đồng</p>
          <h2 id="ltt-act-t" className="ltt-h2">Hoạt động cùng cộng đồng DANAVA</h2>
          <div className="ltt-gallery">
            {activityPhotos.map(p => (
              <figure key={p.src}><img src={p.src} alt={p.alt} loading="lazy" width={1200} height={799} /><figcaption><small>{p.label}</small>{p.title}</figcaption></figure>
            ))}
          </div>
        </div>
      </section>

      {/* Webinar chính: lịch + form */}
      {main && c ? (
        <>
          <section className="wbn-sec wbn-sec--form" id="dang-ky" aria-labelledby="wbn-form-title">
            <div className="s-container wbn-formwrap">
              <div className="wbn-formwrap__aside">
                <p className="ltt-num ltt-num--light"><b>{projects.length > 0 ? '05' : '04'}</b> Webinar cùng anh Thành</p>
                <h2 id="wbn-form-title">{c.title}</h2>
                <p>{c.summary}</p>
                <ul className="ltt-facts ltt-facts--dark">
                  <li><Gift aria-hidden="true" /> Miễn phí</li>
                  <li><MonitorPlay aria-hidden="true" /> {c.durationMin} phút · {c.format}</li>
                  <li><MessagesSquare aria-hidden="true" /> Hỏi đáp trực tiếp</li>
                </ul>
                <ul className="wbn-checks wbn-checks--light">{c.benefits.slice(0, 3).map(b => <li key={b}><BadgeCheck aria-hidden="true" />{b}</li>)}</ul>
                <p className="ltt-formnote">Chọn buổi, điền họ tên và số điện thoại là đủ. DANAVA liên hệ qua Zalo / điện thoại để xác nhận và gửi link tham gia trước buổi.</p>
              </div>
              <WebinarForm slug={main.webinar.slug} title={c.title} initial={main.sessions} cta={cta} />
            </div>
          </section>
          {c.faq.length > 0 && (
            <section className="wbn-sec" aria-labelledby="wbn-faq">
              <div className="s-container wbn-faqwrap">
                <h2 id="wbn-faq" className="wbn-h2">Câu hỏi thường gặp</h2>
                <div className="wbn-faq">{c.faq.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
              </div>
            </section>
          )}
        </>
      ) : (
        <section className="wbn-sec ltt-sec" id="dang-ky">
          <div className="s-container">
            <p className="wbn-empty">Hiện chưa có buổi webinar nào mở đăng ký. <Link href="/lien-he/">Để lại liên hệ</Link> để DANAVA báo bạn khi có lịch mới.</p>
          </div>
        </section>
      )}

      {/* Các webinar khác (quản trị tự tạo) */}
      {others.length > 0 && (
        <section className="wbn-sec wbn-sec--soft wbl-body" aria-labelledby="ltt-more-t">
          <div className="s-container">
            <h2 id="ltt-more-t" className="ltt-h2">Các buổi webinar khác</h2>
            <Suspense fallback={<div className="wbl-grid">{[0, 1, 2].map(i => <div key={i} className="wbl-card wbl-card--skeleton" />)}</div>}>
              <WebinarList cards={others} />
            </Suspense>
          </div>
        </section>
      )}
    </main>
  );
}
