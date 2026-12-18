/** Website "Nhịp Club" — fitness & thermal spa: trang chủ, giới thiệu, gói tập & liệu trình, tin tức, liên hệ. CSS: app/demo/web/web-gym-spa.css (.ws04-*) */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Countdown, DemoForm, DemoFx } from '../../fx';
import { B, Ico, Logo, d, ini } from './ui';

const NAV: [string, string][] = [['', 'Trang chủ'], ['gioi-thieu', 'Câu chuyện'], ['dich-vu', 'Gói tập & liệu trình'], ['tin-tuc', 'Nhật ký Nhịp'], ['lien-he', 'Liên hệ']];

/* ---------- Minh hoạ ---------- */
function Aurora() {
  return (
    <div className="ws04-aurora" aria-hidden="true">
      <i className="ws04-aurora__a" /><i className="ws04-aurora__b" /><i className="ws04-aurora__c" />
      <svg className="ws04-aurora__stars" viewBox="0 0 400 200" preserveAspectRatio="none">
        {Array.from({ length: 34 }, (_, i) => <circle key={i} cx={(i * 97) % 400} cy={(i * 53) % 190} r={i % 5 ? .6 : 1.2} fill="#fff" opacity={.3 + (i % 4) * .15} />)}
      </svg>
    </div>
  );
}

/** Quả cầu nhịp: vòng thở + sóng tim chuyển thành gợn nước */
function Orb() {
  return (
    <div className="ws04-orb" aria-hidden="true">
      <svg viewBox="0 0 520 520">
        <defs>
          <radialGradient id="ws04orb" cx="38%" cy="32%" r="70%"><stop offset="0" stopColor="#fff6ee" /><stop offset=".35" stopColor="#ffc6b0" /><stop offset=".7" stopColor="#9f83ff" /><stop offset="1" stopColor="#3a2a86" /></radialGradient>
          <linearGradient id="ws04pl" x1="0" x2="1"><stop offset="0" stopColor="#ff8f73" /><stop offset=".5" stopColor="#fff" /><stop offset="1" stopColor="#7fe3c8" /></linearGradient>
          <clipPath id="ws04clip"><circle cx="260" cy="260" r="170" /></clipPath>
        </defs>
        {[250, 222, 196].map((r, i) => <circle key={r} className={`ws04-orb__ring ws04-orb__ring--${i}`} cx="260" cy="260" r={r} fill="none" stroke="#fff" strokeOpacity={.14 + i * .06} strokeDasharray={i === 1 ? '2 10' : undefined} />)}
        <circle cx="260" cy="260" r="170" fill="url(#ws04orb)" />
        <g clipPath="url(#ws04clip)">
          <path className="ws04-orb__water" d="M60 330c40-20 70 20 110 0s70 20 110 0 70 20 110 0 70 20 110 0v200H60z" fill="#7fe3c8" opacity=".55" />
          <path className="ws04-orb__water ws04-orb__water--2" d="M40 350c40-18 70 18 110 0s70 18 110 0 70 18 110 0 70 18 110 0v200H40z" fill="#4fc7b0" opacity=".5" />
          <ellipse cx="200" cy="190" rx="70" ry="40" fill="#fff" opacity=".28" />
        </g>
        <path className="ws04-orb__pulse" d="M40 262h120l22-58 34 120 30-92 20 30h44c20 0 30-14 50-14s30 14 50 14 30-14 50-14 30 14 60 14" fill="none" stroke="url(#ws04pl)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        {[[96, 120, '#ffd8c9'], [440, 150, '#c8b8ff'], [420, 410, '#a8f0de'], [110, 420, '#ffb59f']].map(([x, y, c], i) => <circle key={i} className="ws04-orb__dot" style={d(i * 600)} cx={x} cy={y} r={i % 2 ? 9 : 6} fill={c as string} />)}
      </svg>
      <span className="ws04-orb__tag ws04-orb__tag--1"><Ico n="flame" s={16} />Sauna 85°C · còn 4 chỗ</span>
      <span className="ws04-orb__tag ws04-orb__tag--2"><Ico n="pulse" s={16} />HIIT 18:30 · 12/16</span>
      <span className="ws04-orb__tag ws04-orb__tag--3"><Ico n="drop" s={16} />Bể lạnh 8°C</span>
    </div>
  );
}

