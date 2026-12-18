/** Landing page "Derma.Lab" — phòng khám chăm sóc da kiểu phòng thí nghiệm: trắng, xanh băng, kính mờ, thẻ số liệu (app/demo/lp/spa-skin-lab.css). */
import { DemoFx, DemoForm } from '../fx';

const METRICS = [
  ['Độ ẩm', 42, 'Thấp'], ['Dầu nhờn', 68, 'Cao'], ['Lỗ chân lông', 55, 'Trung bình'], ['Sắc tố', 31, 'Tốt'], ['Đàn hồi', 74, 'Tốt']
];
const CONCERNS = ['Mụn viêm', 'Thâm sau mụn', 'Nám & tàn nhang', 'Lỗ chân lông to', 'Da khô thiếu nước', 'Lão hoá sớm', 'Da nhạy cảm'];
const STEPS = [
  ['01', 'Soi da 3D', 'Máy soi 8 lớp ánh sáng chụp bề mặt, lỗ chân lông, sắc tố và vi khuẩn P. acnes.'],
  ['02', 'Đọc kết quả cùng bác sĩ', 'Bác sĩ da liễu giải thích từng chỉ số, không bán thêm liệu trình bạn không cần.'],
  ['03', 'Phác đồ cá nhân', 'Liệu trình tại lab + quy trình skincare tại nhà, theo dõi lại sau mỗi 14 ngày.']
];
const PROTOCOLS = [
  { t: 'Clear Skin', d: 'Lấy nhân mụn chuẩn y khoa, ánh sáng xanh 415nm, peel BHA nhẹ.', tags: ['Mụn', '6 buổi'], p: '3.900K' },
  { t: 'Bright Lab', d: 'Laser toning bước sóng kép, điện di tranexamic acid, mặt nạ ngủ.', tags: ['Nám · Thâm', '8 buổi'], p: '7.200K', hot: true },
  { t: 'Hydra Boost', d: 'Hydrafacial 3 bước, cấy HA vi điểm, đèn LED đỏ phục hồi.', tags: ['Da khô', '4 buổi'], p: '4.800K' }
];
const FAQ = [
  ['Soi da miễn phí có ràng buộc mua liệu trình không?', 'Không. Bạn nhận báo cáo PDF đầy đủ và có thể ra về. Chúng tôi chỉ đề xuất khi bạn hỏi.'],
  ['Ai thực hiện liệu trình?', 'Bác sĩ chuyên khoa da liễu chỉ định, kỹ thuật viên có chứng chỉ hành nghề thực hiện.'],
  ['Bao lâu thì thấy kết quả?', 'Thường sau 2–3 buổi đã thấy thay đổi rõ trên ảnh soi. Mọi tiến trình đều có số liệu để so sánh.']
];

