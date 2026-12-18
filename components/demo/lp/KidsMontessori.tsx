/** Mẫu landing page "Nhà Gỗ Montessori" — gỗ mộc, kem, xanh xô thơm, mù tạt; đồ chơi gỗ vẽ bằng CSS (app/demo/lp/kids-montessori.css). */
import { DemoFx, DemoForm } from '../fx';

const PRINCIPLES = [
  { k: 'I', t: 'Con được chọn', d: 'Mỗi sáng bé tự chọn học cụ trên kệ thấp. Tự chọn — tự làm — tự cất, để học tính chủ động từ những việc nhỏ.' },
  { k: 'II', t: 'Lớp ghép ba độ tuổi', d: 'Anh chị lớn làm mẫu, em nhỏ quan sát. Trẻ học cách giúp đỡ và chờ đợi một cách tự nhiên.' },
  { k: 'III', t: 'Cô quan sát, không thúc ép', d: 'Giáo viên ghi chép nhịp phát triển của từng bé và chỉ giới thiệu bài mới khi con thật sự sẵn sàng.' }
];
const DAY = [
  { h: '7:30', t: 'Đón bé & chào buổi sáng', d: 'Bé tự cất giày, cất balo, chọn một việc nhẹ nhàng để bắt đầu.' },
  { h: '8:15', t: 'Giờ làm việc 3 tiếng', d: 'Khoảng thời gian không bị ngắt quãng — trái tim của phương pháp Montessori.' },
  { h: '10:45', t: 'Vườn rau & vận động', d: 'Tưới cây, nhặt lá, leo khung gỗ Pikler ngoài sân.' },
  { h: '11:30', t: 'Bữa trưa tự phục vụ', d: 'Bé tự rót nước, tự xới cơm, dọn bát đĩa sứ thật.' },
  { h: '14:30', t: 'Âm nhạc, kể chuyện, nghệ thuật', d: 'Hát cùng đàn gỗ, vẽ màu nước, đọc sách tranh.' },
  { h: '16:30', t: 'Đón bé & nhật ký trong ngày', d: 'Ba mẹ nhận ảnh và ghi chú của cô qua ứng dụng.' }
];
const AREAS = [
  { t: 'Thực hành cuộc sống', d: 'Rót, gắp, cài cúc, lau bàn', c: 'is-sage' },
  { t: 'Cảm quan', d: 'Tháp hồng, bậc thang nâu, hộp màu', c: 'is-rose' },
  { t: 'Toán học', d: 'Thanh số, hạt cườm vàng, bảng Seguin', c: 'is-mus' },
  { t: 'Ngôn ngữ', d: 'Chữ cát, bảng chữ di động', c: 'is-wood' },
  { t: 'Văn hoá & khoa học', d: 'Quả địa cầu, bản đồ ghép, vòng đời', c: 'is-sky' }
];
const PLANS = [
  { n: 'Nhà trẻ', a: '18 – 36 tháng', p: '6.800.000đ', f: ['Lớp 10 bé · 3 cô', 'Tập đi vệ sinh, tự ăn', 'Ngủ trưa phòng riêng'] },
  { n: 'Mẫu giáo', a: '3 – 6 tuổi', p: '7.900.000đ', hot: true, f: ['Lớp ghép 24 bé · 3 cô', 'Đủ 5 góc học cụ chuẩn AMI', 'Tiếng Anh qua hoạt động', 'Báo cáo phát triển mỗi quý'] },
  { n: 'Lớp ba mẹ & bé', a: '12 – 24 tháng', p: '1.600.000đ', f: ['2 buổi sáng / tuần', 'Ba mẹ học cùng con', 'Tư vấn góc Montessori tại nhà'] }
];
const FAQ = [
  ['Con chưa biết nói có theo kịp không?', 'Có. Lớp ghép giúp bé học qua quan sát, cô dùng tranh và học cụ để con diễn đạt. Hai tuần đầu ba mẹ có thể ngồi cùng con.'],
  ['Học Montessori có bị chậm chữ, chậm số khi vào lớp 1?', 'Ngược lại, bé tiếp cận chữ cát và thanh số từ 4 tuổi bằng tay và mắt, nên hiểu bản chất trước khi viết.'],
  ['Bữa ăn của bé được chuẩn bị thế nào?', 'Bếp ăn tại trường, thực đơn do chuyên gia dinh dưỡng xây dựng, công khai mỗi tuần, ít đường và không đồ chiên rán.'],
  ['Tôi có thể đến xem lớp học trước không?', 'Rất hoan nghênh. Mỗi sáng thứ Bảy trường mở buổi tham quan 60 phút, ba mẹ và bé cùng trải nghiệm học cụ.']
];

