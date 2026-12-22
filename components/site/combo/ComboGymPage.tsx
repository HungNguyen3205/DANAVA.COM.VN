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
import { visiblePlans, vnd, vndK } from '@/lib/combo-gym';
import { homePartners } from '@/lib/site-queries';
import { markOf } from '@/lib/partner-marks';
import { templateById, templateHref } from '@/lib/web-templates';
import { contactChannels } from '@/lib/contact-channels';
import { CONTACT } from '@/lib/company';
import { formatPhone } from '../catalog';
import { ct } from '../cms';
import { rich } from '../rich';
import { Crumbs } from '../ui';
import { ComboForm, ComboTracker } from './ComboClient';

/** Khách hàng nêu tên trong đề bài trang (chỉ hiện nếu đã được xác minh trong Quản trị → Đối tác & nhận xét). */
const FEATURED_LOGOS = ['hariver-gym-fitness', 'glg-yoga-school', 'sadhana-pilates', 'kien-gym', 'hue-pilates-yoga', 'fuji-swimming-club-danang'];
const ECO = [
  { id: 'marketing', icon: Megaphone, title: 'Digital Marketing', items: ['Xây dựng chiến lược truyền thông', 'Sáng tạo nội dung', 'Thiết kế hình ảnh', 'Sản xuất và dựng video ngắn', 'Quản lý nội dung mạng xã hội', 'Tư vấn và triển khai quảng cáo', 'Phát triển thương hiệu phòng tập'] },
  { id: 'web', icon: LayoutTemplate, title: 'Website & Landing Page', items: ['Trang giới thiệu phòng tập', 'Giới thiệu dịch vụ và gói tập', 'Giới thiệu đội ngũ huấn luyện viên', 'Form đăng ký tập thử', 'Kết nối khách hàng tiềm năng', 'Tối ưu trải nghiệm trên di động', 'Hỗ trợ kết nối DANAVA Studio'] },
  { id: 'studio', icon: MonitorSmartphone, title: 'DANAVA Studio', items: ['Quản lý khách hàng và hội viên', 'Quản lý gói tập', 'Hợp đồng và phiếu thu', 'Check-in QR Code', 'Lịch tập và huấn luyện viên', 'Đặt lịch lớp tập', 'Gia hạn và bảo lưu', 'Báo cáo doanh thu', 'Quản lý đa chi nhánh', 'App hội viên theo thương hiệu'] }
];
const FLOW = [
  { title: 'Digital Marketing', text: 'Thu hút khách hàng tiềm năng', icon: Megaphone },
  { title: 'Landing Page', text: 'Tiếp nhận đăng ký tập thử', icon: LayoutTemplate },
  { title: 'DANAVA Studio', text: 'Quản lý khách hàng và bán gói tập', icon: MonitorSmartphone },
  { title: 'App hội viên', text: 'Đặt lịch, check-in và chăm sóc hội viên', icon: Smartphone },
  { title: 'Chăm sóc – Gia hạn', text: 'Tăng trưởng doanh thu bền vững', icon: BarChart3 }
];
const VALUES = ['Tập trung dữ liệu khách hàng', 'Hỗ trợ tăng tỷ lệ chuyển đổi', 'Giảm thao tác quản lý thủ công', 'Nâng cao trải nghiệm hội viên', 'Tạo cơ hội gia hạn gói tập', 'Hỗ trợ phát triển doanh thu bền vững'];
const SHOTS = [
  { src: '/assets/studio/dashboard.webp', title: 'Dashboard quản lý phòng tập', icon: BarChart3 },
  { src: '/assets/studio/members.webp', title: 'Quản lý hội viên', icon: Users },
  { src: '/assets/studio/packages.webp', title: 'Quản lý gói tập', icon: Gift },
  { src: '/assets/studio/reports.webp', title: 'Báo cáo doanh thu', icon: BarChart3 },
  { src: '/assets/studio/checkin.webp', title: 'Check-in QR', icon: QrCode },
  { src: '/assets/studio/classes.webp', title: 'Lịch tập & lớp học', icon: CalendarDays }
];
const APP = [
  { src: '/assets/studio/app-01-trang-chu.webp', title: 'Trang chủ theo thương hiệu' },
  { src: '/assets/studio/app-06-chon-goi.webp', title: 'Chọn và mua gói tập' },
  { src: '/assets/studio/app-10-checkin.webp', title: 'Check-in tại quầy' },
  { src: '/assets/studio/app-03-gia-han.webp', title: 'Gia hạn gói tập' }
];