export function SpaSkinLabDemo() {
  return (
    <main className="lp-s4">
      <DemoFx />
      <header className="lp-s4-nav">
        <a className="lp-s4-logo" href="#top"><i aria-hidden="true" /><span className="lp-s4-logo__t">derma<b>.lab</b></span></a>
        <nav><a href="#quy-trinh">Quy trình</a><a href="#ket-qua">Kết quả</a><a href="#lieu-trinh">Liệu trình</a></nav>
        <a className="lp-s4-btn lp-s4-btn--sm" href="#soi-da">Soi da miễn phí</a>
      </header>

      <section className="lp-s4-hero" id="top">
        <div className="lp-s4-hero__copy">
          <p className="lp-s4-chip" data-rv><i aria-hidden="true" />Bác sĩ da liễu trực tiếp tư vấn</p>
          <h1 data-rv style={{ ['--d' as string]: '100ms' }}>Hiểu làn da bằng <em>số liệu</em>, không phải phỏng đoán</h1>
          <p className="lp-s4-lead" data-rv style={{ ['--d' as string]: '200ms' }}>Soi da 3D tám lớp ánh sáng trong 15 phút. Nhận báo cáo chỉ số và phác đồ riêng từ bác sĩ — hoàn toàn miễn phí trong tháng này.</p>
          <div className="lp-s4-row" data-rv style={{ ['--d' as string]: '300ms' }}>
            <a className="lp-s4-btn" href="#soi-da">Đặt lịch soi da miễn phí</a>
            <span className="lp-s4-note">Còn <b>14</b> suất trong tuần</span>
          </div>
          <ul className="lp-s4-proof">
            <li><b data-count="">12.400</b><small>lượt soi da</small></li>
            <li><b data-count="">94</b><small>% cải thiện sau 6 buổi</small></li>
            <li><b data-count="">6</b><small>bác sĩ da liễu</small></li>
          </ul>
        </div>
        <div className="lp-s4-scan" aria-hidden="true">
          <div className="lp-s4-face">
            <svg viewBox="0 0 200 240"><path d="M100 14 C 150 14 172 56 170 110 C 168 160 140 214 100 226 C 60 214 32 160 30 110 C 28 56 50 14 100 14Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 4" />
              <path d="M66 104 q 14 -8 28 0 M106 104 q 14 -8 28 0 M100 112 v 34 q -6 6 -12 4 M80 178 q 20 12 40 0" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              {[[70, 140], [130, 140], [92, 62], [118, 76], [76, 160], [126, 166]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 5 : 3.5} fill="none" stroke="#ff6b8a" strokeWidth="1.5" />)}
            </svg>
            <span className="lp-s4-face__line" />
            <span className="lp-s4-tag lp-s4-tag--1">Lỗ chân lông · vùng T</span>
            <span className="lp-s4-tag lp-s4-tag--2">Sắc tố nhẹ · gò má</span>
          </div>
          <div className="lp-s4-report">
            <p className="lp-s4-report__h">Báo cáo da · <b>Skin score 72</b></p>
            {METRICS.map(([k, v, s]) => (
              <div key={k as string} className="lp-s4-bar"><span className="lp-s4-bar__k">{k}</span><span className="lp-s4-bar__t"><i style={{ width: `${v}%` }} /></span><span className="lp-s4-bar__v">{v}% · {s}</span></div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-s4-concerns">
        <p data-rv>Làn da bạn đang gặp vấn đề nào?</p>
        <ul data-rv>{CONCERNS.map(c => <li key={c}><a href="#soi-da">{c}</a></li>)}</ul>
      </section>

      <section className="lp-s4-sec" id="quy-trinh">
        <div className="lp-s4-wrap">
          <p className="lp-s4-kick" data-rv>Quy trình 45 phút</p>
          <h2 data-rv>Từ soi da đến phác đồ</h2>
          <ol className="lp-s4-steps">
            {STEPS.map(([k, t, d], i) => <li key={k} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}><span className="lp-s4-steps__k">{k}</span><h3>{t}</h3><p>{d}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="lp-s4-sec lp-s4-sec--tint" id="ket-qua">
        <div className="lp-s4-wrap lp-s4-ba">
          <div data-rv>
            <p className="lp-s4-kick">Kết quả đo được</p>
            <h2>8 tuần, Bright Lab</h2>
            <p className="lp-s4-muted">Ảnh soi ánh sáng UV của khách hàng Thu H., 29 tuổi, nám mảng gò má. Chỉ số sắc tố giảm từ 61 xuống 28.</p>
            <ul className="lp-s4-delta"><li><b>−54%</b><small>sắc tố</small></li><li><b>+38%</b><small>độ ẩm</small></li><li><b>+21</b><small>skin score</small></li></ul>
          </div>
          <div className="lp-s4-compare" data-rv aria-label="Minh hoạ trước và sau">
            <div className="lp-s4-compare__before"><span className="lp-s4-compare__lb">Trước</span></div>
            <div className="lp-s4-compare__after"><span className="lp-s4-compare__lb">Sau 8 tuần</span></div>
            <span className="lp-s4-compare__handle" aria-hidden="true">⟷</span>
          </div>
        </div>
      </section>

      <section className="lp-s4-sec" id="lieu-trinh">
        <div className="lp-s4-wrap">
          <p className="lp-s4-kick" data-rv>Liệu trình theo chỉ số</p>
          <h2 data-rv>Ba phác đồ phổ biến</h2>
          <div className="lp-s4-protos">
            {PROTOCOLS.map((p, i) => (
              <article key={p.t} className={`lp-s4-proto${p.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                <div className="lp-s4-proto__tags">{p.tags.map(t => <span key={t}>{t}</span>)}{p.hot && <span className="is-hot">Phổ biến nhất</span>}</div>
                <h3>{p.t}</h3><p>{p.d}</p>
                <p className="lp-s4-proto__p"><small>Trọn gói</small>{p.p}</p>
                <a className={`lp-s4-btn${p.hot ? '' : ' lp-s4-btn--line'}`} href="#soi-da">Soi da trước khi chọn</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-s4-sec lp-s4-sec--tint">
        <div className="lp-s4-wrap lp-s4-qa">
          <figure data-rv>
            <p className="lp-s4-rate"><b>4,9</b>/5 · 2.180 đánh giá</p>
            <blockquote>“Lần đầu có nơi cho mình xem chỉ số da trước và sau từng buổi. Không ai ép mua, bác sĩ còn bảo mình bỏ bớt 3 sản phẩm đang dùng.”</blockquote>
            <figcaption>Chị Lan Phương · Clear Skin, 6 buổi</figcaption>
          </figure>
          <div>{FAQ.map(([q, a]) => <details key={q} data-rv><summary>{q}</summary><p>{a}</p></details>)}</div>
        </div>
      </section>

      <section className="lp-s4-book" id="soi-da">
        <div className="lp-s4-wrap lp-s4-book__grid">
          <div data-rv>
            <p className="lp-s4-kick">Miễn phí · 15 phút</p>
            <h2>Đặt lịch soi da 3D</h2>
            <p className="lp-s4-muted">Trị giá 500K, miễn phí cho khách đặt online trong tháng này. Nhận báo cáo PDF qua Zalo ngay sau buổi soi.</p>
          </div>
          <DemoForm className="lp-s4-form" done="Đã giữ suất soi da! Đây là form minh hoạ — trên website thật, yêu cầu sẽ về thẳng Zalo và email của phòng khám.">
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <select name="concern" defaultValue="" aria-label="Vấn đề da"><option value="" disabled>Vấn đề da quan tâm</option>{CONCERNS.map(c => <option key={c}>{c}</option>)}</select>
            <input name="date" type="date" required aria-label="Ngày soi da" />
            <button className="lp-s4-btn" type="submit">Giữ suất soi da miễn phí</button>
          </DemoForm>
        </div>
      </section>

      <footer className="lp-s4-foot"><span className="lp-s4-logo"><i aria-hidden="true" /><span className="lp-s4-logo__t">derma<b>.lab</b></span></span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-s4-sticky" href="#soi-da">Soi da miễn phí →</a>
    </main>
  );
}
