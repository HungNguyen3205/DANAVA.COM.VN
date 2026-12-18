/** Website "Lam Ngọc Land" — chủ đầu tư & sàn giao dịch bất động sản cao cấp: trang chủ, giới thiệu, dự án, tin tức, liên hệ. */
import Link from 'next/link';
import { Countdown, DemoForm, DemoFx } from '../../fx';
import { FloorPlan, Ic, Logo, MapArt, ProjectArt, Skyline, type Kind } from './art';

export const href = (p: string) => `/demo/web-bat-dong-san/${p ? p + '/' : ''}`;
const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });

export const PROJECTS: { n: string; city: string; area: string; type: string; price: string; kind: Kind; hue: number; st: string; spec: string; units: string }[] = [
  { n: 'Lam Ngọc Riverside', city: 'TP.HCM', area: 'Thủ Đức', type: 'Căn hộ', price: 'Từ 8,6 tỷ', kind: 'tower', hue: 248, st: 'Đang mở bán', spec: '42 tầng · 1–3PN · 58–142 m²', units: '612 căn' },
  { n: 'Sky Villa Sơn Trà', city: 'Đà Nẵng', area: 'Sơn Trà', type: 'Biệt thự trên không', price: 'Từ 32 tỷ', kind: 'twin', hue: 220, st: 'Sắp mở bán', spec: '2 tháp · 36 sky villa · 280–420 m²', units: '36 căn' },
  { n: 'The Lagoon Residences', city: 'Quảng Ninh', area: 'Hạ Long', type: 'Biệt thự', price: 'Từ 24 tỷ', kind: 'villa', hue: 200, st: 'Đang mở bán', spec: 'Mặt vịnh · 4–5PN · 350 m² đất', units: '84 căn' },
  { n: 'Lam Ngọc Tây Hồ', city: 'Hà Nội', area: 'Tây Hồ', type: 'Căn hộ', price: 'Từ 12,4 tỷ', kind: 'bay', hue: 265, st: 'Đang mở bán', spec: '28 tầng · view hồ · 2–4PN', units: '286 căn' },
  { n: 'Mây Đồi Villas', city: 'Lâm Đồng', area: 'Đà Lạt', type: 'Nghỉ dưỡng', price: 'Từ 15 tỷ', kind: 'hill', hue: 280, st: 'Đã bàn giao', spec: 'Đồi thông · 3PN · 400 m² đất', units: '48 căn' },
  { n: 'Lam Ngọc Tower', city: 'TP.HCM', area: 'Quận 1', type: 'Văn phòng', price: 'Thuê 1,2 triệu/m²', kind: 'office', hue: 232, st: 'Cho thuê', spec: 'Hạng A · 36 tầng · sàn 1.800 m²', units: '64.000 m²' },
  { n: 'Cát Trắng Resort Homes', city: 'Kiên Giang', area: 'Phú Quốc', type: 'Nghỉ dưỡng', price: 'Từ 18 tỷ', kind: 'resort', hue: 190, st: 'Sắp mở bán', spec: 'Bãi Kem · 2–4PN · hồ bơi riêng', units: '120 căn' },
  { n: 'Lam Ngọc Garden', city: 'TP.HCM', area: 'Thủ Thiêm', type: 'Nhà phố', price: 'Từ 28 tỷ', kind: 'shop', hue: 20, st: 'Đang mở bán', spec: 'Shophouse 5 tầng · 7×20 m', units: '96 căn' }
];

const NAV: [string, string][] = [['', 'Trang chủ'], ['gioi-thieu', 'Giới thiệu'], ['dich-vu', 'Dự án'], ['tin-tuc', 'Tin tức'], ['lien-he', 'Liên hệ']];

