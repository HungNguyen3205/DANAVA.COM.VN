/** Mẫu landing page "Bút Sáp Tí Hon" — mầm non nghệ thuật, phong cách vẽ tay bút sáp: giấy, nét run, sticker (app/demo/lp/kids-but-sap.css). */
import { DemoFx, DemoForm } from '../fx';

const Star = ({ c }: { c: string }) => (
  <svg className={`lp-k2-star ${c}`} viewBox="0 0 60 60" aria-hidden="true"><path d="M30 4 37 22 56 23 41 35 46 54 30 43 13 55 19 35 4 23 23 21Z" /></svg>
);
const WHY = [
  { t: 'Vẽ trước, viết sau', d: 'Bé cầm bút sáp, cọ, đất nặn mỗi ngày — tay khéo léo, sẵn sàng cầm bút vào lớp 1.', c: 'is-y' },
  { t: 'Lớp nhỏ 15 bé', d: 'Hai cô một lớp, cô biết rõ con thích màu gì, sợ điều gì, cần gì.', c: 'is-p' },
  { t: 'Sai cũng được khen', d: 'Không có bức tranh nào “xấu”. Bé được khuyến khích thử và kể về tác phẩm của mình.', c: 'is-b' },
  { t: 'Triển lãm mỗi tháng', d: 'Tranh của con được treo trang trọng — ba mẹ đến xem, bé tự hào giới thiệu.', c: 'is-g' }
];
const WEEK = [
  { d: 'Thứ 2', t: 'Màu nước loang', e: '🎨' }, { d: 'Thứ 3', t: 'Đất nặn & tạo hình', e: '🧸' }, { d: 'Thứ 4', t: 'Hát, gõ nhịp, nhảy múa', e: '🥁' },
  { d: 'Thứ 5', t: 'Kịch rối & kể chuyện', e: '🎭' }, { d: 'Thứ 6', t: 'Vẽ ngoài sân, làm vườn', e: '🌻' }
];
const CLASSES = [
  { n: 'Lớp Mầm Sáp', a: '2 – 3 tuổi', p: '4.900.000đ', f: ['Làm quen màu sắc, cảm giác chất liệu', 'Âm nhạc vận động mỗi sáng', 'Ăn – ngủ bán trú'] },
  { n: 'Lớp Chồi Màu', a: '3 – 5 tuổi', p: '5.600.000đ', hot: true, f: ['5 bộ môn nghệ thuật mỗi tuần', 'Tiếng Anh qua bài hát', 'Triển lãm & kịch cuối tháng', 'Sổ tranh cá nhân của bé'] },
  { n: 'Lớp Lá Cọ', a: '5 – 6 tuổi', p: '5.900.000đ', f: ['Tiền tiểu học nhẹ nhàng', 'Vẽ minh hoạ, làm sách tranh', 'Thuyết trình về tác phẩm'] }
];
const REVIEWS = [
  { q: 'Con mình rụt rè lắm, giờ đứng trước cả lớp giới thiệu tranh “con khủng long đi chợ” to rõ ràng!', n: 'Mẹ bé Su', c: 'is-y' },
  { q: 'Tuần nào cũng có tranh mới dán tủ lạnh. Nhà mình thành phòng triển lãm luôn rồi.', n: 'Ba bé Tôm', c: 'is-b' },
  { q: 'Cô kiên nhẫn, lớp sạch sẽ dù ngày nào cũng màu và đất nặn. Học thử 3 ngày là đăng ký luôn.', n: 'Mẹ bé Na', c: 'is-p' }
];
const FAQ = [
  ['Bé có bị lem màu, bẩn quần áo không?', 'Bé mặc áo choàng vẽ của trường, toàn bộ màu và đất nặn là loại an toàn, giặt sạch được. Mỗi bé có một bộ quần áo dự phòng.'],
  ['Học nghệ thuật nhiều thì có kịp học chữ, học số không?', 'Có. Chữ và số được lồng vào tranh vẽ, trò chơi và bài hát. Lớp Lá Cọ có giờ tiền tiểu học riêng mỗi ngày.'],
  ['Học thử 3 ngày có mất phí không?', 'Hoàn toàn miễn phí, gồm cả ăn trưa. Ba mẹ nhận lại sổ tranh nhỏ của bé sau 3 ngày.'],
  ['Trường có camera cho ba mẹ xem không?', 'Có camera ở lớp và sân chơi, ba mẹ xem trực tiếp qua ứng dụng trong giờ học.']
];

