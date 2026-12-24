import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowDown, ArrowUpRight, CalendarCheck, Check, Clock, Mail, MapPin, MessageCircle, MonitorPlay, Phone, Sparkles, Tags, Timer } from 'lucide-react';
import '../site-webinar.css';
import '../site-media.css';
import '../site-webinar-event.css';
import { jsonLD, seo, siteURL } from '@/lib/seo';
import { getSiteContent } from '@/lib/database';
import { block } from '@/lib/blocks';
import { contactChannels } from '@/lib/contact-channels';
import { CONTACT, formatPhone } from '@/components/site/catalog';
import { WEBINAR_KIND, topicLabel, vnDate, vnDateParts, vnRange, webinarEventsLD } from '@/lib/webinar';
import { pickMainWebinar, webinarCards, webinarGate, webinarPage } from '@/lib/webinar-view';
import { webinarSerif } from '@/lib/webinar-font';
import { WebinarForm } from '@/components/site/webinar/WebinarForm';
import { VideoReel, type GalleryText } from '@/components/site/MediaGallery';
import { homePartners } from '@/lib/site-queries';
import { markOf } from '@/lib/partner-marks';
import { MEDIA_VIDEO_CATEGORIES, visibleMedia } from '@/lib/media-library';
import { Countdown } from '@/components/site/webinar/event/Countdown';

/**
 * /webinar/ — landing webinar kiểu sự kiện (cảm hứng Mainstage, thiết kế riêng DANAVA).
 * Nội dung lấy từ webinar chính trong Quản trị → Webinar & Workshop (tiêu đề, mô tả, chủ đề, nội dung, quyền lợi, diễn giả, FAQ, lịch buổi):
 * sửa ở đó là trang đổi theo. Chưa có dữ liệu → trạng thái "sẽ được cập nhật", không tự điền.
 * Dùng header/footer chung của website. Chân ảnh hero chỉ có dải logo chạy; giờ và đếm ngược buổi gần nhất nằm ngay dưới ảnh.
 * Đội ngũ: diễn giả trong Quản trị ở giữa; chỉ có một diễn giả thì hai bên là ô ẩn danh (người phụ thay đổi theo từng buổi).
 * Logo chạy: đối tác đã xác minh (homePartners). Video: nhóm "DANAVA" trong Hình ảnh & Video (không có thì lấy các video mới nhất), tự chạy không tiếng khi cuộn tới.
 */
export const dynamic = 'force-dynamic';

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

export async function generateMetadata() {
  const gate = await webinarGate();
  const cards = await webinarCards().catch(() => []);
  const main = pickMainWebinar(cards);
  const p = main ? await webinarPage(main.slug).catch(() => null) : null;
  const c = p?.webinar.content;
  return seo(
    c ? (c.seo.title || `${c.title} | Webinar DANAVA`) : 'Webinar DANAVA Solutions',
    c ? (c.seo.description || c.summary) : 'Webinar của DANAVA Solutions về công nghệ, marketing và vận hành cho doanh nghiệp.',
    '/webinar/', '/assets/webinar/hero-1280.webp', { noindex: !gate.enabled }
  );
}

