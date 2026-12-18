/** Landing page "Bơi Lội Cá Heo Nhỏ" — học bơi cấp tốc 10 buổi cho trẻ em & người lớn (app/demo/lp/pool-hoc-boi.css). */
import { DemoFx, DemoForm, Countdown } from '../fx';

const LEVELS = [
  { ic: '⭐', n: 'Sao Biển', d: 'Làm quen nước, thở bong bóng, nổi ngửa có hỗ trợ.', c: '#ffd60a' },
  { ic: '🐟', n: 'Cá Con', d: 'Lướt nước, đạp chân ếch, tự nổi 10 giây.', c: '#7ae0f5' },
  { ic: '🦦', n: 'Rái Cá', d: 'Bơi ếch 15 m liên tục, xoay người thở đúng nhịp.', c: '#ff8fa3' },
  { ic: '🐬', n: 'Cá Heo', d: 'Bơi ếch & sải 25 m, đứng nước, kỹ năng tự cứu.', c: '#4cc9f0' }
];
const WHY = [
  { b: '1 : 4', t: 'Lớp siêu nhỏ', d: 'Mỗi huấn luyện viên kèm tối đa 4 học viên, luôn trong tầm tay.' },
  { b: '32°C', t: 'Nước ấm quanh năm', d: 'Hồ trong nhà có mái che, lọc muối khoáng, không cay mắt.' },
  { b: '10', t: 'Buổi là biết bơi', d: 'Chưa bơi được 15 m sau 10 buổi — học lại miễn phí tới khi được.' },
  { b: '1,2 m', t: 'Hồ nông cho bé', d: 'Hồ riêng cho trẻ 4–10 tuổi, tách biệt hồ người lớn.' }
];
const PLAN = [
  { s: 'Buổi 1–2', t: 'Bạn với nước', d: 'Úp mặt, thổi bong bóng, nổi sao biển.' },
  { s: 'Buổi 3–5', t: 'Chân & tay', d: 'Đạp chân ếch, quạt tay, lướt có ván.' },
  { s: 'Buổi 6–8', t: 'Thở nhịp nhàng', d: 'Phối hợp tay – chân – thở, bơi 10 m.' },
  { s: 'Buổi 9–10', t: 'Về đích 15 m', d: 'Bơi độc lập, tự cứu, nhận huy hiệu.' }
];
const PRICES = [
  { n: 'Bé tự tin', a: 'Trẻ 4–12 tuổi', p: '1.890.000', l: ['10 buổi × 45 phút', 'Lớp 1 HLV : 4 bé', 'Phao, kính bơi miễn phí', 'Ảnh & video tiến bộ gửi bố mẹ'] },
  { n: 'Cấp tốc 1 kèm 1', a: 'Mọi lứa tuổi', p: '3.490.000', l: ['10 buổi × 60 phút', 'HLV riêng, chọn giờ linh hoạt', 'Cam kết bơi 25 m', 'Học lại miễn phí nếu chưa đạt'], hot: true },
  { n: 'Người lớn sợ nước', a: 'Từ 16 tuổi', p: '2.290.000', l: ['10 buổi × 60 phút', 'Lớp 1 HLV : 3 học viên', 'Giờ tối 18:00 – 21:00', 'Vượt nỗi sợ nước từng bước'] }
];
const REVIEWS = [
  { q: 'Bé Na nhà mình sợ nước tới mức khóc ở bậc thang. Buổi thứ 7 con đã tự bơi qua hồ và đòi đi bơi mỗi ngày!', n: 'Chị Thu Trang', r: 'Mẹ bé Na, 5 tuổi' },
  { q: '34 tuổi mới học bơi, ngại lắm. Lớp toàn người lớn, thầy kiên nhẫn, 10 buổi là mình bơi ếch được 25 m.', n: 'Anh Quốc Bảo', r: 'Lớp người lớn' },
  { q: 'Nước ấm, sạch, có phòng tắm nước nóng riêng cho bé. Mỗi buổi đều có video gửi qua Zalo nên rất yên tâm.', n: 'Chị Hồng Nhung', r: 'Mẹ bé Bin & bé Bơ' }
];
const FAQ = [
  { q: 'Bé mấy tuổi thì học được?', a: 'Từ 4 tuổi. Bé 3 tuổi có thể học lớp làm quen nước cùng bố hoặc mẹ vào cuối tuần.' },
  { q: 'Nếu bé nghỉ một buổi thì sao?', a: 'Báo trước 3 giờ, trung tâm xếp học bù vào lớp cùng cấp độ trong tuần.' },
  { q: 'Cam kết "biết bơi" được hiểu thế nào?', a: 'Tự bơi 15 m (gói nhóm) hoặc 25 m (gói 1 kèm 1) không phao. Chưa đạt thì học thêm miễn phí.' }
];

