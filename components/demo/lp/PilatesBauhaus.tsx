/** Mẫu landing page pilates-bauhaus — mat pilates kiểu áp phích Bauhaus hình khối (app/demo/lp/pilates-bauhaus.css). */
import { DemoFx, DemoForm } from '../fx';

const WHY = [
  { s: 'circle', t: 'Cơ lõi vững', d: 'Bụng, lưng dưới và sàn chậu làm việc cùng nhau — nền móng cho mọi chuyển động.' },
  { s: 'half', t: 'Khớp dẻo dai', d: 'Cột sống cuộn, xoay, duỗi theo từng đốt. Hết cứng hông sau giờ ngồi máy tính.' },
  { s: 'tri', t: 'Không cần máy', d: 'Chỉ một tấm thảm. Tập ở studio hay ở nhà đều được, bài nào cũng có bản dễ.' },
  { s: 'square', t: 'Đầu óc nhẹ', d: 'Hơi thở dẫn động tác. 50 phút tập trung, quên điện thoại và deadline.' }
];
const STEPS = ['Hơi thở', 'Cuộn lưng', 'Hundred', 'Lăn bóng', 'Cầu vai', 'Kéo giãn', 'Xoay sống', 'Thiên nga', 'Teaser', 'Tổng hợp'];
const PLANS = [
  { n: 'Lẻ 1 buổi', p: '150K', d: 'Thử một lớp bất kỳ', f: ['Hạn dùng 7 ngày', 'Mượn thảm miễn phí'] },
  { n: 'Gói 10 buổi', p: '990K', d: 'Chỉ 99K / buổi', hot: true, f: ['Hạn dùng 60 ngày', 'Lộ trình 10 bài kinh điển', 'Tặng túi vải KHỐI', 'Chuyển nhượng cho bạn bè'] },
  { n: 'Không giới hạn', p: '1,49tr', d: 'Tập mỗi ngày trong tháng', f: ['Mọi lớp mat trong lịch', 'Giữ chỗ trước 7 ngày'] }
];
const REVIEWS = [
  { q: 'Lớp vui như đi chơi mà sáng hôm sau bụng ê ẩm thật sự. 10 buổi xong mình đăng ký luôn gói tháng.', n: 'Thu Trang', w: 'nhân viên thiết kế' },
  { q: 'Studio đẹp như bảo tàng, huấn luyện viên đếm nhịp rất cuốn. Lưng mình đỡ hẳn sau 3 tuần.', n: 'Đức Phong', w: 'lập trình viên' }
];

function Poster() {
  return (
    <svg className="lp-p2-poster" viewBox="0 0 400 440" aria-hidden="true">
      <rect width="400" height="440" fill="#f4b821" />
      <path d="M0 440 V180 A260 260 0 0 1 260 440 Z" fill="#1f4fa8" />
      <circle className="lp-p2-sun" cx="300" cy="96" r="58" fill="#e2402b" />
      <rect x="250" y="250" width="150" height="190" fill="#151515" />
      <path d="M250 250 A75 75 0 0 1 400 250 Z" fill="#f2ece0" />
      <rect x="40" y="350" width="330" height="16" fill="#151515" />
      <line x1="196" y1="342" x2="138" y2="208" stroke="#e2402b" strokeWidth="46" strokeLinecap="round" />
      <line x1="206" y1="340" x2="312" y2="214" stroke="#f2ece0" strokeWidth="34" strokeLinecap="round" />
      <line x1="150" y1="226" x2="286" y2="196" stroke="#151515" strokeWidth="11" strokeLinecap="round" />
      <circle cx="126" cy="168" r="26" fill="#151515" />
      <circle cx="60" cy="70" r="10" fill="#151515" /><circle cx="92" cy="70" r="10" fill="#151515" /><circle cx="124" cy="70" r="10" fill="#151515" />
    </svg>
  );
}

