/**
 * Bộ vẽ website của DANAVA Web Builder — DÙNG CHUNG cho trình chỉnh sửa, bản xem trước và bản công khai,
 * nên ba nơi luôn hiển thị giống nhau. Không dùng hook: chạy được cả ở máy chủ lẫn trình duyệt.
 * Bố cục co giãn theo container query (độ rộng khung chứa), nên chế độ điện thoại/máy tính bảng trong trình sửa đúng như máy thật.
 * Mọi chữ hiển thị dạng văn bản (React tự thoát ký tự): nội dung khách không chạy được mã.
 */
import type { CSSProperties, ReactNode } from 'react';
import { BLOCKS, THEME_FONTS, youtubeId, type Block, type Page, type Props, type SiteDoc } from '@/lib/builder/schema';
import { BwForm } from './BwForm';

export type Mode = 'edit' | 'preview' | 'public' | 'thumb';
export type Ctx = { doc: SiteDoc; page: Page; base: string; mode: Mode; slug: string };

const s = (v: unknown) => (typeof v === 'string' ? v : '');
const list = (v: unknown) => (Array.isArray(v) ? (v as Props[]) : []);
/** Gắn mã trường để bấm vào chữ trong trình sửa là chọn đúng ô nhập */
const fa = (ctx: Ctx, key: string) => (ctx.mode === 'edit' ? { 'data-f': key } : {});

export function resolveHref(href: string, ctx: Ctx) {
  if (!href) return '';
  if (href.startsWith('/') && !href.startsWith('//')) return (ctx.base + href).replace(/\/{2,}/g, '/');
  return href;
}

function A({ href, ctx, className, children, f }: { href: string; ctx: Ctx; className?: string; children: ReactNode; f?: string }) {
  const h = resolveHref(href, ctx);
  const external = /^https?:/i.test(h);
  if (ctx.mode === 'thumb') return <span className={className}>{children}</span>;
  return <a className={className} href={h || undefined} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...(f ? fa(ctx, f) : {})}>{children}</a>;
}

