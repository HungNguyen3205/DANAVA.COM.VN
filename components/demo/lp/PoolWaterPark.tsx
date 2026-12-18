/** Landing page "Splash Bùm! Water Park" — công viên nước, bán vé combo hè, phong cách pop-art (app/demo/lp/pool-water-park.css). */
import { DemoFx, DemoForm, Countdown } from '../fx';

const RIDES = [
  { n: 'Ống trượt Xoắn Ốc', d: 'Cao 18 m, 3 vòng xoắn trong bóng tối.', h: '≥ 1,3 m', c: 'pink' },
  { n: 'Biển Sóng Bùm', d: 'Sóng nhân tạo cao 1,5 m mỗi 10 phút.', h: 'Mọi lứa tuổi', c: 'cyan' },
  { n: 'Dòng Sông Lười', d: '400 m thả phao trôi quanh công viên.', h: 'Mọi lứa tuổi', c: 'lime' },
  { n: 'Phễu Khổng Lồ', d: 'Lao vào phễu 12 m rồi văng lên vách.', h: '≥ 1,4 m', c: 'yellow' },
  { n: 'Lâu Đài Té Nước', d: 'Xô nước 1.000 lít đổ ụp mỗi 5 phút.', h: 'Trẻ em', c: 'cyan' },
  { n: 'Đường Đua Thảm', d: '6 làn trượt nằm sấp, ai về nhất?', h: '≥ 1,1 m', c: 'pink' }
];
const TICKETS = [
  { n: 'Vé lẻ', who: 'Người lớn / trẻ em > 1,4 m', p: '199K', o: '260K', l: ['Chơi không giới hạn', 'Tủ đồ cá nhân'] },
  { n: 'Combo Hè 4 người', who: '2 người lớn + 2 trẻ em', p: '590K', o: '980K', l: ['4 vé vào cổng', '4 suất ăn trưa + nước', '1 lều nghỉ trong ngày', 'Ảnh lướt sóng miễn phí'], hot: true },
  { n: 'Thẻ mùa hè', who: 'Chơi cả mùa 06 – 08', p: '890K', o: '1.500K', l: ['Vào cổng không giới hạn', 'Giảm 20% đồ ăn'] }
];
const REVIEWS = [
  { q: 'Con mình hét cả ngày ở Biển Sóng Bùm, về tới nhà vẫn còn kể!', n: 'Chị Thảo · Thủ Đức' },
  { q: 'Combo 4 người quá hời, ăn trưa ngon, lều mát, không phải chen chỗ.', n: 'Anh Hiếu · Biên Hoà' },
  { q: 'Ống xoắn ốc tối thui, trượt xong muốn đi lại liền 5 lần!', n: 'Bảo Ngọc · 16 tuổi' }
];
const FAQ = [
  { q: 'Trẻ em dưới 1 m có phải mua vé không?', a: 'Không. Bé dưới 1 m vào cổng miễn phí khi đi cùng người lớn có vé.' },
  { q: 'Có được mang đồ ăn vào không?', a: 'Bạn được mang nước lọc và đồ ăn cho bé. Đồ ăn, thức uống khác vui lòng dùng tại khu ẩm thực.' },
  { q: 'Vé combo dùng ngày nào cũng được?', a: 'Vé có giá trị một ngày bất kỳ từ 01/06 đến 31/08/2027, kể cả cuối tuần và ngày lễ.' }
];