function Wave({ flip, c = '#fbf5ee' }: { flip?: boolean; c?: string }) {
  return <svg className={`ws04-wave${flip ? ' ws04-wave--flip' : ''}`} viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60c160-40 320-40 480 0s320 40 480 0 320-40 480 0v30H0z" fill={c} /></svg>;
}

/** Ảnh minh hoạ bằng CSS — dùng cho bài viết, gói, đội ngũ */
const Art = ({ k, className = '' }: { k: number; className?: string }) => (
  <div className={`ws04-art ws04-art--${k % 6} ${className}`} aria-hidden="true"><i /><i /><i /></div>
);

/* ---------- Khung ---------- */
function Header({ page }: { page: string }) {
  return (
    <header className="ws04-hd">
      <Link href={B} aria-label="Nhịp Club — trang chủ"><Logo light /></Link>
      <nav className="ws04-hd__nav">
        {NAV.map(([p, l]) => <Link key={p} href={`${B}${p ? p + '/' : ''}`} aria-current={p === page ? 'page' : undefined}>{l}</Link>)}
      </nav>
      <Link href={`${B}lien-he/`} className="ws04-btn ws04-btn--glow">Tập thử miễn phí</Link>
      <span className="ws04-hd__burger" aria-hidden="true"><Ico n="menu" /></span>
    </header>
  );
}

function Footer() {
  return (
    <footer className="ws04-ft">
      <Aurora />
      <div className="ws04-ft__cta" data-rv="">
        <p className="ws04-kick">Ưu đãi khai trương cơ sở Thảo Điền</p>
        <h2>Một nhịp tập.<br /><em>Một nhịp thở.</em></h2>
        <Countdown days={5} className="ws04-cd" />
        <Link href={`${B}lien-he/`} className="ws04-btn ws04-btn--glow">Giữ chỗ giá 2026 <Ico n="arrow" s={16} /></Link>
      </div>
      <div className="ws04-ft__grid">
        <div><Logo light /><p>Câu lạc bộ tập luyện & phục hồi trị liệu nhiệt. Tập đủ mạnh, nghỉ đủ sâu — trong cùng một nhịp.</p></div>
        <div><h4>Khám phá</h4>{NAV.map(([p, l]) => <Link key={p} href={`${B}${p ? p + '/' : ''}`}>{l}</Link>)}</div>
        <div><h4>Cơ sở</h4><p>12 Quốc Hương, Thảo Điền, TP. Thủ Đức</p><p>88 Trần Phú, Hải Châu, Đà Nẵng</p></div>
        <div><h4>Giờ mở cửa</h4><p>Gym: 05:00 – 23:00</p><p>Spa & nhiệt: 08:00 – 22:00</p><p className="ws04-ft__hot">1900 6868 · hello@nhipclub.vn</p></div>
      </div>
      <p className="ws04-ft__copy">© 2026 Nhịp Club · Thương hiệu minh hoạ cho mẫu website của DANAVA</p>
    </footer>
  );
}

function PageHero({ kick, title, em, sub, children }: { kick: string; title: string; em: string; sub: string; children?: ReactNode }) {
  return (
    <section className="ws04-ph">
      <Aurora />
      <div className="ws04-ph__in">
        <p className="ws04-kick" data-rv="">{kick}</p>
        <h1 data-rv="" style={d(100)}>{title} <em>{em}</em></h1>
        <p className="ws04-ph__sub" data-rv="" style={d(200)}>{sub}</p>
        {children}
      </div>
      <Wave />
    </section>
  );
}

