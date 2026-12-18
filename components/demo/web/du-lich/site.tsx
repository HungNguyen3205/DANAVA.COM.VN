/** Website "Mây Ngàn Travel" — 5 trang (trang chủ, giới thiệu, tour, cẩm nang, liên hệ). CSS: app/demo/web/web-du-lich.css */
import Link from 'next/link';
import { Countdown, DemoForm, DemoFx } from '../../fx';
import { Ic, Logo, Route, Scene, type SceneKind } from './art';

export const href = (p: string) => `/demo/web-du-lich/${p ? `${p}/` : ''}`;

type Tour = { n: string; k: SceneKind; r: 'Miền Bắc' | 'Miền Trung' | 'Miền Nam'; d: string; days: number; p: string; was?: string; stops: string[]; rate: string; tag?: string; seats: number };
export const TOURS: Tour[] = [
  { n: 'Hà Giang – Mùa hoa tam giác mạch', k: 'hagiang', r: 'Miền Bắc', d: '4N3Đ', days: 4, p: '5.490.000', was: '6.200.000', stops: ['Hà Nội', 'Quản Bạ', 'Đồng Văn', 'Mã Pì Lèng', 'Hà Nội'], rate: '4,9', tag: 'Bán chạy', seats: 4 },
  { n: 'Vịnh Hạ Long – Ngủ đêm du thuyền 5 sao', k: 'halong', r: 'Miền Bắc', d: '2N1Đ', days: 2, p: '3.890.000', stops: ['Hà Nội', 'Tuần Châu', 'Hang Sửng Sốt', 'Lan Hạ'], rate: '4,8', tag: 'Mới', seats: 9 },
  { n: 'Hội An – Đêm phố đèn lồng & làng gốm', k: 'hoian', r: 'Miền Trung', d: '3N2Đ', days: 3, p: '4.250.000', stops: ['Đà Nẵng', 'Ngũ Hành Sơn', 'Hội An', 'Thanh Hà'], rate: '4,9', seats: 6 },
  { n: 'Sa Pa – Săn mây Fansipan & ruộng bậc thang', k: 'sapa', r: 'Miền Bắc', d: '3N2Đ', days: 3, p: '3.990.000', stops: ['Hà Nội', 'Lào Cai', 'Fansipan', 'Tả Van'], rate: '4,8', seats: 12 },
  { n: 'Miền Tây sông nước – Chợ nổi Cái Răng', k: 'mientay', r: 'Miền Nam', d: '3N2Đ', days: 3, p: '2.890.000', was: '3.300.000', stops: ['TP.HCM', 'Mỹ Tho', 'Cần Thơ', 'Cái Răng'], rate: '4,7', tag: 'Giá tốt', seats: 15 },
  { n: 'Phú Quốc – Đảo ngọc & hoàng hôn Sunset Town', k: 'bien', r: 'Miền Nam', d: '4N3Đ', days: 4, p: '6.790.000', stops: ['TP.HCM', 'Dương Đông', 'Hòn Thơm', 'Sunset Town'], rate: '4,8', seats: 7 },
  { n: 'Xuyên Việt – Bắc vào Nam 12 ngày', k: 'halong', r: 'Miền Trung', d: '12N11Đ', days: 12, p: '24.900.000', stops: ['Hà Nội', 'Ninh Bình', 'Huế', 'Hội An', 'Đà Lạt', 'TP.HCM'], rate: '5,0', tag: 'Đặc biệt', seats: 3 },
  { n: 'Cao Bằng – Thác Bản Giốc & hồ Ba Bể', k: 'hagiang', r: 'Miền Bắc', d: '3N2Đ', days: 3, p: '4.150.000', stops: ['Hà Nội', 'Ba Bể', 'Bản Giốc', 'Pác Bó'], rate: '4,8', seats: 10 },
  { n: 'Quy Nhơn – Kỳ Co, Eo Gió & biển xanh', k: 'bien', r: 'Miền Trung', d: '3N2Đ', days: 3, p: '3.650.000', stops: ['Quy Nhơn', 'Eo Gió', 'Kỳ Co', 'Ghềnh Ráng'], rate: '4,7', seats: 11 }
];

