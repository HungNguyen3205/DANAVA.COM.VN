/** Landing page "Maison Aurelia" — spa hội viên sang trọng kiểu Art Deco: đen tuyền, vàng sâm panh, quạt hình học (app/demo/lp/spa-gold-deco.css). */
import { Countdown, DemoFx, DemoForm } from '../fx';

const PRIVS = [
  ['I', 'Phòng VIP riêng', 'Lối vào riêng, phòng thay đồ riêng, không chạm mặt khách khác.'],
  ['II', 'Quản gia sắc đẹp', 'Một chuyên viên theo dõi da và cơ thể bạn suốt thời hạn thẻ.'],
  ['III', 'Đặt lịch ưu tiên', 'Giữ giờ đẹp cuối tuần, đổi lịch trước 2 giờ không mất buổi.'],
  ['IV', 'Champagne & trà chiều', 'Phòng chờ lounge với champagne, macaron và trà Mariage Frères.']
];
const TIERS = [
  { n: 'Ivory', p: '25', u: 'triệu / năm', f: ['24 buổi trị liệu tuỳ chọn', 'Giảm 10% sản phẩm', 'Phòng chờ lounge', '2 thẻ khách mời'] },
  { n: 'Gold', p: '48', u: 'triệu / năm', hot: true, f: ['52 buổi — mỗi tuần một lần', 'Quản gia sắc đẹp riêng', 'Phòng VIP & lối vào riêng', 'Giảm 20% sản phẩm', '6 thẻ khách mời'] },
  { n: 'Onyx', p: '96', u: 'triệu / năm', f: ['Không giới hạn buổi', 'Trị liệu tại nhà 12 lần', 'Chuyên gia da liễu tư vấn', 'Quà sinh nhật trị giá 5 triệu'] }
];
const MENU = [
  ['Massage đá vàng 24K', '90 phút'], ['Tẩy tế bào chết ngọc trai', '60 phút'], ['Ủ trứng cá muối trẻ hoá', '75 phút'],
  ['Liệu trình nâng cơ Hollywood', '90 phút'], ['Tắm sữa dê & hoa hồng', '60 phút'], ['Phục hồi tóc bằng keratin vàng', '60 phút']
];
const FAQ = [
  ['Thẻ hội viên có chuyển nhượng được không?', 'Được, một lần miễn phí trong thời hạn thẻ cho người thân hoặc bạn bè.'],
  ['Có thể trả góp phí hội viên?', 'Có. Trả góp 0% qua thẻ tín dụng 6 hoặc 12 tháng tại 24 ngân hàng.'],
  ['Nếu tôi không hài lòng sau buổi đầu?', 'Hoàn 100% phí hội viên trong 7 ngày đầu tiên, không cần giải thích.']
];

function Fan({ className }: { className?: string }) {
  // Quạt Art Deco: các tia xoè từ đáy + các cung đồng tâm
  const rays = Array.from({ length: 19 }, (_, i) => -90 + i * 10);
  return (
    <svg className={className} viewBox="0 0 600 320" aria-hidden="true">
      {rays.map(a => <line key={a} x1="300" y1="310" x2={300 + 300 * Math.sin((a * Math.PI) / 180)} y2={310 - 300 * Math.cos((a * Math.PI) / 180)} stroke="currentColor" strokeWidth="1" />)}
      {[80, 140, 200, 260].map(r => <path key={r} d={`M${300 - r} 310 A ${r} ${r} 0 0 1 ${300 + r} 310`} fill="none" stroke="currentColor" strokeWidth={r === 80 ? 2.5 : 1} />)}
      <path d="M240 310 A 60 60 0 0 1 360 310Z" fill="currentColor" />
    </svg>
  );
}
function Diamond() {
  return <svg className="lp-s3-dia" viewBox="0 0 40 20" aria-hidden="true"><path d="M0 10h14M26 10h14M20 2l8 8-8 8-8-8z" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>;
}

