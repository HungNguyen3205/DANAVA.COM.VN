/** Landing page "Bếp Lửa Hội An" — nhà hàng nướng, một mục tiêu: giữ bàn (app/demo/bep-lua.css). Mọi chữ: txt.demo.bl.* (sửa + dịch). */
import { Countdown, DemoFx, DemoForm } from './fx';
import { demoText } from './text';

const SETS = [
  { n: 'Set Đôi Lửa', who: '2 người', p: '499K', was: '620K', f: ['Ba chỉ bò Mỹ sốt tiêu Hội An', 'Mực trứng nướng muối ớt', 'Rau rừng, bánh tráng, nước chấm nhà làm', '2 ly trà gừng mật ong'] },
  { n: 'Set Sum Vầy', who: '4 người', p: '899K', was: '1.150K', hot: true, f: ['Sườn non nướng mật ong rừng', 'Bò cuộn nấm kim châm', 'Hàu nướng mỡ hành · Tôm sú nướng muối', 'Lẩu riêu cua đồng', '1 bình rượu ngô ủ chum'] },
  { n: 'Set Đại Tiệc', who: '8 người', p: '1.690K', was: '2.200K', f: ['Mọi món của Set Sum Vầy, gấp đôi', 'Gà đồi nướng lá chanh nguyên con', 'Cơm cháy chà bông', 'Bàn riêng sân vườn, trang trí sinh nhật'] }
];
const WHY = [
  { k: '01', t: 'Than nhãn, lửa thật', d: 'Không bếp điện. Than nhãn giữ nhiệt đều, thịt chín tới, thơm khói nhẹ.' },
  { k: '02', t: 'Ướp theo công thức nhà', d: 'Ba thế hệ nướng ở phố cổ. Mật ong rừng, sả, tiêu Tiên Phước.' },
  { k: '03', t: 'Nhân viên nướng giúp', d: 'Bạn chỉ việc trò chuyện. Mỗi bàn có người nướng và đổi vỉ.' },
  { k: '04', t: 'Sân vườn 120 chỗ', d: 'Có phòng riêng 20 khách, chỗ đậu ô tô, khu chơi cho bé.' }
];
const REVIEWS = [
  { q: 'Sườn mật ong ngon nhất mình từng ăn ở Hội An. Nhân viên nướng giúp nên cả nhà chỉ việc ăn và nói chuyện.', n: 'Chị Thảo', w: 'Đặt Set Sum Vầy · Google' },
  { q: 'Đặt bàn trên trang 2 phút, tới nơi có bàn sân vườn đẹp, còn được tặng bánh sinh nhật cho mẹ.', n: 'Anh Quân', w: 'Đặt Set Đại Tiệc · Facebook' },
  { q: 'Giá set rất hợp lý, 4 người ăn no căng. Hàu nướng mỡ hành phải gọi thêm lần hai.', n: 'Bạn Linh', w: 'Đặt Set Sum Vầy · TripAdvisor' }
];
const TIMES = ['17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30'];