export function ComboGymPage({ data }: { data: SiteData }) {
  const c = block(data, 'combo');
  const plans = visiblePlans(c);
  const minPrice = plans.length ? Math.min(...plans.map(p => p.price)) : 0;
  const t = (k: string, def: string, label: string, opts: { rich?: boolean; multiline?: boolean } = {}) => ct(data, `combo.${k}`, def, label, opts);
  const phone = (data.phone || CONTACT.phone).replace(/[^\d+]/g, '');
  const phoneDisplay = formatPhone(data.phone);
  const email = data.email || CONTACT.email;
  const zalo = contactChannels(data).zalo;
  const logos = homePartners(data).map(p => {
    const slug = /\/assets\/partners\/([a-z0-9-]+)\.webp$/.exec(p.logo || '')?.[1] || '';
    return { name: p.name, slug, mark: p.logo ? markOf(p.logo) : null };
  }).filter(p => p.mark && FEATURED_LOGOS.includes(p.slug)).sort((a, b) => FEATURED_LOGOS.indexOf(a.slug) - FEATURED_LOGOS.indexOf(b.slug));
  const samples = c.landing.samples.map(id => templateById(data, id)).filter(x => !!x && x.published);
  const options = [{ id: 'landing', label: `Landing Page ${vndK(c.landing.price)}` }, ...plans.map(p => ({ id: p.id, label: p.name })), { id: 'studio', label: 'Trải nghiệm DANAVA Studio' }];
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
            <p className="cb-pill"><Sparkles aria-hidden="true" />{c.hero.kicker}</p>
            <h1 className="cb-title" id="cb-title"><span>{c.hero.line1}</span> <em>{c.hero.line2}</em></h1>
            <p className="cb-hero__lead">{c.hero.lead}</p>
            <ul className="cb-prices" aria-label="Giá nổi bật">
              <li><small>Landing Page</small><b>Chỉ {vnd(c.landing.price)}<span> VNĐ</span></b></li>
              {minPrice > 0 && <li className="is-hot"><small>Digital Marketing</small><b>Chỉ từ {vnd(minPrice)}<span> VNĐ/tháng</span></b></li>}
            </ul>
            {c.hero.gift && <p className="cb-gift"><Gift aria-hidden="true" /><span>{c.hero.gift}</span></p>}
            <div className="cb-cta">
              <a className="cb-btn cb-btn--primary" href="#bang-gia">Xem gói dịch vụ <ArrowRight aria-hidden="true" /></a>
              <a className="cb-btn cb-btn--light" href="#dang-ky" data-combo-plan="tu-van">Đăng ký tư vấn</a>
              {c.studioUrl && <a className="cb-btn cb-btn--ghost" href={c.studioUrl} target="_blank" rel="noopener" data-where="hero">Trải nghiệm DANAVA Studio <ArrowUpRight aria-hidden="true" /><span className="s-sr">(mở tab mới)</span></a>}
            </div>
          </div>
          <div className="cb-stage" aria-hidden="true">
            <figure className="cb-laptop"><span className="cb-laptop__bar"><i /><i /><i /></span><img src={c.hero.image} alt="" width={1280} height={800} fetchPriority="high" /></figure>
            {c.hero.phone && <figure className="cb-phone"><img src={c.hero.phone} alt="" width={430} height={925} /></figure>}
            <span className="cb-chip cb-chip--a"><QrCode />Check-in QR</span>
            <span className="cb-chip cb-chip--b"><BarChart3 />Báo cáo doanh thu</span>
            <span className="cb-chip cb-chip--c"><Megaphone />Marketing hằng tháng</span>
          </div>
        </div>
        {logos.length > 0 && (
          <div className="s-container cb-logos">
            <p>Đang đồng hành cùng các phòng tập</p>
            <ul>{logos.map(l => <li key={l.slug}><img src={l.mark!.src} alt={l.name} width={56} height={56} loading="lazy" /><span>{l.name}</span></li>)}</ul>
          </div>
        )}
      </section>

      {/* 2 · Hệ sinh thái giải pháp */}
      <section className="cb-sec" aria-labelledby="cb-eco">
        <div className="s-container">
          {H('eco', 'Không chỉ một dịch vụ. *Một hệ sinh thái cho phòng tập.*', 'cb-eco', 'Hệ sinh thái giải pháp', 'Thu hút khách hàng – Tăng trưởng doanh thu – Tối ưu vận hành. Ba mảnh ghép do DANAVA phát triển, kết nối với nhau trên cùng dữ liệu.')}
          <ul className="cb-eco">
            {ECO.map((g, i) => (
              <li key={g.id} className={`cb-eco__card cb-eco__card--${g.id}`}>
                <span className="cb-ico"><g.icon aria-hidden="true" /></span>
                <span className="cb-eco__no" aria-hidden="true">{String.fromCharCode(65 + i)}</span>
                <h3>{g.title}</h3>
                <ul className="cb-checks">{g.items.map(x => <li key={x}><Check aria-hidden="true" />{x}</li>)}</ul>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 3 · Gói Landing Page */}
      <section className="cb-sec cb-sec--soft" id="landing-page" aria-labelledby="cb-lp">
        <div className="s-container cb-lp">
          <div className="cb-lp__card">
            <p className="cb-eyebrow">Gói Landing Page phòng tập</p>
            <h2 className="cb-h2" id="cb-lp">{c.landing.name}</h2>
            <p className="cb-lead">{c.landing.lead}</p>
            <p className="cb-lp__price"><b>{vnd(c.landing.price)}</b><span>VNĐ · phí triển khai</span></p>
            <p className="cb-lp__keep">Phí duy trì: {vnd(c.landing.maintain)} VNĐ/năm</p>
            <ul className="cb-checks cb-checks--2">{c.landing.features.map(x => <li key={x}><Check aria-hidden="true" />{x}</li>)}</ul>
            <a className="cb-btn cb-btn--primary" href="#dang-ky" data-combo-plan="landing">{c.landing.cta} <ArrowRight aria-hidden="true" /></a>
          </div>
          {samples.length > 0 && (
            <div className="cb-lp__samples">
              <p className="cb-lp__samples-title">Mẫu Landing Page DANAVA đã làm cho Gym, Yoga, Pilates, Wellness</p>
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
              <Link className="cb-more" href="/mau-landing-page/">Xem toàn bộ kho mẫu <ArrowRight aria-hidden="true" /></Link>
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
                  {p.badge && <span className="cb-plan__badge"><Sparkles aria-hidden="true" />{p.badge}</span>}
                  <h3>{p.name}</h3>
                  <p className="cb-plan__tag">{p.tagline}</p>
                  <p className="cb-plan__price"><b>{vnd(p.price)}</b><span>VNĐ{p.unit}</span></p>
                  <a className={`cb-btn ${p.highlight ? 'cb-btn--white' : 'cb-btn--dark'} cb-plan__cta`} href="#dang-ky" data-combo-plan={p.id}>{p.cta}</a>
                  <ul className="cb-checks">{p.services.map(x => <li key={x}><Check aria-hidden="true" />{x}</li>)}</ul>
                  {p.gifts.length > 0 && (
                    <div className="cb-plan__gifts">
                      <p><Gift aria-hidden="true" />Quà tặng</p>
                      <ul>{p.gifts.map(x => <li key={x}>{x}</li>)}</ul>
                    </div>
                  )}
                </li>
              ))}
            </ul>

            {/* 5 · Bảng so sánh */}
            <div className="cb-compare" role="region" aria-labelledby="cb-cmp" tabIndex={0}>
              <h3 id="cb-cmp" className="cb-compare__title">So sánh các gói</h3>
              <table>
                <thead>
                  <tr><th scope="col">Tiêu chí</th>{plans.map(p => <th key={p.id} scope="col" className={p.highlight ? 'is-hot' : undefined}>{p.name.replace(/^DANAVA\s+/i, '')}</th>)}</tr>
                </thead>
                <tbody>
                  <tr><th scope="row">Giá/tháng</th>{plans.map(p => <td key={p.id} className={p.highlight ? 'is-hot' : undefined}><b>{vndK(p.price)}</b></td>)}</tr>
                  {c.compareRows.map((row, ri) => (
                    <tr key={row + ri}><th scope="row">{row}</th>{plans.map(p => {
                      const v = p.compare[ri] ?? '';
                      const yes = /^có$/i.test(v), no = /^không$/i.test(v);
                      return <td key={p.id} className={p.highlight ? 'is-hot' : undefined}>{yes ? <><Check className="cb-yes" aria-hidden="true" /><span className="s-sr">Có</span></> : no ? <span className="cb-no">—<span className="s-sr">Không</span></span> : v}</td>;
                    })}</tr>
                  ))}
                  <tr className="cb-compare__cta"><th scope="row"><span className="s-sr">Đăng ký</span></th>{plans.map(p => <td key={p.id} className={p.highlight ? 'is-hot' : undefined}><a href="#dang-ky" data-combo-plan={p.id}>Chọn gói <ArrowRight aria-hidden="true" /></a></td>)}</tr>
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
            {FLOW.map((s, i) => (
              <li key={s.title}>
                <span className="cb-flow__ico"><s.icon aria-hidden="true" /></span>
                <span className="cb-flow__no">Bước {i + 1}</span>
                <b>{s.title}</b>
                <small>{s.text}</small>
              </li>
            ))}
          </ol>
          <ul className="cb-values">{VALUES.map(v => <li key={v}><ShieldCheck aria-hidden="true" />{v}</li>)}</ul>
        </div>
      </section>

      {/* 7 · DANAVA Studio & App hội viên (ảnh chụp phần mềm thật) */}
      <section className="cb-sec" id="danava-studio" aria-labelledby="cb-studio">
        <div className="s-container">
          {H('studio', 'DANAVA Studio & *App hội viên theo thương hiệu.*', 'cb-studio', 'Phần mềm đang vận hành thực tế', 'Ảnh chụp từ phần mềm DANAVA Studio đang chạy tại các phòng tập: quản lý trên máy tính, hội viên dùng app mang tên và logo của chính phòng tập.')}
          <div className="cb-studio">
            <ul className="cb-shots">
              {SHOTS.map((s, i) => (
                <li key={s.src} className={i === 0 ? 'is-big' : undefined}>
                  <figure><span className="cb-shot cb-shot--wide"><img src={s.src} alt={`DANAVA Studio – ${s.title}`} width={1280} height={800} loading="lazy" /></span><figcaption><s.icon aria-hidden="true" />{s.title}</figcaption></figure>
                </li>
              ))}
            </ul>
            <div className="cb-app">
              <p className="cb-app__title"><Smartphone aria-hidden="true" />App hội viên riêng theo nhận diện phòng tập</p>
              <ul>{APP.map(a => <li key={a.src}><figure><img src={a.src} alt={`App hội viên – ${a.title}`} width={430} height={925} loading="lazy" /><figcaption>{a.title}</figcaption></figure></li>)}</ul>
            </div>
          </div>
          <div className="cb-cta cb-cta--center">
            {c.studioUrl && <a className="cb-btn cb-btn--primary" href={c.studioUrl} target="_blank" rel="noopener" data-where="studio">Khám phá DANAVA Studio <ArrowUpRight aria-hidden="true" /><span className="s-sr">(mở tab mới)</span></a>}
            <a className="cb-btn cb-btn--outline" href="#dang-ky" data-combo-plan="studio">Đăng ký trải nghiệm</a>
          </div>
        </div>
      </section>

      {/* 8 · Chính sách + câu hỏi thường gặp */}
      <section className="cb-sec cb-sec--soft" aria-labelledby="cb-policy">
        <div className="s-container cb-info">
          <div>
            {H('policy', 'Chính sách *rõ ràng.*', 'cb-policy', 'Chính sách dịch vụ')}
            <ul className="cb-policy">{c.policy.map(x => <li key={x}><ShieldCheck aria-hidden="true" />{x}</li>)}</ul>
          </div>
          {c.faqs.length > 0 && (
            <div>
              {H('faq', 'Câu hỏi *thường gặp*', 'cb-faq', 'Hỏi đáp')}
              <div className="cb-faq">
                {c.faqs.map(f => <details key={f.q}><summary>{f.q}<ChevronDown aria-hidden="true" /></summary><p>{f.a}</p></details>)}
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
              <li><a href={`tel:${phone}`} data-where="form"><Phone aria-hidden="true" /><span><small>Hotline</small><b>{phoneDisplay}</b></span></a></li>
              <li><a href={zalo} target="_blank" rel="noopener" data-where="form"><MessageCircle aria-hidden="true" /><span><small>Zalo</small><b>Nhắn DANAVA</b></span></a></li>
            </ul>
          </div>
          <ComboForm options={options} phone={phone} phoneDisplay={phoneDisplay} zalo={zalo} email={email} />
        </div>
      </section>

      {/* 10 · Kêu gọi cuối trang */}
      <section className="cb-final" aria-labelledby="cb-final">
        <div className="s-container">
          <h2 className="cb-final__title" id="cb-final">{rich(c.final.title)}</h2>
          <p className="cb-final__lead">{c.final.lead}</p>
          <div className="cb-cta cb-cta--center">
            <a className="cb-btn cb-btn--primary" href="#dang-ky" data-combo-plan="tu-van">Nhận tư vấn ngay <ArrowRight aria-hidden="true" /></a>
            <a className="cb-btn cb-btn--light" href={`tel:${phone}`} data-where="final"><Phone aria-hidden="true" />Gọi Hotline</a>
            <a className="cb-btn cb-btn--light" href={zalo} target="_blank" rel="noopener" data-where="final"><MessageCircle aria-hidden="true" />Nhắn Zalo</a>
            {c.studioUrl && <a className="cb-btn cb-btn--ghost" href={c.studioUrl} target="_blank" rel="noopener" data-where="final">Trải nghiệm DANAVA Studio <ArrowUpRight aria-hidden="true" /></a>}
          </div>
          <address className="cb-final__info">
            <b>CÔNG TY CP GIẢI PHÁP DANAVA</b>
            <span>MST: 0401883105</span>
            <span>Hotline: <a href={`tel:${phone}`} data-where="footer">{phoneDisplay}</a></span>
            <span>Email: <a href={`mailto:${email}`}>{email}</a></span>
            <span>Website: <a href="https://danava.com.vn">danava.com.vn</a></span>
            {c.studioUrl && <span>Studio: <a href={c.studioUrl} target="_blank" rel="noopener" data-where="footer">{c.studioUrl.replace(/^https:\/\//, '')}</a></span>}
          </address>
          {c.final.slogan && <p className="cb-final__slogan">“{c.final.slogan}”</p>}
        </div>
      </section>
    </main>
  );
}