function Img({ src, alt, ctx, className, f, eager }: { src: string; alt: string; ctx: Ctx; className?: string; f?: string; eager?: boolean }) {
  if (!src) {
    return (
      <div className={`bw-ph ${className || ''}`} role="img" aria-label={alt || 'Ảnh minh họa'} {...(f ? fa(ctx, f) : {})}>
        <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 36l10-12 8 9 6-6 8 9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" /><circle cx="33" cy="16" r="4" fill="currentColor" /></svg>
        {ctx.mode === 'edit' && <span>Bấm để chọn ảnh</span>}
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" {...(f ? fa(ctx, f) : {})} />;
}

function Btns({ p, ctx, keys = ['cta', 'cta2'] }: { p: Props; ctx: Ctx; keys?: string[] }) {
  const items = keys.map((k, i) => ({ k, label: s(p[`${k}Label`]), href: s(p[`${k}Href`]), i })).filter(x => x.label);
  if (!items.length) return null;
  return <div className="bw-btns">{items.map(x => <A key={x.k} href={x.href} ctx={ctx} className={`bw-btn ${x.i ? 'bw-btn--ghost' : ''}`} f={`${x.k}Label`}>{x.label}</A>)}</div>;
}

function Head({ p, ctx, sub = 'subtitle' }: { p: Props; ctx: Ctx; sub?: string }) {
  const eyebrow = s(p.eyebrow), title = s(p.title), subtitle = s(p[sub]);
  if (!eyebrow && !title && !subtitle) return null;
  return (
    <div className="bw-head">
      {eyebrow && <p className="bw-eyebrow" {...fa(ctx, 'eyebrow')}>{eyebrow}</p>}
      {title && <h2 className="bw-h2" {...fa(ctx, 'title')}>{title}</h2>}
      {subtitle && <p className="bw-lead" {...fa(ctx, sub)}>{subtitle}</p>}
    </div>
  );
}

const paras = (text: string) => text.split(/\n{1,}/).map(x => x.trim()).filter(Boolean);

function Logo({ ctx }: { ctx: Ctx }) {
  const th = ctx.doc.theme;
  return th.logo
    // eslint-disable-next-line @next/next/no-img-element
    ? <img className="bw-logo" src={th.logo} alt={th.logoAlt || th.brand} />
    : <span className="bw-brand">{th.brand}</span>;
}

function render(b: Block, ctx: Ctx): ReactNode {
  const p = b.props;
  const home = ctx.page.path === '';
  switch (b.type) {
    case 'header': {
      const links = list(p.links);
      return (
        <div className="bw-wrap bw-header__in">
          <A href="/" ctx={ctx} className="bw-header__brand">{<Logo ctx={ctx} />}</A>
          <nav className="bw-nav" aria-label="Menu chính">
            {links.map((l, i) => <A key={i} href={s(l.href)} ctx={ctx} f={`links.${i}.label`}>{s(l.label)}</A>)}
          </nav>
          {s(p.ctaLabel) && <A href={s(p.ctaHref)} ctx={ctx} className="bw-btn bw-btn--sm bw-header__cta" f="ctaLabel">{s(p.ctaLabel)}</A>}
          {links.length > 0 && ctx.mode !== 'thumb' && (
            <details className="bw-menu">
              <summary aria-label="Mở menu"><span /><span /><span /></summary>
              <div className="bw-menu__panel">
                {links.map((l, i) => <A key={i} href={s(l.href)} ctx={ctx}>{s(l.label)}</A>)}
                {s(p.ctaLabel) && <A href={s(p.ctaHref)} ctx={ctx} className="bw-btn">{s(p.ctaLabel)}</A>}
              </div>
            </details>
          )}
        </div>
      );
    }
    case 'hero': {
      const H = home ? 'h1' : 'h2';
      const copy = (
        <div className="bw-hero__copy">
          {s(p.eyebrow) && <p className="bw-eyebrow" {...fa(ctx, 'eyebrow')}>{s(p.eyebrow)}</p>}
          <H className="bw-h1" {...fa(ctx, 'title')}>{s(p.title)}</H>
          {s(p.subtitle) && <p className="bw-lead" {...fa(ctx, 'subtitle')}>{s(p.subtitle)}</p>}
          <Btns p={p} ctx={ctx} />
        </div>
      );
      if (b.variant === 'cover') {
        return (
          <div className="bw-hero__cover">
            {s(p.image) ? <Img src={s(p.image)} alt={s(p.imageAlt)} ctx={ctx} className="bw-hero__bg" f="image" eager /> : <div className="bw-hero__bg bw-hero__bg--art" aria-hidden="true" />}
            <div className="bw-wrap">{copy}</div>
          </div>
        );
      }
      if (b.variant === 'center') return <div className="bw-wrap bw-hero__center">{copy}{s(p.image) && <Img src={s(p.image)} alt={s(p.imageAlt)} ctx={ctx} className="bw-hero__wide" f="image" eager />}</div>;
      return <div className="bw-wrap bw-split">{copy}<Img src={s(p.image)} alt={s(p.imageAlt)} ctx={ctx} className="bw-hero__img" f="image" eager /></div>;
    }
    case 'about':
      return (
        <div className={`bw-wrap bw-split ${b.variant === 'image-right' ? 'bw-split--rev' : ''}`}>
          <Img src={s(p.image)} alt={s(p.imageAlt)} ctx={ctx} className="bw-about__img" f="image" />
          <div>
            <Head p={{ eyebrow: p.eyebrow, title: p.title }} ctx={ctx} />
            {paras(s(p.text)).map((x, i) => <p key={i} className="bw-p" {...fa(ctx, 'text')}>{x}</p>)}
            {list(p.points).length > 0 && <ul className="bw-ticks">{list(p.points).map((x, i) => <li key={i} {...fa(ctx, `points.${i}.text`)}>{s(x.text)}</li>)}</ul>}
          </div>
        </div>
      );
    case 'services': {
      const items = list(p.items);
      return (
        <div className="bw-wrap">
          <Head p={p} ctx={ctx} />
          {b.variant === 'list'
            ? <div className="bw-rows">{items.map((x, i) => (
              <div key={i} className="bw-row">
                <div><h3 className="bw-h3" {...fa(ctx, `items.${i}.title`)}>{s(x.title)}</h3>{s(x.text) && <p className="bw-p" {...fa(ctx, `items.${i}.text`)}>{s(x.text)}</p>}</div>
                {s(x.price) && <strong className="bw-price" {...fa(ctx, `items.${i}.price`)}>{s(x.price)}</strong>}
              </div>))}</div>
            : <div className="bw-cards">{items.map((x, i) => (
              <article key={i} className="bw-card">
                <Img src={s(x.image)} alt={s(x.imageAlt)} ctx={ctx} className="bw-card__img" f={`items.${i}.image`} />
                <div className="bw-card__body">
                  <h3 className="bw-h3" {...fa(ctx, `items.${i}.title`)}>{s(x.title)}</h3>
                  {s(x.text) && <p className="bw-p" {...fa(ctx, `items.${i}.text`)}>{s(x.text)}</p>}
                  {s(x.price) && <strong className="bw-price" {...fa(ctx, `items.${i}.price`)}>{s(x.price)}</strong>}
                </div>
              </article>))}</div>}
        </div>
      );
    }
    case 'benefits':
      return (
        <div className="bw-wrap">
          <Head p={p} ctx={ctx} />
          <div className={`bw-feats ${b.variant === 'numbered' ? 'bw-feats--num' : ''}`}>
            {list(p.items).map((x, i) => (
              <div key={i} className="bw-feat">
                <span className="bw-feat__mark" aria-hidden="true">{b.variant === 'numbered' ? String(i + 1).padStart(2, '0') : '✦'}</span>
                <h3 className="bw-h3" {...fa(ctx, `items.${i}.title`)}>{s(x.title)}</h3>
                {s(x.text) && <p className="bw-p" {...fa(ctx, `items.${i}.text`)}>{s(x.text)}</p>}
              </div>
            ))}
          </div>
        </div>
      );
    case 'gallery':
      return (
        <div className="bw-wrap">
          <Head p={{ title: p.title }} ctx={ctx} />
          <div className={`bw-gallery ${b.variant === 'mosaic' ? 'bw-gallery--mosaic' : ''}`}>
            {list(p.images).map((x, i) => (
              <figure key={i}>
                <Img src={s(x.image)} alt={s(x.alt)} ctx={ctx} f={`images.${i}.image`} />
                {s(x.caption) && <figcaption {...fa(ctx, `images.${i}.caption`)}>{s(x.caption)}</figcaption>}
              </figure>
            ))}
          </div>
        </div>
      );
    case 'video': {
      const id = youtubeId(s(p.url));
      const frame = id
        ? ctx.mode === 'public' || ctx.mode === 'preview'
          ? <iframe className="bw-video" src={`https://www.youtube-nocookie.com/embed/${id}`} title={s(p.title) || 'Video'} loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />
          // Trình sửa / ảnh thu nhỏ: ảnh bìa thay cho khung video (không bắt chuột, không tải trình phát)
          // eslint-disable-next-line @next/next/no-img-element
          : <img className="bw-video" src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt={s(p.title) || 'Video'} {...fa(ctx, 'url')} />
        : <div className="bw-video bw-ph" {...fa(ctx, 'url')}><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M19 15l15 9-15 9z" fill="currentColor" /></svg>{ctx.mode === 'edit' && <span>Dán link YouTube</span>}</div>;
      return b.variant === 'side'
        ? <div className="bw-wrap bw-split"><div><Head p={{ title: p.title }} ctx={ctx} />{paras(s(p.text)).map((x, i) => <p key={i} className="bw-p" {...fa(ctx, 'text')}>{x}</p>)}</div>{frame}</div>
        : <div className="bw-wrap"><Head p={{ title: p.title, subtitle: p.text }} ctx={ctx} />{frame}</div>;
    }
    case 'pricing':
      return (
        <div className="bw-wrap">
          <Head p={p} ctx={ctx} />
          <div className="bw-plans">
            {list(p.plans).map((x, i) => (
              <article key={i} className={`bw-plan ${x.featured === true ? 'bw-plan--hot' : ''}`}>
                <h3 className="bw-h3" {...fa(ctx, `plans.${i}.name`)}>{s(x.name)}</h3>
                <p className="bw-plan__price"><strong {...fa(ctx, `plans.${i}.price`)}>{s(x.price)}</strong>{s(x.period) && <span>{s(x.period)}</span>}</p>
                <ul className="bw-ticks">{paras(s(x.features)).map((f, j) => <li key={j} {...fa(ctx, `plans.${i}.features`)}>{f}</li>)}</ul>
                {s(x.ctaLabel) && <A href={s(x.ctaHref)} ctx={ctx} className={`bw-btn ${x.featured === true ? '' : 'bw-btn--ghost'}`} f={`plans.${i}.ctaLabel`}>{s(x.ctaLabel)}</A>}
              </article>
            ))}
          </div>
          {s(p.note) && <p className="bw-note" {...fa(ctx, 'note')}>{s(p.note)}</p>}
        </div>
      );
    case 'team':
      return (
        <div className="bw-wrap">
          <Head p={p} ctx={ctx} />
          <div className="bw-team">
            {list(p.people).map((x, i) => (
              <figure key={i} className="bw-person">
                <Img src={s(x.image)} alt={s(x.imageAlt) || s(x.name)} ctx={ctx} f={`people.${i}.image`} />
                <figcaption><strong {...fa(ctx, `people.${i}.name`)}>{s(x.name)}</strong><span {...fa(ctx, `people.${i}.role`)}>{s(x.role)}</span></figcaption>
              </figure>
            ))}
          </div>
          {ctx.mode === 'edit' && !list(p.people).length && <p className="bw-empty">Chưa có thành viên — thêm ở bảng bên phải.</p>}
        </div>
      );
    case 'partners':
      return (
        <div className="bw-wrap">
          <Head p={{ title: p.title }} ctx={ctx} />
          <div className="bw-logos">
            {list(p.logos).map((x, i) => {
              const img = <Img src={s(x.image)} alt={s(x.alt)} ctx={ctx} f={`logos.${i}.image`} />;
              return <div key={i} className="bw-logos__item">{s(x.href) ? <A href={s(x.href)} ctx={ctx}>{img}</A> : img}</div>;
            })}
          </div>
          {ctx.mode === 'edit' && !list(p.logos).length && <p className="bw-empty">Chưa có logo — thêm ở bảng bên phải.</p>}
        </div>
      );
    case 'faq':
      return (
        <div className="bw-wrap bw-narrow">
          <Head p={{ title: p.title }} ctx={ctx} />
          <div className="bw-faq">
            {list(p.items).map((x, i) => (
              <details key={i} open={ctx.mode === 'edit' && i === 0}>
                <summary {...fa(ctx, `items.${i}.q`)}>{s(x.q)}</summary>
                {paras(s(x.a)).map((t, j) => <p key={j} className="bw-p" {...fa(ctx, `items.${i}.a`)}>{t}</p>)}
              </details>
            ))}
          </div>
        </div>
      );
    case 'text':
      return (
        <div className="bw-wrap bw-narrow">
          {s(p.title) && <h2 className="bw-h2" {...fa(ctx, 'title')}>{s(p.title)}</h2>}
          {paras(s(p.text)).map((x, i) => <p key={i} className="bw-p" {...fa(ctx, 'text')}>{x}</p>)}
        </div>
      );
    case 'form':
      return (
        <div className={`bw-wrap ${b.variant === 'center' ? 'bw-narrow' : 'bw-split bw-split--form'}`}>
          <Head p={p} ctx={ctx} />
          <BwForm slug={ctx.slug} page={ctx.page.path} mode={ctx.mode} askEmail={p.askEmail === true} askMessage={p.askMessage === true} button={s(p.buttonLabel) || 'Gửi thông tin'} success={s(p.successText) || 'Cảm ơn bạn! Chúng tôi đã nhận thông tin.'} />
        </div>
      );
    case 'cta':
      return (
        <div className={`bw-wrap ${b.variant === 'card' ? 'bw-cta__card' : ''}`}>
          <div className="bw-cta__in">
            {s(p.title) && <h2 className="bw-h2" {...fa(ctx, 'title')}>{s(p.title)}</h2>}
            {s(p.text) && <p className="bw-lead" {...fa(ctx, 'text')}>{s(p.text)}</p>}
            <Btns p={p} ctx={ctx} />
          </div>
        </div>
      );
    case 'footer': {
      const c = ctx.doc.contact, year = new Date().getFullYear();
      return (
        <div className="bw-wrap bw-footer__in">
          <div>
            <Logo ctx={ctx} />
            {s(p.about) && <p className="bw-p" {...fa(ctx, 'about')}>{s(p.about)}</p>}
          </div>
          <ul className="bw-footer__contact">
            {c.phone && <li>Điện thoại: <A href={`tel:${c.phone.replace(/[^0-9+]/g, '')}`} ctx={ctx}>{c.phone}</A></li>}
            {c.zalo && <li>Zalo: <A href={`https://zalo.me/${c.zalo}`} ctx={ctx}>{c.zalo}</A></li>}
            {c.email && <li>Email: <A href={`mailto:${c.email}`} ctx={ctx}>{c.email}</A></li>}
            {c.address && <li>{c.address}</li>}
          </ul>
          {list(p.links).length > 0 && <nav className="bw-footer__links" aria-label="Liên kết chân trang">{list(p.links).map((l, i) => <A key={i} href={s(l.href)} ctx={ctx} f={`links.${i}.label`}>{s(l.label)}</A>)}</nav>}
          <p className="bw-footer__copy" {...fa(ctx, 'copyright')}>{s(p.copyright) || `© ${year} ${ctx.doc.theme.brand}`}</p>
        </div>
      );
    }
  }
}

const SECTION_TAG: Partial<Record<Block['type'], 'header' | 'footer'>> = { header: 'header', footer: 'footer' };

/** Một khối: thẻ section với nền, căn lề, khoảng cách và mã neo theo kiểu hiển thị của khối. */
export function BlockView({ block, ctx }: { block: Block; ctx: Ctx }) {
  const Tag = SECTION_TAG[block.type] || 'section';
  const st = block.style;
  const variantBg = block.type === 'header' && block.variant === 'brand' ? 'brand' : block.type === 'footer' ? (block.variant === 'light' ? 'soft' : 'dark') : st.bg;
  return (
    <Tag
      className={`bw-b bw-${block.type} bw-v-${block.variant} bw-bg-${variantBg} bw-al-${st.align} bw-sp-${st.space}`}
      id={ctx.mode !== 'thumb' && st.anchor ? st.anchor : undefined}
      aria-label={Tag === 'section' && !['hero'].includes(block.type) ? BLOCKS[block.type].label : undefined}
    >
      {render(block, ctx)}
    </Tag>
  );
}

/** Khung gốc mang bộ nhận diện (màu, chữ, bo góc) dưới dạng biến CSS. */
export function SiteRoot({ doc, children, className = '' }: { doc: SiteDoc; children: ReactNode; className?: string }) {
  const th = doc.theme;
  const style = {
    '--bw-p': th.primary,
    '--bw-a': th.accent,
    '--bw-font': (THEME_FONTS.find(f => f.value === th.font) || THEME_FONTS[0]).css,
    '--bw-rb': th.radius === 'pill' ? '999px' : th.radius === 'square' ? '4px' : '12px',
    '--bw-rc': th.radius === 'square' ? '4px' : th.radius === 'pill' ? '24px' : '16px'
  } as CSSProperties;
  return <div className={`bw-site ${className}`} style={style}>{children}</div>;
}

/** Trang hoàn chỉnh (xem trước, công khai, ảnh thu nhỏ). */
export function PageView({ ctx }: { ctx: Ctx }) {
  const blocks = ctx.page.blocks.filter(b => !b.hidden);
  // Đầu trang ở đầu và chân trang ở cuối nằm ngoài <main> (đúng vùng mốc cho trình đọc màn hình)
  let a = 0, z = blocks.length;
  while (a < z && blocks[a].type === 'header') a++;
  while (z > a && blocks[z - 1].type === 'footer') z--;
  const view = (b: Block) => <BlockView key={b.id} block={b} ctx={ctx} />;
  return (
    <SiteRoot doc={ctx.doc}>
      {blocks.slice(0, a).map(view)}
      <main className="bw-main" id="noi-dung">{blocks.slice(a, z).map(view)}</main>
      {blocks.slice(z).map(view)}
    </SiteRoot>
  );
}