export function PilatesBauhausDemo() {
  return (
    <main className="lp-p2">
      <DemoFx />
      <header className="lp-p2-nav">
        <a className="lp-p2-logo" href="#top"><i /><i /><i />KHỐI</a>
        <p className="lp-p2-nav__info">Mat pilates · Hoàn Kiếm, Hà Nội</p>
        <a className="lp-p2-btn lp-p2-btn--sm" href="#mua">Mua gói 10 buổi</a>
      </header>

      <section className="lp-p2-hero" id="top">
        <div className="lp-p2-hero__copy">
          <p className="lp-p2-tag">Nº 01 — Mat Pilates</p>
          <h1><span className="lp-p2-h1a">Hình khối</span> <span className="lp-p2-h1b">đẹp</span> <span className="lp-p2-h1c">bắt đầu từ</span> <span className="lp-p2-h1d">tấm thảm.</span></h1>
          <p className="lp-p2-lead">10 buổi mat pilates nền tảng, lớp 12 người, nhịp vui như một buổi diễn. Trọn gói <b>990K</b> — chỉ 99K mỗi buổi.</p>
          <a className="lp-p2-btn" href="#mua">Mua gói 10 buổi →</a>
        </div>
        <div className="lp-p2-hero__art" data-rv><Poster /></div>
      </section>

      <ul className="lp-p2-stats">
        <li><b data-count="">3.200</b><span>học viên từ 2021</span></li>
        <li><b data-count="">42</b><span>lớp mỗi tuần</span></li>
        <li><b data-count="">97%</b><span>học tiếp sau gói đầu</span></li>
      </ul>

      <section className="lp-p2-sec lp-p2-wrap">
        <h2><span className="lp-p2-dot" aria-hidden="true" />Bốn lý do để lăn ra thảm</h2>
        <div className="lp-p2-why">
          {WHY.map((w, i) => (
            <article key={w.t} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
              <i className={`lp-p2-shape lp-p2-shape--${w.s}`} aria-hidden="true" />
              <h3>{w.t}</h3><p>{w.d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-p2-path">
        <div className="lp-p2-wrap">
          <h2>Lộ trình 10 buổi</h2>
          <p className="lp-p2-sub">Mỗi buổi học thêm một bài kinh điển của Joseph Pilates. Buổi 10: ghép thành chuỗi trọn vẹn.</p>
          <ol className="lp-p2-steps">
            {STEPS.map((s, i) => <li key={s} data-rv style={{ ['--d' as string]: `${i * 60}ms` }}><b>{i + 1}</b><span>{s}</span></li>)}
          </ol>
        </div>
      </section>

      <section className="lp-p2-sec lp-p2-wrap" id="goi">
        <h2><span className="lp-p2-dot lp-p2-dot--b" aria-hidden="true" />Chọn gói</h2>
        <div className="lp-p2-plans">
          {PLANS.map(p => (
            <article key={p.n} className={p.hot ? 'lp-p2-plan lp-p2-plan--hot' : 'lp-p2-plan'}>
              {p.hot && <p className="lp-p2-stamp">Tiết kiệm 34%</p>}
              <h3>{p.n}</h3>
              <p className="lp-p2-plan__p">{p.p}</p>
              <p className="lp-p2-plan__d">{p.d}</p>
              <ul>{p.f.map(f => <li key={f}>{f}</li>)}</ul>
              <a className="lp-p2-btn" href="#mua">Chọn</a>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-p2-sec lp-p2-wrap lp-p2-reviews">
        {REVIEWS.map((r, i) => (
          <blockquote key={r.n} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}>
            <span className="lp-p2-qmark" aria-hidden="true">“</span>
            <p>{r.q}</p>
            <cite><b>{r.n}</b> — {r.w}</cite>
          </blockquote>
        ))}
        <div className="lp-p2-promise" data-rv>
          <h3>Cam kết buổi đầu</h3>
          <p>Không hợp sau buổi đầu tiên? KHỐI hoàn lại 100% tiền gói, không hỏi lý do.</p>
        </div>
      </section>

      <section className="lp-p2-cta" id="mua">
        <div className="lp-p2-wrap lp-p2-cta__grid">
          <div>
            <h2>990K <small>cho 10 buổi đầu tiên</small></h2>
            <p>Điền thông tin, KHỐI giữ giá ưu đãi và gửi lịch lớp qua Zalo cho bạn.</p>
            <div className="lp-p2-cta__shapes" aria-hidden="true"><i /><i /><i /></div>
          </div>
          <DemoForm className="lp-p2-form" done="Đã giữ giá 990K cho bạn! Đây là form minh hoạ — trên website thật, đăng ký sẽ về thẳng Zalo và email của studio.">
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <select name="time" aria-label="Buổi tập thường đi" defaultValue="Tối"><option>Sáng sớm</option><option>Trưa</option><option>Tối</option><option>Cuối tuần</option></select>
            <button className="lp-p2-btn" type="submit">Mua gói 10 buổi</button>
          </DemoForm>
        </div>
      </section>

      <footer className="lp-p2-foot"><span className="lp-p2-logo"><i /><i /><i />KHỐI</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-p2-sticky" href="#mua">Mua gói 10 buổi · 990K</a>
    </main>
  );
}
