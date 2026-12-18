/**
 * Website "Học viện Tinh Vân" (mẫu web-giao-duc, .ws05) — 5 trang: trang chủ, giới thiệu, khoá học, tin tức, liên hệ.
 * Chủ đề: bầu trời đêm, quỹ đạo, máy bay giấy — mọi hình vẽ bằng CSS/SVG.
 */
import Link from 'next/link';
import { Countdown, DemoForm, DemoFx } from '../../fx';
import { initials } from './charts';

const B = '/demo/web-giao-duc/';
export const href = (p = '') => B + (p ? `${p}/` : '');

const NAV = [
  { p: '', l: 'Trang chủ' },
  { p: 'gioi-thieu', l: 'Giới thiệu' },
  { p: 'dich-vu', l: 'Khoá học' },
  { p: 'tin-tuc', l: 'Tin tức' },
  { p: 'lien-he', l: 'Liên hệ' }
];

export const COURSES = [
  { g: 'A', t: 'IELTS Bứt phá 7.0+', c: 'Ngoại ngữ', lv: 'Trung cấp', w: '16 tuần', s: '3 buổi/tuần', p: '12.900.000đ', h: ['#7b6cff', '#c3a8ff'], hot: true, r: '4,9' },
  { g: 'あ', t: 'Tiếng Nhật N3 cấp tốc', c: 'Ngoại ngữ', lv: 'Trung cấp', w: '20 tuần', s: '4 buổi/tuần', p: '10.500.000đ', h: ['#ff8fa3', '#ffc7a8'], r: '4,8' },
  { g: '</>', t: 'Lập trình Web từ số 0', c: 'Công nghệ', lv: 'Cơ bản', w: '24 tuần', s: '3 buổi/tuần', p: '15.800.000đ', h: ['#3cc6b4', '#9ee6d6'], hot: true, r: '4,9' },
  { g: '✦', t: 'Thuyết trình tự tin', c: 'Kỹ năng', lv: 'Mọi cấp độ', w: '8 tuần', s: '2 buổi/tuần', p: '4.200.000đ', h: ['#ffb057', '#ffe0a3'], r: '4,7' },
  { g: '한', t: 'Tiếng Hàn giao tiếp', c: 'Ngoại ngữ', lv: 'Cơ bản', w: '12 tuần', s: '3 buổi/tuần', p: '6.900.000đ', h: ['#5aa9ff', '#b6dcff'], r: '4,8' },
  { g: '◐', t: 'Thiết kế UI/UX', c: 'Công nghệ', lv: 'Trung cấp', w: '14 tuần', s: '2 buổi/tuần', p: '11.400.000đ', h: ['#b36cff', '#f0b6ff'], r: '4,9' },
  { g: '☼', t: 'Tiếng Anh thiếu nhi Starlight', c: 'Thiếu nhi', lv: '6 – 11 tuổi', w: '24 tuần', s: '2 buổi/tuần', p: '7.800.000đ', h: ['#ffcf4d', '#fff0b0'], r: '5,0' },
  { g: '∑', t: 'Phân tích dữ liệu với Excel & SQL', c: 'Công nghệ', lv: 'Cơ bản', w: '10 tuần', s: '2 buổi/tuần', p: '6.500.000đ', h: ['#2fb6e8', '#a6ecff'], r: '4,8' },
  { g: '❀', t: 'Tư duy sáng tạo cho teen', c: 'Thiếu nhi', lv: '12 – 15 tuổi', w: '10 tuần', s: '1 buổi/tuần', p: '3.900.000đ', h: ['#ff7bc0', '#ffd1ea'], r: '4,9' }
];

const TEACHERS = [
  { n: 'Trần Mai Hạnh', r: 'Trưởng khoa Ngoại ngữ', d: 'IELTS 8.5 · 12 năm', h: ['#7b6cff', '#c3a8ff'] },
  { n: 'Lê Quốc Bảo', r: 'Giảng viên Lập trình', d: 'Cựu kỹ sư FPT · 9 năm', h: ['#3cc6b4', '#9ee6d6'] },
  { n: 'Watanabe Yuki', r: 'Giảng viên tiếng Nhật', d: 'Người Nhật bản xứ · 7 năm', h: ['#ff8fa3', '#ffc7a8'] },
  { n: 'Phạm Thu Trang', r: 'Huấn luyện Kỹ năng', d: 'Diễn giả TEDx · 10 năm', h: ['#ffb057', '#ffe0a3'] }
];

function Stars({ n = 40, seed = 3 }: { n?: number; seed?: number }) {
  // Sao "ngẫu nhiên" cố định để server và client giống nhau
  let s = seed;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return (
    <div className="ws05-stars" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} style={{ left: `${r() * 100}%`, top: `${r() * 100}%`, ['--s' as string]: `${1 + r() * 2.4}px`, ['--t' as string]: `${2 + r() * 4}s`, ['--dl' as string]: `${-r() * 5}s` }} />
      ))}
    </div>
  );
}