export function TourCard({ t, i = 0 }: { t: Tour; i?: number }) {
  return (
    <article className="ws09-tour" data-rv="" style={{ ['--d' as string]: `${(i % 3) * 110}ms` }}>
      <div className="ws09-tour__img">
        <Scene kind={t.k} label={t.n} />
        {t.tag && <span className="ws09-tour__tag">{t.tag}</span>}
        <span className="ws09-tour__stamp"><b>{t.d}</b>{t.r}</span>
      </div>
      <div className="ws09-tour__body">
        <p className="ws09-tour__meta"><Ic n="star" /> {t.rate} · <Ic n="bus" /> Còn {t.seats} chỗ</p>
        <h3>{t.n}</h3>
        <Route stops={t.stops} />
        <p className="ws09-tour__stops">{t.stops.join(' → ')}</p>
        <div className="ws09-tour__foot">
          <p>{t.was && <s>{t.was}₫</s>}<b>{t.p}₫</b><small>/khách</small></p>
          <Link href={href('dich-vu')} className="ws09-btn ws09-btn--sm">Xem tour</Link>
        </div>
      </div>
    </article>
  );
}

const NAV = [['', 'Trang chủ'], ['gioi-thieu', 'Về chúng tôi'], ['dich-vu', 'Tour'], ['tin-tuc', 'Cẩm nang'], ['lien-he', 'Liên hệ']];

export function SiteShell({ page, children }: { page: string; children: React.ReactNode }) {
  return (
    <main className="ws09 ws09--site">
      <DemoFx />
      <div className="ws09-top"><p><Ic n="sun" /> Ưu đãi mùa Tết 2027: giảm đến 15% cho đoàn từ 4 khách</p><p><Ic n="phone" /> 1900 6868 · 7:00 – 22:00</p></div>
      <header className="ws09-nav">
        <Link href={href('')} aria-label="Mây Ngàn Travel"><Logo /></Link>
        <nav aria-label="Menu chính">
          {NAV.map(([p, l]) => <Link key={p} href={href(p)} aria-current={p === page ? 'page' : undefined}>{l}</Link>)}
        </nav>
        <Link href={href('lien-he')} className="ws09-btn ws09-btn--sm">Tư vấn miễn phí</Link>
        <details className="ws09-burger"><summary aria-label="Mở menu"><Ic n="menu" /></summary><div>{NAV.map(([p, l]) => <Link key={p} href={href(p)} aria-current={p === page ? 'page' : undefined}>{l}</Link>)}</div></details>
      </header>
      {children}
      <footer className="ws09-foot">
        <div className="ws09-foot__hills" aria-hidden="true"><Scene kind="hagiang" /></div>
        <div className="ws09-wrap ws09-foot__grid">
          <div><Logo light /><p>Lữ hành nội địa – quốc tế, giấy phép số 01-2468/2015/TCDL-GP LHQT. Mỗi hành trình là một câu chuyện được kể bằng mây, núi và người.</p></div>
          <div><h4>Khám phá</h4>{NAV.map(([p, l]) => <Link key={p} href={href(p)}>{l}</Link>)}</div>
          <div><h4>Tour nổi bật</h4><a>Hà Giang mùa hoa</a><a>Du thuyền Hạ Long</a><a>Đêm phố Hội An</a><a>Miền Tây sông nước</a></div>
          <div><h4>Văn phòng</h4><p>18 Hàng Bè, Hoàn Kiếm, Hà Nội</p><p>72 Bạch Đằng, Hải Châu, Đà Nẵng</p><p>hello@mayngan.vn</p></div>
        </div>
        <p className="ws09-wrap ws09-foot__copy">© 2026 Mây Ngàn Travel · Mẫu giao diện minh hoạ bởi DANAVA</p>
      </footer>
    </main>
  );
}

function PageHero({ kicker, title, lead, kind }: { kicker: string; title: React.ReactNode; lead: string; kind: SceneKind }) {
  return (
    <section className="ws09-phero">
      <Scene kind={kind} className="ws09-phero__bg" />
      <div className="ws09-wrap ws09-phero__in">
        <p className="ws09-kicker">{kicker}</p>
        <h1>{title}</h1>
        <p className="ws09-lead">{lead}</p>
      </div>
    </section>
  );
}

