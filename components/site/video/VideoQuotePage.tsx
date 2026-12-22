/**
 * Báo giá sản xuất video (3 trang: /bao-gia-quay-video/, /bao-gia-dung-video/, /bao-gia-video-ai-yoga/).
 * Dữ liệu mặc định: lib/video-quote.ts. Mọi chữ / giá / ảnh sửa trực tiếp trên trang (khóa txt.videoq.*)
 * và đi qua luồng tự dịch như các trang khác. CSS: app/(site)/site-video-quote.css.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  ArrowRight, BadgeCheck, CameraOff, Clapperboard, FolderUp, Lightbulb, Mic, Music, Palette, PenLine, Phone,
  Scissors, Smartphone, Sparkles, Stamp, Video, Wand2, type LucideIcon
} from 'lucide-react';
import type { SiteData } from '@/lib/content';
import { txt } from '@/lib/site-text';
import { contactChannels } from '@/lib/contact-channels';
import { VIDEO_COMBO, VIDEO_PAGES, tierMath, videoPage, vnd, type VideoKind } from '@/lib/video-quote';
import { cmsImage, ct } from '../cms';
import { Crumbs } from '../ui';
import { formatPhone } from '../catalog';

const FEATURE_ICONS: Record<VideoKind, LucideIcon[]> = {
  quay: [Lightbulb, Video, Palette, Stamp],
  dung: [FolderUp, Scissors, Music, Smartphone],
  ai: [PenLine, Wand2, Mic, Music, CameraOff]
};
const SWITCH_ICONS: Record<VideoKind, LucideIcon> = { quay: Clapperboard, dung: Scissors, ai: Sparkles };

type Data = SiteData;
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

export function VideoQuotePage({ data, kind }: { data: Data; kind: VideoKind }) {
  const page = videoPage(kind);
  const K = `videoq.${kind}`;
  const t = (k: string, def: string, label: string, opts: Parameters<typeof ct>[4] = {}) => ct(data, `${K}.${k}`, def, label, opts);
  const g = (k: string, def: string, label: string, opts: Parameters<typeof ct>[4] = {}) => ct(data, `videoq.${k}`, def, label, { scope: 'global', ...opts });
  const S = ({ x, className }: { x: ReturnType<typeof ct>; className?: string }) => <span className={className} {...x.a}>{x.v}</span>;
  const { tel, phone } = contactChannels(data);

  const kicker = t('kicker', page.kicker, 'Dòng chữ nhỏ trên tiêu đề');
  const title = t('title', page.title, 'Tiêu đề (phần đầu)');
  const hl = t('highlight', page.highlight, 'Tiêu đề (chữ cam)');
  const lead = t('lead', page.lead, 'Đoạn giới thiệu', { multiline: true });
  const fromLabel = g('ui.from', 'Chỉ từ', 'Chữ "Chỉ từ" trước giá');
  const from = t('from', page.from, 'Giá thấp nhất');
  const unit = t('unit', page.unit, 'Đơn vị giá');
  const cta = g('ui.cta', 'Nhận báo giá chi tiết', 'Nút nhận báo giá');
  const seeCombo = g('ui.see-combo', 'Xem combo hằng tháng', 'Nút xem combo');

  const features = page.features.map((d, i) => ({ x: t(`f${i + 1}`, d, `Hạng mục ${i + 1}`), Icon: FEATURE_ICONS[kind][i] || BadgeCheck })).filter(f => f.x.v.trim());
  const tiers = page.tiers.map((tier, i) => ({ n: t(`t${i + 1}-name`, tier.name, `Gói ${i + 1}: tên`), p: t(`t${i + 1}-price`, tier.price, `Gói ${i + 1}: chi phí`) }));
  const math = tierMath(tiers.map(x => ({ name: x.n.v, price: x.p.v })));

  // Ảnh sửa được (đổi ảnh / mô tả / vị trí cắt); trang AI mặc định dùng hình minh họa vẽ sẵn
  const imgSrc = txt(data, `${K}.photo.image`, page.image);
  const imgAlt = txt(data, `${K}.photo.alt`, page.imageAlt);
  const focus = txt(data, `${K}.photo.focus`, '');

  const others = VIDEO_PAGES;
  const combo = VIDEO_COMBO.map(p => ({
    p,
    tag: g(`combo.${p.id}.tag`, p.tag, `Combo ${p.name}: nhãn`),
    name: g(`combo.${p.id}.name`, p.name, `Combo ${p.name}: tên`),
    price: g(`combo.${p.id}.price`, p.price, `Combo ${p.name}: giá`),
    unit: g(`combo.${p.id}.unit`, p.unit, `Combo ${p.name}: đơn vị`),
    items: p.items.map((d, i) => g(`combo.${p.id}.i${i + 1}`, d, `Combo ${p.name}: dòng ${i + 1}`)).filter(x => x.v.trim())
  }));

  const visual: ReactNode = (
    <figure className={`vq-shot vq-shot--${kind}`}>
      <div className="vq-shot__frame">
        {imgSrc
          ? <img {...cmsImage(`txt.${K}.photo`, 'Ảnh minh họa dịch vụ', { meta: true })} src={imgSrc} alt={imgAlt} style={focus ? { objectPosition: focus } : undefined} fetchPriority="high" />
          : <>
              <span className="vq-art" role="img" aria-label={imgAlt}><YogaArt /></span>
              {/* Ảnh trong suốt phủ lên hình vẽ: trình chỉnh trực tiếp chỉ đổi được thẻ <img> */}
              <img {...cmsImage(`txt.${K}.photo`, 'Ảnh minh họa dịch vụ', { meta: true })} className="vq-art__pick" src={BLANK} alt="" />
            </>}
        {kind === 'quay' && (
          <span className="vq-rec" aria-hidden="true"><i className="vq-rec__c vq-rec__c--tl" /><i className="vq-rec__c vq-rec__c--tr" /><i className="vq-rec__c vq-rec__c--bl" /><i className="vq-rec__c vq-rec__c--br" /><b><i className="vq-rec__dot" />REC</b></span>
        )}
        {kind === 'ai' && <span className="vq-aichip" aria-hidden="true"><Sparkles /> AI</span>}
      </div>
      {kind === 'dung' && (
        <span className="vq-timeline" aria-hidden="true">
          <i className="vq-timeline__track vq-timeline__track--v"><b /><b /><b /><b /></i>
          <i className="vq-timeline__track vq-timeline__track--a"><b /><b /></i>
          <i className="vq-timeline__head" />
        </span>
      )}
    </figure>
  );

  return (
    <main id="main" className={`vq vq--${kind}`}>
      <section className="vq-hero">
        <div className="s-container vq-hero__in">
          <div className="vq-hero__text">
            <Crumbs items={[{ href: '/', label: 'Trang chủ' }, { label: txt(data, `${K}.crumb`, page.short) }]} />
            <p className="vq-kicker"><Clapperboard aria-hidden="true" /><S x={kicker} /></p>
            <h1 className="vq-title"><S x={title} /> <S x={hl} className="vq-hl" /></h1>
            <p className="vq-lead"><S x={lead} /></p>
            <div className="vq-price">
              <S x={fromLabel} className="vq-price__from" />
              <strong><S x={from} /><S x={unit} className="vq-price__unit" /></strong>
            </div>
            <div className="vq-actions">
              <Link className="s-btn s-btn--primary" href="/lien-he/"><S x={cta} /> <ArrowRight aria-hidden="true" /></Link>
              <a className="s-btn s-btn--secondary" href="#combo"><S x={seeCombo} /></a>
            </div>
          </div>
          {visual}
        </div>
      </section>

      <nav className="s-container vq-switch" aria-label={txt(data, 'videoq.ui.switch-aria', 'Các dịch vụ video')}>
        {others.map(o => {
          const Icon = SWITCH_ICONS[o.kind];
          const on = o.kind === kind;
          return (
            <Link key={o.kind} href={o.path} className={`vq-switch__item${on ? ' is-on' : ''}`} aria-current={on ? 'page' : undefined}>
              <span className="vq-switch__ico"><Icon aria-hidden="true" /></span>
              <span><b>{txt(data, `videoq.${o.kind}.crumb`, o.short)}</b><small>{txt(data, 'videoq.ui.from', 'Chỉ từ')} {txt(data, `videoq.${o.kind}.from`, o.from)}{txt(data, `videoq.${o.kind}.unit`, o.unit)}</small></span>
            </Link>
          );
        })}
      </nav>

      <section className="s-container vq-block" aria-labelledby="vq-inc">
        <div className="vq-head">
          <h2 id="vq-inc"><S x={g('ui.include', 'Bạn nhận được gì', 'Tiêu đề phần hạng mục')} /></h2>
        </div>
        <ol className={`vq-feats vq-feats--${features.length}`}>
          {features.map(({ x, Icon }, i) => (
            <li key={i} style={{ '--i': i } as React.CSSProperties}>
              <span className="vq-feats__ico"><Icon aria-hidden="true" /></span>
              <span className="vq-feats__no" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <p><S x={x} /></p>
            </li>
          ))}
        </ol>
        {page.topics && (
          <div className="vq-topics">
            <p className="vq-topics__title"><S x={g('ui.topics', 'Chủ đề sản xuất', 'Tiêu đề chủ đề sản xuất')} /></p>
            <ul>{page.topics.map((d, i) => { const x = t(`topic${i + 1}`, d, `Chủ đề ${i + 1}`); return x.v.trim() ? <li key={i}><S x={x} /></li> : null; })}</ul>
          </div>
        )}
      </section>

      <section className="s-container vq-block" aria-labelledby="vq-price">
        <div className="vq-head">
          <h2 id="vq-price"><S x={g('ui.tiers', 'Đặt càng nhiều, giá mỗi video càng tốt', 'Tiêu đề bảng giá theo số lượng')} /></h2>
          <p><S x={g('ui.tiers-note', 'Giá mỗi video và mức tiết kiệm được tính từ bảng giá bên dưới.', 'Ghi chú bảng giá', { multiline: true })} /></p>
        </div>
        <ul className="vq-tiers">
          {tiers.map((x, i) => {
            const r = math.rows[i];
            return (
              <li key={i} className={`vq-tier${i === math.best ? ' is-best' : ''}`} style={{ '--i': i, '--h': `${30 + i * 22}%` } as React.CSSProperties}>
                {i === math.best && <span className="vq-tier__badge"><S x={g('ui.best', 'Tiết kiệm nhất', 'Nhãn bậc giá tiết kiệm nhất')} /></span>}
                <span className="vq-tier__bar" aria-hidden="true" />
                <p className="vq-tier__name"><S x={x.n} /></p>
                <p className="vq-tier__price"><S x={x.p} /></p>
                {Number.isFinite(r.each) && (
                  <p className="vq-tier__each">≈ {vnd(r.each)}<span>{txt(data, `${K}.unit`, page.unit)}</span></p>
                )}
                {r.save > 0 && <p className="vq-tier__save">{txt(data, 'videoq.ui.save', 'Tiết kiệm')} {r.save}%</p>}
              </li>
            );
          })}
        </ul>
      </section>

      <section id="combo" className="vq-combo" aria-labelledby="vq-combo-title">
        <div className="s-container">
          <div className="vq-head vq-head--light">
            <p className="vq-kicker vq-kicker--light"><Sparkles aria-hidden="true" /><S x={g('combo.kicker', 'Combo sản xuất nội dung hàng tháng', 'Dòng chữ nhỏ phần combo')} /></p>
            <h2 id="vq-combo-title"><S x={g('combo.title', 'Đều đặn video mỗi tháng, chi phí gọn trong một gói', 'Tiêu đề phần combo')} /></h2>
          </div>
          <ul className="vq-plans">
            {combo.map(({ p, tag, name, price, unit, items }) => (
              <li key={p.id} className={`vq-plan${p.featured ? ' is-featured' : ''}`}>
                {tag.v.trim() ? <S x={tag} className={`vq-plan__tag vq-plan__tag--${p.id}`} /> : <span className="vq-plan__tag vq-plan__tag--none" aria-hidden="true" />}
                <h3><S x={name} /></h3>
                <p className="vq-plan__price"><S x={price} /><S x={unit} className="vq-plan__unit" /></p>
                <ul>{items.map((x, i) => <li key={i}><BadgeCheck aria-hidden="true" /><S x={x} /></li>)}</ul>
                <Link className={`s-btn ${p.featured ? 's-btn--primary' : 's-btn--secondary'} vq-plan__btn`} href="/lien-he/"><S x={g('ui.choose', 'Chọn gói này', 'Nút chọn gói combo')} /> <ArrowRight aria-hidden="true" /></Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="s-container vq-end">
        <div className="vq-end__card">
          <div>
            <h2><S x={g('end.title', 'Kể cho DANAVA về kênh của bạn', 'Tiêu đề khối cuối')} /></h2>
            <p><S x={g('end.text', 'Chuyên viên tư vấn số lượng video, chủ đề và lịch đăng phù hợp với ngân sách của bạn.', 'Mô tả khối cuối', { multiline: true })} /></p>
          </div>
          <div className="vq-end__act">
            <Link className="s-btn s-btn--primary" href="/lien-he/"><S x={cta} /> <ArrowRight aria-hidden="true" /></Link>
            {tel && <a className="vq-end__tel" href={tel}><Phone aria-hidden="true" />{formatPhone(phone)}</a>}
          </div>
        </div>
      </section>
    </main>
  );
}

/** Minh họa mặc định trang video AI: núi lúc bình minh, người ngồi thiền, hạt sáng (thay bằng ảnh thật trong admin). */
function YogaArt() {
  return (
    <svg viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="vq-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#24407a" /><stop offset=".55" stopColor="#f6a26b" /><stop offset="1" stopColor="#ffe0c2" /></linearGradient>
        <radialGradient id="vq-sun" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff6e0" /><stop offset=".5" stopColor="#ffd08a" stopOpacity=".9" /><stop offset="1" stopColor="#ffb36b" stopOpacity="0" /></radialGradient>
        <linearGradient id="vq-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a6fa8" /><stop offset="1" stopColor="#8a8fb8" /></linearGradient>
        <linearGradient id="vq-near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b3a6b" /><stop offset="1" stopColor="#13244f" /></linearGradient>
      </defs>
      <rect width="480" height="360" fill="url(#vq-sky)" />
      <circle className="vq-art__sun" cx="240" cy="210" r="120" fill="url(#vq-sun)" />
      <path d="M0 250 L70 190 L120 225 L190 160 L250 215 L320 150 L400 220 L480 180 L480 360 L0 360Z" fill="url(#vq-far)" opacity=".85" />
      <path className="vq-art__mist" d="M-20 245 Q80 225 170 245 T360 240 T520 245 L520 270 L-20 270Z" fill="#fff" opacity=".35" />
      <path d="M0 300 L90 255 L160 280 L230 262 L300 282 L380 250 L480 290 L480 360 L0 360Z" fill="url(#vq-near)" />
      <ellipse cx="240" cy="268" rx="70" ry="12" fill="#13244f" opacity=".55" />
      {/* người ngồi thiền */}
      <g fill="#13244f">
        <circle cx="240" cy="196" r="11" />
        <path d="M228 210 Q240 204 252 210 L256 240 Q240 246 224 240Z" />
        <path d="M224 238 Q200 246 196 258 Q240 266 284 258 Q280 246 256 238 Q240 246 224 238Z" />
        <path d="M228 214 Q214 228 206 246 L212 248 Q222 232 232 222Z" />
        <path d="M252 214 Q266 228 274 246 L268 248 Q258 232 248 222Z" />
      </g>
      <g className="vq-art__sparks" fill="#fff">
        <path d="M100 90 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z" />
        <path d="M380 70 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" />
        <path d="M330 130 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z" />
        <circle cx="160" cy="140" r="2.5" /><circle cx="300" cy="96" r="2" /><circle cx="420" cy="140" r="2.5" />
      </g>
    </svg>
  );
}
