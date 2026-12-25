/**
 * Trang một webinar (/webinar/<slug>/) — nội dung từ bảng webinars (lib/webinar.ts WebinarContent), lịch và số suất thật từ DB.
 * Thứ tự: Hero · Nỗi đau · Giải pháp (bento, ảnh chụp màn hình thật) · Agenda · Quyền lợi + Đối tượng · Diễn giả ·
 * Khách hàng đang dùng · Lịch · Form · FAQ · Giải pháp đi kèm · CTA cuối. Nút đăng ký dính đáy màn hình trên điện thoại.
 */
import Link from 'next/link';
import { ArrowRight, BadgeCheck, CalendarClock, Clock, Gift, Mic, MonitorPlay, Sparkles, Target, Users, Video } from 'lucide-react';
import type { SiteData } from '@/lib/content';
import { block } from '@/lib/blocks';
import { visiblePlans, vnd } from '@/lib/combo-gym';
import { STUDIO_DEPLOYMENTS } from '@/lib/studio-deployments';
import { scheduleText, vnDate, vnRange, type Webinar, type WebinarOffer } from '@/lib/webinar';
import type { PublicSession } from '@/lib/webinar-view';
import { Crumbs } from '../ui';
import { PainCards } from '../PainCards';
import { SessionList, WebinarForm } from './WebinarForm';
import { WebinarTracker } from './WebinarTracker';
import { WebinarShare } from './WebinarShare';
import { siteURL } from '@/lib/seo';
import { webinarText } from '@/lib/webinar-text';

const HIGHLIGHT_ICONS = [Clock, Users, Gift, Video];

/** Giá chương trình phòng tập lấy thẳng từ trang Combo phòng tập để hai trang không lệch nhau */
function offerView(o: WebinarOffer, data: SiteData): WebinarOffer {
  const combo = block(data, 'combo');
  if (o.source === 'combo-landing' && combo?.landing) return { ...o, price: `Chỉ từ ${vnd(combo.landing.price)}đ`, note: `Phí duy trì ${vnd(combo.landing.maintain)}đ/năm.` };
  if (o.source === 'combo-marketing' && combo) {
    const p = [...visiblePlans(combo)].sort((a, b) => a.price - b.price)[0];
    if (p) return { ...o, price: `Từ ${vnd(p.price)}đ${p.unit}` };
  }
  return o;
}

