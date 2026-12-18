/** Mẫu landing page pilates-me-bau — pilates cho mẹ bầu & sau sinh, lavender + vàng bơ (app/demo/lp/pilates-me-bau.css). */
import { DemoFx, DemoForm } from '../fx';

const STAGES = [
  { k: 'Tuần 12–20', t: 'Tam cá nguyệt 2', d: 'Làm quen hơi thở, ổn định khung chậu, giảm đau lưng dưới khi bụng bắt đầu lớn.' },
  { k: 'Tuần 21–34', t: 'Tam cá nguyệt 3', d: 'Mở hông nhẹ nhàng, tăng sức bền đôi chân, tập rặn đúng cách cùng hơi thở.' },
  { k: 'Tuần 35–sinh', t: 'Chuẩn bị vượt cạn', d: 'Bài thư giãn, tư thế giảm áp lực, luyện nhịp thở cho ngày chuyển dạ.' },
  { k: '6 tuần sau sinh', t: 'Phục hồi sau sinh', d: 'Khép cơ bụng tách, phục hồi sàn chậu, lấy lại vóc dáng — có thể mang bé theo.' }
];
const CARE = [
  { t: 'Bác sĩ sản khoa cố vấn', d: 'Giáo án được duyệt bởi bác sĩ, có phiếu sàng lọc sức khoẻ trước buổi đầu.' },
  { t: 'Lớp chỉ 5 mẹ', d: 'Huấn luyện viên chứng chỉ pilates tiền sản quan sát và điều chỉnh từng mẹ.' },
  { t: 'Phòng tập ấm, sàn êm', d: 'Nhiệt độ 26°C, ghế, bóng và gối kê đầy đủ, nhà vệ sinh ngay trong phòng.' },
  { t: 'Cộng đồng mẹ bỉm', d: 'Nhóm Zalo chia sẻ kinh nghiệm, buổi trà chiều cùng chuyên gia dinh dưỡng mỗi tháng.' }
];
const PLANS = [
  { n: 'Lớp trải nghiệm', p: '0đ', u: 'buổi đầu', f: ['Sàng lọc sức khoẻ', 'Tư vấn giai đoạn phù hợp'] },
  { n: 'Hành trình 9 tháng', p: '5,9tr', u: '24 buổi', hot: true, f: ['Lớp theo đúng tuần thai', '2 buổi kèm riêng tại nhà', 'Tặng bóng tập & thảm mẹ bầu', 'Bảo lưu khi mẹ cần nghỉ'] },
  { n: 'Phục hồi sau sinh', p: '3,2tr', u: '12 buổi', f: ['Kiểm tra cơ bụng tách', 'Mang bé theo lớp', 'Bài tập về nhà có video'] }
];
const FAQ = [
  { q: 'Mang thai mấy tuần thì bắt đầu tập được?', a: 'Thường từ tuần thứ 12 khi thai đã ổn định và có đồng ý của bác sĩ. Studio sẽ hỏi phiếu khám gần nhất trước buổi đầu.' },
  { q: 'Chưa từng tập thể dục có sao không?', a: 'Hoàn toàn được. Các bài tập tiền sản được thiết kế nhẹ, mẹ có thể dừng nghỉ bất cứ lúc nào.' },
  { q: 'Sinh mổ thì bao lâu mới tập phục hồi?', a: 'Thường sau 8–10 tuần và khi vết mổ đã lành. Huấn luyện viên sẽ điều chỉnh bài cho mẹ sinh mổ.' }
];

function Mom() {
  return (
    <svg className="lp-p3-mom" viewBox="0 0 300 320" aria-hidden="true">
      <path d="M40 210 C20 120 110 40 190 70 C270 100 290 200 230 260 C170 310 60 290 40 210Z" fill="#fbe7a1" />
      <g fill="none" stroke="#4a3870" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="146" cy="74" r="27" />
        <circle cx="172" cy="52" r="12" />
        <path d="M142 101 V114" />
        <path d="M132 116 C116 150 112 196 122 236" />
        <path d="M158 116 C172 128 176 146 176 158 C222 172 232 226 182 246 C166 252 148 250 136 244" />
        <path d="M160 126 C150 160 156 196 196 214" />
        <path d="M66 262 Q150 226 238 262 Q150 296 66 262Z" />
        <path d="M104 268 Q150 252 200 266" />
      </g>
      <path className="lp-p3-heart" d="M196 196 c-6 -10 -20 -4 -14 6 l14 12 l14 -12 c6 -10 -8 -16 -14 -6z" fill="#e58aa4" />
      <g fill="#b9a6e0"><circle cx="60" cy="80" r="6" /><circle cx="250" cy="60" r="9" /><circle cx="262" cy="170" r="5" /></g>
    </svg>
  );
}