export function PoolHocBoiDemo() {
  return (
    <main className="lp-b1">
      <DemoFx />
      <header className="lp-b1-nav">
        <a className="lp-b1-logo" href="#top"><i aria-hidden="true">🐬</i>Cá Heo Nhỏ<small>swim school</small></a>
        <nav className="lp-b1-links"><a href="#cap-do">Cấp độ</a><a href="#lo-trinh">Lộ trình</a><a href="#hoc-phi">Học phí</a></nav>
        <a className="lp-b1-btn lp-b1-btn--sm" href="#dang-ky">Đăng ký học thử</a>
      </header>

      <section className="lp-b1-hero" id="top">
        <div className="lp-b1-sun" aria-hidden="true" />
        <div className="lp-b1-ring" aria-hidden="true" />
        <div className="lp-b1-wrap lp-b1-hero__in">
          <p className="lp-b1-pill">Khoá hè 2027 · khai giảng mỗi thứ Hai</p>
          <h1>10 buổi<br /><mark>biết bơi</mark><span className="lp-b1-h1-sm">— hoặc học lại miễn phí</span></h1>
          <p className="lp-b1-lead">Học bơi cấp tốc cho bé từ 4 tuổi và người lớn sợ nước. Hồ nước ấm 32°C trong nhà, lớp tối đa 4 người, huấn luyện viên có chứng chỉ cứu hộ.</p>
          <div className="lp-b1-cta"><a className="lp-b1-btn" href="#dang-ky">Đăng ký học bơi</a><a className="lp-b1-btn lp-b1-btn--ghost" href="#lo-trinh">Xem lộ trình 10 buổi</a></div>
          <ul className="lp-b1-stats">
            <li><b data-count="">4.200</b>+<small>học viên đã biết bơi</small></li>
            <li><b data-count="">98</b>%<small>đạt mục tiêu sau 10 buổi</small></li>
            <li><b data-count="">12</b><small>năm dạy bơi</small></li>
          </ul>
        </div>
        <div className="lp-b1-water" aria-hidden="true">
          <svg className="lp-b1-swimmer" viewBox="0 0 220 90"><circle cx="186" cy="34" r="16" fill="#ffcf9e" /><path d="M171 30a16 16 0 0 1 30-4l-30 6z" fill="#ff4d6d" /><rect x="178" y="28" width="18" height="7" rx="3.5" fill="#023e8a" /><path d="M20 52c40-10 90-14 150-8" stroke="#ffcf9e" strokeWidth="16" strokeLinecap="round" fill="none" /><path d="M150 44c10-24 30-38 46-40" stroke="#ffcf9e" strokeWidth="10" strokeLinecap="round" fill="none" /><path d="M60 50h70" stroke="#ff4d6d" strokeWidth="17" strokeLinecap="round" /></svg>
          <div className="lp-b1-wave lp-b1-wave--1" /><div className="lp-b1-wave lp-b1-wave--2" /><div className="lp-b1-wave lp-b1-wave--3" />
          {Array.from({ length: 10 }).map((_, i) => <i key={i} className="lp-b1-bub" style={{ left: `${6 + i * 9.5}%`, ['--d' as string]: `${(i * 0.7) % 5}s`, ['--s' as string]: `${8 + (i % 4) * 6}px` }} />)}
        </div>
      </section>

      <div className="lp-b1-lane" aria-hidden="true" />
      <section className="lp-b1-sec lp-b1-why">
        <div className="lp-b1-wrap">
          <h2 data-rv>Vì sao bố mẹ <mark>yên tâm</mark> gửi con</h2>
          <div className="lp-b1-why__grid">
            {WHY.map((w, i) => <article key={i} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}><b>{w.b}</b><h3>{w.t}</h3><p>{w.d}</p></article>)}
          </div>
        </div>
      </section>

      <section className="lp-b1-sec lp-b1-levels" id="cap-do">
        <div className="lp-b1-wrap">
          <p className="lp-b1-kick" data-rv>Hệ thống huy hiệu 4 cấp độ</p>
          <h2 data-rv>Mỗi bước tiến là một <mark>huy hiệu</mark></h2>
          <ol className="lp-b1-badges">
            {LEVELS.map((l, i) => (
              <li key={i} data-rv style={{ ['--d' as string]: `${i * 110}ms`, ['--c' as string]: l.c }}>
                <div className="lp-b1-badge"><span className="lp-b1-badge__ic" aria-hidden="true">{l.ic}</span><span className="lp-b1-badge__lv">Cấp {i + 1}</span></div>
                <h3>{l.n}</h3><p>{l.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-b1-sec lp-b1-pool" id="lo-trinh">
        <div className="lp-b1-wrap">
          <h2 data-rv>Lộ trình <mark>10 buổi</mark> trong 4 làn bơi</h2>
          <div className="lp-b1-lanes">
            {PLAN.map((p, i) => (
              <div key={i} className="lp-b1-lanes__row" data-rv style={{ ['--d' as string]: `${i * 120}ms`, ['--w' as string]: `${30 + i * 22}%` }}>
                <span className="lp-b1-lanes__no">{i + 1}</span>
                <div className="lp-b1-lanes__txt"><small>{p.s}</small><h3>{p.t}</h3><p>{p.d}</p></div>
                <span className="lp-b1-lanes__bar" aria-hidden="true" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-b1-sec" id="hoc-phi">
        <div className="lp-b1-wrap">
          <h2 className="lp-b1-center" data-rv>Học phí <mark>trọn gói</mark>, không phát sinh</h2>
          <div className="lp-b1-offer" data-rv><span>Giảm 20% cho 30 suất đăng ký sớm — còn</span><Countdown days={4} className="lp-b1-cd" /></div>
          <div className="lp-b1-prices">
            {PRICES.map((p, i) => (
              <article key={i} className={p.hot ? 'is-hot' : ''} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
                {p.hot && <p className="lp-b1-flag">Học nhanh nhất</p>}
                <h3>{p.n}</h3><p className="lp-b1-prices__a">{p.a}</p>
                <p className="lp-b1-prices__p"><b>{p.p}</b>đ</p>
                <ul>{p.l.map((x, j) => <li key={j}>{x}</li>)}</ul>
                <a className={`lp-b1-btn${p.hot ? '' : ' lp-b1-btn--ghost'}`} href="#dang-ky">Chọn gói này</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <div className="lp-b1-lane" aria-hidden="true" />
      <section className="lp-b1-sec lp-b1-rev">
        <div className="lp-b1-wrap">
          <h2 className="lp-b1-center" data-rv>Phụ huynh & học viên nói gì</h2>
          <div className="lp-b1-rev__grid">
            {REVIEWS.map((r, i) => <figure key={i} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}><span className="lp-b1-stars">★★★★★</span><blockquote>“{r.q}”</blockquote><figcaption><b>{r.n}</b>{r.r}</figcaption></figure>)}
          </div>
        </div>
      </section>

      <section className="lp-b1-sec lp-b1-faq">
        <div className="lp-b1-wrap lp-b1-faq__grid">
          <h2 data-rv>Hỏi nhanh,<br /><mark>đáp gọn</mark></h2>
          <div>{FAQ.map((f, i) => <details key={i} data-rv open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
        </div>
      </section>

      <section className="lp-b1-final" id="dang-ky">
        <div className="lp-b1-wrap lp-b1-final__grid">
          <div data-rv>
            <h2>Đặt chỗ <mark>buổi học thử</mark> miễn phí</h2>
            <p className="lp-b1-lead">Bé được kiểm tra trình độ, xếp đúng cấp độ và nhận kính bơi Cá Heo Nhỏ làm quà.</p>
          </div>
          <DemoForm className="lp-b1-form" done="Đã giữ chỗ học thử! Đây là form minh hoạ — trên website thật, đăng ký sẽ về thẳng Zalo và email của trung tâm.">
            <input name="name" required placeholder="Họ tên phụ huynh / học viên" aria-label="Họ tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <select name="who" defaultValue="" aria-label="Người học"><option value="" disabled>Ai sẽ học bơi?</option><option>Bé 4–6 tuổi</option><option>Bé 7–12 tuổi</option><option>Thiếu niên 13–15 tuổi</option><option>Người lớn</option></select>
            <select name="slot" defaultValue="" aria-label="Khung giờ"><option value="" disabled>Khung giờ mong muốn</option><option>Sáng 7:00 – 10:00</option><option>Chiều 16:00 – 18:00</option><option>Tối 18:00 – 21:00</option><option>Cuối tuần</option></select>
            <button className="lp-b1-btn" type="submit">Đăng ký học bơi</button>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-b1-foot"><span className="lp-b1-logo"><i aria-hidden="true">🐬</i>Cá Heo Nhỏ</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-b1-sticky" href="#dang-ky">Đăng ký học thử miễn phí</a>
    </main>
  );
}
