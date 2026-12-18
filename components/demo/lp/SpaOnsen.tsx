/** Landing page "Yuzen Onsen Spa" — spa tắm khoáng kiểu Nhật: giấy washi, mực chàm, vòng enso (app/demo/lp/spa-onsen.css). */
import { DemoFx, DemoForm } from '../fx';

const VALUES = [
  ['静', 'Tĩnh', 'Mỗi phòng chỉ đón một khách. Không nhạc, chỉ tiếng nước và gió qua mành tre.'],
  ['湯', 'Khoáng', 'Nước khoáng nóng 41°C dẫn từ mạch ngầm, thay mới sau mỗi lượt tắm.'],
  ['手', 'Tay nghề', 'Kỹ thuật viên học shiatsu tại Kyoto, tối thiểu 6 năm kinh nghiệm.']
];
const RITUAL = [
  ['一', 'Kakeyu · dội nước', '10 phút', 'Dội nước ấm từ chân lên vai để cơ thể quen dần với nhiệt.'],
  ['二', 'Ngâm onsen', '25 phút', 'Bồn gỗ hinoki thơm nhẹ, muối khoáng và lá yuzu thả nổi.'],
  ['三', 'Shiatsu toàn thân', '60 phút', 'Ấn huyệt theo kinh lạc, giải phóng vai gáy và thắt lưng.'],
  ['四', 'Trà và tĩnh toạ', '20 phút', 'Matcha đánh tay, bánh wagashi và khoảng lặng bên vườn đá.']
];
const MENU = [
  ['Onsen riêng & shiatsu', '115 phút', '1.450K'],
  ['Mặt nạ đất sét Kyoto', '60 phút', '890K'],
  ['Đá nóng sông Kamo', '90 phút', '1.150K'],
  ['Gội đầu dưỡng sinh hinoki', '45 phút', '520K'],
  ['Ngâm chân muối biển Okinawa', '30 phút', '320K']
];
const PLANS = [
  { n: 'Ichi', s: 'Một lần', p: '1.450K', f: ['Trọn nghi thức 4 bước', 'Trà matcha & wagashi', 'Áo yukata dùng một lần'] },
  { n: 'San', s: 'Ba lần', p: '3.690K', hot: true, f: ['3 nghi thức, dùng trong 60 ngày', 'Tặng 1 gội đầu hinoki', 'Tặng 1 người đi kèm lần đầu', 'Đổi lịch không mất phí'] },
  { n: 'Roku', s: 'Sáu lần', p: '6.900K', f: ['6 nghi thức trong 120 ngày', 'Phòng riêng có vườn đá', 'Ưu tiên khung giờ cuối tuần'] }
];
const FAQ = [
  ['Lần đầu tắm onsen tôi cần chuẩn bị gì?', 'Không cần gì cả. Spa có yukata, khăn, dép và đồ dùng cá nhân. Bạn nên ăn nhẹ trước 1 giờ.'],
  ['Phòng tắm có riêng tư không?', 'Mỗi khách hoặc mỗi cặp dùng một phòng riêng có khoá, không dùng bồn chung.'],
  ['Phụ nữ mang thai có dùng được không?', 'Chúng tôi có liệu trình nước ấm 37°C và massage nhẹ dành riêng, vui lòng báo trước khi đặt.']
];

function Enso({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 400 400" aria-hidden="true">
      <defs>
        <filter id="lp-s1-brush" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035 .5" numOctaves="3" seed="4" /><feDisplacementMap in="SourceGraphic" scale="14" /></filter>
      </defs>
      <g filter="url(#lp-s1-brush)">
        <path d="M318 112 C 372 180 352 290 262 334 C 170 378 68 330 52 236 C 36 142 112 62 210 58 C 262 56 300 76 322 104" fill="none" stroke="currentColor" strokeWidth="30" strokeLinecap="round" opacity=".92" />
        <path d="M70 250 C 90 320 170 360 250 340" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" opacity=".35" />
        <path d="M300 92 C 312 102 322 114 330 128" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" opacity=".5" />
      </g>
    </svg>
  );
}

