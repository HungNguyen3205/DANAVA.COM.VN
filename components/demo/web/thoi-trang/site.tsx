/** Website "Sương Atelier" — 5 trang công khai (trang chủ, giới thiệu, cửa hàng, tạp chí, liên hệ). */
import Link from 'next/link';
import { DemoFx, DemoForm } from '../../fx';
import { Badge, Figure, Garment, PRODUCTS, type Prod } from './art';

const B = '/demo/web-thoi-trang/';
const NAV: [string, string][] = [['', 'Trang chủ'], ['gioi-thieu', 'Câu chuyện'], ['dich-vu', 'Cửa hàng'], ['tin-tuc', 'Tạp chí'], ['lien-he', 'Liên hệ']];
const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });

function Header({ page }: { page: string }) {
  return (
    <>
      <div className="ws07-ann" aria-label="Thông báo">
        <div className="ws07-ann__track">
          {[0, 1].map(i => <p key={i} aria-hidden={i === 1}>Miễn phí giao hàng toàn quốc từ 800.000đ <i>✦</i> Đổi trả 30 ngày <i>✦</i> BST Mùa Sương Muối đã lên kệ <i>✦</i> May đo tại atelier Hà Nội <i>✦</i></p>)}
        </div>
      </div>
      <header className="ws07-hd">
        <Link className="ws07-logo" href={B}>Sương<small>atelier · hà nội</small></Link>
        <nav className="ws07-nav" aria-label="Điều hướng chính">
          {NAV.map(([p, l]) => <Link key={p} href={B + (p ? p + '/' : '')} aria-current={p === page ? 'page' : undefined}>{l}</Link>)}
        </nav>
        <div className="ws07-hd__ic">
          <span className="ws07-ic" aria-label="Tìm kiếm"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg></span>
          <span className="ws07-ic" aria-label="Yêu thích"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" /></svg></span>
          <span className="ws07-ic ws07-ic--bag" aria-label="Giỏ hàng 2 món"><svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6z" /><path d="M9 8a3 3 0 016 0" /></svg><em>2</em></span>
        </div>
      </header>
    </>
  );
}

function Footer() {
  return (
    <footer className="ws07-ft">
      <div className="ws07-ft__big" aria-hidden="true">Sương</div>
      <div className="ws07-ft__grid">
        <div>
          <p className="ws07-ft__t">Thư từ Sương</p>
          <p>Mỗi tháng một lá thư: bộ sưu tập mới, chuyện xưởng may và ưu đãi riêng cho người đọc.</p>
          <DemoForm className="ws07-ft__form"><input type="email" placeholder="Email của bạn" aria-label="Email" required /><button type="submit">Đăng ký</button></DemoForm>
        </div>
        <div><p className="ws07-ft__t">Cửa hàng</p><ul><li>Đầm & chân váy</li><li>Áo khoác</li><li>Áo & sơ mi</li><li>Phụ kiện da</li><li>Thẻ quà tặng</li></ul></div>
        <div><p className="ws07-ft__t">Hỗ trợ</p><ul><li>Hướng dẫn chọn size</li><li>Giao hàng & đổi trả</li><li>Bảo quản lụa & len</li><li>Đặt may đo</li></ul></div>
        <div><p className="ws07-ft__t">Showroom</p><ul><li>18 Hàng Chuối, Hà Nội</li><li>42 Tôn Thất Thiệp, Q.1, TP.HCM</li><li>Hotline 1900 6868</li><li>hello@suongatelier.vn</li></ul></div>
      </div>
      <p className="ws07-ft__bot"><span>© 2026 Sương Atelier — thương hiệu minh hoạ</span><span>Instagram · Facebook · TikTok · Zalo</span></p>
    </footer>
  );
}

export function Card({ p, i = 0 }: { p: Prod; i?: number }) {
  return (
    <article className="ws07-card" data-rv style={d(i * 90)}>
      <div className="ws07-card__img" style={{ background: p.bg }}>
        {p.tag && <span className={`ws07-tag${p.tag.startsWith('−') ? ' ws07-tag--sale' : ''}`}>{p.tag}</span>}
        <span className="ws07-card__fav" aria-hidden="true">♡</span>
        <Garment k={p.k} c={p.c} className="ws07-card__g" />
        <span className="ws07-card__add">Thêm vào giỏ — chọn size</span>
      </div>
      <div className="ws07-card__sw">{p.sw.map(c => <i key={c} style={{ background: c }} />)}<small>{p.sw.length} màu</small></div>
      <h3>{p.n}</h3>
      <p className="ws07-price">{p.p}đ {p.o && <s>{p.o}đ</s>}</p>
    </article>
  );
}

