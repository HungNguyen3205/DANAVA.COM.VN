/** Landing page "Aqua Mây" — lớp aerobic dưới nước & bơi trị liệu cho phụ nữ và người lớn tuổi (app/demo/lp/pool-aqua-fit.css). */
import { DemoFx, DemoForm } from '../fx';

const FOR = [
  { t: 'Phụ nữ sau sinh', d: 'Lấy lại vóc dáng nhẹ nhàng, không áp lực lên sàn chậu và khớp gối.', ic: 'M12 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm-4 9h8l-1 9h-6z' },
  { t: 'Người từ 50 tuổi', d: 'Tăng sức bền tim mạch, giữ thăng bằng, ngủ ngon hơn sau mỗi buổi.', ic: 'M12 2l2.6 6.5L21 9l-5 4.5L17.5 21 12 17l-5.5 4L8 13.5 3 9l6.4-.5z' },
  { t: 'Đau lưng, thoái hoá khớp', d: 'Nước nâng đỡ 90% trọng lượng cơ thể — vận động mà không đau.', ic: 'M4 12c4-8 12-8 16 0-4 8-12 8-16 0zm8-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z' }
];
const CLASSES = [
  { n: 'Aqua Aerobic', d: 'Nhảy theo nhạc trong hồ sâu ngang ngực, đốt 400 kcal/buổi.', lv: 3, c: 'coral' },
  { n: 'Aqua Stretch', d: 'Giãn cơ, xoay khớp với phao xốp, phù hợp mọi thể trạng.', lv: 1, c: 'mint' },
  { n: 'Aqua Core', d: 'Siết bụng, săn chắc mông đùi với tạ nước và ván bơi.', lv: 2, c: 'sun' },
  { n: 'Bơi trị liệu', d: 'Bài tập phục hồi riêng theo chỉ định của chuyên viên vật lý trị liệu.', lv: 1, c: 'teal' }
];
const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const SLOTS: { h: string; row: (string | null)[] }[] = [
  { h: '06:00', row: ['Aqua Aerobic', 'Aqua Stretch', 'Aqua Aerobic', 'Aqua Stretch', 'Aqua Aerobic', 'Aqua Core', null] },
  { h: '09:00', row: ['Bơi trị liệu', 'Aqua Core', 'Bơi trị liệu', 'Aqua Core', 'Bơi trị liệu', 'Aqua Stretch', 'Aqua Stretch'] },
  { h: '17:30', row: ['Aqua Core', 'Aqua Aerobic', 'Aqua Core', 'Aqua Aerobic', 'Aqua Stretch', null, 'Aqua Aerobic'] }
];
const CLS: Record<string, string> = { 'Aqua Aerobic': 'coral', 'Aqua Stretch': 'mint', 'Aqua Core': 'sun', 'Bơi trị liệu': 'teal' };
const PRICES = [
  { n: 'Thẻ 8 buổi', s: 'Dùng trong 6 tuần', p: '1.200.000', l: ['Mọi lớp nhóm', 'Tủ đồ & khăn tắm', 'Đo chỉ số cơ thể đầu khoá'] },
  { n: 'Không giới hạn', s: 'Theo tháng', p: '1.650.000', l: ['Tham gia mọi lớp, mọi khung giờ', 'Xông hơi sau buổi tập', 'Theo dõi tiến bộ hằng tháng', 'Mang theo 1 người thân 1 lần'], hot: true },
  { n: 'Trị liệu 1 kèm 1', s: '10 buổi × 45 phút', p: '4.500.000', l: ['Chuyên viên vật lý trị liệu', 'Lộ trình theo chỉ định bác sĩ', 'Hồ nước ấm 33°C riêng'] }
];
const REVIEWS = [
  { q: 'Tôi 62 tuổi, đau gối 5 năm. Sau 2 tháng tập dưới nước, tôi leo cầu thang không còn phải vịn tay.', n: 'Cô Mai Hương', a: '62 tuổi · Aqua Stretch' },
  { q: 'Sau sinh bé thứ hai, chạy bộ thì đau hông. Ở đây vừa vui vừa đổ mồ hôi mà không thấy mệt khớp.', n: 'Chị Ngọc Diệp', a: '34 tuổi · Aqua Aerobic' }
];
const FAQ = [
  { q: 'Tôi không biết bơi có tập được không?', a: 'Được. Các lớp nhóm tập ở hồ sâu 1,1–1,3 m, nước chỉ ngang ngực, luôn đứng chạm đáy.' },
  { q: 'Có lớp chỉ dành cho nữ không?', a: 'Tất cả lớp sáng 6:00 và 9:00 chỉ dành cho nữ, huấn luyện viên nữ, khu thay đồ riêng tư.' },
  { q: 'Người cao huyết áp có tập được không?', a: 'Phần lớn là được, nhưng bạn nên báo trước để chuyên viên điều chỉnh cường độ và theo dõi nhịp tim.' }
];

