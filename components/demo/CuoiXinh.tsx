/** Landing page "Nha khoa Cười Xinh" — chiến dịch niềng răng trong suốt, đặt lịch khám (app/demo/cuoi-xinh.css). Mọi chữ: txt.demo.cx.* (sửa + dịch). */
import { DemoFx, DemoForm } from './fx';
import { demoText } from './text';

const COMPARE = [
  { k: 'Thẩm mỹ', a: 'Lộ mắc cài kim loại', b: 'Gần như vô hình' },
  { k: 'Ăn uống', a: 'Kiêng đồ dai, cứng', b: 'Tháo khay, ăn thoải mái' },
  { k: 'Vệ sinh', a: 'Khó chải, dễ sâu răng', b: 'Chải răng bình thường' },
  { k: 'Tái khám', a: '3–4 tuần một lần', b: '6–8 tuần một lần' }
];
const STEPS = [
  { t: 'Khám & chụp phim', d: 'Chụp phim toàn cảnh, quét răng 3D trong 15 phút. Miễn phí trong tháng này.' },
  { t: 'Xem trước nụ cười', d: 'Bác sĩ dựng mô phỏng răng sau niềng — bạn thấy kết quả trước khi bắt đầu.' },
  { t: 'Nhận khay đầu tiên', d: 'Khay được in riêng cho bạn, thay mỗi 2 tuần, không đau, không chảy máu.' },
  { t: 'Theo dõi qua ứng dụng', d: 'Chụp ảnh răng gửi bác sĩ, chỉ cần tới phòng khám 6–8 tuần một lần.' }
];
const PRICES = [
  { n: 'Lệch nhẹ', d: 'Thưa, chen chúc nhẹ · 6–9 tháng', p: '35 triệu', m: '2,9 triệu/tháng' },
  { n: 'Lệch vừa', d: 'Hô, móm nhẹ · 12–18 tháng', p: '65 triệu', m: '3,6 triệu/tháng', hot: true },
  { n: 'Phức tạp', d: 'Hô, móm, khớp cắn sâu · 18–24 tháng', p: '95 triệu', m: '4,0 triệu/tháng' }
];
const DOCS = [
  { n: 'BS. Lê Hoàng Anh', r: 'Chuyên khoa Chỉnh nha · 14 năm', s: 'Chứng nhận Invisalign Diamond, hơn 2.000 ca niềng.' },
  { n: 'BS. Trịnh Thu Hà', r: 'Thạc sĩ Răng Hàm Mặt', s: 'Tu nghiệp chỉnh nha tại Đại học Seoul, Hàn Quốc.' }
];
const FAQ = [
  { q: 'Niềng răng trong suốt có đau không?', a: 'Chỉ hơi căng 1–2 ngày đầu mỗi khi thay khay mới, không có dây cung cọ vào môi má.' },
  { q: 'Mỗi ngày phải đeo bao lâu?', a: 'Khoảng 20–22 giờ, chỉ tháo khi ăn và đánh răng.' },
  { q: 'Trả góp cần giấy tờ gì?', a: 'Chỉ cần căn cước công dân. Trả góp 0% lãi qua phòng khám, duyệt trong 15 phút.' }
];

