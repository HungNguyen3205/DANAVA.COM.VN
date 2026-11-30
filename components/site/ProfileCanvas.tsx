/**
 * Hiển thị hồ sơ năng lực (lib/staff-page.ts): dùng chung cho trang /doi-ngu/<mã>/ và khung xem trước trong admin.
 * Không dùng hook → chạy được cả ở server component lẫn client component. CSS: app/profile-canvas.css.
 */
import qrcode from 'qrcode-generator';
import { ArrowUpRight, Mail, MessageCircle, Phone } from 'lucide-react';
import HtmlFrame from './HtmlFrame';
import { cropStyle } from '@/lib/image-crop';
import { splitSkills, telOf, type ProfileBlock, type StaffPage } from '@/lib/staff-page';

/** Mã QR dạng SVG (một path) cho đường link hồ sơ. */
export function QrSvg({ value, label }: { value: string; label: string }) {
  const code = qrcode(0, 'M');
  code.addData(value);
  code.make();
  const n = code.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.isDark(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`;
  return (
    <svg className="nl-qr" viewBox={`0 0 ${n + 4} ${n + 4}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={n + 4} height={n + 4} fill="#fff" />
      <path d={d} fill="#13244f" />
    </svg>
  );
}

const paragraphs = (s: string) => s.split(/\n{2,}|\n/).map(x => x.trim()).filter(Boolean);
const external = (href: string) => href.startsWith('https://') ? { target: '_blank', rel: 'noopener noreferrer' } : {};

function Head({ b, as: H = 'h2' }: { b: ProfileBlock; as?: 'h1' | 'h2' }) {
  if (!b.kicker && !b.heading) return null;
  return (
    <header className="nl-head">
      {b.kicker && <p className="nl-kicker">{b.kicker}</p>}
      {b.heading && <H className="nl-title">{b.heading}</H>}
    </header>
  );
}

function Buttons({ b, light }: { b: ProfileBlock; light?: boolean }) {
  const tel = telOf(b.phone), zalo = telOf(b.zalo);
  if (!tel && !zalo && !b.email && !b.link) return null;
  return (
    <div className="nl-btns">
      {b.link && b.linkLabel && <a className="nl-btn nl-btn--main" href={b.link} {...external(b.link)}>{b.linkLabel}<ArrowUpRight aria-hidden="true" /></a>}
      {tel && <a className={`nl-btn ${light ? 'nl-btn--light' : 'nl-btn--blue'}`} href={`tel:${tel}`}><Phone aria-hidden="true" />{b.phone}</a>}
      {zalo && <a className="nl-btn nl-btn--ghost" href={`https://zalo.me/${zalo.replace(/^\+84/, '0')}`} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />Zalo</a>}
      {b.email && <a className="nl-btn nl-btn--ghost" href={`mailto:${b.email}`}><Mail aria-hidden="true" />{b.email}</a>}
    </div>
  );
}

function Hero({ b, first, name }: { b: ProfileBlock; first: boolean; name: string }) {
  const H = first ? 'h1' : 'h2';
  return (
    <div className="nl-hero">
      {b.image && (
        <figure className="nl-hero__photo">
          <span className="nl-hero__ring" aria-hidden="true" />
          <span className="nl-hero__frame"><img src={b.image} alt={b.heading || name} loading={first ? 'eager' : 'lazy'} style={cropStyle(b.crop)} /></span>
        </figure>
      )}
      <div className="nl-hero__text">
        {b.kicker && <p className="nl-kicker">{b.kicker}</p>}
        <H className="nl-hero__name">{b.heading || name}</H>
        {b.sub && <p className="nl-hero__sub">{b.sub}</p>}
        {b.items.some(x => x.title) && <ul className="nl-chips">{b.items.filter(x => x.title).map((x, i) => <li key={i}>{x.title}</li>)}</ul>}
        {b.body && <div className="nl-prose">{paragraphs(b.body).map((p, i) => <p key={i}>{p}</p>)}</div>}
        <Buttons b={{ ...b, email: '', link: '' }} light={b.tone === 'navy' || b.tone === 'orange'} />
      </div>
    </div>
  );
}

