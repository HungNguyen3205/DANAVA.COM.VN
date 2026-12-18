/** Mẫu landing page pilates-phuc-hoi — pilates trị liệu cùng chuyên viên vật lý trị liệu, xanh xô thơm (app/demo/lp/pilates-phuc-hoi.css). */
import { DemoFx, DemoForm } from '../fx';

const PAINS = [
  { z: 'Cổ', t: 'Mỏi cổ vai gáy', d: 'Cứng cổ, tê lan xuống tay sau giờ làm máy tính.' },
  { z: 'Lưng', t: 'Đau lưng dưới', d: 'Đau khi cúi, ngồi lâu, sáng dậy lưng cứng đờ.' },
  { z: 'Đĩa đệm', t: 'Thoát vị đĩa đệm nhẹ', d: 'Đã khám, bác sĩ khuyên tập vận động trị liệu.' },
  { z: 'Tư thế', t: 'Gù, lệch vai, vẹo nhẹ', d: 'Dáng đứng chưa thẳng, vai cao vai thấp.' },
  { z: 'Khớp', t: 'Sau chấn thương gối, hông', d: 'Giai đoạn phục hồi sau điều trị, cần lấy lại sức.' },
  { z: 'Sàn chậu', t: 'Sau sinh, tuổi trung niên', d: 'Yếu cơ sàn chậu, đau vùng xương cụt.' }
];
const STEPS = [
  { t: 'Đánh giá tư thế 45 phút', d: 'Chụp phân tích dáng đứng, đo tầm vận động khớp, kiểm tra cơ lõi và hỏi bệnh sử.' },
  { t: 'Phác đồ cá nhân', d: 'Chuyên viên vật lý trị liệu lập lộ trình 8–12 tuần, giải thích rõ nguyên nhân cơn đau.' },
  { t: 'Tập 1:1 trên máy chuyên dụng', d: 'Reformer, Cadillac, Chair — kiểm soát lực từng gam, an toàn cho cột sống.' },
  { t: 'Tái đánh giá mỗi 4 tuần', d: 'So sánh số đo, điểm đau và ảnh tư thế. Điều chỉnh bài tập theo tiến triển.' }
];
const TEAM = [
  { n: 'ThS. Nguyễn Hoàng Nam', r: 'Vật lý trị liệu cơ xương khớp · 12 năm' },
  { n: 'CN. Trần Bảo Châu', r: 'Pilates lâm sàng · Chứng chỉ Polestar' },
  { n: 'CN. Lê Quỳnh Như', r: 'Phục hồi sàn chậu & sau sinh' }
];
const FAQ = [
  { q: 'Pilates trị liệu khác pilates thông thường thế nào?', a: 'Buổi tập do chuyên viên vật lý trị liệu dẫn, dựa trên kết quả đánh giá và chẩn đoán của bác sĩ. Mục tiêu là giảm đau và phục hồi chức năng, không phải giảm cân.' },
  { q: 'Có cần giấy chỉ định của bác sĩ không?', a: 'Không bắt buộc. Nếu có phim X-quang, MRI hay kết quả khám, bạn mang theo để buổi đánh giá chính xác hơn.' },
  { q: 'Bao lâu thì thấy đỡ đau?', a: 'Phần lớn khách hàng giảm đau rõ sau 4–6 buổi. Lộ trình đầy đủ thường 8–12 tuần tuỳ tình trạng.' }
];

