/** Landing page "Lam Thuỷ Pool Builder" — thi công hồ bơi gia đình & biệt thự, phong cách bản vẽ kỹ thuật (app/demo/lp/pool-xay-ho.css). */
import { DemoFx, DemoForm } from '../fx';

const LAYERS = [
  { n: 'Gạch mosaic thuỷ tinh', d: 'Ốp hoàn thiện, chống trơn, bền màu 20 năm', h: 8 },
  { n: 'Chống thấm 3 lớp', d: 'Màng gốc xi măng polymer + lưới gia cường', h: 10 },
  { n: 'Bê tông cốt thép B25', d: 'Thành dày 200 mm, thép Ø12 a150 hai lớp', h: 34 },
  { n: 'Lớp lót & đầm nén', d: 'Đá 4×6 đầm chặt, bê tông lót M100', h: 14 }
];
const STEPS = [
  { t: 'Khảo sát', d: 'Đo đạc, kiểm tra nền đất, đường điện nước tại nhà.' },
  { t: 'Thiết kế 3D', d: 'Bản vẽ kỹ thuật, phối cảnh 3D, dự toán chi tiết.' },
  { t: 'Đào & kết cấu', d: 'Đào hố, cốp pha, đổ bê tông nguyên khối.' },
  { t: 'Chống thấm', d: 'Thi công 3 lớp, ngâm nước thử 72 giờ.' },
  { t: 'Hoàn thiện', d: 'Ốp mosaic, lắp lọc, đèn LED, máy bơm.' },
  { t: 'Bàn giao', d: 'Chạy thử, hướng dẫn vận hành, kích hoạt bảo hành.' }
];
const PACKS = [
  { c: 'GÓI A', n: 'Cơ bản', p: '7,5', l: ['Lọc cát tiêu chuẩn', 'Gạch mosaic men', '2 đèn LED trắng', 'Bảo hành kết cấu 5 năm'] },
  { c: 'GÓI B', n: 'Gia đình', p: '9,8', l: ['Lọc cát + bơm biến tần', 'Mosaic thuỷ tinh', '4 đèn LED đổi màu', 'Bậc ngồi & bậc thang', 'Bảo hành kết cấu 10 năm'], hot: true },
  { c: 'GÓI C', n: 'Vô cực', p: '13,5', l: ['Mép tràn vô cực + bể thu', 'Hệ điện phân muối', 'Điều khiển qua điện thoại', 'Bảo hành kết cấu 15 năm'] }
];
const WORKS = [
  { n: 'Biệt thự Thảo Điền', s: '12 × 4,5 m · Gói C', d: 'M10 30h140v50H10z', x: '12,0 m' },
  { n: 'Nhà phố Gò Vấp', s: '6 × 3 m · Gói A', d: 'M10 30h90v20h50v30H10z', x: '6,0 m' },
  { n: 'Resort Phú Quốc', s: '18 × 8 m · Gói B', d: 'M20 40c20-30 70-20 90-5s40 10 40 30-40 30-70 20-80 10-60-45z', x: '18,0 m' }
];
const FAQ = [
  { q: 'Diện tích bao nhiêu thì làm được hồ bơi?', a: 'Từ 12 m² mặt hồ (ví dụ 4 × 3 m) đã làm được hồ ngâm thư giãn; hồ bơi gia đình phổ biến 20–40 m².' },
  { q: 'Đơn giá/m² đã gồm những gì?', a: 'Gồm đào đất, kết cấu, chống thấm, ốp lát, hệ lọc và đèn theo gói. Chưa gồm sân, cảnh quan quanh hồ.' },
  { q: 'Thanh toán thế nào?', a: '4 đợt theo tiến độ: 30% khởi công, 30% xong kết cấu, 30% xong ốp lát, 10% sau nghiệm thu.' }
];

