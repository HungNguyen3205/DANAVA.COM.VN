/** Landing page "Nhà Tắm Lá Sa Pả" — tắm lá thuốc người Dao đỏ: đất nung, chàm, lá vẽ tay, sọc thổ cẩm (app/demo/lp/spa-la-thuoc.css). */
import { DemoFx, DemoForm } from '../fx';

const HERBS = [
  { n: 'Ngũ gia bì', d: 'Làm ấm gân cốt, giảm đau mỏi lưng gối.', v: 0 },
  { n: 'Lá mần tưới', d: 'Thơm dịu, thư giãn thần kinh, dễ ngủ.', v: 1 },
  { n: 'Huyết đằng', d: 'Lưu thông khí huyết, tay chân hết lạnh.', v: 2 },
  { n: 'Sả rừng', d: 'Mở lỗ chân lông, thải độc qua mồ hôi.', v: 1 },
  { n: 'Lá bưởi bung', d: 'Kháng khuẩn nhẹ, làm sạch và thơm da.', v: 0 },
  { n: 'Gừng gió', d: 'Giải cảm, đuổi khí lạnh sau đi đường xa.', v: 2 }
];
const STEPS = [
  ['Hái lá lúc sương', 'Người Dao lên rừng hái 30 loại lá tươi từ 5 giờ sáng, chọn đúng lá bánh tẻ.'],
  ['Đun củi 6 tiếng', 'Lá đun trong nồi gang lớn đến khi nước chuyển màu nâu đỏ như trà.'],
  ['Ngâm bồn gỗ pơ mu', 'Nước 40–42°C, ngâm 15–20 phút, uống trà gừng mật ong ấm đi kèm.'],
  ['Nằm nghỉ chăn thổ cẩm', 'Đắp chăn, ra mồ hôi nhẹ, toàn thân nhẹ bẫng và ngủ một giấc sâu.']
];
const PACKS = [
  { n: 'Tắm lẻ', p: '250K', s: '/ người', f: ['Bồn gỗ riêng 20 phút', 'Trà gừng mật ong', 'Khăn & chăn thổ cẩm'] },
  { n: 'Tắm & bấm huyệt', p: '450K', s: '/ người', hot: true, f: ['Tắm lá thuốc 20 phút', 'Bấm huyệt chân 40 phút', 'Trà & bánh ngô nướng', 'Phòng nghỉ riêng'] },
  { n: 'Gia đình 4 người', p: '890K', s: '/ 4 người', f: ['2 bồn gỗ đôi', 'Chè thảo mộc cho cả nhà', 'Tặng 1 túi lá mang về'] }
];
const VOICES = [
  ['Leo Fansipan xong cả người rã rời, tắm một lần là tối ngủ ngon lành. Mùi lá thơm rất lạ, rất rừng.', 'Anh Đức Huy · Hà Nội'],
  ['Mẹ tôi đau khớp gối, ngâm ba buổi thấy đỡ hẳn. Các chị người Dao hướng dẫn rất tận tình.', 'Chị Thanh Mai · Hải Phòng']
];
const FAQ = [
  ['Ai không nên tắm lá thuốc?', 'Người huyết áp cao chưa kiểm soát, đang sốt cao hoặc phụ nữ mang thai 3 tháng đầu nên hỏi ý kiến bác sĩ.'],
  ['Có mua lá mang về nhà được không?', 'Có. Túi lá khô 10 lần tắm giá 180K, kèm hướng dẫn đun bằng tiếng Việt và tiếng Anh.'],
  ['Có cần đặt trước không?', 'Cuối tuần và mùa lễ nên đặt trước 1 ngày, vì nước lá phải đun từ sáng sớm.']
];

