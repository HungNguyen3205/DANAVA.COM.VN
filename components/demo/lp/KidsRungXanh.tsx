/** Mẫu landing page "Tổ Chim Xanh" — mầm non thiên nhiên: đồi lớp lớp, rừng cây SVG, nhịp ngày ngoài trời (app/demo/lp/kids-rung-xanh.css). */
import { Countdown, DemoFx, DemoForm } from '../fx';

const Pine = ({ x, y, s = 1, c = 'a' }: { x: number; y: number; s?: number; c?: string }) => (
  <g className={`lp-k4-t${c}`} transform={`translate(${x} ${y}) scale(${s})`}><path d="M0-120 34-50H18L46 0H-46l28-50H-34Z" /><rect x="-5" y="0" width="10" height="18" className="lp-k4-trunk" /></g>
);
const Oak = ({ x, y, s = 1, c = 'a' }: { x: number; y: number; s?: number; c?: string }) => (
  <g className={`lp-k4-t${c}`} transform={`translate(${x} ${y}) scale(${s})`}><rect x="-6" y="-30" width="12" height="48" className="lp-k4-trunk" /><circle cx="0" cy="-60" r="38" /><circle cx="-30" cy="-36" r="26" /><circle cx="30" cy="-38" r="28" /></g>
);
const RHYTHM = [
  { h: '7:30', t: 'Chào nắng sớm', d: 'Đón bé dưới tán bàng, tập thể dục cùng tiếng chim.', e: '🌤️' },
  { h: '8:30', t: 'Thám hiểm khu vườn', d: 'Tìm lá, đếm sâu, quan sát kiến tha mồi.', e: '🔍' },
  { h: '9:45', t: 'Làm vườn & chăm thú', d: 'Tưới rau, cho thỏ ăn, nhặt trứng gà.', e: '🥕' },
  { h: '11:00', t: 'Bữa trưa từ vườn', d: 'Rau sạch bé tự trồng, bếp nấu ngay tại trường.', e: '🍲' },
  { h: '14:30', t: 'Bùn, cát và nước', d: 'Bếp bùn, đào cát, xây kênh nước — bẩn một chút cũng vui.', e: '💧' },
  { h: '16:00', t: 'Kể chuyện dưới tán cây', d: 'Sách tranh thiên nhiên, hát đồng dao trước giờ về.', e: '📖' }
];
const GARDEN = [
  { t: 'Vườn rau 300m²', d: 'Mỗi lớp một luống, bé gieo hạt và thu hoạch.', c: 'is-big is-leaf' },
  { t: 'Nhà thỏ & chuồng gà', d: 'Bé học yêu thương và trách nhiệm.', c: 'is-earth' },
  { t: 'Nhà cây gỗ', d: 'Leo trèo an toàn, có lưới bảo vệ.', c: 'is-sun' },
  { t: 'Hồ cát – suối nước', d: 'Nước tuần hoàn, lọc sạch mỗi ngày.', c: 'is-sky' },
  { t: 'Bếp bùn đất', d: 'Nơi “đầu bếp nhí” nấu súp lá cây.', c: 'is-wide is-moss' }
];
const PLANS = [
  { n: 'Lớp Hạt Mầm', a: '18 – 36 tháng', p: '5.200.000đ', f: ['Lớp 12 bé · 3 cô', 'Giờ ngoài trời 2 tiếng/ngày', 'Ăn rau hữu cơ từ vườn'] },
  { n: 'Lớp Cây Non', a: '3 – 6 tuổi', p: '5.900.000đ', hot: true, f: ['Lớp 20 bé · 3 cô', '50% thời gian học ngoài trời', 'Dự án thiên nhiên theo mùa', 'Dã ngoại nông trại mỗi tháng'] },
  { n: 'Trại hè Rừng Xanh', a: '3 – 8 tuổi', p: '3.500.000đ', f: ['4 tuần, thứ 2 – thứ 6', 'Cắm trại, nấu ăn, làm mộc', 'Không cần là học sinh trường'] }
];
const FAQ = [
  ['Trời mưa hoặc nắng gắt thì sao?', 'Trường có mái che vườn 400m² và lịch linh hoạt: nắng gắt bé chơi dưới tán cây và trong nhà kính, mưa nhẹ bé mặc áo mưa, ủng để “nghe mưa”.'],
  ['Bé chơi đất cát có dễ ốm không?', 'Đất, cát được thay và khử khuẩn định kỳ. Nghiên cứu cho thấy trẻ chơi ngoài trời thường có sức đề kháng tốt hơn. Bé rửa tay theo quy trình 6 bước.'],
  ['Bé có được học chữ, học số không?', 'Có, qua thiên nhiên: đếm hạt, so sánh lá to – nhỏ, ghi “nhật ký vườn”. Lớp 5–6 tuổi có giờ làm quen chữ mỗi ngày.'],
  ['Ngày hội trải nghiệm diễn ra thế nào?', 'Ba mẹ và bé tham gia 3 trạm: gieo hạt, cho thỏ ăn, bếp bùn. Kết thúc bằng buổi gặp hiệu trưởng và tặng chậu cây nhỏ mang về.']
];

