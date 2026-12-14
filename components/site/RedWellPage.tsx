/**
 * /giai-phap/redwell/ — landing giới thiệu website RedWell (liệu pháp ánh sáng đỏ), trỏ về https://redwelltherapy.com/en.
 * Phong cách sang: nền đen ấm, ánh đỏ, tiêu đề chữ mảnh cỡ lớn — theo tinh thần website RedWell.
 * Giữ menu, thanh tab điện thoại và chân trang DANAVA; ẩn nền trang trí, ANNA và nút liên hệ nhanh (CSS, khi có main.rw).
 * Nội dung: lib/redwell.ts. CSS: app/(site)/site-redwell.css (tiền tố rw-). Server component.
 */
import { Activity, ArrowUpRight, ChevronRight, Dumbbell, Home, Hotel, Languages, LayoutGrid, Moon, RotateCcw, ShoppingBag, Sparkles, Stethoscope, Sun } from 'lucide-react';
import { REDWELL, REDWELL_HOST, redwellLink } from '@/lib/redwell';

const METHOD_ICONS = { move: Activity, recover: RotateCcw, radiate: Sun, sleep: Moon } as const;
const SPACE_ICONS = { home: Home, studio: Dumbbell, clinic: Stethoscope, hotel: Hotel } as const;
const SITE_ICONS = [Sparkles, Languages, LayoutGrid, ShoppingBag];
const ext = { target: '_blank', rel: 'noopener' } as const;
const NewTab = () => <span className="rw-sr"> (mở tab mới)</span>;

function Browser({ src, alt, w = 1440, h = 860, eager }: { src: string; alt: string; w?: number; h?: number; eager?: boolean }) {
  return (
    <div className="rw-browser">
      <span className="rw-browser__bar" aria-hidden="true"><i /><i /><i /><em>{REDWELL_HOST}</em></span>
      <img src={src} alt={alt} width={w} height={h} loading={eager ? 'eager' : 'lazy'} decoding="async" fetchPriority={eager ? 'high' : undefined} />
    </div>
  );
}

/** Tấm đèn LED dựng bằng CSS (không phải ảnh sản phẩm) — chỉ để tạo không khí ánh sáng đỏ */
function LightPanel({ className = '' }: { className?: string }) {
  return <span className={`rw-led ${className}`} aria-hidden="true"><span className="rw-led__face" /></span>;
}

function Head({ id, eyebrow, title, accent, lead }: { id: string; eyebrow: string; title: string; accent?: string; lead?: string }) {
  return (
    <div className="rw-head">
      <div>
        <p className="rw-eyebrow">{eyebrow}</p>
        <h2 className="rw-h2" id={id}>{title}{accent && <> <em>{accent}</em></>}</h2>
      </div>
      {lead && <p className="rw-head__lead">{lead}</p>}
    </div>
  );
}

