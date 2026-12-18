/** Quản trị "Sương Đồi · Lễ tân" — tổng quan, đặt phòng, khách hàng, nội dung, cài đặt (giao diện tĩnh). */
import Link from 'next/link';
import { DemoFx } from '../../fx';
import { Ic, Logo, Scene } from './art';
import { AreaChart, Bars, Donut, Spark, initials } from './charts';
import { href, ROOMS } from './site';

const NAV = [['quan-tri', 'home', 'Tổng quan', ''], ['quan-tri/don', 'cal', 'Đặt phòng', '12'], ['quan-tri/khach-hang', 'users', 'Khách hàng', ''], ['quan-tri/noi-dung', 'edit', 'Nội dung', ''], ['quan-tri/cai-dat', 'cog', 'Cài đặt', '']];
const AV = ['#2f5a4f', '#c8964a', '#8e86b8', '#d58f8a', '#3f6a66', '#e3a06f', '#6f557f'];
const Av = ({ n, i = 0 }: { n: string; i?: number }) => <span className="ws02a-av" style={{ background: AV[i % AV.length] }}>{initials(n)}</span>;
const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });
const Pill = ({ s }: { s: string }) => {
  const k = /Đã xác nhận|Đang ở|Hoạt động|Đã thanh toán|Đã đăng|Bật/.test(s) ? 'ok' : /Chờ|Nháp|Đặt cọc|Hẹn/.test(s) ? 'wait' : /Huỷ|Tắt/.test(s) ? 'bad' : 'info';
  return <span className={`ws02a-pill ws02a-pill--${k}`}>{s}</span>;
};

