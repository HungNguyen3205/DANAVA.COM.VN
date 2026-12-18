/** Landing page "Lôi Đài Fight Academy" — học viện boxing / MMA, phong cách áp phích đêm thi đấu (app/demo/lp/gym-fight-club.css). */
import { DemoFx, DemoForm } from '../fx';

const STYLES = [
  { n: 'Boxing', k: 'Quyền Anh', d: 'Đòn tay, di chuyển chân, phòng thủ. Nền tảng của mọi môn đối kháng.', kcal: '800' },
  { n: 'Muay Thái', k: 'Nghệ thuật 8 chi', d: 'Gối, chỏ, đá vòng cầu — sức bền và tinh thần thép.', kcal: '900' },
  { n: 'MMA', k: 'Võ tổng hợp', d: 'Kết hợp đứng đấm, vật và khoá siết trên sàn.', kcal: '950' },
  { n: 'Kickboxing', k: 'Cho người mới', d: 'Đấm đá theo nhạc, đốt mỡ cực nhanh, không cần đối luyện.', kcal: '750' }
];
const ROUNDS = [
  { r: 'Hiệp 1', w: 'Tuần 1–2', t: 'Tư thế & bước chân', d: 'Học thế thủ, jab – cross, giữ thăng bằng.' },
  { r: 'Hiệp 2', w: 'Tuần 3–4', t: 'Combo & đấm bao', d: 'Phối hợp 3–4 đòn, đấm bao cát, đấm đích với HLV.' },
  { r: 'Hiệp 3', w: 'Tuần 5–6', t: 'Phòng thủ & phản đòn', d: 'Lách, chặn, cúi né và đánh trả trong 1 nhịp.' },
  { r: 'Hiệp 4', w: 'Tuần 7–8', t: 'Đối luyện nhẹ', d: 'Sparring có bảo hộ, kiểm soát lực. Nhận đai trắng.' }
];
const COACHES = [
  { n: 'Võ Thành Đạt', role: 'HLV trưởng Boxing', rec: '28–3–1', tag: 'Vô địch QG 2019' },
  { n: 'Lý Mỹ Duyên', role: 'HLV Muay Thái', rec: '19–4–0', tag: 'HCV SEA Games' },
  { n: 'Kiều Văn Sơn', role: 'HLV MMA', rec: '12–2–0', tag: 'Đai nâu BJJ' }
];
const TICKETS = [
  { n: 'Vé thường', p: '890K', u: '/tháng', f: ['12 buổi lớp nhóm', 'Mượn găng & băng tay', 'Phòng tắm, tủ đồ'] },
  { n: 'Vé VIP', p: '1.390K', u: '/tháng', hot: true, f: ['Lớp nhóm không giới hạn', 'Tất cả môn võ', 'Tặng găng 12oz chính hãng', '2 buổi PT/tháng'] },
  { n: 'Vé võ sĩ', p: '3.200K', u: '/tháng', f: ['Kèm 1:1 mỗi tuần', 'Lịch sparring riêng', 'Chuẩn bị thi đấu nghiệp dư'] }
];
const NEWS = [
  { h: 'Dân văn phòng giảm 9kg sau 3 tháng đấm bao', q: 'Mình từng ghét cardio. Giờ mỗi tối được đấm bao 45 phút, hết stress, quần cũ rộng hẳn ra.', n: 'Anh Tuấn, 31 tuổi, kế toán' },
  { h: 'Nữ sinh tự tin hơn nhờ lớp Muay Thái', q: 'Ban đầu chỉ muốn học tự vệ. Giờ mình đã thi trận nghiệp dư đầu tiên và thắng điểm.', n: 'Bảo Ngọc, 20 tuổi, sinh viên' }
];

