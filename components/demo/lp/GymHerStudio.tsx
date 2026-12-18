/** Landing page "Her Studio" — phòng gym dành riêng cho phụ nữ, đào hồng & mận chín, bo tròn kiểu tạp chí (app/demo/lp/gym-her-studio.css). */
import { DemoFx, DemoForm } from '../fx';

const PROMISES = [
  { i: '🌸', t: '100% không gian nữ', d: 'Từ lễ tân, huấn luyện viên đến khu tập — chỉ có phụ nữ. Mặc gì cũng thoải mái.' },
  { i: '🧸', t: 'Góc giữ bé miễn phí', d: 'Mẹ tập 60 phút, bé chơi cùng cô trông trẻ ngay cạnh phòng tập kính.' },
  { i: '🌙', t: 'Theo chu kỳ của bạn', d: 'Giáo án điều chỉnh theo kỳ kinh nguyệt, sau sinh hay tiền mãn kinh.' },
  { i: '💬', t: 'Không phán xét', d: 'Không ai nhìn cân nặng của bạn. Chúng mình đo năng lượng, giấc ngủ và nụ cười.' }
];
const CLASSES = [
  { n: 'Glute Lab', m: '45 phút', lv: 'Mọi trình độ', c: 'peach', e: '🍑', d: 'Tạ nhẹ, dây kháng lực — vòng ba săn chắc, lưng hết mỏi.' },
  { n: 'Dance Cardio', m: '50 phút', lv: 'Mới bắt đầu', c: 'plum', e: '💃', d: 'Nhảy theo nhạc K-pop & Vpop, đốt 400 kcal mà không thấy mệt.' },
  { n: 'Strong Mama', m: '40 phút', lv: 'Sau sinh 3 tháng+', c: 'sage', e: '🤱', d: 'Phục hồi cơ sàn chậu, cơ bụng tách — có chuyên viên vật lý trị liệu.' },
  { n: 'Stretch & Glow', m: '60 phút', lv: 'Thư giãn', c: 'blush', e: '🧘‍♀️', d: 'Giãn cơ sâu, hít thở và massage con lăn cuối ngày.' }
];
const STEPS = [
  { t: 'Đăng ký buổi thử', d: 'Chọn giờ phù hợp, nhận xác nhận qua Zalo trong 10 phút.' },
  { t: 'Trò chuyện 15 phút', d: 'HLV hỏi về mục tiêu, sức khoẻ, những điều bạn ngại.' },
  { t: 'Tập lớp đầu tiên', d: 'Đi cùng một "bạn đồng hành" là hội viên cũ, không bao giờ tập một mình.' }
];
const PLANS = [
  { n: 'Gói Nhẹ nhàng', p: '650K', u: '/tháng', f: ['8 buổi lớp nhóm/tháng', 'Khu tập tự do', 'Phòng xông hơi'] },
  { n: 'Gói Toả sáng', p: '990K', u: '/tháng', hot: true, f: ['Lớp nhóm không giới hạn', 'Đo InBody mỗi tháng', 'Góc giữ bé miễn phí', '1 buổi PT/tháng'] }
];
const LOVES = [
  { q: 'Lần đầu tiên mình dám mặc áo bra tập mà không ngại ai. Ba tháng rồi, mình đi đứng thẳng lưng hơn hẳn.', n: 'Chị Hạnh, 34 tuổi', t: 'Glute Lab' },
  { q: 'Bé nhà mình mê cô trông trẻ tới mức sáng nào cũng giục mẹ đi tập. Mẹ giảm 6kg sau sinh.', n: 'Thuỳ Linh, 29 tuổi', t: 'Strong Mama' },
  { q: 'Các bạn HLV dịu dàng mà rất kỹ. Đau lưng văn phòng của mình gần như biến mất.', n: 'Cô Phương, 52 tuổi', t: 'Stretch & Glow' }
];
const FAQ = [
  { q: 'Mình chưa tập bao giờ, lại hơi thừa cân, có theo kịp không?', a: 'Hoàn toàn được. Mỗi bài đều có 3 mức dễ – vừa – khó, HLV sẽ gợi ý mức phù hợp cho bạn ngay trong buổi đầu.' },
  { q: 'Buổi tập thử có mất phí gì không?', a: 'Không. Buổi thử 60 phút miễn phí, có khăn, nước và tủ đồ. Bạn chỉ cần mang giày thể thao.' },
  { q: 'Mình có thể tạm ngưng gói khi bận việc gia đình không?', a: 'Được bảo lưu tối đa 2 tháng mỗi năm, báo qua Zalo là xong.' }
];

