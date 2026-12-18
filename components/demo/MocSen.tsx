/** Landing page "Mộc Sen Serum" — bán một sản phẩm, đặt hàng COD (app/demo/moc-sen.css). Mọi chữ: txt.demo.ms.* (sửa + dịch). */
import { DemoFx, DemoForm } from './fx';
import { demoText } from './text';

const STATS = [['97', '% da sáng hơn sau 28 ngày*'], ['15', '% Vitamin C bền vững'], ['0', 'cồn · hương liệu · paraben']];
const INGR = [
  { k: 'C', t: 'Vitamin C 15%', d: 'Dạng ethyl ascorbic bền ánh sáng, mờ thâm và làm đều màu da.' },
  { k: 'Se', t: 'Chiết xuất sen Huế', d: 'Giàu flavonoid, làm dịu da nhạy cảm và giảm đỏ sau mụn.' },
  { k: 'B3', t: 'Niacinamide 4%', d: 'Se khít lỗ chân lông, củng cố hàng rào bảo vệ da.' }
];
const JOURNEY = [
  { d: 'Ngày 1', t: 'Thấm nhanh, không bết', p: 'Kết cấu lỏng nhẹ như nước, da mềm ngay sau 30 giây.' },
  { d: 'Ngày 7', t: 'Da căng, có sức sống', p: 'Bề mặt da mịn hơn, lớp nền trang điểm bám tốt hơn.' },
  { d: 'Ngày 14', t: 'Thâm mụn mờ dần', p: 'Vết thâm mới nhạt màu rõ, da bớt xỉn vào buổi chiều.' },
  { d: 'Ngày 28', t: 'Sáng đều màu', p: 'Tông da đồng đều, khách tự nhận thấy khác biệt khi chụp ảnh.' }
];
const COMBOS = [
  { n: '1 chai', sub: 'Dùng thử 30 ngày', p: '390.000đ', was: '450.000đ' },
  { n: '2 chai', sub: 'Liệu trình 60 ngày', p: '690.000đ', was: '900.000đ', hot: true },
  { n: '3 chai', sub: 'Tiết kiệm nhất', p: '890.000đ', was: '1.350.000đ' }
];
const REVIEWS = [
  { q: 'Dùng hết chai đầu, vết thâm ở má mờ hẳn. Serum không mùi, da nhạy cảm như mình không bị châm chích.', n: 'Hà My, 26 tuổi', tag: 'Da nhạy cảm' },
  { q: 'Mua combo 2 chai cho mình và mẹ. Giao 2 ngày tới Đà Nẵng, được kiểm tra hàng rồi mới trả tiền.', n: 'Thu Trang, 31 tuổi', tag: 'Da hỗn hợp' },
  { q: 'Thích nhất là chai thuỷ tinh tối màu, Vitamin C không bị đổi màu sau 1 tháng dùng.', n: 'Quỳnh Anh, 24 tuổi', tag: 'Da dầu mụn' }
];

