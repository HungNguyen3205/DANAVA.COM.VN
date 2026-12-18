/** Website "Orbis Việt" — tập đoàn công nghệ & sản xuất thông minh B2B: 5 trang (.ws10). */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DemoFx, DemoForm } from '../../fx';
import { Globe, Chip, Factory, Shapes, MapArt, Ic } from './art';

const B = '/demo/web-doanh-nghiep';
const NAV = [['', 'Trang chủ'], ['gioi-thieu', 'Giới thiệu'], ['dich-vu', 'Giải pháp'], ['tin-tuc', 'Tin tức'], ['lien-he', 'Liên hệ']];
const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });
const href = (p: string) => (p ? `${B}/${p}/` : `${B}/`);

function Logo() {
  return (
    <span className="ws10-logo">
      <svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="ws10-lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#19c3b3" /><stop offset="1" stopColor="#7c6cff" /></linearGradient></defs><circle cx="16" cy="16" r="13" fill="none" stroke="url(#ws10-lg)" strokeWidth="3" /><ellipse cx="16" cy="16" rx="15" ry="5" fill="none" stroke="#ff9f68" strokeWidth="1.6" transform="rotate(-25 16 16)" /><circle cx="16" cy="16" r="4" fill="url(#ws10-lg)" /></svg>
      <b>ORBIS<i>VIỆT</i></b>
    </span>
  );
}

function Header({ page }: { page: string }) {
  return (
    <header className="ws10-head">
      <div className="ws10-wrap ws10-head-in">
        <Link href={href('')} aria-label="Orbis Việt — Trang chủ"><Logo /></Link>
        <nav className="ws10-nav">
          {NAV.map(([p, t]) => <Link key={p} href={href(p)} className={page === p ? 'is-on' : undefined}>{t}</Link>)}
        </nav>
        <Link href={href('lien-he')} className="ws10-btn ws10-btn-sm">Đặt lịch tư vấn <Ic n="arrow" /></Link>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="ws10-foot">
      <div className="ws10-wrap">
        <div className="ws10-foot-cta" data-rv>
          <div><small>Sẵn sàng chuyển đổi?</small><h3>Cùng thiết kế nhà máy của năm 2030 — ngay từ hôm nay.</h3></div>
          <Link href={href('lien-he')} className="ws10-btn ws10-btn-glow">Nhận khảo sát miễn phí <Ic n="arrow" /></Link>
        </div>
        <div className="ws10-foot-grid">
          <div><Logo /><p>Công ty Cổ phần Công nghệ Orbis Việt — tích hợp tự động hoá, IoT công nghiệp và AI cho hơn 320 nhà máy tại Việt Nam và Đông Nam Á.</p></div>
          <div><h4>Giải pháp</h4><Link href={href('dich-vu')}>Nhà máy thông minh</Link><Link href={href('dich-vu')}>IoT & Digital Twin</Link><Link href={href('dich-vu')}>AI kiểm định chất lượng</Link><Link href={href('dich-vu')}>Năng lượng xanh</Link></div>
          <div><h4>Công ty</h4><Link href={href('gioi-thieu')}>Về Orbis</Link><Link href={href('tin-tuc')}>Tin tức</Link><Link href={href('lien-he')}>Tuyển dụng</Link><Link href={href('lien-he')}>Liên hệ</Link></div>
          <div><h4>Trụ sở</h4><p>Tầng 18, Orbis Tower, 72 Trần Duy Hưng, Cầu Giấy, Hà Nội</p><p>1900 6868 · hello@orbisviet.vn</p></div>
        </div>
        <div className="ws10-foot-bot"><span>© 2026 Orbis Việt. Mẫu website minh hoạ.</span><span>ISO 9001 · ISO 27001 · ISO 14001</span></div>
      </div>
    </footer>
  );
}

function Title({ k, t, s, center }: { k: string; t: ReactNode; s?: string; center?: boolean }) {
  return (
    <div className={`ws10-title${center ? ' is-c' : ''}`} data-rv>
      <span className="ws10-kicker">{k}</span>
      <h2>{t}</h2>
      {s && <p>{s}</p>}
    </div>
  );
}

