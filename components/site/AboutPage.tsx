/**
 * Trang /about/ (Về DANAVA), server component. Kể câu chuyện DANAVA theo từng chương để khách hiểu
 * DANAVA là ai và vì sao có thể tin chọn:
 *   Bìa (quỹ đạo hệ sinh thái) → DANAVA là gì (30 giây + số liệu) → Hành trình 2016 – nay → Thư nhà sáng lập
 *   → Sứ mệnh · Tầm nhìn · 6 giá trị → Trước & sau khi có DANAVA → Cam kết + pháp nhân (con dấu) → Dấu ấn
 *   → Đội ngũ → Nhận xét → Liên hệ.
 * Nội dung: hồ sơ danava.vn/about + Company Profile 2026 (lib/about-danava.ts), khối "about" (cột mốc, ảnh, nguyên tắc)
 * và chữ sửa được trong trình chỉnh trực tiếp (khóa about.*). Phong cách: sáng, tối giản, navy + cam như trang chủ.
 */
import Link from 'next/link';
import type { ImgHTMLAttributes, ReactNode } from 'react';
import {
  ArrowRight, ArrowUpRight, Bot, Check, Clock, Cpu, Gauge, GraduationCap, Handshake, HeartHandshake, HeartPulse,
  Lightbulb, Mail, MapPin, Megaphone, Phone, Plane, Quote, Rocket, ShieldCheck, Sparkles, Target, Telescope, Users, X as XIcon,
  Compass, BarChart3, KeyRound, Infinity as InfinityIcon, type LucideIcon
} from 'lucide-react';
import type { SiteData } from '@/lib/content';
import { block, pageCopy } from '@/lib/blocks';
import { ABOUT_DANAVA as A, PROFILE_2026 as P } from '@/lib/about-danava';
import { personCutout } from '@/lib/team-seed';
import { personPhoto } from '@/lib/media';
import { cropStyle } from '@/lib/image-crop';
import { getStaffInitials } from '@/lib/staff';
import { shortRole, staffRole } from '@/lib/team-i18n';
import { homePartners, publicTestimonials } from '@/lib/site-queries';
import { CONTACT, formatPhone } from './catalog';
import { Crumbs } from './ui';
import { Testimonials } from './blocks';
import { Reveal, CountUp } from './HomeClient';
import { AboutChapters } from './AboutClient';
import { cmsImage, cmsLink, cmsLinkText, cmsText, ct } from './cms';
import { txt } from '@/lib/site-text';
import { rich } from './rich';

const CO = { scope: 'global', scopeLabel: 'Thông tin công ty' } as const;

const FIELD_ICONS: Record<string, LucideIcon> = {
  'Công nghệ': Cpu, AI: Bot, Marketing: Megaphone, 'Du lịch': Plane, 'Sức khỏe': HeartPulse, 'Giáo dục': GraduationCap, 'Cộng đồng': Users
};
const VALUE_ICONS: LucideIcon[] = [Rocket, ShieldCheck, HeartHandshake, Lightbulb, Handshake, Gauge];
const PRINCIPLE_ICONS: Record<string, LucideIcon> = { field: Compass, transparent: BarChart3, ownership: KeyRound, longterm: InfinityIcon };

type Opts = { rich?: boolean; multiline?: boolean };

