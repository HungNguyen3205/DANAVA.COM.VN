/**
 * /bao-gia-web/ — Bảng giá thiết kế website 3 gói (Khởi đầu 9tr · Kinh doanh 15tr · Thương hiệu 30tr).
 * Ý tưởng "Cất cánh": bầu trời sáng, đường bay nét đứt, ba gói là ba độ cao (Cất cánh · Bay cao · Vươn tầm).
 * Thứ tự: đầu trang → 3 thẻ giá → bảng so sánh → bàn giao → phí duy trì (vé năm thứ hai) → hành trình 5 chặng → FAQ + điều kiện → form.
 * Mọi số liệu lấy từ lib/web-pricing.ts. CSS: app/(site)/site-web-pricing.css.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  ArrowDown, ArrowRight, BadgeCheck, Check, ChartLine, FileCode2, Globe, KeyRound, LifeBuoy, Mail, MessageCircle, Minus, Phone, Plane, Plus, ShieldCheck, Sparkles
} from 'lucide-react';
import { breadcrumbLD } from '@/lib/seo';
import { JsonLd } from './blocks';
import { Crumbs } from './ui';
import { CONTACT } from './catalog';
import { WebPricingForm } from './WebPricingForm';
import { ADDONS, COMPARE, DELIVERABLES, FAQS, MAINTENANCE_EXTRA, MAINTENANCE_INCLUDES, PLANS, PROCESS, TERMS, formatVnd, type Cell, type PlanId } from '@/lib/web-pricing';

/** Độ cao của từng gói (chỉ là cách trình bày, không thêm quyền lợi) */
const ALTITUDE: Record<PlanId, { label: string; tone: string }> = {
  'khoi-dau': { label: 'Cất cánh', tone: 'sky' },
  'kinh-doanh': { label: 'Bay cao', tone: 'sun' },
  'thuong-hieu': { label: 'Vươn tầm', tone: 'navy' }
};
const DELIVER_ICONS = [Globe, KeyRound, FileCode2, BadgeCheck, ChartLine, LifeBuoy];
/** Ảnh chụp website thật DANAVA đã làm (public/assets/portfolio, trang /du-an/) */
const SHOTS = [
  { src: '/assets/portfolio/glg.webp', name: 'GLG · The Collection' },
  { src: '/assets/portfolio/wellosophy.webp', name: 'Wellosophy' },
  { src: '/assets/portfolio/danava-go.webp', name: 'DANAVA GO' }
];
const millions = (n: number) => String(n / 1_000_000);

function CellView({ c }: { c: Cell }) {
  if (c === true) return <span className="bgw-yes"><Check aria-hidden="true" /><span className="s-sr">Đã bao gồm</span></span>;
  if (c === 'up') return <span className="bgw-up"><Minus aria-hidden="true" />Nâng cấp theo nhu cầu</span>;
  return <>{c}</>;
}

function Head({ kicker, id, title, lead, center }: { kicker: string; id?: string; title: ReactNode; lead?: ReactNode; center?: boolean }) {
  return (
    <div className={`bgw-head${center ? ' bgw-head--center' : ''}`}>
      <p className="bgw-eyebrow"><Sparkles aria-hidden="true" />{kicker}</p>
      <h2 className="bgw-h2" id={id}>{title}</h2>
      {lead && <p className="bgw-head__lead">{lead}</p>}
    </div>
  );
}