const SOL = [
  { ic: 'factory', t: 'Nhà máy thông minh', s: 'MES, SCADA và dây chuyền tự động hoá đồng bộ từ kho nguyên liệu đến thành phẩm.', tag: 'Sản xuất', k: '−32% thời gian dừng máy' },
  { ic: 'chip', t: 'IoT công nghiệp & Digital Twin', s: 'Mô phỏng bản sao số của từng dây chuyền, dự báo bảo trì trước 14 ngày.', tag: 'Dữ liệu', k: '18.000 cảm biến' },
  { ic: 'ai', t: 'AI kiểm định chất lượng', s: 'Thị giác máy phát hiện lỗi bề mặt 0,2 mm ở tốc độ 120 sản phẩm/phút.', tag: 'AI', k: '99,6% độ chính xác' },
  { ic: 'cloud', t: 'Nền tảng đám mây Orbis One', s: 'Một bảng điều khiển cho mọi nhà máy, kho bãi và chuỗi cung ứng.', tag: 'Phần mềm', k: 'Uptime 99,98%' },
  { ic: 'leaf', t: 'Năng lượng xanh & ESG', s: 'Điện mặt trời áp mái, quản lý phát thải và báo cáo ESG theo chuẩn GRI.', tag: 'Bền vững', k: '−41% chi phí điện' },
  { ic: 'shield', t: 'An ninh mạng OT', s: 'Bảo vệ hệ thống điều khiển công nghiệp theo chuẩn IEC 62443.', tag: 'Bảo mật', k: 'Giám sát 24/7' },
];