export function KidsButSapDemo() {
  const logo = <><span className="lp-k2-logo__crayon" aria-hidden="true" />Bút Sáp <b>Tí Hon</b></>;
  return (
    <main className="lp-k2">
      <DemoFx />
      <header className="lp-k2-nav">
        <a className="lp-k2-logo" href="#top">{logo}</a>
        <p className="lp-k2-nav__note">Tuyển sinh 2026 – 2027 đang mở ✏️</p>
        <a className="lp-k2-btn lp-k2-btn--sm" href="#hoc-thu">Học thử 3 ngày</a>
      </header>

      <section className="lp-k2-hero" id="top">
        <Star c="is-1" /><Star c="is-2" /><Star c="is-3" />
        <svg className="lp-k2-sun" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="24" /><path d="M60 8v18M60 94v18M8 60h18M94 60h18M23 23l13 13M84 84l13 13M23 97l13-13M84 36l13-13" /></svg>
        <svg className="lp-k2-cloud" viewBox="0 0 160 80" aria-hidden="true"><path d="M30 68c-18 0-24-22-8-28-2-18 22-26 32-12 6-20 40-20 46 2 16-8 34 6 26 22 14 4 10 18-4 18Z" /></svg>
        <div className="lp-k2-wrap lp-k2-hero__in">
          <p className="lp-k2-sticker lp-k2-sticker--a">Trường mầm non nghệ thuật · Gò Vấp</p>
          <h1>Mỗi bé là <span className="lp-k2-hl">một hoạ sĩ nhí<svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true"><path d="M4 14C60 4 120 18 170 8s90 2 126 4" /></svg></span> đang chờ được tô màu.</h1>
          <p className="lp-k2-lead">Bút sáp, màu nước, đất nặn, âm nhạc và kịch rối mỗi ngày — để con tự tin, khéo tay và thật hạnh phúc khi đến lớp.</p>
          <div className="lp-k2-row"><a className="lp-k2-btn" href="#hoc-thu">Đăng ký học thử 3 ngày</a><span className="lp-k2-sticker lp-k2-sticker--b">Miễn phí · có ăn trưa</span></div>
          <ul className="lp-k2-stats">
            <li className="is-y"><b data-count="">210</b><span>hoạ sĩ nhí</span></li>
            <li className="is-b"><b>1:<em data-count="">7</em></b><span>cô / trẻ</span></li>
            <li className="is-p"><b data-count="">9</b><span>năm vẽ cùng bé</span></li>
          </ul>
        </div>
        <div className="lp-k2-fridge lp-k2-wrap" aria-hidden="true">
          <figure className="is-1"><svg viewBox="0 0 120 100"><path className="r" d="M20 90V50L60 18l40 32v40Z" /><path className="b" d="M48 90V64h24v26" /><path className="y" d="M78 56h12v12H78Z" /><path className="g" d="M4 92c30-4 80-4 112 0" /></svg></figure>
          <figure className="is-2"><svg viewBox="0 0 120 100"><circle className="y" cx="60" cy="46" r="22" /><path className="y" d="M60 8v10M60 74v10M22 46h10M88 46h10M33 19l7 7M80 66l7 7M33 73l7-7M80 26l7-7" /></svg></figure>
          <figure className="is-3"><svg viewBox="0 0 120 100"><path className="g" d="M60 92V44M60 70c-14-4-20-14-18-22 10 2 18 10 18 22Z" /><circle className="p" cx="60" cy="32" r="10" /><path className="p" d="M60 12a10 10 0 0 1 0 20 10 10 0 0 1 0-20M40 32a20 10 0 0 0 40 0" /></svg></figure>
          <figure className="is-4"><svg viewBox="0 0 120 100"><path className="b" d="M10 70c20-20 40 20 60 0s30-10 40 0" /><path className="b" d="M10 84c20-20 40 20 60 0s30-10 40 0" /><path className="r" d="M40 54 60 20l20 34Z" /><path className="ink" d="M60 20V54" /></svg></figure>
        </div>
      </section>

      <section className="lp-k2-sec">
        <div className="lp-k2-wrap">
          <h2 className="lp-k2-title" data-rv>Vì sao bé <span className="lp-k2-circle">mê</span> đến lớp?</h2>
          <ul className="lp-k2-notes">
            {WHY.map((w, i) => <li key={i} className={w.c} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}><h3>{w.t}</h3><p>{w.d}</p></li>)}
          </ul>
        </div>
      </section>

      <section className="lp-k2-sec lp-k2-sec--grid">
        <div className="lp-k2-wrap">
          <h2 className="lp-k2-title" data-rv>Một tuần <span className="lp-k2-circle">nhiều màu</span> của con</h2>
          <p className="lp-k2-sub" data-rv>Sáng: nghệ thuật & vận động · Chiều: kể chuyện, chữ – số qua trò chơi · Bán trú 7:15 – 17:00</p>
          <ol className="lp-k2-week">
            {WEEK.map((w, i) => <li key={i} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}><span className="lp-k2-week__d">{w.d}</span><span className="lp-k2-week__e" aria-hidden="true">{w.e}</span><h3>{w.t}</h3></li>)}
          </ol>
        </div>
      </section>

      <section className="lp-k2-sec" id="lop-hoc">
        <div className="lp-k2-wrap">
          <h2 className="lp-k2-title" data-rv>Chọn lớp <span className="lp-k2-circle">cho bé</span></h2>
          <div className="lp-k2-classes">
            {CLASSES.map((c, i) => (
              <article key={i} className={`lp-k2-class${c.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                {c.hot && <p className="lp-k2-class__badge">Được chọn nhiều nhất!</p>}
                <p className="lp-k2-class__age">{c.a}</p>
                <h3>{c.n}</h3>
                <p className="lp-k2-class__price"><b>{c.p}</b> / tháng</p>
                <ul>{c.f.map((f, j) => <li key={j}>{f}</li>)}</ul>
                <a className="lp-k2-btn lp-k2-btn--line" href="#hoc-thu">Cho bé học thử</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-k2-sec lp-k2-sec--blue">
        <div className="lp-k2-wrap">
          <h2 className="lp-k2-title" data-rv>Ba mẹ <span className="lp-k2-circle">kể lại</span></h2>
          <div className="lp-k2-revs">
            {REVIEWS.map((r, i) => <figure key={i} className={r.c} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}><blockquote>{r.q}</blockquote><figcaption>— {r.n}</figcaption></figure>)}
          </div>
        </div>
      </section>

      <section className="lp-k2-sec">
        <div className="lp-k2-wrap lp-k2-faq">
          <h2 className="lp-k2-title" data-rv>Hỏi nhanh <span className="lp-k2-circle">đáp gọn</span></h2>
          {FAQ.map(([q, a], i) => <details key={i} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </section>

      <section className="lp-k2-cta" id="hoc-thu">
        <div className="lp-k2-wrap lp-k2-cta__grid">
          <div data-rv>
            <h2>Cho bé <span className="lp-k2-hl">học thử 3 ngày<svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true"><path d="M4 14C60 4 120 18 170 8s90 2 126 4" /></svg></span> — miễn phí!</h2>
            <p className="lp-k2-lead">Bé vào lớp thật, vẽ thật, ăn trưa cùng bạn. Hết 3 ngày, ba mẹ nhận sổ tranh nhỏ và nhận xét của cô.</p>
            <p className="lp-k2-addr">📍 15 Phan Văn Trị, Gò Vấp, TP.HCM · ☎ 0909 000 000</p>
          </div>
          <DemoForm className="lp-k2-form" done="Yay! Đã nhận đăng ký học thử. Đây là form minh hoạ — trên website thật, thông tin sẽ về thẳng Zalo và email của nhà trường.">
            <p className="lp-k2-form__tape" aria-hidden="true" />
            <label>Tên ba / mẹ<input name="name" required placeholder="VD: Nguyễn Thu Hà" /></label>
            <label>Số điện thoại<input name="phone" required inputMode="tel" placeholder="09xx xxx xxx" /></label>
            <div className="lp-k2-form__row">
              <label>Tuổi của bé<select name="age" defaultValue="3"><option value="2">2 tuổi</option><option value="3">3 tuổi</option><option value="4">4 tuổi</option><option value="5">5 tuổi</option></select></label>
              <label>Ngày muốn học thử<input name="date" type="date" /></label>
            </div>
            <button className="lp-k2-btn" type="submit">Đăng ký học thử 3 ngày ✏️</button>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-k2-foot"><span className="lp-k2-logo">{logo}</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-k2-sticky" href="#hoc-thu">Học thử 3 ngày miễn phí ✏️</a>
    </main>
  );
}