export function PilatesMeBauDemo() {
  return (
    <main className="lp-p3">
      <DemoFx />
      <header className="lp-p3-nav">
        <a className="lp-p3-logo" href="#top"><i aria-hidden="true" />Mầm Pilates</a>
        <a className="lp-p3-btn lp-p3-btn--sm" href="#dang-ky">Đăng ký lớp</a>
      </header>

      <section className="lp-p3-hero" id="top">
        <span className="lp-p3-blob lp-p3-blob--a" aria-hidden="true" /><span className="lp-p3-blob lp-p3-blob--b" aria-hidden="true" />
        <div className="lp-p3-wrap lp-p3-hero__in">
          <p className="lp-p3-script">dành cho mẹ bầu & mẹ sau sinh</p>
          <h1>Chín tháng nhẹ nhàng, <em>vượt cạn tự tin</em></h1>
          <p className="lp-p3-lead">Pilates tiền sản theo từng tuần thai, có bác sĩ sản khoa cố vấn. Buổi đầu tiên miễn phí — mẹ đến tập thử, cảm nhận rồi hãy quyết định.</p>
          <Mom />
          <div className="lp-p3-hero__cta">
            <a className="lp-p3-btn" href="#dang-ky">Đăng ký lớp mẹ bầu</a>
            <ul className="lp-p3-proof">
              <li><b data-count="">860</b> mẹ đã đồng hành</li>
              <li><b data-count="">5</b> mẹ mỗi lớp</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="lp-p3-sec lp-p3-wrap">
        <p className="lp-p3-script lp-p3-center">lộ trình theo tuần thai</p>
        <h2 className="lp-p3-center">Mỗi giai đoạn, một lớp riêng</h2>
        <ol className="lp-p3-stages">
          {STAGES.map((s, i) => (
            <li key={s.t} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}>
              <span className="lp-p3-stage__dot" aria-hidden="true">{i + 1}</span>
              <p className="lp-p3-stage__k">{s.k}</p>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="lp-p3-care">
        <div className="lp-p3-wrap lp-p3-care__grid">
          <div>
            <p className="lp-p3-script">an toàn là trên hết</p>
            <h2>Mẹ được chăm như ở nhà</h2>
            <p className="lp-p3-muted">Mỗi bài tập đều có phiên bản nhẹ hơn. Huấn luyện viên theo dõi nhịp thở và sắc mặt của mẹ suốt buổi.</p>
          </div>
          <ul>
            {CARE.map((c, i) => (
              <li key={c.t} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}><i aria-hidden="true" /><div><h3>{c.t}</h3><p>{c.d}</p></div></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="lp-p3-sec lp-p3-wrap" id="goi">
        <h2 className="lp-p3-center">Gói tập cho mẹ</h2>
        <div className="lp-p3-plans">
          {PLANS.map(p => (
            <article key={p.n} className={p.hot ? 'lp-p3-plan lp-p3-plan--hot' : 'lp-p3-plan'}>
              {p.hot && <p className="lp-p3-plan__flag">Mẹ chọn nhiều nhất</p>}
              <h3>{p.n}</h3>
              <p className="lp-p3-plan__p"><b>{p.p}</b> · {p.u}</p>
              <ul>{p.f.map(f => <li key={f}>{f}</li>)}</ul>
              <a className="lp-p3-btn" href="#dang-ky">Chọn gói</a>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-p3-sec lp-p3-wrap lp-p3-voices">
        <blockquote data-rv>“Tuần 30 mình hết hẳn đau lưng, ngủ ngon hơn. Lúc sinh nhớ bài thở ở lớp nên bình tĩnh lắm.”<cite>Mẹ Ngọc Anh · bé Su 3 tháng</cite></blockquote>
        <blockquote data-rv style={{ ['--d' as string]: '150ms' }}>“Sau sinh bụng mình tách 3 ngón tay, tập 12 buổi giờ còn chưa tới 1 ngón. Được mang bé theo nên rất tiện.”<cite>Mẹ Phương Linh · bé Bơ 7 tháng</cite></blockquote>
      </section>

      <section className="lp-p3-sec lp-p3-wrap lp-p3-faq">
        <h2 className="lp-p3-center">Mẹ hay hỏi</h2>
        {FAQ.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
      </section>

      <section className="lp-p3-cta" id="dang-ky">
        <div className="lp-p3-wrap lp-p3-cta__box">
          <p className="lp-p3-script">buổi đầu miễn phí</p>
          <h2>Đăng ký lớp mẹ bầu</h2>
          <p className="lp-p3-muted">Studio sẽ gọi lại trong ngày để hỏi tuần thai và xếp lớp phù hợp.</p>
          <DemoForm className="lp-p3-form" done="Cảm ơn mẹ! Đây là form minh hoạ — trên website thật, đăng ký sẽ về thẳng Zalo và email của studio.">
            <input name="name" required placeholder="Tên của mẹ" aria-label="Tên của mẹ" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <select name="stage" aria-label="Giai đoạn hiện tại" defaultValue="t2"><option value="t1">Dưới 12 tuần</option><option value="t2">Tuần 12–20</option><option value="t3">Tuần 21–34</option><option value="t4">Tuần 35 trở đi</option><option value="pp">Đã sinh</option></select>
            <select name="time" aria-label="Khung giờ" defaultValue="Sáng"><option>Sáng</option><option>Chiều</option><option>Tối</option></select>
            <button className="lp-p3-btn" type="submit">Giữ chỗ buổi miễn phí</button>
          </DemoForm>
        </div>
      </section>

      <footer className="lp-p3-foot"><span className="lp-p3-logo"><i aria-hidden="true" />Mầm Pilates</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-p3-sticky" href="#dang-ky">Đăng ký buổi miễn phí</a>
    </main>
  );
}