export function RedWellPage() {
  const t = REDWELL;
  const groups = [...new Set(t.panels.map(p => p.group))];
  return (
    <main id="main" className="rw">

      {/* 1. Đầu trang */}
      <section className="rw-hero" aria-labelledby="rw-title">
        <span className="rw-hero__glow" aria-hidden="true" />
        <div className="rw-wrap rw-hero__grid">
          <div className="rw-hero__copy">
            <p className="rw-brand"><b>Redwell</b><span>Red light therapy</span></p>
            <p className="rw-eyebrow">{t.hero.kicker}</p>
            <h1 className="rw-title" id="rw-title">{t.hero.title} <em>{t.hero.accent}</em></h1>
            <p className="rw-lead">{t.hero.lead}</p>
            <div className="rw-cta">
              <a className="rw-btn rw-btn--red" href={redwellLink()} {...ext}>Vào website RedWell <ArrowUpRight aria-hidden="true" /><NewTab /></a>
              <a className="rw-btn rw-btn--line" href="#san-pham">Xem dòng sản phẩm <ChevronRight aria-hidden="true" /></a>
            </div>
            <ul className="rw-tags" aria-label="Dành cho">
              {t.spaces.map(s => <li key={s.id}>{s.name}</li>)}
            </ul>
          </div>
          <div className="rw-stage">
            <LightPanel className="rw-led--hero" />
            <div className="rw-stage__shot"><Browser src={t.hero.shot} alt="Trang chủ website RedWell: Your wellness starts here" eager /></div>
            <span className="rw-float" aria-hidden="true"><Sparkles />Ánh sáng đỏ & cận hồng ngoại</span>
          </div>
        </div>
      </section>

      {/* 2. Phương pháp RedWell */}
      <section className="rw-sec" id="phuong-phap" aria-labelledby="rw-method" tabIndex={-1}>
        <div className="rw-wrap">
          <Head id="rw-method" eyebrow="The Redwell® Method" title="Bốn cách" accent="cảm nhận sự khác biệt" lead="Vận động, phục hồi, chăm sóc da và giấc ngủ sâu, gom trong một thói quen đơn giản." />
          <ol className="rw-method">
            {t.method.map((m, i) => {
              const Icon = METHOD_ICONS[m.id as keyof typeof METHOD_ICONS];
              return (
                <li key={m.id}>
                  <span className="rw-method__no" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <span className="rw-method__icon" aria-hidden="true"><Icon /></span>
                  <h3>{m.name} <small lang="en">{m.en}</small></h3>
                  <p>{m.text}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* 3. Dòng sản phẩm */}
      <section className="rw-sec rw-sec--light" id="san-pham" aria-labelledby="rw-panels" tabIndex={-1}>
        <div className="rw-wrap">
          <Head id="rw-panels" eyebrow="Choose your Redwell" title="Một tấm đèn" accent="cho mỗi không gian" lead="Bốn tấm đèn RedWell, thiết kế cho từng không gian, nhu cầu và cách dùng khác nhau." />
          {groups.map(g => (
            <div key={g} className="rw-group">
              <p className="rw-group__name">{g}</p>
              <ul className="rw-panels">
                {t.panels.filter(p => p.group === g).map(p => (
                  <li key={p.name}>
                    <LightPanel className={`rw-led--card rw-led--${p.name.toLowerCase().replace(/\s+/g, '-')}`} />
                    <h3>{p.name}</h3>
                    <p className="rw-panels__lead">{p.lead}</p>
                    <p className="rw-panels__fit">{p.fit}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="rw-note">Thông số, giá và chính sách bảo hành xem trên website RedWell. <a href={redwellLink()} {...ext}>Xem trên {REDWELL_HOST}<ArrowUpRight aria-hidden="true" /><NewTab /></a></p>
        </div>
      </section>

      {/* 4. SmartGlow + PulseMini */}
      <section className="rw-sec" aria-label="SmartGlow và PulseMini">
        <div className="rw-wrap rw-extras">
          {t.extras.map((x, i) => (
            <article key={x.id} className={`rw-extra${i % 2 ? ' rw-extra--flip' : ''}`} aria-labelledby={`rw-x-${x.id}`}>
              <div className="rw-extra__copy">
                <p className="rw-eyebrow">{x.group}</p>
                <h3 className="rw-h3" id={`rw-x-${x.id}`}>{x.name}</h3>
                <p>{x.text}</p>
                <p className="rw-extra__tags">{x.tags}</p>
              </div>
              <Browser src={x.shot} alt={`Phần ${x.name} trên website RedWell`} />
            </article>
          ))}
        </div>
      </section>

      {/* 5. Không gian */}
      <section className="rw-sec rw-sec--glow" aria-labelledby="rw-spaces">
        <div className="rw-wrap">
          <Head id="rw-spaces" eyebrow="Cho mọi không gian" title="Từ phòng ngủ" accent="tới resort" />
          <ul className="rw-spaces">
            {t.spaces.map(s => { const Icon = SPACE_ICONS[s.id as keyof typeof SPACE_ICONS]; return <li key={s.id}><Icon aria-hidden="true" /><h3>{s.name}</h3><p>{s.text}</p></li>; })}
          </ul>
        </div>
      </section>

      {/* 6. Website RedWell */}
      <section className="rw-sec rw-sec--light" id="website" aria-labelledby="rw-site" tabIndex={-1}>
        <div className="rw-wrap">
          <Head id="rw-site" eyebrow="Website RedWell" title="Sang trọng" accent="như chính sản phẩm" lead={`Toàn bộ sản phẩm, câu chuyện thương hiệu và cách liên hệ có trên ${REDWELL_HOST}.`} />
          <ul className="rw-site">
            {t.site.map((s, i) => { const Icon = SITE_ICONS[i]; return <li key={s.title}><Icon aria-hidden="true" /><h3>{s.title}</h3><p>{s.text}</p></li>; })}
          </ul>
          <div className="rw-gallery">
            {t.shots.map(s => <figure key={s.src}><Browser src={s.src} alt={s.alt} w={s.w} h={s.h} /><figcaption>{s.caption}</figcaption></figure>)}
          </div>
          <div className="rw-phones">
            {t.phones.map(p => <div key={p.src} className="rw-phone"><img src={p.src} alt={p.alt} width={390} height={844} loading="lazy" decoding="async" /></div>)}
          </div>
          <ul className="rw-pages" aria-label="Các trang trên website RedWell">
            {t.pages.map((p, i) => <li key={p.label}><a href={redwellLink(p.path)} {...ext}><em aria-hidden="true">{String(i + 1).padStart(2, '0')}</em>{p.label}<ArrowUpRight aria-hidden="true" /><NewTab /></a></li>)}
          </ul>
        </div>
      </section>

      {/* 7. Lời mời cuối trang */}
      <section className="rw-sec rw-end" aria-labelledby="rw-end">
        <LightPanel className="rw-led--end" />
        <div className="rw-wrap rw-end__in">
          <p className="rw-eyebrow">Your wellness starts here</p>
          <h2 className="rw-h2" id="rw-end">Khám phá RedWell <em>trên website chính thức</em></h2>
          <p>Sản phẩm, giá, bảo hành và cách đặt mua: tất cả có trên {REDWELL_HOST}.</p>
          <div className="rw-cta rw-cta--center">
            <a className="rw-btn rw-btn--red" href={redwellLink()} {...ext}>Vào website RedWell <ArrowUpRight aria-hidden="true" /><NewTab /></a>
            <a className="rw-btn rw-btn--line" href={redwellLink('/pages/contact-us')} {...ext}>Liên hệ RedWell <ChevronRight aria-hidden="true" /><NewTab /></a>
          </div>
        </div>
      </section>

      <footer className="rw-foot">
        <div className="rw-wrap rw-foot__in">
          <p className="rw-brand rw-brand--sm"><b>Redwell</b></p>
          <p>{t.disclaimer}</p>
        </div>
      </footer>

      {/* Nút nổi: luôn đi thẳng tới website RedWell */}
      <a className="rw-go" href={redwellLink()} {...ext}><span className="rw-go__dot" aria-hidden="true" /><span><b>Vào website RedWell</b>{REDWELL_HOST}</span><ArrowUpRight aria-hidden="true" /><NewTab /></a>
    </main>
  );
}