function HerbLeaf({ v = 0, className }: { v?: number; className?: string }) {
  // Ba kiểu lá vẽ tay: lá đơn bầu dục, cành lá kép, lá xẻ thuỳ
  return (
    <svg className={className} viewBox="0 0 120 160" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M60 156 C 60 120 62 80 60 20" />
      {v === 0 && <><path d="M60 140 C 20 110 18 50 60 20 C 102 50 100 110 60 140Z" fill="rgba(95,122,64,.18)" />{[50, 70, 90, 110].map(y => <path key={y} d={`M60 ${y} q -18 -6 -26 -18 M60 ${y} q 18 -6 26 -18`} />)}</>}
      {v === 1 && [36, 64, 92, 120].map((y, i) => <g key={y}><path d={`M60 ${y} C 36 ${y - 4} 22 ${y - 20} 26 ${y - 28} C 42 ${y - 28} 56 ${y - 14} 60 ${y}Z`} fill="rgba(95,122,64,.18)" /><path d={`M60 ${y + 10} C 84 ${y + 6} 98 ${y - 10} 94 ${y - 18} C 78 ${y - 18} 64 ${y - 4} 60 ${y + 10}Z`} fill={i % 2 ? 'rgba(180,83,42,.18)' : 'rgba(95,122,64,.18)'} /></g>)}
      {v === 2 && <><path d="M60 120 C 40 118 14 96 24 80 C 10 64 26 46 40 52 C 38 30 56 18 60 20 C 64 18 82 30 80 52 C 94 46 110 64 96 80 C 106 96 80 118 60 120Z" fill="rgba(180,83,42,.16)" /><path d="M60 100 L 34 74 M60 86 L 44 46 M60 86 L 76 46 M60 100 L 86 74" /></>}
    </svg>
  );
}

