/**
 * Nhóm khối A của trang chiến dịch: cHero, audience, pains, beforeAfter, showcase, agenda, speakers, benefits.
 * Trả nội dung bên trong — khung <section> (data-block-id, nền, anim, anchor…) do LandingBlocks bọc.
 * Mọi phần chữ / ảnh có data-field để trình chỉnh sửa nhảy tới đúng trường.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  ArrowRight, ArrowUpRight, Check, CircleCheck, Clock, Gift, Handshake, Lightbulb, MessagesSquare, MonitorPlay, Sparkles, Users, X, type LucideIcon
} from 'lucide-react';
import { videoEmbed, type PageBlock } from '@/lib/page-blocks';
import { PainCards } from '@/components/site/PainCards';
import type { BlockRenderer, CampaignCtx } from './contract';
import { Countdown, LazyVideo } from './Countdown';
import '@/app/(site)/site-campaign-a.css';

type Item = Record<string, unknown>;
const s = (v: unknown) => (typeof v === 'string' ? v : '');
const list = (v: unknown): Item[] => (Array.isArray(v) ? v.filter((x): x is Item => !!x && typeof x === 'object') : []);
const num = (i: number) => String(i + 1).padStart(2, '0');

function Btn({ label, href, primary, field }: { label: string; href: string; primary?: boolean; field: string }) {
  if (!label) return null;
  const cls = `cp-btn ${primary ? 'cp-btn--primary' : 'cp-btn--ghost'}`;
  const target = href || '#';
  const inner = <>{label}{primary && <ArrowRight aria-hidden="true" className="cpa-btn-ico" />}</>;
  if (target.startsWith('http')) return <a className={cls} href={target} target="_blank" rel="noopener" data-field={field}>{inner}</a>;
  if (target.startsWith('#')) return <a className={cls} href={target} data-field={field}>{inner}</a>;
  return <Link className={cls} href={target} data-field={field}>{inner}</Link>;
}

function Head({ d }: { d: Item }) {
  if (!s(d.kicker) && !s(d.title) && !s(d.lead)) return null;
  return (
    <div className="cp-head">
      {s(d.kicker) && <p className="cp-kicker" data-field="kicker">{s(d.kicker)}</p>}
      {s(d.title) && <h2 className="cp-h2" data-field="title">{s(d.title)}</h2>}
      {s(d.lead) && <p className="cp-lead" data-field="lead">{s(d.lead)}</p>}
    </div>
  );
}

/** Ô trống chỉ hiện khi đang soạn (xem trước) — trang thật không có ảnh giả */
const Empty = ({ ctx, field, children }: { ctx?: CampaignCtx; field: string; children: ReactNode }) =>
  ctx?.preview ? <div className="cpa-empty" data-field={field}>{children}</div> : null;

