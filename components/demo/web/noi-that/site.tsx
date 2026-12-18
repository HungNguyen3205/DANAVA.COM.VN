/** Website "Hiên Mây Atelier" — studio thiết kế nội thất & kiến trúc (5 trang). */
import Link from 'next/link';
import { Countdown, DemoForm, DemoFx } from '../../fx';
import { Chair, MapArt, Pendant, Plan, Room, Swatch, Vase } from './art';

const B = '/demo/web-noi-that/';
const NAV = [['', 'Trang chủ'], ['gioi-thieu', 'Về studio'], ['dich-vu', 'Công trình'], ['tin-tuc', 'Nhật ký'], ['lien-he', 'Liên hệ']] as const;
const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });

function Logo() {
  return (
    <Link href={B} className="ws08-logo" aria-label="Hiên Mây Atelier — trang chủ">
      <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 36 V18 a12 12 0 0 1 24 0 V36" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="M14 36 V20 a6 6 0 0 1 12 0 V36" fill="#c8714f" opacity=".85" /><circle cx="29" cy="9" r="3.5" fill="#e6c9a8" /></svg>
      <span className="ws08-logo__t"><b>Hiên Mây</b><i>atelier nội thất</i></span>
    </Link>
  );
}

function Header({ page }: { page: string }) {
  return (
    <header className="ws08-head">
      <Logo />
      <nav className="ws08-nav" aria-label="Điều hướng chính">
        {NAV.map(([p, l]) => <Link key={p} href={B + (p ? p + '/' : '')} aria-current={p === page ? 'page' : undefined}>{l}</Link>)}
      </nav>
      <Link href={B + 'lien-he/'} className="ws08-btn ws08-btn--sm">Đặt lịch tư vấn</Link>
    </header>
  );
}

function Footer() {
  return (
    <footer className="ws08-foot">
      <div className="ws08-foot__big">Hãy để căn nhà <em>thở</em> cùng bạn.</div>
      <div className="ws08-foot__grid">
        <div><Logo /><p>Studio thiết kế nội thất & kiến trúc, theo đuổi những không gian ấm, chậm và nhiều ánh sáng tự nhiên từ năm 2014.</p></div>
        <div><h4>Studio</h4><p>18 Lê Thánh Tôn, P. Bến Nghé, Quận 1, TP.HCM</p><p>Thứ 2 – Thứ 7 · 8:30 – 18:00</p></div>
        <div><h4>Liên hệ</h4><p>0909 268 147</p><p>xinchao@hienmay.vn</p></div>
        <div><h4>Khám phá</h4>{NAV.slice(1).map(([p, l]) => <p key={p}><Link href={B + p + '/'}>{l}</Link></p>)}</div>
      </div>
      <div className="ws08-foot__bot"><span>© 2026 Hiên Mây Atelier — mẫu giao diện minh hoạ.</span><span>Instagram · Pinterest · Behance</span></div>
    </footer>
  );
}

const PROJECTS = [
  { n: 'Căn hộ Mây Trắng', s: 'Japandi', a: '98 m²', p: 'Thảo Điền, TP.HCM', y: '2026', v: 1 },
  { n: 'Nhà phố Hoa Sứ', s: 'Indochine', a: '240 m²', p: 'Hội An', y: '2026', v: 0 },
  { n: 'Penthouse Hoàng Hôn', s: 'Hiện đại ấm', a: '310 m²', p: 'Quận 7, TP.HCM', y: '2025', v: 3 },
  { n: 'Villa Đồi Thông', s: 'Wabi-sabi', a: '420 m²', p: 'Đà Lạt', y: '2025', v: 4 },
  { n: 'Căn hộ Gió Nam', s: 'Tối giản', a: '72 m²', p: 'Cầu Giấy, Hà Nội', y: '2026', v: 2 },
  { n: 'Quán trà Bên Hiên', s: 'Wabi-sabi', a: '130 m²', p: 'Huế', y: '2025', v: 5 },
  { n: 'Nhà vườn Lộc Vừng', s: 'Indochine', a: '360 m²', p: 'Biên Hoà', y: '2024', v: 0 },
  { n: 'Studio Ánh Trăng', s: 'Japandi', a: '54 m²', p: 'Sơn Trà, Đà Nẵng', y: '2026', v: 1 },
  { n: 'Văn phòng Rêu', s: 'Hiện đại ấm', a: '520 m²', p: 'Ba Đình, Hà Nội', y: '2025', v: 3 },
];