function Body({ b, first, name, url }: { b: ProfileBlock; first: boolean; name: string; url: string }) {
  const grid = { ['--nl-cols' as string]: String(b.cols) };
  switch (b.type) {
    case 'hero': return <Hero b={b} first={first} name={name} />;
    case 'text': return (
      <div className={`nl-text${b.image ? ' nl-text--img' : ''}`}>
        {b.image && <span className="nl-text__img"><img src={b.image} alt={b.heading || ''} loading="lazy" style={cropStyle(b.crop, 50)} /></span>}
        <div>
          <Head b={b} />
          {b.body && <div className="nl-prose">{paragraphs(b.body).map((p, i) => <p key={i}>{p}</p>)}</div>}
        </div>
      </div>
    );
    case 'stats': return (
      <>
        <Head b={b} />
        <dl className="nl-grid nl-stats" style={grid}>
          {b.items.map((x, i) => <div key={i} className="nl-stat"><dt>{x.title}</dt><dd>{x.text}</dd></div>)}
        </dl>
      </>
    );
    case 'skills': return (
      <>
        <Head b={b} />
        <div className="nl-grid" style={grid}>
          {b.items.map((x, i) => (
            <div key={i} className="nl-card nl-skill">
              {x.title && <h3>{x.title}</h3>}
              <ul className="nl-chips nl-chips--soft">{splitSkills(x.text).map((s, j) => <li key={j}>{s}</li>)}</ul>
            </div>
          ))}
        </div>
      </>
    );
    case 'cards': return (
      <>
        <Head b={b} />
        <div className="nl-grid" style={grid}>
          {b.items.map((x, i) => {
            const inner = (
              <>
                {x.image && <span className="nl-tile__img"><img src={x.image} alt="" loading="lazy" style={cropStyle(x.crop, 50)} /></span>}
                <span className="nl-tile__body">
                  {x.tag && <span className="nl-tag">{x.tag}</span>}
                  {x.title && <strong>{x.title}</strong>}
                  {x.text && <span className="nl-tile__text">{x.text}</span>}
                  {x.link && <span className="nl-tile__more">Xem chi tiết <ArrowUpRight aria-hidden="true" /></span>}
                </span>
              </>
            );
            return x.link
              ? <a key={i} className="nl-card nl-tile" href={x.link} {...external(x.link)}>{inner}</a>
              : <div key={i} className="nl-card nl-tile">{inner}</div>;
          })}
        </div>
      </>
    );
    case 'contact': return (
      <div className={`nl-contact${b.qr ? ' nl-contact--qr' : ''}`}>
        <div>
          <Head b={b} />
          {b.body && <div className="nl-prose">{paragraphs(b.body).map((p, i) => <p key={i}>{p}</p>)}</div>}
          <Buttons b={b} light={b.tone === 'navy' || b.tone === 'orange'} />
        </div>
        {b.qr && url && (
          <figure className="nl-contact__qr">
            <QrSvg value={url} label={`Mã QR mở hồ sơ của ${name}`} />
            <figcaption>Quét để lưu hồ sơ</figcaption>
          </figure>
        )}
      </div>
    );
    case 'html': return (
      <>
        <Head b={b} />
        {b.html.trim() && <HtmlFrame html={b.html} title={b.heading || `Nội dung của ${name}`} />}
      </>
    );
  }
}

/**
 * selected / onSelect: chỉ dùng trong trình soạn (bấm vào khung trên bản xem trước để chọn khung đó).
 * showHidden: trình soạn hiện cả khung đang ẩn (mờ đi).
 */
export default function ProfileCanvas({ page, name, url, selected, onSelect, showHidden }: {
  page: StaffPage; name: string; url: string; selected?: string; onSelect?: (id: string) => void; showHidden?: boolean;
}) {
  const list = page.blocks.filter(b => showHidden || !b.hidden);
  const firstHero = list.find(b => b.type === 'hero' && !b.hidden)?.id;
  return (
    <div className="nl-wrap"><div className="nl-canvas">
      {list.map(b => (
        <section
          key={b.id}
          className={`nl-b nl-b--${b.type} nl-span-${b.span} nl-al-${b.align} nl-tone-${b.tone}${b.hidden ? ' is-hidden' : ''}${selected === b.id ? ' is-selected' : ''}`}
          {...(onSelect ? { onClick: (e: React.MouseEvent) => { if (!(e.target as HTMLElement).closest('a')) onSelect(b.id); else e.preventDefault(); }, 'data-block': b.id } : {})}
        >
          <Body b={b} first={b.id === firstHero} name={name} url={url} />
        </section>
      ))}
    </div></div>
  );
}