export function GymHerStudioDemo() {
  const logo = <><span aria-hidden="true">✿</span>Her <em>Studio</em></>;
  return (
    <main className="lp-g3">
      <DemoFx />
      <header className="lp-g3-nav">
        <a className="lp-g3-logo" href="#top">{logo}</a>
        <nav aria-label="Mục lục"><a href="#lop">Lớp học</a><a href="#gia">Bảng giá</a><a href="#hoi-dap">Hỏi đáp</a></nav>
        <a className="lp-g3-btn lp-g3-btn--sm" href="#tap-thu">Tập thử miễn phí</a>
      </header>

      <section className="lp-g3-hero" id="top">
        <div className="lp-g3-wrap lp-g3-hero__grid">
          <div className="lp-g3-hero__copy">
            <p className="lp-g3-pill">Phòng tập chỉ dành cho phụ nữ · Phú Nhuận</p>
            <h1>Mạnh mẽ <em>theo cách của bạn</em></h1>
            <p className="lp-g3-lead">Không gương soi khắp tường, không ánh nhìn tò mò. Chỉ có những người phụ nữ cùng nhau tập luyện, cười thật to và khoẻ lên từng tuần.</p>
            <div className="lp-g3-row"><a className="lp-g3-btn" href="#tap-thu">Nhận buổi tập thử miễn phí</a><span className="lp-g3-note">Không cần thẻ, không ràng buộc</span></div>
            <div className="lp-g3-avatars"><i /><i /><i /><i /><p><b data-count="">2.100</b>+ chị em đang tập cùng nhau</p></div>
          </div>
          <div className="lp-g3-art" aria-hidden="true">
            <span className="lp-g3-art__blob" />
            <span className="lp-g3-art__arch"><svg viewBox="0 0 200 260"><circle cx="100" cy="62" r="24" fill="#5b2149" /><path d="M100 90c-26 0-40 18-44 44l-6 46h22l8-40 6 34-10 74h22l14-62 14 62h22l-10-74 6-34 8 40h22l-6-46c-4-26-18-44-44-44z" fill="#5b2149" /><path d="M118 50c16 2 22 20 16 40" stroke="#5b2149" strokeWidth="13" fill="none" strokeLinecap="round" /><path d="M86 52c4-18 26-22 36-8" stroke="#ff9a7a" strokeWidth="8" fill="none" strokeLinecap="round" /></svg></span>
            <span className="lp-g3-art__chip lp-g3-art__chip--1">💪 −4,2kg mỡ</span>
            <span className="lp-g3-art__chip lp-g3-art__chip--2">😴 Ngủ ngon hơn</span>
            <span className="lp-g3-art__dots" />
          </div>
        </div>
      </section>

      <section className="lp-g3-sec">
        <div className="lp-g3-wrap">
          <h2 className="lp-g3-center" data-rv>Bốn lời hứa của <em>Her Studio</em></h2>
          <div className="lp-g3-promises">
            {PROMISES.map((p, i) => (
              <article key={i} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}><span>{p.i}</span><h3>{p.t}</h3><p>{p.d}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-g3-sec lp-g3-sec--plum" id="lop">
        <div className="lp-g3-wrap">
          <div className="lp-g3-head" data-rv><h2>Lớp học được yêu thích</h2><p>Hơn 60 lớp mỗi tuần, khung giờ từ 6:00 sáng đến 21:00 tối — kể cả giờ nghỉ trưa.</p></div>
          <div className="lp-g3-classes">
            {CLASSES.map((c, i) => (
              <article key={i} className={`lp-g3-class lp-g3-class--${c.c}`} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
                <p className="lp-g3-class__meta"><span>{c.m}</span><span>{c.lv}</span></p>
                <i className="lp-g3-class__ico" aria-hidden="true">{c.e}</i>
                <h3>{c.n}</h3>
                <p>{c.d}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-g3-sec">
        <div className="lp-g3-wrap lp-g3-steps">
          <h2 data-rv>Buổi đầu tiên <em>nhẹ tênh</em></h2>
          <ol>
            {STEPS.map((s, i) => (
              <li key={i} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}><b>{i + 1}</b><div><h3>{s.t}</h3><p>{s.d}</p></div></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-g3-sec lp-g3-sec--blush" id="gia">
        <div className="lp-g3-wrap lp-g3-pricing">
          <div data-rv>
            <h2>Giá rõ ràng, <em>không phí ẩn</em></h2>
            <p className="lp-g3-muted">Đăng ký trong tháng này: tặng bộ đồ tập Her Studio và miễn phí làm thẻ.</p>
          </div>
          {PLANS.map((p, i) => (
            <article key={i} className={`lp-g3-plan${p.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}>
              {p.hot && <p className="lp-g3-plan__flag">Được chọn nhiều nhất ♡</p>}
              <h3>{p.n}</h3>
              <p className="lp-g3-plan__p"><b>{p.p}</b>{p.u}</p>
              <ul>{p.f.map((f, j) => <li key={j}>{f}</li>)}</ul>
              <a className={`lp-g3-btn${p.hot ? '' : ' lp-g3-btn--soft'}`} href="#tap-thu">Thử miễn phí trước</a>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-g3-sec">
        <div className="lp-g3-wrap">
          <h2 className="lp-g3-center" data-rv>Chị em kể chuyện</h2>
          <div className="lp-g3-loves">
            {LOVES.map((l, i) => (
              <figure key={i} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
                <blockquote>{l.q}</blockquote>
                <figcaption><i aria-hidden="true" /><span><b>{l.n}</b>Lớp {l.t}</span></figcaption>
              </figure>
            ))}
          </div>
          <div className="lp-g3-faq" id="hoi-dap">
            {FAQ.map((f, i) => <details key={i} data-rv open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}
          </div>
        </div>
      </section>

      <section className="lp-g3-final" id="tap-thu">
        <div className="lp-g3-wrap lp-g3-final__card" data-rv>
          <div>
            <p className="lp-g3-pill">Chỉ còn 12 suất thử trong tuần này</p>
            <h2>Buổi tập thử <em>miễn phí</em> đang chờ bạn</h2>
            <p className="lp-g3-muted">60 phút tập cùng HLV nữ, đo InBody và một ly sinh tố sau buổi tập. Mang theo bạn thân — cả hai cùng được thử miễn phí.</p>
          </div>
          <DemoForm className="lp-g3-form" done="Cảm ơn bạn! Đây là form minh hoạ — trên website thật, đăng ký sẽ về thẳng Zalo và email của studio để xác nhận lịch.">
            <input name="name" required placeholder="Tên của bạn" aria-label="Tên của bạn" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại / Zalo" aria-label="Số điện thoại" />
            <select name="class" aria-label="Lớp muốn thử" defaultValue=""><option value="" disabled>Lớp bạn muốn thử</option>{CLASSES.map(c => <option key={c.n}>{c.n}</option>)}</select>
            <label className="lp-g3-check"><input type="checkbox" name="friend" /> Mình sẽ rủ thêm một người bạn</label>
            <button className="lp-g3-btn" type="submit">Giữ suất tập thử</button>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-g3-foot"><span className="lp-g3-logo">{logo}</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-g3-sticky" href="#tap-thu">Nhận buổi tập thử miễn phí ♡</a>
    </main>
  );
}