/* ------------------------------------------------------------ cHero */
function Hero({ d, ctx }: { d: Item; ctx?: CampaignCtx }) {
  const layout = s(d.layout) === 'center' ? 'center' : s(d.layout) === 'portrait' ? 'portrait' : 'split';
  const facts = list(d.facts).map(f => s(f.text)).filter(Boolean);
  const img = s(d.image), img2 = s(d.image2);
  const sessions = ctx?.sessions || [];
  const showCount = d.countdown === true && sessions.length > 0;
  const hasVisual = !!(img || img2);
  return (
    <div className={`cpa-hero cpa-hero--${layout}${hasVisual ? '' : ' cpa-hero--novisual'}`}>
      <div className="cpa-hero__copy">
        {s(d.badge) && <p className="cpa-badge" data-field="badge"><span className="cpa-badge__dot" aria-hidden="true" />{s(d.badge)}</p>}
        {s(d.kicker) && <p className="cp-kicker" data-field="kicker">{s(d.kicker)}</p>}
        <h1 className="cp-h1 cpa-hero__title">
          <span className="cpa-hero__main" data-field="title">{s(d.title)}</span>
          {s(d.accent) && <span className="cpa-hero__accent cp-accent" data-field="accent">{s(d.accent)}</span>}
        </h1>
        {s(d.subtitle) && <p className="cpa-hero__sub" data-field="subtitle">{s(d.subtitle)}</p>}
        {s(d.lead) && <p className="cpa-hero__q" data-field="lead">{s(d.lead)}</p>}
        {facts.length > 0 && (
          <ul className="cpa-chips" data-field="facts">
            {facts.map((f, i) => <li key={i}>{f}</li>)}
          </ul>
        )}
        <div className="cp-actions">
          <Btn label={s(d.primaryLabel)} href={s(d.primaryHref)} primary field="primaryLabel" />
          <Btn label={s(d.secondaryLabel)} href={s(d.secondaryHref)} field="secondaryLabel" />
        </div>
        {showCount && <Countdown sessions={sessions} field="countdown" />}
      </div>
      {layout === 'portrait' ? (img ? (
        <div className="cpa-hero__visual cpa-portrait">
          <i className="cpa-portrait__orbit" aria-hidden="true" />
          <i className="cpa-portrait__sun" aria-hidden="true" />
          <figure className="cpa-portrait__frame" data-field="image">
            <img src={img} alt={s(d.kicker) || s(d.title)} width={800} height={1200} fetchPriority="high" decoding="async" />
          </figure>
        </div>
      ) : <Empty ctx={ctx} field="image">Chọn ảnh chân dung diễn giả</Empty>) : hasVisual ? (
        <div className="cpa-hero__visual">
          <i className="cpa-hero__glow" aria-hidden="true" />
          {img && (
            <figure className="cpa-browser" data-field="image">
              <div className="cpa-browser__bar" aria-hidden="true"><i /><i /><i /><span /></div>
              <img src={img} alt={`${s(d.title)} — giao diện sản phẩm`} width={1600} height={1000} fetchPriority="high" decoding="async" />
            </figure>
          )}
          {img2 && (
            <figure className={`cpa-phone${img ? '' : ' cpa-phone--solo'}`} data-field="image2">
              <img src={img2} alt={`${s(d.title)} — ứng dụng trên điện thoại`} width={390} height={844} fetchPriority={img ? 'auto' : 'high'} decoding="async" />
            </figure>
          )}
        </div>
      ) : <Empty ctx={ctx} field="image">Chọn ảnh giao diện sản phẩm cho banner</Empty>}
    </div>
  );
}

