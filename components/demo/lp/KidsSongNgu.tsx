/** Mẫu landing page "Sunny Bee" — mầm non song ngữ Việt – Anh: xanh hoàng gia, vàng nắng, bong bóng hội thoại (app/demo/lp/kids-song-ngu.css). */
import { Countdown, DemoFx, DemoForm } from '../fx';

const CHAT = [
  { who: 'is-t', l: 'Teacher Emma', m: 'Good morning! What colour is the sky today?' },
  { who: 'is-k', l: 'Bé Bơ, 4 tuổi', m: 'Blue! Xanh dương ạ!' },
  { who: 'is-v', l: 'Cô Thảo', m: 'Giỏi quá! Mình cùng vẽ bầu trời nhé?' },
  { who: 'is-k', l: 'Bé Bơ', m: 'Yes! Con vẽ mặt trời nữa — the sun! ☀️' }
];
const COMPARE = [
  ['Thời lượng tiếng Anh', '2 – 3 tiết / tuần', '50% thời gian mỗi ngày'],
  ['Giáo viên', 'Giáo viên dạy tiếng Anh theo giờ', 'Giáo viên bản ngữ chủ nhiệm cùng cô Việt'],
  ['Cách học', 'Học từ vựng, tô chữ', 'Học Toán, Khoa học, Nghệ thuật bằng tiếng Anh'],
  ['Tiếng Việt', 'Ít chú trọng', 'Chương trình Bộ GD&ĐT đầy đủ'],
  ['Đánh giá', 'Bài kiểm tra cuối kỳ', 'Hồ sơ phát triển & video tiến bộ mỗi tháng']
];
const TEACHERS = [
  { n: 'Ms. Emma Clarke', r: 'Giáo viên chủ nhiệm', b: 'Anh Quốc · PGCE Early Years · 8 năm', i: 'EC', c: 'is-b' },
  { n: 'Cô Lê Phương Thảo', r: 'Giáo viên chủ nhiệm', b: 'ĐH Sư phạm TP.HCM · 10 năm', i: 'PT', c: 'is-y' },
  { n: 'Mr. Daniel Brooks', r: 'Phonics & Âm nhạc', b: 'Canada · TESOL · 6 năm', i: 'DB', c: 'is-c' }
];
const PLANS = [
  { n: 'Toddler', vn: 'Nhà trẻ song ngữ', a: '18 – 36 tháng', p: '8.500.000đ', f: ['Tiếng Anh qua bài hát, vận động', '1 cô bản ngữ + 2 cô Việt', 'Lớp 12 bé'] },
  { n: 'Kindy', vn: 'Mẫu giáo song ngữ', a: '3 – 5 tuổi', p: '9.800.000đ', hot: true, f: ['50% Anh – 50% Việt mỗi ngày', 'Cambridge Early Years', 'Phonics từ 4 tuổi', 'Báo cáo song ngữ hàng tháng'] },
  { n: 'Pre-K', vn: 'Chuẩn bị vào lớp 1', a: '5 – 6 tuổi', p: '10.500.000đ', f: ['Đọc – viết tiếng Việt & tiếng Anh', 'Luyện thi Cambridge Pre A1 Starters', 'Kỹ năng thuyết trình'] }
];
const FAQ = [
  ['Học hai ngôn ngữ cùng lúc có làm bé bị “loạn” không?', 'Nghiên cứu cho thấy trẻ 2–6 tuổi tiếp thu song ngữ tự nhiên nhất. Mỗi giáo viên chỉ nói một ngôn ngữ, giúp bé phân biệt rõ ràng.'],
  ['Ba mẹ không giỏi tiếng Anh thì có kèm con được không?', 'Được. Mỗi tuần trường gửi bài hát, truyện tranh có phụ đề và hướng dẫn chơi cùng con bằng tiếng Việt.'],
  ['Giáo viên nước ngoài có bằng cấp gì?', '100% có bằng sư phạm hoặc chứng chỉ TESOL/CELTA, lý lịch tư pháp rõ ràng và giấy phép lao động hợp lệ.'],
  ['Bé chưa biết tiếng Anh có vào được lớp Kindy?', 'Được. Hai tuần đầu bé có cô trợ giảng kèm riêng, đa số các bé hoà nhập sau khoảng 1 tháng.']
];

