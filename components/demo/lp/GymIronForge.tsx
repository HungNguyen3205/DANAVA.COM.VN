/** Landing page "Iron Forge" — CLB sức mạnh / powerlifting, phong cách công nghiệp thép & vàng cảnh báo (app/demo/lp/gym-iron-forge.css). */
import { DemoFx, DemoForm } from '../fx';

const LIFTS = [
  { k: 'SQUAT', who: 'Trần Đức Mạnh', kg: '265', cls: 'Hạng 93kg' },
  { k: 'BENCH', who: 'Lê Hoàng Phúc', kg: '182', cls: 'Hạng 83kg' },
  { k: 'DEADLIFT', who: 'Nguyễn Thị Hà', kg: '190', cls: 'Hạng 63kg nữ' },
  { k: 'TOTAL', who: 'Phạm Quốc Bảo', kg: '742', cls: 'Hạng 105kg' }
];
const GEAR = [
  { n: '01', t: '12 rack thi đấu', d: 'Rack chuẩn IPF, bục deadlift cao su 40mm, thả tạ thoải mái không ai nhắc.' },
  { n: '02', t: '8 tấn tạ đĩa', d: 'Đĩa tạ hiệu chuẩn, đòn 20kg Ohio, đòn squat chuyên dụng, xích và dây kháng lực.' },
  { n: '03', t: 'HLV có chứng chỉ', d: '5 huấn luyện viên từng thi đấu quốc gia, chỉnh kỹ thuật từng rep.' },
  { n: '04', t: 'Giáo án theo chu kỳ', d: 'Lên kế hoạch 12 tuần, đo 1RM mỗi chu kỳ, ghi chép tiến bộ trên app.' }
];
const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const SLOTS = [
  { h: '06:00', c: ['Squat', 'Bench', 'Deadlift', 'Squat', 'Bench', 'Thi thử', '—'] },
  { h: '17:30', c: ['Kỹ thuật', 'Squat', 'Bench', 'Deadlift', 'Kỹ thuật', 'Open gym', 'Open gym'] },
  { h: '19:30', c: ['Deadlift', 'Phụ trợ', 'Squat', 'Bench', 'Phụ trợ', '—', '—'] }
];
const PLANS = [
  { n: 'Thẻ sắt', kg: '10', p: '590K', per: '/tháng', f: ['Tập tự do 5h – 23h', 'Tủ đồ & phấn tay miễn phí', 'Đo 1RM mỗi tháng'] },
  { n: 'Thẻ thép', kg: '20', p: '1.290K', per: '/tháng', hot: true, f: ['Mọi quyền lợi Thẻ sắt', '3 buổi nhóm/tuần với HLV', 'Giáo án 12 tuần cá nhân hoá', 'Quay video phân tích kỹ thuật'] },
  { n: 'Đội thi đấu', kg: '25', p: '2.490K', per: '/tháng', f: ['HLV kèm 1:1 mỗi tuần', 'Peaking trước giải', 'Đăng ký giải & hỗ trợ tại sàn'] }
];
const REVIEWS = [
  { q: 'Sau 6 tháng ở Iron Forge, deadlift của mình từ 120 lên 185kg. Ở đây không ai cười khi bạn gầm lên lúc kéo tạ.', n: 'Hoàng Long', w: 'Thành viên Thẻ thép' },
  { q: 'Là nữ, mình từng ngại phòng tạ. HLV chỉnh từng chút, giờ mình squat 110kg và vừa thi giải đầu tiên.', n: 'Thu Trang', w: 'Đội thi đấu' },
  { q: 'Thiết bị chuẩn thi đấu, không gian rộng, không phải xếp hàng chờ rack. Đáng từng đồng.', n: 'Minh Quân', w: 'Thành viên 2 năm' }
];
const FAQ = [
  { q: 'Mình chưa từng tập tạ, có theo được không?', a: 'Được. Buổi tập thử bắt đầu bằng đánh giá vận động và học kỹ thuật với thanh đòn rỗng. Mức tạ tăng dần theo giáo án.' },
  { q: 'Buổi tập thử gồm những gì?', a: '75 phút: khởi động, học 3 bài squat – bench – deadlift, đo sức mạnh nền và tư vấn gói phù hợp. Hoàn toàn miễn phí.' },
  { q: 'Có giữ thẻ khi đi công tác không?', a: 'Có. Thẻ tháng được bảo lưu tối đa 30 ngày mỗi năm, chỉ cần báo trước qua Zalo.' }
];

