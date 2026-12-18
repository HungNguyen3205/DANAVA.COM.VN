/** Mẫu landing page "Little Orbit" — mầm non STEAM chủ đề vũ trụ: navy đêm, màu kẹo, hành tinh, tên lửa, robot vẽ bằng CSS (app/demo/lp/kids-steam.css). */
import { Countdown, DemoFx, DemoForm } from '../fx';

const STEAM = [
  { l: 'S', n: 'Science', v: 'Khoa học', d: 'Pha màu, thả nổi – chìm, nuôi mầm đậu', c: 'is-mint' },
  { l: 'T', n: 'Technology', v: 'Công nghệ', d: 'Robot Bee-Bot, máy tính bảng có kiểm soát', c: 'is-lemon' },
  { l: 'E', n: 'Engineering', v: 'Kỹ thuật', d: 'Xây cầu ống hút, lắp ráp khối gỗ', c: 'is-pink' },
  { l: 'A', n: 'Art', v: 'Nghệ thuật', d: 'Vẽ hành tinh, nặn tên lửa, âm nhạc', c: 'is-violet' },
  { l: 'M', n: 'Math', v: 'Toán học', d: 'Đếm sao, đo bóng nắng, xếp hình khối', c: 'is-orange' }
];
const LABS = [
  { n: '01', t: 'Núi lửa phun trào', d: 'Baking soda gặp giấm — bé đoán, quan sát và vẽ lại kết quả.', lv: 1 },
  { n: '02', t: 'Tên lửa bóng bay', d: 'Bé tìm hiểu lực đẩy, đo quãng đường bằng bước chân.', lv: 2 },
  { n: '03', t: 'Robot đi tìm kho báu', d: 'Lập trình Bee-Bot bằng nút bấm: tiến, lùi, rẽ trái, rẽ phải.', lv: 3 },
  { n: '04', t: 'Cầu vồng trong cốc', d: 'Nước đường nhiều tầng — học về nặng, nhẹ và màu sắc.', lv: 2 }
];
const PLANS = [
  { n: 'Phi hành gia nhí', a: '2 – 3 tuổi', p: '7.200.000đ', e: '🚀', f: ['Khám phá giác quan qua thí nghiệm an toàn', 'Lớp 14 bé · 3 cô', 'Bán trú, ăn 3 bữa'] },
  { n: 'Kỹ sư tí hon', a: '3 – 5 tuổi', p: '8.400.000đ', e: '🤖', hot: true, f: ['2 giờ STEAM Lab mỗi ngày', 'Robot & lập trình không màn hình', 'Dự án khoa học mỗi tháng', 'Tiếng Anh tích hợp'] },
  { n: 'Nhà phát minh', a: '5 – 6 tuổi', p: '8.900.000đ', e: '💡', f: ['Tiền tiểu học tư duy logic', 'Hội chợ phát minh cuối năm', 'Chuẩn bị vào lớp 1'] }
];
const FAQ = [
  ['STEAM ở tuổi mầm non có quá sức với bé không?', 'Không. Mọi hoạt động đều là trò chơi có mục đích: bé đặt câu hỏi, thử, sai, thử lại. Không có bài kiểm tra hay áp lực điểm số.'],
  ['Bé có phải dùng màn hình nhiều không?', 'Rất ít. 90% hoạt động là tay chân thật: khối gỗ, nước, cát, robot nút bấm. Máy tính bảng chỉ dùng tối đa 15 phút/tuần với lớp lớn.'],
  ['Thí nghiệm có an toàn không?', 'Mọi nguyên liệu đều là đồ dùng nhà bếp an toàn, có kính bảo hộ cỡ trẻ em và giáo viên được tập huấn an toàn phòng lab.'],
  ['Giữ chỗ có mất phí không? Có hoàn lại không?', 'Phí giữ chỗ 2.000.000đ được trừ vào học phí tháng đầu và hoàn lại 100% nếu ba mẹ đổi ý trước 30 ngày nhập học.']
];

