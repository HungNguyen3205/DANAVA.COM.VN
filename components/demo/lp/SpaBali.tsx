/** Landing page "Kamboja Retreat Spa" — spa nghỉ dưỡng kiểu Bali: rừng nhiệt đới, mây tre đan, hoàng hôn san hô (app/demo/lp/spa-bali.css). */
import { Countdown, DemoFx, DemoForm } from '../fx';

const PERKS = [
  ['Villa trị liệu giữa vườn', 'Giường massage đặt dưới mái tranh, nhìn thẳng ra hồ sen và rặng dừa.'],
  ['Dầu dừa ép lạnh tại chỗ', 'Mỗi sáng ép mới, pha cùng sả, gừng và tinh dầu hoa sứ (frangipani).'],
  ['Kỹ thuật viên Balinese', 'Đào tạo theo kỹ thuật massage cổ truyền Bali: vuốt dài, ấn sâu, kéo giãn.'],
  ['Bể ngâm hoa & xông hơi', 'Bồn đá tự nhiên rải cánh hoa sau mỗi liệu trình, kèm phòng xông thảo mộc.']
];
const DAY = [
  ['08:00', 'Yoga đón nắng', 'Bên hồ sen, 45 phút cùng huấn luyện viên.'],
  ['10:00', 'Massage Balinese', '90 phút với dầu dừa ấm và hoa sứ.'],
  ['12:30', 'Bữa trưa xanh', 'Smoothie bowl, gỏi cuốn, nước dừa non.'],
  ['15:00', 'Tắm hoa & ủ thảo mộc', 'Bồn đá rải hoa, ủ toàn thân bằng bột gạo nghệ.'],
  ['17:30', 'Trà hoàng hôn', 'Trà sả gừng trên sàn gỗ ngắm mặt trời lặn.']
];
const PACKS = [
  { n: 'Nửa ngày Ubud', t: '4 giờ', p: '1.890K', was: '2.400K', f: ['Massage Balinese 90 phút', 'Tắm hoa bồn đá', 'Trà & trái cây nhiệt đới'] },
  { n: 'Một ngày Kamboja', t: '8 giờ', p: '3.290K', was: '4.200K', hot: true, f: ['Trọn lịch trình một ngày', 'Ủ thảo mộc + chăm sóc da mặt', 'Bữa trưa xanh & đón tiễn', 'Villa riêng có bồn ngâm'] },
  { n: 'Đôi lứa hoàng hôn', t: '2 khách · 5 giờ', p: '5.490K', was: '6.800K', f: ['Massage đôi trong villa', 'Bồn hoa cho hai người', 'Bữa tối nhẹ & rượu vang'] }
];
const VOICES = [
  ['Cảm giác như vừa bay sang Bali mà không cần hộ chiếu. Bồn tắm hoa đẹp tới mức quên chụp ảnh.', 'Chị Thu Trang', 'Gói Một ngày Kamboja'],
  ['Massage Balinese lực vừa, vuốt rất dài. Chồng mình ngủ ngáy luôn trên giường.', 'Chị Mỹ Hạnh', 'Gói Đôi lứa hoàng hôn'],
  ['Đi cùng nhóm bạn thân dịp sinh nhật, spa trang trí hoa đầy villa. Rất đáng tiền.', 'Bạn Khánh Vy', 'Gói Nửa ngày Ubud']
];

function Leaf({ className }: { className?: string }) {
  // Lá dừa: một sống lá + các lá chét đối xứng
  const ribs = Array.from({ length: 11 }, (_, i) => i);
  return (
    <svg className={className} viewBox="0 0 300 300" aria-hidden="true">
      <path d="M20 290 C 90 200 170 120 290 20" fill="none" stroke="currentColor" strokeWidth="4" />
      {ribs.map(i => {
        const x = 40 + i * 23, y = 268 - i * 22;
        return <g key={i}><path d={`M${x} ${y} q ${-30 - i} ${-50 + i * 2} ${-70 + i * 3} ${-58 + i * 3}`} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" /><path d={`M${x} ${y} q ${48 - i * 2} ${12 - i} ${70 - i * 3} ${50 - i * 3}`} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" /></g>;
      })}
    </svg>
  );
}
function Flower({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      {[0, 72, 144, 216, 288].map(a => <path key={a} transform={`rotate(${a} 50 50)`} d="M50 50 C 38 36 36 12 52 6 C 66 2 70 26 50 50Z" fill="#fff8ee" stroke="#f1c27d" strokeWidth="1.2" />)}
      <circle cx="50" cy="50" r="9" fill="#f4b740" />
    </svg>
  );
}

