/** Mẫu landing page pilates-wall-28 — thử thách wall pilates online 28 ngày, gradient cam→hồng (app/demo/lp/pilates-wall-28.css). */
import { Countdown, DemoFx, DemoForm } from '../fx';

const WEEKS = [
  { t: 'Tuần 1', f: 'Làm quen tường', c: 'a' },
  { t: 'Tuần 2', f: 'Mông & đùi', c: 'b' },
  { t: 'Tuần 3', f: 'Bụng & eo', c: 'c' },
  { t: 'Tuần 4', f: 'Toàn thân', c: 'd' }
];
const STEPS = [
  { n: '01', t: 'Nhận app & lịch tập', d: 'Đăng ký xong, link vào app và nhóm thử thách gửi qua Zalo trong 5 phút.' },
  { n: '02', t: '15–20 phút mỗi ngày', d: 'Chỉ cần một bức tường và tấm thảm. Video có đếm nhịp, có bản dễ cho người mới.' },
  { n: '03', t: 'Đo & check-in', d: 'Chụp ảnh, đo eo ngày 1 và ngày 28. Huấn luyện viên chấm bài qua video mỗi tuần.' }
];
const PLANS = [
  { n: 'Tự tập', p: '299K', was: '590K', f: ['28 video bài tập', 'Lịch tập trong app', 'Nhóm cộng đồng'] },
  { n: 'Có coach', p: '599K', was: '1,2tr', hot: true, f: ['Mọi quyền lợi gói Tự tập', 'Coach chấm video hằng tuần', 'Thực đơn 28 ngày', 'Hoàn tiền nếu không đạt'] },
  { n: 'Trọn đời', p: '1,49tr', was: '2,9tr', f: ['Mọi thử thách sắp ra mắt', 'Thư viện 200+ video', 'Ưu tiên lớp live'] }
];
const REVIEWS = [
  { n: 'Hà My', h: '@hamy.fit', q: 'Eo giảm 5cm sau 28 ngày, mà mỗi ngày chỉ 15 phút trước giờ ngủ. Không ngờ bức tường lại có ích vậy!', r: '−5cm eo' },
  { n: 'Tuấn Kiệt', h: '@kiet.dev', q: 'Dân văn phòng lưng cứng đơ, giờ cúi chạm sàn được rồi. Coach sửa tư thế qua video rất kỹ.', r: 'Chạm sàn' },
  { n: 'Bảo Ngọc', h: '@ngoc.mom', q: 'Mẹ hai con, tập lúc bé ngủ trưa. Ngày 28 mặc lại được quần jean cũ.', r: '−3kg' }
];

function Phone() {
  return (
    <div className="lp-p4-phone" aria-hidden="true">
      <div className="lp-p4-phone__notch" />
      <div className="lp-p4-phone__screen">
        <p className="lp-p4-phone__top"><b>Ngày 07</b><span>/ 28</span></p>
        <div className="lp-p4-phone__video">
          <svg viewBox="0 0 220 140">
            <rect x="176" y="0" width="44" height="140" fill="rgba(255,255,255,.18)" />
            <rect x="0" y="118" width="220" height="22" fill="rgba(0,0,0,.25)" />
            <circle cx="34" cy="104" r="11" fill="#fff" />
            <path d="M46 108 L110 104" stroke="#fff" strokeWidth="14" strokeLinecap="round" />
            <path d="M110 104 L150 70 L176 70" stroke="#ffd166" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M58 112 L86 116" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          </svg>
          <span className="lp-p4-phone__play">▶</span>
        </div>
        <p className="lp-p4-phone__title">Cầu mông dựa tường</p>
        <div className="lp-p4-phone__bar"><i /></div>
        <ul className="lp-p4-phone__list">
          <li><span>Cuộn lưng chân tường</span><b>3′</b></li>
          <li><span>Cầu mông một chân</span><b>4′</b></li>
          <li><span>Đạp xe ngược</span><b>3′</b></li>
        </ul>
      </div>
    </div>
  );
}

