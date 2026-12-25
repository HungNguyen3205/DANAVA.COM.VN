import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowDown, ArrowUpRight, CalendarCheck, Check, Clock, Mail, MapPin, MessageCircle, MonitorPlay, Phone, Sparkles, Tags, Timer } from 'lucide-react';
import { jsonLD, seo, siteURL } from '@/lib/seo';
import { getSiteContent } from '@/lib/database';
import { block } from '@/lib/blocks';
import { contactChannels } from '@/lib/contact-channels';
import { CONTACT, formatPhone } from '@/components/site/catalog';
import { WEBINAR_KIND, topicLabel, vnDate, vnDateParts, vnRange, webinarEventsLD } from '@/lib/webinar';
import { pickMainWebinar, webinarCards, webinarGate, webinarPage } from '@/lib/webinar-view';
import { webinarSans } from '@/lib/webinar-font';
import { WEBINAR_TEXT, fill, webinarFormText, webinarText, type WebinarTextKey } from '@/lib/webinar-text';
import { ct } from '@/components/site/cms';
import { rich } from '@/components/site/rich';
import type { ReactNode } from 'react';
import { WebinarForm } from '@/components/site/webinar/WebinarForm';
import { VideoCarousel, type GalleryText } from '@/components/site/MediaGallery';
import { homePartners } from '@/lib/site-queries';
import { markOf } from '@/lib/partner-marks';
import { visibleMedia } from '@/lib/media-library';
import { Countdown } from '@/components/site/webinar/event/Countdown';
import { WebinarAnnaCta } from '@/components/site/webinar/event/AnnaCta';
import { BookFloat } from '@/components/site/webinar/event/BookFloat';
import { WebinarShare } from '@/components/site/webinar/WebinarShare';

/**
 * /webinar/ — landing webinar kiểu sự kiện (cảm hứng Mainstage, thiết kế riêng DANAVA).
 * Nội dung lấy từ webinar chính trong Quản trị → Webinar & Workshop (tiêu đề, mô tả, chủ đề, nội dung, quyền lợi, diễn giả, FAQ, lịch buổi):
 * sửa ở đó là trang đổi theo. Chưa có dữ liệu → trạng thái "sẽ được cập nhật", không tự điền.
 * Dùng header/footer chung của website. Chân ảnh hero chỉ có dải logo chạy; giờ và đếm ngược buổi gần nhất nằm ngay dưới ảnh.
 * Đội ngũ: diễn giả trong Quản trị ở giữa; chỉ có một diễn giả thì hai bên là ô ẩn danh (người phụ thay đổi theo từng buổi).
 * Logo chạy và video: admin chọn trong Nội dung webinar → "Logo & video trên trang". Chưa chọn: logo = đối tác đã xác minh (homePartners), video = nhóm "DANAVA" trong Hình ảnh & Video (không có thì các video mới nhất).
 * Chữ cố định (tiêu đề mục, nút, nhãn, form): lib/webinar-text.ts — sửa trực tiếp ở admin → Chỉnh sửa website → Webinar, dịch EN/JA như chữ txt.* khác.
 * Font toàn trang: Roboto (lib/webinar-font.ts).
 * Dùng chung cho /webinar/ và link riêng của webinar chính (/webinar/<đường-dẫn>/, app/(site)/webinar/[slug]/page.tsx);
 * trang gọi phải tự nạp CSS: site-webinar.css, site-media.css, site-webinar-event.css.
 */

const HERO = { w: 7680, h: 4320, sizes: [768, 1280, 1920, 2560, 3840] };
const srcset = (ext: string) => HERO.sizes.map(w => `/assets/webinar/hero-${w}.${ext} ${w}w`).join(', ');

/** "Vận hành phòng tập thông minh cùng DANAVA Studio" → ["Vận hành phòng tập thông minh", "cùng DANAVA Studio"]: dòng sau in nghiêng serif */
function splitTitle(t: string): [string, string] {
  const i = t.lastIndexOf(' cùng ');
  if (i > 0) return [t.slice(0, i), t.slice(i + 1)];
  const w = t.split(' ');
  if (w.length < 4) return [t, ''];
  const k = Math.ceil(w.length * 0.6);
  return [w.slice(0, k).join(' '), w.slice(k).join(' ')];
}

const mm = (n: number) => String(n).padStart(2, '0');

