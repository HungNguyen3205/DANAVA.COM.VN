/**
 * /bao-gia-web/ — Bảng giá thiết kế website 3 gói (Khởi đầu 9tr · Kinh doanh 15tr · Thương hiệu 30tr).
 * Thứ tự: đầu trang → 3 thẻ giá → bảng so sánh → quyền lợi bàn giao → phí duy trì → quy trình → FAQ + điều kiện → form.
 * Mọi số liệu lấy từ lib/web-pricing.ts.
 */
import Link from 'next/link';
import { ArrowDown, Check, Minus, Phone, Mail, MessageCircle } from 'lucide-react';
import { breadcrumbLD } from '@/lib/seo';
import { JsonLd } from './blocks';
import { Crumbs } from './ui';
import { CONTACT } from './catalog';
import { WebPricingForm } from './WebPricingForm';
import { ADDONS, COMPARE, DELIVERABLES, FAQS, MAINTENANCE_EXTRA, MAINTENANCE_INCLUDES, PLANS, PROCESS, TERMS, formatVnd, type Cell } from '@/lib/web-pricing';

function CellView({ c }: { c: Cell }) {
  if (c === true) return <span className="bgw-yes"><Check aria-hidden="true" /><span className="s-sr">Đã bao gồm</span></span>;
  if (c === 'up') return <span className="bgw-up"><Minus aria-hidden="true" />Nâng cấp theo nhu cầu</span>;
  return <>{c}</>;
}