/** Đường bay nét đứt + máy bay giấy (trang trí) */
function FlightPath({ className, d }: { className: string; d: string }) {
  return (
    <svg className={className} viewBox="0 0 1200 320" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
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
            <span className="bgw-cloud bgw-cloud--1" /><span className="bgw-cloud bgw-cloud--2" /><span className="bgw-cloud bgw-cloud--3" />
            <FlightPath className="bgw-route bgw-route--hero" d="M-20 290 C 220 300, 330 120, 560 170 S 900 60, 1220 30" />
            <span className="bgw-plane"><Plane /></span>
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
              <figcaption><Link href="/du-an/">Một số website DANAVA đã thực hiện <ArrowRight aria-hidden="true" /></Link></figcaption>
            </figure>
          </div>
        </section>

        {/* 2. Ba thẻ giá: ba độ cao */}
        <section className="bgw-section bgw-plans-sec" id="bang-gia" aria-labelledby="bgw-plans-title" tabIndex={-1}>
          <div className="s-container">
            <Head center kicker="Bảng giá" id="bgw-plans-title" title={<>Ba gói, <span>ba độ cao</span></>}
              lead="Giá là chi phí thiết kế và triển khai một lần theo phạm vi của gói. Phí hosting và bảo trì từ năm thứ hai được công khai riêng bên dưới." />
            <div className="bgw-climb">
              <FlightPath className="bgw-route bgw-route--plans" d="M40 300 C 300 300, 330 170, 600 160 S 930 30, 1170 20" />
              <div className="bgw-cards">
                {PLANS.map((p, i) => {
                  const alt = ALTITUDE[p.id];
                  return (
                    <article key={p.id} className={`bgw-card bgw-card--${alt.tone}${p.badge ? ' bgw-card--hot' : ''}`} style={{ ['--i' as string]: i }} aria-labelledby={`bgw-plan-${p.id}`}>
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
                      <p className="bgw-card__note">{formatVnd(p.price)} · {p.priceNote}</p>
                      <a className={`bgw-btn ${p.badge ? 'bgw-btn--sun' : 'bgw-btn--navy'} bgw-card__cta`} href="#tu-van" data-plan={p.id}>{p.cta}<ArrowRight aria-hidden="true" /></a>
                      <p className="bgw-card__benefit">{p.benefit}</p>
                      <ul className="bgw-card__list">
                        {p.highlights.map(h => <li key={h}><Check aria-hidden="true" />{h}</li>)}
                      </ul>
                      <dl className="bgw-card__meta">
                        <div><dt>Thời gian dự kiến</dt><dd>{p.timeline}</dd></div>
                        <div><dt>Từ năm thứ hai</dt><dd>Hosting và bảo trì {formatVnd(p.maintenance)}/năm. {p.maintenanceNote}</dd></div>
                      </dl>
                      <details className="bgw-card__more">
                        <summary>Xem đầy đủ {p.features.length} quyền lợi<Plus aria-hidden="true" /></summary>
                        <ol>{p.features.map(f => <li key={f}>{f}</li>)}</ol>
                        <p><b>Nâng cấp theo nhu cầu (báo giá bổ sung):</b> {p.upgrades}</p>
                      </details>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Bảng so sánh */}
        <section className="bgw-section bgw-section--cloud" aria-labelledby="bgw-compare-title">
          <div className="s-container">
            <Head kicker="So sánh chi tiết" id="bgw-compare-title" title={<>Mỗi gói <span>bao gồm những gì?</span></>}
              lead={<><span className="bgw-yes"><Check aria-hidden="true" /></span> Đã bao gồm · <span className="bgw-up"><Minus aria-hidden="true" />Nâng cấp theo nhu cầu</span>: báo giá bổ sung khi cần.</>} />
            <div className="bgw-table-wrap" role="region" aria-labelledby="bgw-compare-title" tabIndex={0}>
              <table className="bgw-table">
                <caption className="s-sr">So sánh quyền lợi ba gói thiết kế website</caption>
                <thead>
                  <tr>
                    <th scope="col">Hạng mục</th>
                    {PLANS.map(p => (
                      <th scope="col" key={p.id} className={`bgw-table__head bgw-table__head--${ALTITUDE[p.id].tone}${p.badge ? ' is-hot' : ''}`}>
                        <span className="bgw-table__alt">{ALTITUDE[p.id].label}</span>
                        <span className="bgw-table__plan">Gói {p.name}</span>
                        <span className="bgw-table__price">{formatVnd(p.price)}</span>
                        {p.badge && <span className="bgw-table__badge">{p.badge}</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                {COMPARE.map(g => (
                  <tbody key={g.title}>
                    <tr className="bgw-table__group"><th scope="colgroup" colSpan={4}>{g.title}</th></tr>
                    {g.rows.map(r => (
                      <tr key={r.label}>
                        <th scope="row">{r.label}</th>
                        {r.cells.map((c, i) => <td key={i} className={PLANS[i].badge ? 'is-hot' : undefined}><CellView c={c} /></td>)}
                      </tr>
                    ))}
                  </tbody>
                ))}
                <tbody>
                  <tr className="bgw-table__group"><th scope="colgroup" colSpan={4}>Chi phí</th></tr>
                  <tr>
                    <th scope="row">Thiết kế và triển khai (một lần)</th>
                    {PLANS.map(p => <td key={p.id} className={p.badge ? 'is-hot' : undefined}><b>{formatVnd(p.price)}</b></td>)}
                  </tr>
                  <tr>
                    <th scope="row">Hosting và bảo trì từ năm thứ hai</th>
                    {PLANS.map(p => <td key={p.id} className={p.badge ? 'is-hot' : undefined}>{formatVnd(p.maintenance)}/năm</td>)}
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="bgw-small">Gói Thương hiệu: module bán hàng/đặt lịch và kết nối tiêu chuẩn được chốt cụ thể (tên dịch vụ, luồng dữ liệu, thao tác) trước khi ký; phí dịch vụ bên ngoài do khách thanh toán theo báo giá. Chi tiết điều kiện xem tại mục <a href="#dieu-kien">Điều kiện phạm vi</a>.</p>
          </div>
        </section>

        {/* 4. Quyền lợi bàn giao */}
        <section className="bgw-section" aria-labelledby="bgw-deliver-title">
          <div className="s-container">
            <Head kicker="Bàn giao" id="bgw-deliver-title" title={<>Bạn nhận được gì <span>khi nghiệm thu</span></>} />
            <ul className="bgw-bento">
              {DELIVERABLES.map((d, i) => {
                const Icon = DELIVER_ICONS[i % DELIVER_ICONS.length];
                return <li key={d}><span className="bgw-bento__icon" aria-hidden="true"><Icon /></span><p>{d}</p></li>;
              })}
            </ul>
          </div>
        </section>

        {/* 5. Phí duy trì: vé năm thứ hai */}
        <section className="bgw-section bgw-section--cloud" aria-labelledby="bgw-keep-title">
          <div className="s-container">
            <Head kicker="Phí duy trì công khai" id="bgw-keep-title" title={<>Chi phí <span>từ năm thứ hai</span></>} lead={MAINTENANCE_INCLUDES} />
            <div className="bgw-tickets">
              {PLANS.map(p => (
                <div key={p.id} className={`bgw-ticket bgw-ticket--${ALTITUDE[p.id].tone}`}>
                  <div className="bgw-ticket__main">
                    <span className="bgw-ticket__from">Năm 2 trở đi</span>
                    <span className="bgw-ticket__plan">Gói {p.name}</span>
                    <strong>{formatVnd(p.maintenance)}<small>/năm</small></strong>
                  </div>
                  <div className="bgw-ticket__stub">
                    <ShieldCheck aria-hidden="true" />
                    <em>Hosting và bảo trì cơ bản</em>
                  </div>
                </div>
              ))}
            </div>
            <div className="bgw-keep-extra">
              {MAINTENANCE_EXTRA.map(x => <p key={x.label}><b>{x.label}</b><span>{x.value}</span></p>)}
            </div>
            <div className="bgw-addons">
              <h3>Dịch vụ bổ sung khi cần — liên hệ báo giá</h3>
              <ul>{ADDONS.map(a => <li key={a}><Plus aria-hidden="true" />{a}</li>)}</ul>
            </div>
          </div>
        </section>

        {/* 6. Quy trình: hành trình 5 chặng */}
        <section className="bgw-section bgw-journey-sec" aria-labelledby="bgw-process-title">
          <div className="s-container">
            <Head center kicker="Quy trình" id="bgw-process-title" title={<>Hành trình <span>năm chặng</span></>} />
            <div className="bgw-journey">
              <FlightPath className="bgw-route bgw-route--journey" d="M0 200 C 150 200, 180 80, 300 90 S 480 230, 600 200 S 780 60, 900 80 S 1080 210, 1200 160" />
              <ol className="bgw-steps">
                {PROCESS.map((s, i) => (
                  <li key={s.title} style={{ ['--i' as string]: i }}>
                    <span className="bgw-steps__n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 7. FAQ + điều kiện phạm vi */}
        <section className="bgw-section bgw-section--cloud" aria-labelledby="bgw-faq-title">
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
              <dl className="bgw-terms">
                {TERMS.map(t => <div key={t.title}><dt>{t.title}</dt><dd>{t.text}</dd></div>)}
              </dl>
            </div>
          </div>
        </section>

        {/* 8. Form tư vấn: hoàng hôn */}
        <section className="bgw-section bgw-contact" id="tu-van" aria-labelledby="bgw-contact-title" tabIndex={-1}>
          <div className="bgw-contact__glow" aria-hidden="true" />
          <div className="s-container bgw-contact__grid">
            <div className="bgw-contact__copy">
              <p className="bgw-eyebrow"><Plane aria-hidden="true" />Sẵn sàng khởi hành</p>
              <h2 className="bgw-h2" id="bgw-contact-title">Chọn giải pháp website <span>phù hợp với doanh nghiệp của bạn</span></h2>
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