export function SpaOnsenDemo() {
  return (
    <main className="lp-s1">
      <DemoFx />
      <header className="lp-s1-nav">
        <a className="lp-s1-logo" href="#top"><i aria-hidden="true">湯</i>Yuzen<small>onsen spa</small></a>
        <a className="lp-s1-btn lp-s1-btn--sm" href="#dat-lich">Đặt liệu trình</a>
      </header>

      <section className="lp-s1-hero" id="top">
        <p className="lp-s1-vert lp-s1-vert--l" aria-hidden="true">静けさの湯 · khoảng lặng của nước</p>
        <div className="lp-s1-hero__art" aria-hidden="true">
          <Enso className="lp-s1-enso" />
          <span className="lp-s1-sun" />
          <span className="lp-s1-steam"><i /><i /><i /></span>
        </div>
        <div className="lp-s1-hero__copy">
          <p className="lp-s1-kick" data-rv>Onsen riêng · Shiatsu · Trà đạo</p>
          <h1 data-rv style={{ ['--d' as string]: '120ms' }}>Hai giờ để<br /><em>trở về tĩnh lặng</em></h1>
          <p className="lp-s1-lead" data-rv style={{ ['--d' as string]: '220ms' }}>Nghi thức tắm khoáng kiểu Nhật trong phòng riêng giữa lòng thành phố. Lần đầu trải nghiệm chỉ <b>1.150K</b> thay vì 1.450K.</p>
          <div className="lp-s1-row" data-rv style={{ ['--d' as string]: '320ms' }}>
            <a className="lp-s1-btn" href="#dat-lich">Đặt liệu trình đầu tiên</a>
            <a className="lp-s1-link" href="#nghi-thuc">Xem nghi thức 4 bước</a>
          </div>
        </div>
        <ul className="lp-s1-proof">
          <li><b data-count="">4,9</b><small>điểm Google · 1.200 đánh giá</small></li>
          <li><b data-count="">41</b><small>°C nước khoáng tự nhiên</small></li>
          <li><b data-count="">8</b><small>phòng onsen riêng biệt</small></li>
        </ul>
      </section>

      <section className="lp-s1-values">
        {VALUES.map(([k, t, d], i) => (
          <article key={t} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}>
            <span className="lp-s1-seal" aria-hidden="true">{k}</span>
            <h3>{t}</h3>
            <p>{d}</p>
          </article>
        ))}
      </section>

      <section className="lp-s1-ritual" id="nghi-thuc">
        <div className="lp-s1-ritual__head" data-rv>
          <p className="lp-s1-vert" aria-hidden="true">四つの儀式</p>
          <div><p className="lp-s1-kick">Nghi thức</p><h2>Bốn bước,<br />một nhịp thở chậm</h2></div>
        </div>
        <ol className="lp-s1-steps">
          {RITUAL.map(([k, t, m, d], i) => (
            <li key={t} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
              <span className="lp-s1-steps__k" aria-hidden="true">{k}</span>
              <div><h3>{t}<small>{m}</small></h3><p>{d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="lp-s1-menu">
        <div className="lp-s1-menu__card" data-rv>
          <p className="lp-s1-kick">Thực đơn liệu trình</p>
          <h2>Chọn theo cơ thể hôm nay</h2>
          <ul>{MENU.map(([n, m, p]) => <li key={n}><span className="lp-s1-menu__n">{n}</span><span className="lp-s1-menu__dot" /><span className="lp-s1-menu__m">{m}</span><b>{p}</b></li>)}</ul>
        </div>
      </section>

      <section className="lp-s1-plans">
        <h2 data-rv>Gói liệu trình</h2>
        <div className="lp-s1-plans__grid">
          {PLANS.map((p, i) => (
            <article key={p.n} className={`lp-s1-plan${p.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 120}ms` }}>
              {p.hot && <p className="lp-s1-plan__flag">Được chọn nhiều nhất</p>}
              <p className="lp-s1-plan__n">{p.n}</p>
              <h3>{p.s}</h3>
              <p className="lp-s1-plan__p">{p.p}</p>
              <ul>{p.f.map(f => <li key={f}>{f}</li>)}</ul>
              <a className={`lp-s1-btn${p.hot ? '' : ' lp-s1-btn--line'}`} href="#dat-lich">Chọn gói {p.n}</a>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-s1-quote" data-rv>
        <Enso className="lp-s1-quote__enso" />
        <blockquote>“Lần đầu tiên sau nhiều tháng tôi ngủ được tám tiếng. Căn phòng yên đến mức nghe rõ tiếng nước nhỏ giọt từ ống tre.”</blockquote>
        <p>Chị Ngọc Diệp · Kiến trúc sư, khách hàng gói San</p>
      </section>

      <section className="lp-s1-faq">
        <h2 data-rv>Câu hỏi thường gặp</h2>
        <div>{FAQ.map(([q, a]) => <details key={q} data-rv><summary>{q}</summary><p>{a}</p></details>)}</div>
      </section>

      <section className="lp-s1-book" id="dat-lich">
        <div className="lp-s1-book__copy" data-rv>
          <p className="lp-s1-kick">Đặt lịch</p>
          <h2>Giữ một khoảng lặng cho riêng bạn</h2>
          <p>Lễ tân gọi xác nhận trong 15 phút. Ưu đãi 1.150K cho lần đầu áp dụng đến hết tháng này.</p>
          <p className="lp-s1-book__addr">27 Nguyễn Du, Quận 1 · 9:00 – 22:00 mỗi ngày</p>
        </div>
        <DemoForm className="lp-s1-form" done="Đã nhận lịch hẹn. Đây là form minh hoạ — trên website thật, yêu cầu sẽ về thẳng Zalo và email của spa.">
          <label>Họ và tên<input name="name" required placeholder="Nguyễn Thị An" /></label>
          <label>Số điện thoại<input name="phone" required inputMode="tel" placeholder="09xx xxx xxx" /></label>
          <label>Liệu trình<select name="plan" defaultValue="San">{PLANS.map(p => <option key={p.n} value={p.n}>{p.n} · {p.s} · {p.p}</option>)}</select></label>
          <label>Ngày mong muốn<input name="date" type="date" required /></label>
          <button className="lp-s1-btn" type="submit">Gửi yêu cầu đặt lịch</button>
        </DemoForm>
      </section>

      <footer className="lp-s1-foot"><span className="lp-s1-logo"><i aria-hidden="true">湯</i>Yuzen</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-s1-sticky" href="#dat-lich">Đặt liệu trình · 1.150K</a>
    </main>
  );
}
