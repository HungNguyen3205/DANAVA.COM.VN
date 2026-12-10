/**
 * /bao-gia-web/ — Bảng giá thiết kế website 3 gói (Khởi đầu 9tr · Kinh doanh 15tr · Thương hiệu 30tr).
 * Ý tưởng "Cất cánh": bầu trời sáng, đường bay nét đứt, ba gói là ba độ cao (Cất cánh · Bay cao · Vươn tầm).
 * Trang gọn để khách không phải lướt nhiều: thanh mục lục dính, thẻ gói cao bằng nhau (6 ý chính + mở rộng),
 * bảng so sánh chia tab, điều kiện và FAQ dạng mở/đóng. Nội dung đầy đủ vẫn có trên trang.
 * Thứ tự: đầu trang → mục lục → 3 thẻ giá → so sánh → bàn giao + phí năm hai → quy trình → FAQ + điều kiện → form.
 * Mọi số liệu lấy từ lib/web-pricing.ts. CSS: app/(site)/site-web-pricing.css.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  ArrowDown, ArrowRight, BadgeCheck, CalendarClock, Check, ChartLine, FileCode2, Globe, KeyRound, LifeBuoy, Mail, MessageCircle, Phone, Plane, Plus, RefreshCw, Sparkles
} from 'lucide-react';
import { breadcrumbLD } from '@/lib/seo';
import { JsonLd } from './blocks';
import { Crumbs } from './ui';
import { CONTACT } from './catalog';
import { WebPricingForm } from './WebPricingForm';
import { WebPricingCompare } from './WebPricingCompare';
import { ADDONS, DELIVERABLES, FAQS, MAINTENANCE_EXTRA, MAINTENANCE_INCLUDES, PLANS, PROCESS, TERMS, formatVnd, type PlanId } from '@/lib/web-pricing';

/** Độ cao của từng gói (chỉ là cách trình bày, không thêm quyền lợi) */
const ALTITUDE: Record<PlanId, { label: string; tone: string }> = {
  'khoi-dau': { label: 'Cất cánh', tone: 'sky' },
  'kinh-doanh': { label: 'Bay cao', tone: 'sun' },
  'thuong-hieu': { label: 'Vươn tầm', tone: 'navy' }
};
/** Số ý hiện sẵn trên thẻ; phần còn lại mở bằng "Xem đủ quyền lợi" */
const SHOWN = 6;
const DELIVER_ICONS = [Globe, KeyRound, FileCode2, BadgeCheck, ChartLine, LifeBuoy];
/** Ảnh chụp website thật DANAVA đã làm (public/assets/portfolio, trang /du-an/) */
const SHOTS = [
  { src: '/assets/portfolio/glg.webp', name: 'GLG · The Collection' },
  { src: '/assets/portfolio/wellosophy.webp', name: 'Wellosophy' },
  { src: '/assets/portfolio/danava-go.webp', name: 'DANAVA GO' }
];
const NAV = [
  { href: '#bang-gia', label: 'Bảng giá' },
  { href: '#so-sanh', label: 'So sánh' },
  { href: '#ban-giao', label: 'Bàn giao & phí năm hai' },
  { href: '#quy-trinh', label: 'Quy trình' },
  { href: '#hoi-dap', label: 'Hỏi đáp' },
  { href: '#tu-van', label: 'Nhận tư vấn' }
];
const millions = (n: number) => String(n / 1_000_000);
/** "7–10 ngày làm việc, tính sau…" → "7–10 ngày làm việc" */
const shortTime = (t: string) => t.split(',')[0];

function Head({ kicker, id, title, lead, center }: { kicker: string; id?: string; title: ReactNode; lead?: ReactNode; center?: boolean }) {
  return (
    <div className={`bgw-head${center ? ' bgw-head--center' : ''}`}>
      <p className="bgw-eyebrow"><Sparkles aria-hidden="true" />{kicker}</p>
      <h2 className="bgw-h2" id={id}>{title}</h2>
      {lead && <p className="bgw-head__lead">{lead}</p>}
    </div>
  );
}

