/** Mẫu landing page pilates-reformer — studio reformer ấm áp, vòm & viên thuốc (app/demo/lp/pilates-reformer.css). */
import { DemoFx, DemoForm } from '../fx';

const WHY = [
  { t: 'Lò xo nâng đỡ, không gồng', d: 'Máy reformer dùng lò xo trợ lực: người mới tập vẫn đúng tư thế, khớp gối và lưng được bảo vệ.' },
  { t: 'Lớp nhỏ tối đa 6 người', d: 'Huấn luyện viên chỉnh từng người, nhớ tên và nhớ cả chấn thương cũ của bạn.' },
  { t: 'Dáng thon, lưng thẳng', d: 'Sau 12 buổi, đa số học viên đứng thẳng hơn, vòng eo gọn và hết mỏi vai gáy khi ngồi văn phòng.' }
];
const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const SLOTS = [
  { h: '06:30', c: ['Nền tảng', 'Dáng thon', 'Nền tảng', 'Dáng thon', 'Nền tảng', 'Sức bền', ''] },
  { h: '09:00', c: ['', 'Phục hồi', '', 'Phục hồi', '', 'Nền tảng', 'Thư giãn'] },
  { h: '12:15', c: ['Trưa 45′', 'Trưa 45′', 'Trưa 45′', 'Trưa 45′', 'Trưa 45′', '', ''] },
  { h: '18:30', c: ['Sức bền', 'Nền tảng', 'Dáng thon', 'Sức bền', 'Thư giãn', '', 'Nền tảng'] }
];
const PLANS = [
  { n: 'Buổi thử', p: '199K', u: '/ 1 buổi', f: ['Lớp nhóm 6 người', 'Đánh giá tư thế 10 phút', 'Tặng tất chống trượt'] },
  { n: 'Gói 12 buổi', p: '3,6tr', u: '/ 8 tuần', hot: true, f: ['Mọi lớp nhóm trong lịch', 'Theo dõi số đo mỗi 4 tuần', 'Đổi lịch trước 4 tiếng', 'Tặng 1 buổi kèm riêng'] },
  { n: 'Kèm riêng 1:1', p: '650K', u: '/ buổi', f: ['Giáo án riêng theo mục tiêu', 'Phù hợp sau chấn thương', 'Giờ tập linh hoạt'] }
];
const COACHES = [
  { n: 'Lan Anh', r: 'Trưởng chuyên môn · STOTT', c: 'a' },
  { n: 'Minh Thư', r: 'Reformer & phục hồi', c: 'b' },
  { n: 'Gia Huy', r: 'Sức bền & thể thao', c: 'c' }
];
const FAQ = [
  { q: 'Chưa tập bao giờ có theo được không?', a: 'Được. Lớp Nền tảng dành riêng cho người mới, huấn luyện viên hướng dẫn cách lên xuống máy và chỉnh lò xo từ đầu.' },
  { q: 'Cần mang gì khi đi tập?', a: 'Đồ tập ôm vừa người và chai nước. Studio có tất chống trượt, khăn, tủ đồ và phòng tắm.' },
  { q: 'Đến trễ thì sao?', a: 'Vì an toàn, studio nhận vào lớp trễ tối đa 10 phút. Bạn có thể đổi sang lớp khác miễn phí nếu báo trước.' }
];