export function SiteShell({ page, children }: { page: string; children: React.ReactNode }) {
  return (
    <main className="ws06 ws06--site">
      <DemoFx />
      <header className="ws06-nav">
        <Link href={href('')} className="ws06-nav__logo"><Logo light /></Link>
        <nav aria-label="Điều hướng chính">
          {NAV.map(([p, l]) => <Link key={p} href={href(p)} aria-current={p === page ? 'page' : undefined}>{l}</Link>)}
        </nav>
        <a className="ws06-nav__hot" href="tel:19006868"><Ic n="phone" /> 1900 6868</a>
        <Link href={href('lien-he')} className="ws06-btn ws06-btn--glow">Đặt lịch tham quan</Link>
      </header>
      {children}
      <footer className="ws06-foot">
        <div className="ws06-foot__sky" aria-hidden="true"><Skyline id="ws06ft" tower={false} /></div>
        <div className="ws06-foot__in">
          <div className="ws06-foot__brand"><Logo light /><p>Kiến tạo những công trình biết đón ánh sáng — nơi mỗi buổi chiều là một bức tranh.</p>
            <div className="ws06-foot__soc">{['Fb', 'Yt', 'Zl', 'In'].map(s => <a key={s} href="#" aria-label={s}>{s}</a>)}</div></div>
          <div><h4>Dự án</h4>{PROJECTS.slice(0, 5).map(p => <Link key={p.n} href={href('dich-vu')}>{p.n}</Link>)}</div>
          <div><h4>Lam Ngọc</h4>{NAV.slice(1).map(([p, l]) => <Link key={p} href={href(p)}>{l}</Link>)}<Link href={href('quan-tri')}>Cổng đối tác</Link></div>
          <div><h4>Liên hệ</h4><p><Ic n="pin" /> Tầng 36, Lam Ngọc Tower, 2 Tôn Đức Thắng, Q.1, TP.HCM</p><p><Ic n="phone" /> 1900 6868</p><p><Ic n="mail" /> hello@lamngocland.vn</p></div>
        </div>
        <p className="ws06-foot__bot">© 2026 Lam Ngọc Land · Thương hiệu minh hoạ do DANAVA thiết kế · Mọi hình ảnh mang tính minh hoạ</p>
      </footer>
    </main>
  );
}

const Eyebrow = ({ children }: { children: React.ReactNode }) => <p className="ws06-eye">{children}</p>;
function PCard({ p, i }: { p: (typeof PROJECTS)[number]; i: number }) {
  return (
    <article className="ws06-pcard" data-rv="" style={d((i % 4) * 90)}>
      <div className="ws06-pcard__art"><ProjectArt id={`pc${i}`} kind={p.kind} hue={p.hue} /><span className={`ws06-tag ws06-tag--${p.st === 'Đang mở bán' ? 'on' : p.st === 'Sắp mở bán' ? 'soon' : 'done'}`}>{p.st}</span><button type="button" aria-label="Yêu thích"><Ic n="heart" /></button></div>
      <div className="ws06-pcard__b">
        <p className="ws06-pcard__loc"><Ic n="pin" /> {p.area}, {p.city} · {p.type}</p>
        <h3>{p.n}</h3><p className="ws06-pcard__spec">{p.spec}</p>
        <div className="ws06-pcard__f"><b>{p.price}</b><span>{p.units}</span><Link href={href('lien-he')} aria-label={`Xem ${p.n}`}><Ic n="arrow" /></Link></div>
      </div>
    </article>
  );
}

