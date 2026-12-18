/** Landing page "Neon Pulse 24/7" — phòng gym mở xuyên đêm, phong cách synthwave neon (app/demo/lp/gym-neon-pulse.css). */
import { Countdown, DemoFx, DemoForm } from '../fx';

const NIGHT = [
  { h: '22:00', t: 'Giờ cao điểm thứ hai', d: 'Dân văn phòng tan ca muộn. Đủ máy, không xếp hàng.' },
  { h: '00:00', t: 'Midnight Ride', d: 'Lớp đạp xe trong bóng tối, đèn neon nháy theo nhạc synthwave.' },
  { h: '02:00', t: 'Giờ yên tĩnh', d: 'Cả phòng gần như của riêng bạn. Nhạc lo-fi, đèn dịu.' },
  { h: '04:00', t: 'Ca tập của người chạy sớm', d: 'Bác sĩ, tiếp viên, tài xế — tập xong kịp vào ca.' },
  { h: '05:30', t: 'Bình minh trên sân thượng', d: 'Giãn cơ và hít thở cùng HLV khi mặt trời lên.' }
];
const PERKS = [
  { t: 'Vào cửa bằng khuôn mặt', d: 'Không thẻ, không chìa khoá. Camera nhận diện mở cổng trong 0,3 giây.', big: true },
  { t: 'Bảo vệ & camera 24/7', d: 'Luôn có nhân viên trực, nút gọi khẩn cấp ở mọi khu.' },
  { t: 'Bãi xe miễn phí', d: 'Hầm xe có đèn, gửi xe máy và ô tô không tính phí.' },
  { t: 'Phòng tắm nước nóng', d: 'Khăn sạch, máy sấy, tủ khoá thông minh.' },
  { t: 'Quầy shake tự động', d: 'Whey, điện giải, cà phê đen — quét QR là có.' },
  { t: 'App đặt máy', d: 'Xem phòng đang đông hay vắng theo thời gian thực trước khi đến.', big: true }
];
const PLANS = [
  { n: 'Thẻ ngày', h: '05:00 – 17:00', p: '399K', f: ['Toàn bộ khu máy & tạ', 'Lớp nhóm buổi sáng', 'Tủ đồ theo lượt'] },
  { n: 'Thẻ đêm', h: '17:00 – 05:00', p: '449K', was: '749K', hot: true, f: ['Mọi khu tập, mọi lớp đêm', 'Midnight Ride không giới hạn', '1 buổi PT định hướng', 'Shake miễn phí mỗi thứ Sáu'] },
  { n: 'Thẻ 24/7', h: 'Không giới hạn', p: '690K', f: ['Vào bất cứ lúc nào', 'Mang 1 bạn tập miễn phí/tháng', 'Tủ đồ riêng cố định'] }
];
const CHATS = [
  { t: '01:42', q: 'Làm ca tối xong 11h đêm, trước đây chẳng có chỗ nào để tập. Giờ tuần nào cũng 4 buổi.', n: 'Duy · kỹ sư vận hành' },
  { t: '03:15', q: 'Phòng vắng, sạch, nhạc hay. Cảm giác như đang ở trong một bộ phim cyberpunk vậy.', n: 'Mai Anh · designer' },
  { t: '04:50', q: 'Mình là tiếp viên, giờ giấc thất thường. Thẻ 24/7 là thứ đáng tiền nhất mình mua năm nay.', n: 'Ngọc · tiếp viên hàng không' }
];
const FAQ = [
  { q: 'Tập một mình lúc 3 giờ sáng có an toàn không?', a: 'Phòng luôn có bảo vệ trực, camera phủ mọi khu và nút khẩn cấp ở từng dãy máy. Nữ hội viên có khu tập riêng.' },
  { q: 'Có HLV vào ban đêm không?', a: 'HLV trực tới 01:00 và từ 04:30. Ngoài giờ này, bạn có thể đặt PT riêng qua app.' },
  { q: 'Ưu đãi Thẻ đêm áp dụng đến khi nào?', a: 'Giá 449K/tháng giữ nguyên trọn 12 tháng nếu bạn đăng ký trước khi đồng hồ đếm ngược về 0.' }
];

