/** Website "Sương Đồi Retreat" — khu nghỉ dưỡng đồi thông Đà Lạt: trang chủ, giới thiệu, phòng nghỉ, tin tức, liên hệ. */
import Link from 'next/link';
import { Countdown, DemoForm, DemoFx } from '../../fx';
import { Blossom, Ic, Logo, Scene } from './art';

export const href = (p: string) => `/demo/web-khach-san/${p ? p + '/' : ''}`;
const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });

const NAV = [['', 'Trang chủ'], ['gioi-thieu', 'Giới thiệu'], ['dich-vu', 'Phòng nghỉ'], ['tin-tuc', 'Tin tức'], ['lien-he', 'Liên hệ']];

export const ROOMS = [
  { n: 'Phòng Sương Mai', t: 'dawn', k: 'Phòng đôi', s: '32 m²', g: '2 khách', v: 'Hướng đồi thông', p: '2.450.000', tag: 'Được yêu thích' },
  { n: 'Villa Đồi Thông', t: 'pine', k: 'Villa', s: '86 m²', g: '4 khách', v: 'Vườn riêng, lò sưởi', p: '6.900.000', tag: 'Lò sưởi củi' },
  { n: 'Suite Hồ Tuyền', t: 'lake', k: 'Suite', s: '58 m²', g: '2 khách', v: 'Ban công nhìn hồ', p: '4.200.000', tag: 'View hồ' },
  { n: 'Bungalow Ngắm Sao', t: 'night', k: 'Bungalow', s: '40 m²', g: '2 khách', v: 'Trần kính ngắm sao', p: '3.800.000', tag: 'Mới 2026' },
  { n: 'Phòng Hoàng Hôn', t: 'dusk', k: 'Phòng đôi', s: '30 m²', g: '2 khách', v: 'Hướng tây, bồn tắm gỗ', p: '2.200.000', tag: '' },
  { n: 'Villa Mai Anh Đào', t: 'rose', k: 'Villa', s: '120 m²', g: '6 khách', v: 'Hồ bơi nước ấm riêng', p: '9.500.000', tag: 'Gia đình' }
] as const;

export function SiteShell({ page, children }: { page: string; children: React.ReactNode }) {
  return (
    <main className="ws02 ws02--site">
      <DemoFx />
      <header className="ws02-head">
        <Link href={href('')} aria-label="Sương Đồi Retreat"><Logo /></Link>
        <nav aria-label="Điều hướng chính">
          {NAV.map(([p, l]) => <Link key={p} href={href(p)} aria-current={p === page ? 'page' : undefined}>{l}</Link>)}
        </nav>
        <div className="ws02-head__cta">
          <span className="ws02-head__tel"><Ic n="phone" /> 0263 3 822 888</span>
          <Link href={href('dich-vu')} className="ws02-btn ws02-btn--sm">Đặt phòng</Link>
        </div>
      </header>
      {children}
      <footer className="ws02-foot">
        <div className="ws02-foot__art" aria-hidden="true"><Scene tone="night" stars /></div>
        <div className="ws02-foot__in">
          <div className="ws02-foot__brand">
            <Logo light />
            <p>Khu nghỉ dưỡng 24 phòng giữa rừng thông Trại Mát. Ngủ trong sương, thức dậy cùng tiếng chim và mùi cà phê Cầu Đất.</p>
          </div>
          <div><h4>Khám phá</h4>{NAV.map(([p, l]) => <Link key={p} href={href(p)}>{l}</Link>)}</div>
          <div><h4>Liên hệ</h4><p>Đồi Thông Trại Mát, Phường 11, TP. Đà Lạt, Lâm Đồng</p><p>0263 3 822 888</p><p>xinchao@suongdoi.vn</p></div>
          <div><h4>Nhận thư mùa sương</h4><p>Ưu đãi riêng mỗi mùa, không spam.</p>
            <DemoForm className="ws02-foot__form" done="Cảm ơn bạn! Đây là form minh hoạ — trên website thật, đăng ký sẽ về Zalo và email của khu nghỉ."><input type="email" placeholder="Email của bạn" aria-label="Email" required /><button className="ws02-btn ws02-btn--sm">Đăng ký</button></DemoForm>
          </div>
        </div>
        <p className="ws02-foot__copy">© 2026 Sương Đồi Retreat · Thương hiệu minh hoạ do DANAVA thiết kế</p>
      </footer>
    </main>
  );
}

