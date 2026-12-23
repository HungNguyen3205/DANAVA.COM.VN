/**
 * Nhóm khối B của trang chiến dịch: gift, journey, logos, statement, video, spacer, divider, schedule, register.
 * Chỉ trả nội dung bên trong — <section> (nền, anchor, hiệu ứng…) do LandingBlocks bọc.
 * Mỗi chữ / ảnh có data-field để trình chỉnh sửa bấm chọn; danh sách có data-field="items".
 * Không có số liệu giả: logo "studio" lấy từ STUDIO_DEPLOYMENTS (đã xác minh), lịch + suất đọc từ database (ctx.sessions).
 */
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { ArrowRight, CalendarDays, Clock, MonitorPlay, Users } from 'lucide-react';
import { videoEmbed, type PageBlock } from '@/lib/page-blocks';
import { STUDIO_DEPLOYMENTS } from '@/lib/studio-deployments';
import { vnDate, vnRange } from '@/lib/webinar';
import type { PublicSession } from '@/lib/webinar-view';
import { WebinarForm } from '../webinar/WebinarForm';
import { LandingForm } from '../LandingForm';
import { LiteVideo, PickSessionButton } from './blocks-b-client';
import type { BlockRenderer, CampaignCtx } from './contract';
import '@/app/(site)/site-webinar.css';
import '@/app/(site)/site-campaign-b.css';

type Item = Record<string, unknown>;
const s = (v: unknown) => (typeof v === 'string' ? v : '');
const list = (v: unknown): Item[] => (Array.isArray(v) ? (v as Item[]).filter(x => !!x && typeof x === 'object') : []);
const texts = (v: unknown) => list(v).map(x => s(x.text)).filter(Boolean);

function Btn({ label, href, field, ghost }: { label: string; href: string; field: string; ghost?: boolean }) {
  if (!label) return null;
  const cls = `cp-btn ${ghost ? 'cp-btn--ghost' : 'cp-btn--primary'}`;
  const to = href || '#dang-ky';
  if (to.startsWith('http')) return <a className={cls} href={to} target="_blank" rel="noopener" data-field={field}>{label}</a>;
  if (to.startsWith('#')) return <a className={cls} href={to} data-field={field}>{label}</a>;
  return <Link className={cls} href={to} data-field={field}>{label}</Link>;
}

/** Cụm kicker + tiêu đề + câu dẫn đầu khối */
function Head({ d, children }: { d: Item; children?: ReactNode }) {
  if (!s(d.kicker) && !s(d.title) && !s(d.lead) && !children) return null;
  return (
    <header className="cp-head">
      {s(d.kicker) && <p className="cp-kicker" data-field="kicker">{s(d.kicker)}</p>}
      {s(d.title) && <h2 className="cp-h2" data-field="title">{s(d.title)}</h2>}
      {s(d.lead) && <p className="cp-lead" data-field="lead">{s(d.lead)}</p>}
      {children}
    </header>
  );
}

const Placeholder = ({ children, field }: { children: ReactNode; field?: string }) => <div className="cpb-placeholder" data-field={field}>{children}</div>;

