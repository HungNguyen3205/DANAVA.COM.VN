/** Landing page "Skyline 27 Rooftop Pool" — hồ bơi vô cực tầng thượng, bán vé day-pass & pool bar (app/demo/lp/pool-rooftop.css). */
import { DemoFx, DemoForm } from '../fx';

const DAY = [
  { h: '09:00', t: 'Bơi buổi sáng', d: 'Nước mát, hồ vắng, cà phê phin miễn phí.' },
  { h: '13:00', t: 'Trưa trên ghế mây', d: 'Gọi món tại ghế, khăn lạnh mỗi giờ.' },
  { h: '17:30', t: 'Giờ vàng hoàng hôn', d: 'Mặt trời lặn ngay mép hồ vô cực.' },
  { h: '20:00', t: 'Đêm & DJ acoustic', d: 'Hồ sáng đèn, cocktail và nhạc sống.' }
];
const PASSES = [
  { n: 'Sunrise', t: '09:00 – 16:00', p: '450K', l: ['Ghế tắm nắng tiêu chuẩn', 'Khăn & tủ đồ', '1 nước ép mát lạnh'] },
  { n: 'Golden Hour', t: '15:00 – 22:00', p: '790K', l: ['Ghế hàng đầu sát mép hồ', '2 cocktail đặc biệt', 'Đĩa tapas hoàng hôn', 'Áo choàng & dép'], hot: true },
  { n: 'Cabana đôi', t: 'Cả ngày · 2 khách', p: '2.400K', l: ['Lều cabana riêng có rèm', 'Chai vang sủi tăm', 'Phục vụ riêng tại lều'] }
];
const MENU = [
  { n: 'Hoàng hôn Sài Gòn', d: 'Rum, chanh dây, cam đỏ, tiêu hồng', p: '185' },
  { n: 'Mép Hồ Vô Cực', d: 'Gin, dưa leo, tonic hoa cúc', p: '175' },
  { n: 'Tím Tầng 27', d: 'Vodka, đậu biếc, vải, sả', p: '190' },
  { n: 'Dừa Muối Khói', d: 'Mezcal, nước dừa, muối ớt', p: '210' },
  { n: 'Spritz Bưởi Hồng', d: 'Aperol, bưởi hồng, prosecco', p: '180' },
  { n: 'Không cồn: Mây Hồng', d: 'Dâu tây, húng quế, soda', p: '120' }
];
const FAQ = [
  { q: 'Khách không lưu trú tại khách sạn có mua day-pass được không?', a: 'Được. Day-pass mở cho mọi khách từ 12 tuổi trở lên, giới hạn 60 vé mỗi ngày để hồ luôn thoáng.' },
  { q: 'Trời mưa thì sao?', a: 'Nếu mưa quá 2 giờ trong khung giờ vé, chúng tôi đổi sang ngày khác hoặc hoàn 100% tiền vé.' },
  { q: 'Có quy định trang phục không?', a: 'Đồ bơi trong khu hồ; sau 19:00 khu bar áp dụng trang phục lịch sự thoải mái (smart casual).' }
];