function Head({ k, t, s }: { k: string; t: React.ReactNode; s?: string }) {
  return (
    <div className="ws07-sh" data-rv>
      <p className="ws07-kick">{k}</p>
      <h2>{t}</h2>
      {s && <p className="ws07-sh__s">{s}</p>}
    </div>
  );
}

/* ---------- Trang chủ ---------- */
function Home() {
  const cols = [
    { n: 'Mùa Sương Muối', s: 'Thu Đông 2026 · 32 thiết kế', k: 'coat' as const, c: '#b98a5e', bg: 'linear-gradient(160deg,#efe3d2,#d9c3a6)' },
    { n: 'Lụa Bảo Lộc', s: 'Tơ tằm nhuộm thực vật', k: 'dress' as const, c: '#d9a39a', bg: 'linear-gradient(160deg,#f6e4de,#e3bfb5)' },
    { n: 'Linen Hồ Tây', s: 'Đi làm thong thả', k: 'tee' as const, c: '#f4efe4', bg: 'linear-gradient(160deg,#dfe7e6,#b9c8c9)' }
  ];
  return (
    <>
      <section className="ws07-hero">
        <div className="ws07-hero__txt">
          <p className="ws07-kick" data-rv>Số 12 — Thu Đông 2026</p>
          <h1 data-rv style={d(100)}>Mùa<br /><em>sương</em> <span className="ws07-out">muối</span></h1>
          <p className="ws07-lead" data-rv style={d(200)}>Ba mươi hai thiết kế may từ lụa tơ tằm Bảo Lộc, dạ Ý và len lông cừu — cho những buổi sáng Hà Nội se lạnh, khi phố còn mờ hơi sương.</p>
          <div className="ws07-row" data-rv style={d(300)}>
            <Link className="ws07-btn" href={B + 'dich-vu/'}>Mua bộ sưu tập</Link>
            <Link className="ws07-btn ws07-btn--ghost" href={B + 'tin-tuc/'}>Xem lookbook</Link>
          </div>
          <ol className="ws07-toc" data-rv style={d(400)}>
            <li><b>01</b>Lụa nhuộm vỏ cây bàng<i>tr. 12</i></li>
            <li><b>02</b>Áo khoác cho người đi xe máy<i>tr. 24</i></li>
            <li><b>03</b>Mười cách thắt khăn lụa<i>tr. 38</i></li>
          </ol>
        </div>
        <div className="ws07-hero__art" data-rv style={d(150)}>
          <div className="ws07-arch">
            <span className="ws07-sun" />
            <span className="ws07-mist ws07-mist--1" /><span className="ws07-mist ws07-mist--2" /><span className="ws07-mist ws07-mist--3" />
            <svg className="ws07-hills" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 80 Q60 40 120 70 T240 60 T400 50 V120 H0Z" fill="#c9b8ad" opacity=".55" /><path d="M0 100 Q80 70 170 92 T400 84 V120 H0Z" fill="#b59f93" opacity=".6" /></svg>
            <Figure className="ws07-fig" />
          </div>
          <span className="ws07-swatch ws07-swatch--a" /><span className="ws07-swatch ws07-swatch--b" /><span className="ws07-swatch ws07-swatch--c" />
          <Badge className="ws07-badge" text="BỘ SƯU TẬP MỚI · MÙA SƯƠNG MUỐI · 2026 · " center="12" />
          <p className="ws07-hero__note"><b>Đầm lụa Hơi Thở</b><span>1.890.000đ · 4 màu</span></p>
        </div>
      </section>

      <div className="ws07-tick" aria-hidden="true"><div>{[0, 1].map(i => <p key={i}>Lụa tơ tằm Bảo Lộc <i>✺</i> Linen Đà Lạt <i>✺</i> Dạ Ý nhập khẩu <i>✺</i> May đo thủ công <i>✺</i> Nhuộm thực vật <i>✺</i> Sản xuất số lượng nhỏ <i>✺</i></p>)}</div></div>

      <section className="ws07-sec">
        <Head k="Bộ sưu tập" t={<>Ba câu chuyện <em>cho mùa này</em></>} />
        <div className="ws07-cols">
          {cols.map((c, i) => (
            <Link key={c.n} href={B + 'dich-vu/'} className="ws07-col" data-rv style={{ ...d(i * 120), background: c.bg }}>
              <span className="ws07-col__no">0{i + 1}</span>
              <Garment k={c.k} c={c.c} className="ws07-col__g" />
              <div><h3>{c.n}</h3><p>{c.s}</p></div>
              <span className="ws07-col__go">Khám phá →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="ws07-sec ws07-sec--tint">
        <div className="ws07-rowhead">
          <Head k="Mới về tuần này" t={<>Vừa rời <em>bàn cắt</em></>} />
          <Link className="ws07-link" href={B + 'dich-vu/'}>Xem tất cả 128 sản phẩm →</Link>
        </div>
        <div className="ws07-grid4">{PRODUCTS.slice(0, 4).map((p, i) => <Card key={p.n} p={p} i={i} />)}</div>
      </section>

      <section className="ws07-look">
        <div className="ws07-look__a" data-rv>
          <div className="ws07-look__frame"><Garment k="knit" c="#c7786a" className="ws07-look__g" /></div>
          <div className="ws07-look__frame ws07-look__frame--2"><Garment k="skirt" c="#8d9b82" className="ws07-look__g" /></div>
        </div>
        <div className="ws07-look__b" data-rv style={d(150)}>
          <p className="ws07-kick">Lookbook · Phố Phan Đình Phùng</p>
          <blockquote>“Một chiếc áo đẹp là chiếc áo bạn muốn mặc lại, <em>ngày mai</em> và mười năm sau.”</blockquote>
          <p className="ws07-sign">— Nguyễn Thu Sương, nhà sáng lập</p>
          <p>Chúng tôi may ít, may chậm. Mỗi thiết kế chỉ ra 200 chiếc, đánh số bằng tay trên nhãn vải.</p>
          <Link className="ws07-btn" href={B + 'gioi-thieu/'}>Đọc câu chuyện</Link>
        </div>
      </section>

      <section className="ws07-stats">
        {[['12', 'thợ may lành nghề'], ['200', 'chiếc mỗi thiết kế'], ['36', 'giờ cho một áo dạ'], ['4.8', 'điểm từ 9.400 đánh giá']].map(([n, l], i) => (
          <div key={l} data-rv style={d(i * 100)}><b data-count="">{n === '4.8' ? '4,8' : n}</b><span>{l}</span></div>
        ))}
      </section>

      <section className="ws07-sec">
        <Head k="@suong.atelier" t={<>Tủ đồ <em>của bạn</em></>} s="Gắn thẻ #mặcchậm để xuất hiện trên trang này." />
        <div className="ws07-insta">
          {PRODUCTS.slice(2, 8).map((p, i) => (
            <div key={p.n} className="ws07-insta__i" data-rv style={{ ...d(i * 70), background: `linear-gradient(${120 + i * 40}deg, ${p.bg}, ${p.sw[1] ?? p.c}55)` }}>
              <Garment k={p.k} c={p.c} />
              <span>♡ {[812, 1204, 640, 2318, 977, 1530][i]}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/* ---------- Câu chuyện ---------- */
function About() {
  const tl = [
    ['2018', 'Chiếc máy may đầu tiên', 'Sương may 20 chiếc đầm lụa trong căn gác 12m² phố Hàng Chuối, bán hết trong một buổi tối.'],
    ['2020', 'Làng lụa Bảo Lộc', 'Hợp tác với 3 hộ nuôi tằm, bắt đầu nhuộm màu từ vỏ bàng, lá chàm và củ nâu.'],
    ['2022', 'Atelier Hà Nội', 'Mở xưởng 12 thợ, nhận may đo và sửa đồ miễn phí trọn đời cho khách quen.'],
    ['2024', 'Showroom Sài Gòn', 'Không gian 2 tầng trên phố Tôn Thất Thiệp, có góc cà phê và phòng thử riêng.'],
    ['2026', 'Mùa Sương Muối', 'Bộ sưu tập thứ 12, lần đầu dùng len lông cừu tái chế từ áo cũ của khách.']
  ];
  const team = [['NS', 'Nguyễn Thu Sương', 'Nhà sáng lập · Thiết kế', '#c7786a'], ['TH', 'Trần Minh Hằng', 'Trưởng xưởng may', '#8d9b82'], ['LA', 'Lê Lan Anh', 'Vận hành & cửa hàng', '#b98a5e'], ['PK', 'Phạm Khôi', 'Nhiếp ảnh & lookbook', '#6f7d9a']];
  return (
    <>
      <section className="ws07-phero">
        <p className="ws07-kick" data-rv>Câu chuyện</p>
        <h1 data-rv style={d(100)}>May chậm,<br /><em>mặc lâu</em>, sống mềm.</h1>
        <div className="ws07-phero__art" aria-hidden="true">
          {(['dress', 'coat', 'knit'] as const).map((k, i) => <Garment key={k} k={k} c={['#d9a39a', '#b98a5e', '#8d9b82'][i]} className={`ws07-float ws07-float--${i}`} />)}
        </div>
      </section>
      <section className="ws07-story">
        <p className="ws07-drop" data-rv>Sương bắt đầu từ một câu hỏi giản dị: vì sao tủ đồ của chúng ta ngày càng đầy, mà buổi sáng vẫn “không có gì để mặc”? Chúng tôi chọn đi ngược — ít mẫu hơn, vải tốt hơn, đường may kỹ hơn — để mỗi món đồ được mặc hàng trăm lần thay vì vài lần.</p>
        <div className="ws07-vals">
          {[['Vải có nguồn gốc', 'Biết tên từng hộ nuôi tằm, từng xưởng dệt linen chúng tôi làm việc cùng.'], ['Số lượng nhỏ', 'Tối đa 200 chiếc mỗi mẫu. Hết là hết, không sản xuất lại hàng loạt.'], ['Sửa trọn đời', 'Mang áo cũ đến atelier, chúng tôi sửa lại miễn phí — mãi mãi.']].map(([t, s], i) => (
            <div key={t} data-rv style={d(i * 120)}><span className="ws07-vals__n">0{i + 1}</span><h3>{t}</h3><p>{s}</p></div>
          ))}
        </div>
      </section>
      <section className="ws07-sec ws07-sec--tint">
        <Head k="Hành trình" t={<>Tám năm <em>trên bàn cắt</em></>} />
        <ol className="ws07-tl">
          {tl.map(([y, t, s], i) => <li key={y} data-rv style={d(i * 100)}><b>{y}</b><h3>{t}</h3><p>{s}</p></li>)}
        </ol>
      </section>
      <section className="ws07-sec">
        <Head k="Từ sợi tơ đến tủ đồ" t={<>Một chiếc đầm đi qua <em>7 đôi tay</em></>} />
        <div className="ws07-proc">
          {['Ươm tơ', 'Nhuộm lá', 'Dệt tay', 'Rập mẫu', 'Cắt vải', 'May & là', 'Đánh số'].map((s, i) => (
            <div key={s} data-rv style={d(i * 70)}><span style={{ background: ['#ead9b0', '#8d9b82', '#d9a39a', '#ece6d8', '#c7786a', '#b98a5e', '#1b1917'][i] }} />{s}</div>
          ))}
        </div>
      </section>
      <section className="ws07-sec ws07-sec--tint">
        <Head k="Những người làm nên Sương" t={<>Đội ngũ <em>atelier</em></>} />
        <div className="ws07-team">
          {team.map(([ini, n, r, c], i) => (
            <div key={n} data-rv style={d(i * 100)}>
              <div className="ws07-team__p" style={{ ['--c' as string]: c }}><span>{ini}</span></div>
              <h3>{n}</h3><p>{r}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/* ---------- Cửa hàng ---------- */
function Shop() {
  return (
    <>
      <section className="ws07-pband">
        <div>
          <p className="ws07-kick">Cửa hàng · Thu Đông 2026</p>
          <h1>Tất cả <em>sản phẩm</em></h1>
        </div>
        <div className="ws07-pband__cats">
          {['Tất cả', 'Đầm', 'Áo khoác', 'Áo & sơ mi', 'Chân váy', 'Quần', 'Phụ kiện'].map((c, i) => <span key={c} className={i === 0 ? 'is-on' : ''}>{c}</span>)}
        </div>
      </section>
      <section className="ws07-shop">
        <aside className="ws07-filt">
          <details open><summary>Danh mục</summary>
            {[['Đầm', 24], ['Áo khoác', 16], ['Áo & sơ mi', 31], ['Chân váy', 18], ['Quần', 14], ['Phụ kiện', 25]].map(([c, n], i) => <label key={c}><input type="checkbox" defaultChecked={i < 2} />{c}<small>{n}</small></label>)}
          </details>
          <details open><summary>Kích cỡ</summary><div className="ws07-sizes">{['XS', 'S', 'M', 'L', 'XL', 'May đo'].map((s, i) => <span key={s} className={i === 2 ? 'is-on' : ''}>{s}</span>)}</div></details>
          <details open><summary>Màu sắc</summary><div className="ws07-colors">{['#d9a39a', '#c7786a', '#b98a5e', '#ead9b0', '#ece6d8', '#8d9b82', '#9fb3c2', '#3b3a42', '#1b1917'].map((c, i) => <i key={c} style={{ background: c }} className={i === 1 ? 'is-on' : ''} />)}</div></details>
          <details open><summary>Khoảng giá</summary>
            <div className="ws07-range"><span style={{ left: '12%', right: '30%' }} /><b style={{ left: '12%' }} /><b style={{ left: '70%' }} /></div>
            <p className="ws07-range__v"><span>500.000đ</span><span>3.000.000đ</span></p>
          </details>
          <details><summary>Chất liệu</summary>{['Lụa tơ tằm', 'Linen', 'Dạ', 'Len', 'Da thật'].map(c => <label key={c}><input type="checkbox" />{c}</label>)}</details>
        </aside>
        <div>
          <div className="ws07-bar">
            <p><b>128</b> sản phẩm · đang lọc: <span className="ws07-chip">Đầm ✕</span><span className="ws07-chip">Áo khoác ✕</span><span className="ws07-chip">Size M ✕</span></p>
            <label>Sắp xếp <select defaultValue="new"><option value="new">Mới nhất</option><option>Bán chạy</option><option>Giá tăng dần</option></select></label>
          </div>
          <div className="ws07-grid3">
            {PRODUCTS.map((p, i) => <Card key={p.n} p={p} i={i % 3} />)}
          </div>
          <div className="ws07-promo" data-rv>
            <div><p className="ws07-kick">Dịch vụ may đo</p><h3>Không vừa size nào? <em>Chúng tôi may riêng cho bạn.</em></h3><p>Đặt lịch đo tại atelier, nhận áo sau 10 ngày. Phụ phí từ 350.000đ.</p></div>
            <Link className="ws07-btn" href={B + 'lien-he/'}>Đặt lịch đo</Link>
          </div>
          <nav className="ws07-pager" aria-label="Phân trang"><span className="is-on">1</span><span>2</span><span>3</span><span>…</span><span>14</span><span>Sau →</span></nav>
        </div>
      </section>
    </>
  );
}

/* ---------- Tạp chí ---------- */
const POSTS = [
  { t: 'Mười cách thắt khăn lụa cho mùa gió mùa', c: 'Phong cách', m: '6 phút', dt: '16/12/2026', bg: 'linear-gradient(135deg,#f3e1da,#d9a39a)', k: 'dress' as const, col: '#f8efe9' },
  { t: 'Nhuộm lụa bằng vỏ cây bàng: một ngày ở Bảo Lộc', c: 'Chất liệu', m: '9 phút', dt: '12/12/2026', bg: 'linear-gradient(135deg,#e6eadf,#8d9b82)', k: 'skirt' as const, col: '#e9efe5' },
  { t: 'Cách giặt và cất áo dạ để mặc được 10 năm', c: 'Bảo quản', m: '5 phút', dt: '08/12/2026', bg: 'linear-gradient(135deg,#efe3d2,#b98a5e)', k: 'coat' as const, col: '#f4ecdc' },
  { t: 'Tủ đồ con nhộng 24 món cho cô nàng công sở', c: 'Phong cách', m: '7 phút', dt: '02/12/2026', bg: 'linear-gradient(135deg,#dfe4e2,#9fb3c2)', k: 'tee' as const, col: '#f5f3ee' },
  { t: 'Hậu trường chụp lookbook trên phố Phan Đình Phùng', c: 'Hậu trường', m: '4 phút', dt: '27/11/2026', bg: 'linear-gradient(135deg,#e4e1e6,#3b3a42)', k: 'pants' as const, col: '#cbc6d0' },
  { t: 'Vì sao chúng tôi chỉ may 200 chiếc mỗi mẫu', c: 'Câu chuyện', m: '6 phút', dt: '20/11/2026', bg: 'linear-gradient(135deg,#f4e4dc,#c7786a)', k: 'knit' as const, col: '#fbe9e1' }
];
function Journal() {
  return (
    <>
      <section className="ws07-pband ws07-pband--mag">
        <div><p className="ws07-kick">Tạp chí Sương · Số 12</p><h1>Chuyện <em>mặc chậm</em></h1></div>
        <div className="ws07-pband__cats">{['Tất cả', 'Phong cách', 'Chất liệu', 'Bảo quản', 'Hậu trường', 'Câu chuyện'].map((c, i) => <span key={c} className={i === 0 ? 'is-on' : ''}>{c}</span>)}</div>
      </section>
      <section className="ws07-feat" data-rv>
        <div className="ws07-feat__img"><span className="ws07-sun" /><Figure className="ws07-feat__fig" dress="#8d9b82" scarf="#d9a39a" /></div>
        <div className="ws07-feat__t">
          <p className="ws07-kick">Bài nổi bật · Phong cách</p>
          <h2>Mùa đông này, hãy mặc <em>như một người Hà Nội</em> năm 1990</h2>
          <p>Áo dạ dài qua gối, khăn len quấn hờ và đôi giày da cũ — chúng tôi lục lại album gia đình để tìm cảm hứng cho bộ sưu tập Mùa Sương Muối.</p>
          <p className="ws07-meta">Nguyễn Thu Sương · 18/12/2026 · 11 phút đọc</p>
          <span className="ws07-btn">Đọc bài</span>
        </div>
      </section>
      <section className="ws07-sec">
        <div className="ws07-posts">
          {POSTS.map((p, i) => (
            <article key={p.t} className="ws07-post" data-rv style={d((i % 3) * 100)}>
              <div className="ws07-post__img" style={{ background: p.bg }}><Garment k={p.k} c={p.col} /></div>
              <p className="ws07-meta"><b>{p.c}</b> · {p.dt} · {p.m}</p>
              <h3>{p.t}</h3>
            </article>
          ))}
        </div>
      </section>
      <section className="ws07-news" data-rv>
        <Badge className="ws07-badge ws07-badge--sm" text="THƯ TỪ SƯƠNG · MỖI THÁNG MỘT LÁ · " center="✉" />
        <div><h2>Nhận tạp chí <em>qua email</em></h2><p>Một lá thư dài mỗi tháng, không quảng cáo dồn dập. Hơn 18.000 người đang đọc.</p></div>
        <DemoForm className="ws07-news__f"><input type="email" placeholder="ten@email.com" aria-label="Email" required /><button className="ws07-btn" type="submit">Đăng ký</button></DemoForm>
      </section>
    </>
  );
}

/* ---------- Liên hệ ---------- */
function Contact() {
  return (
    <>
      <section className="ws07-pband"><div><p className="ws07-kick">Ghé thăm Sương</p><h1>Hẹn gặp <em>ở atelier</em></h1></div></section>
      <section className="ws07-contact">
        <div className="ws07-map" data-rv>
          <svg viewBox="0 0 600 440" aria-label="Bản đồ minh hoạ khu phố cổ Hà Nội">
            <rect width="600" height="440" fill="#ece5d8" />
            <path d="M60 0 Q140 120 110 240 T170 440" fill="none" stroke="#f8f4ec" strokeWidth="26" />
            <path d="M0 160 Q220 140 330 190 T600 170" fill="none" stroke="#f8f4ec" strokeWidth="22" />
            <path d="M0 330 L600 300" stroke="#f8f4ec" strokeWidth="16" />
            <path d="M420 0 L380 440" stroke="#f8f4ec" strokeWidth="18" />
            <path d="M250 0 L270 440" stroke="#f8f4ec" strokeWidth="10" />
            <ellipse cx="470" cy="380" rx="120" ry="70" fill="#cdd8d4" />
            <text x="430" y="386" fontSize="14" fill="#6f8580" fontStyle="italic">Hồ Hoàn Kiếm</text>
            {[[150, 60, 80, 70], [300, 40, 90, 120], [460, 40, 100, 100], [150, 220, 90, 80], [300, 220, 60, 60], [20, 200, 60, 100]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="6" fill="#e2d9c9" />)}
            <text x="200" y="152" fontSize="12" fill="#8a8077" letterSpacing="2">HÀNG CHUỐI</text>
            <g className="ws07-pin"><circle cx="318" cy="200" r="34" fill="#c7786a" opacity=".2" /><path d="M318 222 C300 196 296 186 296 176 a22 22 0 0144 0 c0 10-4 20-22 46z" fill="#c7786a" /><circle cx="318" cy="176" r="8" fill="#fff" /></g>
          </svg>
          <div className="ws07-map__card"><b>Atelier Hà Nội</b><span>18 Hàng Chuối, Hai Bà Trưng</span></div>
        </div>
        <div className="ws07-contact__r">
          <div className="ws07-shops">
            {[['Atelier Hà Nội', '18 Hàng Chuối, Hai Bà Trưng', '09:00 – 21:00 mỗi ngày', 'Nhận may đo · sửa đồ'], ['Showroom Sài Gòn', '42 Tôn Thất Thiệp, Quận 1', '09:30 – 22:00 mỗi ngày', 'Có phòng thử riêng · cà phê']].map(([n, a, h, x], i) => (
              <div key={n} data-rv style={d(i * 120)}><h3>{n}</h3><p>{a}</p><p><b>{h}</b></p><p className="ws07-meta">{x}</p></div>
            ))}
          </div>
          <DemoForm className="ws07-form">
            <h3>Gửi lời nhắn</h3>
            <div className="ws07-form__2"><label>Họ tên<input placeholder="Nguyễn Minh Anh" required /></label><label>Số điện thoại<input placeholder="09xx xxx xxx" /></label></div>
            <label>Bạn cần gì?<select defaultValue="may"><option value="may">Đặt lịch may đo</option><option>Đổi size / đổi trả</option><option>Hợp tác & báo chí</option></select></label>
            <label>Lời nhắn<textarea rows={4} placeholder="Ví dụ: Tôi muốn may một chiếc áo dạ dáng dài, cao 1m62…" /></label>
            <button className="ws07-btn" type="submit">Gửi cho Sương</button>
          </DemoForm>
        </div>
      </section>
      <section className="ws07-sec ws07-sec--tint">
        <Head k="Câu hỏi thường gặp" t={<>Trước khi <em>bạn ghé</em></>} />
        <div className="ws07-faq">
          {[['Có cần đặt lịch trước khi đến may đo?', 'Nên đặt trước 1 ngày để thợ chuẩn bị mẫu vải. Khách vãng lai vẫn được phục vụ nếu còn chỗ.'], ['Đổi size online như thế nào?', 'Trong 30 ngày, gửi lại qua bưu cục gần nhất — Sương chịu phí vận chuyển hai chiều.'], ['Lụa có giặt máy được không?', 'Nên giặt tay nước lạnh với dầu gội. Mỗi áo đều kèm thẻ hướng dẫn bảo quản.'], ['Có xuất hoá đơn VAT không?', 'Có, điền thông tin công ty ở bước thanh toán hoặc nhắn hotline 1900 6868.']].map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>
    </>
  );
}

export function FashionSite({ page }: { page: string }) {
  let body: React.ReactNode;
  switch (page) {
    case 'gioi-thieu': body = <About />; break;
    case 'dich-vu': body = <Shop />; break;
    case 'tin-tuc': body = <Journal />; break;
    case 'lien-he': body = <Contact />; break;
    default: body = <Home />;
  }
  return (
    <main className="ws07 ws07--site">
      <DemoFx />
      <Header page={page} />
      {body}
      <Footer />
    </main>
  );
}