/* ---------- Dữ liệu ---------- */
const PKGS = [
  { k: 'gym', t: 'Nhịp Mở', p: '890.000', u: '/tháng', tag: 'Phổ biến', i: 'dumbbell', f: ['Khu tạ & cardio 05:00–23:00', '8 lớp nhóm / tháng', 'Tủ đồ & khăn'], c: 'violet' },
  { k: 'combo', t: 'Nhịp Trọn', p: '1.690.000', u: '/tháng', tag: 'Đáng giá nhất', i: 'spark', f: ['Toàn bộ khu gym & lớp nhóm', 'Sauna, hơi nước, bể lạnh không giới hạn', '1 liệu trình massage 60′ / tháng'], c: 'peach', hot: true },
  { k: 'pt', t: 'PT 1:1 — 24 buổi', p: '9.600.000', u: '/khoá', tag: 'Có InBody', i: 'pulse', f: ['Huấn luyện viên chứng chỉ quốc tế', 'Đo InBody mỗi 4 tuần', 'Thực đơn theo mục tiêu'], c: 'violet' },
  { k: 'spa', t: 'Liệu trình Hồi Sương', p: '1.250.000', u: '/90 phút', tag: 'Thư giãn sâu', i: 'leaf', f: ['Xông thảo mộc & tẩy da muối hồng', 'Massage đá ấm toàn thân', 'Trà gừng mật ong'], c: 'mint' },
  { k: 'spa', t: 'Phục hồi Thể thao', p: '890.000', u: '/60 phút', tag: 'Sau buổi tập', i: 'drop', f: ['Massage mô sâu nhóm cơ lớn', 'Giãn cơ hỗ trợ', 'Ngâm bể lạnh 3 phút'], c: 'mint' },
  { k: 'combo', t: 'Thẻ Bình Minh — 12 tháng', p: '16.900.000', u: '/năm', tag: 'Tiết kiệm 17%', i: 'star', f: ['Quyền lợi Nhịp Trọn cả năm', 'Bảo lưu 60 ngày', '6 buổi PT tặng kèm'], c: 'peach' },
];
const POSTS = [
  ['Phục hồi', 'Tắm tương phản nóng – lạnh: 3 vòng là đủ hay cần nhiều hơn?', '16/12/2026', '6 phút đọc'],
  ['Tập luyện', 'Lịch tập 3 buổi/tuần cho người bận rộn mà vẫn tăng cơ', '14/12/2026', '8 phút đọc'],
  ['Dinh dưỡng', 'Bữa sau tập: đạm bao nhiêu là đủ với người Việt?', '11/12/2026', '5 phút đọc'],
  ['Sự kiện', 'Đêm Sauna Giáng Sinh — nhạc acoustic & trà quế', '09/12/2026', '3 phút đọc'],
  ['Câu chuyện', 'Chị Thu Hà giảm 9 kg sau 5 tháng — không ăn kiêng khắc nghiệt', '05/12/2026', '7 phút đọc'],
  ['Phục hồi', 'Giấc ngủ sâu hơn nhờ 20 phút xông hơi buổi tối', '02/12/2026', '4 phút đọc'],
];