function Header({ page }: { page: string }) {
  return (
    <header className="ws05-hd">
      <Link className="ws05-logo" href={href()}>
        <svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="ws05lg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#ffd38a" /><stop offset="1" stopColor="#c3a8ff" /></linearGradient></defs>
          <circle cx="20" cy="20" r="9" fill="url(#ws05lg)" /><ellipse cx="20" cy="20" rx="18" ry="6.5" fill="none" stroke="url(#ws05lg)" strokeWidth="1.6" transform="rotate(-24 20 20)" /><circle cx="35" cy="12" r="2" fill="#fff" /></svg>
        <span><b>Tinh Vân</b><small>Học viện ngôn ngữ & kỹ năng</small></span>
      </Link>
      <nav className="ws05-nav" aria-label="Menu chính">
        {NAV.map(n => <Link key={n.p} href={href(n.p)} aria-current={n.p === page ? 'page' : undefined}>{n.l}</Link>)}
      </nav>
      <div className="ws05-hd__cta">
        <a href="tel:19006868" className="ws05-hd__tel">1900 6868</a>
        <Link className="ws05-btn ws05-btn--sm" href={href('lien-he')}>Học thử miễn phí</Link>
      </div>
      <details className="ws05-burger">
        <summary aria-label="Mở menu"><i /><i /><i /></summary>
        <div>{NAV.map(n => <Link key={n.p} href={href(n.p)} aria-current={n.p === page ? 'page' : undefined}>{n.l}</Link>)}</div>
      </details>
    </header>
  );
}

function Footer() {
  return (
    <footer className="ws05-ft">
      <Stars n={30} seed={11} />
      <div className="ws05-wrap ws05-ft__grid">
        <div>
          <p className="ws05-ft__brand">Tinh Vân<span>.</span></p>
          <p className="ws05-ft__lead">Nơi mỗi học viên tìm thấy quỹ đạo của riêng mình — từ chữ cái đầu tiên tới tấm chứng chỉ mơ ước.</p>
          <div className="ws05-ft__social" aria-label="Mạng xã hội"><a href="#">f</a><a href="#">▶</a><a href="#">in</a><a href="#">Zalo</a></div>
        </div>
        <div><h4>Khoá học</h4><ul><li>IELTS & Tiếng Anh</li><li>Tiếng Nhật · Tiếng Hàn</li><li>Lập trình & Thiết kế</li><li>Kỹ năng mềm</li><li>Thiếu nhi Starlight</li></ul></div>
        <div><h4>Học viện</h4><ul><li><Link href={href('gioi-thieu')}>Câu chuyện</Link></li><li><Link href={href('tin-tuc')}>Tin tức & sự kiện</Link></li><li>Tuyển dụng giảng viên</li><li>Chính sách học phí</li></ul></div>
        <div><h4>Cơ sở</h4><ul><li>68 Nguyễn Văn Linh, Hải Châu, Đà Nẵng</li><li>12 Võ Nguyên Giáp, Sơn Trà</li><li>T2 – CN · 7:30 – 21:30</li><li>hello@tinhvan.edu.vn</li></ul></div>
      </div>
      <div className="ws05-wrap ws05-ft__bot"><span>© 2026 Học viện Tinh Vân — website mẫu bởi DANAVA</span><span>Giấy phép đào tạo số 2468/QĐ-SGDĐT</span></div>
    </footer>
  );
}

function PageHero({ k, t, d, crumbs }: { k: string; t: React.ReactNode; d: string; crumbs: string }) {
  return (
    <section className="ws05-ph">
      <Stars n={46} seed={7} />
      <div className="ws05-ph__moon" aria-hidden="true" />
      <svg className="ws05-ph__plane" viewBox="0 0 600 160" aria-hidden="true"><path d="M0 140 C 150 120, 230 30, 420 60 S 560 40, 600 20" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1.5" strokeDasharray="4 8" /><path d="M590 14 l-22 6 8 4 2 9 4-7 z" fill="#fff" /></svg>
      <div className="ws05-wrap">
        <p className="ws05-crumb"><Link href={href()}>Trang chủ</Link> <span>/</span> {crumbs}</p>
        <p className="ws05-kick">{k}</p>
        <h1 data-rv>{t}</h1>
        <p className="ws05-ph__d" data-rv style={{ ['--d' as string]: '120ms' }}>{d}</p>
      </div>
      <svg className="ws05-ph__wave" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 50 C 240 0, 480 90, 720 50 S 1200 10, 1440 46 V80 H0 Z" fill="var(--cream)" /></svg>
    </section>
  );
}

function CourseCard({ c, i }: { c: typeof COURSES[number]; i: number }) {
  return (
    <article className="ws05-cc" data-rv style={{ ['--d' as string]: `${(i % 3) * 90}ms`, ['--h1' as string]: c.h[0], ['--h2' as string]: c.h[1] }}>
      <div className="ws05-cc__art" aria-hidden="true">
        <span className="ws05-cc__glyph">{c.g}</span>
        <i className="ws05-cc__orb" /><i className="ws05-cc__ring" />
        {c.hot && <em className="ws05-cc__hot">Đang hot</em>}
      </div>
      <div className="ws05-cc__body">
        <p className="ws05-cc__cat">{c.c} · {c.lv}</p>
        <h3>{c.t}</h3>
        <ul className="ws05-cc__meta"><li>{c.w}</li><li>{c.s}</li><li>★ {c.r}</li></ul>
        <div className="ws05-cc__foot"><b>{c.p}</b><Link href={href('lien-he')}>Ghi danh →</Link></div>
      </div>
    </article>
  );
}

