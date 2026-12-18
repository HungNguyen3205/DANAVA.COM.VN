/** Website nhà hàng "Sông Trăng" — ẩm thực Việt bên sông Hoài, Hội An: đêm xanh chàm, trăng vàng, đèn lồng trôi. */
import Link from 'next/link';
import { Countdown, DemoForm, DemoFx } from '../../fx';

const B = '/demo/web-nha-hang/';
const NAV = [['', 'Trang chủ'], ['gioi-thieu', 'Câu chuyện'], ['dich-vu', 'Thực đơn'], ['tin-tuc', 'Nhật ký bếp'], ['lien-he', 'Liên hệ & đặt bàn']] as const;
const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });

/* ---------- Minh hoạ ---------- */
export function Moon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true">
      {/* Mặt nạ giống hệt nhau ở mọi lần dùng → trùng id vẫn an toàn */}
      <mask id="ws01-moon-mask"><rect width="40" height="40" fill="#fff" /><circle cx="27" cy="15" r="13" fill="#000" /></mask>
      <circle cx="20" cy="20" r="15" fill="currentColor" mask="url(#ws01-moon-mask)" />
    </svg>
  );
}
function Lanterns() {
  return (
    <div className="ws01-lns" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5, 6].map(i => <i key={i} className={`ws01-ln ws01-ln--${i}`} />)}
    </div>
  );
}
function River({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
      <path className="ws01-w1" d="M0 90 C 180 60 360 120 540 90 S 900 60 1080 90 S 1350 120 1440 90 V220 H0Z" />
      <path className="ws01-w2" d="M0 130 C 200 100 400 160 600 130 S 1000 100 1200 130 S 1380 150 1440 130 V220 H0Z" />
      <path className="ws01-w3" d="M0 170 C 240 150 480 195 720 170 S 1200 150 1440 170 V220 H0Z" />
      {Array.from({ length: 14 }, (_, i) => <rect key={i} className="ws01-glint" x={480 + (i % 7) * 70 + (i > 6 ? 30 : 0)} y={110 + (i > 6 ? 40 : 0)} width={40 - (i % 3) * 10} height="2" rx="1" style={{ animationDelay: `${i * .3}s` }} />)}
    </svg>
  );
}
function Boat({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 80" aria-hidden="true">
      <path d="M10 50 Q100 78 190 50 L176 62 Q100 84 24 62Z" fill="currentColor" />
      <path d="M70 50 Q100 22 130 50Z" fill="currentColor" opacity=".8" />
      <line x1="150" y1="52" x2="182" y2="8" stroke="currentColor" strokeWidth="2" />
      <circle cx="100" cy="40" r="5" fill="#ffcf7a" />
    </svg>
  );
}
/** Đĩa món ăn vẽ bằng CSS — mỗi món một bố cục màu */
export function Plate({ v, className = '' }: { v: number; className?: string }) {
  return <div className={`ws01-plate ws01-plate--${v % 6} ${className}`} aria-hidden="true"><i /><i /><i /><i /></div>;
}
function Ornament() {
  return <svg className="ws01-orn" viewBox="0 0 120 16" aria-hidden="true"><path d="M0 8h44M76 8h44" stroke="currentColor" /><circle cx="60" cy="8" r="5" fill="none" stroke="currentColor" /><circle cx="60" cy="8" r="1.8" fill="currentColor" /><circle cx="48" cy="8" r="1.4" fill="currentColor" /><circle cx="72" cy="8" r="1.4" fill="currentColor" /></svg>;
}