/** Tiêu đề soạn trong admin: xuống dòng = <br>, *chữ* = phần nhấn mạnh */
function lines(v: string): ReactNode {
  return v.split('\n').map((x, i) => <span key={i}>{i > 0 && <br />}{rich(x)}</span>);
}

/** Thẻ SEO / chia sẻ của trang sự kiện: tiêu đề, mô tả, ảnh lấy từ tab "SEO & chia sẻ" của webinar chính (trống: tiêu đề, mô tả ngắn, ảnh đầu trang). */
export async function webinarEventMetadata() {
  const gate = await webinarGate();
  const cards = await webinarCards().catch(() => []);
  const main = pickMainWebinar(cards);
  const p = main ? await webinarPage(main.slug).catch(() => null) : null;
  const c = p?.webinar.content;
  return seo(
    c ? (c.seo.title || `${c.title} | Webinar DANAVA`) : WEBINAR_TEXT['hero.default-title'][0],
    c ? (c.seo.description || c.summary) : 'Webinar của DANAVA Solutions về công nghệ, marketing và vận hành cho doanh nghiệp.',
    '/webinar/', c?.seo.image || '/assets/webinar/hero-1280.webp', { noindex: !gate.enabled }
  );
}

export async function WebinarEventPage() {
  const gate = await webinarGate();
  if (!gate.show) notFound();
  const [{ data }, cards] = await Promise.all([getSiteContent(), webinarCards()]);
  const mainCard = pickMainWebinar(cards);
  const main = mainCard ? await webinarPage(mainCard.slug) : null;
  const others = cards.filter(x => x.slug !== mainCard?.slug && x.status !== 'ended');
  const c = main?.webinar.content;
  const next = main?.sessions.find(s => s.open && s.left > 0) || main?.sessions.find(s => s.endsAt > Date.now()) || null;
  /** W = chữ đang hiển thị; T = chữ + thuộc tính vùng chỉnh trực tiếp (chỉ cho chữ không có {số} điền vào) */
  const W = (k: WebinarTextKey) => webinarText(data, k);
  const T = (k: WebinarTextKey, o: { rich?: boolean; multiline?: boolean } = {}) => ct(data, `webinar.${k}`, WEBINAR_TEXT[k][0], WEBINAR_TEXT[k][1], o);
  const H = (k: WebinarTextKey) => { const x = T(k, { rich: true, multiline: true }); return { a: x.a, n: lines(x.v) }; };

  const [t1, t2] = splitTitle(c?.title || W('hero.default-title'));
  const topics = (c?.topics || []).map(topicLabel);
  const eyebrow = ['DANAVA ' + (c ? WEBINAR_KIND[c.kind as keyof typeof WEBINAR_KIND] || 'Webinar' : 'Webinar').toUpperCase(), ...topics.slice(0, 1).map(t => t.toUpperCase())].join(' · ');
  let acc = 0;
  const agenda = (c?.agenda || []).map(a => { const from = acc; acc += a.minutes; return { ...a, from, to: acc }; });
  const costFaq = c?.faq.find(f => /mất phí|chi phí|học phí|giá vé/i.test(f.q));
  const isFree = !!costFaq && /miễn phí/i.test(costFaq.a);
  const nd = next ? vnDateParts(next.startsAt) : null;
  const staffIds = new Map((data.staff || []).filter(p => p.visible).map(p => [p.name, p.id]));

  // Logo và video: admin chọn trong Nội dung webinar (theo thứ tự đã chọn); chưa chọn thì tự lấy như trước. Tắt "Hiện logo khách hàng" là ẩn dải logo.
  const allPartners = homePartners(data).filter(p => p.logo);
  const byName = new Map(allPartners.map(p => [p.name.trim().toLowerCase(), p]));
  const pickedPartners = (c?.logos || []).flatMap(n => byName.get(n.trim().toLowerCase()) || []);
  // Logo riêng của webinar (tải lên trong tab Logo & video) hiện sau các logo đối tác
  const custom = (c?.customLogos || []).map(x => ({ name: x.name, logo: x.logo }));
  const partners = (c && !c.showClients ? [] : [...(c?.logos.length ? pickedPartners : custom.length ? [] : allPartners), ...custom]).map(p => ({ name: p.name, mark: markOf(p.logo!) }));
  const media = block(data, 'media');
  const { videos } = visibleMedia(media);
  // Video thêm riêng cho webinar (link / file tải lên không có trong Hình ảnh & Video): dựng cùng kiểu dữ liệu với thư viện
  const outside = (c?.videos || []).filter(u => !videos.some(v => v.url.trim() === u.trim()));
  const extra = outside.length ? visibleMedia({ ...media, photos: [], videos: outside.map(url => ({ title: '', place: '', url, cover: '', link: '', visible: true })) }).videos : [];
  const byUrl = new Map([...videos, ...extra].map(v => [v.url.trim(), v]));
  const pickedVideos = (c?.videos || []).flatMap(u => byUrl.get(u.trim()) || []);
  const brandVideos = videos.filter(v => v.category === 'danava');
  const reelVideos = c?.videos.length ? pickedVideos : brandVideos.length ? brandVideos : videos;
  const vText: GalleryText = {
    video: 'Video', photo: 'Ảnh', filterLabel: 'Chọn nội dung', photoCount: 'ảnh', more: W('video.more'), allPhotos: 'Tất cả ảnh', allVideos: 'Tất cả video',
    videoFilterLabel: 'Chọn nhóm video', openVideoGroup: 'Xem cả nhóm', moreVideos: W('video.more'), play: W('video.play'), close: W('video.close'), prev: W('video.prev'), next: W('video.next'),
    openOn: W('video.open-on'), seeMore: W('video.more'), channel: 'Xem kênh YouTube DANAVA', videoTitle: '', videoLead: '', videoEmpty: ''
  };
  const tbd = T('next.tbd');
  const countText = { days: W('count.days'), hours: W('count.hours'), minutes: W('count.minutes'), seconds: W('count.seconds'), live: W('count.live'), ended: W('count.ended') };
  const wd = nd ? txtWeekday(W, nd.dow, nd.weekday) : '';
  const co = block(data, 'company');
  const ch = contactChannels(data);
  const phone = data.phone || CONTACT.phone;
  const email = data.email || CONTACT.email;
  const ld = main && !gate.preview ? webinarEventsLD(main.webinar, main.sessions, siteURL, { name: 'DANAVA Solutions', url: siteURL }) : [];

  return (
    <main id="main" className={`wbx ${webinarSans.variable}`}>
      {ld.map((x, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLD(x) }} />)}
      {gate.preview && <p className="wbx-preview" role="status">Đang xem trước: mục Webinar đang TẮT, khách chưa thấy trang này.</p>}
      {/* HERO: một ảnh thật phủ rộng, chữ ở khoảng trống bên trái */}
      <section className="wbx-hero" aria-labelledby="wbx-title">
        <picture className="wbx-hero__media">
          <source type="image/avif" srcSet={srcset('avif')} sizes="100vw" />
          <source type="image/webp" srcSet={srcset('webp')} sizes="100vw" />
          <img src="/assets/webinar/hero-1920.webp" alt="Người hướng dẫn cùng nhóm học viên thực hành trên máy tính trong một buổi workshop" width={HERO.w} height={HERO.h} fetchPriority="high" decoding="async" />
        </picture>
        <div className="wbx-wrap wbx-hero__inner">
          <div className="wbx-hero__copy">
            <p className="wbx-eyebrow">{eyebrow}</p>
            <h1 id="wbx-title" className="wbx-h1">{t1}{t2 && <><br /><em>{t2}</em></>}</h1>
            {c?.summary && <p className="wbx-hero__lead">{c.summary}</p>}
            <div className="wbx-cta">
              <a className="wbx-btn wbx-btn--accent wbx-btn--lg" href="#dang-ky"><span {...T('hero.register').a}>{T('hero.register').v}</span> <span aria-hidden="true">↗</span></a>
              <a className="wbx-btn wbx-btn--ghost wbx-btn--lg" href="#noi-dung"><span {...T('hero.explore').a}>{T('hero.explore').v}</span> <ArrowDown aria-hidden="true" /></a>
            </div>
            {main && !gate.preview && <WebinarShare url={`${siteURL}/webinar/${main.webinar.slug}/`} title={c?.seo.title || c?.title || ''} text={{ label: W('share.label'), copy: W('share.copy'), copied: W('share.copied'), more: W('share.more') }} />}
          </div>
        </div>

        {partners.length > 0 && (
          <div className="wbx-hero__bottom">
            <div className="wbx-wrap wbx-logos" aria-label="Đối tác và khách hàng đồng hành cùng DANAVA">
              <p className="wbx-logos__t" {...T('logos.title', { rich: true }).a}>{rich(T('logos.title', { rich: true }).v)}</p>
              <div className="wbx-logos__track">
                {[0, 1].map(k => (
                  <ul key={k} aria-hidden={k === 1 || undefined}>
                    {partners.map(p => (
                      <li key={p.name}>
                        <img src={p.mark.src} alt="" width={40} height={40} loading="lazy" decoding="async" className={p.mark.fill ? 'is-fill' : ''} />
                        <span>{p.name}</span>
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Thông tin buổi gần nhất + đếm ngược: thẻ kiểu vé sự kiện */}
      <section className="wbx-next" aria-label="Buổi webinar gần nhất">
        <div className="wbx-wrap">
          <div className="wbx-ticket">
            <div className="wbx-ticket__date">
              {nd ? (<>
                <span className="wbx-ticket__wd">{wd}</span>
                <b>{nd.day}</b>
                <span className="wbx-ticket__my">{fill(W('next.month'), { month: nd.month, year: nd.year })}</span>
              </>) : (<>
                <CalendarCheck aria-hidden="true" />
                <span className="wbx-ticket__my" {...T('next.no-date').a}>{T('next.no-date').v}</span>
              </>)}
            </div>
            <dl className="wbx-ticket__facts">
              <div><Clock aria-hidden="true" /><span><dt {...T('next.time').a}>{T('next.time').v}</dt><dd>{next ? <>{vnRange(next.startsAt, next.endsAt)} <small {...T('next.vn-time').a}>{T('next.vn-time').v}</small></> : tbd.v}</dd></span></div>
              <div><MonitorPlay aria-hidden="true" /><span><dt {...T('next.format').a}>{T('next.format').v}</dt><dd>{c?.format || tbd.v}</dd></span></div>
              <div><Tags aria-hidden="true" /><span><dt {...T('next.topic').a}>{T('next.topic').v}</dt><dd>{topics.length ? topics.slice(0, 2).join(' · ') : tbd.v}</dd></span></div>
              <div><Timer aria-hidden="true" /><span><dt {...T('next.duration').a}>{T('next.duration').v}</dt><dd>{c?.durationMin ? fill(W('next.minutes'), { n: c.durationMin }) : tbd.v}</dd></span></div>
            </dl>
            <div className="wbx-ticket__count">
              <p className="wbx-label" {...T(next ? 'next.starts-in' : 'next.schedule').a}>{T(next ? 'next.starts-in' : 'next.schedule').v}</p>
              {next ? <Countdown startsAt={next.startsAt} endsAt={next.endsAt} text={countText} /> : <p className="wbx-count wbx-count--done" {...T('next.schedule-tbd').a}>{T('next.schedule-tbd').v}</p>}
              <div className="wbx-ticket__act">
                {next && next.open && <span className="wbx-ticket__seat"><i aria-hidden="true" />{next.left > 0 ? fill(W('next.seats'), { left: next.left, total: next.capacity }) : W('next.full')}</span>}
                <a className="wbx-btn wbx-btn--accent" href="#dang-ky"><span {...T('next.hold').a}>{T('next.hold').v}</span> <span aria-hidden="true">↗</span></a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TỔNG QUAN */}
      <section className="wbx-sec wbx-sec--light" id="tong-quan" aria-labelledby="wbx-ov-t">
        <div className="wbx-wrap wbx-split">
          <div>
            <p className="wbx-kicker" {...T('overview.kicker').a}>{T('overview.kicker').v}</p>
            <h2 id="wbx-ov-t" className="wbx-h2" {...H('overview.title').a}>{H('overview.title').n}</h2>
          </div>
          <div>
            <p className="wbx-lead" {...T('overview.lead', { multiline: true }).a}>{T('overview.lead', { multiline: true }).v}</p>
            <ol className="wbx-focus">
              {(['overview.focus-1', 'overview.focus-2', 'overview.focus-3'] as const).map((k, i) => <li key={k}><span>{mm(i + 1)}</span><span {...T(k).a}>{T(k).v}</span></li>)}
            </ol>
            {(c?.audience.length || 0) > 0 && (
              <div className="wbx-audience">
                <p className="wbx-label" {...T('overview.audience').a}>{T('overview.audience').v}</p>
                <ul>{c!.audience.map(a => <li key={a}>{a}</li>)}</ul>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* GIÁ TRỊ NHẬN ĐƯỢC */}
      {(c?.benefits.length || 0) > 0 && (
        <section className="wbx-sec wbx-sec--white" aria-labelledby="wbx-val-t">
          <div className="wbx-wrap">
            <p className="wbx-kicker" {...T('values.kicker').a}>{T('values.kicker').v}</p>
            <h2 id="wbx-val-t" className="wbx-h2" {...H('values.title').a}>{H('values.title').n}</h2>
            <ol className="wbx-values">
              {c!.benefits.map((b, i) => <li key={b}><span className="wbx-values__n">{mm(i + 1)}</span><p>{b}</p></li>)}
            </ol>
          </div>
        </section>
      )}

      {/* NỘI DUNG / LỊCH TRÌNH */}
      <section className="wbx-sec wbx-sec--dark" id="noi-dung" aria-labelledby="wbx-ag-t">
        <div className="wbx-wrap wbx-agenda">
          <div className="wbx-agenda__aside">
            <p className="wbx-kicker" {...T('agenda.kicker').a}>{T('agenda.kicker').v}</p>
            <h2 id="wbx-ag-t" className="wbx-h2" {...H('agenda.title').a}>{H('agenda.title').n}</h2>
            {agenda.length > 0 && <p className="wbx-lead">{fill(W('agenda.total'), { n: acc })}{c?.format ? ` · ${c.format}` : ''}.</p>}
            {c?.thumb && <img className="wbx-agenda__img" src={c.thumb} alt={`Giao diện minh hoạ trong webinar ${c.title}`} loading="lazy" width={1280} height={800} />}
          </div>
          {agenda.length > 0 ? (
            <ol className="wbx-timeline">
              {agenda.map(a => (
                <li key={a.title}>
                  <span className="wbx-timeline__t">{fill(W('agenda.range'), { from: mm(a.from), to: mm(a.to) })}</span>
                  <div><h3>{a.title}</h3><p>{fill(W('next.minutes'), { n: a.minutes })}</p></div>
                </li>
              ))}
            </ol>
          ) : <p className="wbx-empty" {...T('agenda.empty').a}>{T('agenda.empty').v}</p>}
        </div>
      </section>

      {/* ĐỘI NGŨ */}
      <section className="wbx-sec wbx-sec--light" id="dien-gia" aria-labelledby="wbx-sp-t">
        <div className="wbx-wrap">
          <p className="wbx-kicker" {...T('team.kicker').a}>{T('team.kicker').v}</p>
          <h2 id="wbx-sp-t" className="wbx-h2" {...H('team.title').a}>{H('team.title').n}</h2>
          {(c?.speakers.length || 0) > 0 ? (
            <div className={`wbx-speakers${c!.speakers.length === 1 ? ' wbx-speakers--team' : ''}`}>
              {c!.speakers.map(s => {
                const id = staffIds.get(s.name);
                return (
                  <article key={s.name} className="wbx-speaker">
                    {s.image && (
                      <div className="wbx-speaker__photo">
                        <img className="wbx-speaker__img" src={s.image} alt={`Chân dung ${s.name}`} loading="lazy" width={750} height={900} />
                        <span className="wbx-speaker__badge"><Sparkles aria-hidden="true" /><span {...T('team.badge').a}>{T('team.badge').v}</span></span>
                      </div>
                    )}
                    <div className="wbx-speaker__txt">
                      <h3>{s.name}</h3>
                      <p className="wbx-speaker__role">{s.title}</p>
                      {s.bio.length > 0 && <ul className="wbx-speaker__bio">{s.bio.map(b => <li key={b}><Check aria-hidden="true" />{b}</li>)}</ul>}
                      {id && <Link className="wbx-link" href={`/doi-ngu/${id}/`}><span {...T('team.profile').a}>{T('team.profile').v}</span> <ArrowUpRight aria-hidden="true" /></Link>}
                    </div>
                  </article>
                );
              })}
              {c!.speakers.length === 1 && [0, 1].map(i => (
                <article key={i} className="wbx-guest">
                  <div className="wbx-guest__card" aria-hidden="true">
                    <span className="wbx-guest__ring"><Sparkles /></span>
                    <span className="wbx-guest__soon">{W('team.soon')}</span>
                  </div>
                  <h3 {...T('team.guest').a}>{T('team.guest').v}</h3>
                  <p {...T('team.guest-note').a}>{T('team.guest-note').v}</p>
                </article>
              ))}
            </div>
          ) : <p className="wbx-empty" {...T('team.empty').a}>{T('team.empty').v}</p>}
        </div>
      </section>

      {/* VIDEO: nhóm "DANAVA" của Hình ảnh & Video (sửa ở Quản trị → Website → Trang → Hình ảnh & Video); băng chuyền thẻ dọc chỉ có video */}
      {reelVideos.length > 0 && (
        <section className="wbx-sec wbx-sec--white wbx-video" id="video" aria-labelledby="wbx-vd-t">
          <div className="wbx-wrap">
            <VideoCarousel videos={reelVideos} text={vText}>
              <p className="wbx-kicker" {...T('video.kicker').a}>{T('video.kicker').v}</p>
              <h2 id="wbx-vd-t" className="wbx-h2" {...H('video.title').a}>{H('video.title').n}</h2>
            </VideoCarousel>
          </div>
        </section>
      )}

      {/* ĐĂNG KÝ */}
      <section className="wbx-sec wbx-sec--navy" id="dang-ky" aria-labelledby="wbx-reg-t">
        <div className="wbx-wrap wbx-reg">
          <div className="wbx-reg__aside">
            <p className="wbx-kicker" {...T('reg.kicker').a}>{T('reg.kicker').v}</p>
            <h2 id="wbx-reg-t" className="wbx-h2" {...H('reg.title').a}>{H('reg.title').n}</h2>
            <p className="wbx-lead" {...T('reg.lead', { multiline: true }).a}>{T('reg.lead', { multiline: true }).v}</p>
            <ol className="wbx-steps">
              {(['reg.step-1', 'reg.step-2', 'reg.step-3'] as const).map((k, i) => <li key={k}><b>{mm(i + 1)}</b><span {...T(k).a}>{T(k).v}</span></li>)}
            </ol>
            {c && (
              <div className="wbx-reg__card">
                <div className="wbx-reg__prog">
                  <span className="wbx-label" {...T('reg.program').a}>{T('reg.program').v}</span>
                  <p>{c.title}</p>
                  {isFree && <span className="wbx-free" {...T('reg.free').a}>{T('reg.free').v}</span>}
                </div>
                {costFaq && !isFree && <p className="wbx-reg__cost"><span className="wbx-label" {...T('reg.cost').a}>{T('reg.cost').v}</span>{costFaq.a}</p>}
                {c.benefits.length > 0 && (
                  <ul className="wbx-reg__benefits" aria-label="Quyền lợi">
                    {c.benefits.slice(0, 4).map(b => <li key={b}><Check aria-hidden="true" />{b}</li>)}
                  </ul>
                )}
              </div>
            )}
          </div>
          <div className="wbx-reg__form">
            {main && c
              ? <WebinarForm slug={main.webinar.slug} title={c.title} initial={main.sessions} cta={W('reg.submit')} variant="event" interests={c.agenda.map(a => a.title)} text={webinarFormText(data)} />
              : <p className="wbx-empty"><span {...T('reg.empty', { multiline: true }).a}>{T('reg.empty', { multiline: true }).v}</span> <Link href="/lien-he/">{W('contact.form-text')}</Link></p>}
          </div>
        </div>
      </section>

      {/* CÁC WEBINAR KHÁC (quản trị tự tạo) */}
      {others.length > 0 && (
        <section className="wbx-sec wbx-sec--white" aria-labelledby="wbx-more-t">
          <div className="wbx-wrap">
            <p className="wbx-kicker" {...T('others.kicker').a}>{T('others.kicker').v}</p>
            <h2 id="wbx-more-t" className="wbx-h2" {...H('others.title').a}>{H('others.title').n}</h2>
            <ul className="wbx-others">
              {others.map(o => (
                <li key={o.slug}>
                  <Link href={`/webinar/${o.slug}/`}>
                    <span className="wbx-others__t">{o.title}</span>
                    <span className="wbx-others__m">{o.next ? `${vnDate(o.next.startsAt)} · ${vnRange(o.next.startsAt, o.next.endsAt)}` : W('next.no-date')}</span>
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* FAQ */}
      {(c?.faq.length || 0) > 0 && (
        <section className="wbx-sec wbx-sec--light" id="hoi-dap" aria-labelledby="wbx-faq-t">
          <div className="wbx-wrap wbx-split">
            <div>
              <p className="wbx-kicker" {...T('faq.kicker').a}>{T('faq.kicker').v}</p>
              <h2 id="wbx-faq-t" className="wbx-h2" {...H('faq.title').a}>{H('faq.title').n}</h2>
            </div>
            <div className="wbx-faq">
              {c!.faq.map(f => (
                <details key={f.q}>
                  <summary><span>{f.q}</span><i aria-hidden="true" /></summary>
                  <div className="wbx-faq__a"><p>{f.a}</p></div>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* LIÊN HỆ */}
      <section className="wbx-sec wbx-sec--white" id="lien-he" aria-labelledby="wbx-ct-t">
        <div className="wbx-wrap wbx-split">
          <div>
            <p className="wbx-kicker" {...T('contact.kicker').a}>{T('contact.kicker').v}</p>
            <h2 id="wbx-ct-t" className="wbx-h2" {...H('contact.title').a}>{H('contact.title').n}</h2>
            <p className="wbx-lead" {...T('contact.lead', { multiline: true }).a}>{T('contact.lead', { multiline: true }).v}</p>
          </div>
          <ul className="wbx-contact">
            <li><a href={ch.tel || `tel:${phone}`}><Phone aria-hidden="true" /><span><small {...T('contact.hotline').a}>{T('contact.hotline').v}</small>{formatPhone(phone)}</span></a></li>
            <li><a href={`mailto:${email}`}><Mail aria-hidden="true" /><span><small {...T('contact.email').a}>{T('contact.email').v}</small>{email}</span></a></li>
            {ch.zalo && <li><a href={ch.zalo} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" /><span><small {...T('contact.zalo').a}>{T('contact.zalo').v}</small><span {...T('contact.zalo-text').a}>{T('contact.zalo-text').v}</span></span></a></li>}
            {co.address && <li><a href={co.mapUrl} target="_blank" rel="noopener noreferrer"><MapPin aria-hidden="true" /><span><small {...T('contact.address').a}>{T('contact.address').v}</small>{co.address}</span></a></li>}
            <li><Link href="/lien-he/"><ArrowUpRight aria-hidden="true" /><span><small {...T('contact.form').a}>{T('contact.form').v}</small><span {...T('contact.form-text').a}>{T('contact.form-text').v}</span></span></Link></li>
          </ul>
        </div>
      </section>

      {/* Nút nổi "Đặt chỗ ngay": buổi gần nhất + số suất thật */}
      <BookFloat title={T('float.title')} sub={nd && next ? fill(W(next.left > 0 ? 'float.next' : 'float.waitlist'), { weekday: wd, day: nd.day, month: nd.month, left: next.left }) : W('float.none')} />

      {/* CTA CUỐI: có ANNA (bé Mây, ô hỏi, câu hỏi gợi ý) + nút đăng ký; ANNA tắt thì chỉ còn nút đăng ký */}
      <section className="wbx-final" aria-labelledby="wbx-final-t">
        <div className="wbx-wrap">
          <WebinarAnnaCta
            head={<h2 id="wbx-final-t" className="wbx-final__t" {...H('final.title').a}>{H('final.title').n}</h2>}
            lead={<p className="wbx-lead" {...T('final.lead', { multiline: true }).a}>{T('final.lead', { multiline: true }).v}</p>}
            annaLead={<p className="wbx-lead" {...T('final.anna-lead', { multiline: true }).a}>{T('final.anna-lead', { multiline: true }).v}</p>}
            kicker={T('final.anna-kicker')}
            placeholder={W('final.anna-placeholder')}
            inputLabel={W('final.anna-input')}
            askLabel={T('final.anna-ask')}
            chips={(['final.anna-chip-1', 'final.anna-chip-2', 'final.anna-chip-3'] as const).map(k => T(k)).filter(x => x.v.trim())}
            register={<a className="wbx-btn wbx-btn--accent wbx-btn--lg" href="#dang-ky"><span {...T('final.register').a}>{T('final.register').v}</span> <span aria-hidden="true">↗</span></a>}
          />
        </div>
      </section>
    </main>
  );
}

/** Thứ trong tuần theo khóa weekday.<0–6> (sửa / dịch được); không có thì dùng chữ tiếng Việt gốc */
function txtWeekday(W: (k: WebinarTextKey) => string, dow: number, fallback: string) {
  const k = `weekday.${dow}` as WebinarTextKey;
  return k in WEBINAR_TEXT ? W(k) : fallback;
}
