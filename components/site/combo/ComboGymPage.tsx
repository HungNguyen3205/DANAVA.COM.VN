/**
 * Trang "Combo giải pháp phòng tập" (/combo-phong-tap/) — bán chéo Digital Marketing + Landing Page + DANAVA Studio + App hội viên.
 * Bảng giá, chính sách, FAQ: khối 'combo' (lib/combo-gym.ts, Quản trị → Website → Trang → Combo phòng tập).
 * Tiêu đề từng phần: chữ cố định khóa combo.* (sửa tại chỗ). Ảnh phần mềm là ảnh chụp DANAVA Studio thật (public/assets/studio/).
 * Logo khách hàng: chỉ khách hàng & đối tác đã xác minh (homePartners). Form: components/site/combo/ComboClient.tsx → /api/lead.
 */
import Link from 'next/link';
import {
  ArrowRight, ArrowUpRight, BarChart3, CalendarDays, Check, ChevronDown, Gift, LayoutTemplate, Megaphone, MessageCircle,
  MonitorSmartphone, Phone, QrCode, ShieldCheck, Smartphone, Sparkles, Users
} from 'lucide-react';
import type { SiteData } from '@/lib/content';
import { block } from '@/lib/blocks';
import { COMBO_FORM_SIZES, COMBO_FORM_TEXT, COMBO_FORM_TYPES, visiblePlans, vnd, vndK, type ComboFormKey, type ComboFormText } from '@/lib/combo-gym';
import { homePartners } from '@/lib/site-queries';
import { markOf } from '@/lib/partner-marks';
import { templateById, templateHref } from '@/lib/web-templates';
import { contactChannels } from '@/lib/contact-channels';
import { CONTACT } from '@/lib/company';
import { formatPhone } from '../catalog';
import { cmsText, ct } from '../cms';
import { rich } from '../rich';
import { Crumbs } from '../ui';
import { ComboForm, ComboTracker } from './ComboClient';

/** Khách hàng nêu tên trong đề bài trang (chỉ hiện nếu đã được xác minh trong Quản trị → Đối tác & nhận xét). */
/** Biểu tượng theo vị trí (chữ và ảnh sửa trong quản trị, biểu tượng xoay vòng theo thứ tự) */
const ECO_ICONS = [Megaphone, LayoutTemplate, MonitorSmartphone];
const FLOW_ICONS = [Megaphone, LayoutTemplate, MonitorSmartphone, Smartphone, BarChart3];
const SHOT_ICONS = [BarChart3, Users, Gift, BarChart3, QrCode, CalendarDays];
const CHIP_ICONS = [QrCode, BarChart3, Megaphone];
const ECO_IDS = ['marketing', 'web', 'studio'];
const at = <T,>(list: T[], i: number) => list[i % list.length];