function Reformer() {
  return (
    <svg className="lp-p1-machine" viewBox="0 0 420 240" aria-hidden="true">
      <rect x="18" y="150" width="384" height="22" rx="11" fill="#7a4a33" />
      <rect x="30" y="172" width="14" height="40" rx="5" fill="#5e3826" /><rect x="376" y="172" width="14" height="40" rx="5" fill="#5e3826" />
      <rect x="150" y="128" width="130" height="24" rx="10" fill="#f3e6d6" stroke="#c9a58a" strokeWidth="2" />
      <rect x="252" y="112" width="12" height="18" rx="4" fill="#c06a46" /><rect x="268" y="112" width="12" height="18" rx="4" fill="#c06a46" />
      <path d="M70 156 l6 -8 l6 8 l6 -8 l6 8 l6 -8 l6 8 l6 -8 l6 8 l6 -8 l6 8 l6 -8 l6 8" fill="none" stroke="#d9a27f" strokeWidth="3" strokeLinecap="round" />
      <path d="M56 150 V96 h-22" fill="none" stroke="#3b2418" strokeWidth="7" strokeLinecap="round" />
      <path d="M372 150 V70" fill="none" stroke="#3b2418" strokeWidth="6" strokeLinecap="round" />
      <path d="M372 76 L226 104" stroke="#3b2418" strokeWidth="2" strokeDasharray="4 4" />
      {/* người tập nằm, chân đặt lên thanh đạp */}
      <circle cx="262" cy="104" r="13" fill="#e0b28f" />
      <path d="M248 124 Q205 118 180 122" stroke="#b9553a" strokeWidth="18" strokeLinecap="round" fill="none" />
      <path d="M182 122 L120 86 L62 96" stroke="#2f4a3f" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M236 116 L226 104" stroke="#e0b28f" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
}

export function PilatesReformerDemo() {
  return (
    <main className="lp-p1">
      <DemoFx />
      <header className="lp-p1-nav">
        <a className="lp-p1-logo" href="#top"><i aria-hidden="true" />Mộc Reformer</a>
        <nav className="lp-p1-links"><a href="#lich">Lịch lớp</a><a href="#goi">Bảng giá</a><a href="#hlv">Huấn luyện viên</a></nav>
        <a className="lp-p1-btn lp-p1-btn--sm" href="#dat-lop">Đặt lớp thử</a>
      </header>

      <section className="lp-p1-hero" id="top">
        <div className="lp-p1-wrap lp-p1-hero__grid">
          <div className="lp-p1-hero__copy">
            <p className="lp-p1-pill">Studio reformer · Quận 3, TP.HCM</p>
            <h1>Lưng thẳng, dáng thon <em>trên chiếc máy reformer</em></h1>
            <p className="lp-p1-lead">Lớp nhỏ 6 người, huấn luyện viên chứng chỉ quốc tế, máy gỗ sồi nhập khẩu. Buổi đầu tiên chỉ <b>199K</b> — gồm đánh giá tư thế miễn phí.</p>
            <div className="lp-p1-row"><a className="lp-p1-btn" href="#dat-lop">Đặt lớp reformer đầu tiên</a><a className="lp-p1-link" href="#lich">Xem lịch tuần này</a></div>
            <ul className="lp-p1-proof">
              <li><b data-count="">1.400</b><span>học viên đã tập</span></li>
              <li><b data-count="">12</b><span>máy reformer</span></li>
              <li><b>4,9★</b><span>trên Google</span></li>
            </ul>
          </div>
          <div className="lp-p1-arch" data-rv>
            <span className="lp-p1-sun" aria-hidden="true" />
            <Reformer />
            <span className="lp-p1-tag">Lớp 18:30 · còn 2 chỗ</span>
          </div>
        </div>
      </section>

      <div className="lp-p1-ribbon" aria-hidden="true"><p>Cơ lõi ✺ Linh hoạt ✺ Tư thế ✺ Hơi thở ✺ Thăng bằng ✺ Cơ lõi ✺ Linh hoạt ✺ Tư thế ✺ Hơi thở ✺ Thăng bằng ✺</p></div>

      <section className="lp-p1-sec lp-p1-wrap">
        <p className="lp-p1-kicker">Vì sao là reformer</p>
        <h2>Nhẹ nhàng mà hiệu quả hơn bạn nghĩ</h2>
        <div className="lp-p1-why">
          {WHY.map((w, i) => (
            <article key={w.t} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}>
              <span className="lp-p1-why__n">0{i + 1}</span><h3>{w.t}</h3><p>{w.d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-p1-sched" id="lich">
        <div className="lp-p1-wrap">
          <p className="lp-p1-kicker">Lịch lớp nhóm</p>
          <h2>Chọn giờ hợp với bạn</h2>
          <div className="lp-p1-table" role="table" aria-label="Lịch lớp trong tuần">
            <div className="lp-p1-table__row lp-p1-table__head" role="row"><span role="columnheader">Giờ</span>{DAYS.map(d => <span role="columnheader" key={d}>{d}</span>)}</div>
            {SLOTS.map(s => (
              <div className="lp-p1-table__row" role="row" key={s.h}>
                <b role="rowheader">{s.h}</b>
                {s.c.map((c, i) => <span role="cell" key={i} className={c ? 'lp-p1-cls' : 'lp-p1-empty'}>{c || '—'}</span>)}
              </div>
            ))}
          </div>
          <p className="lp-p1-note">Mỗi lớp 50 phút · tối đa 6 người · đặt chỗ trước qua Zalo hoặc form bên dưới.</p>
        </div>
      </section>

      <section className="lp-p1-sec lp-p1-wrap" id="goi">
        <p className="lp-p1-kicker">Bảng giá</p>
        <h2>Bắt đầu nhỏ, đi đường dài</h2>
        <div className="lp-p1-plans">
          {PLANS.map((p, i) => (
            <article key={p.n} className={p.hot ? 'lp-p1-plan lp-p1-plan--hot' : 'lp-p1-plan'} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}>
              {p.hot && <p className="lp-p1-plan__flag">Được chọn nhiều nhất</p>}
              <h3>{p.n}</h3>
              <p className="lp-p1-plan__p"><b>{p.p}</b> {p.u}</p>
              <ul>{p.f.map(f => <li key={f}>{f}</li>)}</ul>
              <a className={p.hot ? 'lp-p1-btn' : 'lp-p1-btn lp-p1-btn--ghost'} href="#dat-lop">Chọn gói này</a>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-p1-sec lp-p1-wrap" id="hlv">
        <p className="lp-p1-kicker">Huấn luyện viên</p>
        <h2>Người đứng cạnh máy cùng bạn</h2>
        <div className="lp-p1-coaches">
          {COACHES.map((c, i) => (
            <figure key={c.n} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}>
              <div className={`lp-p1-portrait lp-p1-portrait--${c.c}`} aria-hidden="true"><i /><i /></div>
              <figcaption><b>{c.n}</b><small>{c.r}</small></figcaption>
            </figure>
          ))}
        </div>
        <blockquote className="lp-p1-quote" data-rv>“Ngồi văn phòng 10 năm, đau lưng là chuyện thường. Sau 2 tháng reformer ở Mộc, mình quên luôn miếng dán giảm đau.”<cite>— Chị Hạnh, kế toán, 38 tuổi</cite></blockquote>
      </section>

      <section className="lp-p1-sec lp-p1-wrap lp-p1-faq">
        <h2>Câu hỏi thường gặp</h2>
        <div>{FAQ.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
      </section>

      <section className="lp-p1-cta" id="dat-lop">
        <div className="lp-p1-wrap lp-p1-cta__grid">
          <div>
            <h2>Buổi reformer đầu tiên <em>199K</em></h2>
            <p>Để lại số điện thoại, lễ tân gọi xác nhận giờ trong 15 phút. Không phát sinh phí, không ép mua gói.</p>
          </div>
          <DemoForm className="lp-p1-form" done="Mộc đã nhận yêu cầu! Đây là form minh hoạ — trên website thật, yêu cầu sẽ về thẳng Zalo và email của studio.">
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <select name="slot" aria-label="Khung giờ mong muốn" defaultValue="18:30"><option>06:30</option><option>09:00</option><option>12:15</option><option>18:30</option></select>
            <button className="lp-p1-btn" type="submit">Giữ chỗ lớp thử</button>
          </DemoForm>
        </div>
      </section>

      <footer className="lp-p1-foot"><span className="lp-p1-logo"><i aria-hidden="true" />Mộc Reformer</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-p1-sticky" href="#dat-lop">Đặt lớp thử 199K</a>
    </main>
  );
}