/* ---------- Trang ---------- */
function Home() {
  return (
    <>
      <section className="ws04-hero">
        <Aurora />
        <div className="ws04-hero__in">
          <div className="ws04-hero__copy">
            <p className="ws04-kick" data-rv="">Fitness & Thermal Club · Thảo Điền</p>
            <h1 data-rv="" style={d(120)}>Tập thật mạnh.<br /><em>Thả thật sâu.</em></h1>
            <p className="ws04-hero__lead" data-rv="" style={d(240)}>Nhịp Club gói gọn cả hai nửa của một cơ thể khoẻ: sàn tập 1.200 m² cho những ngày bùng nổ, và khu trị liệu nhiệt — sauna, hơi nước, bể lạnh — cho những tối cần lặng lại.</p>
            <div className="ws04-hero__cta" data-rv="" style={d(360)}>
              <Link href={`${B}dich-vu/`} className="ws04-btn ws04-btn--glow">Chọn gói của bạn <Ico n="arrow" s={16} /></Link>
              <Link href={`${B}gioi-thieu/`} className="ws04-btn ws04-btn--glass">Dạo một vòng câu lạc bộ</Link>
            </div>
            <div className="ws04-hero__live" data-rv="" style={d(480)}>
              <span className="ws04-live"><i />Đang mở</span>
              <span><b>63</b> người đang tập</span><span><b>11</b> chỗ sauna trống</span>
            </div>
          </div>
          <Orb />
        </div>
        <Wave />
      </section>

      <div className="ws04-marq" aria-hidden="true"><div>{[0, 1].map(k => <p key={k}>{['HIIT Bình Minh', 'Yoga Dòng Chảy', 'Sauna Phần Lan', 'Bể Lạnh 8°C', 'Đạp Xe Ánh Sáng', 'Massage Đá Ấm', 'Boxing Nhịp Đôi', 'Thiền Hơi Nước'].map(t => <span key={t}>{t}<Ico n="spark" s={14} /></span>)}</p>)}</div></div>

      <section className="ws04-sec ws04-duo">
        <header className="ws04-sh" data-rv=""><p className="ws04-kick">Hai nửa của một nhịp</p><h2>Cơ thể cần <em>căng</em> rồi mới biết <em>chùng</em>.</h2></header>
        <div className="ws04-duo__g">
          <article className="ws04-duo__c ws04-duo__c--fire" data-rv="">
            <div className="ws04-duo__art"><svg viewBox="0 0 300 160" aria-hidden="true"><path d="M0 110h70l18-60 30 100 26-80 20 40h136" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
            <p className="ws04-duo__n">01 — Bùng</p>
            <h3>Sàn tập & lớp nhóm</h3>
            <p>Khu tạ tự do Eleiko, 40 máy cardio, phòng đạp xe ánh sáng và 46 lớp nhóm mỗi tuần — từ HIIT đến boxing.</p>
            <ul><li><Ico n="check" s={16} />Huấn luyện viên trực sàn miễn phí</li><li><Ico n="check" s={16} />Đo InBody khi đăng ký</li></ul>
          </article>
          <article className="ws04-duo__c ws04-duo__c--mist" data-rv="" style={d(150)}>
            <div className="ws04-duo__art"><svg viewBox="0 0 300 160" aria-hidden="true">{[0, 1, 2].map(i => <path key={i} className="ws04-steam" style={d(i * 500)} d={`M${100 + i * 50} 150c-20-30 20-50 0-80s20-50 0-70`} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".8" />)}</svg></div>
            <p className="ws04-duo__n">02 — Lặng</p>
            <h3>Trị liệu nhiệt & spa</h3>
            <p>Sauna gỗ thông Phần Lan, phòng hơi thảo mộc, bể lạnh 8°C và 9 phòng trị liệu cho massage phục hồi thể thao.</p>
            <ul><li><Ico n="check" s={16} />Nghi thức nóng – lạnh có hướng dẫn</li><li><Ico n="check" s={16} />Trà thảo mộc miễn phí</li></ul>
          </article>
        </div>
      </section>

      <section className="ws04-sec ws04-day">
        <header className="ws04-sh" data-rv=""><p className="ws04-kick">Một ngày ở Nhịp</p><h2>Từ tia nắng đầu tiên <em>đến hơi ấm cuối ngày</em></h2></header>
        <ol className="ws04-day__rail">
          {[['05:30', 'HIIT Bình Minh', 'Đốt năng lượng 45 phút khi thành phố còn ngủ.', 'flame'], ['07:00', 'Yoga Dòng Chảy', 'Mở khớp, thả lưng trước giờ làm.', 'leaf'], ['12:15', 'Express 30′', 'Lớp tạ ngắn giờ nghỉ trưa.', 'dumbbell'], ['18:30', 'Boxing Nhịp Đôi', 'Đánh cặp, giải toả cả ngày dài.', 'pulse'], ['20:30', 'Nghi thức Nóng – Lạnh', 'Sauna 85°C · bể lạnh · nghỉ 10 phút.', 'drop'], ['21:30', 'Thiền Hơi Nước', 'Thở chậm trong phòng hơi thảo mộc.', 'wave']].map(([t, h, p, i], k) => (
            <li key={t} data-rv="" style={d(k * 90)}><time>{t}</time><span className="ws04-day__ic"><Ico n={i} /></span><b>{h}</b><p>{p}</p></li>
          ))}
        </ol>
      </section>

      <section className="ws04-stats">
        {[['1.200', 'm² sàn tập'], ['46', 'lớp nhóm / tuần'], ['3.400', 'hội viên đang tập'], ['4,9', 'điểm đánh giá Google']].map(([n, l], i) => (
          <div key={l} data-rv="" style={d(i * 100)}><b data-count="">{n}</b><span>{l}</span></div>
        ))}
      </section>

      <section className="ws04-sec">
        <header className="ws04-sh ws04-sh--row" data-rv=""><div><p className="ws04-kick">Gói nổi bật</p><h2>Chọn nhịp <em>hợp với bạn</em></h2></div><Link href={`${B}dich-vu/`} className="ws04-link">Xem tất cả gói <Ico n="arrow" s={16} /></Link></header>
        <div className="ws04-pk">{PKGS.slice(0, 3).map((p, i) => <PkgCard key={p.t} p={p} i={i} />)}</div>
      </section>

      <section className="ws04-sec ws04-quote" data-rv="">
        <div className="ws04-quote__art"><Art k={2} /></div>
        <blockquote>
          <p>“Trước đây tôi tập xong là về, người mỏi rã. Ở Nhịp, tôi học cách phục hồi — giờ 6 giờ sáng vẫn dậy tập mà không thấy nặng nề.”</p>
          <footer><span className="ws04-av">{ini('Lê Hoàng Nam')}</span><b>Lê Hoàng Nam</b><small>Kỹ sư phần mềm · hội viên 2 năm</small></footer>
        </blockquote>
      </section>
    </>
  );
}