/* ------------------------------------------------------------ Quà tặng */
function Gift({ d }: { d: Item }) {
  const tags = texts(d.items);
  return (
    <div className="cpb-gift">
      <div className="cpb-gift__copy">
        {s(d.badge) && <p className="cpb-gift__badge" data-field="badge">{s(d.badge)}</p>}
        <h2 className="cp-h2 cpb-gift__title" data-field="title">{s(d.title)}</h2>
        {s(d.lead) && <p className="cpb-gift__lead" data-field="lead">{s(d.lead)}</p>}
        <div className="cp-actions"><Btn label={s(d.buttonLabel)} href={s(d.buttonHref)} field="buttonLabel" /></div>
      </div>
      <div className="cpb-gift__media">
        {s(d.image) ? <img src={s(d.image)} alt="" loading="lazy" data-field="image" /> : <Placeholder field="image">Chọn ảnh quà tặng</Placeholder>}
        <ul className="cpb-gift__tags" data-field="items">
          {tags.map((t, i) => <li key={i} className={`cpb-sticker cpb-sticker--${i % 6}`}>{t}</li>)}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Hành trình */
function Journey({ d }: { d: Item }) {
  const steps = list(d.items);
  return (
    <>
      <Head d={d} />
      <ol className="cpb-journey" data-field="items" style={{ '--cpb-n': Math.max(steps.length, 1) } as CSSProperties}>
        {steps.map((it, i) => (
          <li key={i} className="cpb-journey__step">
            <span className="cpb-journey__dot" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <h3>{s(it.title)}</h3>
            {s(it.text) && <p>{s(it.text)}</p>}
          </li>
        ))}
      </ol>
    </>
  );
}

/* ------------------------------------------------------------ Khách hàng & đối tác */
function Logos({ d }: { d: Item }) {
  const studio = (s(d.source) || 'studio') === 'studio';
  const manual = list(d.items).filter(it => s(it.image) || s(it.name));
  return (
    <>
      <Head d={d} />
      {studio ? (
        <ul className="cpb-clients" data-field="source">
          {STUDIO_DEPLOYMENTS.map(x => (
            <li key={x.id} className="cpb-client">
              <div className="cpb-client__cover"><img src={x.image} alt="" loading="lazy" /></div>
              <div className="cpb-client__body">
                <img className="cpb-client__logo" src={x.logo} alt={`Logo ${x.client}`} loading="lazy" />
                <h3>{x.client}</h3>
                <p>{x.text}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : manual.length ? (
        <ul className="cpb-logos" data-field="items">
          {manual.map((it, i) => (
            <li key={i} className="cpb-logo">
              {s(it.image) ? <img src={s(it.image)} alt={s(it.name) ? `Logo ${s(it.name)}` : ''} loading="lazy" /> : <b>{s(it.name)}</b>}
              {s(it.image) && s(it.name) && <span className="cpb-logo__name">{s(it.name)}</span>}
              {s(it.text) && <small>{s(it.text)}</small>}
            </li>
          ))}
        </ul>
      ) : <Placeholder field="items">Thêm logo đơn vị đã triển khai thật</Placeholder>}
      {s(d.linkLabel) && (
        <p className="cpb-more">
          {s(d.linkHref).startsWith('http')
            ? <a href={s(d.linkHref)} target="_blank" rel="noopener" data-field="linkLabel">{s(d.linkLabel)} <ArrowRight aria-hidden="true" /></a>
            : <Link href={s(d.linkHref) || '/du-an/'} data-field="linkLabel">{s(d.linkLabel)} <ArrowRight aria-hidden="true" /></Link>}
        </p>
      )}
    </>
  );
}

/* ------------------------------------------------------------ Kêu gọi lớn */
function Statement({ d }: { d: Item }) {
  return (
    <div className="cpb-statement">
      <span className="cpb-statement__glow" aria-hidden="true" />
      {s(d.kicker) && <p className="cp-kicker cpb-statement__kicker" data-field="kicker">{s(d.kicker)}</p>}
      <h2 className="cpb-statement__title">
        <span data-field="title">{s(d.title)}</span>
        {s(d.accent) && <> <span className="cp-accent" data-field="accent">{s(d.accent)}</span></>}
      </h2>
      {s(d.lead) && <p className="cpb-statement__lead" data-field="lead">{s(d.lead)}</p>}
      <div className="cp-actions">
        <Btn label={s(d.buttonLabel)} href={s(d.buttonHref)} field="buttonLabel" />
        <Btn label={s(d.secondaryLabel)} href={s(d.secondaryHref)} field="secondaryLabel" ghost />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Video */
function Video({ d }: { d: Item }) {
  const v = videoEmbed(s(d.url));
  const yt = s(d.url).match(/(?:v=|embed\/|shorts\/|youtu\.be\/)([A-Za-z0-9_-]{6,20})/);
  const poster = s(d.poster) || (v?.kind === 'iframe' && yt ? `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg` : '');
  return (
    <>
      <Head d={d} />
      <figure className="cpb-video">
        <div className="cpb-video__box" data-field="url">
          {!v ? <Placeholder>Dán đường dẫn YouTube, Vimeo hoặc file MP4 trong thư viện</Placeholder>
            : v.kind === 'file'
              ? <video src={v.src} poster={s(d.poster) || undefined} controls playsInline preload="none" data-field="poster" />
              : <LiteVideo src={v.src} poster={poster} title={s(d.title)} />}
        </div>
        {s(d.caption) && <figcaption data-field="caption">{s(d.caption)}</figcaption>}
      </figure>
    </>
  );
}

/* ------------------------------------------------------------ Lịch webinar */
function Slot({ x, cta, preview, format }: { x: PublicSession; cta: string; preview: boolean; format: string }) {
  const full = x.left <= 0;
  const [weekday, date] = vnDate(x.startsAt).split(', ');
  const used = x.capacity > 0 ? Math.round(((x.capacity - x.left) / x.capacity) * 100) : 100;
  return (
    <li className={`cpb-slot${!x.open ? ' is-off' : full ? ' is-full' : ''}`}>
      <div className="cpb-slot__date">
        <span className="cpb-slot__wd">{weekday}</span>
        <b>{date}</b>
      </div>
      <ul className="cpb-slot__meta">
        <li><Clock aria-hidden="true" />{vnRange(x.startsAt, x.endsAt)} <small>(giờ Việt Nam)</small></li>
        <li><MonitorPlay aria-hidden="true" />{format || 'Trực tuyến'} · link gửi trước buổi</li>
        <li className="cpb-slot__seats">
          <Users aria-hidden="true" />
          {!x.open ? 'Đã đóng đăng ký' : full ? 'Đã đủ suất' : <span>Còn <b>{x.left}</b>/{x.capacity} suất</span>}
        </li>
      </ul>
      {x.open && <i className="cpb-meter" aria-hidden="true"><i style={{ width: `${used}%` }} /></i>}
      {x.open
        ? <PickSessionButton id={x.id} label={full ? 'Vào danh sách chờ' : cta} preview={preview} />
        : <span className="cpb-slot__closed">Đóng đăng ký</span>}
    </li>
  );
}

function Schedule({ d, ctx }: { d: Item; ctx: CampaignCtx | undefined }) {
  const cta = s(d.cta) || 'Chọn buổi này';
  let body: ReactNode;
  if (!ctx) body = <Placeholder>Lịch webinar chỉ hiển thị trên trang chiến dịch có gắn webinar.</Placeholder>;
  else if (!ctx.webinar) body = ctx.preview ? <Placeholder>Chưa gắn webinar: chọn webinar ở phần cài đặt chiến dịch để hiện lịch buổi và số suất thật.</Placeholder>
    : <p className="cpb-empty">Lịch sẽ được công bố sớm. Để lại thông tin ở form bên dưới, DANAVA sẽ báo bạn.</p>;
  else if (!ctx.sessions.length) body = <p className="cpb-empty">Chưa có lịch mới. Để lại thông tin ở form bên dưới, DANAVA sẽ báo bạn khi mở buổi tiếp theo.</p>;
  else body = <ul className="cpb-slots">{ctx.sessions.map(x => <Slot key={x.id} x={x} cta={cta} preview={ctx.preview} format={ctx.webinar?.format || ''} />)}</ul>;
  return (
    <>
      <Head d={d} />
      {body}
    </>
  );
}

/* ------------------------------------------------------------ Form đăng ký */
function Register({ d, ctx }: { d: Item; ctx: CampaignCtx | undefined }) {
  const points = texts(d.points);
  const button = s(d.buttonLabel) || 'Đăng ký miễn phí';
  let form: ReactNode;
  if (!ctx) form = <Placeholder>Form đăng ký webinar chỉ hoạt động trên trang chiến dịch.</Placeholder>;
  else if (ctx.webinar) {
    form = (
      <div className="wbn cpb-wbn" data-field="buttonLabel">
        <WebinarForm slug={ctx.webinar.slug} title={ctx.webinar.title} initial={ctx.sessions} cta={button} campaign={ctx.campaign} preview={ctx.preview} />
      </div>
    );
  } else {
    // Chưa gắn webinar: vẫn thu khách vào mục Khách hàng (nguồn lp:{slug chiến dịch})
    const lead = <LandingForm slug={ctx.campaign} kind="campaign" service={`Đăng ký từ chiến dịch ${ctx.campaign}`} buttonLabel={button} />;
    form = (
      <div className="cpb-leadform" data-field="buttonLabel">
        {ctx.preview ? <fieldset disabled className="cpb-lock">{lead}</fieldset> : lead}
        {ctx.preview && <p className="cpb-note" role="note">Xem trước — không gửi</p>}
      </div>
    );
  }
  return (
    <div className="cpb-register" id="dang-ky">
      <div className="cpb-register__aside">
        {s(d.kicker) && <p className="cpb-register__kicker" data-field="kicker">{s(d.kicker)}</p>}
        <h2 className="cp-h2 cpb-register__title" data-field="title">{s(d.title)}</h2>
        {s(d.lead) && <p className="cpb-register__lead" data-field="lead">{s(d.lead)}</p>}
        {points.length > 0 && (
          <ul className="cpb-register__points" data-field="points">
            {points.map((p, i) => <li key={i}>{p}</li>)}
          </ul>
        )}
        {ctx?.webinar && ctx.sessions[0] && (
          <p className="cpb-register__next"><CalendarDays aria-hidden="true" /> Buổi gần nhất: {vnDate(ctx.sessions[0].startsAt)} · {vnRange(ctx.sessions[0].startsAt, ctx.sessions[0].endsAt)}</p>
        )}
      </div>
      <div className="cpb-register__form">{form}</div>
    </div>
  );
}

/* ------------------------------------------------------------ Bố cục */
const SPACER = { s: 24, m: 56, l: 96, xl: 160 } as const;

export const renderBlockB: BlockRenderer = (b: PageBlock, ctx) => {
  const d = (b.data || {}) as Item;
  switch (b.type) {
    case 'gift': return <Gift d={d} />;
    case 'journey': return <Journey d={d} />;
    case 'logos': return <Logos d={d} />;
    case 'statement': return <Statement d={d} />;
    case 'video': return <Video d={d} />;
    case 'spacer': {
      const h = SPACER[(s(d.height) || 'm') as keyof typeof SPACER] ?? SPACER.m;
      return <div className="cpb-spacer" style={{ height: h }} aria-hidden="true" data-field="height" />;
    }
    case 'divider': {
      const look = ['line', 'dots', 'accent'].includes(s(d.look)) ? s(d.look) : 'line';
      return <div className={`cpb-divider cpb-divider--${look}`} role="separator" data-field="look"><span /></div>;
    }
    case 'schedule': return <Schedule d={d} ctx={ctx} />;
    case 'register': return <Register d={d} ctx={ctx} />;
    default: return undefined;
  }
};