export function MocSenDemo() {
  const { t, s, n } = demoText('ms', 'Mộc Sen Serum');
  const logo = <><span aria-hidden="true">❀</span>{t('logo', 'Mộc Sen')}</>;
  return (
    <main className="ms">
      <DemoFx />
      <div className="ms-bar">{t('bar', 'Miễn phí giao hàng toàn quốc · Kiểm tra hàng trước khi thanh toán')}</div>
      <header className="ms-nav">
        <a className="ms-logo" href="#top">{logo}</a>
        <a className="ms-btn ms-btn--sm" href="#dat-hang">{t('nav.cta', 'Đặt hàng')}</a>
      </header>

      <section className="ms-hero" id="top">
        <div className="ms-wrap ms-hero__grid">
          <div>
            <p className="ms-tag">{t('hero.tag', 'Serum Vitamin C 15% · Sen Huế')}</p>
            <h1>{t('hero.title1', 'Da sáng đều màu')} <em>{t('hero.title2', 'sau 28 ngày')}</em></h1>
            <p className="ms-lead">{t('hero.lead', 'Vitamin C bền vững kết hợp chiết xuất sen Huế và niacinamide — mờ thâm, sáng da mà vẫn dịu nhẹ cho làn da nhạy cảm.', { multiline: true })}</p>
            <p className="ms-rating"><span aria-hidden="true">★★★★★</span> <b>4,9</b> {t('hero.reviews', '· 3.812 đánh giá đã mua hàng')}</p>
            <div className="ms-row"><a className="ms-btn" href="#dat-hang">{t('hero.cta', 'Đặt hàng — giảm 23%')}</a><span className="ms-price"><b>{t('hero.price', '690.000đ')}</b> <s>{t('hero.was', '900.000đ')}</s> <small>{t('hero.per', '/ combo 2 chai')}</small></span></div>
          </div>
          <div className="ms-stage" aria-hidden="true">
            <span className="ms-stage__sun" />
            <span className="ms-leaf ms-leaf--1" /><span className="ms-leaf ms-leaf--2" />
            <div className="ms-bottle"><span className="ms-bottle__cap" /><span className="ms-bottle__neck" /><span className="ms-bottle__body"><i>{t('bottle.brand', 'MỘC SEN')}</i><b>{t('bottle.name', 'Vitamin C 15%')}</b><small>30 ml</small></span></div>
            <span className="ms-drop" />
          </div>
        </div>
        <ul className="ms-wrap ms-stats">
          {STATS.map(([v, l], i) => <li key={i} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}><b>{n(`stats.${i}.n`, v)}</b><span>{t(`stats.${i}.label`, l)}</span></li>)}
        </ul>
      </section>

      <section className="ms-sec">
        <div className="ms-wrap">
          <p className="ms-kicker" data-rv>{t('ing.kicker', 'Bảng thành phần ngắn, hiệu quả rõ')}</p>
          <h2 data-rv>{t('ing.title1', 'Ba hoạt chất,')} <em>{t('ing.title2', 'một làn da khoẻ')}</em></h2>
          <div className="ms-ings">
            {INGR.map((x, i) => (
              <article key={i} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}><span className="ms-ings__k">{x.k}</span><h3>{t(`ing.${i}.title`, x.t)}</h3><p>{t(`ing.${i}.text`, x.d, { multiline: true })}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section className="ms-sec ms-sec--green">
        <div className="ms-wrap">
          <h2 className="ms-center" data-rv>{t('jr.title1', 'Hành trình')} <em>{t('jr.title2', '28 ngày')}</em></h2>
          <ol className="ms-journey">
            {JOURNEY.map((j, i) => (
              <li key={i} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}><span>{t(`jr.${i}.day`, j.d)}</span><h3>{t(`jr.${i}.title`, j.t)}</h3><p>{t(`jr.${i}.text`, j.p, { multiline: true })}</p></li>
            ))}
          </ol>
          <p className="ms-note">{t('jr.note', '*Khảo sát 120 khách dùng 2 lần/ngày trong 28 ngày. Kết quả có thể khác nhau tuỳ cơ địa.')}</p>
        </div>
      </section>

      <section className="ms-sec">
        <div className="ms-wrap">
          <h2 className="ms-center" data-rv>{t('rev.title', 'Khách đã dùng nói gì')}</h2>
          <div className="ms-revs">
            {REVIEWS.map((r, i) => (
              <figure key={i} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
                <div className="ms-revs__ph" aria-hidden="true"><span /></div>
                <p className="ms-stars" aria-label="5 sao">★★★★★</p>
                <blockquote>{t(`rev.${i}.quote`, r.q, { multiline: true })}</blockquote>
                <figcaption><b>{t(`rev.${i}.name`, r.n)}</b><span>{t(`rev.${i}.tag`, r.tag)}</span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="ms-order" id="dat-hang">
        <div className="ms-wrap ms-order__grid">
          <div data-rv>
            <p className="ms-kicker">{t('order.kicker', 'Đặt hàng — thanh toán khi nhận')}</p>
            <h2>{t('order.title1', 'Chọn combo')} <em>{t('order.title2', 'của bạn')}</em></h2>
            <ul className="ms-perks">
              <li>{t('order.perk.0', 'Giao 1–3 ngày, miễn phí toàn quốc')}</li>
              <li>{t('order.perk.1', 'Được mở hộp kiểm tra trước khi trả tiền')}</li>
              <li>{t('order.perk.2', 'Đổi trả trong 7 ngày nếu kích ứng')}</li>
            </ul>
          </div>
          <DemoForm className="ms-form" done={s('form.done', 'Đặt hàng thành công! Đây là form minh hoạ — trên website thật, đơn sẽ về thẳng Zalo và email của shop.')}>
            <fieldset className="ms-combos">
              <legend>{t('form.combo', 'Chọn combo')}</legend>
              {COMBOS.map((c, i) => (
                <label key={i} className={c.hot ? 'is-hot' : ''}>
                  <input type="radio" name="combo" value={i} defaultChecked={!!c.hot} />
                  <span className="ms-combos__n"><b>{t(`combo.${i}.name`, c.n)}</b><small>{t(`combo.${i}.sub`, c.sub)}</small></span>
                  <span className="ms-combos__p"><b>{t(`combo.${i}.price`, c.p)}</b><s>{t(`combo.${i}.was`, c.was)}</s></span>
                  {c.hot && <em>{t('combo.flag', 'Bán chạy')}</em>}
                </label>
              ))}
            </fieldset>
            <input name="name" required placeholder={s('form.name', 'Họ và tên')} aria-label={s('form.name', 'Họ và tên')} />
            <input name="phone" required inputMode="tel" placeholder={s('form.phone', 'Số điện thoại')} aria-label={s('form.phone', 'Số điện thoại')} />
            <input name="address" required placeholder={s('form.address', 'Địa chỉ nhận hàng')} aria-label={s('form.address', 'Địa chỉ nhận hàng')} />
            <button className="ms-btn" type="submit">{t('form.submit', 'Đặt hàng — trả tiền khi nhận')}</button>
          </DemoForm>
        </div>
      </section>
      <footer className="ms-foot"><span className="ms-logo">{logo}</span><p>{t('foot', 'Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.')}</p></footer>
      <a className="ms-sticky" href="#dat-hang"><span>{t('sticky.price', '690.000đ')}</span>{t('sticky.cta', 'Đặt combo 2 chai')} →</a>
    </main>
  );
}