export function ComboGymPage({ data }: { data: SiteData }) {
  const c = block(data, 'combo');
  const plans = visiblePlans(c);
  const minPrice = plans.length ? Math.min(...plans.map(p => p.price)) : 0;
  const t = (k: string, def: string, label: string, opts: { rich?: boolean; multiline?: boolean } = {}) => ct(data, `combo.${k}`, def, label, opts);
  /** Chữ cố định nhỏ (khóa combo.*): sửa tại chỗ, có bản dịch EN/JA */
  const T = (k: string, def: string, label = 'Chữ trên trang') => { const x = t(k, def, label); return <span {...x.a}>{x.v}</span>; };
  /** Trường trong khối 'combo' (lib/combo-gym.ts): sửa tại chỗ và được nút "Dịch tự động" nhận ra */
  const B = (path: string, label: string, opts: { rich?: boolean; multiline?: boolean } = {}) => cmsText(`block.combo.${path}`, label, opts);
  const pi = (p: (typeof c.plans)[number]) => c.plans.indexOf(p);
  const phone = (data.phone || CONTACT.phone).replace(/[^\d+]/g, '');
  const phoneDisplay = formatPhone(data.phone);
  const email = data.email || CONTACT.email;
  const zalo = contactChannels(data).zalo;
  const logos = homePartners(data).map(p => {
    const slug = /\/assets\/partners\/([a-z0-9-]+)\.webp$/.exec(p.logo || '')?.[1] || '';
    return { name: p.name, slug, mark: p.logo ? markOf(p.logo) : null };
  }).filter(p => p.mark && c.logos.includes(p.slug)).sort((a, b) => c.logos.indexOf(a.slug) - c.logos.indexOf(b.slug));
  const samples = c.landing.samples.map(id => templateById(data, id)).filter(x => !!x && x.published);
  const studioOpt = t('form.studio', 'Trải nghiệm DANAVA Studio', 'Lựa chọn trong form');
  const options = [{ id: 'landing', label: `Landing Page ${vndK(c.landing.price)}`, vi: `Landing Page ${vndK(c.landing.price)}` }, ...plans.map(p => ({ id: p.id, label: p.name, vi: p.name })), { id: 'studio', label: studioOpt.v, vi: 'Trải nghiệm DANAVA Studio' }];
  // Chữ của form: mỗi khóa combo.form.* sửa tại chỗ và dịch EN/JA được (lựa chọn gửi về CRM vẫn bằng tiếng Việt)
  const formKeys = Object.keys(COMBO_FORM_TEXT) as ComboFormKey[];
  const types = COMBO_FORM_TYPES.map((v, i) => t(`form.types.${i}`, v, 'Loại hình'));
  const sizes = COMBO_FORM_SIZES.map((v, i) => t(`form.sizes.${i}`, v, 'Số lượng hội viên'));
  const tx = Object.fromEntries(formKeys.map(k => [k, t(`form.${k}`, COMBO_FORM_TEXT[k], 'Chữ trong form', { multiline: k === 'ok-text' || k === 'need-hint' })])) as unknown as ComboFormText;
  tx.types = types.map(x => x.v); tx.sizes = sizes.map(x => x.v);
  /** Chữ không nằm sẵn trên trang (lựa chọn, câu báo lỗi, lời cảm ơn…): đánh dấu ẩn để "Dịch tự động" và bản dịch nhận ra */
  const HIDDEN: ComboFormKey[] = ['type-pick', 'size-pick', 'advice', 'need-hint', 'err-name', 'err-phone', 'err-send', 'ok-title', 'ok-text', 'busy', 'aria'];
  /** Đầu mỗi phần: nhãn nhỏ, tiêu đề (*nhấn mạnh*), câu dẫn — sửa tại chỗ (khóa combo.<phần>.*) */
  const H = (k: string, def: string, id: string, kdef: string, lead?: string) => {
    const x = t(`${k}.title`, def, 'Tiêu đề phần', { rich: true }), y = t(`${k}.kicker`, kdef, 'Nhãn nhỏ'), z = lead ? t(`${k}.lead`, lead, 'Câu dẫn', { multiline: true }) : null;
    return (
      <div className="cb-head">
        <p className="cb-eyebrow" {...y.a}>{y.v}</p>
        <h2 className="cb-h2" id={id} {...x.a}>{rich(x.v)}</h2>
        {z && <p className="cb-lead" {...z.a}>{z.v}</p>}
      </div>
    );
  };

  return (
    <main id="main" className="cb">
      <ComboTracker />

      {/* 1 · Phần đầu trang */}
      <section className="cb-hero" aria-labelledby="cb-title">
        <div className="s-container cb-hero__grid">
          <div className="cb-hero__copy">
            <Crumbs data={data} items={[{ href: '/', label: 'Trang chủ' }, { href: '/giai-phap/setup-van-hanh-phong-gym/', label: 'Setup phòng Gym' }, { label: 'Combo giải pháp phòng tập' }]} />
            <p className="cb-pill"><Sparkles aria-hidden="true" /><span {...B('hero.kicker', 'Dòng chữ nhỏ')}>{c.hero.kicker}</span></p>
            <h1 className="cb-title" id="cb-title"><span {...B('hero.line1', 'Tiêu đề dòng 1')}>{c.hero.line1}</span> <em {...B('hero.line2', 'Tiêu đề dòng 2')}>{c.hero.line2}</em></h1>
            <p className="cb-hero__lead" {...B('hero.lead', 'Câu dẫn', { multiline: true })}>{c.hero.lead}</p>
            <ul className="cb-prices" aria-label="Giá nổi bật">
              <li><small>{T('hero.p1', 'Landing Page')}</small><b>{T('hero.only', 'Chỉ')} {vnd(c.landing.price)}<span> VNĐ</span></b></li>
              {minPrice > 0 && <li className="is-hot"><small>{T('hero.p2', 'Digital Marketing')}</small><b>{T('hero.from', 'Chỉ từ')} {vnd(minPrice)}<span> {T('hero.month', 'VNĐ/tháng')}</span></b></li>}
            </ul>
            {c.hero.gift && <p className="cb-gift"><Gift aria-hidden="true" /><span {...B('hero.gift', 'Quà tặng nổi bật', { multiline: true })}>{c.hero.gift}</span></p>}
            <div className="cb-cta">
              <a className="cb-btn cb-btn--primary" href="#bang-gia">{(x => <span {...x.a}>{x.v}</span>)(t('btn.plans', 'Xem gói dịch vụ', 'Chữ nút'))} <ArrowRight aria-hidden="true" /></a>
              <a className="cb-btn cb-btn--light" href="#dang-ky" data-combo-plan="tu-van">{(x => <span {...x.a}>{x.v}</span>)(t('btn.consult', 'Đăng ký tư vấn', 'Chữ nút'))}</a>
              {c.studioUrl && <a className="cb-btn cb-btn--ghost" href={c.studioUrl} target="_blank" rel="noopener" data-where="hero">{(x => <span {...x.a}>{x.v}</span>)(t('btn.studio', 'Trải nghiệm DANAVA Studio', 'Chữ nút'))} <ArrowUpRight aria-hidden="true" /><span className="s-sr">(mở tab mới)</span></a>}
            </div>
          </div>
          <div className="cb-stage" aria-hidden="true">
            <figure className="cb-laptop"><span className="cb-laptop__bar"><i /><i /><i /></span><img src={c.hero.image} alt="" width={1280} height={800} fetchPriority="high" /></figure>
            {c.hero.phone && <figure className="cb-phone"><img src={c.hero.phone} alt="" width={430} height={925} /></figure>}
            {c.chips.slice(0, 3).map((x, i) => { if (!x.trim()) return null; const Icon = at(CHIP_ICONS, i); return <span key={i} className={`cb-chip cb-chip--${'abc'[i]}`}><Icon /><span {...B(`chips.${i}`, 'Nhãn nổi')}>{x}</span></span>; })}
          </div>
        </div>
        {logos.length > 0 && (
          <div className="s-container cb-logos">
            {(x => <p {...x.a}>{x.v}</p>)(t('logos.title', 'Đang đồng hành cùng các phòng tập', 'Tiêu đề dải logo'))}
            <ul>{logos.map(l => <li key={l.slug}><img src={l.mark!.src} alt={l.name} width={56} height={56} loading="lazy" /><span>{l.name}</span></li>)}</ul>
          </div>
        )}
      </section>

      {/* 2 · Hệ sinh thái giải pháp */}
      <section className="cb-sec" aria-labelledby="cb-eco">
        <div className="s-container">
          {H('eco', 'Không chỉ một dịch vụ. *Một hệ sinh thái cho phòng tập.*', 'cb-eco', 'Hệ sinh thái giải pháp', 'Thu hút khách hàng – Tăng trưởng doanh thu – Tối ưu vận hành. Ba mảnh ghép do DANAVA phát triển, kết nối với nhau trên cùng dữ liệu.')}
          <ul className="cb-eco">
            {c.eco.map((g, i) => { const Icon = at(ECO_ICONS, i); return (
              <li key={i} className={`cb-eco__card cb-eco__card--${at(ECO_IDS, i)}`}>
                <span className="cb-ico"><Icon aria-hidden="true" /></span>
                <span className="cb-eco__no" aria-hidden="true">{String.fromCharCode(65 + i)}</span>
                <h3 {...B(`eco.${i}.title`, 'Tên thẻ')}>{g.title}</h3>
                <ul className="cb-checks">{g.items.map((x, j) => <li key={j}><Check aria-hidden="true" /><span {...B(`eco.${i}.items.${j}`, 'Dòng trong thẻ')}>{x}</span></li>)}</ul>
              </li>
            ); })}
          </ul>
        </div>
      </section>

      {/* 3 · Gói Landing Page */}
      <section className="cb-sec cb-sec--soft" id="landing-page" aria-labelledby="cb-lp">
        <div className="s-container cb-lp">
          <div className="cb-lp__card">
            {(x => <p className="cb-eyebrow" {...x.a}>{x.v}</p>)(t('lp.kicker', 'Gói Landing Page phòng tập', 'Nhãn nhỏ'))}
            <h2 className="cb-h2" id="cb-lp" {...B('landing.name', 'Tên gói')}>{c.landing.name}</h2>
            <p className="cb-lead" {...B('landing.lead', 'Câu dẫn', { multiline: true })}>{c.landing.lead}</p>
            <p className="cb-lp__price"><b>{vnd(c.landing.price)}</b><span>VNĐ · {T('lp.setup', 'phí triển khai')}</span></p>
            <p className="cb-lp__keep">{T('lp.keep', 'Phí duy trì:')} {vnd(c.landing.maintain)} {T('lp.year', 'VNĐ/năm')}</p>
            <ul className="cb-checks cb-checks--2">{c.landing.features.map((x, i) => <li key={i}><Check aria-hidden="true" /><span {...B(`landing.features.${i}`, 'Nội dung gói')}>{x}</span></li>)}</ul>
            <a className="cb-btn cb-btn--primary" href="#dang-ky" data-combo-plan="landing"><span {...B('landing.cta', 'Chữ trên nút')}>{c.landing.cta}</span> <ArrowRight aria-hidden="true" /></a>
          </div>
          {samples.length > 0 && (
            <div className="cb-lp__samples">
              {(x => <p className="cb-lp__samples-title" {...x.a}>{x.v}</p>)(t('lp.samples', 'Mẫu Landing Page DANAVA đã làm cho Gym, Yoga, Pilates, Wellness', 'Tiêu đề mẫu'))}
              <ul>
                {samples.map(s => (
                  <li key={s!.id}>
                    <Link href={templateHref(s!)}>
                      <span className="cb-shot"><img src={s!.thumb} alt={`Mẫu landing page ${s!.name}`} width={720} height={1200} loading="lazy" /></span>
                      <b>{s!.name}</b>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link className="cb-more" href="/mau-landing-page/">{(x => <span {...x.a}>{x.v}</span>)(t('lp.more', 'Xem toàn bộ kho mẫu', 'Chữ liên kết'))} <ArrowRight aria-hidden="true" /></Link>
            </div>
          )}
        </div>
      </section>

      {/* 4 · Bảng giá combo Marketing + DANAVA Studio */}
      {plans.length > 0 && (
        <section className="cb-sec" id="bang-gia" aria-labelledby="cb-price">
          <div className="s-container">
            {H('price', 'Combo Marketing + *DANAVA Studio*', 'cb-price', 'Bảng giá combo', 'Giá dịch vụ tính theo tháng, chưa gồm ngân sách quảng cáo. Mỗi gói đều tặng 01 tháng DANAVA Studio và App hội viên theo thương hiệu.')}
            <ul className={`cb-plans cb-plans--${Math.min(plans.length, 4)}`}>
              {plans.map(p => (
                <li key={p.id} className={`cb-plan${p.highlight ? ' is-hot' : ''}`}>
                  {p.badge && <span className="cb-plan__badge"><Sparkles aria-hidden="true" /><span {...B(`plans.${pi(p)}.badge`, 'Nhãn nổi bật')}>{p.badge}</span></span>}
                  <h3 {...B(`plans.${pi(p)}.name`, 'Tên gói')}>{p.name}</h3>
                  <p className="cb-plan__tag" {...B(`plans.${pi(p)}.tagline`, 'Định vị gói')}>{p.tagline}</p>
                  <p className="cb-plan__price"><b>{vnd(p.price)}</b><span>VNĐ<span {...B(`plans.${pi(p)}.unit`, 'Đơn vị giá')}>{p.unit}</span></span></p>
                  <a className={`cb-btn ${p.highlight ? 'cb-btn--white' : 'cb-btn--dark'} cb-plan__cta`} href="#dang-ky" data-combo-plan={p.id}><span {...B(`plans.${pi(p)}.cta`, 'Chữ trên nút')}>{p.cta}</span></a>
                  <ul className="cb-checks">{p.services.map((x, i) => <li key={i}><Check aria-hidden="true" /><span {...B(`plans.${pi(p)}.services.${i}`, 'Dịch vụ trong gói')}>{x}</span></li>)}</ul>
                  {p.gifts.length > 0 && (
                    <div className="cb-plan__gifts">
                      <p><Gift aria-hidden="true" />{T('plan.gifts', 'Quà tặng')}</p>
                      <ul>{p.gifts.map((x, i) => <li key={i} {...B(`plans.${pi(p)}.gifts.${i}`, 'Quà tặng')}>{x}</li>)}</ul>
                    </div>
                  )}
                </li>
              ))}
            </ul>

            {/* 5 · Bảng so sánh */}
            <div className="cb-compare" role="region" aria-labelledby="cb-cmp" tabIndex={0}>
              {(x => <h3 id="cb-cmp" className="cb-compare__title" {...x.a}>{x.v}</h3>)(t('cmp.title', 'So sánh các gói', 'Tiêu đề bảng so sánh'))}
              <table>
                <thead>
                  <tr><th scope="col">{T('cmp.criteria', 'Tiêu chí')}</th>{plans.map(p => <th key={p.id} scope="col" className={p.highlight ? 'is-hot' : undefined}>{p.name.replace(/^DANAVA\s+/i, '')}</th>)}</tr>
                </thead>
                <tbody>
                  <tr><th scope="row">{T('cmp.price', 'Giá/tháng')}</th>{plans.map(p => <td key={p.id} className={p.highlight ? 'is-hot' : undefined}><b>{vndK(p.price)}</b></td>)}</tr>
                  {c.compareRows.map((row, ri) => (
                    <tr key={ri}><th scope="row" {...B(`compareRows.${ri}`, 'Dòng so sánh')}>{row}</th>{plans.map(p => {
                      const v = p.compare[ri] ?? '';
                      const yes = /^có$/i.test(v), no = /^không$/i.test(v);
                      return <td key={p.id} className={p.highlight ? 'is-hot' : undefined}>{yes ? <><Check className="cb-yes" aria-hidden="true" /><span className="s-sr">{T('cmp.yes', 'Có')}</span></> : no ? <span className="cb-no">—<span className="s-sr">{T('cmp.no', 'Không')}</span></span> : <span {...B(`plans.${pi(p)}.compare.${ri}`, 'Ô so sánh')}>{v}</span>}</td>;
                    })}</tr>
                  ))}
                  <tr className="cb-compare__cta"><th scope="row"><span className="s-sr">{T('cmp.signup', 'Đăng ký')}</span></th>{plans.map(p => <td key={p.id} className={p.highlight ? 'is-hot' : undefined}><a href="#dang-ky" data-combo-plan={p.id}>{T('cmp.pick', 'Chọn gói')} <ArrowRight aria-hidden="true" /></a></td>)}</tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* 6 · Quy trình Marketing kết hợp vận hành */}
      <section className="cb-sec cb-sec--navy" aria-labelledby="cb-flow">
        <div className="s-container">
          {H('flow', 'Từ khách tiềm năng *đến hội viên gắn bó.*', 'cb-flow', 'Marketing kết hợp vận hành')}
          <ol className="cb-flow">
            {c.flow.map((s, i) => { const Icon = at(FLOW_ICONS, i); return (
              <li key={i}>
                <span className="cb-flow__ico"><Icon aria-hidden="true" /></span>
                <span className="cb-flow__no">{T('flow.step', 'Bước')} {i + 1}</span>
                <b {...B(`flow.${i}.title`, 'Tên bước')}>{s.title}</b>
                <small {...B(`flow.${i}.text`, 'Mô tả bước')}>{s.text}</small>
              </li>
            ); })}
          </ol>
          <ul className="cb-values">{c.values.map((v, i) => <li key={i}><ShieldCheck aria-hidden="true" /><span {...B(`values.${i}`, 'Giá trị')}>{v}</span></li>)}</ul>
        </div>
      </section>

      {/* 7 · DANAVA Studio & App hội viên (ảnh chụp phần mềm thật) */}
      <section className="cb-sec" id="danava-studio" aria-labelledby="cb-studio">
        <div className="s-container">
          {H('studio', 'DANAVA Studio & *App hội viên theo thương hiệu.*', 'cb-studio', 'Phần mềm đang vận hành thực tế', 'Ảnh chụp từ phần mềm DANAVA Studio đang chạy tại các phòng tập: quản lý trên máy tính, hội viên dùng app mang tên và logo của chính phòng tập.')}
          <div className="cb-studio">
            <ul className="cb-shots">
              {c.shots.map((s, i) => { const Icon = at(SHOT_ICONS, i); return (
                <li key={i} className={i === 0 ? 'is-big' : undefined}>
                  <figure><span className="cb-shot cb-shot--wide"><img src={s.src} alt={`DANAVA Studio – ${s.title}`} width={1280} height={800} loading="lazy" /></span><figcaption><Icon aria-hidden="true" /><span {...B(`shots.${i}.title`, 'Chú thích ảnh')}>{s.title}</span></figcaption></figure>
                </li>
              ); })}
            </ul>
            <div className="cb-app">
              <p className="cb-app__title"><Smartphone aria-hidden="true" />{(x => <span {...x.a}>{x.v}</span>)(t('app.title', 'App hội viên riêng theo nhận diện phòng tập', 'Tiêu đề ảnh app'))}</p>
              <ul>{c.app.map((a, i) => <li key={i}><figure><img src={a.src} alt={`App hội viên – ${a.title}`} width={430} height={925} loading="lazy" /><figcaption {...B(`app.${i}.title`, 'Chú thích ảnh')}>{a.title}</figcaption></figure></li>)}</ul>
            </div>
          </div>
          <div className="cb-cta cb-cta--center">
            {c.studioUrl && <a className="cb-btn cb-btn--primary" href={c.studioUrl} target="_blank" rel="noopener" data-where="studio">{(x => <span {...x.a}>{x.v}</span>)(t('btn.studio2', 'Khám phá DANAVA Studio', 'Chữ nút'))} <ArrowUpRight aria-hidden="true" /><span className="s-sr">(mở tab mới)</span></a>}
            <a className="cb-btn cb-btn--outline" href="#dang-ky" data-combo-plan="studio">{(x => <span {...x.a}>{x.v}</span>)(t('btn.trial', 'Đăng ký trải nghiệm', 'Chữ nút'))}</a>
          </div>
        </div>
      </section>

      {/* 8 · Chính sách + câu hỏi thường gặp */}
      <section className="cb-sec cb-sec--soft" aria-labelledby="cb-policy">
        <div className="s-container cb-info">
          <div>
            {H('policy', 'Chính sách *rõ ràng.*', 'cb-policy', 'Chính sách dịch vụ')}
            <ul className="cb-policy">{c.policy.map((x, i) => <li key={i}><ShieldCheck aria-hidden="true" /><span {...B(`policy.${i}`, 'Chính sách')}>{x}</span></li>)}</ul>
          </div>
          {c.faqs.length > 0 && (
            <div>
              {H('faq', 'Câu hỏi *thường gặp*', 'cb-faq', 'Hỏi đáp')}
              <div className="cb-faq">
                {c.faqs.map((f, i) => <details key={i}><summary><span {...B(`faqs.${i}.q`, 'Câu hỏi')}>{f.q}</span><ChevronDown aria-hidden="true" /></summary><p {...B(`faqs.${i}.a`, 'Trả lời', { multiline: true })}>{f.a}</p></details>)}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 9 · Form đăng ký tư vấn */}
      <section className="cb-sec" id="dang-ky" aria-labelledby="cb-form">
        <div className="s-container cb-reg">
          <div className="cb-reg__side">
            {H('form', 'Đăng ký *tư vấn miễn phí*', 'cb-form', 'Nhận tư vấn', 'Để lại thông tin, chuyên viên DANAVA gọi lại để tìm hiểu phòng tập và đề xuất gói phù hợp. Cần nhanh hơn? Gọi hoặc nhắn Zalo.')}
            <ul className="cb-contact">
              <li><a href={`tel:${phone}`} data-where="form"><Phone aria-hidden="true" /><span><small>{T('form.hotline', 'Hotline')}</small><b>{phoneDisplay}</b></span></a></li>
              <li><a href={zalo} target="_blank" rel="noopener" data-where="form"><MessageCircle aria-hidden="true" /><span><small>Zalo</small><b>{T('form.zalo', 'Nhắn DANAVA')}</b></span></a></li>
            </ul>
          </div>
          <div hidden>{[...HIDDEN.map(k => tx[k]), ...types, ...sizes, studioOpt].map((x, i) => <span key={i} {...x.a}>{x.v}</span>)}</div>
          <ComboForm options={options} tx={tx} phone={phone} phoneDisplay={phoneDisplay} zalo={zalo} email={email} />
        </div>
      </section>

      {/* 10 · Kêu gọi cuối trang */}
      <section className="cb-final" aria-labelledby="cb-final">
        <div className="s-container">
          <h2 className="cb-final__title" id="cb-final" {...B('final.title', 'Tiêu đề', { rich: true })}>{rich(c.final.title)}</h2>
          <p className="cb-final__lead" {...B('final.lead', 'Câu dẫn', { multiline: true })}>{c.final.lead}</p>
          <div className="cb-cta cb-cta--center">
            <a className="cb-btn cb-btn--primary" href="#dang-ky" data-combo-plan="tu-van">{(x => <span {...x.a}>{x.v}</span>)(t('btn.final', 'Nhận tư vấn ngay', 'Chữ nút'))} <ArrowRight aria-hidden="true" /></a>
            <a className="cb-btn cb-btn--light" href={`tel:${phone}`} data-where="final"><Phone aria-hidden="true" />{(x => <span {...x.a}>{x.v}</span>)(t('btn.call', 'Gọi Hotline', 'Chữ nút'))}</a>
            <a className="cb-btn cb-btn--light" href={zalo} target="_blank" rel="noopener" data-where="final"><MessageCircle aria-hidden="true" />{(x => <span {...x.a}>{x.v}</span>)(t('btn.zalo', 'Nhắn Zalo', 'Chữ nút'))}</a>
            {c.studioUrl && <a className="cb-btn cb-btn--ghost" href={c.studioUrl} target="_blank" rel="noopener" data-where="final">{(x => <span {...x.a}>{x.v}</span>)(t('btn.studio', 'Trải nghiệm DANAVA Studio', 'Chữ nút'))} <ArrowUpRight aria-hidden="true" /></a>}
          </div>
          <address className="cb-final__info">
            {(x => <b {...x.a}>{x.v}</b>)(t('co.name', 'CÔNG TY CP GIẢI PHÁP DANAVA', 'Tên công ty'))}
            {(x => <span {...x.a}>{x.v}</span>)(t('co.tax', 'MST: 0401883105', 'Mã số thuế'))}
            <span>{T('co.hotline', 'Hotline')}: <a href={`tel:${phone}`} data-where="footer">{phoneDisplay}</a></span>
            <span>Email: <a href={`mailto:${email}`}>{email}</a></span>
            <span>Website: <a href="https://danava.com.vn">danava.com.vn</a></span>
            {c.studioUrl && <span>Studio: <a href={c.studioUrl} target="_blank" rel="noopener" data-where="footer">{c.studioUrl.replace(/^https:\/\//, '')}</a></span>}
          </address>
          {c.final.slogan && <p className="cb-final__slogan">“<span {...B('final.slogan', 'Khẩu hiệu')}>{c.final.slogan}</span>”</p>}
        </div>
      </section>
    </main>
  );
}