export function BepLuaDemo() {
  const { t, s, n } = demoText('bl', 'Bếp Lửa Hội An');
  const logo = <><span aria-hidden="true">火</span>{t('logo', 'Bếp Lửa')}</>;
  return (
    <main className="bl">
      <DemoFx />
      <header className="bl-nav">
        <a className="bl-logo" href="#top">{logo}</a>
        <p className="bl-nav__hot">{t('nav.hot', 'Ưu đãi set nướng −25% cuối tuần')}</p>
        <a className="bl-btn bl-btn--sm" href="#giu-ban">{t('nav.cta', 'Giữ bàn')}</a>
      </header>

      <section className="bl-hero" id="top">
        <div className="bl-smoke" aria-hidden="true"><i /><i /><i /></div>
        <div className="bl-wrap bl-hero__grid">
          <div className="bl-hero__copy">
            <p className="bl-script">{t('hero.script', 'quán nướng phố Hội')}</p>
            <h1>{t('hero.title1', 'Set nướng 4 người')} <em>{t('hero.title2', 'chỉ 899K')}</em></h1>
            <p className="bl-lead">{t('hero.lead', 'Than nhãn, sườn mật ong rừng, hàu nướng mỡ hành và lẩu riêu cua. Có người nướng giúp tại bàn — cả nhà chỉ việc ăn và trò chuyện.', { multiline: true })}</p>
            <div className="bl-hero__offer">
              <p>{t('hero.ends', 'Ưu đãi giữ bàn online kết thúc sau')}</p>
              <Countdown days={3} className="bl-count" labels={[s('count.d', 'Ngày'), s('count.h', 'Giờ'), s('count.m', 'Phút'), s('count.s', 'Giây')]} />
            </div>
            <div className="bl-row"><a className="bl-btn" href="#giu-ban">{t('hero.cta', 'Giữ bàn ngay — không cần cọc')}</a><a className="bl-link" href="#set">{t('hero.more', 'Xem ba set nướng')} ↓</a></div>
            <ul className="bl-proof">
              <li><b>{n('proof.0.n', '4,9')}</b><span>{t('proof.0.label', '★ 2.300 đánh giá')}</span></li>
              <li><b>{n('proof.1.n', '18')}</b><span>{t('proof.1.label', 'năm giữ lửa')}</span></li>
              <li><b>{n('proof.2.n', '120')}</b><span>{t('proof.2.label', 'chỗ sân vườn')}</span></li>
            </ul>
          </div>
          <div className="bl-plate" aria-hidden="true">
            <div className="bl-plate__grill">{Array.from({ length: 7 }).map((_, i) => <i key={i} />)}</div>
            <span className="bl-plate__m bl-plate__m--1" /><span className="bl-plate__m bl-plate__m--2" /><span className="bl-plate__m bl-plate__m--3" /><span className="bl-plate__m bl-plate__m--4" />
            <span className="bl-plate__stamp">{t('plate.stamp', '−25%')}</span>
          </div>
        </div>
      </section>

      <section className="bl-sec" id="set">
        <div className="bl-wrap">
          <p className="bl-kicker" data-rv>{t('sets.kicker', 'Chọn set theo số người')}</p>
          <h2 data-rv>{t('sets.title', 'Ba set, một ngọn lửa')}</h2>
          <div className="bl-sets">
            {SETS.map((x, i) => (
              <article key={i} className={`bl-set${x.hot ? ' is-hot' : ''}`} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                {x.hot && <span className="bl-set__flag">{t('sets.flag', 'Được đặt nhiều nhất')}</span>}
                <p className="bl-set__who">{t(`sets.${i}.who`, x.who)}</p>
                <h3>{t(`sets.${i}.name`, x.n)}</h3>
                <p className="bl-set__price"><b>{t(`sets.${i}.price`, x.p)}</b><s>{t(`sets.${i}.was`, x.was)}</s></p>
                <ul>{x.f.map((f, j) => <li key={j}>{t(`sets.${i}.f.${j}`, f)}</li>)}</ul>
                <a className={`bl-btn${x.hot ? '' : ' bl-btn--line'}`} href="#giu-ban">{t('sets.cta', 'Giữ bàn với set này')}</a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bl-sec bl-sec--paper">
        <div className="bl-wrap bl-why">
          <h2 data-rv>{t('why.title1', 'Vì sao khách')} <em>{t('why.title2', 'quay lại')}</em></h2>
          <ol>
            {WHY.map((w, i) => (
              <li key={i} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}><span>{w.k}</span><div><h3>{t(`why.${i}.title`, w.t)}</h3><p>{t(`why.${i}.text`, w.d, { multiline: true })}</p></div></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bl-sec">
        <div className="bl-wrap">
          <h2 className="bl-center" data-rv>{t('rev.title', 'Khách nói gì sau bữa nướng')}</h2>
          <div className="bl-revs">
            {REVIEWS.map((r, i) => (
              <figure key={i} data-rv style={{ ['--d' as string]: `${i * 100}ms` }}>
                <p className="bl-stars" aria-label="5 sao">★★★★★</p>
                <blockquote>{t(`rev.${i}.quote`, r.q, { multiline: true })}</blockquote>
                <figcaption><b>{t(`rev.${i}.name`, r.n)}</b><span>{t(`rev.${i}.where`, r.w)}</span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="bl-book" id="giu-ban">
        <div className="bl-wrap bl-book__grid">
          <div data-rv>
            <p className="bl-script">{t('book.script', 'hẹn bạn tối nay')}</p>
            <h2>{t('book.title', 'Giữ bàn trong 30 giây')}</h2>
            <p className="bl-muted">{t('book.lead', 'Không cần đặt cọc. Nhà hàng gọi xác nhận trong 10 phút và giữ bàn tới 15 phút sau giờ hẹn.', { multiline: true })}</p>
            <p className="bl-book__addr">{t('book.addr', '68 Trần Phú, Minh An, Hội An · Mở cửa 16:00 – 23:00')}</p>
          </div>
          <DemoForm className="bl-form" done={s('form.done', 'Đã nhận yêu cầu giữ bàn! Đây là form minh hoạ — trên website thật, yêu cầu sẽ về thẳng Zalo và email của nhà hàng.')}>
            <input name="name" required placeholder={s('form.name', 'Họ và tên')} aria-label={s('form.name', 'Họ và tên')} />
            <input name="phone" required inputMode="tel" placeholder={s('form.phone', 'Số điện thoại')} aria-label={s('form.phone', 'Số điện thoại')} />
            <div className="bl-form__row">
              <input name="date" type="date" required aria-label={s('form.date', 'Ngày')} />
              <select name="time" aria-label={s('form.time', 'Giờ')} defaultValue="18:30">{TIMES.map(x => <option key={x}>{x}</option>)}</select>
            </div>
            <div className="bl-form__row">
              <select name="set" aria-label={s('form.set', 'Set nướng')} defaultValue="1">{SETS.map((x, i) => <option key={i} value={i}>{s(`sets.${i}.name`, x.n)} · {s(`sets.${i}.price`, x.p)}</option>)}</select>
              <input name="guests" type="number" min={1} max={40} defaultValue={4} aria-label={s('form.guests', 'Số khách')} />
            </div>
            <button className="bl-btn" type="submit">{t('form.submit', 'Giữ bàn ngay')}</button>
            <p className="bl-form__note">{t('form.note', '🔥 Hôm nay còn 6 bàn sân vườn')}</p>
          </DemoForm>
        </div>
      </section>
      <footer className="bl-foot"><span className="bl-logo">{logo}</span><p>{t('foot', 'Thương hiệu minh hoạ — mẫu landing page do DANAVA thiết kế.')}</p></footer>
      <a className="bl-sticky" href="#giu-ban">{t('sticky', 'Giữ bàn set 899K')} →</a>
    </main>
  );
}