export function AdminShell({ page, title, sub, actions, children }: { page: string; title: string; sub: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="ws02 ws02--admin">
      <DemoFx />
      <aside className="ws02a-side">
        <Link href={href('quan-tri')} className="ws02a-brand"><Logo light /></Link>
        <nav aria-label="Quản trị">
          {NAV.map(([p, ic, l, b]) => <Link key={p} href={href(p)} aria-current={p === page ? 'page' : undefined}><Ic n={ic} /><span>{l}</span>{b && <em>{b}</em>}</Link>)}
          <Link href={href('')} className="ws02a-site"><Ic n="globe" /><span>Xem website</span></Link>
        </nav>
        <div className="ws02a-occ">
          <Scene tone="night" stars villa />
          <div><p>Công suất đêm nay</p><b>21 / 24</b><i><span style={{ width: '87.5%' }} /></i><small>3 phòng trống · giá động +12%</small></div>
        </div>
      </aside>
      <div className="ws02a-main">
        <header className="ws02a-top">
          <label className="ws02a-search"><Ic n="search" /><input placeholder="Tìm mã đặt phòng, khách, số phòng…" aria-label="Tìm kiếm" /><kbd>Ctrl K</kbd></label>
          <span className="ws02a-weather"><Ic n="sun" /> 17°C · Sương sớm</span>
          <button className="ws02a-bell" type="button" aria-label="Thông báo"><Ic n="bell" /><i>4</i></button>
          <span className="ws02a-me"><Av n="Lê Thanh Mai" i={1} /><span><b>Thanh Mai</b><small>Quản lý khu nghỉ</small></span></span>
        </header>
        <div className="ws02a-page">
          <div className="ws02a-head">
            <div><h1>{title}</h1><p>{sub}</p></div>
            {actions && <div className="ws02a-actions">{actions}</div>}
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}

const Btn = ({ ic, children, ghost }: { ic: string; children: React.ReactNode; ghost?: boolean }) => <button type="button" className={`ws02a-btn${ghost ? ' ws02a-btn--ghost' : ''}`}><Ic n={ic} />{children}</button>;
const Card = ({ title, extra, children, className, delay = 0 }: { title: string; extra?: React.ReactNode; children: React.ReactNode; className?: string; delay?: number }) => (
  <section className={`ws02a-card${className ? ' ' + className : ''}`} data-rv="" style={d(delay)}><div className="ws02a-card__h"><h2>{title}</h2>{extra}</div>{children}</section>
);
const Seg = ({ items }: { items: string[] }) => <div className="ws02a-seg">{items.map((t, i) => i === 0 ? <b key={t}>{t}</b> : <span key={t}>{t}</span>)}</div>;

/* ============ Tổng quan ============ */
const STATUS = ['o', 'o', 'c', 'o', 'v', 'o', 'o', 'o', 'a', 'o', 'o', 'c', 'o', 'o', 'v', 'o', 'm', 'o', 'o', 'a', 'o', 'o', 'v', 'o'];
export function Dashboard() {
  const kpi = [
    ['Doanh thu tháng 12', '2,86 tỷ', '+21,4%', [3, 4, 3.6, 5, 4.6, 6, 5.8, 7.2, 6.9, 8.4], '#2f5a4f'],
    ['Công suất phòng', '87,5%', '+9 điểm', [62, 66, 70, 68, 74, 76, 79, 82, 84, 87], '#c8964a'],
    ['Giá phòng TB (ADR)', '4,12tr', '+6,8%', [3.6, 3.7, 3.7, 3.8, 3.9, 3.8, 4, 4.1, 4, 4.12], '#8e86b8'],
    ['Điểm đánh giá', '4,9', '128 đánh giá mới', [4.6, 4.7, 4.7, 4.8, 4.8, 4.8, 4.9, 4.9, 4.9, 4.9], '#d58f8a']
  ] as const;
  return (
    <AdminShell page="quan-tri" title="Chào buổi sáng, Thanh Mai" sub="Thứ Sáu, 18/12/2026 — hôm nay có 7 khách nhận phòng, 5 khách trả phòng và 2 yêu cầu trang trí kỷ niệm." actions={<><Btn ic="download" ghost>Xuất báo cáo</Btn><Btn ic="plus">Tạo đặt phòng</Btn></>}>
      <div className="ws02a-hello" data-rv="">
        <Scene tone="dawn" villa />
        <div><small>Mùa cao điểm Giáng sinh – Tết</small><b>Đã kín 94% đêm 24/12 và 100% đêm 31/12</b><p>Gợi ý: mở gói “Ở 3 tặng 1” cho 2 – 5/1 để lấp các đêm còn trống.</p></div>
      </div>
      <div className="ws02a-kpis">
        {kpi.map(([l, v, dt, s, c], i) => (
          <div key={l} className="ws02a-kpi" data-rv="" style={{ ...d(i * 80), color: c }}>
            <p>{l}</p><b>{v}</b><small>▲ {dt}</small><Spark v={[...s]} className="ws02a-kpi__sp" />
          </div>
        ))}
      </div>
      <div className="ws02a-grid ws02a-grid--21">
        <Card title="Doanh thu phòng & dịch vụ" extra={<Seg items={['12 tháng', 'Quý', 'Tuần']} />}>
          <p className="ws02a-big">24,9 tỷ ₫ <small>+18% so với 2025</small></p>
          <div className="ws02a-legend"><span style={{ ['--c' as string]: '#2f5a4f' }}>Tiền phòng</span><span style={{ ['--c' as string]: '#f3b08a' }}>Spa, ẩm thực</span></div>
          <AreaChart className="ws02a-area" series={[[1.2, 1.3, 1.9, 1.6, 1.7, 2.1, 2.4, 2.3, 1.5, 1.8, 2.2, 2.86], [0.3, 0.35, 0.5, 0.42, 0.45, 0.55, 0.66, 0.62, 0.4, 0.48, 0.6, 0.74]]} colors={['#2f5a4f', '#f3b08a']} labels={['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12']} />
        </Card>
        <Card title="Kênh đặt phòng" delay={120}>
          <div className="ws02a-donut">
            <Donut parts={[{ v: 42, c: '#2f5a4f' }, { v: 26, c: '#c8964a' }, { v: 19, c: '#8e86b8' }, { v: 13, c: '#f3b08a' }]} label="642" sub="đêm phòng T12" />
            <ul>{[['Website trực tiếp', '42%', '#2f5a4f'], ['Booking.com', '26%', '#c8964a'], ['Agoda', '19%', '#8e86b8'], ['Zalo / điện thoại', '13%', '#f3b08a']].map(([l, v, c]) => <li key={l} style={{ ['--c' as string]: c }}><span>{l}</span><b>{v}</b></li>)}</ul>
          </div>
        </Card>
      </div>
      <div className="ws02a-grid ws02a-grid--3">
        <Card title="Sơ đồ phòng hôm nay" extra={<span className="ws02a-mut">24 phòng</span>}>
          <div className="ws02a-rmap">{STATUS.map((s, i) => <span key={i} className={`ws02a-rm ws02a-rm--${s}`} title={`Phòng ${101 + i}`}>{i < 12 ? 101 + i : 201 + i - 12}</span>)}</div>
          <div className="ws02a-rleg">{[['o', 'Có khách · 16'], ['a', 'Sắp đến · 2'], ['c', 'Đang dọn · 2'], ['v', 'Trống · 3'], ['m', 'Bảo trì · 1']].map(([k, l]) => <span key={k}><i className={`ws02a-rm--${k}`} />{l}</span>)}</div>
        </Card>
        <Card title="Khách đến hôm nay" extra={<Link href={href('quan-tri/don')} className="ws02a-more">Xem lịch</Link>} delay={100}>
          <ul className="ws02a-arr">
            {[['Phạm Quỳnh Anh', 'Villa Đồi Thông · 3 đêm', '14:00', 'Đã thanh toán'], ['Đỗ Minh Khang', 'Bungalow Ngắm Sao · 2 đêm', '15:30', 'Đặt cọc'], ['Nguyễn Hoài Thương', 'Suite Hồ Tuyền · 4 đêm', '16:00', 'Đã thanh toán'], ['Tanaka Yuki', 'Phòng Sương Mai · 2 đêm', '19:45', 'Chờ xác nhận']].map(([n, r, t, s], i) => (
              <li key={n}><Av n={n} i={i} /><span><b>{n}</b><small>{r}</small></span><time>{t}</time><Pill s={s} /></li>
            ))}
          </ul>
        </Card>
        <Card title="Đêm phòng theo hạng" delay={200}>
          <Bars className="ws02a-bars" v={[148, 132, 96, 118, 84, 64]} colors={['#f3b08a', '#2f5a4f', '#a8c8d8', '#5a4f8f', '#d58f8a', '#e7b8c6']} labels={['Sương Mai', 'Đồi Thông', 'Hồ Tuyền', 'Ngắm Sao', 'Hoàng Hôn', 'Anh Đào']} />
        </Card>
      </div>
      <div className="ws02a-grid ws02a-grid--2">
        <Card title="Đánh giá mới">
          {[['Vũ Lan Chi', 'Booking.com', '“Sương buổi sáng đẹp như tranh, nhân viên nhớ cả tên con mình.”'], ['Hoàng Gia Bảo', 'Google', '“Hồ bơi nước ấm lúc 6h sáng là trải nghiệm đáng tiền nhất.”']].map(([n, c, q], i) => (
            <div key={n} className="ws02a-rev"><Av n={n} i={i + 3} /><div><b>{n} <small>· {c}</small></b><span className="ws02a-stars">★★★★★</span><p>{q}</p></div></div>
          ))}
        </Card>
        <Card title="Việc cần làm" delay={100}>
          <ul className="ws02a-todo">{[['Trang trí hoa hồng phòng 204 — kỷ niệm cưới', true], ['Kiểm tra máy sưởi villa V3 (báo ồn)', false], ['Xác nhận xe đón Tanaka Yuki lúc 18:30 tại Liên Khương', false], ['Duyệt thực đơn tiệc 31/12', false]].map(([t, ok]) => <li key={String(t)} className={ok ? 'is-done' : ''}><i><Ic n="check" /></i>{t}</li>)}</ul>
        </Card>
      </div>
    </AdminShell>
  );
}

/* ============ Đặt phòng ============ */
const DAYS = Array.from({ length: 14 }, (_, i) => 18 + i);
const WD = ['T6', 'T7', 'CN', 'T2', 'T3', 'T4', 'T5'];
const CAL: [string, [string, number, number, string][]][] = [
  ['101 · Sương Mai', [['Tanaka Yuki', 0, 2, 'b'], ['Lý Minh Tú', 3, 3, 'a'], ['Trịnh Hà Vy', 7, 5, 'a']]],
  ['102 · Sương Mai', [['Võ Thành Đạt', 1, 3, 'a'], ['Nguyễn Hải Yến', 5, 4, 'c'], ['Phan Long', 10, 4, 'a']]],
  ['105 · Hoàng Hôn', [['Lê Bảo Ngọc', 0, 1, 'a'], ['Đặng Khôi', 2, 2, 'b'], ['Mai Phương', 6, 6, 'a']]],
  ['201 · Hồ Tuyền', [['Nguyễn Hoài Thương', 0, 4, 'a'], ['Kim Ji-woo', 5, 3, 'c'], ['Bùi Thảo', 9, 5, 'a']]],
  ['B1 · Ngắm Sao', [['Đỗ Minh Khang', 0, 2, 'b'], ['Hà Anh & Tuấn', 3, 4, 'a'], ['Chu Diệp', 8, 3, 'a']]],
  ['B2 · Ngắm Sao', [['Trần Quốc Việt', 1, 5, 'a'], ['Lâm Gia Hân', 7, 7, 'a']]],
  ['V1 · Đồi Thông', [['Phạm Quỳnh Anh', 0, 3, 'a'], ['Đoàn công ty Lumi', 4, 4, 'c'], ['Gia đình Hồ', 9, 5, 'a']]],
  ['V3 · Đồi Thông', [['Bảo trì máy sưởi', 0, 2, 'm'], ['Ngô Thị Huyền', 3, 6, 'a'], ['Tô Hiếu', 10, 4, 'b']]],
  ['V5 · Anh Đào', [['Gia đình Vương', 2, 5, 'a'], ['Đại gia đình Lê', 8, 6, 'a']]]
];
export function Bookings() {
  return (
    <AdminShell page="quan-tri/don" title="Đặt phòng" sub="Lịch phòng 18 – 31/12/2026 · kéo thả để đổi phòng (minh hoạ)." actions={<><Btn ic="filter" ghost>Bộ lọc</Btn><Btn ic="plus">Đặt phòng mới</Btn></>}>
      <div className="ws02a-minis">
        {[['Nhận phòng hôm nay', '7', 'login'], ['Trả phòng hôm nay', '5', 'logout'], ['Chờ xác nhận', '12', 'clock'], ['Doanh thu đã đặt T12', '2,86 tỷ', 'star']].map(([l, v, ic], i) => (
          <div key={l} className="ws02a-mini" data-rv="" style={d(i * 70)}><span><Ic n={ic} /></span><p>{l}<b>{v}</b></p></div>
        ))}
      </div>
      <Card title="Lịch phòng" extra={<><Seg items={['2 tuần', 'Tháng', 'Ngày']} /><div className="ws02a-legend"><span style={{ ['--c' as string]: '#2f5a4f' }}>Đã xác nhận</span><span style={{ ['--c' as string]: '#c8964a' }}>Đặt cọc</span><span style={{ ['--c' as string]: '#8e86b8' }}>Đoàn / OTA</span><span style={{ ['--c' as string]: '#b8b2a6' }}>Bảo trì</span></div></>}>
        <div className="ws02a-scroll">
          <div className="ws02a-cal" style={{ ['--n' as string]: DAYS.length }}>
            <div className="ws02a-cal__corner">Phòng</div>
            {DAYS.map((dd, i) => <div key={dd} className={`ws02a-cal__d${i === 0 ? ' is-today' : ''}${dd === 24 || dd === 31 ? ' is-peak' : ''}`}><small>{WD[i % 7]}</small>{dd}</div>)}
            {CAL.map(([room, bs], r) => (
              <div key={room} className="ws02a-cal__row" style={{ gridRow: r + 2 }}>
                <div className="ws02a-cal__room">{room}</div>
                {DAYS.map((dd, j) => <i key={dd} style={{ gridColumn: j + 2 }} />)}
                {bs.map(([n, s, len, k]) => <span key={n} className={`ws02a-bk ws02a-bk--${k}`} style={{ gridColumn: `${s + 2} / span ${len}` }}><b>{n}</b><small>{len} đêm</small></span>)}
              </div>
            ))}
          </div>
        </div>
      </Card>
      <div className="ws02a-grid ws02a-grid--2">
        <Card title="Nhận & trả phòng hôm nay" extra={<Seg items={['Nhận · 7', 'Trả · 5']} />}>
          <div className="ws02a-scroll">
            <table className="ws02a-table">
              <thead><tr><th>Mã</th><th>Khách</th><th>Phòng</th><th>Giờ</th><th>Trạng thái</th></tr></thead>
              <tbody>
                {[['SD-2412', 'Phạm Quỳnh Anh', 'V1', '14:00', 'Đã thanh toán'], ['SD-2415', 'Đỗ Minh Khang', 'B1', '15:30', 'Đặt cọc'], ['SD-2418', 'Nguyễn Hoài Thương', '201', '16:00', 'Đã xác nhận'], ['SD-2421', 'Tanaka Yuki', '101', '19:45', 'Chờ xác nhận'], ['SD-2422', 'Lê Bảo Ngọc', '105', '14:00', 'Đang ở'], ['SD-2398', 'Hồ Văn Nam', 'V5', '11:00', 'Huỷ']].map(([c, n, r, t, s], i) => (
                  <tr key={c}><td className="ws02a-code">{c}</td><td><span className="ws02a-who"><Av n={n} i={i} />{n}</span></td><td>{r}</td><td>{t}</td><td><Pill s={s} /></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Chi tiết · SD-2412" delay={100} className="ws02a-detail">
          <div className="ws02a-detail__art"><Scene tone="pine" villa /></div>
          <h3>Villa Đồi Thông · V1</h3>
          <dl>{[['Khách', 'Phạm Quỳnh Anh · 2 NL + 2 TE'], ['Lưu trú', '18/12 → 21/12 (3 đêm)'], ['Gói', 'Gia đình cuối tuần'], ['Yêu cầu', 'Cũi em bé, bánh sinh nhật 19/12'], ['Tổng tiền', '20.700.000₫'], ['Đã thu', '20.700.000₫ · VNPay']].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <div className="ws02a-actions"><Btn ic="key">Nhận phòng</Btn><Btn ic="mail" ghost>Gửi lời chào</Btn></div>
        </Card>
      </div>
    </AdminShell>
  );
}

/* ============ Khách hàng ============ */
export function Customers() {
  const rows = [
    ['Phạm Quỳnh Anh', 'Hà Nội', 'Kim cương', 14, '68.400.000', 'Website', 'Đang ở'],
    ['Nguyễn Hoài Thương', 'TP.HCM', 'Vàng', 8, '31.200.000', 'Booking.com', 'Đã xác nhận'],
    ['Tanaka Yuki', 'Tokyo', 'Mới', 2, '4.900.000', 'Agoda', 'Chờ xác nhận'],
    ['Đỗ Minh Khang', 'Đà Nẵng', 'Bạc', 5, '18.600.000', 'Zalo', 'Đặt cọc'],
    ['Vũ Lan Chi', 'Hải Phòng', 'Vàng', 9, '36.900.000', 'Website', 'Hoạt động'],
    ['Kim Ji-woo', 'Seoul', 'Bạc', 4, '15.300.000', 'Agoda', 'Đã xác nhận'],
    ['Hoàng Gia Bảo', 'Cần Thơ', 'Kim cương', 21, '96.800.000', 'Website', 'Hoạt động'],
    ['Lâm Gia Hân', 'TP.HCM', 'Mới', 7, '26.600.000', 'Booking.com', 'Đã xác nhận']
  ] as const;
  return (
    <AdminShell page="quan-tri/khach-hang" title="Khách hàng" sub="1.842 hồ sơ khách · 38% quay lại trong 12 tháng." actions={<><Btn ic="download" ghost>Xuất Excel</Btn><Btn ic="plus">Thêm khách</Btn></>}>
      <div className="ws02a-minis">
        {[['Tổng khách', '1.842', 'users'], ['Khách quay lại', '38%', 'heart'], ['Chi tiêu TB / lượt', '7,4tr', 'star'], ['Hội viên Kim cương', '64', 'key']].map(([l, v, ic], i) => (
          <div key={l} className="ws02a-mini" data-rv="" style={d(i * 70)}><span><Ic n={ic} /></span><p>{l}<b>{v}</b></p></div>
        ))}
      </div>
      <div className="ws02a-grid ws02a-grid--21">
        <Card title="Danh sách khách" extra={<div className="ws02a-tabs">{['Tất cả', 'Đang ở', 'Sắp đến', 'Hội viên', 'Quốc tế'].map((t, i) => <span key={t} className={i === 0 ? 'is-on' : ''}>{t}</span>)}</div>}>
          <div className="ws02a-scroll">
            <table className="ws02a-table">
              <thead><tr><th>Khách</th><th>Hạng</th><th>Số đêm</th><th>Tổng chi tiêu</th><th>Nguồn</th><th>Trạng thái</th></tr></thead>
              <tbody>{rows.map(([n, c, t, ni, m, src, s], i) => (
                <tr key={n} className={i === 0 ? 'is-sel' : ''}><td><span className="ws02a-who"><Av n={n} i={i} /><span><b>{n}</b><small>{c}</small></span></span></td><td><span className={`ws02a-tier ws02a-tier--${i % 4}`}>{t}</span></td><td>{ni}</td><td><b>{m}₫</b></td><td>{src}</td><td><Pill s={s} /></td></tr>
              ))}</tbody>
            </table>
          </div>
          <div className="ws02a-pager"><span>Hiển thị 1–8 / 1.842</span><span><b>1</b><i>2</i><i>3</i><i>…</i><i>231</i></span></div>
        </Card>
        <Card title="Hồ sơ khách" delay={100} className="ws02a-profile">
          <div className="ws02a-profile__top"><Scene tone="rose" /><Av n="Phạm Quỳnh Anh" /><h3>Phạm Quỳnh Anh</h3><p>Hội viên Kim cương · từ 2019</p></div>
          <div className="ws02a-profile__nums">{[['14', 'đêm'], ['6', 'lượt'], ['4,9', 'điểm']].map(([v, l]) => <span key={l}><b>{v}</b>{l}</span>)}</div>
          <h4>Sở thích ghi nhớ</h4>
          <div className="ws02a-tags">{['Phòng tầng cao', 'Gối lông vũ', 'Không hành', 'Sữa hạt', 'Kỷ niệm 19/12'].map(t => <span key={t}>{t}</span>)}</div>
          <h4>Lịch sử lưu trú</h4>
          <ul className="ws02a-hist">{[['12/2026', 'Villa Đồi Thông', '20,7tr'], ['06/2026', 'Bungalow Ngắm Sao', '7,6tr'], ['12/2025', 'Villa Mai Anh Đào', '19tr']].map(([t, r, v]) => <li key={t}><time>{t}</time><span>{r}</span><b>{v}</b></li>)}</ul>
        </Card>
      </div>
    </AdminShell>
  );
}

/* ============ Nội dung ============ */
export function Content() {
  return (
    <AdminShell page="quan-tri/noi-dung" title="Nội dung website" sub="Trang, bài viết, phòng và thư viện ảnh — sửa là thấy ngay." actions={<><Btn ic="eye" ghost>Xem trước</Btn><Btn ic="check">Xuất bản</Btn></>}>
      <div className="ws02a-cms">
        <section className="ws02a-card ws02a-cms__list" data-rv="">
          <div className="ws02a-tabs">{['Bài viết', 'Trang', 'Phòng'].map((t, i) => <span key={t} className={i === 0 ? 'is-on' : ''}>{t}</span>)}</div>
          <ul>{[['Đà Lạt tháng 12: mùa của sương…', 'Đã đăng', 'dawn'], ['Săn mây Đà Lạt: 5 điểm ngắm…', 'Đã đăng', 'pine'], ['Tiệc nướng đêm giao thừa 2027', 'Nháp', 'dusk'], ['Mai anh đào nở sớm', 'Hẹn giờ 22/12', 'rose'], ['Một đêm ở bungalow trần kính', 'Đã đăng', 'night']].map(([t, s, tone], i) => (
            <li key={t} className={i === 2 ? 'is-on' : ''}><span className="ws02a-thumb"><Scene tone={tone as 'dawn'} /></span><span><b>{t}</b><Pill s={s} /></span></li>
          ))}</ul>
        </section>
        <section className="ws02a-card ws02a-ed" data-rv="" style={d(100)}>
          <div className="ws02a-ed__bar">
            {['bold', 'italic', 'link', 'list', 'quote', 'img', 'grid'].map(n => <button key={n} type="button" aria-label={n}><Ic n={n} /></button>)}
            <span className="ws02a-ed__sep" /><select aria-label="Kiểu chữ" defaultValue="Tiêu đề 2"><option>Đoạn văn</option><option>Tiêu đề 2</option></select>
            <span className="ws02a-ed__save"><Ic n="check" /> Đã lưu 09:42</span>
          </div>
          <div className="ws02a-ed__doc">
            <div className="ws02a-ed__cover"><Scene tone="dusk" villa stars /><span><Ic n="upload" /> Đổi ảnh bìa</span></div>
            <h2 className="ws02a-ed__title">Tiệc nướng đêm giao thừa 2027 trên đồi thông</h2>
            <p className="ws02a-ed__meta">Sự kiện · Lê Thanh Mai · Nháp lưu lúc 09:42, 18/12/2026</p>
            <p>Đêm 31/12, toàn bộ khu đồi sẽ thắp 2.000 ngọn đèn lồng giấy dọc lối mòn. Bếp trưởng Tâm chuẩn bị thực đơn 7 món nướng than hồng với rau từ nông trại.</p>
            <div className="ws02a-block ws02a-block--on"><small>Khối · Danh sách</small><ul><li>18:30 — Đón khách bằng rượu vang nóng quế hồi</li><li>20:00 — Tiệc nướng & nhạc acoustic</li><li>23:59 — Đếm ngược, pháo hoa nhìn từ đồi</li></ul></div>
            <div className="ws02a-block"><small>Khối · Trích dẫn</small><blockquote>“Năm mới bắt đầu bằng một bầu trời sao — không có gì đẹp hơn thế.”</blockquote></div>
            <button type="button" className="ws02a-add"><Ic n="plus" /> Thêm khối: đoạn văn, ảnh, nút đặt phòng, bảng giá…</button>
          </div>
        </section>
        <aside className="ws02a-card ws02a-cms__side" data-rv="" style={d(200)}>
          <h2>Thiết lập bài</h2>
          <label>Đường dẫn<input defaultValue="/tin-tuc/tiec-giao-thua-2027" /></label>
          <label>Chuyên mục<select defaultValue="Sự kiện"><option>Sự kiện</option><option>Cẩm nang</option></select></label>
          <label>Hẹn giờ đăng<input defaultValue="20/12/2026 · 08:00" /></label>
          <div className="ws02a-seo"><small>Xem trước Google</small><b>Tiệc nướng đêm giao thừa 2027 | Sương Đồi</b><i>suongdoi.vn › tin-tuc</i><p>2.000 đèn lồng, 7 món nướng và pháo hoa nhìn từ đồi thông Đà Lạt…</p><span className="ws02a-seo__bar"><span style={{ width: '82%' }} /></span><em>Điểm SEO 82/100</em></div>
        </aside>
      </div>
      <Card title="Thư viện ảnh" extra={<><span className="ws02a-mut">248 ảnh · 1,2 GB</span><Btn ic="upload" ghost>Tải lên</Btn></>}>
        <div className="ws02a-media">
          {(['dawn', 'pine', 'lake', 'night', 'dusk', 'rose', 'dawn', 'lake'] as const).map((t, i) => (
            <figure key={i} className={i === 1 ? 'is-sel' : ''}><Scene tone={t} villa={i % 2 === 0} stars={t === 'night'} lake={t === 'lake'} /><figcaption>{['ho-boi-binh-minh', 'villa-doi-thong', 'ho-tuyen-lam', 'bungalow-sao', 'hoang-hon-doi', 'mai-anh-dao', 'suong-som', 'ban-cong-ho'][i]}.webp</figcaption></figure>
          ))}
        </div>
      </Card>
    </AdminShell>
  );
}

/* ============ Cài đặt ============ */
const Toggle = ({ on }: { on?: boolean }) => <span className={`ws02a-tg${on ? ' is-on' : ''}`} role="switch" aria-checked={!!on}><i /></span>;
export function Settings() {
  return (
    <AdminShell page="quan-tri/cai-dat" title="Cài đặt" sub="Thương hiệu, người dùng, kết nối kênh bán và thông báo." actions={<Btn ic="check">Lưu thay đổi</Btn>}>
      <div className="ws02a-tabs ws02a-tabs--big" data-rv="">{['Thương hiệu', 'Người dùng & quyền', 'Kết nối', 'Thông báo', 'Thanh toán'].map((t, i) => <span key={t} className={i === 0 ? 'is-on' : ''}>{t}</span>)}</div>
      <div className="ws02a-grid ws02a-grid--2">
        <Card title="Nhận diện thương hiệu">
          <div className="ws02a-brandbox"><div className="ws02a-brandbox__logo"><Logo /></div><div><b>Logo chính</b><small>SVG · 12 KB</small><Btn ic="upload" ghost>Thay logo</Btn></div></div>
          <label className="ws02a-field">Tên khu nghỉ<input defaultValue="Sương Đồi Retreat" /></label>
          <label className="ws02a-field">Khẩu hiệu<input defaultValue="Ngủ giữa mây, thức dậy cùng đồi thông" /></label>
          <h4 className="ws02a-sub">Bảng màu</h4>
          <div className="ws02a-sw">{[['#1e3a34', 'Xanh thông'], ['#f3b08a', 'Bình minh'], ['#c9c3e6', 'Sương tím'], ['#c8964a', 'Vàng gỗ'], ['#faf5ec', 'Kem']].map(([c, l], i) => <span key={c} className={i === 0 ? 'is-on' : ''}><i style={{ background: c }} /><b>{l}</b><small>{c}</small></span>)}</div>
          <h4 className="ws02a-sub">Phông chữ</h4>
          <div className="ws02a-fonts"><span className="is-on"><b style={{ fontFamily: 'var(--f-cormorant)' }}>Aa</b>Cormorant</span><span><b style={{ fontFamily: 'var(--f-prata)' }}>Aa</b>Prata</span><span><b style={{ fontFamily: 'var(--f-lora)' }}>Aa</b>Lora</span></div>
        </Card>
        <Card title="Người dùng & phân quyền" extra={<Btn ic="plus" ghost>Mời</Btn>} delay={100}>
          <ul className="ws02a-users">{[['Lê Thanh Mai', 'Quản lý khu nghỉ', 'Toàn quyền'], ['Ka Hương', 'Trưởng spa', 'Spa & lịch hẹn'], ['Nguyễn Văn Thái', 'Lễ tân ca sáng', 'Đặt phòng'], ['Trần Bích Ngọc', 'Marketing', 'Nội dung'], ['Phạm Kế Toán', 'Kế toán', 'Báo cáo']].map(([n, r, p], i) => (
            <li key={n}><Av n={n} i={i + 1} /><span><b>{n}</b><small>{r}</small></span><span className="ws02a-role">{p}</span></li>
          ))}</ul>
        </Card>
        <Card title="Kết nối kênh bán & công cụ" delay={150}>
          <ul className="ws02a-integ">{[['Booking.com', 'Đồng bộ giá & phòng trống mỗi 5 phút', true, '#1e4fa0'], ['Agoda', 'Channel manager · 24 phòng', true, '#d5442f'], ['Zalo OA', 'Gửi xác nhận & lời chào tự động', true, '#0a68fe'], ['VNPay', 'Thanh toán cọc 30% online', true, '#c8102e'], ['Google Analytics 4', 'Theo dõi chuyển đổi đặt phòng', false, '#e37400']].map(([n, p, on, c]) => (
            <li key={String(n)}><span className="ws02a-integ__ic" style={{ background: String(c) }}>{String(n)[0]}</span><span><b>{n}</b><small>{p}</small></span><Toggle on={!!on} /></li>
          ))}</ul>
        </Card>
        <Card title="Thông báo" delay={200}>
          <ul className="ws02a-notif">{[['Đặt phòng mới từ website', 'Zalo + email', true], ['Khách huỷ phòng', 'Zalo', true], ['Đánh giá dưới 4 sao', 'Email quản lý', true], ['Báo cáo doanh thu hằng ngày', '07:00 mỗi sáng', false], ['Nhắc phòng cần bảo trì', 'Ứng dụng', true]].map(([t, p, on]) => (
            <li key={String(t)}><span><b>{t}</b><small>{p}</small></span><Toggle on={!!on} /></li>
          ))}</ul>
        </Card>
      </div>
      <p className="ws02a-room-note">Đang quản lý {ROOMS.length} hạng phòng · 24 phòng · gói Doanh nghiệp DANAVA (minh hoạ)</p>
    </AdminShell>
  );
}