export function WebPricingPage() {
  const faqLD = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
  };
  return (
    <>
      <JsonLd value={breadcrumbLD([{ label: 'Trang chủ', href: '/' }, { label: 'Bảng giá thiết kế website', href: '/bao-gia-web/' }])} />
      <JsonLd value={faqLD} />
      <main id="main" className="bgw">
        {/* 1. Đầu trang */}
        <section className="bgw-hero" aria-labelledby="bgw-title">
          <div className="s-container">
            <Crumbs items={[{ href: '/', label: 'Trang chủ' }, { href: '/giai-phap/thiet-ke-website/', label: 'Thiết kế website' }, { label: 'Bảng giá' }]} />
            <p className="bgw-kicker">Thiết kế website DANAVA</p>
            <h1 className="bgw-title" id="bgw-title">Website chuyên nghiệp, <span>phù hợp với mục tiêu kinh doanh</span></h1>
            <p className="bgw-lead">Thiết kế website theo thương hiệu, dễ quản trị và thuận tiện cho khách hàng liên hệ. Ba gói dịch vụ với phạm vi rõ ràng, linh hoạt mở rộng theo nhu cầu phát triển.</p>
            <div className="bgw-hero__cta">
              <a className="s-btn s-btn--primary s-btn--lg" href="#tu-van" data-plan="tu-van">Tư vấn website miễn phí</a>
              <a className="s-btn s-btn--secondary s-btn--lg" href="#bang-gia">Xem bảng giá <ArrowDown aria-hidden="true" /></a>
            </div>
            <ul className="bgw-hero__points">
              <li><Check aria-hidden="true" />Dễ quản trị và cập nhật nội dung.</li>
              <li><Check aria-hidden="true" />Hiển thị tốt trên điện thoại và máy tính.</li>
              <li><Check aria-hidden="true" />Phạm vi, bàn giao và chi phí rõ ràng.</li>
            </ul>
          </div>
        </section>

        {/* 2. Ba thẻ giá */}
        <section className="bgw-section bgw-plans-sec" id="bang-gia" aria-labelledby="bgw-plans-title" tabIndex={-1}>
          <div className="s-container">
            <div className="bgw-head">
              <p className="s-eyebrow">Bảng giá</p>
              <h2 className="s-h2" id="bgw-plans-title">Ba gói thiết kế website</h2>
              <p className="bgw-head__lead">Giá là chi phí thiết kế và triển khai một lần theo phạm vi của gói. Phí hosting và bảo trì từ năm thứ hai được công khai riêng bên dưới.</p>
            </div>
            <div className="bgw-cards">
              {PLANS.map(p => (
                <article key={p.id} className={`bgw-card${p.badge ? ' bgw-card--hot' : ''}`} aria-labelledby={`bgw-plan-${p.id}`}>
                  {p.badge && <p className="bgw-card__badge">{p.badge}</p>}
                  <h3 className="bgw-card__name" id={`bgw-plan-${p.id}`}>Gói {p.name}</h3>
                  <p className="bgw-card__aud">{p.audience}</p>
                  <p className="bgw-card__price"><strong>{formatVnd(p.price)}</strong> <span>{p.priceUnit}</span></p>
                  <p className="bgw-card__note">{p.priceNote}</p>
                  <a className={`s-btn ${p.badge ? 's-btn--primary' : 's-btn--dark'} bgw-card__cta`} href="#tu-van" data-plan={p.id}>{p.cta}</a>
                  <p className="bgw-card__benefit">{p.benefit}</p>
                  <ul className="bgw-card__list">
                    {p.highlights.map(h => <li key={h}><Check aria-hidden="true" />{h}</li>)}
                  </ul>
                  <dl className="bgw-card__meta">
                    <div><dt>Thời gian dự kiến</dt><dd>{p.timeline}</dd></div>
                    <div><dt>Từ năm thứ hai</dt><dd>Hosting và bảo trì {formatVnd(p.maintenance)}/năm. {p.maintenanceNote}</dd></div>
                  </dl>
                  <details className="bgw-card__more">
                    <summary>Xem đầy đủ {p.features.length} quyền lợi</summary>
                    <ol>{p.features.map(f => <li key={f}>{f}</li>)}</ol>
                    <p><b>Nâng cấp theo nhu cầu (báo giá bổ sung):</b> {p.upgrades}</p>
                  </details>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Bảng so sánh */}
        <section className="bgw-section bgw-section--soft" aria-labelledby="bgw-compare-title">
          <div className="s-container">
            <div className="bgw-head">
              <p className="s-eyebrow">So sánh chi tiết</p>
              <h2 className="s-h2" id="bgw-compare-title">Mỗi gói bao gồm những gì?</h2>
              <p className="bgw-head__lead"><span className="bgw-yes"><Check aria-hidden="true" /></span> Đã bao gồm · <span className="bgw-up"><Minus aria-hidden="true" />Nâng cấp theo nhu cầu</span>: báo giá bổ sung khi cần.</p>
            </div>
            <div className="bgw-table-wrap" role="region" aria-labelledby="bgw-compare-title" tabIndex={0}>
              <table className="bgw-table">
                <caption className="s-sr">So sánh quyền lợi ba gói thiết kế website</caption>
                <thead>
                  <tr>
                    <th scope="col">Hạng mục</th>
                    {PLANS.map(p => (
                      <th scope="col" key={p.id} className={p.badge ? 'is-hot' : undefined}>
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
          <div className="s-container bgw-split">
            <div className="bgw-head">
              <p className="s-eyebrow">Bàn giao</p>
              <h2 className="s-h2" id="bgw-deliver-title">Bạn nhận được gì khi nghiệm thu</h2>
            </div>
            <ul className="bgw-checks">{DELIVERABLES.map(d => <li key={d}><Check aria-hidden="true" />{d}</li>)}</ul>
          </div>
        </section>

        {/* 5. Phí duy trì */}
        <section className="bgw-section bgw-section--soft" aria-labelledby="bgw-keep-title">
          <div className="s-container">
            <div className="bgw-head">
              <p className="s-eyebrow">Phí duy trì công khai</p>
              <h2 className="s-h2" id="bgw-keep-title">Chi phí từ năm thứ hai</h2>
              <p className="bgw-head__lead">{MAINTENANCE_INCLUDES}</p>
            </div>
            <div className="bgw-keep">
              {PLANS.map(p => (
                <div key={p.id} className="bgw-keep__item">
                  <span>Gói {p.name}</span>
                  <strong>{formatVnd(p.maintenance)}<small>/năm</small></strong>
                  <em>Hosting và bảo trì cơ bản</em>
                </div>
              ))}
              {MAINTENANCE_EXTRA.map(x => (
                <div key={x.label} className="bgw-keep__item bgw-keep__item--alt">
                  <span>{x.label}</span>
                  <em>{x.value}</em>
                </div>
              ))}
            </div>
            <div className="bgw-addons">
              <h3 className="s-h3">Dịch vụ bổ sung khi cần — liên hệ báo giá</h3>
              <ul>{ADDONS.map(a => <li key={a}>{a}</li>)}</ul>
            </div>
          </div>
        </section>

        {/* 6. Quy trình */}
        <section className="bgw-section" aria-labelledby="bgw-process-title">
          <div className="s-container">
            <div className="bgw-head">
              <p className="s-eyebrow">Quy trình</p>
              <h2 className="s-h2" id="bgw-process-title">Năm bước triển khai</h2>
            </div>
            <ol className="bgw-steps">
              {PROCESS.map((s, i) => (
                <li key={s.title}><span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><h3>{s.title}</h3><p>{s.text}</p></li>
              ))}
            </ol>
          </div>
        </section>

        {/* 7. FAQ + điều kiện phạm vi */}
        <section className="bgw-section bgw-section--soft" aria-labelledby="bgw-faq-title">
          <div className="s-container bgw-faq-grid">
            <div>
              <div className="bgw-head">
                <p className="s-eyebrow">Hỏi đáp</p>
                <h2 className="s-h2" id="bgw-faq-title">Câu hỏi thường gặp</h2>
              </div>
              <div className="bgw-faq">
                {FAQS.map(f => (
                  <details key={f.q}>
                    <summary>{f.q}</summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </div>
            </div>
            <div id="dieu-kien" tabIndex={-1}>
              <div className="bgw-head">
                <p className="s-eyebrow">Điều kiện phạm vi</p>
                <h2 className="s-h2">Định nghĩa và điều kiện</h2>
              </div>
              <dl className="bgw-terms">
                {TERMS.map(t => <div key={t.title}><dt>{t.title}</dt><dd>{t.text}</dd></div>)}
              </dl>
            </div>
          </div>
        </section>

        {/* 8. Form tư vấn */}
        <section className="bgw-section bgw-contact" id="tu-van" aria-labelledby="bgw-contact-title" tabIndex={-1}>
          <div className="s-container bgw-contact__grid">
            <div className="bgw-contact__copy">
              <h2 className="s-h2" id="bgw-contact-title">Chọn giải pháp website phù hợp với doanh nghiệp của bạn</h2>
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