function Home() {
  return (
    <>
      <section className="ws08-hero">
        <div className="ws08-hero__txt">
          <p className="ws08-kicker" data-rv>Thiết kế · Thi công · Styling</p>
          <h1 data-rv style={d(100)}>Nhà là nơi<br />những giấc mơ<br /><em>được bày biện.</em></h1>
          <p className="ws08-lead" data-rv style={d(200)}>Hiên Mây kể câu chuyện của gia chủ bằng gỗ ấm, đá mờ, vải lanh và thật nhiều nắng — để mỗi buổi sáng thức dậy đều nhẹ như mây.</p>
          <div className="ws08-hero__cta" data-rv style={d(300)}>
            <Link href={B + 'dich-vu/'} className="ws08-btn">Xem 180+ công trình</Link>
            <Link href={B + 'lien-he/'} className="ws08-link">Nhận phương án 3D miễn phí →</Link>
          </div>
          <div className="ws08-hero__stats" data-rv style={d(400)}>
            <div><b data-count="">180</b><span>công trình hoàn thiện</span></div>
            <div><b data-count="">12</b><span>năm kinh nghiệm</span></div>
            <div><b>4,9★</b><span>đánh giá từ gia chủ</span></div>
          </div>
        </div>
        <div className="ws08-hero__art" data-rv style={d(150)}>
          <div className="ws08-arch"><Room v={0} /></div>
          <Pendant className="ws08-float ws08-float--pend" c="#2f3b4c" />
          <Chair className="ws08-float ws08-float--chair" c="#8f9e86" />
          <Vase className="ws08-float ws08-float--vase" />
          <div className="ws08-chip ws08-chip--a"><Swatch kind="go" className="ws08-chip__sw" /><span>Gỗ sồi trắng<br /><small>Mặt sàn & tủ</small></span></div>
          <div className="ws08-chip ws08-chip--b"><Swatch kind="vai" className="ws08-chip__sw" /><span>Lanh xanh rêu<br /><small>Sofa phòng khách</small></span></div>
          <svg className="ws08-hero__orbit" viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="190" fill="none" stroke="#c8714f" strokeDasharray="2 9" /></svg>
        </div>
      </section>

      <div className="ws08-marq" aria-hidden="true"><div>{[0, 1].map(k => <span key={k}>Japandi ✦ Indochine ✦ Wabi-sabi ✦ Tối giản ✦ Hiện đại ấm ✦ Nhiệt đới ✦ Bắc Âu ✦ </span>)}</div></div>

      <section className="ws08-sec">
        <div className="ws08-sec__head"><p className="ws08-kicker" data-rv>Chúng tôi làm gì</p><h2 data-rv style={d(80)}>Từ bản vẽ đầu tiên đến <em>bình hoa cuối cùng</em></h2></div>
        <div className="ws08-svc">
          {[
            ['Thiết kế nội thất', 'Ý tưởng, mặt bằng công năng, phối cảnh 3D và bộ hồ sơ thi công chi tiết.', 'Từ 350.000đ/m²', <Plan key="p" className="ws08-svc__ic" />],
            ['Thi công trọn gói', 'Xưởng mộc riêng 2.000 m², đội thi công nội bộ, bảo hành 5 năm.', 'Từ 6,5 triệu/m²', <Chair key="c" className="ws08-svc__ic" c="#c8714f" />],
            ['Styling & decor', 'Chọn đèn, tranh, gốm, cây và vải — hoàn thiện “linh hồn” căn nhà.', 'Từ 25 triệu/gói', <Vase key="v" className="ws08-svc__ic" />],
          ].map(([t, x, p, ic], i) => (
            <article key={i} className="ws08-svc__card" data-rv style={d(i * 120)}>
              <div className="ws08-svc__art">{ic}</div>
              <span className="ws08-svc__no">0{i + 1}</span>
              <h3>{t}</h3><p>{x}</p><b>{p}</b>
            </article>
          ))}
        </div>
      </section>

      <section className="ws08-sec ws08-sec--tint">
        <div className="ws08-sec__head ws08-sec__head--row"><div><p className="ws08-kicker" data-rv>Công trình mới</p><h2 data-rv style={d(80)}>Những căn nhà <em>biết mỉm cười</em></h2></div><Link href={B + 'dich-vu/'} className="ws08-link">Tất cả công trình →</Link></div>
        <div className="ws08-feat">
          {PROJECTS.slice(0, 3).map((p, i) => (
            <article key={p.n} className={`ws08-feat__it ws08-feat__it--${i}`} data-rv style={d(i * 120)}>
              <div className="ws08-feat__img"><Room v={p.v} /></div>
              <div className="ws08-feat__meta"><span className="ws08-tag">{p.s}</span><h3>{p.n}</h3><p>{p.p} · {p.a}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="ws08-sec">
        <div className="ws08-sec__head"><p className="ws08-kicker" data-rv>Quy trình 4 bước</p><h2 data-rv style={d(80)}>Nhẹ nhàng, rõ ràng, <em>đúng hẹn</em></h2></div>
        <ol className="ws08-steps">
          {[['Trò chuyện', 'Gặp tại nhà, nghe thói quen sinh hoạt và đo đạc hiện trạng.', '1 – 3 ngày'], ['Phác thảo', 'Moodboard, mặt bằng và phối cảnh 3D, chỉnh tới khi ưng.', '2 – 3 tuần'], ['Thi công', 'Xưởng mộc riêng, giám sát hằng ngày, cập nhật qua ứng dụng.', '6 – 10 tuần'], ['Bàn giao', 'Styling, vệ sinh, chụp ảnh và trao chìa khoá kèm hoa.', '1 ngày']].map(([t, x, w], i) => (
            <li key={t} data-rv style={d(i * 120)}><span className="ws08-steps__n">{i + 1}</span><h3>{t}</h3><p>{x}</p><small>{w}</small></li>
          ))}
        </ol>
      </section>

      <section className="ws08-mat">
        <div className="ws08-mat__txt"><p className="ws08-kicker" data-rv>Thư viện vật liệu</p><h2 data-rv style={d(80)}>Chạm vào <em>trước khi chọn</em></h2><p data-rv style={d(160)}>Hơn 600 mẫu gỗ, đá, vải, mây tre và kim loại tại showroom — mang mẫu về nhà để xem dưới ánh sáng thật.</p><Link href={B + 'lien-he/'} className="ws08-btn ws08-btn--light" data-rv style={d(240)}>Hẹn ghé showroom</Link></div>
        <div className="ws08-mat__grid">
          {([['go', 'Gỗ sồi', 'Mỹ'], ['da', 'Đá travertine', 'Ý'], ['vai', 'Lanh rêu', 'Bỉ'], ['may', 'Mây đan', 'Quảng Nam'], ['gach', 'Gạch nung', 'Bát Tràng'], ['dong', 'Đồng xước', 'Đức']] as const).map(([k, n, o], i) => (
            <figure key={k} className="ws08-mat__sw" data-rv style={d(i * 80)}><Swatch kind={k} /><figcaption><b>{n}</b><span>{o}</span></figcaption></figure>
          ))}
        </div>
      </section>

      <section className="ws08-sec ws08-quote">
        <svg viewBox="0 0 60 40" aria-hidden="true"><path d="M0 40 V20 Q0 0 24 0 V8 Q10 8 10 20 H24 V40Z M34 40 V20 Q34 0 58 0 V8 Q44 8 44 20 H58 V40Z" fill="#c8714f" opacity=".3" /></svg>
        <blockquote data-rv>“Chúng tôi chỉ kể vài thói quen nhỏ — pha cà phê lúc 6 giờ, đọc sách bên cửa sổ. Hiên Mây biến chúng thành cả một căn nhà.”</blockquote>
        <p data-rv style={d(120)}><b>Chị Ngọc Diệp & anh Quang Huy</b> — Căn hộ Mây Trắng, Thảo Điền</p>
      </section>

      <section className="ws08-cta">
        <div><p className="ws08-kicker">Ưu đãi tháng 12</p><h2>Tặng phương án <em>phối cảnh 3D</em> cho 20 gia chủ đầu tiên</h2><p>Đăng ký trước khi hết giờ để được kiến trúc sư đến khảo sát miễn phí.</p></div>
        <div className="ws08-cta__r"><Countdown days={3} className="ws08-cd" /><Link href={B + 'lien-he/'} className="ws08-btn">Giữ suất của tôi</Link></div>
      </section>
    </>
  );
}

function About() {
  return (
    <>
      <section className="ws08-ph">
        <div><p className="ws08-kicker" data-rv>Về studio</p><h1 data-rv style={d(80)}>Mười hai năm <em>vẽ nên những mái nhà</em> có hơi thở.</h1><p className="ws08-lead" data-rv style={d(160)}>Hiên Mây bắt đầu từ một căn gác nhỏ ở Quận 3 với hai kiến trúc sư và một chiếc bàn vẽ. Hôm nay, chúng tôi là 38 người — vẫn giữ nguyên thói quen phác tay trước khi mở máy tính.</p></div>
        <div className="ws08-ph__art" data-rv style={d(120)}><Plan className="ws08-ph__plan" /><Chair className="ws08-ph__chair" c="#c8714f" /></div>
      </section>
      <section className="ws08-sec">
        <div className="ws08-sec__head"><p className="ws08-kicker" data-rv>Triết lý</p><h2 data-rv style={d(80)}>Ba điều chúng tôi <em>không bao giờ bỏ qua</em></h2></div>
        <div className="ws08-phil">
          {[['Ánh sáng trước', 'Mỗi bản vẽ bắt đầu từ hướng nắng và gió. Đèn chỉ là lớp ánh sáng thứ hai.', '☀'], ['Vật liệu thật', 'Gỗ, đá, vải tự nhiên — già đi đẹp đẽ theo thời gian thay vì cũ kỹ.', '❖'], ['Ít mà đủ', 'Bỏ bớt món thừa để dành chỗ cho kỷ niệm của gia chủ.', '◐']].map(([t, x, ic], i) => (
            <article key={t} data-rv style={d(i * 120)}><span className="ws08-phil__ic">{ic}</span><h3>{t}</h3><p>{x}</p></article>
          ))}
        </div>
      </section>
      <section className="ws08-sec ws08-sec--tint">
        <div className="ws08-sec__head"><p className="ws08-kicker" data-rv>Hành trình</p><h2 data-rv style={d(80)}>Những cột mốc <em>đáng nhớ</em></h2></div>
        <ol className="ws08-tl">
          {[['2014', 'Căn gác đầu tiên', 'Hai kiến trúc sư, một bàn vẽ, công trình đầu là quán cà phê 30 m².'], ['2017', 'Xưởng mộc Bình Dương', 'Tự sản xuất đồ gỗ để kiểm soát chất lượng từng mối ghép.'], ['2020', 'Giải thưởng Kiến trúc Xanh', 'Nhà vườn Lộc Vừng được vinh danh hạng mục nhà ở.'], ['2023', 'Chi nhánh Hà Nội', 'Mở studio thứ hai tại Ba Đình, đội ngũ lên 30 người.'], ['2026', 'Công trình thứ 180', 'Ra mắt thư viện vật liệu 600 mẫu và ứng dụng theo dõi thi công.']].map(([y, t, x], i) => (
            <li key={y} data-rv style={d(i * 100)}><b>{y}</b><h3>{t}</h3><p>{x}</p></li>
          ))}
        </ol>
      </section>
      <section className="ws08-sec">
        <div className="ws08-sec__head"><p className="ws08-kicker" data-rv>Đội ngũ</p><h2 data-rv style={d(80)}>Những người <em>giữ lửa</em></h2></div>
        <div className="ws08-team">
          {[['Trần Minh Khang', 'Kiến trúc sư trưởng', 'MK', '#c8714f'], ['Lê Bảo Ngọc', 'Giám đốc sáng tạo', 'BN', '#8f9e86'], ['Phạm Hải Đăng', 'Trưởng xưởng mộc', 'HĐ', '#2f3b4c'], ['Võ Thu Hà', 'Chuyên gia styling', 'TH', '#d39a5e']].map(([n, r, i2, c], i) => (
            <article key={n} data-rv style={d(i * 100)}>
              <div className="ws08-team__por" style={{ ['--c' as string]: c }}><span>{i2}</span><svg viewBox="0 0 100 60" aria-hidden="true"><path d="M10 60 q40 -40 80 0" fill="#fff" opacity=".25" /></svg></div>
              <h3>{n}</h3><p>{r}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="ws08-awards">
        {[['Kiến trúc Xanh', '2020'], ['Vietnam Interior Award', '2023'], ['Asia Design Prize', '2025'], ['Top 10 studio Elle Decor', '2026']].map(([a, y], i) => <div key={a} data-rv style={d(i * 80)}><b>{a}</b><span>{y}</span></div>)}
      </section>
    </>
  );
}

function Projects() {
  return (
    <>
      <section className="ws08-ph ws08-ph--center">
        <div><p className="ws08-kicker" data-rv>Công trình</p><h1 data-rv style={d(80)}>180 câu chuyện, <em>mỗi căn một giấc mơ</em></h1><p className="ws08-lead" data-rv style={d(160)}>Lọc theo phong cách, loại hình hoặc diện tích để tìm cảm hứng cho ngôi nhà của bạn.</p></div>
      </section>
      <div className="ws08-filter" role="toolbar" aria-label="Lọc công trình">
        {['Tất cả · 180', 'Japandi · 42', 'Indochine · 31', 'Wabi-sabi · 18', 'Tối giản · 46', 'Hiện đại ấm · 43'].map((f, i) => <button key={f} type="button" className={i === 0 ? 'is-on' : ''}>{f}</button>)}
        <span className="ws08-filter__sp" />
        <button type="button" className="ws08-filter__sel">Loại hình: Tất cả ▾</button>
        <button type="button" className="ws08-filter__sel">Sắp xếp: Mới nhất ▾</button>
      </div>
      <section className="ws08-spot" data-rv>
        <div className="ws08-spot__img"><Room v={4} /></div>
        <div className="ws08-spot__txt">
          <span className="ws08-tag">Công trình tiêu biểu 2026</span>
          <h2>Villa Đồi Thông</h2>
          <p>Ngôi nhà 420 m² giữa rừng thông Đà Lạt, nơi mọi ô cửa đều đóng khung một bức tranh sương. Vật liệu chủ đạo: gỗ thông tái chế, đá ong và vải bố mộc.</p>
          <dl><div><dt>Diện tích</dt><dd>420 m²</dd></div><div><dt>Thời gian</dt><dd>14 tuần</dd></div><div><dt>Phong cách</dt><dd>Wabi-sabi</dd></div></dl>
          <div className="ws08-spot__sw">{(['go', 'da', 'vai', 'may'] as const).map(k => <Swatch key={k} kind={k} />)}</div>
        </div>
      </section>
      <section className="ws08-grid">
        {PROJECTS.map((p, i) => (
          <article key={p.n} className={`ws08-card ${i % 4 === 0 ? 'ws08-card--tall' : ''}`} data-rv style={d((i % 3) * 100)}>
            <div className="ws08-card__img"><Room v={p.v} /><span className="ws08-card__view">Xem dự án ↗</span></div>
            <div className="ws08-card__meta"><div><h3>{p.n}</h3><p>{p.p}</p></div><div className="ws08-card__r"><span className="ws08-tag">{p.s}</span><small>{p.a} · {p.y}</small></div></div>
          </article>
        ))}
      </section>
      <div className="ws08-more"><button type="button" className="ws08-btn ws08-btn--ghost">Xem thêm công trình</button></div>
    </>
  );
}

const POSTS = [
  ['Xu hướng', 'Màu đất nung trở lại: 7 cách phối không bị “nặng”', '12/12/2026', 'go'],
  ['Cẩm nang', 'Căn hộ 50 m² vẫn có góc đọc sách nhờ 3 mẹo bố trí', '08/12/2026', 'vai'],
  ['Vật liệu', 'Travertine hay đá mài: chọn gì cho phòng tắm ẩm?', '03/12/2026', 'da'],
  ['Hậu trường', 'Một ngày ở xưởng mộc: 214 mối ghép cho một chiếc tủ', '28/11/2026', 'may'],
  ['Phong thuỷ', 'Đón Tết 2027: sắp lại phòng khách cho năng lượng mới', '22/11/2026', 'gach'],
  ['Ánh sáng', 'Ba lớp ánh sáng giúp phòng ngủ ấm như khách sạn', '15/11/2026', 'dong'],
] as const;

function Journal() {
  return (
    <>
      <section className="ws08-ph ws08-ph--center"><div><p className="ws08-kicker" data-rv>Nhật ký Hiên Mây</p><h1 data-rv style={d(80)}>Chuyện nhà, <em>chuyện nắng gió</em></h1></div></section>
      <div className="ws08-filter ws08-filter--center">{['Tất cả', 'Xu hướng', 'Cẩm nang', 'Vật liệu', 'Hậu trường', 'Ánh sáng'].map((f, i) => <button key={f} type="button" className={i === 0 ? 'is-on' : ''}>{f}</button>)}</div>
      <article className="ws08-jf" data-rv>
        <div className="ws08-jf__img"><Room v={5} /><Pendant className="ws08-jf__pend" c="#c8714f" /></div>
        <div className="ws08-jf__txt"><span className="ws08-tag">Bài nổi bật · 8 phút đọc</span><h2>Sống chậm trong 70 m²: hành trình cải tạo căn hộ cũ của một gia đình trẻ</h2><p>Từ căn hộ tối, bí bách năm 2004 thành nơi có ban công trồng rau, góc trà và phòng cho bé — tất cả trong 9 tuần và 640 triệu đồng.</p><div className="ws08-jf__by"><span className="ws08-av">BN</span><span><b>Lê Bảo Ngọc</b><br /><small>16/12/2026</small></span></div></div>
      </article>
      <section className="ws08-posts">
        {POSTS.map(([c, t, dt, k], i) => (
          <article key={t} data-rv style={d((i % 3) * 100)}>
            <div className="ws08-posts__img"><Swatch kind={k} />{i % 2 ? <Chair className="ws08-posts__obj" c="#f4ede3" /> : <Vase className="ws08-posts__obj" c="#f4ede3" />}</div>
            <span className="ws08-posts__c">{c} · {dt}</span><h3>{t}</h3><span className="ws08-link">Đọc tiếp →</span>
          </article>
        ))}
      </section>
      <section className="ws08-news">
        <div><h2>Thư gửi từ <em>hiên nhà</em></h2><p>Mỗi tháng một lá thư: công trình mới, mẹo bày biện và ưu đãi riêng cho người đăng ký.</p></div>
        <DemoForm className="ws08-news__f" done="Cảm ơn bạn! Đây là form minh hoạ — trên website thật, đăng ký sẽ về thẳng email và Zalo của studio.">
          <input type="email" placeholder="Email của bạn" aria-label="Email" required /><button type="submit" className="ws08-btn">Đăng ký</button>
        </DemoForm>
      </section>
    </>
  );
}

function Contact() {
  return (
    <>
      <section className="ws08-ph ws08-ph--center"><div><p className="ws08-kicker" data-rv>Liên hệ</p><h1 data-rv style={d(80)}>Ghé hiên nhà, <em>uống một tách trà</em></h1><p className="ws08-lead" data-rv style={d(160)}>Kể cho chúng tôi nghe về ngôi nhà bạn mơ — kiến trúc sư sẽ gọi lại trong vòng 2 giờ làm việc.</p></div></section>
      <section className="ws08-ct">
        <DemoForm className="ws08-ct__form" done="Cảm ơn bạn! Đây là form minh hoạ — trên website thật, yêu cầu sẽ về thẳng Zalo và email của Hiên Mây.">
          <h2>Đặt lịch tư vấn</h2>
          <div className="ws08-ct__row"><label>Họ và tên<input placeholder="Nguyễn Thu Trang" required /></label><label>Số điện thoại<input placeholder="0909 xxx xxx" required /></label></div>
          <div className="ws08-ct__row"><label>Loại công trình<select defaultValue="Căn hộ"><option>Căn hộ</option><option>Nhà phố</option><option>Biệt thự</option><option>Văn phòng / F&B</option></select></label><label>Diện tích (m²)<input placeholder="85" /></label></div>
          <fieldset><legend>Phong cách yêu thích</legend><div className="ws08-ct__chips">{['Japandi', 'Indochine', 'Tối giản', 'Wabi-sabi', 'Hiện đại ấm', 'Chưa rõ'].map((s, i) => <label key={s}><input type="checkbox" defaultChecked={i === 0} /><span>{s}</span></label>)}</div></fieldset>
          <label>Ngân sách dự kiến<input type="range" min="200" max="3000" defaultValue="900" /><small>Khoảng 900 triệu đồng</small></label>
          <label>Lời nhắn<textarea rows={3} placeholder="Nhà có 2 bé nhỏ, thích nhiều cây xanh và góc đọc sách…" /></label>
          <button type="submit" className="ws08-btn">Gửi yêu cầu</button>
        </DemoForm>
        <div className="ws08-ct__side">
          <div className="ws08-ct__map"><MapArt /></div>
          <div className="ws08-ct__info">
            <div><h3>Studio Sài Gòn</h3><p>18 Lê Thánh Tôn, P. Bến Nghé, Quận 1</p><p>0909 268 147</p></div>
            <div><h3>Studio Hà Nội</h3><p>45 Kim Mã, Ba Đình</p><p>0912 486 220</p></div>
            <div><h3>Giờ mở cửa</h3><ul className="ws08-hours"><li><span>Thứ 2 – Thứ 6</span><b>8:30 – 18:00</b></li><li><span>Thứ 7</span><b>9:00 – 17:00</b></li><li><span>Chủ nhật</span><b>Hẹn trước</b></li></ul></div>
          </div>
        </div>
      </section>
      <section className="ws08-sec ws08-faq">
        <h2 data-rv>Câu hỏi <em>thường gặp</em></h2>
        {[['Phí thiết kế có được trừ khi thi công không?', 'Có. Nếu bạn chọn thi công trọn gói, 50% phí thiết kế được khấu trừ vào giá trị hợp đồng thi công.'], ['Bao lâu thì có phương án 3D?', 'Thường 10 – 14 ngày sau buổi khảo sát, kèm 2 lần chỉnh sửa miễn phí.'], ['Studio có nhận công trình ở tỉnh không?', 'Có, chúng tôi đã làm tại 14 tỉnh thành. Chi phí đi lại được báo trước rõ ràng.'], ['Bảo hành như thế nào?', 'Đồ gỗ bảo hành 5 năm, hạng mục điện nước 2 năm, bảo trì miễn phí năm đầu.']].map(([q, a], i) => (
          <details key={q} open={i === 0} data-rv style={d(i * 80)}><summary>{q}</summary><p>{a}</p></details>
        ))}
      </section>
    </>
  );
}

export function NoiThatSite({ page }: { page: string }) {
  let body: React.ReactNode;
  switch (page) {
    case 'gioi-thieu': body = <About />; break;
    case 'dich-vu': body = <Projects />; break;
    case 'tin-tuc': body = <Journal />; break;
    case 'lien-he': body = <Contact />; break;
    default: body = <Home />;
  }
  return (
    <main className="ws08 ws08-site">
      <DemoFx />
      <Header page={page} />
      {body}
      <Footer />
    </main>
  );
}