export function KidsMontessoriDemo() {
  const logo = <><span className="lp-k1-logo__mark" aria-hidden="true"><i /><i /><i /></span>Nhà Gỗ <em>Montessori</em></>;
  return (
    <main className="lp-k1">
      <DemoFx />
      <header className="lp-k1-nav">
        <a className="lp-k1-logo" href="#top">{logo}</a>
        <nav className="lp-k1-nav__links"><a href="#phuong-phap">Phương pháp</a><a href="#mot-ngay">Một ngày</a><a href="#hoc-phi">Học phí</a></nav>
        <a className="lp-k1-btn lp-k1-btn--sm" href="#tham-quan">Đặt lịch tham quan</a>
      </header>

      <section className="lp-k1-hero" id="top">
        <div className="lp-k1-wrap lp-k1-hero__grid">
          <div className="lp-k1-hero__copy">
            <p className="lp-k1-eyebrow">Trường mầm non Montessori · Thảo Điền</p>
            <h1>Để con lớn lên <em>theo nhịp</em> của chính mình.</h1>
            <p className="lp-k1-lead">Không gian gỗ mộc, ánh sáng tự nhiên và những học cụ được chọn kỹ — nơi bé 18 tháng đến 6 tuổi học cách tự lập, tập trung và tử tế.</p>
            <div className="lp-k1-row"><a className="lp-k1-btn" href="#tham-quan">Đặt lịch tham quan trường</a><a className="lp-k1-link" href="#mot-ngay">Xem một ngày của bé →</a></div>
            <ul className="lp-k1-proof">
              <li><b data-count="">140</b><span>bé đang theo học</span></li>
              <li><b>1:<em data-count="">8</em></b><span>tỉ lệ cô / trẻ</span></li>
              <li><b data-count="">12</b><span>năm theo phương pháp AMI</span></li>
            </ul>
          </div>
          <div className="lp-k1-toys" aria-hidden="true">
            <div className="lp-k1-sun" />
            <div className="lp-k1-arc">{Array.from({ length: 6 }).map((_, i) => <i key={i} />)}</div>
            <div className="lp-k1-tower">{Array.from({ length: 7 }).map((_, i) => <i key={i} />)}</div>
            <div className="lp-k1-beads"><i /><i /><i /><i /><i /></div>
            <div className="lp-k1-shelf" />
            <p className="lp-k1-tag">“Hãy giúp con tự làm điều đó.”<small>— Maria Montessori</small></p>
          </div>
        </div>
      </section>

      <section className="lp-k1-sec" id="phuong-phap">
        <div className="lp-k1-wrap">
          <div className="lp-k1-head" data-rv><p className="lp-k1-eyebrow">Vì sao ba mẹ chọn Nhà Gỗ</p><h2>Ba điều chúng tôi <em>không thoả hiệp</em></h2></div>
          <ol className="lp-k1-prin">
            {PRINCIPLES.map((x, i) => (
              <li key={i} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}><span className="lp-k1-prin__k">{x.k}</span><h3>{x.t}</h3><p>{x.d}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-k1-sec lp-k1-sec--cream" id="mot-ngay">
        <div className="lp-k1-wrap lp-k1-day">
          <div className="lp-k1-day__intro" data-rv>
            <p className="lp-k1-eyebrow">Một ngày ở Nhà Gỗ</p>
            <h2>Chậm rãi, <em>có trật tự</em>, đầy tò mò</h2>
            <p className="lp-k1-muted">Nhịp ngày ổn định giúp bé an tâm. Mỗi hoạt động đều có chỗ để bắt đầu và chỗ để kết thúc.</p>
          </div>
          <ol className="lp-k1-time">
            {DAY.map((x, i) => (
              <li key={i} data-rv style={{ ['--d' as string]: `${i * 80}ms` }}><time>{x.h}</time><div><h3>{x.t}</h3><p>{x.d}</p></div></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-k1-sec">
        <div className="lp-k1-wrap">
          <div className="lp-k1-head" data-rv><p className="lp-k1-eyebrow">Lớp học được chuẩn bị</p><h2>Năm góc học cụ, <em>một lớp học</em></h2></div>
          <ul className="lp-k1-areas">
            {AREAS.map((a, i) => (
              <li key={i} className={a.c} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}><span className="lp-k1-areas__ico" aria-hidden="true" /><h3>{a.t}</h3><p>{a.d}</p></li>
            ))}
          </ul>
          <div className="lp-k1-teach" data-rv>
            <div className="lp-k1-teach__badge" aria-hidden="true">AMI</div>
            <blockquote>“Việc của cô không phải là dạy thật nhiều, mà là nhìn thật kỹ — để biết khi nào nên lùi lại cho con tự làm.”</blockquote>
            <p><b>Cô Hoài An</b> · Hiệu trưởng, chứng chỉ AMI 3–6 tuổi (Bergamo, Ý) · 100% giáo viên có chứng chỉ Montessori quốc tế</p>
          </div>
        </div>
      </section>

      <section className="lp-k1-sec lp-k1-sec--sage" id="hoc-phi">
        <div className="lp-k1-wrap">
          <div className="lp-k1-head" data-rv><p className="lp-k1-eyebrow">Chương trình & học phí năm học 2026 – 2027</p><h2>Chọn lớp <em>vừa với con</em></h2></div>
          <div className="lp-k1-plans">
            {PLANS.map((p, i) => (
              <article key={i} className={`lp-k1-plan${p.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                {p.hot && <p className="lp-k1-plan__flag">Nhiều ba mẹ chọn</p>}
                <p className="lp-k1-plan__age">{p.a}</p>
                <h3>{p.n}</h3>
                <p className="lp-k1-plan__price"><b>{p.p}</b> / tháng</p>
                <ul>{p.f.map((f, j) => <li key={j}>{f}</li>)}</ul>
                <a className={`lp-k1-btn${p.hot ? '' : ' lp-k1-btn--line'}`} href="#tham-quan">Đặt lịch tham quan</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-k1-sec">
        <div className="lp-k1-wrap lp-k1-revs">
          <figure className="lp-k1-rev lp-k1-rev--big" data-rv>
            <blockquote>Sau ba tháng, con tự mặc áo, tự rót nước và kiên nhẫn hơn hẳn. Điều tôi quý nhất là cô luôn kể cho tôi nghe con đã “làm việc” say mê thế nào.</blockquote>
            <figcaption><b>Chị Minh Thư</b> · mẹ bé Gạo, 4 tuổi</figcaption>
          </figure>
          <figure className="lp-k1-rev" data-rv style={{ ['--d' as string]: '120ms' }}><blockquote>Lớp học yên tĩnh đến bất ngờ. Con về nhà còn đòi tự dọn bàn ăn.</blockquote><figcaption><b>Anh Quốc Bảo</b> · ba bé Bin</figcaption></figure>
          <figure className="lp-k1-rev" data-rv style={{ ['--d' as string]: '220ms' }}><blockquote>Nhật ký mỗi ngày rất chi tiết, mình hiểu con hơn rất nhiều.</blockquote><figcaption><b>Chị Thanh Vân</b> · mẹ bé Mây</figcaption></figure>
        </div>
      </section>

      <section className="lp-k1-sec lp-k1-sec--cream">
        <div className="lp-k1-wrap lp-k1-faq">
          <h2 data-rv>Ba mẹ <em>thường hỏi</em></h2>
          <div>{FAQ.map(([q, a], i) => <details key={i} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </div>
      </section>

      <section className="lp-k1-cta" id="tham-quan">
        <div className="lp-k1-wrap lp-k1-cta__grid">
          <div data-rv>
            <p className="lp-k1-eyebrow">Tham quan sáng thứ Bảy · 60 phút</p>
            <h2>Đến chơi cùng con <em>một buổi sáng</em></h2>
            <p className="lp-k1-muted">Ba mẹ xem lớp học thật, trò chuyện với hiệu trưởng; bé được thử học cụ cùng cô. Miễn phí, tối đa 6 gia đình mỗi buổi.</p>
            <p className="lp-k1-addr">24 Đường số 10, Thảo Điền, TP. Thủ Đức · 0909 000 000</p>
          </div>
          <DemoForm className="lp-k1-form" done="Cảm ơn ba mẹ! Đây là form minh hoạ — trên website thật, lịch hẹn sẽ về thẳng Zalo và email của nhà trường.">
            <input name="name" required placeholder="Tên phụ huynh" aria-label="Tên phụ huynh" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <div className="lp-k1-form__row">
              <select name="age" aria-label="Tuổi của bé" defaultValue="3"><option value="1">18 – 24 tháng</option><option value="2">2 – 3 tuổi</option><option value="3">3 – 4 tuổi</option><option value="4">4 – 6 tuổi</option></select>
              <input name="date" type="date" aria-label="Ngày muốn tham quan" />
            </div>
            <button className="lp-k1-btn" type="submit">Đặt lịch tham quan trường</button>
            <p className="lp-k1-form__note">Nhà trường gọi xác nhận trong vòng 2 giờ làm việc.</p>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-k1-foot"><span className="lp-k1-logo">{logo}</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-k1-sticky" href="#tham-quan">Đặt lịch tham quan →</a>
    </main>
  );
}