/* ================= Trang chủ ================= */
export function Home() {
  return (
    <>
      <section className="ws06-hero">
        <Skyline id="ws06h" className="ws06-hero__sky" />
        <div className="ws06-hero__in">
          <Eyebrow>Chủ đầu tư bất động sản hạng sang · 18 năm</Eyebrow>
          <h1 data-rv="">Sống giữa <em>những tầng mây</em>,<br />thức dậy cùng thành phố</h1>
          <p data-rv="" style={d(120)}>Lam Ngọc Land kiến tạo căn hộ, biệt thự và khu nghỉ dưỡng nơi kiến trúc trò chuyện với ánh sáng — từ bờ sông Sài Gòn đến vịnh Hạ Long.</p>
          <form className="ws06-find" data-rv="" style={d(240)} action="#">
            <label><small>Thành phố</small><select defaultValue="hcm" aria-label="Thành phố"><option value="hcm">TP. Hồ Chí Minh</option><option>Hà Nội</option><option>Đà Nẵng</option><option>Phú Quốc</option></select></label>
            <label><small>Loại hình</small><select aria-label="Loại hình"><option>Căn hộ hạng sang</option><option>Biệt thự</option><option>Nghỉ dưỡng</option><option>Nhà phố</option></select></label>
            <label><small>Ngân sách</small><select aria-label="Ngân sách"><option>8 – 15 tỷ</option><option>15 – 30 tỷ</option><option>Trên 30 tỷ</option></select></label>
            <Link href={href('dich-vu')} className="ws06-btn ws06-btn--glow"><Ic n="search" /> Tìm dự án</Link>
          </form>
        </div>
        <div className="ws06-hero__badge" aria-hidden="true"><b>42</b><span>tầng<br />Riverside</span></div>
        <div className="ws06-hero__scroll" aria-hidden="true"><i /> Cuộn để khám phá</div>
      </section>

      <section className="ws06-stats">
        {[['18', 'năm kiến tạo'], ['24', 'dự án trên 9 tỉnh thành'], ['18.400', 'căn đã bàn giao'], ['97', '% khách hài lòng']].map(([v, l], i) => (
          <div key={l} data-rv="" style={d(i * 90)}><b><span data-count="">{v}</span>{i === 3 ? '%' : '+'}</b><p>{l.replace('% ', '')}</p></div>
        ))}
      </section>

      <section className="ws06-spot">
        <div className="ws06-spot__art" data-rv="">
          <ProjectArt id="spot" kind="tower" hue={248} />
          <div className="ws06-spot__chip"><Ic n="sparkle" /> Ra mắt đợt 3 · 120 căn view sông</div>
        </div>
        <div className="ws06-spot__txt" data-rv="" style={d(140)}>
          <Eyebrow>Dự án tiêu điểm</Eyebrow>
          <h2>Lam Ngọc <em>Riverside</em></h2>
          <p>Toà tháp 42 tầng uốn cong như một cánh buồm bên sông Sài Gòn. Mỗi căn hộ đều có lô-gia đón hoàng hôn, trần cao 3,2 m và sảnh đón 5 sao.</p>
          <ul className="ws06-spec">
            <li><Ic n="building" /><b>42 tầng</b><small>612 căn hộ</small></li>
            <li><Ic n="area" /><b>58–142 m²</b><small>1 đến 3 phòng ngủ</small></li>
            <li><Ic n="key" /><b>Q4/2027</b><small>Bàn giao hoàn thiện</small></li>
            <li><Ic n="shield" /><b>Sổ hồng</b><small>Sở hữu lâu dài</small></li>
          </ul>
          <div className="ws06-spot__cd"><small>Ưu đãi chiết khấu 9% khép lại sau</small><Countdown days={3} className="ws06-cd" /></div>
          <div className="ws06-row"><Link href={href('dich-vu')} className="ws06-btn">Xem chi tiết dự án</Link><Link href={href('lien-he')} className="ws06-btn ws06-btn--line">Nhận bảng giá</Link></div>
        </div>
      </section>

      <section className="ws06-sec">
        <div className="ws06-sec__h"><div><Eyebrow>Bộ sưu tập</Eyebrow><h2>Những địa chỉ <em>đáng sống</em></h2></div><Link href={href('dich-vu')} className="ws06-more">Tất cả 24 dự án <Ic n="arrow" /></Link></div>
        <div className="ws06-pgrid">{PROJECTS.slice(0, 4).map((p, i) => <PCard key={p.n} p={p} i={i} />)}</div>
      </section>

      <section className="ws06-plan">
        <div className="ws06-plan__txt" data-rv="">
          <Eyebrow>Mặt bằng điển hình</Eyebrow>
          <h2>Từng mét vuông <em>được vẽ cho ánh sáng</em></h2>
          <p>Không gian mở, không hành lang thừa, mọi phòng ngủ đều có cửa sổ lớn. Chọn loại căn để xem bố trí.</p>
          <div className="ws06-plan__tabs" role="tablist">{['1PN · 58 m²', '2PN · 86 m²', '3PN · 118 m²', 'Penthouse'].map((t, i) => <span key={t} role="tab" aria-selected={i === 1}>{t}</span>)}</div>
          <dl><div><dt>Hướng</dt><dd>Đông Nam</dd></div><div><dt>Thông thuỷ</dt><dd>86,4 m²</dd></div><div><dt>Giá từ</dt><dd>11,2 tỷ</dd></div></dl>
        </div>
        <div className="ws06-plan__draw" data-rv="" style={d(140)}><FloorPlan type="2PN" /><span className="ws06-plan__n">N ↑</span></div>
      </section>

      <section className="ws06-life">
        <div className="ws06-sec__h ws06-sec__h--c"><div><Eyebrow>Phong cách sống</Eyebrow><h2>Một ngày <em>ở trên mây</em></h2></div></div>
        <div className="ws06-life__g">
          {[['wave', 'Hồ bơi vô cực tầng 40', '06:00 · Bơi giữa sương sớm, nhìn thành phố thức giấc.'], ['leaf', 'Vườn treo 3.000 m²', '10:00 · Lối dạo lát gỗ, cây xanh trên tầng 18.'], ['star', 'Sky lounge & bar', '18:30 · Hoàng hôn rót vàng xuống mặt sông.'], ['shield', 'An ninh 3 lớp', '24/7 · Thẻ từ, nhận diện khuôn mặt, quản gia riêng.'], ['car', 'Bến du thuyền riêng', 'Cuối tuần · Ra vịnh chỉ 20 phút.'], ['heart', 'Trường quốc tế & y tế', 'Bán kính 2 km · Đủ đầy cho cả gia đình.']].map(([ic, t, s], i) => (
            <div key={t} className="ws06-life__c" data-rv="" style={d(i * 80)}><span><Ic n={ic} /></span><h3>{t}</h3><p>{s}</p></div>
          ))}
        </div>
      </section>

      <section className="ws06-quote" data-rv="">
        <Ic n="quote" />
        <blockquote>“Buổi chiều đầu tiên ở căn 3708, cả nhà ngồi im nhìn mặt trời lặn xuống sông. Lúc đó tôi biết mình đã chọn đúng.”</blockquote>
        <p><b>Chị Trần Ngọc Hân</b> · Cư dân Lam Ngọc Riverside, tháp A</p>
        <div className="ws06-quote__dots" aria-hidden="true"><i className="is-on" /><i /><i /></div>
      </section>

      <section className="ws06-cta">
        <Skyline id="ws06cta" className="ws06-cta__sky" tower={false} />
        <div className="ws06-cta__in" data-rv="">
          <h2>Nhận bảng giá & chính sách <em>đợt 3</em></h2>
          <p>Chuyên viên của Lam Ngọc sẽ gọi lại trong 15 phút, kèm lịch xem nhà mẫu riêng.</p>
          <DemoForm className="ws06-cta__f"><input placeholder="Họ và tên" aria-label="Họ và tên" /><input placeholder="Số điện thoại" aria-label="Số điện thoại" /><button className="ws06-btn ws06-btn--glow" type="submit">Gửi yêu cầu</button></DemoForm>
        </div>
      </section>
    </>
  );
}