const Head = ({ k, t, p, center }: { k: string; t: React.ReactNode; p?: string; center?: boolean }) => (
  <div className={`ws02-sh${center ? ' ws02-sh--c' : ''}`} data-rv="">
    <span className="ws02-kicker"><Blossom className="ws02-kicker__f" />{k}</span>
    <h2>{t}</h2>{p && <p>{p}</p>}
  </div>
);

export function RoomCard({ r, i }: { r: (typeof ROOMS)[number]; i: number }) {
  return (
    <article className="ws02-room" data-rv="" style={d((i % 3) * 110)}>
      <div className="ws02-room__art"><Scene tone={r.t} villa={r.k !== 'Phòng đôi'} stars={r.t === 'night'} lake={r.t === 'lake'} />{r.tag && <em>{r.tag}</em>}</div>
      <div className="ws02-room__b">
        <small>{r.k} · {r.s} · {r.g}</small>
        <h3>{r.n}</h3>
        <p>{r.v}</p>
        <div className="ws02-room__f"><span><b>{r.p}₫</b> / đêm</span><Link href={href('lien-he')} className="ws02-link">Giữ phòng <Ic n="arrow" /></Link></div>
      </div>
    </article>
  );
}

/* ============ Trang chủ ============ */
export function Home() {
  return (
    <>
      <section className="ws02-hero">
        <Scene tone="dawn" villa className="ws02-hero__art" />
        <div className="ws02-hero__petals" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map(i => <Blossom key={i} className={`ws02-petal ws02-petal--${i}`} c={i % 2 ? '#f6c9d4' : '#f3b08a'} />)}</div>
        <div className="ws02-hero__in">
          <span className="ws02-kicker ws02-kicker--glass" data-rv="">Đà Lạt · 1.520m trên mực nước biển</span>
          <h1 data-rv="" style={d(120)}>Ngủ giữa mây,<br /><i>thức dậy</i> cùng đồi thông</h1>
          <p data-rv="" style={d(240)}>24 phòng và villa gỗ ẩn mình trong rừng thông Trại Mát. Lò sưởi củi, bồn tắm ngắm sương và bữa sáng từ nông trại của chính chúng tôi.</p>
          <div className="ws02-hero__btns" data-rv="" style={d(360)}><Link href={href('dich-vu')} className="ws02-btn">Xem phòng nghỉ</Link><Link href={href('gioi-thieu')} className="ws02-btn ws02-btn--ghost">Câu chuyện của Sương Đồi</Link></div>
        </div>
        <form className="ws02-book" data-rv="" style={d(480)} aria-label="Tìm phòng trống">
          <label><span>Nhận phòng</span><b>Thứ Năm, 24/12</b></label>
          <label><span>Trả phòng</span><b>Chủ Nhật, 27/12</b></label>
          <label><span>Khách</span><b>2 người lớn · 1 bé</b></label>
          <label><span>Loại phòng</span><b>Tất cả</b></label>
          <Link href={href('dich-vu')} className="ws02-btn">Tìm phòng trống</Link>
        </form>
      </section>

      <section className="ws02-stats">
        {[['24', 'phòng & villa gỗ'], ['4,9', 'điểm trên Booking'], ['12', 'ha rừng thông riêng'], ['18°C', 'nhiệt độ trung bình']].map(([v, l], i) => (
          <div key={l} data-rv="" style={d(i * 90)}><b data-count="">{v}</b><span>{l}</span></div>
        ))}
      </section>

      <section className="ws02-sec">
        <Head k="Phòng nghỉ" t={<>Mỗi phòng là <i>một khung cửa sổ</i> riêng</>} p="Từ phòng đôi hướng đồi đến villa có hồ bơi nước ấm — chọn khung cảnh bạn muốn thức dậy cùng." />
        <div className="ws02-rooms">{ROOMS.slice(0, 3).map((r, i) => <RoomCard key={r.n} r={r} i={i} />)}</div>
        <p className="ws02-center"><Link href={href('dich-vu')} className="ws02-btn ws02-btn--ghost">Xem cả 6 hạng phòng</Link></p>
      </section>

      <section className="ws02-sec ws02-exp">
        <Head k="Trải nghiệm" t={<>Chậm lại, <i>thở sâu</i>, ở lâu hơn</>} center />
        <div className="ws02-exp__grid">
          {[['spa', 'Spa thảo mộc', 'Xông lá thông, đá nóng và tinh dầu atiso.'], ['pool', 'Hồ bơi nước ấm', 'Hồ vô cực 32°C nhìn thẳng ra thung lũng.'], ['coffee', 'Cà phê Cầu Đất', 'Rang tại chỗ, uống bên lò sưởi mỗi sáng.'], ['moon', 'Đêm ngắm sao', 'Kính thiên văn và chăn len trên đồi lúc 21h.'], ['leaf', 'Nông trại hữu cơ', 'Tự hái dâu, rau và cùng bếp trưởng nấu bữa tối.'], ['car', 'Đưa đón Liên Khương', 'Xe riêng 7 chỗ, nước gừng ấm và khăn len.']].map(([ic, t, p], i) => (
            <div key={t} className="ws02-exp__it" data-rv="" style={d(i * 80)}><span><Ic n={ic} /></span><h3>{t}</h3><p>{p}</p></div>
          ))}
        </div>
      </section>

      <section className="ws02-day">
        <Scene tone="dusk" className="ws02-day__art" />
        <div className="ws02-day__in">
          <Head k="Một ngày ở Sương Đồi" t={<>Từ sương sớm <i>đến bầu trời sao</i></>} />
          <ol>
            {[['05:45', 'Ngắm bình minh trên đồi', 'Ca cao nóng và chăn len chờ sẵn ở ban công.'], ['08:00', 'Bữa sáng nông trại', 'Bánh mì nướng lò củi, trứng gà thả vườn, mứt dâu.'], ['14:30', 'Trà chiều & spa', 'Trà atiso, bánh su kem và 60 phút xông thảo mộc.'], ['18:30', 'Bữa tối bên lò sưởi', 'Lẩu gà lá é, rượu vang Đà Lạt và nhạc acoustic.'], ['21:00', 'Đêm ngắm sao', 'Hướng dẫn tìm chòm Lạp Hộ trên đồi thông.']].map(([h, t, p], i) => (
              <li key={h} data-rv="" style={d(i * 100)}><time>{h}</time><div><b>{t}</b><p>{p}</p></div></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ws02-sec ws02-quote" data-rv="">
        <div className="ws02-quote__stars">{[0, 1, 2, 3, 4].map(i => <Ic key={i} n="star" />)}</div>
        <blockquote>“Sáng mở cửa ra là một biển sương trắng, tối nằm trong bungalow nhìn sao qua trần kính. Con gái tôi gọi đây là <i>ngôi nhà trên mây</i>.”</blockquote>
        <p><span className="ws02-av">TH</span><b>Chị Thu Hà</b> · Hà Nội · ở Bungalow Ngắm Sao, 11/2026</p>
      </section>

      <section className="ws02-offer" data-rv="">
        <div className="ws02-offer__art" aria-hidden="true"><Scene tone="night" stars villa /></div>
        <div className="ws02-offer__in">
          <span className="ws02-kicker ws02-kicker--glass">Ưu đãi Giáng sinh & Năm mới</span>
          <h2>Ở 3 đêm, <i>tặng đêm thứ 4</i></h2>
          <p>Kèm tiệc nướng đêm 31/12 và pháo hoa nhìn từ đồi. Chỉ còn 6 villa.</p>
          <Countdown days={3} className="ws02-cd" />
          <Link href={href('lien-he')} className="ws02-btn">Giữ chỗ ngay</Link>
        </div>
      </section>
    </>
  );
}

/* ============ Giới thiệu ============ */
export function About() {
  return (
    <>
      <section className="ws02-phero">
        <Scene tone="pine" villa className="ws02-phero__art" />
        <div className="ws02-phero__in"><span className="ws02-kicker ws02-kicker--glass" data-rv="">Câu chuyện</span><h1 data-rv="" style={d(120)}>Một ngôi nhà gỗ, <i>rồi thành một ngọn đồi</i></h1><p data-rv="" style={d(240)}>Bắt đầu từ căn homestay 3 phòng của gia đình anh Phong và chị Mai năm 2014.</p></div>
      </section>
      <section className="ws02-sec ws02-story">
        <div className="ws02-story__t" data-rv="">
          <Head k="Từ 2014" t={<>Chúng tôi không xây khách sạn, <i>chúng tôi trồng thêm thông</i></>} />
          <p>Mỗi căn villa đều được dựng quanh những cây thông có sẵn — không chặt một cây nào. Gỗ thông tái chế, đá ong Lâm Đồng và mái ngói đất nung giữ ấm tự nhiên qua những đêm 12°C.</p>
          <p>Hơn 60% nhân viên là người K’Ho và người Đà Lạt lâu đời, những người kể cho bạn nghe chuyện về rừng, về hoa dã quỳ và về những mùa sương.</p>
        </div>
        <div className="ws02-story__art" data-rv="" style={d(150)}><Scene tone="lake" lake /><Scene tone="rose" villa /></div>
      </section>
      <section className="ws02-sec ws02-tl">
        <Head k="Hành trình" t={<>12 năm <i>trên đồi Trại Mát</i></>} center />
        <ol>
          {[['2014', 'Homestay 3 phòng', 'Căn nhà gỗ của gia đình mở cửa đón những vị khách đầu tiên.'], ['2017', 'Villa Đồi Thông', 'Xây villa đầu tiên quanh 4 cây thông 40 năm tuổi.'], ['2020', 'Nông trại hữu cơ', '2 ha rau, dâu và cà phê cấp cho bếp của khu nghỉ.'], ['2023', 'Spa & hồ bơi nước ấm', 'Hồ vô cực 32°C dùng năng lượng mặt trời.'], ['2026', 'Bungalow Ngắm Sao', '6 bungalow trần kính và giải Khu nghỉ xanh của năm.']].map(([y, t, p], i) => (
            <li key={y} data-rv="" style={d(i * 100)}><b>{y}</b><h3>{t}</h3><p>{p}</p></li>
          ))}
        </ol>
      </section>
      <section className="ws02-sec ws02-values">
        {[['leaf', 'Không chặt cây', '1.240 cây thông được giữ nguyên trong khuôn viên.'], ['sun', '70% điện mặt trời', 'Nước nóng và hồ bơi sưởi bằng năng lượng sạch.'], ['heart', 'Người địa phương', '42 nhân viên, 60% là người bản địa Lâm Đồng.']].map(([ic, t, p], i) => (
          <div key={t} data-rv="" style={d(i * 100)}><Ic n={ic} /><h3>{t}</h3><p>{p}</p></div>
        ))}
      </section>
      <section className="ws02-sec">
        <Head k="Người giữ đồi" t={<>Những người <i>chờ bạn</i> ở cổng gỗ</>} />
        <div className="ws02-team">
          {[['Trần Hải Phong', 'Nhà sáng lập', '#2f5a4f'], ['Lê Thanh Mai', 'Giám đốc trải nghiệm', '#c8964a'], ['Ka Hương', 'Trưởng spa thảo mộc', '#8e86b8'], ['Nguyễn Đức Tâm', 'Bếp trưởng', '#d58f8a']].map(([n, r, c], i) => (
            <div key={n} className="ws02-member" data-rv="" style={d(i * 90)}><span style={{ background: c }}>{n.split(' ').slice(-2).map(w => w[0]).join('')}</span><h3>{n}</h3><p>{r}</p></div>
          ))}
        </div>
      </section>
      <section className="ws02-awards" data-rv="">{['Khu nghỉ xanh của năm 2026', 'Booking Traveller Review 9,6', 'Top 10 boutique Việt Nam · Tripadvisor', 'Green Key 2025'].map(a => <span key={a}><Ic n="star" />{a}</span>)}</section>
    </>
  );
}

/* ============ Phòng nghỉ ============ */
export function Rooms() {
  return (
    <>
      <section className="ws02-phero ws02-phero--short">
        <Scene tone="night" stars villa className="ws02-phero__art" />
        <div className="ws02-phero__in"><span className="ws02-kicker ws02-kicker--glass" data-rv="">Phòng nghỉ</span><h1 data-rv="" style={d(120)}>6 hạng phòng, <i>6 khung trời</i></h1><p data-rv="" style={d(240)}>Giá đã gồm bữa sáng nông trại, trà chiều và đưa đón trung tâm Đà Lạt.</p></div>
      </section>
      <section className="ws02-sec">
        <div className="ws02-filter" data-rv="">
          <div className="ws02-chips" role="tablist" aria-label="Lọc loại phòng">{['Tất cả · 6', 'Phòng đôi · 2', 'Suite · 1', 'Bungalow · 1', 'Villa · 2'].map((c, i) => <button key={c} type="button" role="tab" aria-selected={i === 0}>{c}</button>)}</div>
          <div className="ws02-filter__r"><span><Ic n="users" /> 2 khách</span><span><Ic n="cal" /> 24 – 27/12</span><span><Ic n="filter" /> Giá thấp → cao</span></div>
        </div>
        <div className="ws02-rooms">{ROOMS.map((r, i) => <RoomCard key={r.n} r={r} i={i} />)}</div>
      </section>
      <section className="ws02-sec">
        <Head k="Tiện nghi" t={<>Mọi phòng <i>đều có</i></>} center />
        <div className="ws02-amen">{[['wifi', 'Wi-Fi 300Mbps'], ['coffee', 'Cà phê Cầu Đất'], ['bed', 'Đệm lông vũ'], ['sun', 'Sưởi sàn'], ['spa', 'Bộ đồ tắm thảo mộc'], ['eye', 'Rèm cản sáng'], ['heart', 'Chăn len thủ công'], ['car', 'Đỗ xe miễn phí']].map(([ic, l], i) => <span key={l} data-rv="" style={d(i * 50)}><Ic n={ic} />{l}</span>)}</div>
      </section>
      <section className="ws02-sec">
        <Head k="Gói nghỉ dưỡng" t={<>Ở theo <i>nhịp của bạn</i></>} />
        <div className="ws02-packs">
          {[['Trăng mật trên mây', '2 đêm Bungalow Ngắm Sao, bữa tối nến, spa đôi 90 phút', '8.900.000'], ['Gia đình cuối tuần', '2 đêm Villa Mai Anh Đào, hái dâu, lớp làm bánh cho bé', '17.500.000'], ['Chữa lành 5 ngày', '4 đêm Phòng Sương Mai, yoga sáng, 3 buổi spa, thực đơn thuần chay', '13.200.000']].map(([t, p, v], i) => (
            <div key={t} className="ws02-pack" data-rv="" style={d(i * 100)}><h3>{t}</h3><p>{p}</p><b>{v}₫</b><Link href={href('lien-he')} className="ws02-link">Tư vấn gói <Ic n="arrow" /></Link></div>
          ))}
        </div>
      </section>
    </>
  );
}

/* ============ Tin tức ============ */
const POSTS = [
  ['dawn', 'Cẩm nang', 'Săn mây Đà Lạt: 5 điểm ngắm sương đẹp nhất tháng 12', '14/12/2026'],
  ['rose', 'Mùa hoa', 'Mai anh đào nở sớm: lịch hoa trên đồi Trại Mát', '10/12/2026'],
  ['night', 'Trải nghiệm', 'Một đêm ở bungalow trần kính — nhìn thấy dải Ngân Hà', '06/12/2026'],
  ['pine', 'Ẩm thực', 'Bếp trưởng Tâm kể chuyện món lẩu gà lá é', '02/12/2026'],
  ['lake', 'Cẩm nang', 'Đạp xe quanh hồ Tuyền Lâm: cung đường 18km', '27/11/2026'],
  ['dusk', 'Sự kiện', 'Tiệc nướng đêm giao thừa 2027 trên đồi thông', '22/11/2026']
] as const;

export function News() {
  return (
    <>
      <section className="ws02-sec ws02-news-top">
        <Head k="Nhật ký sương" t={<>Chuyện <i>trên đồi</i></>} p="Cẩm nang Đà Lạt, mùa hoa và những điều nhỏ xinh ở Sương Đồi." />
        <article className="ws02-feat" data-rv="">
          <div className="ws02-feat__art"><Scene tone="dawn" villa /></div>
          <div className="ws02-feat__b"><span className="ws02-tag">Nổi bật · Cẩm nang</span><h2>Đà Lạt tháng 12: mùa của sương, dã quỳ và những đêm 10°C</h2><p>Tháng 12 là lúc đồi Trại Mát đẹp nhất: sương dày buổi sớm, dã quỳ vàng rực ven đường và trời trong vắt về đêm. Đây là lịch trình 3 ngày chúng tôi gợi ý cho bạn.</p><small>18/12/2026 · 7 phút đọc · Lê Thanh Mai</small></div>
        </article>
      </section>
      <section className="ws02-sec ws02-news">
        <div>
          <div className="ws02-chips">{['Tất cả', 'Cẩm nang', 'Mùa hoa', 'Ẩm thực', 'Sự kiện'].map((c, i) => <button key={c} type="button" aria-selected={i === 0}>{c}</button>)}</div>
          <div className="ws02-posts">
            {POSTS.map(([t, c, h, dt], i) => (
              <article key={h} className="ws02-post" data-rv="" style={d((i % 3) * 90)}>
                <div className="ws02-post__art"><Scene tone={t} stars={t === 'night'} lake={t === 'lake'} /></div>
                <span className="ws02-tag">{c}</span><h3>{h}</h3><small>{dt}</small>
              </article>
            ))}
          </div>
        </div>
        <aside className="ws02-side" data-rv="">
          <div className="ws02-side__box"><h4>Thời tiết Đà Lạt hôm nay</h4><p className="ws02-weather"><Ic n="sun" /><b>17°</b><span>Sương sớm, nắng nhẹ<br />Đêm 11°C</span></p></div>
          <div className="ws02-side__box"><h4>Đọc nhiều</h4><ol>{POSTS.slice(0, 4).map(p => <li key={p[2]}>{p[2]}</li>)}</ol></div>
          <div className="ws02-side__box ws02-side__box--dark"><h4>Nhận thư mùa sương</h4><p>Mỗi tháng một lá thư, kèm mã giảm 10%.</p><Link href={href('lien-he')} className="ws02-btn ws02-btn--sm">Đăng ký</Link></div>
        </aside>
      </section>
    </>
  );
}

/* ============ Liên hệ ============ */
export function Contact() {
  return (
    <section className="ws02-sec ws02-contact">
      <div className="ws02-contact__l">
        <Head k="Liên hệ" t={<>Hẹn bạn <i>trên đồi</i></>} p="Đội lễ tân trực 24/7. Phản hồi qua Zalo trong 10 phút." />
        <DemoForm className="ws02-form" done="Cảm ơn bạn! Đây là form minh hoạ — trên website thật, yêu cầu đặt phòng sẽ về thẳng Zalo và email của lễ tân.">
          <div className="ws02-form__row"><label>Họ tên<input placeholder="Nguyễn Minh Anh" required /></label><label>Điện thoại<input placeholder="0905 123 456" required /></label></div>
          <div className="ws02-form__row"><label>Nhận phòng<input placeholder="24/12/2026" /></label><label>Trả phòng<input placeholder="27/12/2026" /></label></div>
          <label>Hạng phòng<select defaultValue="Villa Đồi Thông">{ROOMS.map(r => <option key={r.n}>{r.n}</option>)}</select></label>
          <label>Lời nhắn<textarea rows={4} placeholder="Chúng tôi đi kỷ niệm ngày cưới, muốn trang trí hoa trong phòng…" /></label>
          <button className="ws02-btn">Gửi yêu cầu giữ phòng</button>
        </DemoForm>
      </div>
      <div className="ws02-contact__r">
        <div className="ws02-map" data-rv="" style={d(120)}>
          <svg viewBox="0 0 400 300" aria-label="Bản đồ minh hoạ đường đến Sương Đồi">
            <rect width="400" height="300" fill="#eef0e4" />
            {[[40, 60, 70], [300, 50, 60], [90, 230, 80], [320, 220, 55], [200, 140, 40]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#d6e2cf" />)}
            <path d="M250 120c30-10 70 0 90 30s-10 60-50 50-70-60-40-80z" fill="#bcd6dc" />
            <text x="290" y="168" fontSize="11" fill="#3f6a66" textAnchor="middle">Hồ Tuyền Lâm</text>
            <path d="M0 250 C80 230 120 180 180 170 S260 100 400 80" stroke="#fff" strokeWidth="10" fill="none" />
            <path d="M0 250 C80 230 120 180 180 170 S260 100 400 80" stroke="#c8964a" strokeWidth="2" strokeDasharray="6 6" fill="none" className="ws02-route" />
            <path d="M60 0 C90 80 120 120 180 170" stroke="#fff" strokeWidth="7" fill="none" />
            {Array.from({ length: 26 }, (_, i) => <path key={i} d={`M${(i * 71) % 390} ${(i * 113) % 290}l6 12h-12z`} fill="#6c8f7b" opacity=".6" />)}
            <text x="40" y="270" fontSize="11" fill="#5d6f86">→ Sân bay Liên Khương 28km</text>
            <text x="70" y="20" fontSize="11" fill="#5d6f86">↑ Trung tâm Đà Lạt 6km</text>
            <g transform="translate(180 170)" className="ws02-pin"><circle r="22" fill="#f3b08a" opacity=".35" /><path d="M0 4c-8-10-12-14-12-20a12 12 0 0124 0c0 6-4 10-12 20z" fill="#1e3a34" /><circle cy="-16" r="4.5" fill="#f3b08a" /></g>
            <text x="180" y="208" fontSize="12" fontWeight="700" fill="#1e3a34" textAnchor="middle">Sương Đồi Retreat</text>
          </svg>
        </div>
        <div className="ws02-info">
          {[['map', 'Địa chỉ', 'Đồi Thông Trại Mát, Phường 11, TP. Đà Lạt'], ['phone', 'Lễ tân 24/7', '0263 3 822 888 · Zalo 0905 822 888'], ['mail', 'Email', 'xinchao@suongdoi.vn'], ['clock', 'Giờ nhận / trả phòng', 'Nhận từ 14:00 · Trả trước 12:00']].map(([ic, t, p], i) => (
            <div key={t} data-rv="" style={d(i * 80)}><Ic n={ic} /><span><b>{t}</b>{p}</span></div>
          ))}
        </div>
      </div>
    </section>
  );
}