export function PoolAquaFitDemo() {
  return (
    <main className="lp-b3">
      <DemoFx />
      <header className="lp-b3-nav">
        <a className="lp-b3-logo" href="#top"><span aria-hidden="true" />aqua<b>mây</b></a>
        <a className="lp-b3-nav__link" href="#lich">Lịch lớp tuần này</a>
        <a className="lp-b3-btn lp-b3-btn--sm" href="#dang-ky">Đăng ký lớp thử</a>
      </header>

      <section className="lp-b3-hero" id="top">
        <div className="lp-b3-wrap lp-b3-hero__grid">
          <div>
            <p className="lp-b3-tag">Lớp thử đầu tiên 0đ · chỉ trong tháng 12</p>
            <h1>Tập luyện <em>nhẹ như mây</em>,<br />khoẻ từ trong nước</h1>
            <p className="lp-b3-lead">Aerobic dưới nước và bơi trị liệu cho phụ nữ và người lớn tuổi. Nước nâng đỡ khớp, bạn chỉ việc tận hưởng âm nhạc và nụ cười.</p>
            <div className="lp-b3-row"><a className="lp-b3-btn" href="#dang-ky">Đăng ký lớp thử</a><a className="lp-b3-ghost" href="#lich">Xem lịch tuần ↓</a></div>
            <ul className="lp-b3-proof">
              <li><b data-count="">1.600</b><span>hội viên thân thiết</span></li>
              <li><b data-count="">90</b>%<span>giảm tải lên khớp</span></li>
              <li><b data-count="">33</b>°C<span>hồ nước ấm trị liệu</span></li>
            </ul>
          </div>
          <div className="lp-b3-art" aria-hidden="true">
            <div className="lp-b3-porthole"><span className="lp-b3-caustic" /><span className="lp-b3-caustic lp-b3-caustic--2" />
              <i className="lp-b3-noodle lp-b3-noodle--1" /><i className="lp-b3-noodle lp-b3-noodle--2" /><i className="lp-b3-noodle lp-b3-noodle--3" />
            </div>
            <div className="lp-b3-note lp-b3-note--1"><b>400</b> kcal / buổi aerobic</div>
            <div className="lp-b3-note lp-b3-note--2">Huấn luyện viên nữ 100%</div>
          </div>
        </div>
      </section>

      <section className="lp-b3-sec">
        <div className="lp-b3-wrap">
          <h2 className="lp-b3-center" data-rv>Dành cho <em>ai</em>?</h2>
          <div className="lp-b3-for">
            {FOR.map((f, i) => (
              <article key={i} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={f.ic} /></svg>
                <h3>{f.t}</h3><p>{f.d}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-b3-sec lp-b3-classes">
        <div className="lp-b3-wrap lp-b3-classes__grid">
          <div data-rv><p className="lp-b3-kick">4 lớp · 45 phút</p><h2>Chọn nhịp <em>hợp với bạn</em></h2><p className="lp-b3-lead">Mỗi lớp tối đa 12 người. Chấm tròn cho biết cường độ, từ thư giãn tới đổ mồ hôi.</p></div>
          <ul>
            {CLASSES.map((c, i) => (
              <li key={i} className={`lp-b3-c--${c.c}`} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}>
                <h3>{c.n}</h3><p>{c.d}</p>
                <span className="lp-b3-lv" aria-label={`Cường độ ${c.lv}/3`}>{[1, 2, 3].map(k => <i key={k} className={k <= c.lv ? 'is-on' : ''} />)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="lp-b3-sec" id="lich">
        <div className="lp-b3-wrap">
          <h2 className="lp-b3-center" data-rv>Lịch lớp <em>trong tuần</em></h2>
          <div className="lp-b3-tt" data-rv>
            <div className="lp-b3-tt__grid">
              <span />{DAYS.map(d => <b key={d}>{d}</b>)}
              {SLOTS.map(s => [<time key={s.h}>{s.h}</time>, ...s.row.map((c, j) => c ? <span key={s.h + j} className={`lp-b3-pill lp-b3-c--${CLS[c]}`}>{c}</span> : <span key={s.h + j} className="lp-b3-pill lp-b3-pill--off">Nghỉ</span>)])}
            </div>
          </div>
          <p className="lp-b3-legend">Lớp 6:00 và 9:00: chỉ dành cho nữ · Hồ trị liệu mở cả ngày theo lịch hẹn</p>
        </div>
      </section>

      <section className="lp-b3-sec lp-b3-prices__sec">
        <div className="lp-b3-wrap">
          <h2 className="lp-b3-center" data-rv>Gói tập <em>dễ chọn</em></h2>
          <div className="lp-b3-prices">
            {PRICES.map((p, i) => (
              <article key={i} className={p.hot ? 'is-hot' : ''} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
                {p.hot && <p className="lp-b3-ribbon">Tiết kiệm nhất</p>}
                <h3>{p.n}</h3><p className="lp-b3-prices__s">{p.s}</p>
                <p className="lp-b3-prices__p"><b>{p.p}</b> đ</p>
                <ul>{p.l.map((x, j) => <li key={j}>{x}</li>)}</ul>
                <a className={p.hot ? 'lp-b3-btn' : 'lp-b3-btn lp-b3-btn--soft'} href="#dang-ky">Bắt đầu với lớp thử</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-b3-sec">
        <div className="lp-b3-wrap lp-b3-rev">
          {REVIEWS.map((r, i) => (
            <figure key={i} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}>
              <span className="lp-b3-rev__av" aria-hidden="true">{r.n.split(' ').pop()![0]}</span>
              <blockquote>{r.q}</blockquote><figcaption><b>{r.n}</b> · {r.a}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="lp-b3-sec lp-b3-faq">
        <div className="lp-b3-wrap lp-b3-faq__in">
          <h2 className="lp-b3-center" data-rv>Câu hỏi <em>thường gặp</em></h2>
          {FAQ.map((f, i) => <details key={i} data-rv open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}
        </div>
      </section>

      <section className="lp-b3-final" id="dang-ky">
        <div className="lp-b3-wrap lp-b3-final__card" data-rv>
          <div>
            <h2>Thử <em>một buổi</em>, miễn phí</h2>
            <p className="lp-b3-lead">Mang theo đồ bơi — khăn, mũ bơi và nước uống đã có sẵn. Chuyên viên gọi lại để chọn lớp phù hợp sức khoẻ của bạn.</p>
          </div>
          <DemoForm className="lp-b3-form" done="Cảm ơn bạn! Đây là form minh hoạ — trên website thật, đăng ký lớp thử sẽ về thẳng Zalo và email của trung tâm.">
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <select name="class" defaultValue="" aria-label="Lớp muốn thử"><option value="" disabled>Lớp muốn thử</option>{CLASSES.map(c => <option key={c.n}>{c.n}</option>)}</select>
            <input name="note" placeholder="Vấn đề sức khoẻ cần lưu ý (nếu có)" aria-label="Lưu ý sức khoẻ" />
            <button className="lp-b3-btn" type="submit">Đăng ký lớp thử</button>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-b3-foot"><span className="lp-b3-logo"><span aria-hidden="true" />aqua<b>mây</b></span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-b3-sticky" href="#dang-ky">Đăng ký lớp thử 0đ</a>
    </main>
  );
}