export function GymIronForgeDemo() {
  const logo = <><svg viewBox="0 0 40 20" aria-hidden="true"><rect x="0" y="3" width="6" height="14" /><rect x="7" y="0" width="5" height="20" /><rect x="12" y="8.5" width="16" height="3" /><rect x="28" y="0" width="5" height="20" /><rect x="34" y="3" width="6" height="14" /></svg>IRON FORGE</>;
  return (
    <main className="lp-g1">
      <DemoFx />
      <header className="lp-g1-nav">
        <a className="lp-g1-logo" href="#top">{logo}</a>
        <p className="lp-g1-nav__tag">CLB sức mạnh · Quận 7, TP.HCM</p>
        <a className="lp-g1-btn lp-g1-btn--sm" href="#tap-thu">Tập thử 0đ</a>
      </header>

      <section className="lp-g1-hero" id="top">
        <div className="lp-g1-wrap lp-g1-hero__grid">
          <div className="lp-g1-hero__copy">
            <p className="lp-g1-tag">// Powerlifting · Strength · Từ 0 đến sàn thi đấu</p>
            <h1>NÂNG<br /><em>NẶNG</em><br />HƠN.</h1>
            <p className="lp-g1-lead">Phòng tạ dành cho người nghiêm túc với sức mạnh. 12 rack thi đấu, 8 tấn tạ đĩa và huấn luyện viên chỉnh từng rep — cho dù bạn mới cầm thanh đòn lần đầu.</p>
            <div className="lp-g1-row"><a className="lp-g1-btn" href="#tap-thu">Đặt buổi tập thử miễn phí →</a><a className="lp-g1-link" href="#bang-gia">Xem bảng giá</a></div>
          </div>
          <div className="lp-g1-plate" aria-hidden="true">
            <svg viewBox="0 0 400 400">
              <defs><radialGradient id="g1steel" cx="40%" cy="35%"><stop offset="0" stopColor="#5a5a5a" /><stop offset=".6" stopColor="#262626" /><stop offset="1" stopColor="#111" /></radialGradient></defs>
              <circle cx="200" cy="200" r="190" fill="url(#g1steel)" stroke="#ffd400" strokeWidth="6" />
              <circle cx="200" cy="200" r="150" fill="none" stroke="#000" strokeOpacity=".6" strokeWidth="18" />
              <circle cx="200" cy="200" r="120" fill="none" stroke="#ffd400" strokeOpacity=".25" strokeWidth="2" strokeDasharray="4 10" />
              <circle cx="200" cy="200" r="44" fill="#0b0b0b" stroke="#777" strokeWidth="8" />
              <circle cx="200" cy="200" r="25" fill="#000" />
              <text x="200" y="118" textAnchor="middle" fill="#ffd400" fontSize="46" style={{ fontFamily: "var(--f-anton)" }}>20 KG</text>
              <text x="200" y="306" textAnchor="middle" fill="#bbb" fontSize="18" letterSpacing="6" style={{ fontFamily: "var(--f-barlowc)", fontWeight: 600 }}>IRON FORGE · CAL</text>
            </svg>
            <span className="lp-g1-plate__sticker">TẬP THỬ<b>0Đ</b></span>
          </div>
        </div>
        <ul className="lp-g1-wrap lp-g1-stats">
          <li><b data-count="">1.240</b><span>thành viên đang tập</span></li>
          <li><b data-count="">37</b><span>huy chương giải quốc gia</span></li>
          <li><b data-count="">12</b><span>rack chuẩn thi đấu</span></li>
          <li><b>5h–23h</b><span>mở cửa mỗi ngày</span></li>
        </ul>
      </section>

      <div className="lp-g1-tape" aria-hidden="true"><p>{'SQUAT ✦ BENCH ✦ DEADLIFT ✦ KHÔNG ĐƯỜNG TẮT ✦ '.repeat(6)}</p></div>

      <section className="lp-g1-sec">
        <div className="lp-g1-wrap lp-g1-board">
          <div data-rv><p className="lp-g1-tag">// Bảng kỷ lục phòng tập</p><h2>Kỷ lục được viết bằng <em>phấn</em> và mồ hôi</h2><p className="lp-g1-muted">Mỗi tên trên bảng từng là người mới. Lần đo 1RM tiếp theo có thể là của bạn.</p></div>
          <ol>
            {LIFTS.map((l, i) => (
              <li key={i} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}><span className="lp-g1-board__k">{l.k}</span><span className="lp-g1-board__w"><b>{l.who}</b>{l.cls}</span><span className="lp-g1-board__kg">{l.kg}<small>kg</small></span></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-g1-sec lp-g1-sec--steel">
        <div className="lp-g1-wrap">
          <p className="lp-g1-tag" data-rv>// Thiết bị & con người</p>
          <h2 data-rv>Không máy chạy bộ.<br />Chỉ có <em>sắt</em>.</h2>
          <div className="lp-g1-gear">
            {GEAR.map((g, i) => (
              <article key={i} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}><span>{g.n}</span><h3>{g.t}</h3><p>{g.d}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-g1-sec">
        <div className="lp-g1-wrap">
          <p className="lp-g1-tag" data-rv>// Lịch lớp nhóm có HLV</p>
          <h2 data-rv>Lịch tập tuần này</h2>
          <div className="lp-g1-sched" data-rv>
            <div className="lp-g1-sched__row lp-g1-sched__head"><b>Giờ</b>{DAYS.map(d => <b key={d}>{d}</b>)}</div>
            {SLOTS.map(s => (
              <div className="lp-g1-sched__row" key={s.h}><b>{s.h}</b>{s.c.map((c, j) => <i key={j} className={c === '—' ? 'is-off' : c === 'Thi thử' ? 'is-hot' : undefined}><small>{DAYS[j]}</small>{c}</i>)}</div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-g1-sec lp-g1-sec--steel" id="bang-gia">
        <div className="lp-g1-wrap">
          <p className="lp-g1-tag" data-rv>// Chọn tấm tạ của bạn</p>
          <h2 data-rv>Bảng giá thẻ tập</h2>
          <div className="lp-g1-plans">
            {PLANS.map((p, i) => (
              <article key={i} className={`lp-g1-plan${p.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                {p.hot && <p className="lp-g1-plan__flag">Chọn nhiều nhất</p>}
                <p className="lp-g1-plan__kg">{p.kg}<small>kg</small></p>
                <h3>{p.n}</h3>
                <p className="lp-g1-plan__p"><b>{p.p}</b>{p.per}</p>
                <ul>{p.f.map((f, j) => <li key={j}>{f}</li>)}</ul>
                <a className={`lp-g1-btn${p.hot ? '' : ' lp-g1-btn--line'}`} href="#tap-thu">Tập thử trước</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-g1-sec">
        <div className="lp-g1-wrap lp-g1-revs">
          {REVIEWS.map((r, i) => (
            <figure key={i} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
              <blockquote>“{r.q}”</blockquote>
              <figcaption><b>{r.n}</b>{r.w}</figcaption>
            </figure>
          ))}
        </div>
        <div className="lp-g1-wrap lp-g1-faq">
          <h2 data-rv>Hỏi nhanh</h2>
          <div>{FAQ.map((f, i) => <details key={i} data-rv open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
        </div>
      </section>

      <section className="lp-g1-cta" id="tap-thu">
        <div className="lp-g1-wrap lp-g1-cta__grid">
          <div data-rv>
            <p className="lp-g1-tag">// Buổi đầu tiên tính bằng 0đ</p>
            <h2>Đến. Nâng.<br /><em>Quyết định sau.</em></h2>
            <p className="lp-g1-muted">75 phút với HLV: học kỹ thuật 3 bài chính, đo sức mạnh nền và nhận giáo án 4 tuần mang về. Không ép mua thẻ.</p>
            <p className="lp-g1-addr">88 Nguyễn Thị Thập, Quận 7 · 0909 000 000</p>
          </div>
          <DemoForm className="lp-g1-form" done="Đã ghi nhận lịch tập thử! Đây là form minh hoạ — trên website thật, đăng ký sẽ về thẳng Zalo và email của phòng tập.">
            <p className="lp-g1-form__title">Phiếu đăng ký tập thử</p>
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <select name="level" aria-label="Kinh nghiệm" defaultValue="">
              <option value="" disabled>Kinh nghiệm tập tạ</option><option>Chưa từng tập</option><option>Dưới 1 năm</option><option>Trên 1 năm</option><option>Đã thi đấu</option>
            </select>
            <select name="slot" aria-label="Khung giờ" defaultValue="17:30"><option>06:00</option><option>17:30</option><option>19:30</option></select>
            <button className="lp-g1-btn" type="submit">Giữ suất tập thử</button>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-g1-foot"><span className="lp-g1-logo">{logo}</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-g1-sticky" href="#tap-thu">Tập thử 0đ →</a>
    </main>
  );
}