export function SpaLaThuocDemo() {
  return (
    <main className="lp-s5">
      <DemoFx />
      <div className="lp-s5-brocade" aria-hidden="true" />
      <header className="lp-s5-nav">
        <a className="lp-s5-logo" href="#top"><HerbLeaf v={2} className="lp-s5-logo__ic" /><span className="lp-s5-logo__t">Lá Sa Pả<small>tắm lá thuốc người Dao đỏ</small></span></a>
        <a className="lp-s5-btn lp-s5-btn--sm" href="#dat-lich">Đặt lịch tắm</a>
      </header>

      <section className="lp-s5-hero" id="top">
        <div className="lp-s5-hero__copy">
          <p className="lp-s5-hand" data-rv>bài thuốc ba trăm năm của bản Tả Phìn</p>
          <h1 data-rv style={{ ['--d' as string]: '100ms' }}>Ba mươi loại lá rừng, <em>một bồn gỗ ấm</em></h1>
          <p className="lp-s5-lead" data-rv style={{ ['--d' as string]: '200ms' }}>Hai mươi phút ngâm mình trong nước lá thuốc người Dao đỏ: tan mỏi sau chuyến leo núi, ấm chân tay, ngủ sâu cả đêm. Do chính các mế người Dao đun và hướng dẫn.</p>
          <div className="lp-s5-row" data-rv style={{ ['--d' as string]: '300ms' }}>
            <a className="lp-s5-btn" href="#dat-lich">Đặt lịch tắm lá thuốc</a>
            <p className="lp-s5-price">chỉ từ <b>250K</b> / lượt</p>
          </div>
        </div>
        <div className="lp-s5-tub" aria-hidden="true">
          <span className="lp-s5-tub__steam"><i /><i /><i /></span>
          <span className="lp-s5-tub__water" />
          <span className="lp-s5-tub__body" />
          <HerbLeaf v={0} className="lp-s5-tub__leaf lp-s5-tub__leaf--1" />
          <HerbLeaf v={1} className="lp-s5-tub__leaf lp-s5-tub__leaf--2" />
          <HerbLeaf v={2} className="lp-s5-tub__leaf lp-s5-tub__leaf--3" />
          <span className="lp-s5-tub__stamp">42°C</span>
        </div>
        <ul className="lp-s5-proof">
          <li><b data-count="">30</b> loại lá rừng tươi</li>
          <li><b data-count="">300</b> năm bài thuốc gia truyền</li>
          <li><b data-count="">18.000</b> lượt khách mỗi năm</li>
        </ul>
      </section>

      <section className="lp-s5-story">
        <div className="lp-s5-wrap lp-s5-story__in" data-rv>
          <HerbLeaf v={1} className="lp-s5-story__leaf" />
          <blockquote>“Người Dao đỏ sinh con xong cũng tắm lá, đi rừng về cũng tắm lá. Lá rừng giữ sức cho người vùng cao suốt mấy trăm năm.”</blockquote>
          <p>Mế Tẩn Mẩy · người giữ bài thuốc, 68 tuổi</p>
        </div>
      </section>

      <section className="lp-s5-sec">
        <div className="lp-s5-wrap">
          <p className="lp-s5-hand" data-rv>trong bồn nước có gì?</p>
          <h2 data-rv>Sáu vị lá chủ đạo</h2>
          <div className="lp-s5-herbs">
            {HERBS.map((h, i) => (
              <article key={h.n} data-rv style={{ ['--d' as string]: `${i * 80}ms` }}>
                <HerbLeaf v={h.v} className="lp-s5-herbs__ic" />
                <h3>{h.n}</h3><p>{h.d}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-s5-sec lp-s5-sec--clay">
        <div className="lp-s5-wrap">
          <p className="lp-s5-hand" data-rv>từ rừng đến bồn gỗ</p>
          <h2 data-rv>Một bồn nước lá được làm thế nào</h2>
          <ol className="lp-s5-path">
            {STEPS.map(([t, d], i) => <li key={t} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}><span className="lp-s5-path__n">{i + 1}</span><div><h3>{t}</h3><p>{d}</p></div></li>)}
          </ol>
        </div>
      </section>

      <section className="lp-s5-sec">
        <div className="lp-s5-wrap">
          <h2 className="lp-s5-center" data-rv>Chọn lượt tắm</h2>
          <div className="lp-s5-packs">
            {PACKS.map((p, i) => (
              <article key={p.n} className={`lp-s5-pack${p.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                <span className="lp-s5-pack__hole" aria-hidden="true" />
                {p.hot && <p className="lp-s5-pack__flag">mế khuyên dùng</p>}
                <h3>{p.n}</h3>
                <p className="lp-s5-pack__p"><b>{p.p}</b>{p.s}</p>
                <ul>{p.f.map(f => <li key={f}>{f}</li>)}</ul>
                <a className={`lp-s5-btn${p.hot ? '' : ' lp-s5-btn--line'}`} href="#dat-lich">Đặt lượt này</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-s5-sec lp-s5-sec--indigo">
        <div className="lp-s5-wrap lp-s5-trust">
          <div className="lp-s5-voices">
            {VOICES.map(([q, n], i) => <figure key={n} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}><blockquote>{q}</blockquote><figcaption>{n}</figcaption></figure>)}
          </div>
          <div className="lp-s5-faq">{FAQ.map(([q, a]) => <details key={q} data-rv><summary>{q}</summary><p>{a}</p></details>)}</div>
        </div>
      </section>

      <section className="lp-s5-book" id="dat-lich">
        <div className="lp-s5-wrap lp-s5-book__grid">
          <div data-rv>
            <p className="lp-s5-hand">nước lá đun từ sáng sớm</p>
            <h2>Đặt lịch trước, nước lá sẵn sàng khi bạn tới</h2>
            <p className="lp-s5-muted">Số 12 đường Mường Hoa, Sa Pa · mở cửa 10:00 – 22:00. Có chỗ gửi xe máy và đón khách từ trung tâm.</p>
          </div>
          <DemoForm className="lp-s5-form" done="Mế đã nhận lịch của bạn! Đây là form minh hoạ — trên website thật, yêu cầu sẽ về thẳng Zalo và email của cơ sở.">
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <div className="lp-s5-form__row">
              <select name="pack" defaultValue="1" aria-label="Lượt tắm">{PACKS.map((p, i) => <option key={p.n} value={i}>{p.n} · {p.p}</option>)}</select>
              <input name="guests" type="number" min={1} max={20} defaultValue={2} aria-label="Số người" />
            </div>
            <input name="date" type="date" required aria-label="Ngày tắm" />
            <button className="lp-s5-btn" type="submit">Đặt lịch tắm lá thuốc</button>
          </DemoForm>
        </div>
      </section>

      <footer className="lp-s5-foot"><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <div className="lp-s5-brocade" aria-hidden="true" />
      <a className="lp-s5-sticky" href="#dat-lich">Đặt lịch tắm · từ 250K</a>
    </main>
  );
}