export function PoolXayHoDemo() {
  return (
    <main className="lp-b4">
      <DemoFx />
      <header className="lp-b4-nav">
        <a className="lp-b4-logo" href="#top"><span aria-hidden="true">LT</span>Lam Thuỷ<small>Pool Builder</small></a>
        <span className="lp-b4-nav__meta">Bản vẽ số LT-2027 · Tỉ lệ 1:50</span>
        <a className="lp-b4-btn lp-b4-btn--sm" href="#khao-sat">Nhận khảo sát</a>
      </header>

      <section className="lp-b4-hero" id="top">
        <div className="lp-b4-wrap lp-b4-hero__grid">
          <div>
            <p className="lp-b4-code">[01] — Thi công hồ bơi trọn gói</p>
            <h1>Hồ bơi tại nhà,<br /><span className="lp-b4-hl">đúng bản vẽ</span><br />tới từng milimet.</h1>
            <p className="lp-b4-lead">Thiết kế, thi công và bảo hành hồ bơi cho nhà phố, biệt thự, resort. Báo giá theo m² minh bạch, khởi công sau 7 ngày, bàn giao trong 45 ngày.</p>
            <div className="lp-b4-row"><a className="lp-b4-btn" href="#khao-sat">Nhận khảo sát & báo giá</a><a className="lp-b4-link" href="#bang-gia">Đơn giá theo m² →</a></div>
          </div>
          <figure className="lp-b4-plan" aria-hidden="true">
            <svg viewBox="0 0 520 400">
              <g className="lp-b4-svg-dim"><path d="M60 40h400M60 32v16M460 32v16" /><text x="260" y="30">10.000</text><path d="M30 80v240M22 80h16M22 320h16" /><text x="18" y="205" transform="rotate(-90 18 205)">4.500</text></g>
              <rect className="lp-b4-svg-pool" x="60" y="80" width="400" height="240" rx="6" />
              <rect className="lp-b4-svg-water" x="74" y="94" width="372" height="212" rx="2" />
              <g className="lp-b4-svg-line"><path d="M74 94h70v60H74M74 114h70M74 134h70" /><path d="M360 306v-56h86" /><circle cx="300" cy="200" r="34" /><path d="M266 200h68M300 166v68" /></g>
              <path className="lp-b4-svg-slope" d="M150 300 L440 100" />
              <g className="lp-b4-svg-label"><text x="200" y="128">BẬC THANG</text><text x="403" y="282">BẬC NGỒI</text><text x="270" y="290">H = 1,2 → 1,6 m</text><text x="276" y="160">ĐÈN LED</text></g>
              <g className="lp-b4-svg-tag"><rect x="380" y="340" width="130" height="48" /><text x="390" y="358">HB-01 · HỒ GIA ĐÌNH</text><text x="390" y="376">45 m² · 54 m³ nước</text></g>
            </svg>
          </figure>
        </div>
        <ul className="lp-b4-wrap lp-b4-stats">
          <li><b data-count="">640</b><span>hồ bơi đã bàn giao</span></li>
          <li><b data-count="">45</b><span>ngày thi công trung bình</span></li>
          <li><b data-count="">15</b><span>năm bảo hành kết cấu</span></li>
          <li><b>0</b><span>công trình thấm dột sau bàn giao</span></li>
        </ul>
      </section>

      <section className="lp-b4-sec">
        <div className="lp-b4-wrap lp-b4-sect">
          <div data-rv>
            <p className="lp-b4-code">[02] — Mặt cắt thành hồ</p>
            <h2>4 lớp cấu tạo<br />không thấm một giọt</h2>
            <p className="lp-b4-lead">Mọi hồ được ngâm nước thử 72 giờ trước khi ốp lát. Có biên bản nghiệm thu cho từng lớp.</p>
          </div>
          <div className="lp-b4-layers" data-rv>
            {LAYERS.map((l, i) => (
              <div key={i} className="lp-b4-layer" style={{ ['--h' as string]: `${l.h * 3}px` }}>
                <span className={`lp-b4-layer__fill lp-b4-layer__fill--${i}`} />
                <div><b>{String(i + 1).padStart(2, '0')} · {l.n}</b><small>{l.d}</small></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-b4-sec lp-b4-sec--alt">
        <div className="lp-b4-wrap">
          <p className="lp-b4-code" data-rv>[03] — Quy trình</p>
          <h2 data-rv>6 bước, 45 ngày, 1 đầu mối</h2>
          <ol className="lp-b4-steps">
            {STEPS.map((s, i) => <li key={i} data-rv style={{ ['--d' as string]: `${i * 80}ms` }}><span>BƯỚC {String(i + 1).padStart(2, '0')}</span><h3>{s.t}</h3><p>{s.d}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="lp-b4-sec" id="bang-gia">
        <div className="lp-b4-wrap">
          <p className="lp-b4-code" data-rv>[04] — Đơn giá trọn gói</p>
          <h2 data-rv>Báo giá theo m² mặt hồ</h2>
          <div className="lp-b4-packs">
            {PACKS.map((p, i) => (
              <article key={i} className={p.hot ? 'is-hot' : ''} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
                <header><span>{p.c}</span>{p.hot && <em>Khuyên dùng</em>}</header>
                <h3>{p.n}</h3>
                <p className="lp-b4-packs__p"><b>{p.p}</b> triệu / m²</p>
                <ul>{p.l.map((x, j) => <li key={j}>{x}</li>)}</ul>
                <a className={p.hot ? 'lp-b4-btn' : 'lp-b4-btn lp-b4-btn--line'} href="#khao-sat">Dự toán cho nhà tôi</a>
              </article>
            ))}
          </div>
          <p className="lp-b4-note">* Ví dụ: hồ 10 × 4,5 m gói B ≈ 45 m² × 9,8 triệu = 441 triệu đồng, đã gồm VAT.</p>
        </div>
      </section>

      <section className="lp-b4-sec lp-b4-sec--alt">
        <div className="lp-b4-wrap">
          <p className="lp-b4-code" data-rv>[05] — Công trình tiêu biểu</p>
          <h2 data-rv>Hồ sơ đã bàn giao</h2>
          <div className="lp-b4-works">
            {WORKS.map((w, i) => (
              <figure key={i} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
                <svg viewBox="0 0 160 110" aria-hidden="true"><path className="lp-b4-svg-water" d={w.d} /><path className="lp-b4-svg-dim" d="M10 98h140M10 93v10M150 93v10" /><text className="lp-b4-svg-label" x="80" y="94" textAnchor="middle">{w.x}</text></svg>
                <figcaption><b>{w.n}</b><span>{w.s}</span></figcaption>
              </figure>
            ))}
          </div>
          <blockquote className="lp-b4-quote" data-rv>“Đúng tiến độ 43 ngày, có nhật ký thi công gửi mỗi tối. Hai mùa mưa rồi hồ vẫn khô ráo, không một vết thấm.”<cite>— Anh Trần Đức Long, chủ biệt thự Thảo Điền</cite></blockquote>
        </div>
      </section>

      <section className="lp-b4-warranty">
        <div className="lp-b4-wrap lp-b4-warranty__in" data-rv>
          <div className="lp-b4-stamp" aria-hidden="true"><b>15</b>NĂM<small>BẢO HÀNH</small></div>
          <div><h2>Cam kết bằng hợp đồng</h2><p>Bảo hành kết cấu tới 15 năm, chống thấm 10 năm, thiết bị 2 năm. Thấm nước trong thời gian bảo hành: sửa miễn phí trong 72 giờ.</p></div>
        </div>
      </section>

      <section className="lp-b4-sec">
        <div className="lp-b4-wrap lp-b4-faq">
          <div data-rv><p className="lp-b4-code">[06] — Hỏi đáp</p><h2>Chủ nhà thường hỏi</h2></div>
          <div>{FAQ.map((f, i) => <details key={i} data-rv open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
        </div>
      </section>

      <section className="lp-b4-sec lp-b4-cta" id="khao-sat">
        <div className="lp-b4-wrap lp-b4-cta__grid">
          <div data-rv>
            <p className="lp-b4-code">[07] — Bắt đầu</p>
            <h2>Kỹ sư tới khảo sát <span className="lp-b4-hl">miễn phí</span></h2>
            <p className="lp-b4-lead">Nhận bản vẽ mặt bằng sơ bộ và dự toán chi tiết trong 48 giờ sau khảo sát. Không phát sinh chi phí nếu bạn chưa ký hợp đồng.</p>
          </div>
          <DemoForm className="lp-b4-form" done="Đã nhận yêu cầu! Đây là form minh hoạ — trên website thật, thông tin sẽ về thẳng Zalo và email của công ty.">
            <label>Họ và tên<input name="name" required placeholder="Nguyễn Văn A" /></label>
            <label>Số điện thoại<input name="phone" required inputMode="tel" placeholder="09xx xxx xxx" /></label>
            <label>Diện tích dự kiến (m²)<input name="area" inputMode="numeric" placeholder="Ví dụ: 40" /></label>
            <label>Loại công trình<select name="type" defaultValue="Nhà phố"><option>Nhà phố</option><option>Biệt thự</option><option>Resort / khách sạn</option><option>Cải tạo hồ cũ</option></select></label>
            <button className="lp-b4-btn" type="submit">Nhận khảo sát & báo giá</button>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-b4-foot">
        <span className="lp-b4-logo"><span aria-hidden="true">LT</span>Lam Thuỷ</span>
        <p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p>
        <span className="lp-b4-foot__meta">TỜ 01/01 · REV. C</span>
      </footer>
      <a className="lp-b4-sticky" href="#khao-sat">Nhận khảo sát & báo giá miễn phí</a>
    </main>
  );
}