function PkgCard({ p, i }: { p: (typeof PKGS)[number]; i: number }) {
  return (
    <article className={`ws04-pc ws04-pc--${p.c}${p.hot ? ' ws04-pc--hot' : ''}`} data-rv="" style={d(i * 100)}>
      <div className="ws04-pc__top"><span className="ws04-pc__ic"><Ico n={p.i} s={22} /></span><span className="ws04-pc__tag">{p.tag}</span></div>
      <h3>{p.t}</h3>
      <p className="ws04-pc__price"><b>{p.p}</b>₫<small>{p.u}</small></p>
      <ul>{p.f.map(f => <li key={f}><Ico n="check" s={15} />{f}</li>)}</ul>
      <Link href={`${B}lien-he/`} className={`ws04-btn ${p.hot ? 'ws04-btn--glow' : 'ws04-btn--line'}`}>Đăng ký gói</Link>
    </article>
  );
}

function About() {
  return (
    <>
      <PageHero kick="Câu chuyện của Nhịp" title="Chúng tôi tin cơ thể" em="cũng cần được nghỉ ngơi." sub="Từ một phòng tập 200 m² ở Đà Nẵng năm 2019, Nhịp Club lớn lên cùng một ý tưởng đơn giản: tập luyện chỉ trọn vẹn khi đi cùng phục hồi." />
      <section className="ws04-sec ws04-story">
        <div className="ws04-story__art" data-rv=""><Art k={1} className="ws04-art--tall" /><span className="ws04-story__badge"><b>7</b>năm giữ nhịp</span></div>
        <div data-rv="" style={d(150)}>
          <p className="ws04-kick">Triết lý</p>
          <h2>Căng — chùng — <em>lặp lại.</em></h2>
          <p>Cơ bắp không lớn lên trong lúc tập, mà trong lúc nghỉ. Vì vậy mỗi hội viên ở Nhịp đều có một “nhịp” riêng: bao nhiêu buổi tập, bao nhiêu lần xông, ngủ bao nhiêu giờ — được huấn luyện viên và chuyên viên trị liệu cùng theo dõi.</p>
          <div className="ws04-vals">
            {[['pulse', 'Khoa học', 'Đo, ghi, điều chỉnh.'], ['leaf', 'Dịu dàng', 'Không ép, không phán xét.'], ['users', 'Cộng đồng', 'Tập cùng nhau, nghỉ cùng nhau.']].map(([i, h, p]) => <div key={h}><Ico n={i} /><b>{h}</b><span>{p}</span></div>)}
          </div>
        </div>
      </section>
      <section className="ws04-sec ws04-tl">
        <header className="ws04-sh" data-rv=""><p className="ws04-kick">Hành trình</p><h2>Bảy năm, <em>bốn cột mốc</em></h2></header>
        <div className="ws04-tl__line">
          {[['2019', 'Phòng tập đầu tiên', '200 m² trên đường Trần Phú, Đà Nẵng — 80 hội viên đầu tiên.'], ['2021', 'Phòng sauna đầu tiên', 'Đưa nghi thức nóng – lạnh Bắc Âu về Việt Nam.'], ['2024', 'Nhịp Đà Nẵng mở rộng', '900 m², thêm 6 phòng trị liệu và bể lạnh.'], ['2026', 'Nhịp Thảo Điền', '1.200 m² sàn tập, khu nhiệt 400 m² bên sông Sài Gòn.']].map(([y, h, p], i) => (
            <div key={y} className="ws04-tl__it" data-rv="" style={d(i * 120)}><b>{y}</b><i /><h3>{h}</h3><p>{p}</p></div>
          ))}
        </div>
      </section>
      <section className="ws04-sec ws04-team">
        <header className="ws04-sh" data-rv=""><p className="ws04-kick">Những người giữ nhịp</p><h2>Đội ngũ <em>huấn luyện & trị liệu</em></h2></header>
        <div className="ws04-team__g">
          {[['Trần Quốc Bảo', 'Head Coach · NSCA-CPT', 'Sức mạnh & thể hình'], ['Nguyễn Mai Anh', 'Trưởng khu trị liệu', 'Massage thể thao · 12 năm'], ['Phạm Gia Huy', 'HLV HIIT & Boxing', 'Cựu VĐV quyền anh'], ['Võ Thanh Trúc', 'Chuyên viên dinh dưỡng', 'Cử nhân Dinh dưỡng ĐH Y Dược']].map(([n, r, s], i) => (
            <article key={n} className="ws04-tm" data-rv="" style={d(i * 100)}>
              <div className={`ws04-tm__pic ws04-tm__pic--${i}`}><span>{ini(n)}</span></div>
              <h3>{n}</h3><p>{r}</p><small>{s}</small>
            </article>
          ))}
        </div>
      </section>
      <section className="ws04-sec ws04-zones" data-rv="">
        <header className="ws04-sh"><p className="ws04-kick">Bản đồ câu lạc bộ</p><h2>Ba tầng, <em>ba trạng thái</em></h2></header>
        <div className="ws04-zones__g">
          {[['Tầng 3', 'Lặng', 'Sauna · hơi nước · bể lạnh · 9 phòng trị liệu · sân thượng thiền', 'mint'], ['Tầng 2', 'Nhịp', '4 phòng lớp nhóm · phòng đạp xe ánh sáng · studio yoga', 'violet'], ['Tầng 1', 'Bùng', 'Khu tạ tự do · 40 máy cardio · khu functional · quầy dinh dưỡng', 'peach']].map(([f, n, p, c]) => (
            <div key={f} className={`ws04-zone ws04-zone--${c}`}><span>{f}</span><b>{n}</b><p>{p}</p></div>
          ))}
        </div>
      </section>
    </>
  );
}