export function WebinarLanding({ webinar, sessions, data, preview }: { webinar: Webinar; sessions: PublicSession[]; data: SiteData; preview: boolean }) {
  const c = webinar.content;
  const next = sessions.find(s => s.open && s.left > 0);
  const total = c.agenda.reduce((n, a) => n + a.minutes, 0);
  const offers = c.offers.enabled ? c.offers.items.filter(o => o.enabled).map(o => offerView(o, data)) : [];
  const cta = c.hero.primary || 'Đăng ký tham gia miễn phí';
  return (
    <main id="main" className="wbn">
      <WebinarTracker slug={webinar.slug} preview={preview} />
      {preview && <p className="wbn-preview" role="status">Đang xem trước: mục Webinar đang TẮT, khách chưa thấy trang này.</p>}

      {/* 1 · Hero */}
      <section className="wbn-hero" aria-labelledby="wbn-title">
        <div className="s-container wbn-hero__in">
          <div className="wbn-hero__copy">
            <Crumbs data={data} items={[{ label: 'Trang chủ', href: '/' }, { label: 'Webinar', href: '/webinar/' }, { label: c.title }]} />
            <p className="wbn-kicker"><Sparkles aria-hidden="true" /> {c.hero.kicker}</p>
            <h1 id="wbn-title">{c.hero.headline}</h1>
            <p className="wbn-hero__sub">{c.hero.sub}</p>
            <ul className="wbn-hl">
              {c.hero.highlights.map((h, i) => { const I = HIGHLIGHT_ICONS[i % HIGHLIGHT_ICONS.length]; return <li key={h}><I aria-hidden="true" />{h}</li>; })}
            </ul>
            <div className="wbn-hero__cta">
              <a className="s-btn s-btn--primary" href="#dang-ky">{cta} <ArrowRight aria-hidden="true" /></a>
              {c.hero.secondary.label && <Link className="s-btn s-btn--secondary" href={c.hero.secondary.href}>{c.hero.secondary.label}</Link>}
            </div>
            {next && <p className="wbn-next"><CalendarClock aria-hidden="true" /> Buổi gần nhất: <b>{vnDate(next.startsAt)} · {vnRange(next.startsAt, next.endsAt)}</b> · còn {next.left}/{next.capacity} suất</p>}
            {!preview && <WebinarShare tone="light" url={`${siteURL}/webinar/${webinar.slug}/`} title={c.seo.title || c.title} text={{ label: webinarText(data, 'share.label'), copy: webinarText(data, 'share.copy'), copied: webinarText(data, 'share.copied'), more: webinarText(data, 'share.more') }} />}
          </div>
          <div className="wbn-hero__art" aria-hidden="true">
            <div className="wbn-browser"><span className="wbn-browser__bar"><i /><i /><i /></span><img src={c.hero.image} alt="" width={1280} height={800} fetchPriority="high" /></div>
            {c.hero.phone && <div className="wbn-phone"><img src={c.hero.phone} alt="" width={390} height={844} loading="lazy" /></div>}
            <span className="wbn-badge"><MonitorPlay /> Demo trực tiếp</span>
          </div>
        </div>
      </section>

      {/* 2 · Nỗi đau */}
      {c.pains.items.length > 0 && (
        <section className="wbn-sec" aria-labelledby="wbn-pain">
          <div className="s-container">
            <h2 id="wbn-pain" className="wbn-h2">{c.pains.title}</h2>
            <PainCards items={c.pains.items.map(title => ({ title }))} />
            {c.pains.message && <p className="wbn-quote">{c.pains.message}</p>}
          </div>
        </section>
      )}

      {/* 3 · Giải pháp */}
      {c.features.items.length > 0 && (
        <section className="wbn-sec wbn-sec--soft" aria-labelledby="wbn-feat">
          <div className="s-container">
            <p className="wbn-eyebrow">Giải pháp DANAVA Studio</p>
            <h2 id="wbn-feat" className="wbn-h2">{c.features.title}</h2>
            <ul className="wbn-bento">
              {c.features.items.map((x, i) => (
                <li key={x.title} className={`wbn-tile${i < 2 ? ' wbn-tile--big' : ''}`}>
                  {x.image && <span className="wbn-tile__img"><img src={x.image} alt={`Màn hình ${x.title} trên DANAVA Studio`} width={1280} height={800} loading="lazy" /></span>}
                  <span className="wbn-tile__txt"><b>{x.title}</b><small>{x.text}</small></span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 4 · Agenda */}
      {c.agenda.length > 0 && (
        <section className="wbn-sec" aria-labelledby="wbn-agenda">
          <div className="s-container wbn-agenda">
            <div>
              <p className="wbn-eyebrow">Nội dung {total} phút</p>
              <h2 id="wbn-agenda" className="wbn-h2">Agenda webinar</h2>
              <p className="wbn-lead">{c.format}. {scheduleText(c.schedule)}.</p>
            </div>
            <ol className="wbn-timeline">
              {c.agenda.map((a, i) => (
                <li key={i} style={{ ['--w' as string]: `${Math.max(12, (a.minutes / Math.max(1, total)) * 100)}%` }}>
                  <span className="wbn-timeline__min">{a.minutes}′</span>
                  <span className="wbn-timeline__t">{a.title}</span>
                  <i aria-hidden="true" />
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* 5 + 6 · Quyền lợi, đối tượng */}
      <section className="wbn-sec wbn-sec--soft" aria-label="Quyền lợi và đối tượng tham gia">
        <div className="s-container wbn-two">
          {c.benefits.length > 0 && (
            <div className="wbn-card">
              <h2 className="wbn-h3"><Gift aria-hidden="true" /> Quyền lợi người tham dự</h2>
              <ul className="wbn-checks">{c.benefits.map(b => <li key={b}><BadgeCheck aria-hidden="true" />{b}</li>)}</ul>
            </div>
          )}
          {c.audience.length > 0 && (
            <div className="wbn-card">
              <h2 className="wbn-h3"><Target aria-hidden="true" /> Ai nên tham gia</h2>
              <ul className="wbn-tags">{c.audience.map(b => <li key={b}>{b}</li>)}</ul>
            </div>
          )}
        </div>
      </section>

      {/* 7 · Diễn giả */}
      {c.speakers.length > 0 && (
        <section className="wbn-sec" aria-labelledby="wbn-speaker">
          <div className="s-container">
            <p className="wbn-eyebrow">Diễn giả</p>
            <h2 id="wbn-speaker" className="wbn-h2">Người chia sẻ</h2>
            <div className="wbn-speakers">
              {c.speakers.map(s => (
                <article key={s.name} className="wbn-speaker">
                  {s.image && <img src={s.image} alt={`Diễn giả ${s.name}`} width={320} height={320} loading="lazy" />}
                  <div>
                    <h3><Mic aria-hidden="true" /> {s.name}</h3>
                    <p className="wbn-speaker__role">{s.title}</p>
                    <ul>{s.bio.map(b => <li key={b}>{b}</li>)}</ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8 · Khách hàng đang dùng (dữ liệu có sẵn trên website, không tự tạo đánh giá) */}
      {c.showClients && (
        <section className="wbn-sec wbn-sec--soft" aria-labelledby="wbn-clients">
          <div className="s-container">
            <p className="wbn-eyebrow">Đang vận hành bằng DANAVA Studio</p>
            <h2 id="wbn-clients" className="wbn-h2">Khách hàng và đối tác</h2>
            <ul className="wbn-clients">
              {STUDIO_DEPLOYMENTS.map(d => (
                <li key={d.id}>
                  <img src={d.logo} alt={`Logo ${d.client}`} width={96} height={96} loading="lazy" />
                  <span><b>{d.client}</b><small>{d.text}</small></span>
                </li>
              ))}
            </ul>
            <p className="wbn-more-link"><Link href="/du-an/">Xem dự án đã triển khai <ArrowRight aria-hidden="true" /></Link></p>
          </div>
        </section>
      )}

      {/* 9 · Lịch */}
      <section className="wbn-sec" aria-labelledby="wbn-schedule" id="lich">
        <div className="s-container">
          <p className="wbn-eyebrow">Lịch webinar</p>
          <h2 id="wbn-schedule" className="wbn-h2">Chọn buổi phù hợp với bạn</h2>
          <p className="wbn-lead">{scheduleText(c.schedule)} (giờ Việt Nam) · {c.format} · {c.schedule.capacity} người/buổi</p>
          <SessionList sessions={sessions} cta="Chọn buổi này" />
        </div>
      </section>

      {/* 10 · Form */}
      <section className="wbn-sec wbn-sec--form" id="dang-ky" aria-labelledby="wbn-form-title">
        <div className="s-container wbn-formwrap">
          <div className="wbn-formwrap__aside">
            <p className="wbn-eyebrow wbn-eyebrow--light">Miễn phí · {c.durationMin} phút</p>
            <h2 id="wbn-form-title">Đăng ký tham gia</h2>
            <p>Điền 2 thông tin chính là đủ. DANAVA sẽ liên hệ qua Zalo / điện thoại để xác nhận và gửi link tham gia trước buổi webinar.</p>
            <ul className="wbn-checks wbn-checks--light">{c.benefits.slice(0, 3).map(b => <li key={b}><BadgeCheck aria-hidden="true" />{b}</li>)}</ul>
          </div>
          <WebinarForm slug={webinar.slug} title={c.title} initial={sessions} cta={cta} />
        </div>
      </section>

      {/* 11 · FAQ */}
      {c.faq.length > 0 && (
        <section className="wbn-sec" aria-labelledby="wbn-faq">
          <div className="s-container wbn-faqwrap">
            <h2 id="wbn-faq" className="wbn-h2">Câu hỏi thường gặp</h2>
            <div className="wbn-faq">
              {c.faq.map(f => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Giải pháp đi kèm: nhỏ, nằm sau FAQ để không lấn CTA đăng ký */}
      {offers.length > 0 && (
        <section className="wbn-sec wbn-sec--soft" aria-labelledby="wbn-offers">
          <div className="s-container">
            <h2 id="wbn-offers" className="wbn-h3 wbn-h3--center">{c.offers.title}</h2>
            <ul className="wbn-offers">
              {offers.map(o => (
                <li key={o.title}>
                  <Link href={o.href}>
                    <span className="wbn-offers__t">{o.title}</span>
                    <span className="wbn-offers__p">{o.price}</span>
                    {o.note && <small>{o.note}</small>}
                    <span className="wbn-offers__go">Xem chi tiết <ArrowRight aria-hidden="true" /></span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 12 · CTA cuối */}
      <section className="wbn-end" aria-labelledby="wbn-end">
        <div className="s-container">
          <h2 id="wbn-end">{c.endCta.title}</h2>
          <p>{c.endCta.text}</p>
          <a className="s-btn s-btn--primary" href="#dang-ky">{cta} <ArrowRight aria-hidden="true" /></a>
        </div>
      </section>

      <a className="wbn-sticky" href="#dang-ky">{next ? <>{cta}<small>{vnDate(next.startsAt).split(', ')[1].slice(0, 5)} · {vnRange(next.startsAt, next.endsAt)} · còn {next.left} suất</small></> : cta}</a>
    </main>
  );
}