/* ================= Giới thiệu ================= */
function PageHero({ eye, title, sub, id }: { eye: string; title: React.ReactNode; sub: string; id: string }) {
  return (
    <section className="ws06-phero">
      <Skyline id={id} className="ws06-phero__sky" tower={id === 'ws06ab'} />
      <div className="ws06-phero__in"><Eyebrow>{eye}</Eyebrow><h1 data-rv="">{title}</h1><p data-rv="" style={d(120)}>{sub}</p></div>
    </section>
  );
}

export function About() {
  const tl = [['2008', 'Khởi đầu bên sông', 'Thành lập tại TP.HCM với dự án nhà phố 42 căn đầu tiên ở Thảo Điền.'], ['2013', 'Toà tháp đầu tiên', 'Lam Ngọc Sunrise 28 tầng — bàn giao sớm 4 tháng.'], ['2017', 'Vươn ra biển', 'Ra mắt The Lagoon Residences tại Hạ Long, giải Kiến trúc Xanh ASEAN.'], ['2021', 'Chuẩn LEED Gold', 'Toàn bộ dự án mới đạt chứng chỉ công trình xanh quốc tế.'], ['2024', 'Lam Ngọc Tower', 'Toà văn phòng hạng A tại Quận 1 trở thành trụ sở tập đoàn.'], ['2026', '18.400 căn', 'Cộng đồng 60.000 cư dân trên 9 tỉnh thành.']];
  const lead = [['Nguyễn Hoàng Lam', 'Chủ tịch HĐQT', 'Kiến trúc sư, 25 năm phát triển đô thị'], ['Phạm Thu Ngọc', 'Tổng giám đốc', 'Cựu giám đốc đầu tư quỹ BĐS châu Á'], ['Lê Minh Khang', 'Giám đốc thiết kế', 'Thạc sĩ kiến trúc ĐH Delft, Hà Lan'], ['Võ Thanh Trúc', 'Giám đốc kinh doanh', 'Dẫn dắt 320 chuyên viên tư vấn']];
  return (
    <>
      <PageHero id="ws06ab" eye="Về Lam Ngọc Land" title={<>Chúng tôi xây <em>những buổi chiều</em></>} sub="18 năm, 24 dự án, một niềm tin duy nhất: ngôi nhà đẹp nhất là ngôi nhà biết đón ánh sáng." />
      <section className="ws06-story">
        <div data-rv=""><Eyebrow>Câu chuyện</Eyebrow><h2>Từ một bản vẽ <em>trên khăn giấy</em></h2></div>
        <div data-rv="" style={d(120)}>
          <p className="ws06-lead">Năm 2008, kiến trúc sư Nguyễn Hoàng Lam phác thảo một toà nhà có mọi căn hộ đều nhìn được hoàng hôn — trên chiếc khăn giấy ở quán cà phê ven sông.</p>
          <p>Bản phác thảo ấy trở thành triết lý của Lam Ngọc Land: thiết kế xuất phát từ ánh sáng, gió và tầm nhìn; vật liệu bền vững; tiện ích phục vụ những khoảnh khắc nhỏ nhất của cuộc sống. Hôm nay, hơn 60.000 cư dân đang sống trong những công trình được vẽ từ cùng một ý tưởng.</p>
          <div className="ws06-sign">Hoàng Lam</div>
        </div>
      </section>
      <section className="ws06-tl">
        <div className="ws06-sec__h ws06-sec__h--c"><div><Eyebrow>Hành trình</Eyebrow><h2>Mỗi năm <em>một tầng cao mới</em></h2></div></div>
        <ol>{tl.map(([y, t, s], i) => <li key={y} data-rv="" style={d(i * 90)}><b>{y}</b><i aria-hidden="true" /><h3>{t}</h3><p>{s}</p></li>)}</ol>
      </section>
      <section className="ws06-vals">
        {[['sparkle', 'Ánh sáng là vật liệu', 'Mỗi mặt bằng được mô phỏng nắng 365 ngày trước khi chốt thiết kế.'], ['leaf', 'Xanh từ móng', 'Vật liệu tái chế, kính Low-E, năng lượng mặt trời trên mái.'], ['shield', 'Minh bạch tuyệt đối', 'Tiến độ cập nhật hằng tuần, pháp lý công khai trên website.']].map(([ic, t, s], i) => (
          <div key={t} data-rv="" style={d(i * 100)}><Ic n={ic} /><h3>{t}</h3><p>{s}</p></div>
        ))}
      </section>
      <section className="ws06-sec">
        <div className="ws06-sec__h"><div><Eyebrow>Ban lãnh đạo</Eyebrow><h2>Những người <em>vẽ nên đường chân trời</em></h2></div></div>
        <div className="ws06-lead4">{lead.map(([n, r, s], i) => (
          <div key={n} className="ws06-person" data-rv="" style={d(i * 90)}>
            <div className="ws06-person__arch" style={{ ['--h' as string]: `${240 + i * 14}` }}><span>{n.split(' ').slice(-2).map(w => w[0]).join('')}</span></div>
            <h3>{n}</h3><b>{r}</b><p>{s}</p>
          </div>
        ))}</div>
      </section>
      <section className="ws06-awards">
        <p>Giải thưởng & đối tác</p>
        <div>{['PropertyGuru Asia 2026', 'Dot Property Awards', 'LEED Gold · USGBC', 'BCI Top 10', 'Kiến trúc Xanh ASEAN'].map(a => <span key={a}><Ic n="star" /> {a}</span>)}</div>
      </section>
    </>
  );
}