/* ---------- Khung trang ---------- */
function Header({ page }: { page: string }) {
  return (
    <header className="ws01-hd">
      <Link className="ws01-logo" href={B}><Moon className="ws01-logo__m" /><span><b>Sông Trăng</b><small>Riverside · Hội An</small></span></Link>
      <nav className="ws01-nav" aria-label="Điều hướng">
        {NAV.map(([p, l]) => <Link key={p} href={B + (p ? p + '/' : '')} aria-current={page === p ? 'page' : undefined}>{l}</Link>)}
      </nav>
      <Link className="ws01-btn ws01-btn--sm" href={B + 'lien-he/'}>Đặt bàn tối nay</Link>
    </header>
  );
}
function Footer() {
  return (
    <footer className="ws01-ft">
      <River className="ws01-ft__river" />
      <div className="ws01-ft__in">
        <div className="ws01-ft__brand">
          <Link className="ws01-logo" href={B}><Moon className="ws01-logo__m" /><span><b>Sông Trăng</b><small>Riverside · Hội An</small></span></Link>
          <p>Bữa tối Việt chậm rãi bên sông Hoài — nơi mỗi món ăn kể một câu chuyện của phố cổ.</p>
        </div>
        <div><h4>Ghé thăm</h4><p>18 Nguyễn Phúc Chu, An Hội<br />Minh An, Hội An, Quảng Nam</p></div>
        <div><h4>Giờ mở cửa</h4><p>Thứ Ba – Chủ Nhật<br />17:00 – 23:00 · Nghỉ thứ Hai</p></div>
        <div><h4>Liên hệ</h4><p>0235 3 910 818<br />datban@songtrang.vn</p></div>
      </div>
      <p className="ws01-ft__copy">© 2026 Sông Trăng Riverside · Thiết kế bởi DANAVA</p>
    </footer>
  );
}
function PageHero({ kick, title, lead, art }: { kick: string; title: React.ReactNode; lead: string; art?: React.ReactNode }) {
  return (
    <section className="ws01-ph">
      <div className="ws01-ph__sky" aria-hidden="true"><Moon className="ws01-ph__moon" /></div>
      <Lanterns />
      <div className="ws01-ph__in">
        <p className="ws01-kick" data-rv>{kick}</p>
        <h1 data-rv style={d(100)}>{title}</h1>
        <p className="ws01-lead" data-rv style={d(200)}>{lead}</p>
      </div>
      {art}
      <River className="ws01-ph__river" />
    </section>
  );
}
function Shell({ page, children }: { page: string; children: React.ReactNode }) {
  return (
    <main className="ws01 ws01-site">
      <DemoFx />
      <Header page={page} />
      {children}
      <Footer />
    </main>
  );
}