/* ------------------------------------------------------------ audience */
function Audience({ d, ctx }: { d: Item; ctx?: CampaignCtx }) {
  const items = list(d.items);
  return (
    <div className="cpa-wrap">
      <Head d={d} />
      <div className="cpa-aud cpa-snap" data-field="items">
        {items.map((it, i) => (
          <article key={i} className="cpa-aud__card">
            <div className="cpa-aud__img">
              {s(it.image) ? <img src={s(it.image)} alt={s(it.title)} loading="lazy" decoding="async" width={800} height={600} />
                : <Empty ctx={ctx} field="items">Chọn ảnh</Empty>}
              <span className="cpa-aud__n" aria-hidden="true">{num(i)}</span>
            </div>
            <div className="cpa-aud__body">
              <h3>{s(it.title)}</h3>
              {s(it.text) && <p>{s(it.text)}</p>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ pains */
function Pains({ d }: { d: Item }) {
  const items = list(d.items).map(it => ({
    title: s(it.title), text: s(it.text), icon: s(it.icon), image: s(it.image), linkLabel: s(it.linkLabel), linkHref: s(it.linkHref)
  })).filter(it => it.title);
  return (
    <div className="cpa-wrap cpa-pains">
      <Head d={d} />
      {items.length > 0 && <PainCards items={items} field="items" />}
      {s(d.message) && <p className="cpa-pains__msg" data-field="message">{s(d.message)}</p>}
    </div>
  );
}

/* ------------------------------------------------------------ beforeAfter */
function BeforeAfter({ d }: { d: Item }) {
  const before = list(d.before).map(x => s(x.text)).filter(Boolean);
  const after = list(d.after).map(x => s(x.text)).filter(Boolean);
  return (
    <div className="cpa-wrap">
      <Head d={d} />
      <div className="cpa-ba">
        <div className="cpa-ba__col cpa-ba__col--before">
          <h3 className="cpa-ba__title" data-field="beforeTitle">{s(d.beforeTitle) || 'Trước'}</h3>
          <ul data-field="before">
            {before.map((t, i) => <li key={i}><span className="cpa-ba__ico" aria-hidden="true"><X /></span>{t}</li>)}
          </ul>
        </div>
        <div className="cpa-ba__arrow" aria-hidden="true"><ArrowRight /></div>
        <div className="cpa-ba__col cpa-ba__col--after">
          <h3 className="cpa-ba__title" data-field="afterTitle">{s(d.afterTitle) || 'Sau'}</h3>
          <ul data-field="after">
            {after.map((t, i) => <li key={i}><span className="cpa-ba__ico" aria-hidden="true"><Check /></span>{t}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ showcase */
function Showcase({ d, ctx }: { d: Item; ctx?: CampaignCtx }) {
  const items = list(d.items);
  return (
    <div className="cpa-wrap">
      <Head d={d} />
      <div className={`cpa-bento cpa-bento--n${Math.min(items.length, 8)}`} data-field="items">
        {items.map((it, i) => (
          <figure key={i} className="cpa-shot">
            <div className="cpa-shot__img">
              {s(it.image) ? <img src={s(it.image)} alt={s(it.title)} loading="lazy" decoding="async" width={1200} height={800} />
                : <Empty ctx={ctx} field="items">Chọn ảnh chụp màn hình thật</Empty>}
            </div>
            <figcaption>
              <span className="cpa-shot__n" aria-hidden="true">{num(i)}</span>
              <h3>{s(it.title)}</h3>
              {s(it.text) && <p>{s(it.text)}</p>}
            </figcaption>
          </figure>
        ))}
      </div>
      {s(d.buttonLabel) && <div className="cp-actions cpa-center"><Btn label={s(d.buttonLabel)} href={s(d.buttonHref)} primary field="buttonLabel" /></div>}
    </div>
  );
}

/* ------------------------------------------------------------ agenda */
const minutes = (t: string) => { const m = t.match(/^\s*(\d{1,3})\s*phút\s*$/i); return m ? Number(m[1]) : null; };

function Agenda({ d }: { d: Item }) {
  const items = list(d.items);
  const mins = items.map(it => minutes(s(it.time)));
  const sum = items.length > 1 && mins.every(m => m !== null) ? mins.reduce<number>((a, m) => a + (m || 0), 0) : 0;
  const total = s(d.total) || (sum ? `Tổng thời lượng: ${sum} phút` : '');
  return (
    <div className="cpa-wrap">
      <Head d={d} />
      <ol className="cpa-agenda" data-field="items">
        {items.map((it, i) => (
          <li key={i} className="cpa-agenda__card">
            <div className="cpa-agenda__top">
              <span className="cpa-agenda__n">{num(i)} <i aria-hidden="true">•</i></span>
              {s(it.time) && <span className="cpa-agenda__time"><Clock aria-hidden="true" />{s(it.time)}</span>}
            </div>
            <h3>{s(it.title)}</h3>
            {s(it.text) && <p>{s(it.text)}</p>}
          </li>
        ))}
      </ol>
      {total && <p className="cpa-agenda__total" data-field="total"><Clock aria-hidden="true" />{total}</p>}
    </div>
  );
}

/* ------------------------------------------------------------ speakers */
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(-2).map(w => w[0]).join('').toUpperCase();

function SpeakerLink({ href, name }: { href: string; name: string }) {
  if (!href) return null;
  const inner = <>Xem hồ sơ<ArrowUpRight aria-hidden="true" /></>;
  const label = `Xem hồ sơ ${name}`;
  if (href.startsWith('http')) return <a className="cpa-spk__link" href={href} target="_blank" rel="noopener" aria-label={label}>{inner}</a>;
  if (href.startsWith('#')) return <a className="cpa-spk__link" href={href} aria-label={label}>{inner}</a>;
  return <Link className="cpa-spk__link" href={href} aria-label={label}>{inner}</Link>;
}

function Speakers({ d }: { d: Item }) {
  const items = list(d.items).filter(it => s(it.name));
  return (
    <div className="cpa-wrap">
      <Head d={d} />
      <div className={`cpa-speakers cpa-snap${items.length === 1 ? ' cpa-speakers--solo' : ''}`} data-field="items">
        {items.map((it, i) => {
          const name = s(it.name);
          const photo = s(it.image)
            ? <img src={s(it.image)} alt={name} loading="lazy" decoding="async" width={600} height={720} />
            : <span className="cpa-spk__initials" aria-hidden="true">{initials(name)}</span>;
          const vid = videoEmbed(s(it.video));
          const pill = [s(it.role), s(it.company)].filter(Boolean).join(' · ');
          const bio = s(it.bio).split('\n').map(x => x.trim()).filter(Boolean);
          return (
            <article key={i} className="cpa-spk">
              <div className="cpa-spk__photo">
                {vid ? <LazyVideo kind={vid.kind} src={vid.src} label={`Xem video giới thiệu ${name}`}>{photo}</LazyVideo> : photo}
              </div>
              <div className="cpa-spk__body">
                <h3 className="cpa-spk__name">{name}</h3>
                {pill && <p className="cpa-spk__pill">{pill}</p>}
                {bio.length > 0 && <ul className="cpa-spk__bio">{bio.map((b, j) => <li key={j}>{b}</li>)}</ul>}
                <SpeakerLink href={s(it.link)} name={name} />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ benefits */
const BENEFIT_ICONS: [RegExp, LucideIcon][] = [
  [/kinh nghiệm|học/i, Lightbulb], [/phương pháp|số hoá|số hóa|khám phá/i, Sparkles], [/demo|trực tiếp|xem/i, MonitorPlay],
  [/tư vấn|hỏi đáp/i, MessagesSquare], [/kết nối|đội ngũ|cộng đồng/i, Handshake], [/quà|miễn phí|tặng|trải nghiệm/i, Gift], [/khách|hội viên|người/i, Users]
];
const benefitIcon = (t: string) => BENEFIT_ICONS.find(([re]) => re.test(t))?.[1] || CircleCheck;

function Benefits({ d }: { d: Item }) {
  const items = list(d.items).filter(it => s(it.title));
  return (
    <div className="cpa-wrap">
      <Head d={d} />
      <ul className="cpa-benefits" data-field="items">
        {items.map((it, i) => {
          const Icon = benefitIcon(s(it.title));
          return (
            <li key={i} className="cpa-benefit">
              <span className="cpa-benefit__ico" aria-hidden="true"><Icon /></span>
              <span className="cpa-benefit__n" aria-hidden="true">{num(i)}</span>
              <h3>{s(it.title)}</h3>
              {s(it.text) && <p>{s(it.text)}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export const renderBlockA: BlockRenderer = (b: PageBlock, ctx) => {
  const d = b.data;
  switch (b.type) {
    case 'cHero': return <Hero d={d} ctx={ctx} />;
    case 'audience': return <Audience d={d} ctx={ctx} />;
    case 'pains': return <Pains d={d} />;
    case 'beforeAfter': return <BeforeAfter d={d} />;
    case 'showcase': return <Showcase d={d} ctx={ctx} />;
    case 'agenda': return <Agenda d={d} />;
    case 'speakers': return <Speakers d={d} />;
    case 'benefits': return <Benefits d={d} />;
    default: return undefined;
  }
};
