/** Landing page "Form 12" — chương trình PT 1:1 thay đổi vóc dáng 12 tuần, phong cách tạp chí trắng & xanh ngọc, số liệu trước/sau (app/demo/lp/gym-pt-12tuan.css). */
import { DemoFx, DemoForm } from '../fx';

const METRICS = [
  { k: 'Cân nặng', a: '78,4', b: '69,1', u: 'kg', d: '−9,3' },
  { k: 'Tỉ lệ mỡ', a: '28', b: '19', u: '%', d: '−9' },
  { k: 'Khối cơ', a: '31,2', b: '33,8', u: 'kg', d: '+2,6' }
];
const PHASES = [
  { w: 'Tuần 1–4', t: 'Nền tảng', d: 'Sửa tư thế, học 6 chuyển động gốc, ổn định giấc ngủ và lượng đạm mỗi ngày.', s: 1, e: 4 },
  { w: 'Tuần 5–8', t: 'Tăng tốc', d: 'Tăng khối lượng tập, thâm hụt calo có kiểm soát, thêm 2 buổi cardio ngắt quãng.', s: 5, e: 8 },
  { w: 'Tuần 9–12', t: 'Định hình', d: 'Tập theo nhóm cơ ưu tiên, tinh chỉnh dinh dưỡng, chuẩn bị duy trì sau chương trình.', s: 9, e: 12 }
];
const INCL = [
  ['36 buổi PT 1:1', 'Ba buổi mỗi tuần, 60 phút, cùng một huấn luyện viên suốt 12 tuần.'],
  ['Thực đơn theo khẩu vị Việt', 'Không ức gà luộc mỗi bữa. Cơm, phở, bún vẫn có — chỉ cần đúng lượng.'],
  ['Đo InBody mỗi 2 tuần', 'Theo dõi mỡ, cơ, nước bằng máy InBody 770 và ảnh chụp chuẩn góc.'],
  ['Nhắc nhở qua Zalo', 'HLV kiểm tra bữa ăn, bước chân và giấc ngủ mỗi tối. Không ai bị bỏ rơi.']
];
const CASES = [
  { n: 'Chị Minh Thư, 36 tuổi', j: 'Nhân viên ngân hàng', r: [['Mỡ', '31%', '22%'], ['Vòng eo', '84cm', '72cm']], q: 'Lần đầu tiên mình giảm cân mà không phải bỏ cơm.' },
  { n: 'Anh Đức Huy, 42 tuổi', j: 'Chủ doanh nghiệp', r: [['Cân nặng', '92kg', '81kg'], ['Huyết áp', '145', '122']], q: 'Bác sĩ bảo mình không cần uống thuốc huyết áp nữa.' },
  { n: 'Bạn Khánh Vy, 27 tuổi', j: 'Lập trình viên', r: [['Khối cơ', '19kg', '22kg'], ['Squat', '20kg', '60kg']], q: 'Từ người không hít được 1 cái xà, giờ mình tập 3 buổi/tuần.' }
];
const ROWS = [
  ['Số buổi PT 1:1', '24 buổi', '36 buổi', '36 buổi'],
  ['Thực đơn cá nhân', '✓', '✓', '✓'],
  ['Đo InBody', 'Mỗi 4 tuần', 'Mỗi 2 tuần', 'Mỗi tuần'],
  ['Kèm Zalo mỗi ngày', '—', '✓', '✓'],
  ['Massage phục hồi', '—', '2 lần', '6 lần'],
  ['Cam kết hoàn tiền', '—', '✓', '✓']
];