export default function AboutPage({ data }: { data: SiteData }) {
  const ab = block(data, 'about');
  const co = block(data, 'company');
  const copy = pageCopy(data, 've-danava');
  const phone = data.phone || CONTACT.phone;
  const email = data.email || CONTACT.email;
  const partners = homePartners(data);
  const testimonials = publicTestimonials(data);
  const staff = data.staff.filter(p => p.visible);

  /** Chữ cố định sửa được (khóa about.*) */
  const t = (k: string, def: string, label: string, opts: Opts = {}) => ct(data, `about.${k}`, def, label, opts);
  /** Một đoạn chữ sửa được, render thành thẻ */
  const X = ({ k, d, l, as: Tag = 'span', className, id, o = {} }: { k: string; d: string; l: string; as?: 'span' | 'p' | 'h2' | 'h3' | 'strong' | 'small' | 'b' | 'blockquote'; className?: string; id?: string; o?: Opts }) => {
    const x = t(k, d, l, o);
    return <Tag className={className} id={id} {...x.a}>{o.rich ? rich(x.v) : x.v}</Tag>;
  };
  const Eyebrow = ({ k, d }: { k: string; d: string }) => <X k={k} d={d} l="Nhãn nhỏ" as="p" className="ab-eyebrow" />;
  const Title = ({ k, d, id }: { k: string; d: string; id: string }) => <X k={k} d={d} l="Tiêu đề khối" as="h2" className="ab-h2" id={id} o={{ rich: true }} />;
  /** Nút / liên kết sửa được cả chữ lẫn đường dẫn (khóa about.<k> và about.<k>-href) */
  const Btn = ({ k, d, href, l, className, icon }: { k: string; d: string; href: string; l: string; className: string; icon?: ReactNode }) => (
    <Link className={className} href={txt(data, `about.${k}-href`, href)} {...cmsLink(`txt.about.${k}`, `txt.about.${k}-href`, l)}>
      <span {...cmsLinkText}>{txt(data, `about.${k}`, d)}</span>{icon}
    </Link>
  );
  /** Ảnh sửa được (đổi ảnh, mô tả, vị trí cắt): khóa about.<k>.image / .alt / .focus */
  const Img = ({ k, src, alt = '', l, ...rest }: { k: string; src: string; alt?: string; l: string } & Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'>) => {
    const focus = txt(data, `about.${k}.focus`, '');
    return <img {...rest} {...cmsImage(`txt.about.${k}`, l, { meta: true })} src={txt(data, `about.${k}.image`, src)} alt={txt(data, `about.${k}.alt`, alt)} style={focus ? { objectPosition: focus } : undefined} />;
  };
  /** Con số đếm lên, sửa được (giá trị là chữ: "4.066" → 4066) */
  const Num = ({ k, d, l = 'Con số', suffix = '+' }: { k: string; d: number; l?: string; suffix?: string }) => {
    const x = t(k, d.toLocaleString('vi-VN'), l);
    const n = Number(x.v.replace(/\D/g, '')) || 0;
    return <><span {...x.a}><CountUp value={n} suffix="" /></span>{suffix}</>;
  };
  const SC = { scope: 'record', scopeLabel: 'Hồ sơ nhân sự' } as const;
  const coreSrc = txt(data, 'about.core.image', '/assets/danava-mark.png');

  const nav = (k: string, d: string) => { const x = t(k, d, 'Mục lục'); return { label: x.v, a: x.a }; };
  const chapters = [
    { id: 'danava-la-gi', ...nav('nav.what', 'DANAVA là gì') },
    { id: 'hanh-trinh', ...nav('nav.journey', 'Hành trình') },
    { id: 'nha-sang-lap', ...nav('nav.founder', 'Nhà sáng lập') },
    { id: 'su-menh', ...nav('nav.mission', 'Sứ mệnh') },
    { id: 'nguyen-tac', ...nav('nav.promise', 'Cam kết') },
    ...(staff.length ? [{ id: 'doi-ngu', ...nav('nav.team', 'Đội ngũ') }] : []),
    { id: 'lien-he', ...nav('nav.contact', 'Liên hệ') }
  ];

  // Hành trình: khởi đầu 2016 (hồ sơ danava.vn/about) + các cột mốc sửa được trong admin (khối about.milestones)
  const firstStory = A.story[0];
  const milestones = [...ab.milestones].map((m, i) => ({ ...m, i })).sort((x, y) => Number(x.year) - Number(y.year));
  const legal = A.company.split(' · ');
  const founder = staff.find(p => p.id === 'le-tan-thanh');
  const audiences = ['Phòng Gym', 'Yoga', 'Pilates', 'Spa & Beauty', 'Dance Studio', 'Bể bơi', 'Du lịch trải nghiệm', 'Doanh nghiệp dịch vụ'];
  const fields = A.fields.map((f, i) => ({ icon: FIELD_ICONS[f] ?? Sparkles, ...t(`fields.${i}`, f, 'Lĩnh vực (vòng xoay)') }));
  const seal = t('legal.seal', 'DANAVA SOLUTIONS • ĐÀ NẴNG • SINCE 2016 • WELLNESS TECH •', 'Chữ trên con dấu');

  return (
    <main id="main" className="ab">
      <Reveal root="main.ab" />

      {/* ============ Bìa: quỹ đạo hệ sinh thái ============ */}
      <section className="ab-hero" aria-labelledby="ab-title">
        <span className="ab-hero__sun" aria-hidden="true" />
        <div className="s-container ab-hero__grid">
          <div className="ab-hero__copy">
            <Crumbs data={data} items={[{ href: '/', label: 'Trang chủ' }, { label: 'Về DANAVA' }]} />
            <p className="ab-pill"><Sparkles aria-hidden="true" /><span {...cmsText('pages.ve-danava.kicker', 'Dòng chữ nhỏ')}>{copy.kicker}</span><i aria-hidden="true" /><X k="hero.years" d={P.years.replace(' - ', ' – ')} l="Khoảng năm" /></p>
            <h1 className="ab-title" id="ab-title" {...cmsText('pages.ve-danava.title', 'Tiêu đề trang', { rich: true })}>{rich(copy.title)}</h1>
            <p className="ab-lead" {...cmsText('pages.ve-danava.lead', 'Câu dẫn', { multiline: true })}>{copy.lead}</p>
            <div className="ab-cta">
              <Btn k="hero.story-button" d="Câu chuyện của chúng tôi" href="#hanh-trinh" l="Nút chính" className="ab-btn ab-btn--primary" icon={<ArrowRight aria-hidden="true" />} />
              <Btn k="hero.team-button" d="Gặp đội ngũ" href="/doi-ngu/" l="Nút phụ" className="ab-btn ab-btn--ghost" />
            </div>
          </div>

          {/* Quỹ đạo: lõi DANAVA, bảy lĩnh vực xoay quanh (giảm chuyển động → đứng yên) */}
          <div className="ab-hero__visual">
          <div className="ab-orbit" role="img" aria-label={`Hệ sinh thái DANAVA: ${fields.map(f => f.v).join(', ')}`}>
            <span className="ab-orbit__ring ab-orbit__ring--outer" aria-hidden="true" />
            <span className="ab-orbit__ring ab-orbit__ring--mid" aria-hidden="true" />
            <ul className="ab-orbit__spin" aria-hidden="true">
              {fields.map((f, i) => {
                const Ico = f.icon;
                return (
                  <li key={i} style={{ ['--a' as string]: `${(360 / fields.length) * i - 90}deg` }}>
                    <span className={`ab-orbit__chip${i % 2 ? ' is-blue' : ''}`}><Ico strokeWidth={1.8} /><span {...f.a}>{f.v}</span></span>
                  </li>
                );
              })}
            </ul>
            <div className="ab-orbit__core">
              <Img k="core" src="/assets/danava-mark.png" l="Logo giữa vòng xoay" width={120} height={120} />
              <X k="core.name" d="DANAVA" l="Chữ giữa vòng xoay" as="b" />
              <X k="core.tag" d="Wellness · Tech" l="Chữ phụ giữa vòng xoay" as="small" />
            </div>
          </div>
          <div className="ab-orbit__meta">
            <span className="ab-float ab-float--a"><MapPin aria-hidden="true" /><span><X k="hero.city" d="Đà Nẵng" l="Nhãn nổi" as="b" /><X k="hero.since" d="Từ 2016" l="Nhãn nổi" as="small" /></span></span>
            {partners.length > 0 && (
              <span className="ab-float ab-float--b"><i aria-hidden="true" /><span><b>{partners.length}+</b><X k="hero.brands" d="thương hiệu đồng hành" l="Nhãn nổi" as="small" /></span></span>
            )}
          </div>
          </div>
        </div>
      </section>

      {/* Mục lục nổi: dính dưới thanh đầu trang suốt khi cuộn */}
      <div className="ab-chapters-wrap"><div className="s-container"><AboutChapters items={chapters} label="Các chương của trang" /></div></div>

      {/* ============ DANAVA là gì — 30 giây ============ */}
      <section className="ab-sec ab-what" id="danava-la-gi" aria-labelledby="ab-what">
        <div className="s-container">
          <div className="ab-what__head" data-reveal>
            <Eyebrow k="what.eyebrow" d="DANAVA trong 30 giây" />
            <Title k="what.title" d="Nền tảng hệ sinh thái số *dành riêng cho ngành Wellness* tại Việt Nam." id="ab-what" />
          </div>
          <div className="ab-what__grid">
            <article className="ab-card ab-card--who" data-reveal>
              <span className="ab-card__q">01</span>
              <X k="what.who.title" d="Chúng tôi là ai?" l="Câu hỏi" as="h3" />
              <X k="what.who.text" d="Công ty Cổ phần Giải pháp DANAVA, đặt tại Đà Nẵng. Khởi đầu từ cộng đồng Yoga và du lịch chữa lành, DANAVA nay là đơn vị công nghệ, AI và truyền thông đồng hành cùng doanh nghiệp Wellness." l="Trả lời" as="p" o={{ multiline: true }} />
            </article>
            <article className="ab-card ab-card--what" data-reveal style={{ ['--d' as string]: '90ms' }}>
              <span className="ab-card__q">02</span>
              <X k="what.do.title" d="Chúng tôi làm gì?" l="Câu hỏi" as="h3" />
              <ul className="ab-svc">
                {P.services.map((s, i) => (
                  <li key={s.title}>
                    <Link href={txt(data, `about.what.do.${i}.href`, s.href)}>
                      <X k={`what.do.${i}.title`} d={s.title} l="Tên giải pháp" as="strong" />
                      <X k={`what.do.${i}.text`} d={s.text.split(',')[0]} l="Mô tả ngắn" as="small" />
                      <ArrowUpRight aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </article>
            <article className="ab-card ab-card--for" data-reveal style={{ ['--d' as string]: '180ms' }}>
              <span className="ab-card__q">03</span>
              <X k="what.for.title" d="Dành cho ai?" l="Câu hỏi" as="h3" />
              <ul className="ab-tags">
                {audiences.map((x, i) => <li key={i}><X k={`what.for.${i}`} d={x} l="Nhóm khách hàng" /></li>)}
              </ul>
              <X k="what.for.note" d="Ngoài Wellness, DANAVA còn làm website, sự kiện và truyền thông cho doanh nghiệp bất động sản, nội thất, ẩm thực, bán lẻ." l="Ghi chú" as="p" o={{ multiline: true }} />
            </article>
          </div>

          {/* Con số nói thay lời */}
          <dl className="ab-stats" data-reveal>
            <div className="is-hero"><dd><Num k="stats.years-value" d={10} l="Số năm" suffix="" /><X k="stats.years-unit" d="năm" l="Đơn vị" as="small" className="ab-stats__unit" /></dd><dt><X k="stats.years" d="Hành trình từ 2016" l="Nhãn số liệu" /></dt></div>
            {A.stats.map((s, i) => (
              <div key={s.label}><dd><Num k={`stats.${i}.value`} d={s.value} /></dd><dt><X k={`stats.${i}.label`} d={`${s.label} trên nền tảng`} l="Nhãn số liệu" /></dt></div>
            ))}
            <div><dd><Num k="stats.coaches-value" d={1000} /></dd><dt><X k="stats.coaches" d="Huấn luyện viên kết nối" l="Nhãn số liệu" /></dt></div>
          </dl>
          <X k="stats.source" d={`Số liệu trên nền tảng danava.vn, cập nhật ${A.checked}.`} l="Nguồn số liệu" as="p" className="ab-src" />
        </div>
      </section>

      {/* ============ Hành trình ============ */}
      <section className="ab-sec ab-journey" id="hanh-trinh" aria-labelledby="ab-journey">
        <div className="s-container">
          <div className="ab-head ab-head--center" data-reveal>
            <X k="milestones.eyebrow" d="Hành trình 2016 – nay" l="Dòng chữ nhỏ" as="p" className="ab-eyebrow" />
            <X k="milestones.title" d="Từ một vòng tròn cộng đồng *đến hệ sinh thái số.*" l="Tiêu đề" as="h2" className="ab-h2" id="ab-journey" o={{ rich: true }} />
          </div>
          <ol className="ab-path">
            <li className="ab-path__item" data-reveal>
              <X k="journey.start.year" d={firstStory.year} l="Năm" className="ab-path__year" />
              <div className="ab-path__card">
                <Img k="journey.start" src="/assets/profile/who-team.webp" l="Ảnh cột mốc" loading="lazy" decoding="async" width={640} height={400} />
                <div>
                  <X k="journey.start.title" d={firstStory.title} l="Tiêu đề cột mốc" as="h3" />
                  <X k="journey.start.text" d={firstStory.text} l="Nội dung cột mốc" as="p" o={{ multiline: true }} />
                </div>
              </div>
            </li>
            {milestones.map(m => (
              <li key={`${m.year}-${m.i}`} className="ab-path__item" data-reveal>
                <span className="ab-path__year" {...cmsText(`block.about.milestones.${m.i}.year`, 'Năm')}>{m.year}</span>
                <div className="ab-path__card">
                  {m.image && <img {...cmsImage(`block.about.milestones.${m.i}`, 'Ảnh cột mốc')} src={m.image} alt="" loading="lazy" decoding="async" width={640} height={400} />}
                  <div>
                    <h3 {...cmsText(`block.about.milestones.${m.i}.title`, 'Tiêu đề cột mốc')}>{m.title}</h3>
                    <p {...cmsText(`block.about.milestones.${m.i}.text`, 'Nội dung cột mốc', { multiline: true })}>{m.text}</p>
                  </div>
                </div>
              </li>
            ))}
            <li className="ab-path__item ab-path__item--now" data-reveal>
              <span className="ab-path__year"><X k="journey.now.year" d="Hôm nay" l="Nhãn mốc cuối" /></span>
              <div className="ab-path__card">
                <div>
                  <X k="journey.now.title" d={`${A.story[2].title}`} l="Tiêu đề mốc cuối" as="h3" />
                  <X k="journey.now.text" d={A.storyClose} l="Nội dung mốc cuối" as="p" o={{ multiline: true }} />
                </div>
              </div>
            </li>
          </ol>
        </div>
      </section>

      {/* ============ Thư từ nhà sáng lập ============ */}
      <section className="ab-sec ab-founder" id="nha-sang-lap" aria-labelledby="ab-founder">
        <div className="s-container ab-founder__grid">
          <figure className="ab-founder__photo" data-reveal>
            <Img k="founder" src={A.founder.image} alt={`${A.founder.name}, ${A.founder.title}`} l="Ảnh nhà sáng lập" loading="lazy" decoding="async" width={1200} height={885} />
            <figcaption>
              {founder ? <b {...cmsText(`rec.staff.${founder.id}.name`, 'Họ tên', SC)}>{founder.name}</b> : <X k="founder.name" d={A.founder.name} l="Họ tên" as="b" />}
              <X k="founder.title" d={A.founder.title} l="Chức danh" />
            </figcaption>
          </figure>
          <div className="ab-founder__letter" data-reveal style={{ ['--d' as string]: '120ms' }}>
            <X k="story.eyebrow" d="Thư từ nhà sáng lập" l="Dòng chữ nhỏ" as="p" className="ab-eyebrow" />
            <Quote className="ab-founder__mark" aria-hidden="true" />
            <X k="founder.quote" d={A.founder.quote} l="Trích lời nhà sáng lập" as="blockquote" className="ab-founder__quote" o={{ multiline: true }} />
            <X k="story.title" d="Bắt đầu từ những trăn trở tại quầy lễ tân" l="Tiêu đề" as="h2" className="ab-h3" id="ab-founder" />
            <div className="ab-founder__prose">
              <X k="story.paragraphs.0" d="Trong nhiều năm đồng hành cùng các phòng tập, studio yoga, pilates và doanh nghiệp dịch vụ tại miền Trung, chúng tôi thấy chủ cơ sở rất đam mê chuyên môn nhưng lại bị cuốn vào vận hành thủ công: theo dõi thẻ tập trên Excel, rà sĩ số trong nhóm chat, khách hàng phàn nàn vì trùng lịch hay quên hẹn." l="Đoạn văn" as="p" o={{ multiline: true }} />
              <X k="story.paragraphs.1" d="Nhiều phần mềm trên thị trường lại cồng kềnh, chi phí cao và chưa phù hợp với cách làm việc của đội ngũ tại Việt Nam. DANAVA ra đời với một lời hứa giản dị: tạo ra công cụ và giải pháp truyền thông tinh gọn, để chủ cơ sở, huấn luyện viên và khách hàng đều dùng dễ dàng trên điện thoại." l="Đoạn văn" as="p" o={{ multiline: true }} />
            </div>
            <p className="ab-sign">
              <X k="founder.sign" d={A.founder.name} l="Chữ ký" />
              <svg viewBox="0 0 220 24" preserveAspectRatio="none" aria-hidden="true"><path d="M3 15 C 50 4, 95 22, 140 11 S 205 6, 217 13" /></svg>
            </p>
          </div>
        </div>
      </section>

      {/* ============ Sứ mệnh · Tầm nhìn · Giá trị ============ */}
      <section className="ab-sec ab-compass" id="su-menh" aria-labelledby="ab-compass">
        <div className="s-container">
          <div className="ab-head" data-reveal>
            <X k="goals.eyebrow" d="Kim chỉ nam" l="Dòng chữ nhỏ" as="p" className="ab-eyebrow" />
            <X k="goals.title" d="“Công nghệ tạo khả năng, *con người tạo giá trị.*”" l="Tiêu đề" as="h2" className="ab-h2" id="ab-compass" o={{ rich: true }} />
          </div>
          <div className="ab-mv">
            <article className="ab-mv__card" data-reveal>
              <Target className="ab-mv__bg" aria-hidden="true" />
              <X k="pillars.mission.eyebrow" d="Sứ mệnh" l="Nhãn cột" as="p" className="ab-mv__label" />
              <X k="mission.text" d={A.mission} l="Sứ mệnh" as="p" className="ab-mv__text" o={{ multiline: true }} />
            </article>
            <article className="ab-mv__card is-vision" data-reveal style={{ ['--d' as string]: '100ms' }}>
              <Telescope className="ab-mv__bg" aria-hidden="true" />
              <X k="pillars.vision.eyebrow" d="Tầm nhìn" l="Nhãn cột" as="p" className="ab-mv__label" />
              <X k="vision.text" d={A.vision} l="Tầm nhìn" as="p" className="ab-mv__text" o={{ multiline: true }} />
            </article>
          </div>
          <X k="values.title" d="Sáu giá trị cốt lõi" l="Tiêu đề nhóm" as="p" className="ab-values__title" />
          <ol className="ab-values">
            {A.values.map((v, i) => {
              const Ico = VALUE_ICONS[i % VALUE_ICONS.length];
              return (
                <li key={v.title} data-reveal style={{ ['--d' as string]: `${i * 60}ms` }}>
                  <span className="ab-values__ico"><Ico strokeWidth={1.7} aria-hidden="true" /></span>
                  <X k={`values.${i}.title`} d={v.title} l="Tên giá trị" as="h3" />
                  <X k={`values.${i}.text`} d={v.text} l="Mô tả giá trị" as="p" o={{ multiline: true }} />
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ============ Trước & sau khi có DANAVA ============ */}
      <section className="ab-sec ab-shift" aria-labelledby="ab-shift">
        <div className="s-container">
          <div className="ab-head ab-head--center" data-reveal>
            <Eyebrow k="shift.eyebrow" d="Hiệu quả thực tế" />
            <Title k="shift.title" d="Khi vận hành *có DANAVA đồng hành.*" id="ab-shift" />
          </div>
          <div className="ab-ba" data-reveal>
            <div className="ab-ba__side is-before">
              <X k="shift.before" d="Trước" l="Nhãn" as="p" className="ab-ba__label" />
              <ul>{A.before.map((x, i) => <li key={x}><XIcon aria-hidden="true" /><X k={`shift.before.${i}`} d={x} l="Trước khi triển khai" /></li>)}</ul>
            </div>
            <span className="ab-ba__core" aria-hidden="true"><img src={coreSrc} alt="" width={56} height={56} /></span>
            <div className="ab-ba__side is-after">
              <X k="shift.after" d="Sau" l="Nhãn" as="p" className="ab-ba__label" />
              <ul>{A.after.map((x, i) => <li key={x} className={i === A.after.length - 1 ? 'is-big' : undefined}><Check aria-hidden="true" /><X k={`shift.after.${i}`} d={x} l="Sau khi triển khai" /></li>)}</ul>
            </div>
          </div>
          <ul className="ab-fix">
            {A.problems.map((p, i) => (
              <li key={p.problem} data-reveal style={{ ['--d' as string]: `${i * 70}ms` }}>
                <Link href={txt(data, `about.problems.${i}.href`, p.href)}>
                  <X k={`problems.${i}.problem`} d={p.problem} l="Bài toán" as="span" className="ab-fix__p" />
                  <ArrowRight className="ab-fix__arrow" aria-hidden="true" />
                  <X k={`problems.${i}.solution`} d={p.solution} l="Giải pháp" as="strong" className="ab-fix__s" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ============ Cam kết + pháp nhân ============ */}
      <section className="ab-sec ab-promise" id="nguyen-tac" aria-labelledby="ab-promise">
        <div className="s-container">
          <div className="ab-head" data-reveal>
            <X k="principles.eyebrow" d="Vì sao bạn có thể tin DANAVA" l="Dòng chữ nhỏ" as="p" className="ab-eyebrow" />
            <X k="principles.title" d="Bốn điều *chúng tôi luôn giữ.*" l="Tiêu đề" as="h2" className="ab-h2" id="ab-promise" o={{ rich: true }} />
          </div>
          <div className="ab-promise__grid">
            <ol className="ab-vows">
              {ab.principles.map((p, i) => {
                const Ico = PRINCIPLE_ICONS[p.key] ?? Object.values(PRINCIPLE_ICONS)[i % 4];
                return (
                  <li key={p.key} data-reveal style={{ ['--d' as string]: `${i * 70}ms` }}>
                    <span className="ab-vows__n">{String(i + 1).padStart(2, '0')}</span>
                    <Ico className="ab-vows__ico" strokeWidth={1.7} aria-hidden="true" />
                    <h3 {...cmsText(`block.about.principles.${i}.title`, 'Tên nguyên tắc')}>{p.title}</h3>
                    <p {...cmsText(`block.about.principles.${i}.text`, 'Mô tả nguyên tắc', { multiline: true })}>{p.text}</p>
                  </li>
                );
              })}
            </ol>
            {/* Giấy tờ pháp nhân: con dấu xoay */}
            <aside className="ab-cert" data-reveal aria-labelledby="ab-cert">
              <svg className="ab-cert__seal" viewBox="0 0 200 200" aria-hidden="true">
                <defs><path id="ab-seal-path" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" /></defs>
                <circle cx="100" cy="100" r="94" className="ab-cert__ring" />
                <circle cx="100" cy="100" r="56" className="ab-cert__ring" />
                <text><textPath href="#ab-seal-path" textLength="458" lengthAdjust="spacing">{seal.v}</textPath></text>
                <image href={coreSrc} x="68" y="68" width="64" height="64" />
              </svg>
              {/* Chữ con dấu: chỉ hiện khi đang chỉnh trực tiếp để sửa được (chữ chạy vòng SVG không gõ trực tiếp được) */}
              <p className="ab-cert__sealtext" {...seal.a}>{seal.v}</p>
              <X k="legal.title" d="Pháp nhân rõ ràng" l="Tiêu đề" as="h3" id="ab-cert" />
              <dl>
                {legal.map((row, i) => {
                  const [k, ...v] = row.split(': ');
                  return (
                    <div key={i}>
                      {v.length > 0 && <dt><X k={`legal.${i}.label`} d={k} l="Nhãn" /></dt>}
                      <dd><X k={`legal.${i}.value`} d={v.length ? v.join(': ') : row} l="Thông tin pháp nhân" /></dd>
                    </div>
                  );
                })}
              </dl>
              <div className="ab-net">
                <X k="network.title" d="Mạng lưới đồng hành" l="Tiêu đề" as="p" className="ab-net__title" />
                <ul>{A.network.map((n, i) => <li key={n.name} title={txt(data, `about.network.${i}.text`, n.text)}><X k={`network.${i}.name`} d={n.name} l="Tên" /></li>)}</ul>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* ============ Dấu ấn: ảnh kiểu polaroid ============ */}
      {ab.moments.length > 0 && (
        <section className="ab-sec ab-moments" aria-labelledby="ab-moments">
          <div className="s-container">
            <div className="ab-row" data-reveal>
              <div>
                <X k="moments.eyebrow" d="Dấu ấn" l="Dòng chữ nhỏ" as="p" className="ab-eyebrow" />
                <X k="moments.title" d="Những chương trình *DANAVA đã cùng thực hiện.*" l="Tiêu đề" as="h2" className="ab-h2" id="ab-moments" o={{ rich: true }} />
              </div>
              <Btn k="moments.link" d="Xem các chương trình sự kiện" href="/giai-phap/su-kien-truyen-thong/" l="Liên kết" className="ab-more" icon={<ArrowRight aria-hidden="true" />} />
            </div>
          </div>
          <div className="ab-film" tabIndex={0} aria-label="Ảnh các chương trình, cuộn ngang để xem thêm">
            {ab.moments.map((m, i) => (
              <figure key={m.src} style={{ ['--r' as string]: `${[-2.5, 1.8, -1.2, 2.4, -1.8, 1.2, -2.2][i % 7]}deg` }}>
                <Img k={`moments.${i}`} src={m.src} alt={m.title} l={`Ảnh ${i + 1}`} loading="lazy" decoding="async" width={800} height={600} />
                <figcaption {...cmsText(`block.about.moments.${i}.title`, 'Chú thích ảnh')}>{m.title}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* ============ Đội ngũ ============ */}
      {staff.length > 0 && (
        <section className="ab-sec ab-team" id="doi-ngu" aria-labelledby="ab-team">
          <div className="s-container">
            <div className="ab-row" data-reveal>
              <div>
                <X k="team.eyebrow" d="Đội ngũ" l="Dòng chữ nhỏ" as="p" className="ab-eyebrow" />
                <X k="team.title" d="Những người *cùng bạn phát triển.*" l="Tiêu đề" as="h2" className="ab-h2" id="ab-team" o={{ rich: true }} />
              </div>
              <Btn k="team.link" d="Xem toàn bộ đội ngũ" href="/doi-ngu/" l="Liên kết" className="ab-more" icon={<ArrowRight aria-hidden="true" />} />
            </div>
            <ul className="ab-crew">
              {staff.slice(0, 10).map((p, i) => {
                const photo = personPhoto(p), cut = personCutout(photo, p), role = shortRole(staffRole(data, p));
                return (
                  <li key={p.id} data-reveal style={{ ['--d' as string]: `${(i % 5) * 60}ms` }}>
                    <Link href={`/doi-ngu/${p.id}/`}>
                      <span className="ab-crew__media">
                        {photo ? <img {...cmsImage(`rec.staff.${p.id}`, 'Ảnh nhân sự', SC)} src={cut || photo} alt="" loading="lazy" decoding="async" style={cut ? undefined : cropStyle(p.crop)} className={cut ? 'is-cut' : ''} /> : <b>{getStaffInitials(p.name.replace(/^(dr|mr|ms|mrs)\.?\s+/i, ''))}</b>}
                      </span>
                      <strong {...cmsText(`rec.staff.${p.id}.name`, 'Họ tên', SC)}>{p.name}</strong>
                      <small title={role} {...cmsText(`rec.staff.${p.id}.role`, 'Chức danh', SC)}>{role}</small>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      <Testimonials items={testimonials} />

      {/* ============ Liên hệ ============ */}
      <section className="ab-sec ab-final" id="lien-he" aria-labelledby="ab-final">
        <div className="s-container">
          <div className="ab-final__card" data-reveal>
            <span className="ab-final__glow" aria-hidden="true" />
            <div className="ab-final__copy">
              <X k="final.eyebrow" d="Bắt đầu cùng DANAVA" l="Dòng chữ nhỏ" as="p" className="ab-eyebrow" />
              <h2 className="ab-h2" id="ab-final" {...cmsText('pages.ve-danava.ctaTitle', 'Tiêu đề kêu gọi')}>{rich(copy.ctaTitle)}</h2>
              <X k="final.lead" d="Kể cho chúng tôi bài toán của bạn. Chuyên viên DANAVA sẽ liên hệ lại để tư vấn giải pháp phù hợp, không ràng buộc." l="Câu dẫn" as="p" className="ab-final__lead" o={{ multiline: true }} />
              <div className="ab-cta">
                <Btn k="final.primary" d="Nhận tư vấn miễn phí" href="/lien-he/" l="Nút chính" className="ab-btn ab-btn--primary" icon={<ArrowRight aria-hidden="true" />} />
                <a className="ab-btn ab-btn--ghost" href={`tel:${phone}`}><Phone aria-hidden="true" /> <span {...cmsText('site.phone', 'Hotline', CO)}>{formatPhone(phone)}</span></a>
              </div>
            </div>
            <ul className="ab-office">
              <li><MapPin aria-hidden="true" /><span><X k="office.address-label" d="Văn phòng" l="Nhãn" as="b" /><a href={co.mapUrl} target="_blank" rel="noopener noreferrer"><span {...cmsText('block.company.address', 'Địa chỉ công ty', CO)}>{co.address}</span></a></span></li>
              <li><Clock aria-hidden="true" /><span><X k="office.hours-label" d="Giờ làm việc" l="Nhãn" as="b" /><span {...cmsText('block.company.hours', 'Giờ làm việc', CO)}>{co.hours}</span></span></li>
              <li><Phone aria-hidden="true" /><span><X k="office.hotline-label" d="Hotline" l="Nhãn" as="b" /><a href={`tel:${phone}`}><span {...cmsText('site.phone', 'Hotline', CO)}>{formatPhone(phone)}</span></a></span></li>
              <li><Mail aria-hidden="true" /><span><X k="office.email-label" d="Email" l="Nhãn" as="b" /><a href={`mailto:${email}`}><span {...cmsText('site.email', 'Email liên hệ', CO)}>{email}</span></a></span></li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}