export function PoolWaterParkDemo() {
  return (
    <main className="lp-b5">
      <DemoFx />
      <header className="lp-b5-nav">
        <a className="lp-b5-logo" href="#top">Splash<b>Bùm!</b></a>
        <nav className="lp-b5-links"><a href="#tro-choi">Trò chơi</a><a href="#ve">Giá vé</a><a href="#hoi-dap">Hỏi đáp</a></nav>
        <a className="lp-b5-btn lp-b5-btn--sm" href="#mua-ve">Mua vé</a>
      </header>

      <section className="lp-b5-hero" id="top">
        <div className="lp-b5-dots" aria-hidden="true" />
        <div className="lp-b5-wrap lp-b5-hero__grid">
          <div className="lp-b5-hero__txt">
            <p className="lp-b5-chip">Mở cửa mùa hè 2027 · 8:00 – 18:00</p>
            <h1><span className="lp-b5-h1-a">Hè này</span><span className="lp-b5-h1-b">ướt sũng</span><span className="lp-b5-h1-c">cả nhà!</span></h1>
            <p className="lp-b5-lead">24 trò chơi nước, biển sóng nhân tạo lớn nhất miền Nam. Combo 4 người chỉ 590K — đã gồm ăn trưa và lều nghỉ.</p>
            <div className="lp-b5-row"><a className="lp-b5-btn" href="#mua-ve">Mua vé combo hè</a><a className="lp-b5-btn lp-b5-btn--alt" href="#tro-choi">Xem trò chơi</a></div>
          </div>
          <div className="lp-b5-art" aria-hidden="true">
            <svg viewBox="0 0 400 420" className="lp-b5-slide">
              <path d="M330 20 C 380 120, 80 110, 110 200 S 360 260, 300 340 S 120 380, 40 400" className="lp-b5-slide__out" />
              <path d="M330 20 C 380 120, 80 110, 110 200 S 360 260, 300 340 S 120 380, 40 400" className="lp-b5-slide__in" />
              <path d="M330 20 C 380 120, 80 110, 110 200 S 360 260, 300 340 S 120 380, 40 400" className="lp-b5-slide__flow" />
            </svg>
            <div className="lp-b5-sticker lp-b5-sticker--1"><b>-40%</b>vé combo</div>
            <div className="lp-b5-sticker lp-b5-sticker--2">SPLASH!</div>
            <div className="lp-b5-sticker lp-b5-sticker--3"><b>24</b>trò chơi</div>
          </div>
        </div>
        <svg className="lp-b5-wavy" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40 Q 60 0 120 40 T 240 40 T 360 40 T 480 40 T 600 40 T 720 40 T 840 40 T 960 40 T 1080 40 T 1200 40 T 1320 40 T 1440 40 V80 H0z" /></svg>
      </section>

      <div className="lp-b5-marquee" aria-hidden="true"><div>{Array.from({ length: 2 }).map((_, k) => <span key={k}>TRƯỢT ✦ TÉ NƯỚC ✦ LƯỚT SÓNG ✦ THẢ PHAO ✦ HÉT THẬT TO ✦ </span>)}</div></div>

      <section className="lp-b5-sale">
        <div className="lp-b5-wrap lp-b5-sale__in" data-rv>
          <div><p className="lp-b5-sale__k">Summer Sale</p><h2>Giảm 40% vé combo — kết thúc sau</h2></div>
          <Countdown days={5} className="lp-b5-cd" />
        </div>
        <ul className="lp-b5-wrap lp-b5-nums">
          <li><b data-count="">24</b><span>trò chơi nước</span></li>
          <li><b data-count="">350.000</b><span>lượt khách mùa trước</span></li>
          <li><b data-count="">40</b><span>cứu hộ có chứng chỉ</span></li>
        </ul>
      </section>

      <section className="lp-b5-sec" id="tro-choi">
        <div className="lp-b5-wrap">
          <h2 className="lp-b5-title" data-rv>Chơi gì <span className="lp-b5-tag">hôm nay?</span></h2>
          <div className="lp-b5-rides">
            {RIDES.map((r, i) => (
              <article key={i} className={`lp-b5-ride lp-b5-ride--${r.c}`} data-rv style={{ ['--d' as string]: `${i * 80}ms` }}>
                <span className="lp-b5-ride__no">{String(i + 1).padStart(2, '0')}</span>
                <h3>{r.n}</h3><p>{r.d}</p>
                <span className="lp-b5-ride__h">{r.h}</span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-b5-sec lp-b5-tix" id="ve">
        <div className="lp-b5-wrap">
          <h2 className="lp-b5-title lp-b5-title--light" data-rv>Chọn vé <span className="lp-b5-tag">bùm ngay</span></h2>
          <div className="lp-b5-tickets">
            {TICKETS.map((t, i) => (
              <article key={i} className={`lp-b5-ticket${t.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                <div className="lp-b5-ticket__main">
                  {t.hot && <p className="lp-b5-ticket__hot">Bán chạy số 1</p>}
                  <h3>{t.n}</h3><p className="lp-b5-ticket__who">{t.who}</p>
                  <ul>{t.l.map((x, j) => <li key={j}>{x}</li>)}</ul>
                </div>
                <div className="lp-b5-ticket__stub">
                  <s>{t.o}</s><b>{t.p}</b>
                  <a className="lp-b5-btn lp-b5-btn--sm" href="#mua-ve">Chọn vé</a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-b5-sec">
        <div className="lp-b5-wrap">
          <h2 className="lp-b5-title" data-rv>Khách <span className="lp-b5-tag">la hét</span> nói gì</h2>
          <div className="lp-b5-bubbles">
            {REVIEWS.map((r, i) => <figure key={i} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}><blockquote>{r.q}</blockquote><figcaption>{r.n}</figcaption></figure>)}
          </div>
        </div>
      </section>

      <section className="lp-b5-sec lp-b5-faq" id="hoi-dap">
        <div className="lp-b5-wrap lp-b5-faq__in">
          <h2 className="lp-b5-title" data-rv>Hỏi <span className="lp-b5-tag">nhanh</span></h2>
          {FAQ.map((f, i) => <details key={i} data-rv open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}
        </div>
      </section>

      <section className="lp-b5-buy" id="mua-ve">
        <div className="lp-b5-wrap lp-b5-buy__grid">
          <div data-rv>
            <h2>Giữ vé combo<br />giá <mark>590K</mark></h2>
            <p className="lp-b5-lead">Để lại số điện thoại, nhân viên gửi mã vé qua Zalo trong 5 phút. Thanh toán khi nhận mã, đổi ngày miễn phí.</p>
          </div>
          <DemoForm className="lp-b5-form" done="Bùm! Đã nhận yêu cầu. Đây là form minh hoạ — trên website thật, yêu cầu mua vé sẽ về thẳng Zalo và email của công viên.">
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại (Zalo)" aria-label="Số điện thoại" />
            <div className="lp-b5-form__row">
              <input name="date" type="date" aria-label="Ngày đi" />
              <select name="qty" defaultValue="" aria-label="Số combo"><option value="" disabled>Số combo</option><option>1 combo (4 người)</option><option>2 combo (8 người)</option><option>3 combo trở lên</option></select>
            </div>
            <button className="lp-b5-btn" type="submit">Mua vé combo hè</button>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-b5-foot"><span className="lp-b5-logo">Splash<b>Bùm!</b></span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-b5-sticky" href="#mua-ve">Mua vé combo hè · 590K</a>
    </main>
  );
}