export function GymNeonPulseDemo() {
  const logo = <><i aria-hidden="true" />NEON<b>PULSE</b></>;
  return (
    <main className="lp-g2">
      <DemoFx />
      <header className="lp-g2-nav">
        <a className="lp-g2-logo" href="#top">{logo}</a>
        <p className="lp-g2-live"><i aria-hidden="true" />Đang mở · 38 người đang tập</p>
        <a className="lp-g2-btn lp-g2-btn--sm" href="#dang-ky">Thẻ đêm</a>
      </header>

      <section className="lp-g2-hero" id="top">
        <div className="lp-g2-sky" aria-hidden="true"><span className="lp-g2-sun" /><span className="lp-g2-city" /><span className="lp-g2-grid" /></div>
        <div className="lp-g2-wrap lp-g2-hero__in">
          <p className="lp-g2-kicker">Mở cửa 24/7 · 365 ngày · Thủ Đức</p>
          <h1><span className="lp-g2-glitch" data-text="TẬP KHI">TẬP KHI</span><br />thành phố ngủ</h1>
          <p className="lp-g2-lead">Phòng gym không bao giờ tắt đèn. Máy móc mới, nhạc synthwave, lớp đạp xe lúc nửa đêm — dành cho những người sống theo nhịp riêng.</p>
          <div className="lp-g2-offer">
            <p>Thẻ đêm <b>−40%</b> · ưu đãi kết thúc sau</p>
            <Countdown days={2} className="lp-g2-count" />
          </div>
          <a className="lp-g2-btn" href="#dang-ky">Đăng ký thẻ đêm 449K</a>
        </div>
      </section>

      <ul className="lp-g2-wrap lp-g2-stats">
        <li data-rv><b>24/7</b><span>không ngày nghỉ, kể cả Tết</span></li>
        <li data-rv style={{ ['--d' as string]: '100ms' }}><b data-count="">180</b><span>máy tập thế hệ mới</span></li>
        <li data-rv style={{ ['--d' as string]: '200ms' }}><b data-count="">3.600</b><span>hội viên cú đêm</span></li>
        <li data-rv style={{ ['--d' as string]: '300ms' }}><b data-count="">0</b><span>phút chờ máy sau 22:00</span></li>
      </ul>

      <section className="lp-g2-sec">
        <div className="lp-g2-wrap">
          <p className="lp-g2-kicker" data-rv>Một đêm ở Neon Pulse</p>
          <h2 data-rv>Từ 22:00 đến <em>bình minh</em></h2>
          <ol className="lp-g2-night">
            {NIGHT.map((x, i) => (
              <li key={i} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}><time>{x.h}</time><h3>{x.t}</h3><p>{x.d}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-g2-sec lp-g2-sec--alt">
        <div className="lp-g2-wrap">
          <h2 className="lp-g2-center" data-rv>Được thiết kế cho <em>cú đêm</em></h2>
          <div className="lp-g2-bento">
            {PERKS.map((p, i) => (
              <article key={i} className={p.big ? 'is-big' : undefined} data-rv style={{ ['--d' as string]: `${i * 80}ms` }}><span>0{i + 1}</span><h3>{p.t}</h3><p>{p.d}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-g2-sec">
        <div className="lp-g2-wrap">
          <p className="lp-g2-kicker lp-g2-center" data-rv>Chọn khung giờ của bạn</p>
          <h2 className="lp-g2-center" data-rv>Bảng giá thẻ</h2>
          <div className="lp-g2-plans">
            {PLANS.map((p, i) => (
              <article key={i} className={`lp-g2-plan${p.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                {p.hot && <p className="lp-g2-plan__flag">Ưu đãi −40%</p>}
                <h3>{p.n}</h3>
                <p className="lp-g2-plan__h">{p.h}</p>
                <p className="lp-g2-plan__p"><b>{p.p}</b>/tháng {p.was && <s>{p.was}</s>}</p>
                <ul>{p.f.map((f, j) => <li key={j}>{f}</li>)}</ul>
                <a className={`lp-g2-btn${p.hot ? '' : ' lp-g2-btn--ghost'}`} href="#dang-ky">Chọn {p.n.toLowerCase()}</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-g2-sec lp-g2-sec--alt">
        <div className="lp-g2-wrap lp-g2-talk">
          <div data-rv><p className="lp-g2-kicker">Tin nhắn lúc nửa đêm</p><h2>Hội viên nói gì khi <em>đã khuya</em></h2></div>
          <div className="lp-g2-chats">
            {CHATS.map((c, i) => (
              <figure key={i} data-rv style={{ ['--d' as string]: `${i * 140}ms` }}><blockquote>{c.q}</blockquote><figcaption>{c.n} <time>{c.t}</time></figcaption></figure>
            ))}
          </div>
        </div>
        <div className="lp-g2-wrap lp-g2-faq">
          {FAQ.map((f, i) => <details key={i} data-rv><summary>{f.q}</summary><p>{f.a}</p></details>)}
        </div>
      </section>

      <section className="lp-g2-final" id="dang-ky">
        <div className="lp-g2-wrap lp-g2-screen" data-rv>
          <div className="lp-g2-screen__copy">
            <p className="lp-g2-kicker">PLAYER 1 · READY?</p>
            <h2>Nhận thẻ đêm <em>449K</em></h2>
            <p>Điền thông tin, tư vấn viên gọi lại trong 15 phút (kể cả lúc 2 giờ sáng). Tập thử 1 đêm miễn phí trước khi thanh toán.</p>
          </div>
          <DemoForm className="lp-g2-form" done="Đã nhận đăng ký thẻ đêm! Đây là form minh hoạ — trên website thật, thông tin sẽ về thẳng Zalo và email của phòng gym.">
            <input name="name" required placeholder="Họ và tên" aria-label="Họ và tên" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <select name="time" aria-label="Khung giờ hay tập" defaultValue=""><option value="" disabled>Bạn hay tập lúc nào?</option><option>17:00 – 22:00</option><option>22:00 – 02:00</option><option>02:00 – 05:00</option></select>
            <button className="lp-g2-btn" type="submit">Đăng ký thẻ đêm ▶</button>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-g2-foot"><span className="lp-g2-logo">{logo}</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-g2-sticky" href="#dang-ky">Đăng ký thẻ đêm −40%</a>
    </main>
  );
}
