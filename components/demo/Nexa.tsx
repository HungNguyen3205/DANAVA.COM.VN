/** Landing page "Nexa Academy" — tuyển sinh khoá AI Marketing 6 tuần (app/demo/nexa-ai.css). Mọi chữ: txt.demo.nx.* (sửa + dịch). */
import { Countdown, DemoFx, DemoForm } from './fx';
import { demoText } from './text';

const OUTCOMES = [
  { t: 'Viết nội dung bằng AI', d: '30 bài đăng, 5 kịch bản video ngắn mỗi tuần theo giọng thương hiệu của bạn.' },
  { t: 'Chạy quảng cáo thông minh', d: 'Dựng chiến dịch Meta & Google, để AI tối ưu ngân sách theo chuyển đổi.' },
  { t: 'Tự động hoá chăm sóc', d: 'Chatbot trả lời khách 24/7, email nuôi dưỡng tự gửi theo hành vi.' },
  { t: 'Đọc số, ra quyết định', d: 'Bảng số liệu một trang: biết kênh nào ra tiền, cắt kênh nào lỗ.' }
];
const WEEKS = [
  { w: 'Tuần 1', t: 'Tư duy AI-first', d: 'Viết lệnh (prompt) chuẩn, xây "bộ não thương hiệu" cho AI.' },
  { w: 'Tuần 2', t: 'Nhà máy nội dung', d: 'Lịch đăng 30 ngày, hình ảnh và video ngắn bằng công cụ AI.' },
  { w: 'Tuần 3', t: 'Quảng cáo có AI', d: 'Đối tượng, mẫu quảng cáo, thử A/B tự động.' },
  { w: 'Tuần 4', t: 'Landing page & phễu', d: 'Dựng trang đích trong 1 buổi, gắn đo lường chuyển đổi.' },
  { w: 'Tuần 5', t: 'Chăm sóc tự động', d: 'Chatbot, email, Zalo OA — chạy khi bạn ngủ.' },
  { w: 'Tuần 6', t: 'Demo Day', d: 'Trình bày chiến dịch thật trước hội đồng, nhận chứng chỉ.' }
];
const MENTORS = [
  { n: 'Đặng Minh Khoa', r: 'Head of Growth · 12 năm', s: 'Từng quản lý 40 tỷ ngân sách quảng cáo/năm cho chuỗi bán lẻ.' },
  { n: 'Ngô Bảo Trân', r: 'AI Content Lead', s: 'Xây đội nội dung AI 15 người, 2 triệu lượt xem mỗi tháng.' }
];
const PLANS = [
  { n: 'Tự học có hướng dẫn', p: '2.990.000đ', was: '4.500.000đ', f: ['36 video bài giảng, xem trọn đời', 'Bộ 120 lệnh (prompt) mẫu', 'Nhóm hỏi đáp cộng đồng'] },
  { n: 'Lớp trực tiếp + mentor', p: '6.900.000đ', was: '9.800.000đ', hot: true, f: ['12 buổi học trực tuyến tối thứ 3, 5', 'Mentor chữa bài từng tuần', 'Chiến dịch thật cho doanh nghiệp của bạn', 'Chứng chỉ Nexa & thư giới thiệu'] }
];
const FAQ = [
  { q: 'Tôi không biết gì về AI có học được không?', a: 'Được. Tuần 1 bắt đầu từ cách mở tài khoản và viết lệnh đầu tiên. 62% học viên khoá trước chưa từng dùng AI.' },
  { q: 'Bận đi làm, lỡ buổi thì sao?', a: 'Mọi buổi đều có video ghi lại trong 2 giờ, mentor vẫn chữa bài nộp muộn trong tuần.' },
  { q: 'Có được trả góp học phí không?', a: 'Có. Trả góp 0% qua thẻ tín dụng 3–6 tháng, hoặc chia 2 đợt chuyển khoản.' },
  { q: 'Học xong không áp dụng được?', a: 'Hoàn 100% học phí nếu bạn làm đủ bài tập mà chiến dịch Demo Day không cải thiện chỉ số nào.' }
];