export function PoolRooftopDemo() {
  return (
    <main className="lp-b2">
      <DemoFx />
      <header className="lp-b2-nav">
        <a className="lp-b2-logo" href="#top">Skyline<b>27</b></a>
        <span className="lp-b2-nav__tag">Rooftop Pool · Bar</span>
        <a className="lp-b2-btn lp-b2-btn--sm" href="#dat-ve">Đặt vé day-pass</a>
      </header>

      <section className="lp-b2-hero" id="top">
        <div className="lp-b2-hero__in">
          <p className="lp-b2-eyebrow" data-rv>Tầng 27 · Khách sạn Aurelia · Quận 1</p>
          <h1 data-rv>Bơi giữa <em>bầu trời</em><br />ngắm thành phố lên đèn</h1>
          <p className="lp-b2-lead" data-rv>Hồ bơi vô cực dài 32 m cao nhất trung tâm, mở cho khách ngoài với vé day-pass giới hạn 60 người mỗi ngày.</p>
          <div className="lp-b2-cta" data-rv><a className="lp-b2-btn" href="#dat-ve">Đặt vé day-pass</a><a className="lp-b2-link" href="#ve">Xem 3 hạng vé</a></div>
        </div>
        <div className="lp-b2-sky" aria-hidden="true"><span className="lp-b2-sundisc" /></div>
        <svg className="lp-b2-city" viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 220V150h60v-40h40v60h50V90h30V60h20v30h30v80h60v-50h40v20h50V40h16V20h8v20h16v130h40v-60h70v40h40V80h40v-30h30v30h30v100h50v-70h60v40h40V60h20V40h30v20h20v110h70v-50h50v30h60V100h40v-30h40v30h30v70h60v-40h40V70h30v100h60V120h50v100z" fill="#2b1a46" />
          <g fill="#ffcf9a" opacity=".7">{Array.from({ length: 40 }).map((_, i) => <rect key={i} x={20 + i * 35} y={120 + ((i * 37) % 60)} width="5" height="7" />)}</g>
        </svg>
        <div className="lp-b2-pool" aria-hidden="true"><span className="lp-b2-reflect" /><span className="lp-b2-glint" /></div>
        <ul className="lp-b2-facts">
          <li><b data-count="">27</b><span>tầng — view 360° sông Sài Gòn</span></li>
          <li><b data-count="">32</b><span>mét hồ vô cực nước mặn</span></li>
          <li><b data-count="">60</b><span>vé mỗi ngày, không chen chúc</span></li>
          <li><b>4,8★</b><span>từ 2.100 đánh giá</span></li>
        </ul>
      </section>

      <section className="lp-b2-sec lp-b2-day">
        <div className="lp-b2-wrap">
          <h2 data-rv>Một ngày <em>ở độ cao 98 mét</em></h2>
          <ol className="lp-b2-time">
            {DAY.map((d, i) => <li key={i} data-rv style={{ ['--d' as string]: `${i * 120}ms`, ['--i' as string]: i }}><time>{d.h}</time><h3>{d.t}</h3><p>{d.d}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="lp-b2-sec lp-b2-passes" id="ve">
        <div className="lp-b2-wrap">
          <p className="lp-b2-eyebrow lp-b2-center" data-rv>Day-pass · đã gồm phí dịch vụ</p>
          <h2 className="lp-b2-center" data-rv>Chọn khung giờ <em>của riêng bạn</em></h2>
          <div className="lp-b2-arches">
            {PASSES.map((p, i) => (
              <article key={i} className={p.hot ? 'is-hot' : ''} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                {p.hot && <p className="lp-b2-arches__flag">Được chọn nhiều nhất</p>}
                <h3>{p.n}</h3><p className="lp-b2-arches__t">{p.t}</p>
                <p className="lp-b2-arches__p">{p.p}</p>
                <ul>{p.l.map((x, j) => <li key={j}>{x}</li>)}</ul>
                <a className={`lp-b2-btn${p.hot ? '' : ' lp-b2-btn--line'}`} href="#dat-ve">Giữ chỗ</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-b2-sec lp-b2-bar">
        <div className="lp-b2-wrap lp-b2-bar__grid">
          <div className="lp-b2-glass" aria-hidden="true">
            <svg viewBox="0 0 240 320"><defs><linearGradient id="lp-b2-drink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffb38a" /><stop offset=".55" stopColor="#ff6f91" /><stop offset="1" stopColor="#7b4fbf" /></linearGradient></defs>
              <circle cx="170" cy="70" r="34" fill="#ffd27f" stroke="#fff4ea" strokeWidth="5" /><path d="M170 36v68M136 70h68M146 46l48 48M194 46l-48 48" stroke="#ffb347" strokeWidth="3" />
              <path d="M40 80h160l-70 110z" fill="url(#lp-b2-drink)" stroke="#fff4ea" strokeWidth="5" strokeLinejoin="round" />
              <path d="M130 190v96M80 290h100" stroke="#fff4ea" strokeWidth="6" strokeLinecap="round" /><path d="M150 30l-40 120" stroke="#fff4ea" strokeWidth="5" strokeLinecap="round" /></svg>
          </div>
          <div>
            <p className="lp-b2-eyebrow" data-rv>Pool bar · 15:00 – 24:00</p>
            <h2 data-rv>Thực đơn <em>hoàng hôn</em></h2>
            <ul className="lp-b2-menu">
              {MENU.map((m, i) => <li key={i} data-rv style={{ ['--d' as string]: `${i * 70}ms` }}><div className="lp-b2-menu__row"><h3>{m.n}</h3><i aria-hidden="true" /><b>{m.p}K</b></div><p>{m.d}</p></li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className="lp-b2-sec lp-b2-quote">
        <div className="lp-b2-wrap">
          <blockquote data-rv>“Đứng ở mép hồ lúc 18 giờ, mặt trời rơi thẳng xuống dòng sông. Đáng từng đồng của vé Golden Hour.”</blockquote>
          <p className="lp-b2-quote__by" data-rv>— Minh Thư, blogger du lịch · Golden Hour pass</p>
          <div className="lp-b2-minis">
            <figure data-rv><blockquote>“Cabana riêng tư, phục vụ tinh tế. Kỷ niệm ngày cưới hoàn hảo.”</blockquote><figcaption>Anh Tuấn & chị Vy</figcaption></figure>
            <figure data-rv style={{ ['--d' as string]: '120ms' }}><blockquote>“Đi buổi sáng rất vắng, nước mát, view đẹp hơn cả ảnh.”</blockquote><figcaption>Chị Lan Anh, khách công tác</figcaption></figure>
          </div>
        </div>
      </section>

      <section className="lp-b2-sec lp-b2-faq">
        <div className="lp-b2-wrap lp-b2-faq__in">
          <h2 className="lp-b2-center" data-rv>Trước khi <em>lên tầng 27</em></h2>
          {FAQ.map((f, i) => <details key={i} data-rv open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}
        </div>
      </section>

      <section className="lp-b2-book" id="dat-ve">
        <div className="lp-b2-wrap lp-b2-book__grid">
          <div data-rv>
            <h2>Giữ ghế <em>sát mép trời</em></h2>
            <p className="lp-b2-lead">Thanh toán tại quầy lễ tân. Đặt trước 48 giờ được tặng thêm một ly cocktail chào mừng.</p>
          </div>
          <DemoForm className="lp-b2-form" done="Đã giữ chỗ! Đây là form minh hoạ — trên website thật, yêu cầu đặt vé sẽ về thẳng Zalo và email của khách sạn.">
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <div className="lp-b2-form__row">
              <input name="date" type="date" aria-label="Ngày đến" />
              <select name="pass" defaultValue="" aria-label="Hạng vé"><option value="" disabled>Hạng vé</option><option>Sunrise</option><option>Golden Hour</option><option>Cabana đôi</option></select>
            </div>
            <button className="lp-b2-btn" type="submit">Đặt vé day-pass</button>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-b2-foot"><span className="lp-b2-logo">Skyline<b>27</b></span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-b2-sticky" href="#dat-ve">Đặt vé day-pass · từ 450K</a>
    </main>
  );
}
