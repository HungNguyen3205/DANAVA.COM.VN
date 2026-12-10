/**
 * /giai-phap/tri-an/ — landing TRI ÂN, trỏ về website TRI ÂN ở tên miền con của danava.com.vn (server component).
 * Trang mang thương hiệu TRI ÂN: khung DANAVA (đầu trang, chân trang, ANNA, nút liên hệ) được ẩn bằng CSS khi có main.ta,
 * thay bằng đầu trang + thanh điều hướng dưới (điện thoại) theo phong cách ứng dụng Tri Ân Care.
 * Nội dung: lib/tri-an.ts. CSS: app/(site)/site-tri-an.css (tiền tố ta-).
 */
import { ArrowUpRight, BellRing, Check, ChevronRight, HeartPulse, House, Info, LayoutGrid, ShoppingBag, Building2, Watch, UserRound, Activity, Users, Bot, Globe, Phone } from 'lucide-react';
import { TRI_AN, TRI_AN_URL, triAnLink } from '@/lib/tri-an';
import { TriAnHold } from './TriAnHero';

const ECO_ICONS = { care: HeartPulse, gs206: Watch, store: ShoppingBag, complex: Building2 } as const;
const CARE_ICONS = [UserRound, Activity, Users, Bot];
const host = TRI_AN_URL.replace(/^https?:\/\//, '');
const ext = { target: '_blank', rel: 'noopener' } as const;
const NewTab = () => <span className="ta-sr"> (mở tab mới)</span>;
const NAV = [
  { href: '#he-sinh-thai', label: 'Hệ sinh thái', icon: LayoutGrid },
  { href: '#tri-an-care', label: 'Tri Ân Care', icon: HeartPulse },
  { href: '#gs206', label: 'GS206', icon: Watch },
  { href: '#website', label: 'Website', icon: Globe }
];

function Browser({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="ta-browser">
      <span className="ta-browser__bar" aria-hidden="true"><i /><i /><i /><em>{host}</em></span>
      <img src={src} alt={alt} width={1440} height={900} loading="lazy" decoding="async" />
    </div>
  );
}

/** Dòng tiêu đề khối kiểu ứng dụng: tiêu đề bên trái, liên kết "Xem…" bên phải */
function Row({ id, eyebrow, title, accent, link }: { id: string; eyebrow: string; title: string; accent?: string; link?: { href: string; label: string } }) {
  return (
    <div className="ta-row">
      <div>
        <p className="ta-eyebrow">{eyebrow}</p>
        <h2 className="ta-h2" id={id}>{title}{accent && <> <span>{accent}</span></>}</h2>
      </div>
      {link && <a className="ta-more" href={link.href} {...ext}>{link.label}<ChevronRight aria-hidden="true" /><NewTab /></a>}
    </div>
  );
}

export function TriAnPage() {
  const t = TRI_AN;
  return (
    <main id="main" className="ta">
      {/* Đầu trang TRI ÂN */}
      <header className="ta-top" id="dau-trang">
        <div className="ta-wrap ta-top__in">
          <a className="ta-logo" href="#dau-trang" aria-label="TRI ÂN — đầu trang">
            <img src="/assets/tri-an/logo-mark.png" alt="" width={44} height={42} />
            <span><b>TRI ÂN</b>Chăm sóc đấng sinh thành</span>
          </a>
          <nav className="ta-top__nav" aria-label="Các phần của trang">
            {NAV.map(n => <a key={n.href} href={n.href}>{n.label}</a>)}
          </nav>
          <a className="ta-btn ta-btn--rose ta-btn--sm" href={triAnLink()} {...ext}>Mở website<ArrowUpRight aria-hidden="true" /><NewTab /></a>
        </div>
      </header>

      {/* 1. Đầu trang: tay cầm điện thoại */}
      <section className="ta-hero" aria-labelledby="ta-title">
        <svg className="ta-pulse" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M0 60 H420 L450 60 L470 20 L495 105 L520 8 L545 80 L560 60 H1200" />
        </svg>
        <div className="ta-wrap ta-hero__grid">
          <div className="ta-hero__copy">
            <p className="ta-chip"><span aria-hidden="true" />{t.hero.kicker}</p>
            <h1 className="ta-title" id="ta-title">{t.hero.title} <span>{t.hero.accent}</span></h1>
            <p className="ta-lead">{t.hero.lead}</p>
            <div className="ta-cta">
              <a className="ta-btn ta-btn--rose" href={triAnLink()} {...ext}>Mở website TRI ÂN <ArrowUpRight aria-hidden="true" /><NewTab /></a>
              <a className="ta-btn ta-btn--ghost" href="#he-sinh-thai">Khám phá hệ sinh thái <ChevronRight aria-hidden="true" /></a>
            </div>
            <ul className="ta-stats" aria-label="Điểm nổi bật">
              <li><HeartPulse aria-hidden="true" /><b>Theo dõi</b>từ xa</li>
              <li><BellRing aria-hidden="true" /><b>SOS</b>3 cấp độ</li>
              <li><Users aria-hidden="true" /><b>Gia đình</b>cùng chăm sóc</li>
            </ul>
          </div>
          <div className="ta-stage">
            <TriAnHold />
            <span className="ta-float ta-float--1" aria-hidden="true"><HeartPulse />Theo dõi nhịp tim</span>
            <span className="ta-float ta-float--2" aria-hidden="true"><BellRing />SOS 3 cấp độ</span>
            <span className="ta-float ta-float--3" aria-hidden="true"><Watch />Kết nối đồng hồ GS206</span>
          </div>
        </div>
      </section>

      {/* 2. Thẻ "người thân" kiểu banner của ứng dụng */}
      <section className="ta-sec ta-sec--tight" aria-label="Câu hỏi mở đầu">
        <div className="ta-wrap">
          <div className="ta-banner">
            <img src="/assets/tri-an/ong-ba.jpg" alt="" width={1200} height={662} loading="lazy" decoding="async" />
            <p className="ta-banner__q">“{t.question}”</p>
            <p className="ta-banner__a">TRI ÂN giúp con cháu an tâm hơn mỗi ngày.</p>
          </div>
        </div>
      </section>

      {/* 3. Hệ sinh thái bốn lớp */}
      <section className="ta-sec" id="he-sinh-thai" aria-labelledby="ta-eco" tabIndex={-1}>
        <div className="ta-wrap">
          <Row id="ta-eco" eyebrow="Hệ sinh thái TRI ÂN" title="Bốn lớp" accent="cùng chăm sóc người cao tuổi" link={{ href: triAnLink('/gioi-thieu/'), label: 'Xem giới thiệu' }} />
          <ul className="ta-eco">
            {t.ecosystem.map(e => {
              const Icon = ECO_ICONS[e.id as keyof typeof ECO_ICONS];
              return (
                <li key={e.id}>
                  <p className="ta-card__head"><Icon aria-hidden="true" />{e.name}</p>
                  <p className="ta-card__text">{e.text}</p>
                  <a className="ta-link" href={triAnLink(e.path)} {...ext}>Xem chi tiết<ChevronRight aria-hidden="true" /><span className="ta-sr"> {e.name} (mở tab mới)</span></a>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* 4. Tri Ân Care + SOS */}
      <section className="ta-sec ta-sec--soft" id="tri-an-care" aria-labelledby="ta-care" tabIndex={-1}>
        <div className="ta-wrap">
          <Row id="ta-care" eyebrow="Ứng dụng" title="Tri Ân Care:" accent="an tâm và kịp thời" link={{ href: triAnLink('/tri-an-care/'), label: 'Xem Tri Ân Care' }} />
          <div className="ta-split">
            <ul className="ta-points">
              {t.care.points.map((p, i) => { const Icon = CARE_ICONS[i]; return <li key={p.title}><p className="ta-card__head"><Icon aria-hidden="true" />{p.title}</p><p className="ta-card__text">{p.text}</p></li>; })}
            </ul>
            <div className="ta-sosbox">
              <p className="ta-sosbox__title">Cảnh báo SOS 3 cấp độ</p>
              <ol className="ta-sos">
                {t.care.sos.map((s, i) => (
                  <li key={s.level} className={`ta-sos__l${i + 1}`}>
                    <span className="ta-sos__lv">{s.level}</span>
                    <b>{s.when}</b>
                    <span className="ta-sos__who"><BellRing aria-hidden="true" />{s.who}</span>
                  </li>
                ))}
              </ol>
              <div className="ta-help"><b>Cần trợ giúp?</b><span><Phone aria-hidden="true" />SOS</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Đồng hồ GS206 */}
      <section className="ta-sec" id="gs206" aria-labelledby="ta-watch" tabIndex={-1}>
        <div className="ta-wrap">
          <Row id="ta-watch" eyebrow="Thiết bị" title="GS206:" accent="một chiếc đồng hồ, ba lớp an tâm" link={{ href: triAnLink('/dong-ho-gs206/'), label: 'Xem chi tiết GS206' }} />
          <div className="ta-split ta-split--watch">
            <div className="ta-device">
              <span className="ta-device__watch" aria-hidden="true"><i>09:41</i></span>
              <div><b>GS206</b><small><i aria-hidden="true" />Đồng hồ 4G đo huyết áp</small></div>
            </div>
            <ul className="ta-checks">{t.watch.points.map(p => <li key={p}><Check aria-hidden="true" />{p}</li>)}</ul>
          </div>
          <p className="ta-note"><Info aria-hidden="true" />{t.watch.note}</p>
        </div>
      </section>

      {/* 6. Website TRI ÂN: 9 trang + ảnh */}
      <section className="ta-sec ta-sec--soft" id="website" aria-labelledby="ta-site" tabIndex={-1}>
        <div className="ta-wrap">
          <Row id="ta-site" eyebrow="Website TRI ÂN" title="Đi thẳng tới" accent="trang bạn cần" link={{ href: triAnLink(), label: host }} />
          <ul className="ta-pages">
            {t.pages.map((p, i) => <li key={p.path}><a href={triAnLink(p.path)} {...ext}><em aria-hidden="true">{String(i + 1).padStart(2, '0')}</em>{p.label}<ChevronRight aria-hidden="true" /><NewTab /></a></li>)}
          </ul>
          <div className="ta-gallery">
            {t.shots.map(s => <figure key={s.src}><Browser src={s.src} alt={s.alt} /><figcaption>{s.caption}</figcaption></figure>)}
          </div>
          <div className="ta-phones">
            {t.phones.map(p => <div key={p.src} className="ta-phone"><img src={p.src} alt={p.alt} width={390} height={844} loading="lazy" decoding="async" /></div>)}
          </div>
        </div>
      </section>

      {/* 7. Lời mời cuối trang */}
      <section className="ta-sec" aria-labelledby="ta-end">
        <div className="ta-wrap">
          <div className="ta-end">
            <img src="/assets/tri-an/logo-mark.png" alt="" width={88} height={84} loading="lazy" />
            <h2 className="ta-h2" id="ta-end">Cùng TRI ÂN <span>chăm sóc đấng sinh thành</span></h2>
            <p>Tìm hiểu đầy đủ Tri Ân Care, đồng hồ GS206 và hệ sinh thái TRI ÂN trên website chính thức.</p>
            <div className="ta-cta">
              <a className="ta-btn ta-btn--rose" href={triAnLink()} {...ext}>Mở website TRI ÂN <ArrowUpRight aria-hidden="true" /><NewTab /></a>
              <a className="ta-btn ta-btn--ghost" href={triAnLink('/lien-he/')} {...ext}>Liên hệ TRI ÂN <ChevronRight aria-hidden="true" /><NewTab /></a>
            </div>
          </div>
        </div>
      </section>

      <footer className="ta-foot">
        <div className="ta-wrap ta-foot__in">
          <span className="ta-logo ta-logo--sm"><img src="/assets/tri-an/logo-mark.png" alt="" width={32} height={30} /><span><b>TRI ÂN</b></span></span>
          <p>{t.disclaimer}</p>
        </div>
      </footer>

      {/* Nút nổi: luôn đi thẳng tới website TRI ÂN */}
      <a className="ta-go" href={triAnLink()} {...ext}><img src="/assets/tri-an/logo-mark.png" alt="" width={30} height={28} /><span><b>Vào website TRI ÂN</b>{host}</span><ArrowUpRight aria-hidden="true" /><NewTab /></a>

      {/* Thanh điều hướng dưới (điện thoại), như ứng dụng */}
      <nav className="ta-tabbar" aria-label="Điều hướng nhanh trang TRI ÂN">
        <a href="#dau-trang"><House aria-hidden="true" />Đầu trang</a>
        {NAV.map(n => { const Icon = n.icon; return <a key={n.href} href={n.href}><Icon aria-hidden="true" />{n.label}</a>; })}
      </nav>
    </main>
  );
}