export function WebPricingPage() {
  const faqLD = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
  };
  const cheapest = Math.min(...PLANS.map(p => p.price));
  return (
    <>
      <JsonLd value={breadcrumbLD([{ label: 'Trang chủ', href: '/' }, { label: 'Bảng giá thiết kế website', href: '/bao-gia-web/' }])} />
      <JsonLd value={faqLD} />
      <main id="main" className="bgw">
        {/* 1. Đầu trang: bầu trời */}
        <section className="bgw-hero" aria-labelledby="bgw-title">
          <div className="bgw-sky" aria-hidden="true">
            <span className="bgw-sun" />
            <span className="bgw-cloud bgw-cloud--1" /><span className="bgw-cloud bgw-cloud--2" />
            <svg className="bgw-route" viewBox="0 0 1200 300" preserveAspectRatio="none" focusable="false"><path d="M-20 280 C 220 290, 330 110, 560 160 S 900 50, 1220 20" /></svg>
          </div>
          <div className="s-container bgw-hero__grid">
            <div className="bgw-hero__copy">
              <Crumbs items={[{ href: '/', label: 'Trang chủ' }, { href: '/giai-phap/thiet-ke-website/', label: 'Thiết kế website' }, { label: 'Bảng giá' }]} />
              <p className="bgw-kicker"><span>Bảng giá thiết kế website</span><b>Từ {formatVnd(cheapest)}</b></p>
              <h1 className="bgw-title" id="bgw-title">Website chuyên nghiệp, <span className="bgw-title__fly">sẵn sàng cất cánh</span> cùng mục tiêu kinh doanh</h1>
              <p className="bgw-lead">Thiết kế website theo thương hiệu, dễ quản trị và thuận tiện cho khách hàng liên hệ. Ba gói dịch vụ với phạm vi rõ ràng, linh hoạt mở rộng theo nhu cầu phát triển.</p>
              <div className="bgw-hero__cta">
                <a className="bgw-btn bgw-btn--sun" href="#tu-van" data-plan="tu-van">Tư vấn website miễn phí <ArrowRight aria-hidden="true" /></a>
                <a className="bgw-btn bgw-btn--glass" href="#bang-gia">Xem bảng giá <ArrowDown aria-hidden="true" /></a>
              </div>
              <ul className="bgw-hero__points">
                <li><Check aria-hidden="true" />Dễ quản trị và cập nhật nội dung</li>
                <li><Check aria-hidden="true" />Hiển thị tốt trên điện thoại và máy tính</li>
                <li><Check aria-hidden="true" />Phạm vi, bàn giao và chi phí rõ ràng</li>
              </ul>
            </div>
            <figure className="bgw-shots">
              {SHOTS.map((s, i) => (
                <div key={s.src} className={`bgw-shot bgw-shot--${i + 1}`}>
                  <span className="bgw-shot__bar" aria-hidden="true"><i /><i /><i /><em>{s.name}</em></span>
                  <img src={s.src} alt={`Website ${s.name} do DANAVA thực hiện`} width={640} height={400} loading={i ? 'lazy' : 'eager'} decoding="async" />
                </div>
              ))}
              <figcaption><Link href="/du-an/">Website DANAVA đã thực hiện <ArrowRight aria-hidden="true" /></Link></figcaption>
            </figure>
          </div>
        </section>

        {/* Mục lục dính: đi thẳng tới phần cần xem */}
        <nav className="bgw-nav" aria-label="Các phần của trang bảng giá">
          <div className="s-container"><ul>{NAV.map(n => <li key={n.href}><a href={n.href}>{n.label}</a></li>)}</ul></div>
        </nav>

        {/* 2. Ba thẻ giá */}
        <section className="bgw-section bgw-plans-sec" id="bang-gia" aria-labelledby="bgw-plans-title" tabIndex={-1}>
          <div className="s-container">
            <Head center kicker="Bảng giá" id="bgw-plans-title" title={<>Ba gói, <span>ba độ cao</span></>}
              lead="Chi phí thiết kế và triển khai một lần theo phạm vi của gói. Phí hosting và bảo trì từ năm thứ hai được công khai riêng." />
            <p className="bgw-swipe" aria-hidden="true">Vuốt ngang để xem cả ba gói →</p>
            <div className="bgw-cards">
              {PLANS.map(p => {
                const alt = ALTITUDE[p.id];
                const rest = p.highlights.slice(SHOWN);
                return (
                  <article key={p.id} className={`bgw-card bgw-card--${alt.tone}${p.badge ? ' bgw-card--hot' : ''}`} aria-labelledby={`bgw-plan-${p.id}`}>
                    <div className="bgw-card__top">
                      <span className="bgw-card__alt"><Plane aria-hidden="true" />{alt.label}</span>
                      {p.badge && <span className="bgw-card__badge">{p.badge}</span>}
                    </div>
                    <h3 className="bgw-card__name" id={`bgw-plan-${p.id}`}>Gói {p.name}</h3>
                    <p className="bgw-card__aud">{p.audience}</p>
                    <p className="bgw-card__price" aria-label={`${formatVnd(p.price)} ${p.priceUnit}`}>
                      <strong aria-hidden="true">{millions(p.price)}</strong>
                      <span aria-hidden="true"><b>triệu</b>{p.priceUnit}</span>
                    </p>
                    <a className={`bgw-btn ${p.badge ? 'bgw-btn--sun' : 'bgw-btn--navy'} bgw-card__cta`} href="#tu-van" data-plan={p.id}>{p.cta}<ArrowRight aria-hidden="true" /></a>
                    <ul className="bgw-card__list">
                      {p.highlights.slice(0, SHOWN).map(h => <li key={h}><Check aria-hidden="true" />{h}</li>)}
                    </ul>
                    <ul className="bgw-card__facts">
                      <li><CalendarClock aria-hidden="true" />{shortTime(p.timeline)}</li>
                      <li><RefreshCw aria-hidden="true" />Năm 2: {formatVnd(p.maintenance)}/năm</li>
                    </ul>
                    <details className="bgw-card__more">
                      <summary>Xem đủ quyền lợi<Plus aria-hidden="true" /></summary>
                      <ul className="bgw-card__list">{rest.map(h => <li key={h}><Check aria-hidden="true" />{h}</li>)}</ul>
                      <p><b>Giá:</b> {formatVnd(p.price)}. {p.priceNote}</p>
                      <p><b>Lợi ích:</b> {p.benefit}</p>
                      <p><b>Thời gian dự kiến:</b> {p.timeline}</p>
                      <p><b>Từ năm thứ hai:</b> hosting và bảo trì {formatVnd(p.maintenance)}/năm. {p.maintenanceNote}</p>
                      <p><b>Chi tiết {p.features.length} quyền lợi:</b></p>
                      <ol>{p.features.map(f => <li key={f}>{f}</li>)}</ol>
                      <p><b>Nâng cấp theo nhu cầu (báo giá bổ sung):</b> {p.upgrades}</p>
                    </details>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Bảng so sánh (chia tab) */}
        <section className="bgw-section bgw-section--cloud" id="so-sanh" aria-labelledby="bgw-compare-title">
          <div className="s-container">
            <Head kicker="So sánh chi tiết" id="bgw-compare-title" title={<>Mỗi gói <span>bao gồm những gì?</span></>}
              lead="Chọn nhóm hạng mục để so sánh. “Nâng cấp theo nhu cầu” là phần báo giá bổ sung khi cần." />
            <WebPricingCompare />
            <p className="bgw-small">Gói Thương hiệu: module bán hàng/đặt lịch và kết nối tiêu chuẩn được chốt cụ thể (tên dịch vụ, luồng dữ liệu, thao tác) trước khi ký; phí dịch vụ bên ngoài do khách thanh toán theo báo giá. Xem <a href="#dieu-kien">Điều kiện phạm vi</a>.</p>
          </div>
        </section>

        {/* 4. Bàn giao + phí năm thứ hai */}
        <section className="bgw-section" id="ban-giao" aria-labelledby="bgw-deliver-title">
          <div className="s-container bgw-duo">
            <div>
              <Head kicker="Bàn giao" id="bgw-deliver-title" title={<>Bạn nhận được gì <span>khi nghiệm thu</span></>} />
              <ul className="bgw-gets">
                {DELIVERABLES.map((d, i) => {
                  const Icon = DELIVER_ICONS[i % DELIVER_ICONS.length];
                  return <li key={d}><span aria-hidden="true"><Icon /></span>{d}</li>;
                })}
              </ul>
            </div>
            <div>
              <Head kicker="Phí duy trì công khai" id="bgw-keep-title" title={<>Chi phí <span>từ năm thứ hai</span></>} />
              <div className="bgw-tickets">
                {PLANS.map(p => (
                  <div key={p.id} className={`bgw-ticket bgw-ticket--${ALTITUDE[p.id].tone}`}>
                    <span className="bgw-ticket__plan">Gói {p.name}</span>
                    <strong>{formatVnd(p.maintenance)}<small>/năm</small></strong>
                    <span className="bgw-ticket__stub">Năm 2+</span>
                  </div>
                ))}
              </div>
              <p className="bgw-small">{MAINTENANCE_INCLUDES}</p>
              <p className="bgw-small">{MAINTENANCE_EXTRA.map(x => `${x.label}: ${x.value.charAt(0).toLowerCase()}${x.value.slice(1)}.`).join(' ')}</p>
            </div>
          </div>
          <div className="s-container">
            <div className="bgw-addons">
              <h3>Dịch vụ bổ sung khi cần — liên hệ báo giá</h3>
              <ul>{ADDONS.map(a => <li key={a}><Plus aria-hidden="true" />{a}</li>)}</ul>
            </div>
          </div>
        </section>

        {/* 5. Quy trình: hành trình 5 chặng */}
        <section className="bgw-section bgw-section--cloud" id="quy-trinh" aria-labelledby="bgw-process-title">
          <div className="s-container">
            <Head center kicker="Quy trình" id="bgw-process-title" title={<>Hành trình <span>năm chặng</span></>} />
            <p className="bgw-swipe" aria-hidden="true">Vuốt ngang để xem năm chặng →</p>
            <ol className="bgw-steps">
              {PROCESS.map((s, i) => (
                <li key={s.title}>
                  <span className="bgw-steps__n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 6. FAQ + điều kiện phạm vi (mở/đóng) */}
        <section className="bgw-section" id="hoi-dap" aria-labelledby="bgw-faq-title">
          <div className="s-container bgw-faq-grid">
            <div>
              <Head kicker="Hỏi đáp" id="bgw-faq-title" title={<>Câu hỏi <span>thường gặp</span></>} />
              <div className="bgw-faq">
                {FAQS.map(f => (
                  <details key={f.q}>
                    <summary>{f.q}<Plus aria-hidden="true" /></summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </div>
            </div>
            <div id="dieu-kien" tabIndex={-1}>
              <Head kicker="Điều kiện phạm vi" title={<>Định nghĩa <span>và điều kiện</span></>} />
              <div className="bgw-faq bgw-faq--terms">
                {TERMS.map(t => (
                  <details key={t.title}>
                    <summary>{t.title}<Plus aria-hidden="true" /></summary>
                    <p>{t.text}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 7. Form tư vấn: hoàng hôn */}
        <section className="bgw-section bgw-contact" id="tu-van" aria-labelledby="bgw-contact-title" tabIndex={-1}>
          <div className="bgw-contact__glow" aria-hidden="true" />
          <div className="s-container bgw-contact__grid">
            <div className="bgw-contact__copy">
              <p className="bgw-eyebrow"><Plane aria-hidden="true" />Sẵn sàng khởi hành</p>
              <h2 className="bgw-h2" id="bgw-contact-title">Chọn website <span>phù hợp với doanh nghiệp</span></h2>
              <p>Chia sẻ lĩnh vực hoạt động và nhu cầu, DANAVA sẽ tư vấn cấu trúc website cùng phạm vi triển khai phù hợp.</p>
              <ul className="bgw-contact__ways">
                <li><Phone aria-hidden="true" /><span>Hotline</span><a href={`tel:${CONTACT.phone}`}>{CONTACT.phoneDisplay}</a></li>
                <li><MessageCircle aria-hidden="true" /><span>Zalo</span><a href={`https://zalo.me/${CONTACT.phone}`} target="_blank" rel="noopener">{CONTACT.phoneDisplay}</a></li>
                <li><Mail aria-hidden="true" /><span>Email</span><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
              </ul>
              <p className="bgw-small">Cần landing page riêng? <Link href="/bao-gia-web/tro-chuyen/">Trò chuyện với ANNA để nhận báo giá tham khảo</Link>.</p>
            </div>
            <WebPricingForm cta="Nhận tư vấn website" />
          </div>
        </section>
      </main>
    </>
  );
}