function Services() {
  return (
    <>
      <PageHero kick="Gói tập & liệu trình" title="Chọn cách bạn" em="muốn khoẻ lên." sub="Tất cả gói đều gồm đo InBody, tủ đồ, khăn và trà thảo mộc. Đổi gói linh hoạt trong 14 ngày đầu.">
        <div className="ws04-chips" data-rv="" style={d(300)}>{['Tất cả', 'Gym & lớp nhóm', 'PT 1:1', 'Spa & trị liệu', 'Combo'].map((c, i) => <span key={c} className={i === 0 ? 'is-on' : ''}>{c}</span>)}</div>
      </PageHero>
      <section className="ws04-sec">
        <div className="ws04-bill" data-rv=""><span className="is-on">Theo tháng</span><span>Theo năm <em>−17%</em></span></div>
        <div className="ws04-pk ws04-pk--all">{PKGS.map((p, i) => <PkgCard key={p.t} p={p} i={i % 3} />)}</div>
      </section>
      <section className="ws04-sec ws04-ritual" data-rv="">
        <div>
          <p className="ws04-kick">Nghi thức đặc trưng</p>
          <h2>Vòng Nóng – Lạnh <em>72 phút</em></h2>
          <p>Được thiết kế cùng chuyên gia phục hồi thể thao, lặp 3 vòng để hệ thần kinh chuyển từ “chiến đấu” sang “nghỉ ngơi”.</p>
        </div>
        <ol>{[['Sauna 85°C', '12′', 'flame'], ['Bể lạnh 8°C', '2′', 'drop'], ['Nghỉ ấm', '10′', 'leaf'], ['Lặp ×3', '72′', 'wave']].map(([h, t, i], k) => <li key={h} style={d(k * 100)}><Ico n={i} s={22} /><b>{h}</b><span>{t}</span></li>)}</ol>
      </section>
      <section className="ws04-sec">
        <header className="ws04-sh" data-rv=""><p className="ws04-kick">So sánh nhanh</p><h2>Quyền lợi <em>từng gói</em></h2></header>
        <div className="ws04-cmp" data-rv="">
          <table>
            <thead><tr><th>Quyền lợi</th><th>Nhịp Mở</th><th className="is-hot">Nhịp Trọn</th><th>Thẻ Bình Minh</th></tr></thead>
            <tbody>
              {[['Khu gym & cardio', 1, 1, 1], ['Lớp nhóm', '8/tháng', 'Không giới hạn', 'Không giới hạn'], ['Sauna & bể lạnh', 0, 1, 1], ['Massage 60′', 0, '1/tháng', '1/tháng'], ['Buổi PT tặng', 0, 0, '6 buổi'], ['Bảo lưu', '15 ngày', '30 ngày', '60 ngày']].map(([q, ...v]) => (
                <tr key={q as string}><td>{q}</td>{v.map((x, i) => <td key={i} className={i === 1 ? 'is-hot' : ''}>{x === 1 ? <Ico n="check" s={18} /> : x === 0 ? '—' : x}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function News() {
  return (
    <>
      <PageHero kick="Nhật ký Nhịp" title="Đọc chậm," em="sống khoẻ." sub="Kiến thức tập luyện, phục hồi và dinh dưỡng — viết bởi đội ngũ huấn luyện viên và chuyên viên trị liệu của Nhịp." />
      <section className="ws04-sec">
        <article className="ws04-feat" data-rv="">
          <Art k={0} className="ws04-feat__art" />
          <div>
            <span className="ws04-tag">Nổi bật · Phục hồi</span>
            <h2>Tại sao người tập nặng nên ngâm lạnh — và khi nào thì không nên</h2>
            <p>Ngâm lạnh giảm đau cơ nhanh, nhưng nếu mục tiêu là tăng cơ, thời điểm ngâm quan trọng hơn bạn nghĩ. Chuyên viên Nguyễn Mai Anh giải thích cách sắp xếp trong tuần.</p>
            <div className="ws04-feat__by"><span className="ws04-av">{ini('Nguyễn Mai Anh')}</span><span><b>Nguyễn Mai Anh</b><small>18/12/2026 · 9 phút đọc</small></span></div>
          </div>
        </article>
        <div className="ws04-chips ws04-chips--dark" data-rv="">{['Tất cả', 'Tập luyện', 'Phục hồi', 'Dinh dưỡng', 'Câu chuyện', 'Sự kiện'].map((c, i) => <span key={c} className={i === 0 ? 'is-on' : ''}>{c}</span>)}</div>
        <div className="ws04-posts">
          {POSTS.map(([c, t, dt, r], i) => (
            <article key={t} className="ws04-post" data-rv="" style={d((i % 3) * 100)}>
              <Art k={i + 1} />
              <span className="ws04-tag">{c}</span>
              <h3>{t}</h3>
              <p><Ico n="cal" s={14} />{dt} · {r}</p>
            </article>
          ))}
        </div>
        <div className="ws04-pager" data-rv=""><span className="is-on">1</span><span>2</span><span>3</span><span>…</span><span>8</span></div>
      </section>
      <section className="ws04-sec ws04-news" data-rv="">
        <div><h2>Thư Chủ Nhật <em>từ Nhịp</em></h2><p>Mỗi tuần một bài tập, một công thức và một mẹo ngủ ngon. Không spam.</p></div>
        <DemoForm className="ws04-news__f" done="Cảm ơn bạn! Đây là form minh hoạ — trên website thật, email sẽ vào danh sách nhận thư của câu lạc bộ."><input type="email" placeholder="Email của bạn" required /><button type="submit" className="ws04-btn ws04-btn--glow">Đăng ký</button></DemoForm>
      </section>
    </>
  );
}

function Contact() {
  return (
    <>
      <PageHero kick="Liên hệ & tập thử" title="Ghé chơi một buổi," em="miễn phí." sub="Để lại thông tin, đội ngũ Nhịp sẽ gọi lại trong 15 phút để xếp lịch tập thử và một lần xông sauna." />
      <section className="ws04-sec ws04-ct">
        <div className="ws04-ct__form" data-rv="">
          <h2>Đặt buổi <em>tập thử</em></h2>
          <DemoForm className="ws04-form">
            <label><span>Họ và tên</span><input placeholder="Nguyễn Văn An" required /></label>
            <label><span>Số điện thoại</span><input placeholder="09xx xxx xxx" required /></label>
            <label><span>Cơ sở</span><select defaultValue="td"><option value="td">Thảo Điền, TP. Thủ Đức</option><option value="dn">Hải Châu, Đà Nẵng</option></select></label>
            <label><span>Bạn quan tâm</span><select defaultValue="combo"><option value="gym">Gym & lớp nhóm</option><option value="combo">Gym + trị liệu nhiệt</option><option value="spa">Spa & massage</option><option value="pt">Huấn luyện cá nhân</option></select></label>
            <label className="ws04-form__full"><span>Mục tiêu của bạn</span><textarea rows={3} placeholder="Ví dụ: giảm mỡ bụng, ngủ ngon hơn, chuẩn bị chạy bán marathon…" /></label>
            <button type="submit" className="ws04-btn ws04-btn--glow ws04-form__full">Gửi yêu cầu <Ico n="arrow" s={16} /></button>
          </DemoForm>
        </div>
        <div className="ws04-ct__side" data-rv="" style={d(150)}>
          <div className="ws04-map" aria-label="Bản đồ minh hoạ cơ sở Thảo Điền">
            <svg viewBox="0 0 400 260" aria-hidden="true">
              <rect width="400" height="260" fill="#efe6fb" />
              <path d="M-10 200c60-30 90 10 160-20s120-80 260-60v150H-10z" fill="#bfeee2" />
              <path d="M-10 205c60-30 90 10 160-20s120-80 260-60" fill="none" stroke="#7fe3c8" strokeWidth="3" />
              {[[0, 70, 400, 50], [0, 140, 400, 120], [90, 0, 120, 260], [250, 0, 230, 260]].map(([a, b, c, e], i) => <line key={i} x1={a} y1={b} x2={c} y2={e} stroke="#fff" strokeWidth={i % 2 ? 6 : 10} strokeLinecap="round" />)}
              {[[20, 10, 60, 45], [140, 10, 80, 30], [280, 10, 100, 30], [20, 85, 55, 45], [140, 70, 75, 40], [270, 75, 110, 35]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="8" fill="#ddd0f5" />)}
              <text x="300" y="215" fontSize="11" fill="#2f8f7c" fontStyle="italic">Sông Sài Gòn</text>
              <text x="12" y="132" fontSize="10" fill="#6d5aa8">Quốc Hương</text>
            </svg>
            <span className="ws04-map__pin" style={{ left: '44%', top: '40%' }}><i /><b>Nhịp Thảo Điền</b></span>
          </div>
          <ul className="ws04-ct__list">
            <li><Ico n="pin" /><span><b>Nhịp Thảo Điền</b>12 Quốc Hương, P. Thảo Điền, TP. Thủ Đức, TP.HCM</span></li>
            <li><Ico n="pin" /><span><b>Nhịp Đà Nẵng</b>88 Trần Phú, Q. Hải Châu, Đà Nẵng</span></li>
            <li><Ico n="phone" /><span><b>Hotline</b>1900 6868 · Zalo 0909 686 868</span></li>
            <li><Ico n="mail" /><span><b>Email</b>hello@nhipclub.vn</span></li>
          </ul>
          <div className="ws04-hours">
            <h3>Giờ mở cửa</h3>
            {[['Thứ Hai – Thứ Sáu', '05:00 – 23:00'], ['Thứ Bảy – Chủ Nhật', '06:00 – 22:00'], ['Khu nhiệt & spa', '08:00 – 22:00'], ['Lễ, Tết', '07:00 – 20:00']].map(([a, b]) => <p key={a}><span>{a}</span><b>{b}</b></p>)}
          </div>
        </div>
      </section>
    </>
  );
}

export function GymSpaSite({ page }: { page: string }) {
  const body = page === 'gioi-thieu' ? <About /> : page === 'dich-vu' ? <Services /> : page === 'tin-tuc' ? <News /> : page === 'lien-he' ? <Contact /> : <Home />;
  return (
    <main className="ws04 ws04-site">
      <DemoFx />
      <Header page={page} />
      {body}
      <Footer />
    </main>
  );
}