export default async function Page() {
  const gate = await webinarGate();
  if (!gate.show) notFound();
  const [{ data }, cards] = await Promise.all([getSiteContent(), webinarCards()]);
  const mainCard = pickMainWebinar(cards);
  const main = mainCard ? await webinarPage(mainCard.slug) : null;
  const others = cards.filter(x => x.slug !== mainCard?.slug && x.status !== 'ended');
  const c = main?.webinar.content;
  const next = main?.sessions.find(s => s.open && s.left > 0) || main?.sessions.find(s => s.endsAt > Date.now()) || null;

  const [t1, t2] = splitTitle(c?.title || 'Webinar DANAVA Solutions');
  const topics = (c?.topics || []).map(topicLabel);
  const eyebrow = ['DANAVA ' + (c ? WEBINAR_KIND[c.kind as keyof typeof WEBINAR_KIND] || 'Webinar' : 'Webinar').toUpperCase(), ...topics.slice(0, 1).map(t => t.toUpperCase())].join(' · ');
  let acc = 0;
  const agenda = (c?.agenda || []).map(a => { const from = acc; acc += a.minutes; return { ...a, from, to: acc }; });
  const costFaq = c?.faq.find(f => /mất phí|chi phí|học phí|giá vé/i.test(f.q));
  const isFree = !!costFaq && /miễn phí/i.test(costFaq.a);
  const nd = next ? vnDateParts(next.startsAt) : null;
  const staffIds = new Map((data.staff || []).filter(p => p.visible).map(p => [p.name, p.id]));

  const partners = homePartners(data).filter(p => p.logo).map(p => ({ name: p.name, mark: markOf(p.logo!) }));
  const { videos } = visibleMedia(block(data, 'media'));
  const brandVideos = videos.filter(v => v.category === 'danava');
  const reelVideos = brandVideos.length ? brandVideos : videos;
  const reelLabel = brandVideos.length ? (MEDIA_VIDEO_CATEGORIES.find(x => x.value === 'danava')?.label || 'DANAVA') : 'Video mới nhất';
  const vText: GalleryText = {
    video: 'Video', photo: 'Ảnh', filterLabel: 'Chọn nội dung', photoCount: 'ảnh', more: 'Xem thêm', allPhotos: 'Tất cả ảnh', allVideos: 'Tất cả video',
    videoFilterLabel: 'Chọn nhóm video', openVideoGroup: 'Xem cả nhóm', moreVideos: 'Xem thêm video', play: 'Xem video', close: 'Đóng', prev: 'Trước', next: 'Sau',
    openOn: 'Mở trên', seeMore: 'Xem thêm', channel: 'Xem kênh YouTube DANAVA', videoTitle: '', videoLead: '', videoEmpty: ''
  };
  const co = block(data, 'company');
  const ch = contactChannels(data);
  const phone = data.phone || CONTACT.phone;
  const email = data.email || CONTACT.email;
  const ld = main && !gate.preview ? webinarEventsLD(main.webinar, main.sessions, siteURL, { name: 'DANAVA Solutions', url: siteURL }) : [];

  return (
    <main id="main" className={`wbx ${webinarSerif.variable}`}>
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
              <a className="wbx-btn wbx-btn--accent wbx-btn--lg" href="#dang-ky">Đăng ký tham gia <span aria-hidden="true">↗</span></a>
              <a className="wbx-btn wbx-btn--ghost wbx-btn--lg" href="#noi-dung">Khám phá nội dung <ArrowDown aria-hidden="true" /></a>
            </div>
          </div>
        </div>

        {partners.length > 0 && (
          <div className="wbx-hero__bottom">
            <div className="wbx-wrap wbx-logos" aria-label="Đối tác và khách hàng đồng hành cùng DANAVA">
              <p className="wbx-logos__t">Đồng hành với <b>hơn 100</b> thương hiệu</p>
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
                <span className="wbx-ticket__wd">{nd.weekday}</span>
                <b>{nd.day}</b>
                <span className="wbx-ticket__my">Tháng {nd.month} · {nd.year}</span>
              </>) : (<>
                <CalendarCheck aria-hidden="true" />
                <span className="wbx-ticket__my">Lịch sẽ được cập nhật</span>
              </>)}
            </div>
            <dl className="wbx-ticket__facts">
              <div><Clock aria-hidden="true" /><span><dt>Thời gian</dt><dd>{next ? <>{vnRange(next.startsAt, next.endsAt)} <small>(giờ VN)</small></> : 'Sẽ được cập nhật'}</dd></span></div>
              <div><MonitorPlay aria-hidden="true" /><span><dt>Hình thức</dt><dd>{c?.format || 'Sẽ được cập nhật'}</dd></span></div>
              <div><Tags aria-hidden="true" /><span><dt>Chủ đề</dt><dd>{topics.length ? topics.slice(0, 2).join(' · ') : 'Sẽ được cập nhật'}</dd></span></div>
              <div><Timer aria-hidden="true" /><span><dt>Thời lượng</dt><dd>{c?.durationMin ? `${c.durationMin} phút` : 'Sẽ được cập nhật'}</dd></span></div>
            </dl>
            <div className="wbx-ticket__count">
              <p className="wbx-label">{next ? 'Buổi gần nhất bắt đầu sau' : 'Lịch chương trình'}</p>
              {next ? <Countdown startsAt={next.startsAt} endsAt={next.endsAt} /> : <p className="wbx-count wbx-count--done">Lịch webinar sẽ được cập nhật</p>}
              <div className="wbx-ticket__act">
                {next && next.open && <span className="wbx-ticket__seat"><i aria-hidden="true" />{next.left > 0 ? `Còn ${next.left}/${next.capacity} suất` : 'Đủ suất · nhận danh sách chờ'}</span>}
                <a className="wbx-btn wbx-btn--accent" href="#dang-ky">Giữ chỗ <span aria-hidden="true">↗</span></a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TỔNG QUAN */}
      <section className="wbx-sec wbx-sec--light" id="tong-quan" aria-labelledby="wbx-ov-t">
        <div className="wbx-wrap wbx-split">
          <div>
            <p className="wbx-kicker">Tổng quan</p>
            <h2 id="wbx-ov-t" className="wbx-h2">Hiểu đúng bài toán.<br /><em>Chọn đúng cách làm.</em></h2>
          </div>
          <div>
            <p className="wbx-lead">Công nghệ chỉ tạo ra giá trị khi được đặt đúng vào nhu cầu thực tế. Webinar DANAVA kết nối góc nhìn chiến lược với cách triển khai cụ thể, giúp doanh nghiệp xây dựng hướng đi phù hợp với nguồn lực của mình.</p>
            <ol className="wbx-focus">
              {['Nhìn rõ bài toán của doanh nghiệp.', 'Tiếp cận giải pháp có thể ứng dụng.', 'Xây dựng bước triển khai tiếp theo.'].map((x, i) => <li key={x}><span>{mm(i + 1)}</span>{x}</li>)}
            </ol>
            {(c?.audience.length || 0) > 0 && (
              <div className="wbx-audience">
                <p className="wbx-label">Phù hợp với</p>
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
            <p className="wbx-kicker">Giá trị nhận được</p>
            <h2 id="wbx-val-t" className="wbx-h2">Kiến thức thực tiễn.<br /><em>Ứng dụng vào công việc.</em></h2>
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
            <p className="wbx-kicker">Nội dung chương trình</p>
            <h2 id="wbx-ag-t" className="wbx-h2">Từng phần,<br /><em>rõ mục tiêu.</em></h2>
            {agenda.length > 0 && <p className="wbx-lead">Tổng thời lượng {acc} phút{c?.format ? ` · ${c.format}` : ''}.</p>}
            {c?.thumb && <img className="wbx-agenda__img" src={c.thumb} alt={`Giao diện minh hoạ trong webinar ${c.title}`} loading="lazy" width={1280} height={800} />}
          </div>
          {agenda.length > 0 ? (
            <ol className="wbx-timeline">
              {agenda.map(a => (
                <li key={a.title}>
                  <span className="wbx-timeline__t">{mm(a.from)}–{mm(a.to)} phút</span>
                  <div><h3>{a.title}</h3><p>{a.minutes} phút</p></div>
                </li>
              ))}
            </ol>
          ) : <p className="wbx-empty">Nội dung chương trình sẽ được cập nhật.</p>}
        </div>
      </section>

      {/* ĐỘI NGŨ */}
      <section className="wbx-sec wbx-sec--light" id="dien-gia" aria-labelledby="wbx-sp-t">
        <div className="wbx-wrap">
          <p className="wbx-kicker">Đội ngũ</p>
          <h2 id="wbx-sp-t" className="wbx-h2">Gặp gỡ <em>người đồng hành.</em></h2>
          {(c?.speakers.length || 0) > 0 ? (
            <div className={`wbx-speakers${c!.speakers.length === 1 ? ' wbx-speakers--team' : ''}`}>
              {c!.speakers.map(s => {
                const id = staffIds.get(s.name);
                return (
                  <article key={s.name} className="wbx-speaker">
                    {s.image && (
                      <div className="wbx-speaker__photo">
                        <img className="wbx-speaker__img" src={s.image} alt={`Chân dung ${s.name}`} loading="lazy" width={750} height={900} />
                        <span className="wbx-speaker__badge"><Sparkles aria-hidden="true" />Diễn giả chính</span>
                      </div>
                    )}
                    <div className="wbx-speaker__txt">
                      <h3>{s.name}</h3>
                      <p className="wbx-speaker__role">{s.title}</p>
                      {s.bio.length > 0 && <ul className="wbx-speaker__bio">{s.bio.map(b => <li key={b}><Check aria-hidden="true" />{b}</li>)}</ul>}
                      {id && <Link className="wbx-link" href={`/doi-ngu/${id}/`}>Xem hồ sơ <ArrowUpRight aria-hidden="true" /></Link>}
                    </div>
                  </article>
                );
              })}
              {c!.speakers.length === 1 && [0, 1].map(i => (
                <article key={i} className="wbx-guest">
                  <div className="wbx-guest__card" aria-hidden="true">
                    <span className="wbx-guest__ring"><Sparkles /></span>
                    <span className="wbx-guest__soon">Sắp giới thiệu</span>
                  </div>
                  <h3>Người hỗ trợ</h3>
                  <p>Đội ngũ DANAVA · giới thiệu trong buổi webinar</p>
                </article>
              ))}
            </div>
          ) : <p className="wbx-empty">Thông tin diễn giả sẽ được cập nhật.</p>}
        </div>
      </section>

      {/* VIDEO: nhóm "DANAVA" của Hình ảnh & Video (sửa ở Quản trị → Website → Trang → Hình ảnh & Video) */}
      {reelVideos.length > 0 && (
        <section className="wbx-sec wbx-sec--white wbx-video" id="video" aria-labelledby="wbx-vd-t">
          <div className="wbx-wrap">
            <div className="wbx-video__head">
              <div>
                <p className="wbx-kicker">Video</p>
                <h2 id="wbx-vd-t" className="wbx-h2">Khoảnh khắc <em>cùng DANAVA.</em></h2>
              </div>
              <Link className="wbx-link" href="/hinh-anh-video/">Thư viện hình ảnh &amp; video <ArrowUpRight aria-hidden="true" /></Link>
            </div>
            <VideoReel group={{ id: 'wbx-reel', label: reelLabel, videos: reelVideos }} text={vText} autoPlay />
          </div>
        </section>
      )}

      {/* ĐĂNG KÝ */}
      <section className="wbx-sec wbx-sec--navy" id="dang-ky" aria-labelledby="wbx-reg-t">
        <div className="wbx-wrap wbx-reg">
          <div className="wbx-reg__aside">
            <p className="wbx-kicker">Đăng ký</p>
            <h2 id="wbx-reg-t" className="wbx-h2">Sẵn sàng cho <em>bước tiến tiếp theo?</em></h2>
            <p className="wbx-lead">Để lại thông tin để DANAVA cập nhật lịch chương trình và hướng dẫn tham gia.</p>
            <ol className="wbx-steps">
              <li><b>01</b><span>Chọn buổi phù hợp với lịch của bạn</span></li>
              <li><b>02</b><span>Điền thông tin liên hệ, có thể gửi trước câu hỏi</span></li>
              <li><b>03</b><span>Nhận email xác nhận và hướng dẫn tham gia</span></li>
            </ol>
            {c && (
              <div className="wbx-reg__card">
                <div className="wbx-reg__prog">
                  <span className="wbx-label">Chương trình</span>
                  <p>{c.title}</p>
                  {isFree && <span className="wbx-free">Miễn phí</span>}
                </div>
                {costFaq && !isFree && <p className="wbx-reg__cost"><span className="wbx-label">Chi phí</span>{costFaq.a}</p>}
                {costFaq && isFree && <p className="wbx-reg__note">{costFaq.a}</p>}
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
              ? <WebinarForm slug={main.webinar.slug} title={c.title} initial={main.sessions} cta="Gửi đăng ký ↗" variant="event" interests={c.agenda.map(a => a.title)} />
              : <p className="wbx-empty">Lịch webinar sẽ được cập nhật. Bạn có thể <Link href="/lien-he/">để lại liên hệ</Link> để DANAVA báo khi có lịch mới.</p>}
          </div>
        </div>
      </section>

      {/* CÁC WEBINAR KHÁC (quản trị tự tạo) */}
      {others.length > 0 && (
        <section className="wbx-sec wbx-sec--white" aria-labelledby="wbx-more-t">
          <div className="wbx-wrap">
            <p className="wbx-kicker">Chương trình khác</p>
            <h2 id="wbx-more-t" className="wbx-h2">Các buổi <em>webinar khác.</em></h2>
            <ul className="wbx-others">
              {others.map(o => (
                <li key={o.slug}>
                  <Link href={`/webinar/${o.slug}/`}>
                    <span className="wbx-others__t">{o.title}</span>
                    <span className="wbx-others__m">{o.next ? `${vnDate(o.next.startsAt)} · ${vnRange(o.next.startsAt, o.next.endsAt)}` : 'Lịch sẽ được cập nhật'}</span>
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
              <p className="wbx-kicker">Câu hỏi thường gặp</p>
              <h2 id="wbx-faq-t" className="wbx-h2">Bạn còn <em>băn khoăn?</em></h2>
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
            <p className="wbx-kicker">Liên hệ</p>
            <h2 id="wbx-ct-t" className="wbx-h2">Kết nối <em>cùng DANAVA.</em></h2>
            <p className="wbx-lead">Cần đổi lịch, hỏi thêm về chương trình hoặc muốn trao đổi riêng, hãy liên hệ đội ngũ DANAVA.</p>
          </div>
          <ul className="wbx-contact">
            <li><a href={ch.tel || `tel:${phone}`}><Phone aria-hidden="true" /><span><small>Hotline</small>{formatPhone(phone)}</span></a></li>
            <li><a href={`mailto:${email}`}><Mail aria-hidden="true" /><span><small>Email</small>{email}</span></a></li>
            {ch.zalo && <li><a href={ch.zalo} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" /><span><small>Zalo</small>Nhắn Zalo DANAVA</span></a></li>}
            {co.address && <li><a href={co.mapUrl} target="_blank" rel="noopener noreferrer"><MapPin aria-hidden="true" /><span><small>Địa chỉ</small>{co.address}</span></a></li>}
            <li><Link href="/lien-he/"><ArrowUpRight aria-hidden="true" /><span><small>Biểu mẫu</small>Gửi yêu cầu tư vấn</span></Link></li>
          </ul>
        </div>
      </section>

      {/* CTA CUỐI */}
      <section className="wbx-final" aria-labelledby="wbx-final-t">
        <div className="wbx-wrap">
          <h2 id="wbx-final-t" className="wbx-final__t">Cùng bạn <em>phát triển.</em></h2>
          <p className="wbx-lead">Kết nối kiến thức, công nghệ và hành động cùng DANAVA Solutions.</p>
          <a className="wbx-btn wbx-btn--accent wbx-btn--lg" href="#dang-ky">Đăng ký tham gia <span aria-hidden="true">↗</span></a>
        </div>
      </section>
    </main>
  );
}