/* ================= Dự án ================= */
export function Projects() {
  return (
    <>
      <PageHero id="ws06pj" eye="Danh mục dự án" title={<>24 dự án, <em>một chuẩn mực</em></>} sub="Căn hộ hạng sang, biệt thự, nghỉ dưỡng và văn phòng hạng A — trải dài từ Bắc vào Nam." />
      <section className="ws06-filter" data-rv="">
        <div className="ws06-filter__row"><span className="ws06-filter__l">Thành phố</span>{['Tất cả', 'TP.HCM', 'Hà Nội', 'Đà Nẵng', 'Quảng Ninh', 'Phú Quốc', 'Đà Lạt'].map((c, i) => <button type="button" key={c} className={i === 1 ? 'is-on' : ''}>{c}</button>)}</div>
        <div className="ws06-filter__row"><span className="ws06-filter__l">Loại hình</span>{['Căn hộ', 'Biệt thự', 'Nghỉ dưỡng', 'Nhà phố', 'Văn phòng'].map((c, i) => <button type="button" key={c} className={i === 0 ? 'is-on' : ''}>{c}</button>)}</div>
        <div className="ws06-filter__bar">
          <label className="ws06-range"><small>Ngân sách: 8 – 30 tỷ</small><span><i style={{ left: '18%', right: '30%' }} /></span></label>
          <label className="ws06-sel"><small>Sắp xếp</small><select aria-label="Sắp xếp"><option>Mới mở bán</option><option>Giá tăng dần</option><option>Giá giảm dần</option></select></label>
          <div className="ws06-view"><span className="is-on"><Ic n="grid" /></span><span><Ic n="list" /></span></div>
        </div>
      </section>
      <section className="ws06-sec ws06-sec--tight">
        <p className="ws06-count">Hiển thị <b>8</b> / 24 dự án · Đang lọc: TP.HCM, Căn hộ</p>
        <div className="ws06-pgrid">{PROJECTS.map((p, i) => <PCard key={p.n} p={p} i={i} />)}</div>
        <div className="ws06-pager"><span className="is-on">1</span><span>2</span><span>3</span><span><Ic n="arrow" /></span></div>
      </section>
      <section className="ws06-why">
        <div data-rv=""><Eyebrow>Chính sách bán hàng</Eyebrow><h2>Sở hữu <em>nhẹ nhàng</em> hơn bạn nghĩ</h2></div>
        <ul>{[['Thanh toán 15%', 'đến khi nhận nhà, ngân hàng hỗ trợ 70%'], ['Miễn lãi 24 tháng', 'ân hạn nợ gốc đến khi bàn giao'], ['Chiết khấu 9%', 'khi thanh toán sớm 95%'], ['Cam kết thuê lại', '6%/năm trong 3 năm với nghỉ dưỡng']].map(([t, s], i) => <li key={t} data-rv="" style={d(i * 80)}><b>{t}</b><span>{s}</span></li>)}</ul>
      </section>
    </>
  );
}

