/**
 * Báo giá thiết kế Landing Page (/bao-gia-landing-page/).
 * Dữ liệu mặc định: lib/landing-quote.ts. Mọi chữ / giá sửa trực tiếp trên trang (khóa txt.lpq.*).
 * CSS: app/(site)/site-landing-quote.css.
 */
import Link from 'next/link';
import { ArrowRight, BadgeCheck, CheckCircle2, Crown, LayoutTemplate, MessagesSquare, MonitorSmartphone, MousePointer2, Palette, Phone, Rocket, Sparkles, Star, Zap } from 'lucide-react';
import type { SiteData } from '@/lib/content';
import { contactChannels } from '@/lib/contact-channels';
import { LANDING_PLANS, LANDING_STEPS } from '@/lib/landing-quote';
import { cmsImage, ct } from '../cms';
import { txt } from '@/lib/site-text';
import { Crumbs } from '../ui';
import { formatPhone } from '../catalog';

const PLAN_ICONS = { basic: Zap, medium: Star, premium: Crown };
const STEP_ICONS = [MessagesSquare, LayoutTemplate, Palette, Rocket];

export function LandingQuotePage({ data }: { data: SiteData }) {
  const t = (k: string, def: string, label: string, opts: Parameters<typeof ct>[4] = {}) => ct(data, `lpq.${k}`, def, label, opts);
  const S = ({ x, className }: { x: ReturnType<typeof ct>; className?: string }) => <span className={className} {...x.a}>{x.v}</span>;
  const { tel, phone } = contactChannels(data);

  const cta = t('cta', 'Tư vấn ngay', 'Nút tư vấn trên thẻ gói');
  const plans = LANDING_PLANS.map(p => ({
    p,
    name: t(`${p.id}.name`, p.name, `Gói ${p.name}: tên`),
    from: t(`${p.id}.from`, p.from ? 'Từ' : '', `Gói ${p.name}: chữ trước giá (vd. "Từ", để trống nếu không cần)`),
    price: t(`${p.id}.price`, p.price, `Gói ${p.name}: giá`),
    desc: t(`${p.id}.desc`, p.desc, `Gói ${p.name}: mô tả`),
    badge: t(`${p.id}.badge`, p.featured ? 'Phổ biến' : '', `Gói ${p.name}: nhãn nổi bật (để trống = không có)`),
    items: Array.from({ length: 7 }, (_, i) => t(`${p.id}.i${i + 1}`, p.items[i] || '', `Gói ${p.name}: quyền lợi ${i + 1} (để trống = ẩn)`)).filter(x => x.v.trim())
  }));
  // Ảnh chụp mẫu landing trong kho (đổi được trên trang: bấm vào ảnh trong trình chỉnh sửa)
  const shot = (k: string, def: string, label: string, cls: string) => (
    <img {...cmsImage(`txt.lpq.${k}`, label, { meta: true })} className={cls} src={txt(data, `lpq.${k}.image`, def)} alt={txt(data, `lpq.${k}.alt`, '')} loading="eager" />
  );
  const steps = LANDING_STEPS.map((s, i) => ({ title: t(`step${i + 1}.title`, s.title, `Bước ${i + 1}: tiêu đề`), text: t(`step${i + 1}.text`, s.text, `Bước ${i + 1}: mô tả`, { multiline: true }) }));

  return (
    <main id="main" className="lpq">
      <section className="lpq-hero">
        <div className="lpq-sky" aria-hidden="true"><i /><i /><i /><i /><i /></div>
        <div className="s-container lpq-hero__in">
          <div className="lpq-hero__text">
            <Crumbs items={[{ href: '/', label: 'Trang chủ' }, { label: 'Báo giá Landing Page' }]} />
            <p className="lpq-kicker"><Sparkles aria-hidden="true" /><S x={t('kicker', 'Thiết kế Landing Page', 'Dòng chữ nhỏ trên tiêu đề')} /></p>
            <h1 className="lpq-title"><S x={t('title', 'Bảng giá dịch vụ thiết kế', 'Tiêu đề (phần đầu)')} /> <S x={t('highlight', 'Landing Page', 'Tiêu đề (chữ cam)')} className="lpq-hl" /></h1>
            <p className="lpq-lead"><S x={t('lead', 'Một trang, một mục tiêu: nhận số điện thoại, bán sản phẩm hay ra mắt chiến dịch. Chọn gói phù hợp, DANAVA lo phần còn lại, từ giao diện đến hosting năm đầu.', 'Đoạn giới thiệu', { multiline: true })} /></p>
            <div className="lpq-actions">
              <a className="s-btn s-btn--primary" href="#bang-gia"><S x={t('see', 'Xem bảng giá', 'Nút xem bảng giá')} /> <ArrowRight aria-hidden="true" /></a>
              <Link className="s-btn s-btn--secondary" href="/mau-landing-page/"><S x={t('samples', 'Xem kho mẫu', 'Nút xem kho mẫu')} /></Link>
            </div>
          </div>

          {/* Minh họa: trang landing nổi lơ lửng, điện thoại, các nhãn bay quanh */}
          <div className="lpq-art" aria-hidden="true">
            <span className="lpq-orbit" />
            <div className="lpq-card">{shot('shot-card', '/assets/mau/pilates-reformer.webp', 'Ảnh mẫu thẻ nhỏ bay phía sau', 'lpq-screen__img')}</div>
            <div className="lpq-browser">
              <div className="lpq-browser__bar"><i /><i /><i /><b /></div>
              <div className="lpq-screen">{shot('shot-desktop', '/assets/mau/spa-bali.webp', 'Ảnh mẫu trong khung máy tính (ảnh chụp toàn trang)', 'lpq-screen__img')}</div>
            </div>
            <div className="lpq-phone">
              <div className="lpq-phone__notch" />
              <div className="lpq-screen lpq-screen--phone">{shot('shot-phone', '/assets/mau/gym-her-studio.webp', 'Ảnh mẫu trong khung điện thoại (ảnh chụp toàn trang)', 'lpq-screen__img')}</div>
            </div>
            <span className="lpq-chip lpq-chip--a"><MonitorSmartphone /> Responsive</span>
            <span className="lpq-chip lpq-chip--b"><Palette /> UX/UI</span>
            <span className="lpq-chip lpq-chip--c"><BadgeCheck /> Bảo hành 1 năm</span>
            <span className="lpq-cursor"><MousePointer2 /></span>
          </div>
        </div>
      </section>

      <section className="lpq-pricing" id="bang-gia" aria-labelledby="lpq-pricing-title">
        <div className="s-container">
          <div className="lpq-head">
            <p className="lpq-eyebrow"><S x={t('pricing.kicker', 'Bảng giá 2026', 'Bảng giá: dòng chữ nhỏ')} /></p>
            <h2 id="lpq-pricing-title"><S x={t('pricing.title', 'Chọn gói', 'Bảng giá: tiêu đề')} /> <S x={t('pricing.hl', 'vừa với chiến dịch', 'Bảng giá: tiêu đề chữ cam')} className="lpq-hl" /></h2>
            <p><S x={t('pricing.lead', 'Giá trọn gói một trang, đã gồm hosting năm đầu và bảo hành 1 năm.', 'Bảng giá: câu dẫn')} /></p>
          </div>
          <ul className="lpq-plans">
            {plans.map(({ p, name, from, price, desc, badge, items }) => {
              const Icon = PLAN_ICONS[p.id];
              return (
                <li key={p.id} className={`lpq-plan lpq-plan--${p.id}${p.featured ? ' is-featured' : ''}`}>
                  {badge.v.trim() && <span className="lpq-plan__badge"><Sparkles aria-hidden="true" /><S x={badge} /></span>}
                  <span className="lpq-plan__icon" aria-hidden="true"><Icon /></span>
                  <h3 className="lpq-plan__name"><S x={name} /></h3>
                  <p className="lpq-plan__price">{from.v.trim() && <S x={from} className="lpq-plan__from" />}<S x={price} /></p>
                  <p className="lpq-plan__desc"><S x={desc} /></p>
                  <ul className="lpq-plan__list">
                    {items.map((x, i) => <li key={i}><CheckCircle2 aria-hidden="true" /><S x={x} /></li>)}
                  </ul>
                  <Link className={`s-btn ${p.featured ? 's-btn--primary' : 's-btn--secondary'} lpq-plan__btn`} href="/lien-he/"><S x={cta} /> <ArrowRight aria-hidden="true" /></Link>
                </li>
              );
            })}
          </ul>
          <p className="lpq-note"><S x={t('pricing.note', 'Chưa chắc chọn gói nào? Trả lời vài câu hỏi để nhận khoảng giá phù hợp.', 'Bảng giá: ghi chú dưới bảng')} /> <Link href="/bao-gia-web/tro-chuyen/"><S x={t('pricing.chat', 'Báo giá qua trò chuyện', 'Bảng giá: liên kết báo giá trò chuyện')} /> <ArrowRight aria-hidden="true" /></Link></p>
        </div>
      </section>

      <section className="lpq-steps" aria-labelledby="lpq-steps-title">
        <div className="s-container">
          <div className="lpq-head">
            <p className="lpq-eyebrow"><S x={t('steps.kicker', 'Quy trình', 'Quy trình: dòng chữ nhỏ')} /></p>
            <h2 id="lpq-steps-title"><S x={t('steps.title', 'Từ ý tưởng đến trang', 'Quy trình: tiêu đề')} /> <S x={t('steps.hl', 'sẵn sàng nhận khách', 'Quy trình: tiêu đề chữ cam')} className="lpq-hl" /></h2>
          </div>
          <ol className="lpq-steps__list">
            {steps.map((s, i) => {
              const Icon = STEP_ICONS[i] || Rocket;
              return (
                <li key={i} className="lpq-step">
                  <span className="lpq-step__no" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <span className="lpq-step__icon" aria-hidden="true"><Icon /></span>
                  <h3><S x={s.title} /></h3>
                  <p><S x={s.text} /></p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="lpq-end">
        <div className="s-container">
          <div className="lpq-end__card">
            <div className="lpq-sky lpq-sky--end" aria-hidden="true"><i /><i /><i /></div>
            <h2><S x={t('end.title', 'Sẵn sàng có trang bán hàng của riêng bạn?', 'Dải cuối: tiêu đề')} /></h2>
            <p><S x={t('end.lead', 'Gửi nhu cầu, DANAVA tư vấn gói phù hợp và gửi mẫu tham khảo trong ngày làm việc.', 'Dải cuối: câu dẫn')} /></p>
            <div className="lpq-actions lpq-actions--center">
              <Link className="s-btn s-btn--primary" href="/lien-he/"><S x={cta} /> <ArrowRight aria-hidden="true" /></Link>
              {tel && <a className="lpq-end__tel" href={tel}><Phone aria-hidden="true" />{formatPhone(phone)}</a>}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