/* ---------------- Trang chủ ---------------- */
function Home() {
  return (
    <>
      <section className="ws05-hero">
        <Stars n={70} seed={5} />
        <div className="ws05-aurora" aria-hidden="true"><i /><i /><i /></div>
        <div className="ws05-wrap ws05-hero__grid">
          <div className="ws05-hero__txt">
            <p className="ws05-pill" data-rv><span>✦</span> Khai giảng khoá đông · 05/01/2027</p>
            <h1 data-rv style={{ ['--d' as string]: '100ms' }}>Mỗi học viên là<br />một <em>vì sao</em><br />đang tìm quỹ đạo</h1>
            <p className="ws05-hero__lead" data-rv style={{ ['--d' as string]: '200ms' }}>Tiếng Anh, tiếng Nhật, lập trình và kỹ năng mềm — lớp nhỏ 12 học viên, lộ trình riêng cho từng người, cam kết đầu ra bằng văn bản.</p>
            <div className="ws05-row" data-rv style={{ ['--d' as string]: '300ms' }}>
              <Link className="ws05-btn" href={href('dich-vu')}>Khám phá khoá học</Link>
              <Link className="ws05-btn ws05-btn--ghost" href={href('lien-he')}>Kiểm tra trình độ miễn phí</Link>
            </div>
            <ul className="ws05-hero__stats" data-rv style={{ ['--d' as string]: '400ms' }}>
              <li><b data-count="">12.400</b><span>học viên đã tốt nghiệp</span></li>
              <li><b data-count="">96%</b><span>đạt mục tiêu đầu ra</span></li>
              <li><b data-count="">48</b><span>giảng viên tận tâm</span></li>
            </ul>
          </div>
          <div className="ws05-orbit" aria-hidden="true">
            <svg viewBox="0 0 560 560">
              <defs>
                <radialGradient id="ws05pl" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff3d6" /><stop offset=".45" stopColor="#ffbf8a" /><stop offset="1" stopColor="#9b6cff" /></radialGradient>
                <radialGradient id="ws05glow"><stop offset="0" stopColor="#ffd9a8" stopOpacity=".55" /><stop offset="1" stopColor="#ffd9a8" stopOpacity="0" /></radialGradient>
              </defs>
              <circle cx="280" cy="280" r="200" fill="url(#ws05glow)" />
              <ellipse cx="280" cy="280" rx="250" ry="92" fill="none" stroke="rgba(255,255,255,.22)" strokeDasharray="2 7" transform="rotate(-22 280 280)" />
              <ellipse cx="280" cy="280" rx="200" ry="200" fill="none" stroke="rgba(255,255,255,.12)" />
              <ellipse cx="280" cy="280" rx="150" ry="150" fill="none" stroke="rgba(255,255,255,.1)" strokeDasharray="1 6" />
              <circle cx="280" cy="280" r="96" fill="url(#ws05pl)" />
              <path d="M200 250 C 240 236, 330 236, 362 254" stroke="rgba(255,255,255,.35)" strokeWidth="6" fill="none" strokeLinecap="round" />
              <path d="M196 300 C 250 318, 320 316, 366 298" stroke="rgba(123,108,255,.35)" strokeWidth="10" fill="none" strokeLinecap="round" />
              <ellipse cx="280" cy="280" rx="150" ry="34" fill="none" stroke="#ffe4b8" strokeWidth="3" strokeOpacity=".8" transform="rotate(-18 280 280)" />
              <path d="M40 470 C 140 420, 170 330, 270 330 S 470 200, 520 120" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="1.5" strokeDasharray="5 9" />
            </svg>
            <span className="ws05-plane"><svg viewBox="0 0 48 48"><path d="M44 6 4 22l14 5 4 15 7-10 11 6z" fill="#fff" /><path d="M18 27 44 6 22 42z" fill="#d9ccff" /></svg></span>
            <span className="ws05-chip ws05-chip--a">IELTS 7.5 <small>Minh Anh · K23</small></span>
            <span className="ws05-chip ws05-chip--b">JLPT N3 ✓ <small>Gia Huy · K19</small></span>
            <span className="ws05-chip ws05-chip--c"><i>&lt;/&gt;</i> Dự án web đầu tay</span>
            <span className="ws05-chip ws05-chip--d">★ 4,9 / 5 · 2.318 đánh giá</span>
          </div>
        </div>
        <svg className="ws05-hero__wave" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 80 C 260 10, 520 120, 760 70 S 1220 20, 1440 70 V120 H0 Z" fill="var(--cream)" /></svg>
      </section>

      <div className="ws05-marquee" aria-hidden="true">
        <div>{[0, 1].map(k => <span key={k}>IELTS ✦ TOEIC ✦ Tiếng Nhật JLPT ✦ Tiếng Hàn TOPIK ✦ Lập trình Web ✦ UI/UX ✦ Thuyết trình ✦ Tiếng Anh thiếu nhi ✦ Phân tích dữ liệu ✦ </span>)}</div>
      </div>

      <section className="ws05-sec">
        <div className="ws05-wrap">
          <div className="ws05-sh">
            <p className="ws05-kick">Lộ trình 4 chặng</p>
            <h2 data-rv>Từ <em>điểm xuất phát</em> tới đích đến,<br />luôn có người dẫn đường</h2>
          </div>
          <ol className="ws05-path">
            {[
              { n: '01', t: 'Kiểm tra đầu vào', d: 'Bài test 45 phút + phỏng vấn 1:1 để biết chính xác bạn đang ở đâu.', i: '◎' },
              { n: '02', t: 'Vẽ bản đồ học tập', d: 'Cố vấn thiết kế lộ trình theo mục tiêu, lịch rảnh và ngân sách của bạn.', i: '✎' },
              { n: '03', t: 'Học trong lớp nhỏ', d: 'Tối đa 12 học viên, giáo viên kèm bài tập mỗi tuần qua ứng dụng Tinh Vân.', i: '☾' },
              { n: '04', t: 'Cán đích & bay xa', d: 'Thi thử, luyện đề và hỗ trợ đăng ký thi. Chưa đạt — học lại miễn phí.', i: '✈' }
            ].map((s, i) => (
              <li key={s.n} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                <span className="ws05-path__ic">{s.i}</span>
                <b>{s.n}</b>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ws05-sec ws05-sec--tint">
        <div className="ws05-wrap">
          <div className="ws05-sh ws05-sh--row">
            <div><p className="ws05-kick">Khoá học nổi bật</p><h2 data-rv>Chọn một <em>chòm sao</em> để bắt đầu</h2></div>
            <Link className="ws05-link" href={href('dich-vu')}>Xem cả 32 khoá học →</Link>
          </div>
          <div className="ws05-grid3">{COURSES.slice(0, 6).map((c, i) => <CourseCard key={c.t} c={c} i={i} />)}</div>
        </div>
      </section>

      <section className="ws05-sec">
        <div className="ws05-wrap ws05-split">
          <div className="ws05-dream" aria-hidden="true">
            <div className="ws05-dream__card ws05-dream__card--1"><b>Buổi 18 / 48</b><span>Writing Task 2 — Opinion essay</span><i style={{ ['--w' as string]: '38%' }} /></div>
            <div className="ws05-dream__card ws05-dream__card--2"><b>Nhận xét của cô Hạnh</b><span>“Lập luận rõ ràng hơn hẳn, chú ý thêm từ nối nhé!”</span></div>
            <div className="ws05-dream__card ws05-dream__card--3"><b>Band dự đoán</b><strong>7.0</strong><span>tăng 1.0 sau 6 tuần</span></div>
            <div className="ws05-dream__moon" />
          </div>
          <div>
            <p className="ws05-kick">Ứng dụng học tập</p>
            <h2 data-rv>Lớp học không tắt đèn <em>khi tan giờ</em></h2>
            <p className="ws05-muted">Bài tập, nhận xét, điểm danh và tiến độ đều nằm trong ứng dụng Tinh Vân. Phụ huynh nhận báo cáo mỗi tuần qua Zalo — không cần hỏi “hôm nay con học gì?”.</p>
            <ul className="ws05-ticks">
              <li>Chấm chữa bài viết & phát âm trong 24 giờ</li>
              <li>Thư viện 3.000+ đề luyện có lời giải</li>
              <li>Học bù online khi lỡ buổi, không mất phí</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="ws05-sec ws05-sec--night">
        <Stars n={50} seed={19} />
        <div className="ws05-wrap">
          <div className="ws05-sh ws05-sh--c"><p className="ws05-kick">Người dẫn đường</p><h2 data-rv>Giảng viên của <em>Tinh Vân</em></h2></div>
          <div className="ws05-teach">
            {TEACHERS.map((t, i) => (
              <article key={t.n} data-rv style={{ ['--d' as string]: `${i * 100}ms`, ['--h1' as string]: t.h[0], ['--h2' as string]: t.h[1] }}>
                <div className="ws05-teach__av"><span>{initials(t.n)}</span></div>
                <h3>{t.n}</h3><p>{t.r}</p><small>{t.d}</small>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ws05-sec">
        <div className="ws05-wrap">
          <div className="ws05-sh ws05-sh--c"><p className="ws05-kick">Học viên nói gì</p><h2 data-rv>Những <em>quỹ đạo</em> đã tìm thấy</h2></div>
          <div className="ws05-quotes">
            {[
              { q: 'Từ 5.5 lên 7.5 sau đúng 16 tuần. Cô Hạnh chữa từng câu trong bài viết của mình, kỹ tới mức mình hơi ngại!', n: 'Nguyễn Minh Anh', w: 'IELTS 7.5 · Du học Úc' },
              { q: 'Mình là dân kế toán chuyển ngành. Sau khoá Web, mình có việc front-end ở Đà Nẵng trước cả khi nhận chứng chỉ.', n: 'Hồ Gia Huy', w: 'Lập trình Web · K19' },
              { q: 'Bé nhà mình trước sợ nói tiếng Anh, giờ về nhà hát cả bài Starlight. Báo cáo tuần rất chi tiết.', n: 'Chị Lê Thu Hà', w: 'Phụ huynh bé Bông · 8 tuổi' }
            ].map((r, i) => (
              <figure key={r.n} data-rv style={{ ['--d' as string]: `${i * 110}ms` }}>
                <span className="ws05-quotes__mk">“</span>
                <blockquote>{r.q}</blockquote>
                <figcaption><i>{initials(r.n)}</i><span><b>{r.n}</b><small>{r.w}</small></span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="ws05-wrap ws05-band" data-rv>
        <Stars n={24} seed={23} />
        <div>
          <p className="ws05-kick">Ưu đãi khai giảng khoá đông</p>
          <h2>Giảm <em>20%</em> học phí + tặng bộ giáo trình</h2>
          <p>Áp dụng cho 60 học viên ghi danh sớm nhất. Còn 14 suất.</p>
        </div>
        <div className="ws05-band__right">
          <Countdown days={6} className="ws05-cd" />
          <Link className="ws05-btn" href={href('lien-he')}>Giữ suất ngay</Link>
        </div>
      </section>
    </>
  );
}

/* ---------------- Giới thiệu ---------------- */
function About() {
  return (
    <>
      <PageHero k="Câu chuyện Tinh Vân" crumbs="Giới thiệu" t={<>Một lớp học nhỏ<br />dưới <em>bầu trời lớn</em></>} d="Bắt đầu từ căn phòng 18 m² với 6 học viên năm 2014, hôm nay Tinh Vân là mái nhà chung của hơn 12.000 người học tại Đà Nẵng." />
      <section className="ws05-sec">
        <div className="ws05-wrap ws05-split">
          <div>
            <p className="ws05-kick">Vì sao là “Tinh Vân”?</p>
            <h2 data-rv>Tinh vân là nơi <em>những vì sao</em> được sinh ra</h2>
            <p className="ws05-muted">Chúng tôi tin không có học viên “kém” — chỉ có học viên chưa tìm đúng cách học. Vì thế mỗi lớp ở Tinh Vân chỉ có 12 người, mỗi người một bản đồ học tập, và mỗi giáo viên chịu trách nhiệm đến buổi thi cuối cùng.</p>
            <p className="ws05-muted">Chúng tôi đo thành công bằng số học viên đạt mục tiêu — không phải số học viên ghi danh.</p>
            <p className="ws05-sign">Trần Mai Hạnh<small>Nhà sáng lập</small></p>
          </div>
          <div className="ws05-nebula" aria-hidden="true">
            <Stars n={36} seed={31} />
            <i className="ws05-nebula__a" /><i className="ws05-nebula__b" /><i className="ws05-nebula__c" />
            <div className="ws05-nebula__num"><b>12</b><span>năm thắp sáng<br />những ước mơ</span></div>
          </div>
        </div>
      </section>

      <section className="ws05-sec ws05-sec--tint">
        <div className="ws05-wrap">
          <div className="ws05-sh ws05-sh--c"><p className="ws05-kick">Hành trình</p><h2 data-rv>Mười hai năm, <em>một quỹ đạo</em></h2></div>
          <ol className="ws05-tl">
            {[
              { y: '2014', t: 'Lớp học đầu tiên', d: '6 học viên IELTS trong căn phòng thuê trên đường Lê Duẩn.' },
              { y: '2017', t: 'Mở khoa tiếng Nhật', d: 'Hợp tác với Học viện Sakura Osaka, đưa giáo viên bản xứ về Đà Nẵng.' },
              { y: '2020', t: 'Ứng dụng Tinh Vân', d: 'Chuyển 100% bài tập, điểm danh và báo cáo phụ huynh lên ứng dụng riêng.' },
              { y: '2023', t: 'Khoa Công nghệ', d: 'Khoá Lập trình Web và UI/UX đầu tiên, 82% học viên có việc sau 3 tháng.' },
              { y: '2026', t: 'Cơ sở Sơn Trà', d: 'Khuôn viên 1.200 m² với thư viện, phòng thu âm và sân thượng “Đài thiên văn”.' }
            ].map((e, i) => (
              <li key={e.y} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}><b>{e.y}</b><h3>{e.t}</h3><p>{e.d}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ws05-sec">
        <div className="ws05-wrap">
          <div className="ws05-sh ws05-sh--c"><p className="ws05-kick">Giá trị cốt lõi</p><h2 data-rv>Bốn ngôi sao <em>dẫn lối</em></h2></div>
          <div className="ws05-values">
            {[
              { i: '☾', t: 'Kiên nhẫn', d: 'Mỗi người có một nhịp học. Chúng tôi điều chỉnh theo bạn, không ép bạn theo giáo trình.' },
              { i: '✦', t: 'Trung thực', d: 'Cam kết đầu ra rõ ràng bằng văn bản. Báo cáo tiến độ thật, không “tô hồng”.' },
              { i: '◎', t: 'Tập trung', d: 'Lớp 12 người, giáo viên biết tên, biết điểm yếu và mục tiêu của từng học viên.' },
              { i: '✈', t: 'Bay xa', d: 'Học để dùng được: đi du học, đi làm, đi khắp thế giới — chứ không chỉ để thi.' }
            ].map((v, i) => (
              <article key={v.t} data-rv style={{ ['--d' as string]: `${i * 90}ms` }}><span>{v.i}</span><h3>{v.t}</h3><p>{v.d}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section className="ws05-sec ws05-sec--night">
        <Stars n={40} seed={41} />
        <div className="ws05-wrap">
          <div className="ws05-sh ws05-sh--c"><p className="ws05-kick">Đội ngũ</p><h2 data-rv>48 giảng viên, <em>một gia đình</em></h2></div>
          <div className="ws05-teach ws05-teach--8">
            {[...TEACHERS, { n: 'Nguyễn Hoàng Long', r: 'Giảng viên UI/UX', d: 'Designer tại Grab · 6 năm', h: ['#b36cff', '#f0b6ff'] }, { n: 'Kim Ji-woo', r: 'Giảng viên tiếng Hàn', d: 'TOPIK 6 · 5 năm', h: ['#5aa9ff', '#b6dcff'] }, { n: 'Đặng Bảo Ngọc', r: 'Cô giáo Starlight', d: 'TESOL · 8 năm', h: ['#ffcf4d', '#fff0b0'] }, { n: 'Võ Thành Nam', r: 'Cố vấn học tập', d: 'Thạc sĩ Giáo dục · 11 năm', h: ['#2fb6e8', '#a6ecff'] }].map((t, i) => (
              <article key={t.n} data-rv style={{ ['--d' as string]: `${(i % 4) * 90}ms`, ['--h1' as string]: t.h[0], ['--h2' as string]: t.h[1] }}>
                <div className="ws05-teach__av"><span>{initials(t.n)}</span></div>
                <h3>{t.n}</h3><p>{t.r}</p><small>{t.d}</small>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ws05-sec">
        <div className="ws05-wrap">
          <p className="ws05-kick ws05-tc">Đối tác & chứng nhận</p>
          <ul className="ws05-logos">{['British Council', 'IDP Education', 'Japan Foundation', 'Sakura Osaka', 'Đại học Đà Nẵng', 'Cambridge English'].map(l => <li key={l}>{l}</li>)}</ul>
        </div>
      </section>
    </>
  );
}

/* ---------------- Khoá học ---------------- */
function Courses() {
  return (
    <>
      <PageHero k="32 khoá học · 4 nhóm" crumbs="Khoá học" t={<>Chọn <em>chòm sao</em> của bạn</>} d="Lớp tối đa 12 học viên, lịch sáng – chiều – tối và cuối tuần. Không chắc nên học gì? Làm bài kiểm tra trình độ miễn phí 45 phút." />
      <section className="ws05-sec ws05-sec--pt0">
        <div className="ws05-wrap">
          <div className="ws05-filter" data-rv>
            <div className="ws05-filter__chips" role="tablist" aria-label="Nhóm khoá học">
              {['Tất cả · 32', 'Ngoại ngữ · 14', 'Công nghệ · 8', 'Kỹ năng · 5', 'Thiếu nhi · 5'].map((c, i) => <span key={c} role="tab" aria-selected={i === 0} className={i === 0 ? 'is-on' : ''}>{c}</span>)}
            </div>
            <div className="ws05-filter__sel">
              <label>Trình độ<select defaultValue="all"><option value="all">Mọi trình độ</option><option>Cơ bản</option><option>Trung cấp</option><option>Nâng cao</option></select></label>
              <label>Lịch học<select defaultValue="all"><option value="all">Mọi khung giờ</option><option>Sáng</option><option>Tối</option><option>Cuối tuần</option></select></label>
              <label className="ws05-filter__q"><input placeholder="Tìm khoá học…" /></label>
            </div>
          </div>
          <div className="ws05-grid3">{COURSES.map((c, i) => <CourseCard key={c.t} c={c} i={i} />)}</div>
          <p className="ws05-more"><span>Đang hiển thị 9 / 32 khoá</span><button type="button" className="ws05-btn ws05-btn--ghost2">Xem thêm khoá học</button></p>
        </div>
      </section>

      <section className="ws05-sec ws05-sec--tint">
        <div className="ws05-wrap">
          <div className="ws05-sh"><p className="ws05-kick">Lịch khai giảng</p><h2 data-rv>Tháng 1/2027 <em>bay cùng ai?</em></h2></div>
          <div className="ws05-sched" data-rv>
            <div className="ws05-sched__hd"><span>Khoá học</span><span>Khai giảng</span><span>Lịch học</span><span>Cơ sở</span><span>Còn chỗ</span><span /></div>
            {[
              ['IELTS Bứt phá 7.0+ · K25', '05/01', 'T2 – T4 – T6 · 18:00', 'Hải Châu', 3, 12],
              ['Tiếng Nhật N3 · K12', '06/01', 'T3 – T5 – T7 – CN · 19:00', 'Sơn Trà', 7, 12],
              ['Lập trình Web · K21', '08/01', 'T3 – T5 – T7 · 19:30', 'Hải Châu', 1, 12],
              ['Starlight Kids · Lớp Sao Mai', '10/01', 'T7 – CN · 08:30', 'Sơn Trà', 5, 10],
              ['Thuyết trình tự tin · K08', '12/01', 'T2 – T5 · 18:30', 'Online', 9, 16]
            ].map(r => (
              <div key={r[0] as string} className="ws05-sched__row">
                <b>{r[0]}</b><span className="ws05-sched__date">{r[1]}</span><span>{r[2]}</span><span>{r[3]}</span>
                <span className="ws05-seat"><i style={{ ['--w' as string]: `${(1 - (r[4] as number) / (r[5] as number)) * 100}%` }} /><small>{r[4]} chỗ</small></span>
                <Link href={href('lien-he')}>Giữ chỗ</Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="ws05-sec">
        <div className="ws05-wrap ws05-faqwrap">
          <div><p className="ws05-kick">Hỏi nhanh</p><h2 data-rv>Những điều <em>hay được hỏi</em></h2><p className="ws05-muted">Chưa thấy câu hỏi của bạn? Nhắn Zalo cho cố vấn — trả lời trong 10 phút giờ hành chính.</p></div>
          <div className="ws05-faq">
            {[
              ['Học phí có trả góp được không?', 'Có. Trả góp 0% qua thẻ tín dụng 3 – 6 tháng, hoặc chia 2 đợt đóng trực tiếp tại học viện.'],
              ['Nếu không đạt đầu ra thì sao?', 'Bạn được học lại toàn bộ khoá miễn phí, miễn là đi học đủ 90% số buổi và hoàn thành bài tập.'],
              ['Lỡ buổi học thì học bù thế nào?', 'Xem lại bản ghi trên ứng dụng hoặc học ghép lớp song song trong tuần, không mất phí.'],
              ['Có lớp kèm 1:1 không?', 'Có lớp 1:1 và lớp 1:3 cho mọi khoá ngoại ngữ, lịch linh hoạt theo học viên.']
            ].map((f, i) => <details key={f[0]} open={i === 0}><summary>{f[0]}</summary><p>{f[1]}</p></details>)}
          </div>
        </div>
      </section>
    </>
  );
}

/* ---------------- Tin tức ---------------- */
const POSTS = [
  { c: 'Kinh nghiệm thi', t: '7 thói quen của học viên đạt IELTS 8.0 tại Tinh Vân', d: '16/12/2026', r: '6 phút', h: ['#7b6cff', '#ffb38a'], g: '8.0' },
  { c: 'Sự kiện', t: 'Đêm hội “Starlight Christmas” cho học viên nhí', d: '14/12/2026', r: '3 phút', h: ['#ff7bc0', '#ffd38a'], g: '✦' },
  { c: 'Du học', t: 'Lộ trình săn học bổng Nhật Bản MEXT 2027', d: '11/12/2026', r: '8 phút', h: ['#ff8fa3', '#c3a8ff'], g: 'あ' },
  { c: 'Công nghệ', t: 'Học lập trình ở tuổi 30: câu chuyện của anh Gia Huy', d: '08/12/2026', r: '5 phút', h: ['#3cc6b4', '#5aa9ff'], g: '</>' },
  { c: 'Kỹ năng', t: '5 phút đầu của bài thuyết trình quyết định điều gì?', d: '04/12/2026', r: '4 phút', h: ['#ffb057', '#ff7bc0'], g: '◎' },
  { c: 'Học viện', t: 'Khai trương sân thượng “Đài thiên văn” tại cơ sở Sơn Trà', d: '01/12/2026', r: '3 phút', h: ['#2fb6e8', '#b36cff'], g: '☾' }
];
function News() {
  return (
    <>
      <PageHero k="Nhật ký Tinh Vân" crumbs="Tin tức" t={<>Chuyện học, <em>chuyện đời</em></>} d="Kinh nghiệm thi cử, câu chuyện học viên, lịch sự kiện và mẹo học mỗi tuần từ đội ngũ giảng viên." />
      <section className="ws05-sec ws05-sec--pt0">
        <div className="ws05-wrap">
          <div className="ws05-cats">{['Tất cả', 'Kinh nghiệm thi', 'Du học', 'Công nghệ', 'Kỹ năng', 'Sự kiện'].map((c, i) => <span key={c} className={i === 0 ? 'is-on' : ''}>{c}</span>)}</div>
          <article className="ws05-feat" data-rv>
            <div className="ws05-feat__art" aria-hidden="true">
              <Stars n={30} seed={51} />
              <svg viewBox="0 0 400 260"><path d="M20 220 C 120 200, 160 80, 260 90 S 360 40, 390 20" fill="none" stroke="rgba(255,255,255,.6)" strokeWidth="2" strokeDasharray="5 8" /><path d="M392 16 l-26 8 10 4 3 11 5-9z" fill="#fff" /></svg>
              <b>2027</b>
            </div>
            <div className="ws05-feat__body">
              <p className="ws05-tag">Nổi bật · Học viện</p>
              <h2>Tinh Vân 2027: học bổng 2 tỷ đồng cho 500 học viên “dám mơ lớn”</h2>
              <p>Quỹ học bổng “Vì sao nhỏ” năm thứ ba mở rộng sang khoá Công nghệ và Kỹ năng. Hồ sơ nhận đến 31/01/2027, phỏng vấn online, công bố kết quả ngay trong tháng Hai.</p>
              <p className="ws05-meta"><i>MH</i> Trần Mai Hạnh · 18/12/2026 · 7 phút đọc</p>
            </div>
          </article>
          <div className="ws05-posts">
            {POSTS.map((p, i) => (
              <article key={p.t} data-rv style={{ ['--d' as string]: `${(i % 3) * 90}ms`, ['--h1' as string]: p.h[0], ['--h2' as string]: p.h[1] }}>
                <div className="ws05-posts__art" aria-hidden="true"><span>{p.g}</span></div>
                <p className="ws05-tag">{p.c}</p>
                <h3>{p.t}</h3>
                <p className="ws05-meta">{p.d} · {p.r} đọc</p>
              </article>
            ))}
          </div>
          <nav className="ws05-pager" aria-label="Phân trang"><span className="is-on">1</span><span>2</span><span>3</span><span>…</span><span>12</span><span>→</span></nav>
        </div>
      </section>
      <section className="ws05-wrap ws05-band ws05-band--news" data-rv>
        <Stars n={20} seed={61} />
        <div><p className="ws05-kick">Bản tin “Thư từ Tinh Vân”</p><h2>Mỗi sáng thứ Hai, <em>một điều hay</em> về việc học</h2></div>
        <DemoForm className="ws05-nl"><input type="email" placeholder="Email của bạn" aria-label="Email" required /><button className="ws05-btn" type="submit">Đăng ký</button></DemoForm>
      </section>
    </>
  );
}

/* ---------------- Liên hệ ---------------- */
function Contact() {
  return (
    <>
      <PageHero k="Ghé thăm Tinh Vân" crumbs="Liên hệ" t={<>Hẹn bạn một buổi <em>học thử</em></>} d="Để lại thông tin, cố vấn gọi lại trong 15 phút để xếp lịch kiểm tra trình độ và học thử miễn phí 1 buổi." />
      <section className="ws05-sec ws05-sec--pt0">
        <div className="ws05-wrap ws05-contact">
          <DemoForm className="ws05-form">
            <h2>Đăng ký học thử</h2>
            <div className="ws05-form__2">
              <label>Họ và tên<input placeholder="Nguyễn Văn A" required /></label>
              <label>Số điện thoại<input placeholder="0905 xxx xxx" required /></label>
            </div>
            <label>Bạn quan tâm khoá nào?
              <select defaultValue=""><option value="" disabled>Chọn khoá học</option>{COURSES.map(c => <option key={c.t}>{c.t}</option>)}</select>
            </label>
            <fieldset><legend>Khung giờ thuận tiện</legend>
              <div className="ws05-radios">{['Sáng', 'Chiều', 'Tối', 'Cuối tuần'].map((t, i) => <label key={t}><input type="radio" name="ws05t" defaultChecked={i === 2} /><span>{t}</span></label>)}</div>
            </fieldset>
            <label>Lời nhắn<textarea rows={3} placeholder="Mục tiêu của bạn, ví dụ: IELTS 7.0 trước tháng 6/2027" /></label>
            <button className="ws05-btn" type="submit">Gửi đăng ký ✈</button>
            <small>Thông tin của bạn được bảo mật, chỉ dùng để tư vấn khoá học.</small>
          </DemoForm>
          <div className="ws05-mapcol">
            <div className="ws05-map" aria-label="Bản đồ minh hoạ">
              <svg viewBox="0 0 520 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <rect width="520" height="360" fill="#efeaff" />
                <path d="M380 0 C 360 80, 420 140, 400 220 S 440 330, 420 360 H520 V0Z" fill="#cfe9ff" />
                <path d="M0 250 C 80 230, 160 280, 240 250" fill="none" stroke="#b9e2d3" strokeWidth="26" strokeLinecap="round" />
                <g stroke="#fff" strokeWidth="10" fill="none" strokeLinecap="round">
                  <path d="M0 120 H 390" /><path d="M0 200 C 120 196, 260 210, 400 190" /><path d="M120 0 V 360" /><path d="M260 0 C 250 120, 280 240, 262 360" /><path d="M0 40 L 200 300" />
                </g>
                <g stroke="#ddd4ff" strokeWidth="3" fill="none"><path d="M0 80 H 380" /><path d="M60 0 V 360" /><path d="M190 0 V 360" /><path d="M0 300 H 400" /></g>
                <text x="404" y="110" fontSize="13" fill="#5b7fa6" fontStyle="italic">Sông Hàn</text>
              </svg>
              <span className="ws05-pin" style={{ left: '44%', top: '30%' }}><b>Tinh Vân Hải Châu</b></span>
              <span className="ws05-pin ws05-pin--2" style={{ left: '84%', top: '62%' }}><b>Sơn Trà</b></span>
            </div>
            <div className="ws05-campus">
              {[
                { n: 'Cơ sở Hải Châu', a: '68 Nguyễn Văn Linh, Hải Châu, Đà Nẵng', t: '0236 3 686 868' },
                { n: 'Cơ sở Sơn Trà', a: '12 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng', t: '0236 3 868 686' }
              ].map(c => <article key={c.n}><h3>{c.n}</h3><p>{c.a}</p><p><b>{c.t}</b></p></article>)}
            </div>
            <div className="ws05-hours">
              <h3>Giờ mở cửa</h3>
              <ul><li><span>Thứ 2 – Thứ 6</span><b>7:30 – 21:30</b></li><li><span>Thứ 7</span><b>7:30 – 20:00</b></li><li><span>Chủ nhật</span><b>8:00 – 17:00</b></li></ul>
              <p className="ws05-open"><i /> Đang mở cửa · tư vấn viên trực tuyến</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function GiaoDucSite({ page }: { page: string }) {
  let body: React.ReactNode;
  switch (page) {
    case 'gioi-thieu': body = <About />; break;
    case 'dich-vu': body = <Courses />; break;
    case 'tin-tuc': body = <News />; break;
    case 'lien-he': body = <Contact />; break;
    default: body = <Home />;
  }
  return (
    <main className={`ws05 ws05--site${page ? '' : ' ws05--home'}`}>
      <DemoFx />
      <Header page={page} />
      {body}
      <Footer />
    </main>
  );
}