/* ================= Tin tức ================= */
const POSTS: [string, string, string, Kind, number][] = [
  ['Thị trường', 'Căn hộ hạng sang TP.HCM tăng 12% trong quý IV/2026', '16/12/2026', 'tower', 250],
  ['Tiến độ', 'Lam Ngọc Riverside cất nóc tháp B sớm 2 tháng', '12/12/2026', 'twin', 230],
  ['Phong cách sống', '5 cách đón hoàng hôn ở ban công 8 m²', '08/12/2026', 'bay', 290],
  ['Pháp lý', 'Luật Đất đai 2024: người mua nhà cần biết gì?', '04/12/2026', 'office', 215],
  ['Sự kiện', 'Đêm nhạc “Tầng mây” tại Sky Lounge — 400 cư dân tham dự', '29/11/2026', 'resort', 200],
  ['Kiến trúc', 'Vì sao trần cao 3,2 m thay đổi cảm giác sống?', '22/11/2026', 'villa', 260]
];
export function News() {
  return (
    <>
      <PageHero id="ws06nw" eye="Bản tin Lam Ngọc" title={<>Tin tức & <em>cảm hứng sống</em></>} sub="Thị trường, tiến độ dự án và những câu chuyện nhỏ từ cộng đồng cư dân." />
      <section className="ws06-news">
        <article className="ws06-feat" data-rv="">
          <div className="ws06-feat__art"><ProjectArt id="feat" kind="tower" hue={262} /></div>
          <div className="ws06-feat__b"><span className="ws06-cat">Nổi bật · Thị trường</span><h2>Toàn cảnh bất động sản hạng sang 2026: <em>khi tầm nhìn trở thành tài sản</em></h2><p>Phân khúc căn hộ có tầm nhìn sông, vịnh, hồ tăng giá trung bình 14%/năm — cao gấp đôi mặt bằng chung. Chuyên gia của Lam Ngọc phân tích 5 xu hướng cho năm 2027.</p><p className="ws06-meta">18/12/2026 · 8 phút đọc · Phạm Thu Ngọc</p></div>
        </article>
        <aside className="ws06-side">
          <h3>Chuyên mục</h3>
          <ul>{[['Thị trường', 42], ['Tiến độ dự án', 36], ['Phong cách sống', 58], ['Pháp lý', 21], ['Sự kiện', 17]].map(([c, n]) => <li key={c}><span>{c}</span><b>{n}</b></li>)}</ul>
          <div className="ws06-nl"><Ic n="mail" /><h3>Nhận bản tin hằng tuần</h3><DemoForm className="ws06-nl__f"><input placeholder="Email của bạn" aria-label="Email" /><button className="ws06-btn" type="submit">Đăng ký</button></DemoForm></div>
        </aside>
      </section>
      <section className="ws06-sec ws06-sec--tight">
        <div className="ws06-chips">{['Tất cả', 'Thị trường', 'Tiến độ', 'Phong cách sống', 'Pháp lý', 'Sự kiện'].map((c, i) => <span key={c} className={i === 0 ? 'is-on' : ''}>{c}</span>)}</div>
        <div className="ws06-ngrid">{POSTS.map(([c, t, dt, k, h], i) => (
          <article key={t} className="ws06-post" data-rv="" style={d((i % 3) * 90)}>
            <div className="ws06-post__art"><ProjectArt id={`np${i}`} kind={k} hue={h} /></div>
            <span className="ws06-cat">{c}</span><h3>{t}</h3><p className="ws06-meta">{dt} · {4 + i} phút đọc</p>
          </article>
        ))}</div>
      </section>
    </>
  );
}