export function PilatesWall28Demo() {
  return (
    <main className="lp-p4">
      <DemoFx />
      <header className="lp-p4-nav">
        <a className="lp-p4-logo" href="#top">TỰA<sup>28</sup></a>
        <a className="lp-p4-btn lp-p4-btn--sm" href="#tham-gia">Tham gia</a>
      </header>

      <section className="lp-p4-hero" id="top">
        <div className="lp-p4-wrap lp-p4-hero__grid">
          <div>
            <p className="lp-p4-chip">Wall pilates online · đợt 12 khai mạc thứ Hai</p>
            <h1>28 ngày<br /><span className="lp-p4-grad">dựa tường</span><br />đổi dáng</h1>
            <p className="lp-p4-lead">Mỗi ngày 15 phút, chỉ cần một bức tường. Video có đếm nhịp, coach chấm bài, cộng đồng 12.000 người tập cùng.</p>
            <div className="lp-p4-offer">
              <p>Giá early-bird −50% kết thúc sau</p>
              <Countdown days={2} className="lp-p4-count" labels={['Ngày', 'Giờ', 'Phút', 'Giây']} />
            </div>
            <a className="lp-p4-btn" href="#tham-gia">Tham gia thử thách — 299K</a>
          </div>
          <div className="lp-p4-hero__art" data-rv>
            <Phone />
            <p className="lp-p4-float lp-p4-float--a"><b>Chuỗi 7 ngày</b><span>không bỏ buổi nào</span></p>
            <p className="lp-p4-float lp-p4-float--b"><b>−2,5cm</b><span>vòng eo tuần 1</span></p>
          </div>
        </div>
        <ul className="lp-p4-wrap lp-p4-proof">
          <li><b data-count="">12.000</b><span>người đã hoàn thành</span></li>
          <li><b data-count="">28</b><span>bài video có đếm nhịp</span></li>
          <li><b data-count="">15</b><span>phút mỗi ngày</span></li>
          <li><b>4,8★</b><span>đánh giá trên app</span></li>
        </ul>
      </section>

      <section className="lp-p4-sec lp-p4-wrap" id="lich">
        <h2>Lịch <span className="lp-p4-grad">28 ngày</span></h2>
        <div className="lp-p4-cal">
          {WEEKS.map((w, wi) => (
            <div key={w.t} className={`lp-p4-week lp-p4-week--${w.c}`} data-rv style={{ ['--d' as string]: `${wi * 100}ms` }}>
              <p className="lp-p4-week__h"><b>{w.t}</b><span>{w.f}</span></p>
              <ol>
                {Array.from({ length: 7 }).map((_, di) => {
                  const d = wi * 7 + di + 1;
                  const cls = d <= 7 ? 'is-done' : d === 28 ? 'is-goal' : di === 6 ? 'is-rest' : '';
                  return <li key={d} className={cls}><b>{d}</b><small>{d === 28 ? 'Về đích' : di === 6 ? 'Giãn cơ' : '15′'}</small></li>;
                })}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-p4-sec lp-p4-wrap">
        <h2>Cách thử thách diễn ra</h2>
        <div className="lp-p4-steps">
          {STEPS.map((s, i) => <article key={s.n} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}><b>{s.n}</b><h3>{s.t}</h3><p>{s.d}</p></article>)}
        </div>
      </section>

      <section className="lp-p4-sec lp-p4-wrap">
        <h2>Họ đã về đích</h2>
        <div className="lp-p4-reviews">
          {REVIEWS.map((r, i) => (
            <article key={r.n} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}>
              <header><i aria-hidden="true">{r.n[0]}</i><p><b>{r.n}</b><small>{r.h}</small></p><em>{r.r}</em></header>
              <p>{r.q}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-p4-sec lp-p4-wrap" id="gia">
        <h2>Chọn cách tham gia</h2>
        <div className="lp-p4-plans">
          {PLANS.map(p => (
            <article key={p.n} className={p.hot ? 'lp-p4-plan lp-p4-plan--hot' : 'lp-p4-plan'}>
              <h3>{p.n}{p.hot && <small>Phổ biến</small>}</h3>
              <p className="lp-p4-plan__p"><b>{p.p}</b><s>{p.was}</s></p>
              <ul>{p.f.map(f => <li key={f}>{f}</li>)}</ul>
              <a className="lp-p4-btn" href="#tham-gia">Chọn {p.n.toLowerCase()}</a>
            </article>
          ))}
        </div>
        <p className="lp-p4-guarantee"><b>Cam kết:</b> tập đủ 28 ngày, gửi check-in mà số đo không đổi — TỰA hoàn 100% tiền gói Có coach.</p>
      </section>

      <section className="lp-p4-cta" id="tham-gia">
        <div className="lp-p4-wrap lp-p4-cta__grid">
          <div>
            <h2>Đợt 12 bắt đầu <span>thứ Hai này</span></h2>
            <p>Còn 340 suất early-bird. Đăng ký để nhận link app và vào nhóm thử thách.</p>
          </div>
          <DemoForm className="lp-p4-form" done="Bạn đã có suất! Đây là form minh hoạ — trên website thật, link app sẽ được gửi qua Zalo và email.">
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại (Zalo)" aria-label="Số điện thoại" />
            <input name="email" type="email" placeholder="Email nhận link app" aria-label="Email" />
            <select name="plan" aria-label="Gói" defaultValue="coach"><option value="self">Tự tập · 299K</option><option value="coach">Có coach · 599K</option><option value="life">Trọn đời · 1,49tr</option></select>
            <button className="lp-p4-btn" type="submit">Tham gia thử thách</button>
          </DemoForm>
        </div>
      </section>

      <footer className="lp-p4-foot"><span className="lp-p4-logo">TỰA<sup>28</sup></span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-p4-sticky" href="#tham-gia">Tham gia thử thách · 299K</a>
    </main>
  );
}