export function SpaGoldDecoDemo() {
  return (
    <main className="lp-s3">
      <DemoFx />
      <header className="lp-s3-nav">
        <span className="lp-s3-nav__l">Quận 1 · TP.HCM</span>
        <a className="lp-s3-logo" href="#top"><small>Maison</small>Aurelia</a>
        <a className="lp-s3-btn lp-s3-btn--sm" href="#dang-ky">Đăng ký hội viên</a>
      </header>

      <section className="lp-s3-hero" id="top">
        <div className="lp-s3-frame">
          <Fan className="lp-s3-fan" />
          <p className="lp-s3-kick" data-rv>Câu lạc bộ spa hội viên · Est. 2016</p>
          <h1 data-rv style={{ ['--d' as string]: '120ms' }}>Nơi vẻ đẹp<br /><em>là một đặc quyền</em></h1>
          <Diamond />
          <p className="lp-s3-lead" data-rv style={{ ['--d' as string]: '220ms' }}>Chỉ 300 thẻ hội viên mỗi năm. Phòng VIP riêng, quản gia sắc đẹp và liệu trình vàng 24K — dành cho người xem chăm sóc bản thân là nghi lễ.</p>
          <div className="lp-s3-row" data-rv style={{ ['--d' as string]: '320ms' }}>
            <a className="lp-s3-btn" href="#dang-ky">Đăng ký thẻ hội viên</a>
            <a className="lp-s3-btn lp-s3-btn--line" href="#hang-the">Xem hạng thẻ</a>
          </div>
          <ul className="lp-s3-stats">
            <li><b data-count="">300</b><small>thẻ mỗi năm</small></li>
            <li><b data-count="">47</b><small>thẻ còn lại</small></li>
            <li><b data-count="">10</b><small>năm phục vụ</small></li>
          </ul>
        </div>
      </section>

      <section className="lp-s3-privs">
        <h2 data-rv>Bốn đặc quyền</h2>
        <div className="lp-s3-privs__grid">
          {PRIVS.map(([k, t, d], i) => (
            <article key={k} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}><span className="lp-s3-privs__k">{k}</span><h3>{t}</h3><p>{d}</p></article>
          ))}
          <div className="lp-s3-medal" aria-hidden="true"><b>A</b></div>
        </div>
      </section>

      <section className="lp-s3-tiers" id="hang-the">
        <p className="lp-s3-kick" data-rv>Hạng thẻ</p>
        <h2 data-rv>Chọn hạng thẻ của bạn</h2>
        <div className="lp-s3-offer" data-rv><p>Ưu đãi thành viên sáng lập — tặng 3 tháng — còn</p><Countdown days={5} className="lp-s3-count" labels={['Ngày', 'Giờ', 'Phút', 'Giây']} /></div>
        <div className="lp-s3-tiers__grid">
          {TIERS.map((t, i) => (
            <article key={t.n} className={`lp-s3-tier${t.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}>
              {t.hot && <p className="lp-s3-tier__flag">Được chọn nhiều nhất</p>}
              <h3>{t.n}</h3>
              <p className="lp-s3-tier__p"><b>{t.p}</b><small>{t.u}</small></p>
              <Diamond />
              <ul>{t.f.map(f => <li key={f}>{f}</li>)}</ul>
              <a className={`lp-s3-btn${t.hot ? '' : ' lp-s3-btn--line'}`} href="#dang-ky">Chọn thẻ {t.n}</a>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-s3-menu">
        <div className="lp-s3-menu__in" data-rv>
          <h2>Liệu trình dành riêng hội viên</h2>
          <ul>{MENU.map(([n, m]) => <li key={n}><span className="lp-s3-menu__n">{n}</span><span className="lp-s3-menu__m">{m}</span></li>)}</ul>
        </div>
      </section>

      <section className="lp-s3-quote" data-rv>
        <p className="lp-s3-quote__mark" aria-hidden="true">“</p>
        <blockquote>Tôi đã thử nhiều spa ở Singapore và Paris. Aurelia là nơi duy nhất nhớ tôi thích nước ấm 38 độ và trà hoa cúc không đường.</blockquote>
        <p className="lp-s3-quote__who">Bà Minh Châu — Hội viên Onyx từ 2019</p>
      </section>

      <section className="lp-s3-faq">
        <h2 data-rv>Cam kết & giải đáp</h2>
        <div>{FAQ.map(([q, a]) => <details key={q} data-rv><summary>{q}</summary><p>{a}</p></details>)}</div>
      </section>

      <section className="lp-s3-book" id="dang-ky">
        <div className="lp-s3-book__box" data-rv>
          <p className="lp-s3-kick">Đăng ký</p>
          <h2>Giữ một suất hội viên</h2>
          <p className="lp-s3-book__lead">Chuyên viên sẽ gọi để hẹn buổi tham quan riêng và một liệu trình trải nghiệm miễn phí.</p>
          <DemoForm className="lp-s3-form" done="Cảm ơn quý khách. Đây là form minh hoạ — trên website thật, yêu cầu sẽ về thẳng Zalo và email của spa.">
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <select name="tier" defaultValue="Gold" aria-label="Hạng thẻ quan tâm">{TIERS.map(t => <option key={t.n} value={t.n}>Hạng {t.n} · {t.p} triệu/năm</option>)}</select>
            <input name="date" type="date" aria-label="Ngày tham quan" />
            <button className="lp-s3-btn" type="submit">Đăng ký thẻ hội viên</button>
          </DemoForm>
        </div>
      </section>

      <footer className="lp-s3-foot"><span className="lp-s3-logo"><small>Maison</small>Aurelia</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-s3-sticky" href="#dang-ky">Đăng ký thẻ hội viên</a>
    </main>
  );
}