/* ================= Liên hệ ================= */
export function Contact() {
  return (
    <>
      <PageHero id="ws06ct" eye="Liên hệ" title={<>Hẹn nhau <em>ở nhà mẫu</em></>} sub="Đặt lịch tham quan riêng tư — chuyên viên đón bạn tận sảnh, kèm bảng giá và phương án tài chính." />
      <section className="ws06-contact">
        <div className="ws06-map" data-rv=""><MapArt /><div className="ws06-map__card"><b>Lam Ngọc Gallery</b><span>2 Tôn Đức Thắng, Bến Nghé, Q.1</span><small>Mở cửa hôm nay · 8:00 – 21:00</small></div></div>
        <DemoForm className="ws06-form">
          <h2>Đặt lịch tham quan</h2>
          <div className="ws06-form__2"><label>Họ và tên<input placeholder="Nguyễn Văn An" /></label><label>Số điện thoại<input placeholder="09xx xxx xxx" /></label></div>
          <label>Dự án quan tâm<select><option>Lam Ngọc Riverside</option><option>Sky Villa Sơn Trà</option><option>The Lagoon Residences</option><option>Lam Ngọc Tây Hồ</option></select></label>
          <div className="ws06-form__2"><label>Ngày<input type="date" defaultValue="2026-12-20" /></label><label>Khung giờ<select><option>09:00 – 11:00</option><option>14:00 – 16:00</option><option>18:00 – 20:00</option></select></label></div>
          <div className="ws06-form__chips">{['Ở thực', 'Đầu tư', 'Cho thuê', 'Nghỉ dưỡng'].map((c, i) => <span key={c} className={i === 0 ? 'is-on' : ''}>{c}</span>)}</div>
          <label>Lời nhắn<textarea rows={3} placeholder="Tôi muốn xem căn 2PN hướng Đông Nam…" /></label>
          <button className="ws06-btn ws06-btn--glow" type="submit">Xác nhận lịch hẹn <Ic n="arrow" /></button>
          <small>Thông tin được bảo mật. Hoặc gọi ngay 1900 6868.</small>
        </DemoForm>
      </section>
      <section className="ws06-offices">
        {[['TP. Hồ Chí Minh', 'Tầng 36, Lam Ngọc Tower, 2 Tôn Đức Thắng, Q.1', '028 3822 6868', 'T2 – CN · 8:00 – 21:00'], ['Hà Nội', '68 Xuân Diệu, Quảng An, Tây Hồ', '024 3718 6868', 'T2 – CN · 8:00 – 20:00'], ['Đà Nẵng', '120 Võ Nguyên Giáp, Sơn Trà', '0236 3955 868', 'T2 – CN · 8:30 – 20:00']].map(([c, a, p, h], i) => (
          <div key={c} className="ws06-office" data-rv="" style={d(i * 90)}><h3>{c}</h3><p><Ic n="pin" />{a}</p><p><Ic n="phone" />{p}</p><p><Ic n="clock" />{h}</p></div>
        ))}
      </section>
    </>
  );
}