function Home() {
  return (
    <>
      <section className="ws10-hero">
        <div className="ws10-aurora" aria-hidden="true"><i /><i /><i /></div>
        <div className="ws10-wrap ws10-hero-in">
          <div className="ws10-hero-txt">
            <span className="ws10-chip-pill" data-rv><i /> Đối tác chuyển đổi số sản xuất #1 Việt Nam 2026</span>
            <h1 data-rv style={d(100)}>Kiến tạo <em>nhà máy</em> biết suy nghĩ.</h1>
            <p data-rv style={d(200)}>Orbis Việt kết nối máy móc, dữ liệu và con người thành một hệ sinh thái sản xuất thông minh — nhanh hơn, xanh hơn, bền bỉ hơn.</p>
            <div className="ws10-hero-cta" data-rv style={d(300)}>
              <Link href={href('dich-vu')} className="ws10-btn ws10-btn-glow">Khám phá giải pháp <Ic n="arrow" /></Link>
              <Link href={href('gioi-thieu')} className="ws10-btn ws10-btn-ghost">Câu chuyện Orbis</Link>
            </div>
            <div className="ws10-hero-stats" data-rv style={d(400)}>
              <div><b data-count="">320</b><span>nhà máy vận hành</span></div>
              <div><b data-count="">18</b><span>năm kinh nghiệm</span></div>
              <div><b data-count="">27</b><span>tỉnh thành & 4 quốc gia</span></div>
            </div>
          </div>
          <div className="ws10-hero-art" data-rv style={d(200)}>
            <Globe className="ws10-globe" />
            <div className="ws10-float-card ws10-fc1"><Ic n="bolt" /><div><b>OEE 87,4%</b><small>Nhà máy Bắc Ninh · trực tiếp</small></div></div>
            <div className="ws10-float-card ws10-fc2"><span className="ws10-dot" /><div><b>Bảo trì dự báo</b><small>Máy ép #07 · sau 9 ngày</small></div></div>
            <div className="ws10-float-card ws10-fc3"><Ic n="leaf" /><div><b>−1.240 tấn CO₂</b><small>Năm 2026</small></div></div>
          </div>
        </div>
      </section>

      <section className="ws10-logos">
        <div className="ws10-wrap">
          <p>Được tin chọn bởi các doanh nghiệp sản xuất hàng đầu</p>
          <div className="ws10-marquee"><div>
            {[...Array(2)].flatMap((_, k) => ['VINAMETAL', 'Hoà Phát Gia', 'SAO MAI FOODS', 'TÂN LONG Pharma', 'Đông Á Textile', 'MEKONG AGRI', 'Lạc Hồng Auto', 'PHÚ THÀNH Steel'].map(n => <span key={k + n}>{n}</span>))}
          </div></div>
        </div>
      </section>

      <section className="ws10-sec">
        <div className="ws10-wrap">
          <Title k="Hệ sinh thái giải pháp" t={<>Một nền tảng. <em>Sáu năng lực</em> cốt lõi.</>} s="Từ cảm biến dưới sàn xưởng đến báo cáo trên bàn Hội đồng quản trị." />
          <div className="ws10-bento">
            <article className="ws10-bento-big" data-rv>
              <Chip className="ws10-bento-chip" />
              <span className="ws10-tag">Nổi bật</span>
              <h3>Orbis One — hệ điều hành cho nhà máy</h3>
              <p>Hợp nhất MES, ERP và IoT trên một giao diện. Triển khai trong 90 ngày, hoàn vốn trung bình 14 tháng.</p>
              <Link href={href('dich-vu')} className="ws10-link">Xem chi tiết <Ic n="arrow" /></Link>
            </article>
            {SOL.slice(0, 4).map((s, i) => (
              <article key={s.t} className="ws10-bento-it" data-rv style={d(i * 90)}>
                <span className="ws10-ico"><Ic n={s.ic} /></span>
                <h3>{s.t}</h3><p>{s.s}</p><b>{s.k}</b>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ws10-dark">
        <div className="ws10-wrap ws10-dark-in">
          <div data-rv>
            <span className="ws10-kicker">Quy trình 4 bước</span>
            <h2>Từ khảo sát đến <em>vận hành tự chủ</em> trong 90 ngày.</h2>
            <Factory className="ws10-factory" />
          </div>
          <ol className="ws10-steps">
            {[['Khảo sát & Đánh giá', 'Đo lường OEE, chụp hiện trạng dây chuyền, lập bản đồ dữ liệu.', '2 tuần'], ['Thiết kế kiến trúc', 'Bản thiết kế số hoá, lộ trình ROI và Digital Twin thí điểm.', '3 tuần'], ['Triển khai & Tích hợp', 'Lắp đặt cảm biến, kết nối PLC, đồng bộ ERP hiện có.', '6 tuần'], ['Vận hành & Tối ưu', 'AI học dữ liệu thực, đội Orbis đồng hành 24/7.', 'Liên tục']].map(([t, s, w], i) => (
              <li key={t} data-rv style={d(i * 110)}><span>0{i + 1}</span><div><h3>{t}</h3><p>{s}</p></div><em>{w}</em></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ws10-sec">
        <div className="ws10-wrap">
          <div className="ws10-impact">
            <Title k="Tác động đo được" t={<>Những con số khiến <em>nhà máy</em> thay đổi.</>} />
            <div className="ws10-impact-grid">
              {[['32', '%', 'giảm thời gian dừng máy ngoài kế hoạch'], ['24', '%', 'tăng năng suất dây chuyền trung bình'], ['41', '%', 'tiết kiệm chi phí năng lượng'], ['14', ' tháng', 'thời gian hoàn vốn trung bình']].map(([n, u, t], i) => (
                <div key={t} data-rv style={d(i * 80)}><b><span data-count="">{n}</span>{u}</b><p>{t}</p></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="ws10-sec ws10-case">
        <div className="ws10-wrap ws10-case-in">
          <div className="ws10-case-art" data-rv><Shapes className="ws10-shapes" /><div className="ws10-case-q">“</div></div>
          <div data-rv style={d(150)}>
            <span className="ws10-kicker">Câu chuyện khách hàng</span>
            <blockquote>“Sau 6 tháng cùng Orbis, nhà máy Bình Dương của chúng tôi giảm 28% phế phẩm và lần đầu tiên nhìn thấy toàn bộ chuỗi sản xuất trên một màn hình.”</blockquote>
            <div className="ws10-person"><span className="ws10-av">TL</span><div><b>Trần Minh Long</b><small>Giám đốc Vận hành · Đông Á Textile</small></div></div>
            <div className="ws10-case-k"><div><b>−28%</b><small>phế phẩm</small></div><div><b>+19%</b><small>sản lượng</small></div><div><b>6 tháng</b><small>triển khai</small></div></div>
          </div>
        </div>
      </section>
    </>
  );
}

function PageHero({ k, t, s }: { k: string; t: ReactNode; s: string }) {
  return (
    <section className="ws10-phero">
      <div className="ws10-aurora" aria-hidden="true"><i /><i /><i /></div>
      <div className="ws10-wrap">
        <span className="ws10-kicker" data-rv>{k}</span>
        <h1 data-rv style={d(100)}>{t}</h1>
        <p data-rv style={d(200)}>{s}</p>
      </div>
    </section>
  );
}

function About() {
  return (
    <>
      <PageHero k="Về Orbis Việt" t={<>Mười tám năm đưa <em>trí tuệ</em> vào từng con ốc.</>} s="Khởi đầu từ một xưởng sửa chữa PLC 12 m² ở Hà Nội, Orbis Việt hôm nay là đối tác chuyển đổi số của 320 nhà máy, với 860 kỹ sư tại 3 trung tâm R&D." />
      <section className="ws10-sec">
        <div className="ws10-wrap ws10-story">
          <div data-rv>
            <Title k="Sứ mệnh" t={<>Giúp sản xuất Việt <em>bước ngang hàng</em> thế giới.</>} />
            <p className="ws10-lead">Chúng tôi tin rằng nhà máy tương lai không chỉ chạy nhanh hơn, mà còn hiểu chính nó: biết khi nào cần nghỉ, biết tiết kiệm năng lượng, và biết bảo vệ con người làm việc trong đó.</p>
            <div className="ws10-values">
              {[['Chính xác', 'Mọi quyết định dựa trên dữ liệu.'], ['Bền bỉ', 'Đồng hành dài hạn, không bán rồi đi.'], ['Xanh', 'Mỗi dự án giảm phát thải đo được.']].map(([t, s]) => <div key={t}><b>{t}</b><span>{s}</span></div>)}
            </div>
          </div>
          <div className="ws10-story-art" data-rv style={d(150)}><Globe className="ws10-globe" /><Chip className="ws10-story-chip" /></div>
        </div>
      </section>
      <section className="ws10-sec ws10-soft">
        <div className="ws10-wrap">
          <Title k="Hành trình" t={<>Dấu mốc <em>phát triển</em></>} center />
          <div className="ws10-timeline">
            {[['2008', 'Thành lập', 'Xưởng dịch vụ tự động hoá đầu tiên tại Hà Nội với 6 kỹ sư.'], ['2013', 'Mở rộng phía Nam', 'Chi nhánh TP.HCM, dự án MES đầu tiên cho ngành dệt may.'], ['2018', 'Ra mắt Orbis One', 'Nền tảng IoT công nghiệp do người Việt phát triển.'], ['2022', 'Trung tâm AI', 'Phòng thí nghiệm thị giác máy tại Đà Nẵng.'], ['2025', 'Vươn ra khu vực', 'Dự án tại Thái Lan, Indonesia, Malaysia, Philippines.'], ['2026', 'Net Zero Lab', 'Cam kết trung hoà carbon cho 100 nhà máy khách hàng.']].map(([y, t, s], i) => (
              <div key={y} className="ws10-tl" data-rv style={d(i * 80)}><b>{y}</b><i /><h3>{t}</h3><p>{s}</p></div>
            ))}
          </div>
        </div>
      </section>
      <section className="ws10-sec">
        <div className="ws10-wrap">
          <Title k="Ban lãnh đạo" t={<>Những người <em>dẫn đường</em></>} />
          <div className="ws10-leaders">
            {[['NH', 'Nguyễn Hải Nam', 'Chủ tịch HĐQT', 'Cựu kỹ sư Siemens, 25 năm trong tự động hoá.'], ['PT', 'Phạm Thu Trang', 'Tổng Giám đốc', 'Thạc sĩ MIT Sloan, dẫn dắt Orbis One.'], ['LĐ', 'Lê Quang Đức', 'Giám đốc Công nghệ', 'Tiến sĩ AI, 40 bằng sáng chế.'], ['VA', 'Võ Ngọc Anh', 'Giám đốc Bền vững', 'Chuyên gia ESG, cố vấn GRI châu Á.']].map(([a, n, r, s], i) => (
              <div key={n} className="ws10-leader" data-rv style={d(i * 90)}>
                <div className="ws10-leader-av" style={{ ['--h' as string]: `${i * 50}deg` }}><span>{a}</span></div>
                <h3>{n}</h3><b>{r}</b><p>{s}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="ws10-dark">
        <div className="ws10-wrap ws10-awards">
          {[['Top 10', 'Doanh nghiệp công nghệ số xuất sắc 2026'], ['Sao Khuê', 'Nền tảng IoT công nghiệp 2025'], ['ASEAN', 'Giải thưởng Sản xuất xanh 2024'], ['ISO', '9001 · 27001 · 14001']].map(([t, s], i) => (
            <div key={t} data-rv style={d(i * 80)}><b>{t}</b><span>{s}</span></div>
          ))}
        </div>
      </section>
    </>
  );
}

function Solutions() {
  return (
    <>
      <PageHero k="Giải pháp" t={<>Thiết kế cho <em>từng dây chuyền</em>, mở rộng cho cả tập đoàn.</>} s="Chọn theo ngành hoặc theo năng lực — mỗi giải pháp đều kết nối liền mạch trên nền tảng Orbis One." />
      <section className="ws10-sec">
        <div className="ws10-wrap">
          <div className="ws10-filter" data-rv>
            {['Tất cả', 'Sản xuất', 'Dữ liệu', 'AI', 'Phần mềm', 'Bền vững', 'Bảo mật'].map((t, i) => <span key={t} className={i === 0 ? 'is-on' : undefined}>{t}</span>)}
            <em><Ic n="search" /> Tìm giải pháp…</em>
          </div>
          <div className="ws10-sol-grid">
            {SOL.map((s, i) => (
              <article key={s.t} className="ws10-sol" data-rv style={d((i % 3) * 90)}>
                <div className="ws10-sol-top"><span className="ws10-ico"><Ic n={s.ic} /></span><span className="ws10-tag">{s.tag}</span></div>
                <h3>{s.t}</h3><p>{s.s}</p>
                <div className="ws10-sol-k"><Ic n="check" /> {s.k}</div>
                <span className="ws10-link">Tìm hiểu thêm <Ic n="arrow" /></span>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="ws10-sec ws10-soft">
        <div className="ws10-wrap">
          <Title k="Theo ngành" t={<>Kinh nghiệm thực chiến ở <em>8 ngành</em></>} center />
          <div className="ws10-ind">
            {[['Dệt may & Da giày', '62 dự án'], ['Thực phẩm & Đồ uống', '54 dự án'], ['Điện tử & Linh kiện', '48 dự án'], ['Ô tô & Cơ khí', '39 dự án'], ['Dược phẩm', '31 dự án'], ['Thép & Vật liệu', '29 dự án'], ['Logistics & Kho', '35 dự án'], ['Năng lượng', '22 dự án']].map(([t, s], i) => (
              <div key={t} data-rv style={d((i % 4) * 70)}><b>{t}</b><span>{s}</span><Ic n="arrow" /></div>
            ))}
          </div>
        </div>
      </section>
      <section className="ws10-sec">
        <div className="ws10-wrap">
          <Title k="Gói triển khai" t={<>Bắt đầu từ <em>quy mô phù hợp</em></>} center />
          <div className="ws10-plans">
            {[['Khởi động', '1 dây chuyền thí điểm', '450 triệu', ['Khảo sát OEE', '50 cảm biến IoT', 'Bảng điều khiển Orbis One', 'Hỗ trợ 6 tháng']], ['Tăng tốc', 'Toàn nhà máy', '2,8 tỷ', ['MES + Digital Twin', '500 cảm biến', 'AI kiểm định chất lượng', 'Đội kỹ sư thường trú']], ['Tập đoàn', 'Đa nhà máy, đa quốc gia', 'Liên hệ', ['Kiến trúc tuỳ biến', 'Trung tâm điều hành tập trung', 'Báo cáo ESG', 'Cam kết SLA 99,98%']]].map(([t, s, p, f], i) => (
              <div key={t as string} className={`ws10-plan${i === 1 ? ' is-hot' : ''}`} data-rv style={d(i * 100)}>
                {i === 1 && <span className="ws10-plan-badge">Phổ biến nhất</span>}
                <h3>{t}</h3><small>{s}</small><b>{p}{p !== 'Liên hệ' && <i> / dự án</i>}</b>
                <ul>{(f as string[]).map(x => <li key={x}><Ic n="check" />{x}</li>)}</ul>
                <Link href={href('lien-he')} className={`ws10-btn${i === 1 ? ' ws10-btn-glow' : ' ws10-btn-ghost'}`}>Nhận báo giá</Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

const NEWS = [
  ['Sự kiện', 'Orbis Việt ra mắt Orbis One 5.0 với trợ lý AI cho quản đốc', '12/12/2026', 'h1'],
  ['Dự án', 'Hoàn thành nhà máy thông minh 40.000 m² cho Sao Mai Foods tại Long An', '08/12/2026', 'h2'],
  ['Bền vững', 'Báo cáo ESG 2026: 1.240 tấn CO₂ được cắt giảm cùng khách hàng', '02/12/2026', 'h3'],
  ['Công nghệ', 'Digital Twin là gì và vì sao nhà máy Việt cần nó trước 2030?', '27/11/2026', 'h4'],
  ['Tuyển dụng', 'Orbis tuyển 120 kỹ sư tự động hoá cho trung tâm R&D Đà Nẵng', '20/11/2026', 'h2'],
  ['Hợp tác', 'Ký kết hợp tác chiến lược với Lạc Hồng Auto về dây chuyền hàn robot', '14/11/2026', 'h1'],
  ['Công nghệ', '5 sai lầm thường gặp khi triển khai MES và cách tránh', '06/11/2026', 'h3'],
];

function News() {
  return (
    <>
      <PageHero k="Tin tức & Góc nhìn" t={<>Câu chuyện từ <em>sàn xưởng</em> đến phòng họp.</>} s="Cập nhật dự án, công nghệ và xu hướng sản xuất thông minh từ đội ngũ Orbis Việt." />
      <section className="ws10-sec">
        <div className="ws10-wrap">
          <div className="ws10-filter" data-rv>
            {['Tất cả', 'Sự kiện', 'Dự án', 'Công nghệ', 'Bền vững', 'Tuyển dụng'].map((t, i) => <span key={t} className={i === 0 ? 'is-on' : undefined}>{t}</span>)}
          </div>
          <article className="ws10-feat" data-rv>
            <div className="ws10-feat-art ws10-h1"><Globe className="ws10-globe" /></div>
            <div className="ws10-feat-txt">
              <span className="ws10-tag">{NEWS[0][0]} · Nổi bật</span>
              <h2>{NEWS[0][1]}</h2>
              <p>Phiên bản mới cho phép quản đốc hỏi đáp bằng tiếng Việt với dữ liệu dây chuyền theo thời gian thực, tự động đề xuất lịch bảo trì và cảnh báo rủi ro chất lượng.</p>
              <div className="ws10-meta"><span className="ws10-av">PT</span> Phạm Thu Trang · {NEWS[0][2]} · 6 phút đọc</div>
            </div>
          </article>
          <div className="ws10-news">
            {NEWS.slice(1).map(([c, t, dt, h], i) => (
              <article key={t} className="ws10-post" data-rv style={d((i % 3) * 90)}>
                <div className={`ws10-post-art ws10-${h}`}>{i % 2 ? <Chip className="ws10-post-svg" /> : <Factory className="ws10-post-svg ws10-post-fac" />}</div>
                <span className="ws10-tag">{c}</span>
                <h3>{t}</h3>
                <small><Ic n="clock" /> {dt}</small>
              </article>
            ))}
          </div>
          <div className="ws10-pager" data-rv><span className="is-on">1</span><span>2</span><span>3</span><span>…</span><span>12</span></div>
        </div>
      </section>
      <section className="ws10-sec ws10-soft">
        <div className="ws10-wrap ws10-nl" data-rv>
          <div><h3>Bản tin Nhà máy Thông minh</h3><p>Mỗi tháng một email — xu hướng, số liệu và case study đáng đọc.</p></div>
          <DemoForm className="ws10-nl-form" done="Đây là bản demo — đăng ký thật sẽ gửi về email/Zalo của doanh nghiệp.">
            <input type="email" placeholder="Email công việc của bạn" aria-label="Email" required />
            <button className="ws10-btn ws10-btn-glow" type="submit">Đăng ký</button>
          </DemoForm>
        </div>
      </section>
    </>
  );
}

function Contact() {
  return (
    <>
      <PageHero k="Liên hệ" t={<>Hãy kể cho chúng tôi về <em>nhà máy</em> của bạn.</>} s="Chuyên gia giải pháp phản hồi trong 4 giờ làm việc. Khảo sát hiện trạng miễn phí cho doanh nghiệp từ 200 nhân sự." />
      <section className="ws10-sec">
        <div className="ws10-wrap ws10-contact">
          <div className="ws10-contact-form" data-rv>
            <h2>Yêu cầu tư vấn</h2>
            <DemoForm className="ws10-form" done="Cảm ơn bạn! Đây là bản demo — yêu cầu thật sẽ được chuyển tới Zalo/email của đội kinh doanh.">
              <div className="ws10-row"><label>Họ và tên<input placeholder="Nguyễn Văn A" required /></label><label>Chức vụ<input placeholder="Giám đốc nhà máy" /></label></div>
              <div className="ws10-row"><label>Doanh nghiệp<input placeholder="Công ty CP …" /></label><label>Số điện thoại<input placeholder="09xx xxx xxx" required /></label></div>
              <label>Lĩnh vực quan tâm
                <div className="ws10-checks">{['Nhà máy thông minh', 'IoT & Digital Twin', 'AI chất lượng', 'Năng lượng xanh', 'Bảo mật OT'].map((t, i) => <span key={t} className={i < 2 ? 'is-on' : undefined}>{t}</span>)}</div>
              </label>
              <label>Mô tả nhu cầu<textarea rows={4} placeholder="Quy mô nhà máy, số dây chuyền, vấn đề đang gặp…" /></label>
              <button className="ws10-btn ws10-btn-glow" type="submit">Gửi yêu cầu <Ic n="arrow" /></button>
            </DemoForm>
          </div>
          <div className="ws10-contact-side">
            <div className="ws10-map" data-rv style={d(120)}><MapArt className="ws10-map-svg" /></div>
            <div className="ws10-offices">
              {[['Trụ sở Hà Nội', 'Tầng 18, Orbis Tower, 72 Trần Duy Hưng, Cầu Giấy', '024 3868 6868'], ['Trung tâm R&D Đà Nẵng', 'Lô A2, Khu CNC Đà Nẵng, Hoà Liên, Hoà Vang', '0236 3868 686'], ['Chi nhánh TP.HCM', '25 Nguyễn Văn Linh, Tân Phong, Quận 7', '028 3868 6868']].map(([t, a, p], i) => (
                <div key={t} className="ws10-office" data-rv style={d(i * 90)}><Ic n="pin" /><div><b>{t}</b><p>{a}</p><small><Ic n="phone" /> {p}</small></div></div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function CorpSite({ page }: { page: string }) {
  let body;
  switch (page) {
    case 'gioi-thieu': body = <About />; break;
    case 'dich-vu': body = <Solutions />; break;
    case 'tin-tuc': body = <News />; break;
    case 'lien-he': body = <Contact />; break;
    default: body = <Home />;
  }
  return (
    <main className="ws10 ws10-site">
      <DemoFx />
      <Header page={page} />
      {body}
      <Footer />
    </main>
  );
}