export function GymFightClubDemo() {
  const logo = <><span aria-hidden="true">LĐ</span>Lôi Đài</>;
  return (
    <main className="lp-g4">
      <DemoFx />
      <header className="lp-g4-nav">
        <a className="lp-g4-logo" href="#top">{logo}</a>
        <p className="lp-g4-nav__date">Boxing · Muay Thái · MMA — Hải Châu, Đà Nẵng</p>
        <a className="lp-g4-btn lp-g4-btn--sm" href="#vao-lop">Đăng ký lớp</a>
      </header>

      <section className="lp-g4-hero" id="top">
        <div className="lp-g4-wrap lp-g4-poster">
          <p className="lp-g4-poster__top">Lôi Đài Fight Academy trân trọng giới thiệu</p>
          <div className="lp-g4-vs">
            <div className="lp-g4-vs__side"><small>Góc đỏ</small><b>BẠN</b><span>Ý chí: 100%</span></div>
            <span className="lp-g4-vs__x" aria-hidden="true">VS</span>
            <div className="lp-g4-vs__side lp-g4-vs__side--blue"><small>Góc xanh</small><b>LƯỜI</b><span>Đã thua 3 trận gần nhất</span></div>
          </div>
          <h1>Đánh bại <em>phiên bản cũ</em> của chính bạn</h1>
          <p className="lp-g4-lead">Lớp đấm bốc 60 phút đốt tới 800 kcal. HLV từng là võ sĩ quốc gia, giáo án 8 tuần từ con số 0 — không cần biết võ, không cần thể lực tốt.</p>
          <div className="lp-g4-hero__cta">
            <a className="lp-g4-ticket" href="#vao-lop"><span>Vé vào cửa</span><b>Lớp thử 0đ</b><i>Số 079</i></a>
            <ul className="lp-g4-hero__facts">
              <li><b data-count="">8</b> tuần lên đai trắng</li>
              <li><b data-count="">640</b> học viên đang tập</li>
              <li><b data-count="">42</b> trận thắng nghiệp dư năm nay</li>
            </ul>
          </div>
        </div>
      </section>

      <div className="lp-g4-strip" aria-hidden="true"><p>{'TỐI THỨ 2 · 4 · 6 — 18:30 ★ SÁNG THỨ 7 — 07:00 ★ '.repeat(5)}</p></div>

      <section className="lp-g4-sec">
        <div className="lp-g4-wrap">
          <h2 className="lp-g4-center" data-rv>Chọn môn <em>lên sàn</em></h2>
          <div className="lp-g4-styles">
            {STYLES.map((s, i) => (
              <div key={i} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}>
                <article className="lp-g4-card"><p className="lp-g4-card__k">{s.k}</p><h3>{s.n}</h3><p>{s.d}</p><p className="lp-g4-card__kcal"><b>{s.kcal}</b> kcal/buổi</p></article>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-g4-sec lp-g4-sec--dark">
        <div className="lp-g4-wrap">
          <h2 data-rv>Lộ trình 4 hiệp — <em>8 tuần</em></h2>
          <ol className="lp-g4-rounds">
            {ROUNDS.map((r, i) => (
              <li key={i} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}><p className="lp-g4-rounds__r">{r.r}</p><p className="lp-g4-rounds__w">{r.w}</p><h3>{r.t}</h3><p>{r.d}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-g4-sec">
        <div className="lp-g4-wrap">
          <h2 data-rv>Ban huấn luyện</h2>
          <div className="lp-g4-coaches">
            {COACHES.map((c, i) => (
              <figure key={i} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                <div className="lp-g4-coach__art" aria-hidden="true"><svg viewBox="0 0 200 220"><circle cx="100" cy="62" r="30" fill="#151212" /><path d="M30 220c0-60 20-100 70-104 50 4 70 44 70 104z" fill="#151212" /><path d="M80 52h40v10H80z" fill="#d7262e" /><g stroke="#151212" strokeWidth="5"><ellipse cx="68" cy="108" rx="26" ry="30" fill="#d7262e" /><ellipse cx="132" cy="108" rx="26" ry="30" fill="#d7262e" /></g><path d="M56 96q10-12 22-4M120 96q10-12 22-4" stroke="#fff" strokeOpacity=".5" strokeWidth="5" fill="none" strokeLinecap="round" /></svg><b>{c.rec}</b></div>
                <figcaption><small>{c.tag}</small><b>{c.n}</b>{c.role}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-g4-sec lp-g4-sec--red" id="gia">
        <div className="lp-g4-wrap">
          <h2 className="lp-g4-center" data-rv>Chọn vé của bạn</h2>
          <div className="lp-g4-tickets">
            {TICKETS.map((t, i) => (
              <div key={i} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                <article className={`lp-g4-tk${t.hot ? ' is-hot' : ''}`}>
                  <div className="lp-g4-tk__main">
                    {t.hot && <p className="lp-g4-tk__flag">Bán chạy</p>}
                    <h3>{t.n}</h3>
                    <p className="lp-g4-tk__p"><b>{t.p}</b>{t.u}</p>
                    <ul>{t.f.map((f, j) => <li key={j}>{f}</li>)}</ul>
                  </div>
                  <a className="lp-g4-tk__stub" href="#vao-lop">Thử 0đ →</a>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-g4-sec">
        <div className="lp-g4-wrap lp-g4-press">
          {NEWS.map((n, i) => (
            <article key={i} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}><p className="lp-g4-press__src">Bản tin Lôi Đài · Số {12 + i}</p><h3>{n.h}</h3><blockquote>“{n.q}”</blockquote><p className="lp-g4-press__by">— {n.n}</p></article>
          ))}
          <aside className="lp-g4-promise" data-rv>
            <span className="lp-g4-stamp" aria-hidden="true">Cam kết</span>
            <h3>Tập 4 tuần không tiến bộ — hoàn 100% học phí</h3>
            <p>Đo sức bền, tốc độ đấm và cân nặng tuần đầu và tuần thứ 4. Không cải thiện, Lôi Đài trả lại tiền, không hỏi lý do.</p>
            <details><summary>Có bị đánh đau khi mới tập không?</summary><p>Không. 6 tuần đầu không đối kháng. Khi sparring, bạn luôn đeo bảo hộ đầu, răng và găng 16oz.</p></details>
            <details><summary>Nữ có tập được không?</summary><p>Hơn 40% học viên là nữ. Có lớp Kickboxing nữ riêng vào sáng thứ 7.</p></details>
          </aside>
        </div>
      </section>

      <section className="lp-g4-final" id="vao-lop">
        <div className="lp-g4-wrap lp-g4-final__grid">
          <div data-rv>
            <p className="lp-g4-poster__top">Chuông sắp vang</p>
            <h2>Đăng ký lớp <em>đấm bốc</em> thử miễn phí</h2>
            <p className="lp-g4-lead">Mỗi lớp thử chỉ nhận 6 người để HLV kèm sát. Mang giày thể thao và một chai nước — găng, băng tay có sẵn.</p>
          </div>
          <DemoForm className="lp-g4-form" done="Vé của bạn đã được giữ! Đây là form minh hoạ — trên website thật, đăng ký sẽ về thẳng Zalo và email của học viện.">
            <p className="lp-g4-form__head">Vé vào cửa · Lớp thử</p>
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <select name="style" aria-label="Môn võ" defaultValue="Boxing">{STYLES.map(s => <option key={s.n}>{s.n}</option>)}</select>
            <select name="slot" aria-label="Buổi tập" defaultValue=""><option value="" disabled>Chọn buổi thử</option><option>Tối thứ 2 · 18:30</option><option>Tối thứ 4 · 18:30</option><option>Tối thứ 6 · 18:30</option><option>Sáng thứ 7 · 07:00</option></select>
            <button className="lp-g4-btn" type="submit">Giữ vé lớp thử</button>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-g4-foot"><span className="lp-g4-logo">{logo}</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-g4-sticky" href="#vao-lop">Đăng ký lớp đấm bốc 0đ</a>
    </main>
  );
}