export function CuoiXinhDemo() {
  const { t, s, n } = demoText('cx', 'Nha khoa Cười Xinh');
  const logo = <><span aria-hidden="true" />{t('logo', 'Cười Xinh')}<small>{t('logo.sub', 'nha khoa')}</small></>;
  return (
    <main className="cx">
      <DemoFx />
      <header className="cx-nav">
        <a className="cx-logo" href="#top">{logo}</a>
        <a className="cx-nav__tel" href="#dat-lich">{t('nav.tel', 'Hotline 1900 6868')}</a>
        <a className="cx-btn cx-btn--sm" href="#dat-lich">{t('nav.cta', 'Đặt lịch khám')}</a>
      </header>

      <section className="cx-hero" id="top">
        <div className="cx-wrap cx-hero__grid">
          <div>
            <p className="cx-badge">{t('hero.badge', 'Tháng này: chụp phim & quét 3D miễn phí')}</p>
            <h1>{t('hero.title1', 'Niềng răng')} <em>{t('hero.title2', 'trong suốt')}</em>{t('hero.title3', ', tự tin cười ngay từ hôm nay')}</h1>
            <p className="cx-lead">{t('hero.lead', 'Không mắc cài, không dây cung. Xem trước nụ cười sau niềng bằng mô phỏng 3D, trả góp 0% lãi suất từ 2,9 triệu mỗi tháng.', { multiline: true })}</p>
            <div className="cx-row"><a className="cx-btn" href="#dat-lich">{t('hero.cta', 'Đặt lịch tư vấn miễn phí')}</a><a className="cx-link" href="#chi-phi">{t('hero.more', 'Xem chi phí')} →</a></div>
            <ul className="cx-trust">
              <li><b>{n('trust.0.n', '8.500')}</b><span>{t('trust.0.label', 'ca niềng thành công')}</span></li>
              <li><b>{n('trust.1.n', '4,9')}</b><span>{t('trust.1.label', '★ trên Google')}</span></li>
              <li><b>{n('trust.2.n', '0')}%</b><span>{t('trust.2.label', 'lãi trả góp')}</span></li>
            </ul>
          </div>
          <div className="cx-art" aria-hidden="true">
            <div className="cx-art__ring" />
            <div className="cx-tray">{Array.from({ length: 8 }).map((_, i) => <i key={i} />)}</div>
            <div className="cx-chip cx-chip--1"><b>3D</b>{t('art.chip1', 'Mô phỏng nụ cười')}</div>
            <div className="cx-chip cx-chip--2"><b>✓</b>{t('art.chip2', 'Thay khay mỗi 2 tuần')}</div>
          </div>
        </div>
      </section>

      <section className="cx-sec">
        <div className="cx-wrap">
          <p className="cx-kicker" data-rv>{t('cmp.kicker', 'Vì sao chọn khay trong suốt')}</p>
          <h2 data-rv>{t('cmp.title', 'Khác biệt bạn cảm nhận mỗi ngày')}</h2>
          <div className="cx-cmp" data-rv>
            <div className="cx-cmp__head"><span /><span>{t('cmp.a', 'Mắc cài truyền thống')}</span><span>{t('cmp.b', 'Khay trong suốt')}</span></div>
            {COMPARE.map((c, i) => (
              <div key={i} className="cx-cmp__row"><b>{t(`cmp.${i}.k`, c.k)}</b><span>{t(`cmp.${i}.a`, c.a)}</span><span>{t(`cmp.${i}.b`, c.b)}</span></div>
            ))}
          </div>
        </div>
      </section>

      <section className="cx-sec cx-sec--tint">
        <div className="cx-wrap">
          <h2 className="cx-center" data-rv>{t('steps.title1', 'Bốn bước')} <em>{t('steps.title2', 'tới nụ cười mới')}</em></h2>
          <ol className="cx-steps">
            {STEPS.map((x, i) => (
              <li key={i} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}><span>{i + 1}</span><h3>{t(`steps.${i}.title`, x.t)}</h3><p>{t(`steps.${i}.text`, x.d, { multiline: true })}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="cx-sec" id="chi-phi">
        <div className="cx-wrap">
          <p className="cx-kicker cx-center" data-rv>{t('price.kicker', 'Chi phí trọn gói · đã gồm khay & tái khám')}</p>
          <h2 className="cx-center" data-rv>{t('price.title', 'Minh bạch theo mức độ lệch')}</h2>
          <div className="cx-prices">
            {PRICES.map((p, i) => (
              <article key={i} className={p.hot ? 'is-hot' : ''} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
                {p.hot && <span className="cx-prices__flag">{t('price.flag', 'Phổ biến nhất')}</span>}
                <h3>{t(`price.${i}.name`, p.n)}</h3>
                <p className="cx-prices__d">{t(`price.${i}.desc`, p.d)}</p>
                <p className="cx-prices__p"><small>{t('price.from', 'Từ')}</small> <b>{t(`price.${i}.price`, p.p)}</b></p>
                <p className="cx-prices__m">{t('price.or', 'hoặc trả góp')} <b>{t(`price.${i}.month`, p.m)}</b></p>
                <a className={`cx-btn${p.hot ? '' : ' cx-btn--line'}`} href="#dat-lich">{t('price.cta', 'Khám để biết mức của bạn')}</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="cx-sec cx-sec--navy">
        <div className="cx-wrap cx-docs">
          <div data-rv><p className="cx-kicker">{t('doc.kicker', 'Đội ngũ bác sĩ')}</p><h2>{t('doc.title1', 'Người đồng hành')} <em>{t('doc.title2', 'suốt liệu trình')}</em></h2></div>
          {DOCS.map((d, i) => (
            <article key={i} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
              <div className="cx-doc__art" aria-hidden="true"><span>{s(`doc.${i}.name`, d.n).split(' ').pop()![0]}</span></div>
              <h3>{t(`doc.${i}.name`, d.n)}</h3><p className="cx-doc__r">{t(`doc.${i}.role`, d.r)}</p><p>{t(`doc.${i}.note`, d.s)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="cx-sec">
        <div className="cx-wrap cx-faq">
          <h2 data-rv>{t('faq.title', 'Bạn còn băn khoăn?')}</h2>
          <div>{FAQ.map((f, i) => <details key={i} data-rv open={i === 0}><summary>{t(`faq.${i}.q`, f.q)}</summary><p>{t(`faq.${i}.a`, f.a, { multiline: true })}</p></details>)}</div>
        </div>
      </section>

      <section className="cx-book" id="dat-lich">
        <div className="cx-wrap cx-book__grid">
          <div data-rv>
            <h2>{t('book.title1', 'Đặt lịch khám')} <em>{t('book.title2', 'miễn phí')}</em></h2>
            <p className="cx-muted">{t('book.lead', 'Tặng chụp phim toàn cảnh và quét răng 3D (trị giá 800.000đ) cho 50 khách đặt lịch đầu tiên trong tháng.', { multiline: true })}</p>
            <p className="cx-book__left"><b>{t('book.left.n', '17')}</b> {t('book.left', 'suất ưu đãi còn lại')}</p>
          </div>
          <DemoForm className="cx-form" done={s('form.done', 'Đã nhận lịch hẹn! Đây là form minh hoạ — trên website thật, lịch hẹn sẽ về thẳng Zalo và email của phòng khám.')}>
            <input name="name" required placeholder={s('form.name', 'Họ và tên')} aria-label={s('form.name', 'Họ và tên')} />
            <input name="phone" required inputMode="tel" placeholder={s('form.phone', 'Số điện thoại')} aria-label={s('form.phone', 'Số điện thoại')} />
            <select name="issue" aria-label={s('form.issue', 'Tình trạng răng')} defaultValue=""><option value="" disabled>{s('form.issue', 'Tình trạng răng')}</option>{[0, 1, 2, 3].map(i => <option key={i}>{s(`form.issues.${i}`, ['Răng thưa', 'Răng chen chúc', 'Răng hô / móm', 'Chưa rõ, cần bác sĩ xem'][i])}</option>)}</select>
            <input name="date" type="date" aria-label={s('form.date', 'Ngày muốn khám')} />
            <button className="cx-btn" type="submit">{t('form.submit', 'Giữ suất khám miễn phí')}</button>
            <p className="cx-form__note">{t('form.note', 'Phòng khám gọi xác nhận trong 10 phút (8:00 – 20:00).')}</p>
          </DemoForm>
        </div>
      </section>
      <footer className="cx-foot"><span className="cx-logo">{logo}</span><p>{t('foot', 'Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.')}</p></footer>
    </main>
  );
}