export function NexaDemo() {
  const { t, s, n } = demoText('nx', 'Nexa Academy');
  const logo = <><span aria-hidden="true">N</span>{t('logo', 'nexa')}<small>{t('logo.sub', 'academy')}</small></>;
  return (
    <main className="nx">
      <DemoFx />
      <div className="nx-bar">{t('bar', 'Khai giảng K12 — 12/01 · Giảm 30% cho 40 người đăng ký sớm')} <a href="#dang-ky">{t('bar.cta', 'Giữ chỗ')} →</a></div>
      <header className="nx-nav">
        <a className="nx-logo" href="#top">{logo}</a>
        <nav aria-label={s('nav.aria', 'Mục lục')}><a href="#lo-trinh">{t('nav.0', 'Lộ trình')}</a><a href="#hoc-phi">{t('nav.1', 'Học phí')}</a><a href="#hoi-dap">{t('nav.2', 'Hỏi đáp')}</a></nav>
        <a className="nx-btn nx-btn--sm" href="#dang-ky">{t('nav.cta', 'Đăng ký')}</a>
      </header>

      <section className="nx-hero" id="top">
        <div className="nx-wrap nx-hero__grid">
          <div>
            <p className="nx-pill"><span>{t('hero.pill.0', 'Mới')}</span>{t('hero.pill.1', 'Khoá học trực tuyến 6 tuần')}</p>
            <h1>{t('hero.title1', 'Làm marketing')}<br />{t('hero.title2', 'nhanh gấp')} <mark>{t('hero.title3', '3 lần')}</mark><br />{t('hero.title4', 'với AI')}</h1>
            <p className="nx-lead">{t('hero.lead', 'Khoá học thực chiến cho chủ doanh nghiệp nhỏ và người làm marketing: mỗi tuần một kỹ năng, cuối khoá có một chiến dịch thật chạy ra đơn.', { multiline: true })}</p>
            <div className="nx-row"><a className="nx-btn" href="#dang-ky">{t('hero.cta', 'Giữ chỗ giá ưu đãi')}</a><a className="nx-btn nx-btn--ghost" href="#lo-trinh">{t('hero.more', 'Xem lộ trình')}</a></div>
            <div className="nx-people">
              <span className="nx-avatars" aria-hidden="true"><i /><i /><i /><i /></span>
              <p><b>{n('people.n', '1.240')}</b> {t('people.text', 'học viên đã tốt nghiệp · 4,8/5 đánh giá')}</p>
            </div>
          </div>
          <aside className="nx-card" data-rv>
            <p className="nx-card__k">{t('card.kicker', 'Giá ưu đãi sớm kết thúc sau')}</p>
            <Countdown days={5} className="nx-count" labels={[s('count.d', 'Ngày'), s('count.h', 'Giờ'), s('count.m', 'Phút'), s('count.s', 'Giây')]} />
            <div className="nx-card__seats"><span style={{ width: '72%' }} /></div>
            <p className="nx-card__left">{t('card.seats', 'Đã giữ 29/40 suất ưu đãi')}</p>
            <ul>
              <li>{t('card.f.0', '12 buổi trực tiếp + 36 video')}</li>
              <li>{t('card.f.1', 'Mentor chữa bài mỗi tuần')}</li>
              <li>{t('card.f.2', 'Hoàn 100% học phí nếu không hiệu quả')}</li>
            </ul>
          </aside>
        </div>
      </section>

      <section className="nx-sec">
        <div className="nx-wrap">
          <p className="nx-kicker" data-rv>{t('out.kicker', 'Sau 6 tuần, bạn sẽ')}</p>
          <h2 data-rv>{t('out.title', 'Tự tay làm được 4 việc')}</h2>
          <div className="nx-outs">
            {OUTCOMES.map((o, i) => (
              <article key={i} data-rv style={{ ['--d' as string]: `${i * 80}ms` }}><span>0{i + 1}</span><h3>{t(`out.${i}.title`, o.t)}</h3><p>{t(`out.${i}.text`, o.d, { multiline: true })}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section className="nx-sec nx-sec--ink" id="lo-trinh">
        <div className="nx-wrap">
          <p className="nx-kicker" data-rv>{t('road.kicker', 'Lộ trình')}</p>
          <h2 data-rv>{t('road.title', 'Sáu tuần, sáu bước rõ ràng')}</h2>
          <ol className="nx-road">
            {WEEKS.map((w, i) => (
              <li key={i} data-rv style={{ ['--d' as string]: `${i * 70}ms` }}><span>{t(`road.${i}.week`, w.w)}</span><h3>{t(`road.${i}.title`, w.t)}</h3><p>{t(`road.${i}.text`, w.d, { multiline: true })}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="nx-sec">
        <div className="nx-wrap nx-mentors">
          <div data-rv><p className="nx-kicker">{t('men.kicker', 'Người dẫn đường')}</p><h2>{t('men.title', 'Học từ người đang làm')}</h2></div>
          {MENTORS.map((m, i) => (
            <article key={i} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
              <div className="nx-mentor__art" aria-hidden="true"><span>{s(`men.${i}.name`, m.n).split(' ').pop()![0]}</span></div>
              <div><h3>{t(`men.${i}.name`, m.n)}</h3><p className="nx-mentor__r">{t(`men.${i}.role`, m.r)}</p><p>{t(`men.${i}.note`, m.s)}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="nx-sec nx-sec--soft" id="hoc-phi">
        <div className="nx-wrap">
          <h2 className="nx-center" data-rv>{t('price.title', 'Chọn cách học hợp với bạn')}</h2>
          <div className="nx-plans">
            {PLANS.map((p, i) => (
              <article key={i} className={`nx-plan${p.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                {p.hot && <span className="nx-plan__flag">{t('price.flag', 'Khuyên dùng')}</span>}
                <h3>{t(`price.${i}.name`, p.n)}</h3>
                <p className="nx-plan__price"><b>{t(`price.${i}.price`, p.p)}</b><s>{t(`price.${i}.was`, p.was)}</s></p>
                <ul>{p.f.map((f, j) => <li key={j}>{t(`price.${i}.f.${j}`, f)}</li>)}</ul>
                <a className={`nx-btn${p.hot ? '' : ' nx-btn--ghost'}`} href="#dang-ky">{t('price.cta', 'Chọn gói này')}</a>
              </article>
            ))}
          </div>
          <p className="nx-guarantee" data-rv><b>{t('guar.title', 'Cam kết hoàn tiền 100%')}</b> {t('guar.text', 'Làm đủ bài tập mà chiến dịch không cải thiện, Nexa hoàn lại toàn bộ học phí.')}</p>
        </div>
      </section>

      <section className="nx-sec" id="hoi-dap">
        <div className="nx-wrap nx-faq">
          <h2 data-rv>{t('faq.title', 'Câu hỏi thường gặp')}</h2>
          <div>
            {FAQ.map((f, i) => (
              <details key={i} data-rv style={{ ['--d' as string]: `${i * 60}ms` }} open={i === 0}><summary>{t(`faq.${i}.q`, f.q)}</summary><p>{t(`faq.${i}.a`, f.a, { multiline: true })}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="nx-cta" id="dang-ky">
        <div className="nx-wrap nx-cta__grid">
          <div data-rv><h2>{t('cta.title1', 'Giữ chỗ K12')} <mark>{t('cta.title2', 'giá −30%')}</mark></h2><p className="nx-muted">{t('cta.lead', 'Để lại thông tin, tư vấn viên gọi lại trong 15 phút để xếp lớp và gửi lịch học chi tiết.', { multiline: true })}</p></div>
          <DemoForm className="nx-form" done={s('form.done', 'Đã giữ chỗ! Đây là form minh hoạ — trên website thật, thông tin sẽ về thẳng Zalo và email của trung tâm.')}>
            <input name="name" required placeholder={s('form.name', 'Họ và tên')} aria-label={s('form.name', 'Họ và tên')} />
            <input name="phone" required inputMode="tel" placeholder={s('form.phone', 'Số điện thoại / Zalo')} aria-label={s('form.phone', 'Số điện thoại / Zalo')} />
            <input name="email" type="email" placeholder={s('form.email', 'Email nhận tài liệu')} aria-label={s('form.email', 'Email nhận tài liệu')} />
            <select name="plan" aria-label={s('form.plan', 'Gói học')} defaultValue="1">{PLANS.map((p, i) => <option key={i} value={i}>{s(`price.${i}.name`, p.n)}</option>)}</select>
            <button className="nx-btn" type="submit">{t('form.submit', 'Giữ chỗ ngay')}</button>
          </DemoForm>
        </div>
      </section>
      <footer className="nx-foot"><span className="nx-logo">{logo}</span><p>{t('foot', 'Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.')}</p></footer>
    </main>
  );
}