export function KidsSongNguDemo() {
  const logo = <><span className="lp-k3-logo__bee" aria-hidden="true"><i /></span>Sunny <b>Bee</b></>;
  return (
    <main className="lp-k3">
      <DemoFx />
      <header className="lp-k3-nav">
        <a className="lp-k3-logo" href="#top">{logo}</a>
        <nav className="lp-k3-nav__links"><a href="#chuong-trinh">Chương trình</a><a href="#giao-vien">Giáo viên</a><a href="#hoc-phi">Học phí</a></nav>
        <a className="lp-k3-btn lp-k3-btn--sm" href="#tu-van">Nhận tư vấn</a>
      </header>

      <section className="lp-k3-hero" id="top">
        <div className="lp-k3-wrap lp-k3-hero__grid">
          <div>
            <p className="lp-k3-pill"><span lang="en">Hello!</span> · Xin chào! · Mầm non song ngữ Quận 7</p>
            <h1>Con lớn lên với <mark>hai ngôn ngữ</mark>, một trái tim Việt.</h1>
            <p className="lp-k3-lead">Buổi sáng học cùng cô Việt theo chương trình Bộ GD&ĐT, buổi chiều “sống” trong tiếng Anh với giáo viên bản ngữ. Song ngữ tự nhiên như tiếng mẹ đẻ.</p>
            <div className="lp-k3-row"><a className="lp-k3-btn" href="#tu-van">Nhận tư vấn tuyển sinh</a><a className="lp-k3-link" href="#chuong-trinh">Xem chương trình học</a></div>
          </div>
          <div className="lp-k3-chat" aria-label="Một đoạn hội thoại trong lớp">
            <div className="lp-k3-chat__badge" aria-hidden="true"><b>50/50</b><span>Việt · English</span></div>
            {CHAT.map((c, i) => <div key={i} className={`lp-k3-bub ${c.who}`}><small>{c.l}</small><p>{c.m}</p></div>)}
          </div>
        </div>
        <ul className="lp-k3-stats lp-k3-wrap">
          <li><b data-count="">320</b><span>bé đang theo học</span></li>
          <li><b>1:<em data-count="">6</em></b><span>tỉ lệ cô / trẻ</span></li>
          <li><b data-count="">14</b><span>giáo viên bản ngữ</span></li>
          <li><b data-count="">96%</b><span>bé đạt Cambridge Starters</span></li>
        </ul>
      </section>

      <section className="lp-k3-sec" id="chuong-trinh">
        <div className="lp-k3-wrap">
          <div className="lp-k3-head" data-rv><p className="lp-k3-kick">Song ngữ thật sự là gì?</p><h2>Không phải “học thêm tiếng Anh” — mà là <mark>sống</mark> trong hai ngôn ngữ</h2></div>
          <div className="lp-k3-table" data-rv role="table">
            <div className="lp-k3-table__row is-head" role="row"><span role="columnheader" /><span role="columnheader">Lớp tiếng Anh thông thường</span><span role="columnheader">Song ngữ tại Sunny Bee</span></div>
            {COMPARE.map((r, i) => <div key={i} className="lp-k3-table__row" role="row"><b role="rowheader">{r[0]}</b><span role="cell" className="is-no">{r[1]}</span><span role="cell" className="is-yes">{r[2]}</span></div>)}
          </div>
        </div>
      </section>

      <section className="lp-k3-sec lp-k3-sec--soft">
        <div className="lp-k3-wrap">
          <div className="lp-k3-head lp-k3-head--c" data-rv><p className="lp-k3-kick">Một ngày · A day at Sunny Bee</p><h2>Sáng tiếng Việt, chiều tiếng Anh</h2></div>
          <div className="lp-k3-halves">
            <article className="lp-k3-half is-vn" data-rv><p className="lp-k3-half__tag">Buổi sáng · 7:30 – 11:00</p><h3>Xin chào!</h3><ul><li>Chương trình mầm non Bộ GD&ĐT</li><li>Toán tư duy, làm quen chữ cái</li><li>Đồng dao, ca dao, truyện cổ tích</li><li>Vận động, kỹ năng tự phục vụ</li></ul></article>
            <div className="lp-k3-halves__mid" aria-hidden="true"><span>Ăn trưa<br />& ngủ trưa</span></div>
            <article className="lp-k3-half is-en" data-rv style={{ ['--d' as string]: '140ms' }}><p className="lp-k3-half__tag">Buổi chiều · 14:00 – 16:30</p><h3 lang="en">Hello!</h3><ul><li>Cambridge Early Years Framework</li><li>Phonics, storytelling, show &amp; tell</li><li>Science &amp; Art bằng tiếng Anh</li><li>Drama và hát tiếng Anh mỗi ngày</li></ul></article>
          </div>
        </div>
      </section>

      <section className="lp-k3-sec" id="giao-vien">
        <div className="lp-k3-wrap">
          <div className="lp-k3-head" data-rv><p className="lp-k3-kick">Đội ngũ giáo viên</p><h2>Mỗi lớp một cặp cô Việt – cô bản ngữ</h2></div>
          <div className="lp-k3-teachers">
            {TEACHERS.map((t, i) => (
              <article key={i} className={`lp-k3-teacher ${t.c}`} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                <div className="lp-k3-teacher__ava" aria-hidden="true">{t.i}</div>
                <h3>{t.n}</h3><p className="lp-k3-teacher__r">{t.r}</p><p className="lp-k3-teacher__b">{t.b}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-k3-sec lp-k3-sec--blue" id="hoc-phi">
        <div className="lp-k3-wrap">
          <div className="lp-k3-head lp-k3-head--c" data-rv><p className="lp-k3-kick">Học phí năm học 2026 – 2027</p><h2>Ba chương trình theo độ tuổi</h2></div>
          <div className="lp-k3-plans">
            {PLANS.map((p, i) => (
              <article key={i} className={`lp-k3-plan${p.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                {p.hot && <p className="lp-k3-plan__flag">Phổ biến nhất</p>}
                <p className="lp-k3-plan__en" lang="en">{p.n}</p>
                <h3>{p.vn}</h3><p className="lp-k3-plan__age">{p.a}</p>
                <p className="lp-k3-plan__price"><b>{p.p}</b>/tháng</p>
                <ul>{p.f.map((f, j) => <li key={j}>{f}</li>)}</ul>
                <a className="lp-k3-btn" href="#tu-van">Nhận tư vấn</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-k3-sec">
        <div className="lp-k3-wrap lp-k3-revs">
          <figure data-rv><blockquote>“Sau một năm, con tự kể chuyện bằng tiếng Anh cho cả nhà nghe, mà tiếng Việt vẫn lễ phép, rành mạch.”</blockquote><figcaption><b>Chị Hồng Nhung</b> · mẹ bé Bơ, lớp Kindy</figcaption></figure>
          <figure data-rv style={{ ['--d' as string]: '120ms' }}><blockquote>“Mình thích báo cáo hàng tháng có video con nói tiếng Anh — thấy rõ con tiến bộ từng chút.”</blockquote><figcaption><b>Anh Minh Khoa</b> · ba bé Sóc, lớp Pre-K</figcaption></figure>
        </div>
      </section>

      <section className="lp-k3-sec lp-k3-sec--soft">
        <div className="lp-k3-wrap">
          <div className="lp-k3-head lp-k3-head--c" data-rv><p className="lp-k3-kick">FAQ · Câu hỏi thường gặp</p><h2>Ba mẹ hỏi, Sunny Bee trả lời</h2></div>
          <div className="lp-k3-faq">{FAQ.map(([q, a], i) => <details key={i}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </div>
      </section>

      <section className="lp-k3-cta" id="tu-van">
        <div className="lp-k3-wrap lp-k3-cta__grid">
          <div data-rv>
            <p className="lp-k3-kick">Tuyển sinh năm học mới</p>
            <h2>Giảm <mark>10% học phí</mark> học kỳ đầu cho hồ sơ đăng ký sớm</h2>
            <p className="lp-k3-cta__lead">Ưu đãi kết thúc sau:</p>
            <Countdown days={5} className="lp-k3-count" labels={['Ngày', 'Giờ', 'Phút', 'Giây']} />
          </div>
          <DemoForm className="lp-k3-form" done="Thank you! Cảm ơn ba mẹ. Đây là form minh hoạ — trên website thật, yêu cầu tư vấn sẽ về thẳng Zalo và email của nhà trường.">
            <h3>Nhận tư vấn tuyển sinh</h3>
            <input name="name" required placeholder="Tên phụ huynh" aria-label="Tên phụ huynh" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <select name="age" aria-label="Tuổi của bé" defaultValue=""><option value="" disabled>Tuổi của bé</option><option>18 – 36 tháng</option><option>3 – 4 tuổi</option><option>4 – 5 tuổi</option><option>5 – 6 tuổi</option></select>
            <button className="lp-k3-btn" type="submit">Nhận tư vấn tuyển sinh</button>
            <p className="lp-k3-form__note">Tư vấn viên gọi lại trong 30 phút (8:00 – 20:00).</p>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-k3-foot"><span className="lp-k3-logo">{logo}</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-k3-sticky" href="#tu-van">Nhận tư vấn tuyển sinh</a>
    </main>
  );
}