/* ---------- Trang chủ ---------- */
const SIGN = [
  ['Cao lầu lửa than', 'Sợi mì nước giếng Bá Lễ, xá xíu quay lò củi, rau Trà Quế', '185.000'],
  ['Cá thu nướng lá chuối', 'Cá thu Cửa Đại ướp mắm gừng, nướng trên than nhãn', '320.000'],
  ['Gỏi hoa chuối tôm đất', 'Hoa chuối rừng, tôm đất sông Thu, nước mắm me chua', '165.000'],
  ['Chè sen long nhãn', 'Hạt sen Huế, long nhãn Hưng Yên, đá bào hoa nhài', '75.000']
];
function Home() {
  return (
    <Shell page="">
      <section className="ws01-hero">
        <div className="ws01-hero__sky" aria-hidden="true">
          {Array.from({ length: 36 }, (_, i) => <i key={i} className="ws01-star" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 58}%`, animationDelay: `${(i % 9) * .4}s` }} />)}
          <div className="ws01-hero__moon"><span /></div>
        </div>
        <Lanterns />
        <div className="ws01-hero__in">
          <p className="ws01-kick" data-rv>Ẩm thực Việt tinh tế · bên sông Hoài</p>
          <h1 data-rv style={d(120)}>Bữa tối chậm rãi<br /><em>dưới ánh trăng</em> phố Hội</h1>
          <p className="ws01-lead" data-rv style={d(220)}>Thực đơn nếm thử chín món theo mùa, đèn lồng trôi trên mặt nước và tiếng đàn bầu khe khẽ — Sông Trăng là nơi những buổi tối trở thành kỷ niệm.</p>
          <div className="ws01-row" data-rv style={d(320)}>
            <Link className="ws01-btn" href={B + 'lien-he/'}>Đặt bàn bên sông</Link>
            <Link className="ws01-btn ws01-btn--ghost" href={B + 'dich-vu/'}>Xem thực đơn</Link>
          </div>
        </div>
        <Boat className="ws01-hero__boat" />
        <River className="ws01-hero__river" />
        <form className="ws01-qb" action={B + 'lien-he/'}>
          <label><small>Ngày</small><input type="text" defaultValue="Thứ Bảy, 19/12" /></label>
          <label><small>Giờ</small><input type="text" defaultValue="19:30" /></label>
          <label><small>Số khách</small><input type="text" defaultValue="2 người lớn" /></label>
          <label><small>Khu vực</small><input type="text" defaultValue="Sân hiên sát sông" /></label>
          <button className="ws01-btn" type="submit">Tìm bàn trống</button>
        </form>
      </section>

      <section className="ws01-sec ws01-exp">
        <div className="ws01-head" data-rv><p className="ws01-kick">Ba trải nghiệm</p><h2>Mỗi tối một cách <em>thưởng trăng</em></h2><Ornament /></div>
        <div className="ws01-exp__grid">
          {[
            ['Thực đơn nếm thử', '9 món theo mùa, kết hợp rượu nếp cẩm và trà sen do sommelier lựa chọn.', '1.450.000 ₫ / khách', 'a'],
            ['Bữa tối trên thuyền', 'Thuyền gỗ riêng trôi trên sông Hoài, thả hoa đăng và nghe đàn bầu.', '4.800.000 ₫ / thuyền', 'b'],
            ['Bàn bếp trưởng', 'Sáu ghế quanh bếp mở, xem bếp trưởng Minh Khoa chế biến tại chỗ.', '2.200.000 ₫ / khách', 'c']
          ].map(([t, p, price, v], i) => (
            <article key={t} className={`ws01-exp__card ws01-exp__card--${v}`} data-rv style={d(i * 120)}>
              <div className="ws01-exp__art" aria-hidden="true"><Moon className="ws01-exp__moon" /><i /><i /><i /></div>
              <h3>{t}</h3><p>{p}</p><b>{price}</b>
            </article>
          ))}
        </div>
      </section>

      <section className="ws01-sec ws01-sign">
        <div className="ws01-sign__intro" data-rv>
          <p className="ws01-kick">Món ký ức</p>
          <h2>Hương vị phố cổ,<br /><em>kể lại bằng lửa</em></h2>
          <p>Nguyên liệu đến từ chợ Hội An mỗi sáng, làng rau Trà Quế và những ghe cá Cửa Đại. Bếp trưởng giữ hồn món cũ, chỉ chạm nhẹ cách trình bày.</p>
          <Link className="ws01-link" href={B + 'dich-vu/'}>Toàn bộ thực đơn →</Link>
        </div>
        <div className="ws01-sign__grid">
          {SIGN.map(([n, p, price], i) => (
            <article key={n} className="ws01-dish" data-rv style={d(i * 100)}>
              <Plate v={i} />
              <h3>{n}</h3><p>{p}</p><b>{price} ₫</b>
            </article>
          ))}
        </div>
      </section>

      <section className="ws01-chef">
        <div className="ws01-chef__art" aria-hidden="true">
          <div className="ws01-chef__halo" />
          <svg viewBox="0 0 300 360" className="ws01-chef__fig">
            <path d="M150 40c-30 0-52 18-52 44 0 10 4 18 10 24-14 2-22 12-22 24h128c0-12-8-22-22-24 6-6 10-14 10-24 0-26-22-44-52-44z" fill="#f4ead4" />
            <circle cx="150" cy="168" r="44" fill="#e8c9a0" />
            <path d="M74 360c0-70 34-116 76-116s76 46 76 116z" fill="#f4ead4" />
            <path d="M150 250v110M128 280h44" stroke="#c9a15d" strokeWidth="3" />
          </svg>
        </div>
        <blockquote data-rv>
          <p className="ws01-kick">Bếp trưởng Trần Minh Khoa</p>
          <p className="ws01-chef__q">“Tôi nấu như cách bà ngoại kể chuyện bên bếp lửa: chậm, ấm, và luôn để dành một chút bất ngờ cho cuối bữa.”</p>
          <ul className="ws01-stats">
            <li><b data-count="">12</b><small>năm bên sông Hoài</small></li>
            <li><b data-count="">38</b><small>bàn mỗi tối</small></li>
            <li><b data-count="">4,9</b><small>điểm Google · 2.140 đánh giá</small></li>
          </ul>
        </blockquote>
      </section>

      <section className="ws01-sec ws01-rev">
        <div className="ws01-head" data-rv><p className="ws01-kick">Khách nói về chúng tôi</p><h2>Những buổi tối <em>đáng nhớ</em></h2><Ornament /></div>
        <div className="ws01-rev__grid">
          {[
            ['Lan Phương', 'Hà Nội', 'Ngồi sát sông lúc trăng lên, món cá thu nướng lá chuối ngon đến mức cả nhà gọi thêm đĩa thứ hai.'],
            ['Daniel K.', 'Melbourne', 'The tasting menu is a love letter to Hội An. Staff explained every dish with such warmth.'],
            ['Thảo Nguyên', 'TP.HCM', 'Kỷ niệm 5 năm cưới trên thuyền riêng, thả hoa đăng — chồng tôi khóc luôn. Cảm ơn Sông Trăng!']
          ].map(([n, c, q], i) => (
            <figure key={n} className="ws01-rev__card" data-rv style={d(i * 120)}>
              <div className="ws01-rev__stars">★★★★★</div>
              <blockquote>{q}</blockquote>
              <figcaption><i>{n[0]}</i><span><b>{n}</b><small>{c}</small></span></figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="ws01-event">
        <div className="ws01-event__in" data-rv>
          <p className="ws01-kick">Sự kiện đặc biệt</p>
          <h2>Đêm Rằm tháng Chạp<br /><em>— tiệc hoa đăng</em></h2>
          <p>Thực đơn 11 món, nhạc dân ca xứ Quảng và 200 hoa đăng thả cùng lúc trên sông. Chỉ 60 chỗ.</p>
          <Countdown className="ws01-cd" days={6} />
          <Link className="ws01-btn" href={B + 'lien-he/'}>Giữ chỗ ngay</Link>
        </div>
      </section>
    </Shell>
  );
}

/* ---------- Câu chuyện ---------- */
function About() {
  return (
    <Shell page="gioi-thieu">
      <PageHero kick="Câu chuyện Sông Trăng" title={<>Bắt đầu từ <em>một gánh cao lầu</em></>} lead="Năm 2014, bà Tư dọn gánh cao lầu nhỏ bên bến sông Hoài. Mười hai năm sau, gánh hàng ấy thành nhà hàng 38 bàn — nhưng công thức vẫn là của bà." />
      <section className="ws01-sec ws01-story">
        <div className="ws01-story__art" data-rv aria-hidden="true">
          <div className="ws01-story__arch"><Moon className="ws01-story__moon" /><Boat className="ws01-story__boat" /><River className="ws01-story__river" /></div>
          <span className="ws01-story__tag">Est. 2014</span>
        </div>
        <div className="ws01-story__txt" data-rv style={d(120)}>
          <p className="ws01-kick">Gốc rễ</p>
          <h2>Ba thế hệ, <em>một ngọn lửa</em></h2>
          <p>Bếp than nhãn chưa từng tắt từ ngày khai trương. Bà Tư truyền lửa cho con gái — chị Hạnh, rồi đến cháu ngoại là bếp trưởng Minh Khoa, người từng làm việc tại Paris và Tokyo trước khi trở về phố Hội.</p>
          <p>Chúng tôi tin bữa ăn ngon nhất là bữa ăn có câu chuyện: con cá ai đánh, bó rau ai trồng, chén nước mắm ủ bao lâu.</p>
          <div className="ws01-sig">Minh Khoa</div>
        </div>
      </section>
      <section className="ws01-sec ws01-tl">
        <div className="ws01-head" data-rv><p className="ws01-kick">Hành trình</p><h2>Mười hai mùa trăng</h2><Ornament /></div>
        <ol className="ws01-tl__list">
          {[
            ['2014', 'Gánh cao lầu bến sông', 'Bà Tư bán 40 tô mỗi tối dưới gốc bàng.'],
            ['2017', 'Căn nhà gỗ đầu tiên', 'Thuê lại nhà cổ 120 năm, mở 12 bàn.'],
            ['2020', 'Bếp trưởng trở về', 'Minh Khoa ra mắt thực đơn nếm thử đầu tiên.'],
            ['2023', 'Thuyền tối trên sông', 'Ba thuyền gỗ riêng cho tiệc 2–8 khách.'],
            ['2025', 'Michelin Selected', 'Được giới thiệu trong cẩm nang Michelin Việt Nam.'],
            ['2026', 'Vườn rau Trà Quế riêng', '1.200 m² rau thơm hữu cơ cung cấp cho bếp.']
          ].map(([y, t, p], i) => (
            <li key={y} data-rv style={d(i * 90)}><b>{y}</b><span className="ws01-tl__dot" /><div><h3>{t}</h3><p>{p}</p></div></li>
          ))}
        </ol>
      </section>
      <section className="ws01-sec ws01-team">
        <div className="ws01-head" data-rv><p className="ws01-kick">Những người giữ lửa</p><h2>Đội ngũ <em>Sông Trăng</em></h2><Ornament /></div>
        <div className="ws01-team__grid">
          {[['Trần Minh Khoa', 'Bếp trưởng', 'a'], ['Nguyễn Thị Hạnh', 'Người sáng lập', 'b'], ['Lê Bảo Châu', 'Sommelier trà & rượu', 'c'], ['Phạm Gia Huy', 'Bếp bánh & tráng miệng', 'd']].map(([n, r, v], i) => (
            <article key={n} className="ws01-team__card" data-rv style={d(i * 100)}>
              <div className={`ws01-team__av ws01-team__av--${v}`} aria-hidden="true"><span>{n.split(' ').slice(-1)[0][0]}</span></div>
              <h3>{n}</h3><p>{r}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="ws01-awards">
        {['Michelin Selected 2025', 'Tatler Best 2026', 'TripAdvisor Travellers’ Choice', 'Top 10 nhà hàng Hội An — VnExpress'].map(a => <span key={a}><Moon className="ws01-awards__m" />{a}</span>)}
      </section>
    </Shell>
  );
}

/* ---------- Thực đơn ---------- */
const MENU: [string, [string, string, string, string?][]][] = [
  ['Khai vị', [['Gỏi hoa chuối tôm đất', 'Hoa chuối rừng, tôm sông Thu, me chua', '165.000', 'Đặc trưng'], ['Bánh xèo tôm nhảy', 'Bột gạo xay đá, tôm nhảy, rau sống Trà Quế', '145.000'], ['Hoành thánh chiên Hội An', 'Sốt cà chua thơm, tôm thịt, hành phi', '125.000'], ['Nem lụi sả', 'Nướng trên ống sả, cuốn bánh tráng mè', '135.000']]],
  ['Món chính', [['Cao lầu lửa than', 'Xá xíu quay lò củi, nước giếng Bá Lễ', '185.000', 'Đặc trưng'], ['Cá thu nướng lá chuối', 'Mắm gừng, than nhãn, cơm gạo lứt', '320.000'], ['Gà Tam Kỳ xé phay', 'Gà thả vườn, rau răm, hành tây ngâm', '260.000'], ['Bò Lúc Lắc sốt tiêu Tiên Phước', 'Thăn bò Úc, tiêu xanh, khoai môn chiên', '390.000', 'Cay nhẹ']]],
  ['Món chay', [['Mì Quảng nấm rừng', 'Nước dùng rau củ hầm 6 giờ', '145.000', 'Chay'], ['Đậu hũ non sốt nấm đông cô', 'Đậu hũ làng Bàu, nấm hương', '135.000', 'Chay']]],
  ['Tráng miệng & đồ uống', [['Chè sen long nhãn', 'Đá bào hoa nhài', '75.000'], ['Bánh flan cà phê muối', 'Caramel đường thốt nốt', '85.000'], ['Trà sen Tây Hồ', 'Ấm nhỏ cho 2 người', '120.000'], ['Rượu nếp cẩm Hội An', 'Ly 60 ml, ướp lạnh', '95.000']]]
];
function Menu() {
  return (
    <Shell page="dich-vu">
      <PageHero kick="Thực đơn mùa đông 2026" title={<>Chín món, <em>một mùa trăng</em></>} lead="Thực đơn đổi theo mùa và theo con nước. Giá đã gồm VAT, chưa gồm phí phục vụ 5%." art={<div className="ws01-ph__plates" aria-hidden="true"><Plate v={1} /><Plate v={3} /><Plate v={4} /></div>} />
      <section className="ws01-sec ws01-menu">
        <div className="ws01-chips" data-rv>
          {['Tất cả', 'Khai vị', 'Món chính', 'Món chay', 'Tráng miệng', 'Đồ uống', 'Không gluten'].map((c, i) => <span key={c} className={i === 0 ? 'is-on' : ''}>{c}</span>)}
          <label className="ws01-search"><input type="search" placeholder="Tìm món: cao lầu, cá thu…" /></label>
        </div>
        <article className="ws01-tasting" data-rv>
          <div className="ws01-tasting__art" aria-hidden="true"><Plate v={2} className="ws01-tasting__p1" /><Plate v={5} className="ws01-tasting__p2" /><Moon className="ws01-tasting__m" /></div>
          <div>
            <p className="ws01-kick">Thực đơn nếm thử · 9 món</p>
            <h2>Hành trình <em>dọc sông Hoài</em></h2>
            <ol className="ws01-tasting__list">
              {['Trà gừng & bánh đa vừng', 'Gỏi hoa chuối tôm đất', 'Hoành thánh súp gà', 'Cao lầu lửa than', 'Sorbet chanh dây', 'Cá thu nướng lá chuối', 'Gà Tam Kỳ', 'Chè sen long nhãn', 'Kẹo mè xửng & trà sen'].map((m, i) => <li key={m}><b>{String(i + 1).padStart(2, '0')}</b>{m}</li>)}
            </ol>
            <div className="ws01-tasting__ft"><b>1.450.000 ₫ <small>/ khách</small></b><span>+ 650.000 ₫ kết hợp đồ uống</span><Link className="ws01-btn ws01-btn--sm" href={B + 'lien-he/'}>Đặt thực đơn này</Link></div>
          </div>
        </article>
        <div className="ws01-menu__cols">
          {MENU.map(([cat, items], ci) => (
            <section key={cat} className="ws01-menu__cat" data-rv style={d(ci * 80)}>
              <h3><Moon className="ws01-menu__m" />{cat}</h3>
              <ul>
                {items.map(([n, p, price, tag]) => (
                  <li key={n}>
                    <div className="ws01-menu__ln"><b>{n}</b>{tag && <em className={`ws01-tag ws01-tag--${tag === 'Chay' ? 'veg' : tag === 'Cay nhẹ' ? 'hot' : 'sig'}`}>{tag}</em>}<i /><strong>{price}</strong></div>
                    <p>{p}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <div className="ws01-sets">
          {[['Mâm sum vầy', '4–6 khách', '2.900.000'], ['Tiệc thuyền hoa đăng', '2–8 khách', '4.800.000'], ['Tiệc công ty', '20–60 khách', 'từ 650.000 / khách']].map(([t, s, p], i) => (
            <article key={t} className={`ws01-set ${i === 1 ? 'is-hot' : ''}`} data-rv style={d(i * 100)}>
              {i === 1 && <span className="ws01-set__badge">Được yêu thích</span>}
              <h3>{t}</h3><small>{s}</small><b>{p} ₫</b>
              <Link className={`ws01-btn ws01-btn--sm ${i === 1 ? '' : 'ws01-btn--ghost'}`} href={B + 'lien-he/'}>Đặt tiệc</Link>
            </article>
          ))}
        </div>
      </section>
    </Shell>
  );
}

/* ---------- Nhật ký bếp ---------- */
const POSTS = [
  ['Mùa cá thu Cửa Đại đã về', 'Nguyên liệu', '12/12/2026', 4],
  ['Cách ủ nước mắm gừng 90 ngày', 'Bí quyết bếp', '08/12/2026', 1],
  ['Đêm hoa đăng tháng 11 qua ống kính', 'Sự kiện', '02/12/2026', 3],
  ['Trà sen và nghệ thuật ướp hoa', 'Đồ uống', '27/11/2026', 5],
  ['Một ngày ở làng rau Trà Quế', 'Nguyên liệu', '20/11/2026', 2],
  ['Michelin Guide ghé thăm lần hai', 'Tin tức', '14/11/2026', 0]
] as const;
function News() {
  return (
    <Shell page="tin-tuc">
      <PageHero kick="Nhật ký bếp" title={<>Chuyện bên <em>bếp lửa</em></>} lead="Ghi chép về nguyên liệu, công thức, con người và những đêm trăng ở Sông Trăng." />
      <section className="ws01-sec ws01-news">
        <div className="ws01-chips" data-rv>{['Tất cả', 'Nguyên liệu', 'Bí quyết bếp', 'Sự kiện', 'Đồ uống', 'Tin tức'].map((c, i) => <span key={c} className={i === 0 ? 'is-on' : ''}>{c}</span>)}</div>
        <article className="ws01-feat" data-rv>
          <div className="ws01-feat__art" aria-hidden="true"><div className="ws01-feat__moon" /><Boat className="ws01-feat__boat" /><River className="ws01-feat__river" /><Lanterns /></div>
          <div className="ws01-feat__txt">
            <p className="ws01-kick">Nổi bật · Sự kiện · 15/12/2026</p>
            <h2>Hai trăm hoa đăng và một đêm <em>Rằm tháng Chạp</em></h2>
            <p>Chuẩn bị cho đêm tiệc lớn nhất năm: từ việc gấp hoa đăng bằng giấy dó, chọn bài dân ca, đến thực đơn 11 món được bếp trưởng thử nghiệm suốt ba tuần.</p>
            <div className="ws01-feat__by"><i>MK</i><span><b>Trần Minh Khoa</b><small>6 phút đọc</small></span></div>
          </div>
        </article>
        <div className="ws01-posts">
          {POSTS.map(([t, c, date, v], i) => (
            <article key={t} className="ws01-post" data-rv style={d((i % 3) * 100)}>
              <div className={`ws01-post__art ws01-post__art--${v}`} aria-hidden="true"><Plate v={v} /></div>
              <p className="ws01-post__meta"><span>{c}</span>{date}</p>
              <h3>{t}</h3>
              <span className="ws01-link">Đọc tiếp →</span>
            </article>
          ))}
        </div>
        <div className="ws01-pager" aria-label="Phân trang"><span className="is-on">1</span><span>2</span><span>3</span><span>…</span><span>8</span></div>
        <div className="ws01-nl" data-rv>
          <Moon className="ws01-nl__m" />
          <div><h3>Thư mỗi mùa trăng</h3><p>Nhận thực đơn mới và lời mời sự kiện trước mọi người 7 ngày.</p></div>
          <DemoForm className="ws01-nl__f"><input type="email" placeholder="Email của bạn" required /><button className="ws01-btn ws01-btn--sm" type="submit">Đăng ký</button></DemoForm>
        </div>
      </section>
    </Shell>
  );
}

/* ---------- Liên hệ & đặt bàn ---------- */
function Contact() {
  return (
    <Shell page="lien-he">
      <PageHero kick="Liên hệ & đặt bàn" title={<>Giữ cho bạn <em>một bàn bên sông</em></>} lead="Bàn sát sông thường kín trước 3 ngày vào cuối tuần. Đặt trước để chúng tôi chuẩn bị chu đáo nhất." />
      <section className="ws01-sec ws01-ct">
        <div className="ws01-ct__form" data-rv>
          <h2>Đặt bàn</h2>
          <p className="ws01-ct__note">Xác nhận qua Zalo trong 15 phút (17:00–22:00).</p>
          <DemoForm className="ws01-form" done="Cảm ơn bạn! Đây là form minh hoạ — trên website thật, yêu cầu đặt bàn sẽ về thẳng Zalo và email của nhà hàng.">
            <label><small>Họ tên</small><input required placeholder="Nguyễn Thu Hà" /></label>
            <label><small>Số điện thoại</small><input required placeholder="0905 xxx xxx" /></label>
            <label><small>Ngày</small><input type="date" defaultValue="2026-12-19" /></label>
            <label><small>Giờ</small><select defaultValue="19:30">{['17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00'].map(t => <option key={t}>{t}</option>)}</select></label>
            <label><small>Số khách</small><select defaultValue="2">{['1', '2', '3', '4', '5–8', 'Trên 8'].map(t => <option key={t}>{t}</option>)}</select></label>
            <label><small>Khu vực</small><select defaultValue="Sân hiên sát sông">{['Sân hiên sát sông', 'Tầng lầu ngắm phố', 'Phòng riêng', 'Thuyền riêng'].map(t => <option key={t}>{t}</option>)}</select></label>
            <label className="ws01-form__full"><small>Ghi chú (dịp đặc biệt, dị ứng…)</small><textarea rows={3} placeholder="Kỷ niệm ngày cưới, cần bánh nhỏ có nến…" /></label>
            <button className="ws01-btn ws01-form__full" type="submit">Gửi yêu cầu đặt bàn</button>
          </DemoForm>
        </div>
        <div className="ws01-ct__side">
          <div className="ws01-map" data-rv aria-label="Bản đồ minh hoạ">
            <svg viewBox="0 0 520 340" aria-hidden="true">
              <rect width="520" height="340" fill="#f2e8d4" />
              {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${i * 64 - 20} 0 L${i * 64 + 40} 340`} stroke="#e2d3b4" strokeWidth="10" />)}
              {Array.from({ length: 5 }, (_, i) => <path key={'h' + i} d={`M0 ${i * 60 + 20} L520 ${i * 60 + 2}`} stroke="#e2d3b4" strokeWidth="8" />)}
              <path d="M0 250 C 120 220 200 290 300 260 S 460 220 520 250 V340 H0Z" fill="#9fc6cf" />
              <path d="M0 262 C 120 232 200 302 300 272 S 460 232 520 262" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="2" strokeDasharray="10 12" />
              <path d="M120 0 L180 340" stroke="#fff" strokeWidth="14" />
              <path d="M0 120 L520 90" stroke="#fff" strokeWidth="14" />
              <text x="300" y="312" fontSize="13" fill="#3c6b78" fontStyle="italic">sông Hoài</text>
              <text x="196" y="80" fontSize="11" fill="#8a7250">Nguyễn Phúc Chu</text>
              <rect x="330" y="140" width="40" height="28" rx="4" fill="#e0b46a" opacity=".6" /><text x="320" y="186" fontSize="10" fill="#8a7250">Chùa Cầu</text>
            </svg>
            <div className="ws01-map__pin"><Moon className="ws01-map__m" /><b>Sông Trăng</b></div>
          </div>
          <div className="ws01-info">
            {[['Địa chỉ', '18 Nguyễn Phúc Chu, An Hội, Hội An'], ['Đặt bàn', '0235 3 910 818 · Zalo 0905 910 818'], ['Email', 'datban@songtrang.vn'], ['Đỗ xe', 'Bãi xe An Hội, đi bộ 3 phút qua cầu']].map(([k, v], i) => (
              <div key={k} data-rv style={d(i * 80)}><small>{k}</small><b>{v}</b></div>
            ))}
          </div>
          <div className="ws01-hours" data-rv>
            <h3>Giờ mở cửa</h3>
            {[['Thứ Hai', 'Nghỉ'], ['Thứ Ba – Thứ Năm', '17:00 – 22:30'], ['Thứ Sáu – Thứ Bảy', '17:00 – 23:30'], ['Chủ Nhật', '11:00 – 14:00 · 17:00 – 22:30']].map(([k, v]) => <p key={k}><span>{k}</span><b>{v}</b></p>)}
          </div>
        </div>
      </section>
      <section className="ws01-sec ws01-faq">
        <div className="ws01-head" data-rv><p className="ws01-kick">Câu hỏi thường gặp</p><h2>Trước khi <em>ghé thăm</em></h2><Ornament /></div>
        {[
          ['Có cần đặt cọc khi đặt bàn không?', 'Bàn thường không cần cọc. Thuyền riêng và tiệc trên 8 khách cọc 30% qua chuyển khoản hoặc VNPAY.'],
          ['Nhà hàng có món cho trẻ em và người ăn chay?', 'Có thực đơn trẻ em và 8 món chay riêng, bếp nấu chay tách biệt.'],
          ['Tôi có thể mang bánh kem hoặc rượu riêng?', 'Được. Phí phục vụ bánh 50.000 ₫, mở rượu 200.000 ₫/chai.'],
          ['Hủy bàn trước bao lâu?', 'Vui lòng báo trước 3 giờ. Tiệc thuyền hủy trước 24 giờ được hoàn cọc 100%.']
        ].map(([q, a]) => <details key={q} className="ws01-faq__it" data-rv><summary>{q}</summary><p>{a}</p></details>)}
      </section>
    </Shell>
  );
}

export function NhaHangSite({ page }: { page: string }) {
  switch (page) {
    case 'gioi-thieu': return <About />;
    case 'dich-vu': return <Menu />;
    case 'tin-tuc': return <News />;
    case 'lien-he': return <Contact />;
    default: return <Home />;
  }
}