export function KidsRungXanhDemo() {
  const logo = <><span className="lp-k4-logo__nest" aria-hidden="true"><i /><i /><i /></span>Tổ Chim <b>Xanh</b></>;
  return (
    <main className="lp-k4">
      <DemoFx />
      <header className="lp-k4-nav">
        <a className="lp-k4-logo" href="#top">{logo}</a>
        <nav className="lp-k4-nav__links"><a href="#nhip-ngay">Nhịp ngày</a><a href="#khu-vuon">Khu vườn</a><a href="#hoc-phi">Học phí</a></nav>
        <a className="lp-k4-btn lp-k4-btn--sm" href="#ngay-hoi">Ngày hội trải nghiệm</a>
      </header>

      <section className="lp-k4-hero" id="top">
        <div className="lp-k4-hero__copy lp-k4-wrap">
          <p className="lp-k4-chip">🌿 Trường mầm non thiên nhiên · Thủ Đức</p>
          <h1>Tuổi thơ có <em>bùn đất</em>, nắng gió và một khu rừng nhỏ.</h1>
          <p className="lp-k4-lead">Hơn một nửa ngày học diễn ra ngoài trời — bé trồng rau, chăm thỏ, leo nhà cây và lớn lên khoẻ mạnh, tò mò, biết yêu thiên nhiên.</p>
          <div className="lp-k4-row"><a className="lp-k4-btn" href="#ngay-hoi">Đăng ký ngày hội trải nghiệm</a><a className="lp-k4-link" href="#nhip-ngay">Một ngày của bé ↓</a></div>
        </div>
        <svg className="lp-k4-scene" viewBox="0 0 1440 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <circle className="lp-k4-sun" cx="1180" cy="90" r="54" />
          <g className="lp-k4-cloud"><ellipse cx="260" cy="90" rx="70" ry="22" /><ellipse cx="300" cy="72" rx="44" ry="28" /></g>
          <path className="lp-k4-h1" d="M0 250C220 160 420 230 640 200s420-110 800 20V460H0Z" />
          <Pine x={1080} y={210} s={.8} c="c" /><Pine x={1140} y={200} s={1} c="c" /><Oak x={360} y={220} s={.8} c="c" />
          <path className="lp-k4-h2" d="M0 330c240-90 520-20 760-60s480-50 680 10V460H0Z" />
          <Pine x={140} y={320} s={1.1} c="b" /><Pine x={210} y={330} s={.8} c="b" /><Oak x={900} y={290} s={1} c="b" /><Oak x={1320} y={290} s={1.1} c="b" />
          <path className="lp-k4-h3" d="M0 400c300-60 560 0 820-30s420-40 620 0V460H0Z" />
          <Oak x={620} y={400} s={1.2} c="a" /><Pine x={1240} y={410} s={1.2} c="a" /><Pine x={40} y={420} s={1.3} c="a" />
          <g className="lp-k4-flowers"><circle cx="480" cy="425" r="6" /><circle cx="520" cy="432" r="5" /><circle cx="980" cy="420" r="6" /><circle cx="1010" cy="430" r="4" /></g>
        </svg>
        <ul className="lp-k4-stats">
          <li><b data-count="">2.500</b><span>m² vườn & sân chơi</span></li>
          <li><b>1:<em data-count="">7</em></b><span>tỉ lệ cô / trẻ</span></li>
          <li><b data-count="">180</b><span>bé đang theo học</span></li>
          <li><b data-count="">11</b><span>năm giáo dục thiên nhiên</span></li>
        </ul>
      </section>

      <section className="lp-k4-sec">
        <div className="lp-k4-wrap">
          <h2 className="lp-k4-center" data-rv>Ba hạt giống <em>chúng tôi gieo</em></h2>
          <div className="lp-k4-seeds">
            <article data-rv><span className="lp-k4-leaf" aria-hidden="true" /><h3>Cơ thể khoẻ</h3><p>3 – 4 tiếng vận động ngoài trời mỗi ngày: chạy, leo, đào, nhảy — ăn ngon, ngủ sâu.</p></article>
            <article data-rv style={{ ['--d' as string]: '120ms' }}><span className="lp-k4-leaf is-2" aria-hidden="true" /><h3>Trí óc tò mò</h3><p>Mỗi câu hỏi “tại sao lá rụng?” là một dự án khám phá kéo dài cả tuần.</p></article>
            <article data-rv style={{ ['--d' as string]: '240ms' }}><span className="lp-k4-leaf is-3" aria-hidden="true" /><h3>Trái tim tử tế</h3><p>Chăm cây, chăm thú, chia phần thu hoạch — bé học trách nhiệm và yêu thương.</p></article>
          </div>
        </div>
      </section>

      <section className="lp-k4-sec lp-k4-sec--sand" id="nhip-ngay">
        <div className="lp-k4-wrap">
          <h2 className="lp-k4-center" data-rv>Nhịp ngày <em>ngoài trời</em></h2>
          <ol className="lp-k4-path">
            {RHYTHM.map((r, i) => <li key={i} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}><span className="lp-k4-path__stone" aria-hidden="true">{r.e}</span><time>{r.h}</time><h3>{r.t}</h3><p>{r.d}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="lp-k4-sec" id="khu-vuon">
        <div className="lp-k4-wrap">
          <h2 className="lp-k4-center" data-rv>Khu vườn <em>là lớp học</em></h2>
          <ul className="lp-k4-garden">
            {GARDEN.map((g, i) => <li key={i} className={g.c} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}><h3>{g.t}</h3><p>{g.d}</p></li>)}
          </ul>
        </div>
      </section>

      <section className="lp-k4-sec lp-k4-sec--forest" id="hoc-phi">
        <div className="lp-k4-wrap">
          <h2 className="lp-k4-center" data-rv>Chương trình <em>& học phí</em></h2>
          <div className="lp-k4-plans">
            {PLANS.map((p, i) => (
              <article key={i} className={`lp-k4-plan${p.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                <div className="lp-k4-plan__sign"><h3>{p.n}</h3><p>{p.a}</p></div>
                {p.hot && <p className="lp-k4-plan__flag">🌱 Nhiều gia đình chọn</p>}
                <p className="lp-k4-plan__price"><b>{p.p}</b> / tháng</p>
                <ul>{p.f.map((f, j) => <li key={j}>{f}</li>)}</ul>
                <a className="lp-k4-btn" href="#ngay-hoi">Đăng ký trải nghiệm</a>
              </article>
            ))}
          </div>
          <div className="lp-k4-revs">
            <figure data-rv><blockquote>Con hết hẳn biếng ăn vì ngày nào cũng hỏi “hôm nay ăn rau lớp con trồng hả mẹ?”. Cuối tuần còn đòi cả nhà ra công viên tìm bọ rùa.</blockquote><figcaption><b>Chị Bảo Ngọc</b> · mẹ bé Cốm, 4 tuổi</figcaption></figure>
            <figure data-rv style={{ ['--d' as string]: '120ms' }}><blockquote>Ban đầu lo con bẩn và ốm, nhưng một năm qua bé khoẻ hơn hẳn, tự tin và rất mê kể chuyện về con thỏ Bông.</blockquote><figcaption><b>Anh Hữu Phước</b> · ba bé Gấu, 5 tuổi</figcaption></figure>
          </div>
        </div>
      </section>

      <section className="lp-k4-sec lp-k4-sec--sand">
        <div className="lp-k4-wrap lp-k4-faq">
          <h2 data-rv>Ba mẹ <em>hay hỏi</em></h2>
          <div>{FAQ.map(([q, a], i) => <details key={i} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </div>
      </section>

      <section className="lp-k4-cta" id="ngay-hoi">
        <div className="lp-k4-wrap lp-k4-cta__grid">
          <div data-rv>
            <p className="lp-k4-chip">Chủ nhật 10/01/2027 · 8:30 – 11:00</p>
            <h2>Ngày hội <em>trải nghiệm</em> cho cả nhà</h2>
            <p className="lp-k4-lead">Gieo hạt, cho thỏ ăn, nấu “súp bùn” và gặp đội ngũ giáo viên. Miễn phí — giới hạn 40 gia đình.</p>
            <p className="lp-k4-cta__lbl">Đóng đăng ký sau</p>
            <Countdown days={6} className="lp-k4-count" labels={['Ngày', 'Giờ', 'Phút', 'Giây']} />
          </div>
          <DemoForm className="lp-k4-form" done="Hẹn gặp cả nhà ở ngày hội! Đây là form minh hoạ — trên website thật, đăng ký sẽ về thẳng Zalo và email của nhà trường.">
            <input name="name" required placeholder="Tên phụ huynh" aria-label="Tên phụ huynh" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <div className="lp-k4-form__row">
              <input name="kid" placeholder="Tên bé" aria-label="Tên bé" />
              <select name="age" aria-label="Tuổi của bé" defaultValue=""><option value="" disabled>Tuổi của bé</option><option>Dưới 3 tuổi</option><option>3 – 4 tuổi</option><option>4 – 6 tuổi</option></select>
            </div>
            <button className="lp-k4-btn" type="submit">Đăng ký ngày hội trải nghiệm</button>
            <p className="lp-k4-form__note">🌱 Mỗi gia đình nhận một chậu cây nhỏ mang về</p>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-k4-foot"><span className="lp-k4-logo">{logo}</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-k4-sticky" href="#ngay-hoi">Đăng ký ngày hội 🌿</a>
    </main>
  );
}