export function GymPt12tuanDemo() {
  const logo = <><b>Form</b><span>12</span></>;
  return (
    <main className="lp-g5">
      <DemoFx />
      <header className="lp-g5-nav">
        <a className="lp-g5-logo" href="#top">{logo}</a>
        <p className="lp-g5-nav__meta">Chương trình PT 1:1 · Cầu Giấy, Hà Nội</p>
        <a className="lp-g5-btn lp-g5-btn--sm" href="#tu-van">Đặt lịch tư vấn</a>
      </header>

      <section className="lp-g5-hero" id="top">
        <div className="lp-g5-wrap lp-g5-hero__grid">
          <div>
            <p className="lp-g5-eyebrow"><span>Khoá tháng 1/2027</span> Còn 8 suất huấn luyện viên</p>
            <h1>12 tuần.<br /><em>Một phiên bản</em> khoẻ hơn của bạn.</h1>
            <p className="lp-g5-lead">Chương trình huấn luyện cá nhân có số liệu đo được: kèm 1:1, thực đơn theo khẩu vị Việt và kiểm tra InBody mỗi 2 tuần. Không đạt mục tiêu — hoàn lại 50% học phí.</p>
            <div className="lp-g5-row"><a className="lp-g5-btn" href="#tu-van">Đặt lịch tư vấn PT miễn phí</a><a className="lp-g5-link" href="#ket-qua">Xem kết quả thật →</a></div>
            <ul className="lp-g5-trust"><li><b data-count="">418</b> học viên hoàn thành</li><li><b data-count="">7,8</b> kg mỡ giảm trung bình</li><li><b data-count="">94</b>% đạt mục tiêu</li></ul>
          </div>
          <aside className="lp-g5-dash" aria-label="Ví dụ số liệu một học viên">
            <header><p>Báo cáo tiến độ · Học viên #A127</p><span>Tuần 12 / 12</span></header>
            <div className="lp-g5-dash__metrics">
              {METRICS.map(m => (
                <div key={m.k}><p>{m.k}</p><p className="lp-g5-dash__ab"><s>{m.a}</s><b>{m.b}</b><small>{m.u}</small></p><p className={`lp-g5-dash__delta${m.d.startsWith('+') ? ' is-up' : ''}`}>{m.d}{m.u}</p></div>
              ))}
            </div>
            <svg className="lp-g5-chart" viewBox="0 0 400 170" role="img" aria-label="Biểu đồ: mỡ giảm, cơ tăng qua 12 tuần">
              <g stroke="#e4ebe7" strokeWidth="1">{[20, 60, 100, 140].map(y => <line key={y} x1="0" x2="400" y1={y} y2={y} />)}</g>
              <path d="M0 30 C60 34 90 50 130 62 S210 92 260 104 S350 122 400 126 L400 170 L0 170Z" fill="url(#g5fat)" />
              <path d="M0 30 C60 34 90 50 130 62 S210 92 260 104 S350 122 400 126" fill="none" stroke="#0f7b5a" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M0 120 C80 118 120 112 180 100 S300 76 400 66" fill="none" stroke="#a3d94a" strokeWidth="3.5" strokeDasharray="7 6" strokeLinecap="round" />
              <circle cx="400" cy="126" r="6" fill="#0f7b5a" /><circle cx="400" cy="66" r="6" fill="#a3d94a" />
              <defs><linearGradient id="g5fat" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#0f7b5a" stopOpacity=".22" /><stop offset="1" stopColor="#0f7b5a" stopOpacity="0" /></linearGradient></defs>
            </svg>
            <p className="lp-g5-dash__legend"><span className="is-fat">Mỡ cơ thể</span><span className="is-mus">Khối cơ</span><span>T1 → T12</span></p>
          </aside>
        </div>
      </section>

      <section className="lp-g5-sec">
        <div className="lp-g5-wrap">
          <div className="lp-g5-head" data-rv><p className="lp-g5-num">01</p><h2>Lộ trình ba giai đoạn</h2><p>Mỗi giai đoạn có mục tiêu đo được. Bạn luôn biết mình đang ở đâu và tuần sau cần làm gì.</p></div>
          <div className="lp-g5-gantt" data-rv>
            <div className="lp-g5-gantt__scale" aria-hidden="true">{Array.from({ length: 12 }).map((_, i) => <span key={i}>T{i + 1}</span>)}</div>
            {PHASES.map((p, i) => (
              <div key={i} className="lp-g5-gantt__row">
                <div className="lp-g5-gantt__bar" style={{ gridColumn: `${p.s} / ${p.e + 1}` }}><b>{p.w}</b>{p.t}</div>
                <p style={{ gridColumn: `${p.s} / ${p.s === 9 ? 13 : p.e + 5}` }}>{p.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-g5-sec lp-g5-sec--tint">
        <div className="lp-g5-wrap lp-g5-incl">
          <div className="lp-g5-head" data-rv><p className="lp-g5-num">02</p><h2>Trọn gói 12 tuần gồm</h2></div>
          <dl>
            {INCL.map(([t, d], i) => (
              <div key={i} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}><dt><i aria-hidden="true">{String(i + 1).padStart(2, '0')}</i>{t}</dt><dd>{d}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section className="lp-g5-sec" id="ket-qua">
        <div className="lp-g5-wrap">
          <div className="lp-g5-head" data-rv><p className="lp-g5-num">03</p><h2>Kết quả sau 12 tuần</h2><p>Số liệu đo bằng InBody 770 tại phòng tập, công bố khi học viên đồng ý.</p></div>
          <div className="lp-g5-cases">
            {CASES.map((c, i) => (
              <article key={i} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                <header><i aria-hidden="true">{c.n.split(',')[0].split(' ').pop()?.[0]}</i><p><b>{c.n}</b>{c.j}</p></header>
                {c.r.map(([k, a, b]) => (
                  <div key={k} className="lp-g5-case__row"><span>{k}</span><s>{a}</s><span aria-hidden="true">→</span><b>{b}</b></div>
                ))}
                <blockquote>“{c.q}”</blockquote>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-g5-sec lp-g5-sec--tint">
        <div className="lp-g5-wrap">
          <div className="lp-g5-head" data-rv><p className="lp-g5-num">04</p><h2>Học phí trọn khoá</h2><p>Trả một lần hoặc chia 3 kỳ không lãi suất.</p></div>
          <div className="lp-g5-table" data-rv role="table" aria-label="So sánh gói">
            <div className="lp-g5-table__row lp-g5-table__head" role="row">
              <span role="columnheader" />
              <span role="columnheader"><b>Khởi động</b><em>9,6tr</em></span>
              <span role="columnheader" className="is-hot"><small>Phổ biến nhất</small><b>Chuyển hoá</b><em>13,9tr</em></span>
              <span role="columnheader"><b>Toàn diện</b><em>18,5tr</em></span>
            </div>
            {ROWS.map(r => (
              <div key={r[0]} className="lp-g5-table__row" role="row">{r.map((c, j) => <span key={j} role="cell" className={j === 2 ? 'is-hot' : undefined}>{c}</span>)}</div>
            ))}
          </div>
          <div className="lp-g5-guar" data-rv>
            <span aria-hidden="true">50%</span>
            <p><b>Cam kết kết quả.</b> Tập đủ 36 buổi, theo thực đơn mà không đạt mục tiêu đã thống nhất ở buổi tư vấn — Form 12 hoàn lại 50% học phí trong 7 ngày.</p>
          </div>
        </div>
      </section>

      <section className="lp-g5-final" id="tu-van">
        <div className="lp-g5-wrap lp-g5-final__grid">
          <div data-rv>
            <p className="lp-g5-num">05</p>
            <h2>Đặt lịch tư vấn PT <em>miễn phí</em></h2>
            <p className="lp-g5-lead">45 phút gặp huấn luyện viên: đo InBody, đánh giá vận động, đặt mục tiêu 12 tuần cụ thể bằng con số. Không mua cũng không sao.</p>
            <ol className="lp-g5-final__steps"><li>Điền form</li><li>Nhận cuộc gọi xác nhận</li><li>Đến đo InBody & tư vấn</li></ol>
          </div>
          <DemoForm className="lp-g5-form" done="Đã đặt lịch tư vấn! Đây là form minh hoạ — trên website thật, lịch hẹn sẽ về thẳng Zalo và email của huấn luyện viên.">
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <fieldset><legend>Mục tiêu chính</legend>
              {['Giảm mỡ', 'Tăng cơ', 'Cải thiện sức khoẻ'].map((g, i) => <label key={g}><input type="radio" name="goal" value={g} defaultChecked={i === 0} /><span>{g}</span></label>)}
            </fieldset>
            <select name="time" aria-label="Thời gian tư vấn" defaultValue=""><option value="" disabled>Thời gian phù hợp</option><option>Sáng (7:00 – 11:00)</option><option>Chiều (14:00 – 17:00)</option><option>Tối (18:00 – 21:00)</option></select>
            <button className="lp-g5-btn" type="submit">Đặt lịch tư vấn PT</button>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-g5-foot"><span className="lp-g5-logo">{logo}</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-g5-sticky" href="#tu-van">Đặt lịch tư vấn PT miễn phí</a>
    </main>
  );
}