/* ============ Trang chủ ============ */
export function Home() {
  return (
    <>
      <section className="ws09-hero">
        <Scene kind="hagiang" className="ws09-hero__bg" label="Đèo Mã Pì Lèng lúc bình minh" />
        <svg className="ws09-plane" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden="true">
          <path id="ws09-fly" d="M-40 340 C200 260 320 120 560 170 S900 330 1240 60" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="2" strokeDasharray="2 10" strokeLinecap="round" />
        </svg>
        <span className="ws09-plane__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M2 12l20-9-6 18-4-7z" fill="#fff" /><path d="M12 14l10-11" stroke="#0f3b46" strokeWidth="1" /></svg></span>
        <div className="ws09-wrap ws09-hero__in">
          <p className="ws09-hand" data-rv="">Mùa này, ta đi đâu?</p>
          <h1 data-rv="" style={{ ['--d' as string]: '120ms' }}>Đi để thấy <em>mây</em><br />chạm vào <em>núi</em></h1>
          <p className="ws09-lead" data-rv="" style={{ ['--d' as string]: '240ms' }}>64 hành trình chậm rãi qua ba miền — xe riêng, hướng dẫn viên bản địa, chỗ nghỉ được chọn bằng tay.</p>
          <form className="ws09-search" data-rv="" style={{ ['--d' as string]: '360ms' }} action={href('dich-vu')}>
            <label><span>Điểm đến</span><select defaultValue="hg"><option value="hg">Hà Giang</option><option>Hạ Long</option><option>Hội An</option><option>Phú Quốc</option></select></label>
            <label><span>Khởi hành</span><input type="text" defaultValue="26/12/2026" /></label>
            <label><span>Số khách</span><select defaultValue="2"><option value="2">2 người lớn</option><option>4 người lớn</option><option>Gia đình 2+2</option></select></label>
            <button className="ws09-btn" type="submit"><Ic n="search" /> Tìm tour</button>
          </form>
        </div>
        <div className="ws09-hero__badge" aria-hidden="true"><b>12</b><span>năm<br />dẫn đường</span></div>
      </section>

      <section className="ws09-stats ws09-wrap">
        {[['18.400', '+', 'lữ khách đã đồng hành'], ['64', '', 'hành trình ba miền'], ['4,9', '★', 'điểm đánh giá Google'], ['36', '', 'hướng dẫn viên bản địa']].map(([n, s, l], i) => (
          <div key={l} data-rv="" style={{ ['--d' as string]: `${i * 100}ms` }}><b><span data-count="">{n}</span>{s}</b><p>{l}</p></div>
        ))}
      </section>

      <section className="ws09-sec ws09-wrap">
        <div className="ws09-head"><p className="ws09-kicker">Ba miền · ba giấc mơ</p><h2>Gửi bạn vài tấm <em>bưu thiếp</em></h2></div>
        <div className="ws09-cards">
          {([['hagiang', 'Hà Giang', 'Đá xám, hoa tím, đèo mây', '-4deg'], ['halong', 'Hạ Long', 'Ngàn đảo đá giữa vịnh ngọc', '2deg'], ['hoian', 'Hội An', 'Đêm đèn lồng bên sông Hoài', '-2deg']] as const).map(([k, t, d, r], i) => (
            <Link key={k} href={href('dich-vu')} className="ws09-post" data-rv="" style={{ ['--d' as string]: `${i * 140}ms`, ['--r' as string]: r }}>
              <Scene kind={k} label={t} />
              <span className="ws09-post__stamp" aria-hidden="true">VN<br />2027</span>
              <span className="ws09-post__cap"><b>{t}</b><small>{d}</small></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="ws09-sec ws09-sec--tint">
        <div className="ws09-wrap">
          <div className="ws09-head ws09-head--row"><div><p className="ws09-kicker">Đang mở bán</p><h2>Tour được <em>yêu thích</em> tháng này</h2></div><Link href={href('dich-vu')} className="ws09-link">Xem tất cả 64 tour <Ic n="arrow" /></Link></div>
          <div className="ws09-tours">{TOURS.slice(0, 3).map((t, i) => <TourCard key={t.n} t={t} i={i} />)}</div>
        </div>
      </section>

      <section className="ws09-sec ws09-wrap ws09-journey">
        <div className="ws09-head"><p className="ws09-kicker">Một hành trình mẫu</p><h2>4 ngày trên <em>cao nguyên đá</em></h2></div>
        <ol className="ws09-days">
          {[['Ngày 1', 'Hà Nội → Quản Bạ', 'Cổng trời Quản Bạ, núi đôi cô Tiên, ngủ homestay nhà trình tường.'], ['Ngày 2', 'Yên Minh → Đồng Văn', 'Rừng thông Yên Minh, dinh thự họ Vương, phố cổ Đồng Văn về đêm.'], ['Ngày 3', 'Mã Pì Lèng → Nho Quế', 'Đi thuyền hẻm Tu Sản, cà phê trên đèo, chợ phiên Mèo Vạc.'], ['Ngày 4', 'Lũng Cú → Hà Nội', 'Cột cờ Lũng Cú đón bình minh, về Hà Nội lúc 21:00.']].map(([d, t, x], i) => (
            <li key={d} data-rv="" style={{ ['--d' as string]: `${i * 120}ms` }}><span>{d}</span><h3>{t}</h3><p>{x}</p></li>
          ))}
        </ol>
      </section>

      <section className="ws09-sec ws09-wrap">
        <div className="ws09-head"><p className="ws09-kicker">Nhật ký lữ khách</p><h2>Họ kể lại <em>chuyến đi</em></h2></div>
        <div className="ws09-notes">
          {[['Chị Thu Hà', 'Hà Giang 4N3Đ · tháng 10', 'Hướng dẫn viên A Páo hát cho cả đoàn nghe trên đèo Mã Pì Lèng. Mình khóc lúc nào không biết.'], ['Anh Minh Quân', 'Du thuyền Hạ Long · tháng 11', 'Đặt tour lúc 11 giờ đêm, sáng hôm sau đã có lịch trình chi tiết qua Zalo. Phòng nhìn ra vịnh, tuyệt.'], ['Gia đình cô Lan', 'Hội An 3N2Đ · tháng 9', 'Ba thế hệ đi cùng mà ai cũng vui. Xe riêng, nghỉ đúng giờ, đồ ăn hợp khẩu vị ông bà.']].map(([n, w, q], i) => (
            <figure key={n} className="ws09-note" data-rv="" style={{ ['--d' as string]: `${i * 120}ms` }}>
              <blockquote>“{q}”</blockquote><figcaption><b>{n}</b><span>{w}</span></figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="ws09-cta ws09-wrap" data-rv="">
        <Scene kind="hoian" className="ws09-cta__bg" />
        <div className="ws09-cta__in">
          <p className="ws09-hand">Tết này về đâu?</p>
          <h2>Giữ chỗ tour Tết sớm, giảm đến 15%</h2>
          <Countdown days={6} className="ws09-count" />
          <Link href={href('lien-he')} className="ws09-btn ws09-btn--light">Nhận lịch khởi hành Tết</Link>
        </div>
      </section>
    </>
  );
}

/* ============ Giới thiệu ============ */
export function About() {
  return (
    <>
      <PageHero kind="halong" kicker="Về Mây Ngàn" title={<>Chúng tôi đi <em>chậm</em>,<br />để bạn thấy <em>nhiều</em></>} lead="Từ một nhóm phượt năm 2012 đến công ty lữ hành 36 hướng dẫn viên — vẫn giữ thói quen ngồi lại uống chén trà với người bản địa." />
      <section className="ws09-sec ws09-wrap ws09-story">
        <div data-rv="">
          <p className="ws09-kicker">Câu chuyện</p>
          <h2>Bắt đầu từ một <em>chuyến xe khách</em> đêm</h2>
          <p>Năm 2012, bốn người bạn đón chuyến xe đêm lên Hà Giang, lạc đường ở Mậu Duệ và được một gia đình người Mông cho ngủ nhờ. Sáng hôm sau, nhìn mây tràn qua thung lũng, họ quyết định: phải đưa thật nhiều người đến đây — nhưng theo cách tử tế với núi rừng.</p>
          <p>Mười hai năm sau, Mây Ngàn vẫn giữ ba lời hứa: đoàn nhỏ dưới 16 khách, chi tiêu ở lại địa phương, và không có “điểm dừng mua sắm”.</p>
          <p className="ws09-sign">Nguyễn Hải Đăng — nhà sáng lập</p>
        </div>
        <div className="ws09-story__art" data-rv="" style={{ ['--d' as string]: '150ms' }}>
          <Scene kind="hagiang" /><Scene kind="sapa" />
          <span className="ws09-tape" aria-hidden="true" />
        </div>
      </section>
      <section className="ws09-sec ws09-sec--tint">
        <div className="ws09-wrap">
          <div className="ws09-head"><p className="ws09-kicker">Dặm đường</p><h2>Mười hai năm <em>trên lộ trình</em></h2></div>
          <ol className="ws09-timeline">
            {[['2012', 'Chuyến đi đầu tiên', 'Bốn người bạn, một chiếc xe khách và cung đường Hà Giang.'], ['2015', 'Giấy phép lữ hành quốc tế', 'Mở văn phòng 18 Hàng Bè, đón đoàn khách Nhật đầu tiên.'], ['2018', 'Du thuyền riêng trên vịnh', 'Hợp tác hai du thuyền 5 sao tuyến Lan Hạ.'], ['2021', 'Văn phòng Đà Nẵng', 'Mở tuyến miền Trung: Hội An, Huế, Quy Nhơn.'], ['2024', '10.000 lữ khách', 'Đạt giải Travelers’ Choice ba năm liền.'], ['2026', 'Hành trình xanh', 'Mỗi khách trồng một cây tại Đồng Văn — đã trồng 6.200 cây.']].map(([y, t, d], i) => (
              <li key={y} data-rv="" style={{ ['--d' as string]: `${i * 90}ms` }}><b>{y}</b><h3>{t}</h3><p>{d}</p></li>
            ))}
          </ol>
        </div>
      </section>
      <section className="ws09-sec ws09-wrap">
        <div className="ws09-head"><p className="ws09-kicker">Điều chúng tôi giữ</p><h2>Bốn <em>giá trị</em> trong ba lô</h2></div>
        <div className="ws09-values">
          {[['users', 'Đoàn nhỏ, ấm áp', 'Tối đa 16 khách, đủ để quen nhau, đủ để không ồn ào.'], ['globe', 'Du lịch có trách nhiệm', 'Ăn ở nhà dân, mua của người bản địa, mang rác xuống núi.'], ['pin', 'Hướng dẫn viên bản địa', 'Người Mông, người Tày, người Hội An — kể chuyện quê mình.'], ['check', 'Giá trọn gói, rõ ràng', 'Không phụ thu, không điểm mua sắm, hoàn tiền nếu huỷ trước 7 ngày.']].map(([ic, t, d], i) => (
            <div key={t} className="ws09-value" data-rv="" style={{ ['--d' as string]: `${i * 100}ms` }}><Ic n={ic} /><h3>{t}</h3><p>{d}</p></div>
          ))}
        </div>
      </section>
      <section className="ws09-sec ws09-sec--ink">
        <div className="ws09-wrap">
          <div className="ws09-head"><p className="ws09-kicker">Người dẫn đường</p><h2>Gặp những người sẽ <em>đi cùng bạn</em></h2></div>
          <div className="ws09-team">
            {[['Giàng A Páo', 'Hà Giang · tiếng Mông, Anh', '#ff7a59'], ['Lê Thị Hoài', 'Hội An · tiếng Anh, Hàn', '#f6c453'], ['Trần Quốc Bảo', 'Hạ Long · tiếng Anh, Pháp', '#7cc6b8'], ['Lò Văn Thắng', 'Sa Pa · tiếng Tày, Anh', '#b9a8e0'], ['Nguyễn Mỹ Duyên', 'Miền Tây · tiếng Anh', '#ff9fb2'], ['Phạm Hải Đăng', 'Xuyên Việt · tiếng Nhật', '#8ec5ff']].map(([n, r, c], i) => (
              <div key={n} className="ws09-guide" data-rv="" style={{ ['--d' as string]: `${(i % 3) * 100}ms`, ['--c' as string]: c }}>
                <span className="ws09-guide__av">{n.split(' ').slice(-1)[0][0]}{n.split(' ')[0][0]}</span><h3>{n}</h3><p>{r}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

/* ============ Tour ============ */
export function Tours() {
  return (
    <>
      <PageHero kind="sapa" kicker="64 hành trình · cập nhật 18/12/2026" title={<>Chọn một <em>cung đường</em></>} lead="Lọc theo miền, số ngày và ngân sách. Mọi tour đều có xe riêng, bảo hiểm và hướng dẫn viên bản địa." />
      <section className="ws09-wrap ws09-filterbar" data-rv="">
        <div className="ws09-chips" role="tablist" aria-label="Miền">
          {['Tất cả · 64', 'Miền Bắc · 28', 'Miền Trung · 19', 'Miền Nam · 17'].map((c, i) => <button key={c} className={i === 0 ? 'is-on' : ''} type="button">{c}</button>)}
        </div>
        <div className="ws09-chips">{['1–3 ngày', '4–6 ngày', '7+ ngày'].map((c, i) => <button key={c} className={i === 1 ? 'is-on' : ''} type="button"><Ic n="clock" /> {c}</button>)}</div>
        <label className="ws09-sort"><span>Sắp xếp</span><select defaultValue="pop"><option value="pop">Phổ biến nhất</option><option>Giá thấp → cao</option><option>Khởi hành gần nhất</option></select></label>
      </section>
      <section className="ws09-wrap ws09-catalog">
        <aside className="ws09-side" data-rv="">
          <h3><Ic n="filter" /> Bộ lọc</h3>
          <fieldset><legend>Ngân sách / khách</legend><input type="range" min="1" max="30" defaultValue="12" aria-label="Ngân sách" /><p>Dưới 12.000.000₫</p></fieldset>
          <fieldset><legend>Phong cách</legend>{['Khám phá – trekking', 'Nghỉ dưỡng', 'Văn hoá – ẩm thực', 'Gia đình có trẻ nhỏ', 'Chụp ảnh – săn mây'].map((c, i) => <label key={c}><input type="checkbox" defaultChecked={i === 0 || i === 4} /> {c}</label>)}</fieldset>
          <fieldset><legend>Tháng khởi hành</legend><div className="ws09-months">{['T12', 'T1', 'T2', 'T3', 'T4', 'T5'].map((m, i) => <span key={m} className={i < 2 ? 'is-on' : ''}>{m}</span>)}</div></fieldset>
          <div className="ws09-side__help"><Scene kind="halong" /><p>Muốn tour riêng cho nhóm? <Link href={href('lien-he')}>Thiết kế hành trình</Link></p></div>
        </aside>
        <div>
          <p className="ws09-count-line">Hiển thị <b>9</b> trong 64 tour phù hợp</p>
          <div className="ws09-tours ws09-tours--3">{TOURS.map((t, i) => <TourCard key={t.n} t={t} i={i} />)}</div>
          <nav className="ws09-pager" aria-label="Trang">{['1', '2', '3', '…', '8'].map((p, i) => <a key={p + i} className={i === 0 ? 'is-on' : ''}>{p}</a>)}</nav>
        </div>
      </section>
      <section className="ws09-sec ws09-wrap">
        <div className="ws09-custom" data-rv="">
          <div><p className="ws09-hand">Không thấy cung đường ưng ý?</p><h2>Để chúng tôi <em>vẽ riêng</em> cho bạn</h2><p>Cho biết ngày đi, số người và điều bạn muốn thấy — trong 24 giờ, bạn nhận lịch trình kèm bản đồ và báo giá.</p><Link href={href('lien-he')} className="ws09-btn">Thiết kế tour riêng</Link></div>
          <Route stops={['Hà Nội', 'Ninh Bình', 'Huế', 'Hội An', 'Đà Lạt', 'Sài Gòn']} className="ws09-custom__route" />
        </div>
      </section>
    </>
  );
}

/* ============ Cẩm nang ============ */
const POSTS: [SceneKind, string, string, string, string][] = [
  ['sapa', 'Kinh nghiệm', 'Săn mây Fansipan: 5 khung giờ đẹp nhất trong năm', '14/12/2026', '6 phút đọc'],
  ['hoian', 'Ẩm thực', '12 món phải thử khi đi bộ phố cổ Hội An về đêm', '10/12/2026', '8 phút đọc'],
  ['bien', 'Mùa đẹp', 'Phú Quốc tháng 1: biển lặng, trời trong, giá vẫn mềm', '06/12/2026', '5 phút đọc'],
  ['mientay', 'Văn hoá', 'Một buổi sáng ở chợ nổi Cái Răng bắt đầu từ 4 giờ', '02/12/2026', '7 phút đọc'],
  ['halong', 'Kinh nghiệm', 'Chọn du thuyền Hạ Long: 7 câu hỏi trước khi đặt', '28/11/2026', '9 phút đọc'],
  ['hagiang', 'Hành trang', 'Xếp ba lô 4 ngày Hà Giang chỉ với 7kg', '22/11/2026', '4 phút đọc']
];
export function News() {
  return (
    <>
      <PageHero kind="hagiang" kicker="Cẩm nang Mây Ngàn" title={<>Những trang <em>nhật ký</em> đường xa</>} lead="Kinh nghiệm thật từ hướng dẫn viên — mùa nào đẹp, ăn gì, mang gì, đi sao cho nhẹ." />
      <section className="ws09-sec ws09-wrap">
        <div className="ws09-chips ws09-chips--center">{['Tất cả', 'Kinh nghiệm', 'Ẩm thực', 'Văn hoá', 'Mùa đẹp', 'Hành trang'].map((c, i) => <button key={c} className={i === 0 ? 'is-on' : ''} type="button">{c}</button>)}</div>
        <article className="ws09-feat" data-rv="">
          <div className="ws09-feat__img"><Scene kind="hagiang" /></div>
          <div className="ws09-feat__body">
            <p className="ws09-kicker">Nổi bật · 16/12/2026</p>
            <h2>Hà Giang mùa đông: khi hoa cải vàng và sương muối gặp nhau</h2>
            <p>Tháng 12 là lúc cao nguyên đá đổi màu. Chúng tôi đi lại cung Quản Bạ – Đồng Văn – Mèo Vạc để ghi lại những điểm ngắm hoa cải đẹp nhất, kèm mẹo giữ ấm và lịch chợ phiên cả tháng.</p>
            <div className="ws09-author"><span>GP</span><p><b>Giàng A Páo</b><small>Hướng dẫn viên · 11 phút đọc</small></p></div>
            <a className="ws09-link">Đọc bài viết <Ic n="arrow" /></a>
          </div>
        </article>
        <div className="ws09-news">
          {POSTS.map(([k, c, t, d, r], i) => (
            <article key={t} className="ws09-newscard" data-rv="" style={{ ['--d' as string]: `${(i % 3) * 110}ms` }}>
              <div className="ws09-newscard__img"><Scene kind={k} /><span>{c}</span></div>
              <h3>{t}</h3><p><Ic n="cal" /> {d} · {r}</p>
            </article>
          ))}
        </div>
        <div className="ws09-letter" data-rv="">
          <div><h2>Nhận <em>thư mùa</em> mỗi tháng</h2><p>Một email ngắn: nơi đang đẹp nhất, tour còn chỗ và ưu đãi riêng cho người đăng ký.</p></div>
          <DemoForm className="ws09-letter__form"><input type="email" placeholder="email@cuaban.vn" aria-label="Email" required /><button className="ws09-btn" type="submit">Đăng ký</button></DemoForm>
        </div>
      </section>
    </>
  );
}

/* ============ Liên hệ ============ */
export function Contact() {
  return (
    <>
      <PageHero kind="bien" kicker="Liên hệ" title={<>Kể cho chúng tôi <em>giấc mơ</em> của bạn</>} lead="Tư vấn viên trả lời trong 15 phút (7:00 – 22:00 mỗi ngày), kể cả cuối tuần và ngày lễ." />
      <section className="ws09-sec ws09-wrap ws09-contact">
        <div className="ws09-map" data-rv="" aria-label="Bản đồ minh hoạ văn phòng Hà Nội">
          <svg viewBox="0 0 600 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <rect width="600" height="440" fill="#eef4ef" />
            <path d="M0 300 C120 260 160 330 300 300 S520 220 600 260 L600 440 L0 440Z" fill="#cfe7ea" />
            <path d="M0 316 C120 276 160 346 300 316 S520 236 600 276" stroke="#9ccfd6" strokeWidth="3" fill="none" />
            <ellipse cx="250" cy="150" rx="70" ry="44" fill="#bfe0d0" /><text x="250" y="154" textAnchor="middle" fontSize="12" fill="#3f6f63">Hồ Hoàn Kiếm</text>
            {[60, 140, 220, 330, 420, 510].map(x => <path key={x} d={`M${x} 0 L${x + 30} 440`} stroke="#fff" strokeWidth="9" />)}
            {[60, 130, 210, 380].map(y => <path key={y} d={`M0 ${y} L600 ${y + 24}`} stroke="#fff" strokeWidth="9" />)}
            <path d="M0 220 L600 196" stroke="#ffe2a8" strokeWidth="12" /><text x="470" y="192" fontSize="12" fill="#a1773a">Hàng Bè</text>
            {[[100, 90], [400, 100], [480, 330], [160, 250]].map(([x, y], i) => <rect key={i} x={x} y={y} width="40" height="28" rx="4" fill="#dfe8e2" />)}
          </svg>
          <span className="ws09-map__pin"><Ic n="pin" /></span>
          <div className="ws09-map__card"><b>Mây Ngàn · Hà Nội</b><p>18 Hàng Bè, Hoàn Kiếm</p><small>Cách Hồ Gươm 4 phút đi bộ</small></div>
        </div>
        <div className="ws09-form-card" data-rv="" style={{ ['--d' as string]: '150ms' }}>
          <h2>Nhờ tư vấn <em>hành trình</em></h2>
          <DemoForm className="ws09-form" done="Cảm ơn bạn! Đây là form minh hoạ — trên website thật, yêu cầu sẽ về thẳng Zalo và email của Mây Ngàn.">
            <label><span>Họ tên</span><input placeholder="Nguyễn Thu Hà" required /></label>
            <label><span>Số điện thoại / Zalo</span><input placeholder="0912 345 678" required /></label>
            <label><span>Điểm đến mong muốn</span><select defaultValue="hg"><option value="hg">Hà Giang</option><option>Hạ Long</option><option>Hội An</option><option>Chưa biết, nhờ gợi ý</option></select></label>
            <label><span>Ngày đi dự kiến</span><input placeholder="Tết Đinh Mùi 2027" /></label>
            <label className="ws09-form__full"><span>Điều bạn muốn thấy</span><textarea rows={3} placeholder="Gia đình 2 người lớn, 2 bé, thích đi chậm, ăn đặc sản…" /></label>
            <button className="ws09-btn ws09-form__full" type="submit">Gửi yêu cầu tư vấn</button>
          </DemoForm>
        </div>
      </section>
      <section className="ws09-wrap ws09-offices">
        {[['Hà Nội', '18 Hàng Bè, Hoàn Kiếm', '024 3868 1868'], ['Đà Nẵng', '72 Bạch Đằng, Hải Châu', '0236 3868 868'], ['TP. Hồ Chí Minh', '45 Lê Thánh Tôn, Quận 1', '028 3868 6868']].map(([c, a, p], i) => (
          <div key={c} className="ws09-office" data-rv="" style={{ ['--d' as string]: `${i * 100}ms` }}><Ic n="pin" /><h3>{c}</h3><p>{a}</p><p><Ic n="phone" /> {p}</p></div>
        ))}
        <div className="ws09-office ws09-office--hours" data-rv="" style={{ ['--d' as string]: '300ms' }}><Ic n="clock" /><h3>Giờ làm việc</h3><p>Thứ 2 – Chủ nhật: 7:00 – 22:00</p><p>Đường dây khẩn cấp cho đoàn đang đi: 24/7</p></div>
      </section>
    </>
  );
}