export function KidsSteamDemo() {
  const logo = <><span className="lp-k5-logo__planet" aria-hidden="true" />Little <b>Orbit</b></>;
  return (
    <main className="lp-k5">
      <DemoFx />
      <header className="lp-k5-nav">
        <a className="lp-k5-logo" href="#top">{logo}</a>
        <nav className="lp-k5-nav__links"><a href="#steam">STEAM là gì</a><a href="#lab">Lab nhí</a><a href="#hoc-phi">Học phí</a></nav>
        <a className="lp-k5-btn lp-k5-btn--sm" href="#giu-cho">Giữ chỗ</a>
      </header>

      <section className="lp-k5-hero" id="top">
        <div className="lp-k5-stars" aria-hidden="true" />
        <div className="lp-k5-wrap lp-k5-hero__grid">
          <div className="lp-k5-hero__copy">
            <p className="lp-k5-tag">Mầm non STEAM · Tuyển sinh 2026 – 2027</p>
            <h1>Bé hỏi <em>“tại sao?”</em> — chúng mình cùng <em className="is-mint">thử xem!</em></h1>
            <p className="lp-k5-lead">Khoa học, công nghệ, kỹ thuật, nghệ thuật và toán học qua trò chơi mỗi ngày. Bé 2 – 6 tuổi tự tin khám phá, đặt câu hỏi và sáng tạo.</p>
            <div className="lp-k5-row"><a className="lp-k5-btn" href="#giu-cho">Giữ chỗ tuyển sinh năm học mới</a><a className="lp-k5-link" href="#lab">Xem Lab nhí →</a></div>
          </div>
          <div className="lp-k5-space" aria-hidden="true">
            <div className="lp-k5-orbit"><span className="lp-k5-moon" /></div>
            <div className="lp-k5-planet"><i /></div>
            <div className="lp-k5-rocket"><span className="lp-k5-rocket__win" /><span className="lp-k5-rocket__fin is-l" /><span className="lp-k5-rocket__fin is-r" /><span className="lp-k5-rocket__fire" /></div>
            <div className="lp-k5-robot"><span className="lp-k5-robot__head"><i /><i /></span><span className="lp-k5-robot__body"><i /></span></div>
            <p className="lp-k5-bubble">Xin chào, mình là Bíp!</p>
          </div>
        </div>
        <div className="lp-k5-wrap lp-k5-panel">
          <ul className="lp-k5-stats">
            <li><b data-count="">260</b><span>nhà khoa học nhí</span></li>
            <li><b>1:<em data-count="">6</em></b><span>tỉ lệ cô / trẻ</span></li>
            <li><b data-count="">120</b><span>thí nghiệm mỗi năm</span></li>
          </ul>
          <div className="lp-k5-panel__count"><p>Ưu đãi giữ chỗ sớm kết thúc sau</p><Countdown days={4} className="lp-k5-count" labels={['Ngày', 'Giờ', 'Phút', 'Giây']} /></div>
        </div>
      </section>

      <section className="lp-k5-sec" id="steam">
        <div className="lp-k5-wrap">
          <div className="lp-k5-head" data-rv><p className="lp-k5-tag">Năm chữ cái, năm cánh cửa</p><h2>STEAM là gì với một em bé 4 tuổi?</h2></div>
          <ul className="lp-k5-letters">
            {STEAM.map((s, i) => <li key={i} className={s.c} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}><b className="lp-k5-letters__l">{s.l}</b><p className="lp-k5-letters__en">{s.n}</p><h3>{s.v}</h3><p>{s.d}</p></li>)}
          </ul>
        </div>
      </section>

      <section className="lp-k5-sec lp-k5-sec--light" id="lab">
        <div className="lp-k5-wrap lp-k5-lab">
          <div className="lp-k5-lab__intro" data-rv>
            <p className="lp-k5-tag">Phòng thí nghiệm nhí</p>
            <h2>Mỗi tuần một <em>thí nghiệm</em> mới</h2>
            <p className="lp-k5-muted">Bé đeo kính bảo hộ, khoác áo blouse tí hon và ghi “nhật ký khoa học” bằng hình vẽ. Ba mẹ nhận video tóm tắt mỗi thứ Sáu.</p>
            <ul className="lp-k5-zones"><li>🔭 Phòng chiếu sao</li><li>🧪 Lab 80m²</li><li>🌱 Vườn thuỷ canh</li><li>🧱 Xưởng lắp ráp</li></ul>
          </div>
          <ol className="lp-k5-labs">
            {LABS.map((x, i) => (
              <li key={i} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
                <span className="lp-k5-labs__n">#{x.n}</span>
                <div><h3>{x.t}</h3><p>{x.d}</p></div>
                <span className="lp-k5-labs__lv" aria-label={`Độ khó ${x.lv}/3`}>{[1, 2, 3].map(k => <i key={k} className={k <= x.lv ? 'is-on' : ''} />)}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-k5-sec" id="hoc-phi">
        <div className="lp-k5-wrap">
          <div className="lp-k5-head lp-k5-head--c" data-rv><p className="lp-k5-tag">Chọn nhiệm vụ cho bé</p><h2>Ba chương trình, một hành trình</h2></div>
          <div className="lp-k5-plans">
            {PLANS.map((p, i) => (
              <article key={i} className={`lp-k5-plan${p.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                {p.hot && <p className="lp-k5-plan__flag">★ Được chọn nhiều nhất</p>}
                <span className="lp-k5-plan__e" aria-hidden="true">{p.e}</span>
                <h3>{p.n}</h3><p className="lp-k5-plan__age">{p.a}</p>
                <p className="lp-k5-plan__price"><b>{p.p}</b> / tháng</p>
                <ul>{p.f.map((f, j) => <li key={j}>{f}</li>)}</ul>
                <a className={`lp-k5-btn${p.hot ? '' : ' lp-k5-btn--ghost'}`} href="#giu-cho">Giữ chỗ</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-k5-sec lp-k5-sec--light">
        <div className="lp-k5-wrap lp-k5-revs">
          <figure data-rv><p className="lp-k5-revs__stars">★★★★★</p><blockquote>Tối nào con cũng “giải thích” cho cả nhà vì sao mặt trăng thay đổi hình dạng. Bé tự tin và ham hỏi hơn hẳn.</blockquote><figcaption><b>Chị Thu Trang</b> · mẹ bé Tin, 5 tuổi</figcaption></figure>
          <figure data-rv style={{ ['--d' as string]: '110ms' }}><p className="lp-k5-revs__stars">★★★★★</p><blockquote>Mình thích nhất là video thí nghiệm cuối tuần. Con về nhà còn rủ ba làm núi lửa trong bếp!</blockquote><figcaption><b>Anh Đức Huy</b> · ba bé Bống, 4 tuổi</figcaption></figure>
          <figure data-rv style={{ ['--d' as string]: '220ms' }}><p className="lp-k5-revs__stars">★★★★★</p><blockquote>Cô giáo rất kiên nhẫn với những câu hỏi “tại sao” không hồi kết của con mình.</blockquote><figcaption><b>Chị Mai Anh</b> · mẹ bé Kem, 3 tuổi</figcaption></figure>
        </div>
      </section>

      <section className="lp-k5-sec">
        <div className="lp-k5-wrap lp-k5-faq">
          <h2 data-rv>Câu hỏi từ <em>trạm mặt đất</em></h2>
          <div>{FAQ.map(([q, a], i) => <details key={i} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </div>
      </section>

      <section className="lp-k5-cta" id="giu-cho">
        <div className="lp-k5-wrap lp-k5-cta__grid">
          <div data-rv>
            <p className="lp-k5-tag">Còn 18 chỗ cho năm học 2026 – 2027</p>
            <h2>Giữ chỗ cho bé — <em>3, 2, 1… khởi hành!</em></h2>
            <p className="lp-k5-muted">Đăng ký giữ chỗ sớm được tặng bộ “Phi hành gia nhí” (áo blouse, kính bảo hộ, sổ nhật ký khoa học) và miễn phí đồng phục năm đầu.</p>
          </div>
          <DemoForm className="lp-k5-form" done="Đã nhận tín hiệu! Đây là form minh hoạ — trên website thật, thông tin giữ chỗ sẽ về thẳng Zalo và email của nhà trường.">
            <input name="name" required placeholder="Tên phụ huynh" aria-label="Tên phụ huynh" />
            <input name="phone" required inputMode="tel" placeholder="Số điện thoại" aria-label="Số điện thoại" />
            <div className="lp-k5-form__row">
              <select name="plan" aria-label="Chương trình" defaultValue="1">{PLANS.map((p, i) => <option key={i} value={i}>{p.n} ({p.a})</option>)}</select>
              <input name="date" type="date" aria-label="Ngày muốn tham quan" />
            </div>
            <button className="lp-k5-btn" type="submit">Giữ chỗ tuyển sinh năm học mới 🚀</button>
            <p className="lp-k5-form__note">Phí giữ chỗ hoàn lại 100% nếu đổi ý trước 30 ngày.</p>
          </DemoForm>
        </div>
      </section>
      <footer className="lp-k5-foot"><span className="lp-k5-logo">{logo}</span><p>Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.</p></footer>
      <a className="lp-k5-sticky" href="#giu-cho">Giữ chỗ năm học mới 🚀</a>
    </main>
  );
}