export function SpaBaliDemo() {
  return (
    <main className="lp-s2">
      <DemoFx />
      <header className="lp-s2-nav">
        <a className="lp-s2-logo" href="#top"><Flower className="lp-s2-logo__f" />Kamboja<small>retreat spa</small></a>
        <nav className="lp-s2-nav__links"><a href="#ngay">Lịch trình</a><a href="#goi">Gói spa</a><a href="#khach">Cảm nhận</a></nav>
        <a className="lp-s2-btn lp-s2-btn--sm" href="#dat-goi">Đặt gói spa</a>
      </header>

      <section className="lp-s2-hero" id="top">
        <div className="lp-s2-hero__copy">
          <p className="lp-s2-tag" data-rv>🌺 Ưu đãi mùa hè −25% khi đặt online</p>
          <h1 data-rv style={{ ['--d' as string]: '100ms' }}>Một ngày <em>Bali</em> ngay giữa Sài Gòn</h1>
          <p className="lp-s2-lead" data-rv style={{ ['--d' as string]: '200ms' }}>Villa trị liệu dưới mái tranh, massage Balinese với dầu dừa ép lạnh và bồn đá ngập hoa sứ. Không cần bay — chỉ cần một ngày nghỉ.</p>
          <div className="lp-s2-row" data-rv style={{ ['--d' as string]: '300ms' }}>
            <a className="lp-s2-btn" href="#dat-goi">Đặt gói spa nghỉ dưỡng</a>
            <a className="lp-s2-ghost" href="#goi">Xem 3 gói →</a>
          </div>
        </div>
        <div className="lp-s2-scene" aria-hidden="true">
          <span className="lp-s2-sun" />
          <span className="lp-s2-sea" />
          <span className="lp-s2-hut"><i /></span>
          <Leaf className="lp-s2-leaf lp-s2-leaf--1" />
          <Leaf className="lp-s2-leaf lp-s2-leaf--2" />
          <Leaf className="lp-s2-leaf lp-s2-leaf--3" />
          <Flower className="lp-s2-fl lp-s2-fl--1" /><Flower className="lp-s2-fl lp-s2-fl--2" /><Flower className="lp-s2-fl lp-s2-fl--3" />
          <span className="lp-s2-badge"><b>−25%</b>mùa hè</span>
        </div>
      </section>

      <div className="lp-s2-weave">
        <ul>
          <li><b data-count="">12</b> villa trị liệu riêng</li>
          <li><b data-count="">4,9</b> ★ trên 860 đánh giá</li>
          <li><b data-count="">2.500</b> m² vườn nhiệt đới</li>
          <li><b data-count="">18</b> kỹ thuật viên Balinese</li>
        </ul>
      </div>

      <section className="lp-s2-perks">
        <div className="lp-s2-wrap">
          <h2 data-rv>Vì sao khách gọi đây là<br /><em>“Bali thu nhỏ”</em></h2>
          <div className="lp-s2-perks__grid">
            {PERKS.map(([t, d], i) => (
              <article key={t} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
                <Flower className="lp-s2-perks__ic" />
                <h3>{t}</h3><p>{d}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-s2-day" id="ngay">
        <div className="lp-s2-wrap">
          <p className="lp-s2-kick" data-rv>Lịch trình gợi ý</p>
          <h2 data-rv>Một ngày ở Kamboja trôi thế nào?</h2>
          <ol className="lp-s2-path">
            {DAY.map(([h, t, d], i) => (
              <li key={h} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}><time>{h}</time><h3>{t}</h3><p>{d}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-s2-packs" id="goi">
        <div className="lp-s2-wrap">
          <h2 data-rv>Chọn gói nghỉ dưỡng</h2>
          <div className="lp-s2-offer" data-rv><p>Giá ưu đãi online kết thúc sau</p><Countdown days={4} className="lp-s2-count" labels={['Ngày', 'Giờ', 'Phút', 'Giây']} /></div>
          <div className="lp-s2-packs__grid">
            {PACKS.map((p, i) => (
              <article key={p.n} className={`lp-s2-pack${p.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                <div className="lp-s2-pack__top">{p.hot && <p className="lp-s2-pack__flag">Khách chọn nhiều nhất</p>}<p className="lp-s2-pack__t">{p.t}</p><h3>{p.n}</h3></div>
                <p className="lp-s2-pack__p"><b>{p.p}</b><s>{p.was}</s></p>
                <ul>{p.f.map(f => <li key={f}>{f}</li>)}</ul>
                <a className={`lp-s2-btn${p.hot ? '' : ' lp-s2-btn--line'}`} href="#dat-goi">Đặt gói này</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-s2-voices" id="khach">
        <div className="lp-s2-wrap">
          <h2 data-rv>Khách nói gì sau một ngày ở đây</h2>
          <div className="lp-s2-voices__grid">
            {VOICES.map(([q, n, w], i) => (
              <figure key={n} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}>
                <p className="lp-s2-stars" aria-label="5 sao">★★★★★</p>
                <blockquote>{q}</blockquote>
                <figcaption><b>{n}</b>{w}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-s2-book" id="dat-goi">
        <div className="lp-s2-wrap lp-s2-book__grid">
          <div data-rv>
            <h2>Giữ villa cho ngày nghỉ của bạn</h2>
            <p>Để lại thông tin, lễ tân gọi lại trong 10 phút để chọn giờ và villa. Huỷ miễn phí trước 24 giờ.</p>
            <ul className="lp-s2-book__ok"><li>Đưa đón miễn phí trong bán kính 5 km</li><li>Tặng nước dừa và vòng hoa sứ khi đến</li><li>Thanh toán tại spa, không cần đặt cọc</li></ul>
          </div>
          <DemoForm className="lp-s2-form" done="Cảm ơn bạn! Đây là form minh hoạ — trên website thật, yêu cầu sẽ về thẳng Zalo và email của spa.">
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <select name="pack" defaultValue="1" aria-label="Gói spa">{PACKS.map((p, i) => <option key={p.n} value={i}>{p.n} · {p.p}</option>)}</select>
            <div className="lp-s2-form__row"><input name="date" type="date" required aria-label="Ngày đến" /><input name="guests" type="number" min={1} max={10} defaultValue={2} aria-label="Số khách" /></div>
            <button className="lp-s2-btn" type="submit">Đặt gói spa ngay</button>
          </DemoForm>
        </div>
      </section>

      <footer className="lp-s2-foot"><span className="lp-s2-logo"><Flower className="lp-s2-logo__f" />Kamboja</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-s2-sticky" href="#dat-goi">🌺 Đặt gói spa −25%</a>
    </main>
  );
}