function Spine() {
  const v = Array.from({ length: 24 }, (_, i) => {
    const y = 30 + i * 15.5;
    const x = Math.round((150 - 22 * Math.sin((i / 23) * Math.PI * 2)) * 10) / 10;
    const w = Math.round(22 + i * 1.3);
    return { x, y, w, hot: i === 4 || i === 5 || i === 20 || i === 21 };
  });
  return (
    <svg className="lp-p5-spine" viewBox="0 0 300 440" aria-hidden="true">
      <path d={`M${v.map(p => `${p.x} ${p.y + 5}`).join(' L')}`} fill="none" stroke="#b7cbb5" strokeWidth="3" strokeDasharray="2 5" />
      {v.map((p, i) => (
        <g key={i}>
          <rect x={p.x - p.w / 2} y={p.y} width={p.w} height="11" rx="5" fill={p.hot ? '#e2775a' : '#fff'} stroke={p.hot ? '#c4573b' : '#3f6650'} strokeWidth="1.6" />
          <path d={`M${p.x - p.w / 2 - 6} ${p.y + 5.5} h5 M${p.x + p.w / 2 + 1} ${p.y + 5.5} h5`} stroke="#3f6650" strokeWidth="1.6" strokeLinecap="round" />
          {p.hot && i % 2 === 0 && <circle className="lp-p5-ping" cx={p.x} cy={p.y + 13} r="22" fill="none" stroke="#e2775a" strokeWidth="1.5" />}
        </g>
      ))}
      <path d="M128 404 L172 404 L156 436 L144 436 Z" fill="#fff" stroke="#3f6650" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

export function PilatesPhucHoiDemo() {
  return (
    <main className="lp-p5">
      <DemoFx />
      <header className="lp-p5-nav">
        <a className="lp-p5-logo" href="#top"><i aria-hidden="true">+</i>Trục Pilates Clinic</a>
        <p className="lp-p5-nav__tel">Hotline <b>1900 0000</b></p>
        <a className="lp-p5-btn lp-p5-btn--sm" href="#dat-lich">Đặt lịch đánh giá</a>
      </header>

      <section className="lp-p5-hero" id="top">
        <div className="lp-p5-wrap lp-p5-hero__grid">
          <div>
            <p className="lp-p5-label">Pilates trị liệu · Vật lý trị liệu cột sống</p>
            <h1>Hết đau lưng, cổ vai gáy <em>từ gốc rễ</em> — không chỉ xoa dịu</h1>
            <p className="lp-p5-lead">Chuyên viên vật lý trị liệu đánh giá tư thế, tìm đúng nhóm cơ yếu và hướng dẫn bạn tập 1:1 trên máy pilates chuyên dụng.</p>
            <div className="lp-p5-row"><a className="lp-p5-btn" href="#dat-lich">Đặt lịch đánh giá tư thế</a><span className="lp-p5-free">Giá 350K · <s>600K</s> trong tháng này</span></div>
            <ul className="lp-p5-proof">
              <li><b data-count="">2.150</b><span>ca phục hồi</span></li>
              <li><b data-count="">87%</b><span>giảm đau sau 6 buổi</span></li>
              <li><b data-count="">9</b><span>chuyên viên VLTL</span></li>
            </ul>
          </div>
          <div className="lp-p5-chart" data-rv>
            <p className="lp-p5-chart__head"><span>Phiếu đánh giá tư thế</span><span>Mẫu #A-0214</span></p>
            <Spine />
            <p className="lp-p5-call lp-p5-call--c"><b>C5–C6</b>Căng cơ thang trên</p>
            <p className="lp-p5-call lp-p5-call--l"><b>L4–L5</b>Yếu cơ ngang bụng</p>
            <p className="lp-p5-call lp-p5-call--s"><b>Điểm đau</b>7,2 → 2,1</p>
          </div>
        </div>
      </section>

      <ul className="lp-p5-badges lp-p5-wrap">
        <li>Giấy phép hoạt động Sở Y tế</li><li>Đối tác phòng khám cơ xương khớp</li><li>Máy Balanced Body chính hãng</li><li>Hồ sơ theo dõi điện tử</li>
      </ul>

      <section className="lp-p5-sec lp-p5-wrap">
        <p className="lp-p5-label">Phù hợp với bạn nếu</p>
        <h2>Cơn đau đang níu chân bạn</h2>
        <div className="lp-p5-pains">
          {PAINS.map((p, i) => (
            <article key={p.t} data-rv style={{ ['--d' as string]: `${(i % 3) * 100}ms` }}>
              <span className="lp-p5-pains__z">{p.z}</span><h3>{p.t}</h3><p>{p.d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-p5-process">
        <div className="lp-p5-wrap lp-p5-process__grid">
          <div className="lp-p5-process__intro">
            <p className="lp-p5-label">Quy trình</p>
            <h2>Bốn bước, có số liệu đo được</h2>
            <div className="lp-p5-bars" aria-label="Điểm đau trung bình (thang 10)">
              <p><span>Tuần 0</span><i style={{ ['--w' as string]: '72%' }} /><b>7,2</b></p>
              <p><span>Tuần 4</span><i style={{ ['--w' as string]: '44%' }} /><b>4,4</b></p>
              <p><span>Tuần 8</span><i style={{ ['--w' as string]: '21%' }} /><b>2,1</b></p>
              <small>Điểm đau trung bình (VAS) của 312 khách hàng năm 2026</small>
            </div>
          </div>
          <ol className="lp-p5-steps">
            {STEPS.map((s, i) => <li key={s.t} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}><b>Bước {i + 1}</b><h3>{s.t}</h3><p>{s.d}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="lp-p5-sec lp-p5-wrap">
        <p className="lp-p5-label">Đội ngũ chuyên môn</p>
        <h2>Người hiểu cột sống của bạn</h2>
        <div className="lp-p5-team">
          {TEAM.map((m, i) => (
            <article key={m.n} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
              <span className="lp-p5-avatar" aria-hidden="true">{m.n.split(' ').slice(-1)[0][0]}</span>
              <div><h3>{m.n}</h3><p>{m.r}</p></div>
            </article>
          ))}
        </div>
        <blockquote className="lp-p5-quote">“Đau thắt lưng 3 năm, uống thuốc rồi lại đau. Ở Trục, anh Nam chỉ ra mình yếu cơ mông và ngồi sai. 10 tuần sau mình chạy bộ lại được.”<cite>Anh Đỗ Minh Khang · 41 tuổi · kỹ sư</cite></blockquote>
      </section>

      <section className="lp-p5-sec lp-p5-wrap" id="goi">
        <h2>Chi phí minh bạch</h2>
        <div className="lp-p5-plans">
          <article className="lp-p5-plan lp-p5-plan--hot"><h3>Buổi đánh giá tư thế</h3><p className="lp-p5-plan__p">350K <s>600K</s></p><p>45 phút với chuyên viên VLTL, báo cáo tư thế và gợi ý bài tập tại nhà. Trừ vào gói nếu đăng ký liệu trình.</p><a className="lp-p5-btn" href="#dat-lich">Đặt lịch ngay</a></article>
          <article className="lp-p5-plan"><h3>Liệu trình 8 buổi</h3><p className="lp-p5-plan__p">4,8tr</p><p>Tập 1:1, 2 buổi mỗi tuần, tái đánh giá cuối liệu trình.</p></article>
          <article className="lp-p5-plan"><h3>Liệu trình 16 buổi</h3><p className="lp-p5-plan__p">8,8tr</p><p>Cho thoát vị đĩa đệm, sau phẫu thuật — kèm 2 buổi tái đánh giá.</p></article>
        </div>
      </section>

      <section className="lp-p5-sec lp-p5-wrap lp-p5-faq">
        <h2>Giải đáp</h2>
        <div>{FAQ.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
      </section>

      <section className="lp-p5-cta" id="dat-lich">
        <div className="lp-p5-wrap lp-p5-cta__grid">
          <div>
            <h2>Đặt lịch đánh giá tư thế</h2>
            <p>Chuyên viên sẽ gọi lại trong 2 giờ làm việc để hỏi tình trạng và xếp lịch. Mang theo phim chụp nếu có.</p>
            <ul className="lp-p5-cta__list"><li>Thứ 2 – Chủ nhật, 7:00 – 20:00</li><li>Cơ sở Quận 1 và Phú Nhuận</li></ul>
          </div>
          <DemoForm className="lp-p5-form" done="Đã nhận lịch hẹn! Đây là form minh hoạ — trên website thật, lịch hẹn sẽ về thẳng Zalo và email của phòng tập.">
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <select name="issue" aria-label="Vấn đề gặp phải" defaultValue="Đau lưng dưới">{PAINS.map(p => <option key={p.t}>{p.t}</option>)}</select>
            <select name="branch" aria-label="Cơ sở" defaultValue="Quận 1"><option>Quận 1</option><option>Phú Nhuận</option></select>
            <button className="lp-p5-btn" type="submit">Đặt lịch đánh giá</button>
          </DemoForm>
        </div>
      </section>

      <footer className="lp-p5-foot"><span className="lp-p5-logo"><i aria-hidden="true">+</i>Trục Pilates Clinic</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-p5-sticky" href="#dat-lich">Đặt lịch đánh giá · 350K</a>
    </main>
  );
}
