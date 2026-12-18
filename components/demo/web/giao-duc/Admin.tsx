/**
 * Trang quản trị "Tinh Vân Studio" (mẫu web-giao-duc, .ws05) — 5 màn hình: tổng quan, ghi danh, học viên, nội dung, cài đặt.
 * Giao diện tĩnh, số liệu minh hoạ tháng 12/2026.
 */
import Link from 'next/link';
import { DemoFx } from '../../fx';
import { AreaChart, Bars, Donut, Spark, initials } from './charts';
import { href } from './Site';

const ICONS: Record<string, string> = {
  home: 'M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  enroll: 'M4 5h16M4 12h10M4 19h7M17 15l2 2 4-4',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3',
  pen: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 14H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 5.6V5a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 20.4 11H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 0z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21a2 2 0 0 0 4 0',
  plus: 'M12 5v14M5 12h14',
  dl: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  cal: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4'
};
export function Ic({ n, className }: { n: string; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[n]} /></svg>;
}

const MENU = [
  { p: 'quan-tri', l: 'Tổng quan', i: 'home' },
  { p: 'quan-tri/don', l: 'Ghi danh', i: 'enroll', b: '23' },
  { p: 'quan-tri/khach-hang', l: 'Học viên', i: 'users' },
  { p: 'quan-tri/noi-dung', l: 'Nội dung website', i: 'pen' },
  { p: 'quan-tri/cai-dat', l: 'Cài đặt', i: 'gear' }
];

const AV = ['#7b6cff', '#ff8fa3', '#3cc6b4', '#ffb057', '#5aa9ff', '#b36cff', '#ff7bc0', '#2fb6e8'];
function Av({ n, i = 0, s }: { n: string; i?: number; s?: 'sm' | 'lg' }) {
  return <i className={`ws05-av${s ? ` ws05-av--${s}` : ''}`} style={{ ['--c' as string]: AV[i % AV.length] }}>{initials(n)}</i>;
}
function Pill({ t, k }: { t: string; k: 'ok' | 'warn' | 'bad' | 'info' | 'mute' | 'vio' }) {
  return <span className={`ws05-pl ws05-pl--${k}`}>{t}</span>;
}

function Shell({ page, title, sub, actions, children }: { page: string; title: string; sub: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="ws05 ws05--admin">
      <DemoFx />
      <aside className="ws05-sb">
        <Link className="ws05-sb__brand" href={href('quan-tri')}>
          <span className="ws05-sb__logo" aria-hidden="true">✦</span>
          <span><b>Tinh Vân</b><small>Studio quản trị</small></span>
        </Link>
        <p className="ws05-sb__lbl">Quản lý</p>
        <nav aria-label="Menu quản trị">
          {MENU.map(m => (
            <Link key={m.p} href={href(m.p)} aria-current={m.p === page ? 'page' : undefined}>
              <Ic n={m.i} /><span>{m.l}</span>{m.b && <em>{m.b}</em>}
            </Link>
          ))}
          <Link href={href()} className="ws05-sb__site"><Ic n="globe" /><span>Xem website</span><small>↗</small></Link>
        </nav>
        <div className="ws05-sb__card">
          <div className="ws05-sb__stars" aria-hidden="true" />
          <b>Khoá đông 2027</b>
          <p>186 / 240 suất đã ghi danh</p>
          <span className="ws05-bar"><i style={{ ['--w' as string]: '77%' }} /></span>
        </div>
      </aside>
      <div className="ws05-main">
        <header className="ws05-tb">
          <label className="ws05-tb__search"><Ic n="search" /><input placeholder="Tìm học viên, lớp, hoá đơn…" /><kbd>Ctrl K</kbd></label>
          <div className="ws05-tb__right">
            <span className="ws05-tb__date"><Ic n="cal" /> Thứ Sáu, 18/12/2026</span>
            <button type="button" className="ws05-tb__bell" aria-label="Thông báo"><Ic n="bell" /><i>5</i></button>
            <span className="ws05-tb__me"><Av n="Trần Mai Hạnh" /><span><b>Trần Mai Hạnh</b><small>Giám đốc học thuật</small></span></span>
          </div>
        </header>
        <div className="ws05-pg">
          <div className="ws05-pg__hd">
            <div><h1>{title}</h1><p>{sub}</p></div>
            {actions && <div className="ws05-pg__act">{actions}</div>}
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}

const Btn = ({ children, ghost }: { children: React.ReactNode; ghost?: boolean }) => <button type="button" className={`ws05-ab${ghost ? ' ws05-ab--ghost' : ''}`}>{children}</button>;

/* ---------------- Tổng quan ---------------- */
function Dashboard() {
  const kpi = [
    { l: 'Học viên đang học', v: '1.284', d: '+6,4%', up: true, s: [40, 44, 43, 48, 52, 51, 56, 60, 58, 63, 66, 70], c: '#7b6cff' },
    { l: 'Ghi danh mới (T12)', v: '186', d: '+22,1%', up: true, s: [12, 18, 14, 20, 24, 21, 30, 28, 34, 31, 40, 46], c: '#ff8fa3' },
    { l: 'Doanh thu học phí (T12)', v: '2,46 tỷ', d: '+14,8%', up: true, s: [30, 34, 31, 36, 40, 38, 44, 42, 48, 52, 50, 58], c: '#3cc6b4' },
    { l: 'Tỉ lệ chuyên cần', v: '94,2%', d: '−0,6%', up: false, s: [96, 95, 96, 95, 94, 95, 96, 95, 94, 95, 94, 94], c: '#ffb057' }
  ];
  return (
    <Shell page="quan-tri" title="Chào buổi sáng, cô Hạnh ✦" sub="Hôm nay có 18 lớp học, 7 buổi kiểm tra đầu vào và 4 hoá đơn đến hạn." actions={<><Btn ghost><Ic n="dl" /> Xuất báo cáo</Btn><Btn><Ic n="plus" /> Ghi danh mới</Btn></>}>
      <div className="ws05-kpis">
        {kpi.map((k, i) => (
          <article key={k.l} className="ws05-kpi" data-rv style={{ ['--d' as string]: `${i * 70}ms`, ['--c' as string]: k.c }}>
            <p>{k.l}</p>
            <b>{k.v}</b>
            <span className={k.up ? 'is-up' : 'is-dn'}>{k.d} <small>so với T11</small></span>
            <Spark id={`ws05k${i}`} data={k.s} className="ws05-kpi__sp" />
          </article>
        ))}
      </div>
      <div className="ws05-dgrid">
        <section className="ws05-card ws05-span2" data-rv>
          <div className="ws05-card__hd"><div><h2>Doanh thu học phí</h2><p>Triệu đồng · 2026 so với 2025</p></div>
            <div className="ws05-seg"><span>Tuần</span><span>Tháng</span><span className="is-on">Năm</span></div></div>
          <div className="ws05-legend"><span style={{ ['--c' as string]: '#7b6cff' }}>2026 · 21,8 tỷ</span><span style={{ ['--c' as string]: '#ffb38a' }}>2025 · 17,3 tỷ</span></div>
          <AreaChart id="ws05rev" className="ws05-chart" ticks={['2.800', '1.900', '950', '0']}
            labels={['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12']}
            series={[{ data: [1420, 1180, 1560, 1640, 1720, 2050, 2240, 2180, 1880, 1960, 2140, 2460], color: '#7b6cff' }, { data: [1120, 980, 1240, 1300, 1420, 1580, 1720, 1690, 1460, 1500, 1600, 1720], color: '#ffb38a', dash: true, fill: false }]} />
        </section>
        <section className="ws05-card" data-rv style={{ ['--d' as string]: '80ms' }}>
          <div className="ws05-card__hd"><div><h2>Học viên theo nhóm</h2><p>1.284 đang học</p></div></div>
          <div className="ws05-donutwrap">
            <Donut parts={[{ v: 612, c: '#7b6cff' }, { v: 288, c: '#3cc6b4' }, { v: 214, c: '#ff8fa3' }, { v: 170, c: '#ffb057' }]} size={168} stroke={20}>
              <b className="ws05-donut__v">1.284</b><small className="ws05-donut__l">học viên</small>
            </Donut>
            <ul className="ws05-dl">
              {[['Ngoại ngữ', '612', '#7b6cff'], ['Công nghệ', '288', '#3cc6b4'], ['Thiếu nhi', '214', '#ff8fa3'], ['Kỹ năng', '170', '#ffb057']].map(r => <li key={r[0]} style={{ ['--c' as string]: r[2] }}><span>{r[0]}</span><b>{r[1]}</b></li>)}
            </ul>
          </div>
        </section>

        <section className="ws05-card" data-rv>
          <div className="ws05-card__hd"><div><h2>Lớp học hôm nay</h2><p>18 lớp · 3 cơ sở</p></div><Link href={href('quan-tri/don')} className="ws05-more2">Lịch tuần →</Link></div>
          <ol className="ws05-today">
            {[
              ['08:30', 'Starlight Kids · Sao Mai', 'P.Mặt Trăng · cô Ngọc', '10/10', '#ffcf4d', 'done'],
              ['14:00', 'Phân tích dữ liệu · K07', 'Lab 2 · thầy Nam', '11/12', '#2fb6e8', 'done'],
              ['18:00', 'IELTS Bứt phá · K24', 'P.Thiên Hà · cô Hạnh', '12/12', '#7b6cff', 'live'],
              ['19:00', 'Tiếng Nhật N3 · K11', 'P.Sakura · cô Yuki', '—', '#ff8fa3', 'next'],
              ['19:30', 'Lập trình Web · K20', 'Lab 1 · thầy Bảo', '—', '#3cc6b4', 'next']
            ].map(r => (
              <li key={r[0] + r[1]} className={`is-${r[5]}`} style={{ ['--c' as string]: r[4] }}>
                <time>{r[0]}</time><div><b>{r[1]}</b><span>{r[2]}</span></div>
                {r[5] === 'live' ? <Pill t="Đang học" k="vio" /> : r[5] === 'done' ? <small>{r[3]} có mặt</small> : <Pill t="Sắp tới" k="mute" />}
              </li>
            ))}
          </ol>
        </section>
        <section className="ws05-card ws05-span2" data-rv style={{ ['--d' as string]: '80ms' }}>
          <div className="ws05-card__hd"><div><h2>Ghi danh gần đây</h2><p>Cập nhật 2 phút trước</p></div><Link href={href('quan-tri/don')} className="ws05-more2">Xem tất cả →</Link></div>
          <div className="ws05-tbl">
            <table>
              <thead><tr><th>Học viên</th><th>Khoá học</th><th>Nguồn</th><th>Học phí</th><th>Trạng thái</th></tr></thead>
              <tbody>
                {[
                  ['Nguyễn Khánh Linh', 'IELTS Bứt phá 7.0+', 'Website', '12.900.000đ', 'Đã đóng', 'ok'],
                  ['Phan Đức Thịnh', 'Lập trình Web từ số 0', 'Facebook', '15.800.000đ', 'Trả góp 2/6', 'info'],
                  ['Lê Hoàng Yến', 'Tiếng Nhật N3 cấp tốc', 'Giới thiệu', '10.500.000đ', 'Chờ test', 'warn'],
                  ['Võ Minh Khôi', 'Starlight Kids', 'Zalo OA', '7.800.000đ', 'Đã đóng', 'ok'],
                  ['Đỗ Thảo Vy', 'Thiết kế UI/UX', 'Website', '11.400.000đ', 'Quá hạn', 'bad']
                ].map((r, i) => (
                  <tr key={r[0]}><td><span className="ws05-who"><Av n={r[0]} i={i} s="sm" /><b>{r[0]}</b></span></td><td>{r[1]}</td><td>{r[2]}</td><td className="ws05-num">{r[3]}</td><td><Pill t={r[4]} k={r[5] as 'ok'} /></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="ws05-card ws05-span2" data-rv>
          <div className="ws05-card__hd"><div><h2>Mức lấp đầy phòng học</h2><p>Tuần 14 – 20/12 · % ghế có người</p></div>
            <div className="ws05-heatkey"><span>Thấp</span><i /><i /><i /><i /><span>Cao</span></div></div>
          <div className="ws05-heat">
            <span />{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(d => <b key={d}>{d}</b>)}
            {[['Sáng', [40, 35, 52, 38, 44, 92, 88]], ['Trưa', [22, 18, 30, 26, 20, 64, 58]], ['Chiều', [56, 60, 48, 62, 58, 84, 76]], ['Tối', [96, 92, 98, 94, 90, 70, 34]]].map(r => (
              <div key={r[0] as string} className="ws05-heat__row"><em>{r[0]}</em>{(r[1] as number[]).map((v, i) => <i key={i} style={{ ['--v' as string]: v / 100 }} title={`${v}%`}>{v}</i>)}</div>
            ))}
          </div>
        </section>
        <section className="ws05-card" data-rv style={{ ['--d' as string]: '80ms' }}>
          <div className="ws05-card__hd"><div><h2>Ghi danh theo kênh</h2><p>Tháng 12</p></div></div>
          <Bars className="ws05-bars" data={[64, 42, 31, 28, 21]} labels={['Web', 'Zalo', 'FB', 'G.thiệu', 'TikTok']} hi={0} />
          <p className="ws05-note">Website mang về <b>34%</b> ghi danh, tăng 9 điểm sau khi thêm form “Học thử”.</p>
        </section>
      </div>
    </Shell>
  );
}

/* ---------------- Ghi danh ---------------- */
function Enroll() {
  const cols = [
    { t: 'Mới đăng ký', c: '#5aa9ff', n: 9, items: [['Trương Hải My', 'IELTS 7.0+', 'Website · 10 phút trước'], ['Bùi Quang Vinh', 'Lập trình Web', 'Facebook · 1 giờ'], ['Hà Phương Nhi', 'Starlight Kids', 'Zalo OA · 3 giờ']] },
    { t: 'Kiểm tra đầu vào', c: '#b36cff', n: 7, items: [['Lê Hoàng Yến', 'Tiếng Nhật N3', 'Hẹn 19/12 · 9:00'], ['Ngô Thanh Tâm', 'IELTS 7.0+', 'Hẹn 19/12 · 14:30']] },
    { t: 'Tư vấn lộ trình', c: '#ffb057', n: 5, items: [['Đinh Gia Bảo', 'UI/UX', 'Gợi ý: lớp tối T3-T5'], ['Mai Anh Thư', 'Thuyết trình', 'Đã gửi lộ trình PDF'], ['Lý Tuấn Kiệt', 'Tiếng Hàn', 'Gọi lại 20/12']] },
    { t: 'Đã đóng học phí', c: '#3cc6b4', n: 14, items: [['Nguyễn Khánh Linh', 'IELTS 7.0+', '12.900.000đ · chuyển khoản'], ['Võ Minh Khôi', 'Starlight Kids', '7.800.000đ · VNPay']] },
    { t: 'Đã vào lớp', c: '#ff8fa3', n: 151, items: [['Phan Đức Thịnh', 'Web · K21', 'Buổi 1 · 08/01'], ['Trần Bảo Châu', 'IELTS · K25', 'Buổi 1 · 05/01']] }
  ];
  return (
    <Shell page="quan-tri/don" title="Ghi danh" sub="Theo dõi hành trình từ lúc đăng ký đến khi vào lớp · Khoá đông 2027" actions={<><Btn ghost><Ic n="dl" /> Xuất Excel</Btn><Btn><Ic n="plus" /> Thêm học viên</Btn></>}>
      <div className="ws05-tabs"><span className="is-on">Quy trình <em>186</em></span><span>Danh sách lớp <em>24</em></span><span>Học phí <em>4 đến hạn</em></span><span>Lịch kiểm tra</span></div>
      <div className="ws05-filters">
        <span className="ws05-chipf is-on">Tất cả khoá</span><span className="ws05-chipf">Ngoại ngữ</span><span className="ws05-chipf">Công nghệ</span><span className="ws05-chipf">Thiếu nhi</span>
        <span className="ws05-chipf ws05-chipf--sel">Cơ sở: Tất cả ▾</span><span className="ws05-chipf ws05-chipf--sel">Cố vấn: Tất cả ▾</span>
      </div>
      <div className="ws05-kanban">
        {cols.map((c, ci) => (
          <section key={c.t} className="ws05-kcol" style={{ ['--c' as string]: c.c }}>
            <h2><i />{c.t}<em>{c.n}</em></h2>
            {c.items.map((it, i) => (
              <article key={it[0]} className="ws05-kcard" data-rv style={{ ['--d' as string]: `${ci * 60 + i * 40}ms` }}>
                <div className="ws05-who"><Av n={it[0]} i={ci + i} s="sm" /><b>{it[0]}</b></div>
                <p className="ws05-kcard__c">{it[1]}</p>
                <small>{it[2]}</small>
              </article>
            ))}
            <button type="button" className="ws05-kadd">+ Thêm thẻ</button>
          </section>
        ))}
      </div>

      <div className="ws05-dgrid ws05-dgrid--2">
        <section className="ws05-card" data-rv>
          <div className="ws05-card__hd"><div><h2>Lớp IELTS Bứt phá · K24</h2><p>P.Thiên Hà · cô Trần Mai Hạnh · buổi 18/48</p></div><Pill t="12/12 học viên" k="vio" /></div>
          <div className="ws05-tbl">
            <table className="ws05-roster">
              <thead><tr><th>Học viên</th><th>Điểm danh 8 buổi gần nhất</th><th>Band dự đoán</th><th>Bài tập</th></tr></thead>
              <tbody>
                {[
                  ['Nguyễn Minh Anh', '11111111', '7.5', '100%'], ['Hồ Thị Thu Uyên', '11101111', '6.5', '92%'], ['Cao Việt Hoàng', '11111011', '7.0', '96%'],
                  ['Phạm Ngọc Diệp', '11111111', '7.0', '100%'], ['Lương Gia Hân', '10110111', '6.0', '78%'], ['Tạ Quốc Trung', '11111110', '6.5', '88%']
                ].map((r, i) => (
                  <tr key={r[0]}>
                    <td><span className="ws05-who"><Av n={r[0]} i={i + 2} s="sm" /><b>{r[0]}</b></span></td>
                    <td><span className="ws05-att">{r[1].split('').map((x, j) => <i key={j} className={x === '1' ? 'is-y' : 'is-n'} />)}</span></td>
                    <td><b className="ws05-band6">{r[2]}</b></td>
                    <td><span className="ws05-bar ws05-bar--sm"><i style={{ ['--w' as string]: r[3] }} /></span> <small>{r[3]}</small></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="ws05-card" data-rv style={{ ['--d' as string]: '80ms' }}>
          <div className="ws05-card__hd"><div><h2>Học phí tháng 12</h2><p>Đã thu 2,46 / 2,91 tỷ</p></div></div>
          <div className="ws05-money">
            <div><small>Đã thu</small><b>2.460.000.000đ</b></div><div><small>Chờ thanh toán</small><b>318.400.000đ</b></div><div><small>Quá hạn</small><b className="is-bad">131.600.000đ</b></div>
          </div>
          <span className="ws05-stack"><i style={{ ['--w' as string]: '84.5%', ['--c' as string]: '#3cc6b4' }} /><i style={{ ['--w' as string]: '11%', ['--c' as string]: '#ffb057' }} /><i style={{ ['--w' as string]: '4.5%', ['--c' as string]: '#ff6b81' }} /></span>
          <ul className="ws05-pay">
            {[
              ['Đỗ Thảo Vy', 'UI/UX · đợt 2/2', '5.700.000đ', 'Quá hạn 6 ngày', 'bad'],
              ['Phan Đức Thịnh', 'Web · góp kỳ 3/6', '2.633.000đ', 'Hạn 20/12', 'warn'],
              ['Lê Hoàng Yến', 'Tiếng Nhật N3', '10.500.000đ', 'Chờ xác nhận CK', 'info'],
              ['Võ Minh Khôi', 'Starlight Kids', '7.800.000đ', 'Đã thu 17/12', 'ok'],
              ['Ngô Thanh Tâm', 'IELTS 7.0+', '12.900.000đ', 'Đã thu 16/12', 'ok']
            ].map((r, i) => (
              <li key={r[0]}><Av n={r[0]} i={i + 4} s="sm" /><span><b>{r[0]}</b><small>{r[1]}</small></span><strong>{r[2]}</strong><Pill t={r[3]} k={r[4] as 'ok'} /></li>
            ))}
          </ul>
        </section>
      </div>
    </Shell>
  );
}

/* ---------------- Học viên ---------------- */
const STUDENTS = [
  ['Nguyễn Minh Anh', '0905 214 668', 'IELTS 7.0+ · K24', 82, 'Band 7.5', '100%', 'Đang học', 'ok'],
  ['Hồ Gia Huy', '0935 772 190', 'Lập trình Web · K19', 100, 'Tốt nghiệp', '97%', 'Tốt nghiệp', 'vio'],
  ['Lê Hoàng Yến', '0914 336 021', 'Tiếng Nhật N3 · K12', 6, 'Chờ test', '—', 'Mới', 'info'],
  ['Phạm Ngọc Diệp', '0988 105 447', 'IELTS 7.0+ · K24', 76, 'Band 7.0', '100%', 'Đang học', 'ok'],
  ['Võ Minh Khôi', '0903 551 882', 'Starlight Kids · Sao Mai', 64, 'Sao vàng ×12', '96%', 'Đang học', 'ok'],
  ['Lương Gia Hân', '0947 680 239', 'IELTS 7.0+ · K24', 58, 'Band 6.0', '78%', 'Cần kèm', 'warn'],
  ['Đỗ Thảo Vy', '0976 213 054', 'Thiết kế UI/UX · K06', 71, 'Dự án 3/5', '90%', 'Nợ phí', 'bad'],
  ['Kiều Anh Tuấn', '0918 446 730', 'Tiếng Hàn · K09', 40, 'TOPIK 2', '—', 'Bảo lưu', 'mute']
];
function Students() {
  return (
    <Shell page="quan-tri/khach-hang" title="Học viên" sub="1.284 đang học · 11.116 cựu học viên · 312 phụ huynh liên kết" actions={<><Btn ghost><Ic n="dl" /> Nhập từ Excel</Btn><Btn><Ic n="plus" /> Thêm học viên</Btn></>}>
      <div className="ws05-sumrow">
        {[['Đang học', '1.284', '#7b6cff'], ['Mới tháng này', '186', '#5aa9ff'], ['Cần kèm thêm', '42', '#ffb057'], ['Bảo lưu', '27', '#9aa0b8'], ['Điểm hài lòng', '4,9 / 5', '#3cc6b4']].map((s, i) => (
          <div key={s[0]} className="ws05-sum" data-rv style={{ ['--d' as string]: `${i * 50}ms`, ['--c' as string]: s[2] }}><i /><span>{s[0]}</span><b>{s[1]}</b></div>
        ))}
      </div>
      <div className="ws05-dgrid ws05-dgrid--side">
        <section className="ws05-card" data-rv>
          <div className="ws05-toolbar">
            <label className="ws05-inp"><Ic n="search" /><input placeholder="Tìm theo tên, SĐT, mã học viên" /></label>
            <span className="ws05-chipf ws05-chipf--sel">Khoá: Tất cả ▾</span><span className="ws05-chipf ws05-chipf--sel">Trạng thái: Tất cả ▾</span><span className="ws05-chipf ws05-chipf--sel">Cố vấn ▾</span>
          </div>
          <div className="ws05-tbl">
            <table>
              <thead><tr><th><input type="checkbox" aria-label="Chọn tất cả" /></th><th>Học viên</th><th>Khoá / lớp</th><th>Tiến độ</th><th>Kết quả</th><th>Chuyên cần</th><th>Trạng thái</th></tr></thead>
              <tbody>
                {STUDENTS.map((s, i) => (
                  <tr key={s[0] as string} className={i === 0 ? 'is-sel' : ''}>
                    <td><input type="checkbox" defaultChecked={i === 0} aria-label="Chọn" /></td>
                    <td><span className="ws05-who"><Av n={s[0] as string} i={i} /><span><b>{s[0]}</b><small>{s[1]}</small></span></span></td>
                    <td>{s[2]}</td>
                    <td><span className="ws05-prog"><span className="ws05-bar ws05-bar--sm"><i style={{ ['--w' as string]: `${s[3]}%` }} /></span><small>{s[3]}%</small></span></td>
                    <td>{s[4]}</td><td className="ws05-num">{s[5]}</td>
                    <td><Pill t={s[6] as string} k={s[7] as 'ok'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ws05-tfoot"><span>Hiển thị 1 – 8 / 1.284</span><span className="ws05-pages"><i>‹</i><i className="is-on">1</i><i>2</i><i>3</i><i>…</i><i>161</i><i>›</i></span></div>
        </section>
        <aside className="ws05-card ws05-prof" data-rv style={{ ['--d' as string]: '100ms' }}>
          <div className="ws05-prof__cover" aria-hidden="true" />
          <Av n="Nguyễn Minh Anh" s="lg" />
          <h2>Nguyễn Minh Anh</h2>
          <p>Mã HV: TV-24-0186 · 19 tuổi</p>
          <div className="ws05-prof__tags"><Pill t="IELTS 7.0+" k="vio" /><Pill t="Du học Úc" k="info" /></div>
          <div className="ws05-prof__ring">
            <Donut parts={[{ v: 82, c: '#7b6cff' }, { v: 18, c: 'transparent' }]} size={120} stroke={12}><b className="ws05-donut__v">82%</b><small className="ws05-donut__l">lộ trình</small></Donut>
            <ul><li><small>Đầu vào</small><b>5.5</b></li><li><small>Hiện tại</small><b>7.5</b></li><li><small>Mục tiêu</small><b>7.0</b></li></ul>
          </div>
          <h3>Nhật ký học tập</h3>
          <ol className="ws05-log">
            <li><b>17/12</b> Thi thử lần 3 — Overall 7.5 (W 7.0)</li>
            <li><b>12/12</b> Cô Hạnh: “Speaking Part 3 tiến bộ rõ”</li>
            <li><b>05/12</b> Phụ huynh xem báo cáo tuần qua Zalo</li>
            <li><b>28/11</b> Hoàn thành 40 bài Writing Task 2</li>
          </ol>
          <div className="ws05-prof__act"><Btn ghost>Nhắn Zalo</Btn><Btn>Mở hồ sơ</Btn></div>
        </aside>
      </div>
    </Shell>
  );
}

/* ---------------- Nội dung ---------------- */
function Content() {
  return (
    <Shell page="quan-tri/noi-dung" title="Nội dung website" sub="Trang chủ · bản nháp lưu lúc 09:42 bởi Võ Thành Nam" actions={<><Btn ghost>Xem trước</Btn><Btn>Xuất bản</Btn></>}>
      <div className="ws05-cms">
        <aside className="ws05-card ws05-tree" data-rv>
          <h2>Trang</h2>
          <ul>
            <li className="is-on">⌂ Trang chủ <Pill t="Nháp" k="warn" /></li><li>◎ Giới thiệu</li><li>✦ Khoá học <small>32</small></li><li>✎ Tin tức <small>148</small></li><li>☏ Liên hệ</li>
          </ul>
          <h2>Bài viết gần đây</h2>
          <ul className="ws05-tree__posts">
            <li><b>Tinh Vân 2027: học bổng 2 tỷ đồng…</b><small>Đã đăng · 18/12</small></li>
            <li><b>7 thói quen của học viên IELTS 8.0</b><small>Đã đăng · 16/12</small></li>
            <li><b>Lịch thi JLPT tháng 7/2027</b><small>Hẹn giờ · 22/12 08:00</small></li>
          </ul>
          <h2>Menu chính</h2>
          <ul className="ws05-menu">{['Trang chủ', 'Giới thiệu', 'Khoá học', '— IELTS & Tiếng Anh', '— Tiếng Nhật', 'Tin tức', 'Liên hệ'].map(m => <li key={m}><i>⋮⋮</i>{m}</li>)}</ul>
        </aside>
        <section className="ws05-card ws05-editor" data-rv style={{ ['--d' as string]: '60ms' }}>
          <div className="ws05-etool">
            {['B', 'I', 'U', 'H1', 'H2', '“ ”', '≡', '•', '⌘'].map(b => <button key={b} type="button">{b}</button>)}<span />
            <button type="button">↶</button><button type="button">↷</button>
          </div>
          <input className="ws05-etitle" defaultValue="Mỗi học viên là một vì sao đang tìm quỹ đạo" aria-label="Tiêu đề" />
          <div className="ws05-blocks">
            <div className="ws05-blk is-on"><i>⋮⋮</i><div><small>Khối · Màn mở đầu</small><b>Bầu trời đêm + quỹ đạo khoá học</b><p>Nút chính: “Khám phá khoá học” → /khoa-hoc · Nút phụ: “Kiểm tra trình độ miễn phí”</p></div><span className="ws05-blk__thumb ws05-blk__thumb--night" /></div>
            <div className="ws05-blk"><i>⋮⋮</i><div><small>Khối · Dải chữ chạy</small><b>IELTS ✦ TOEIC ✦ Tiếng Nhật JLPT ✦ …</b></div></div>
            <div className="ws05-blk"><i>⋮⋮</i><div><small>Khối · Lộ trình 4 chặng</small><b>Kiểm tra đầu vào → Bản đồ học tập → Lớp nhỏ → Cán đích</b></div><span className="ws05-blk__thumb" /></div>
            <div className="ws05-blk"><i>⋮⋮</i><div><small>Khối · Lưới khoá học</small><b>6 khoá nổi bật · lọc theo nhãn “Đang hot”</b></div><span className="ws05-blk__thumb ws05-blk__thumb--grid" /></div>
            <div className="ws05-blk"><i>⋮⋮</i><div><small>Khối · Đếm ngược ưu đãi</small><b>Giảm 20% khoá đông · kết thúc 24/12/2026</b></div></div>
            <button type="button" className="ws05-addblk">+ Thêm khối</button>
          </div>
        </section>
        <aside className="ws05-cms__side">
          <section className="ws05-card" data-rv style={{ ['--d' as string]: '120ms' }}>
            <h2 className="ws05-h2s">Xem trước</h2>
            <div className="ws05-preview" aria-hidden="true"><div className="ws05-preview__nav"><i /><i /><i /></div><b>Mỗi học viên là một vì sao…</b><span /><span /><em /></div>
            <div className="ws05-seg ws05-seg--full"><span className="is-on">Máy tính</span><span>Máy tính bảng</span><span>Điện thoại</span></div>
          </section>
          <section className="ws05-card" data-rv style={{ ['--d' as string]: '160ms' }}>
            <h2 className="ws05-h2s">SEO · Google</h2>
            <div className="ws05-serp"><small>tinhvan.edu.vn</small><b>Học viện Tinh Vân — IELTS, tiếng Nhật, lập trình tại Đà Nẵng</b><p>Lớp 12 học viên, cam kết đầu ra bằng văn bản. Kiểm tra trình độ miễn phí…</p></div>
            <div className="ws05-score"><span className="ws05-bar"><i style={{ ['--w' as string]: '88%' }} /></span><b>88/100</b></div>
          </section>
        </aside>
      </div>
      <section className="ws05-card" data-rv>
        <div className="ws05-card__hd"><div><h2>Thư viện hình ảnh</h2><p>214 tệp · 1,8 GB / 10 GB</p></div><Btn ghost><Ic n="plus" /> Tải lên</Btn></div>
        <div className="ws05-media">
          {[['#7b6cff', '#ffb38a', 'hero-bau-troi.svg'], ['#3cc6b4', '#5aa9ff', 'lab-lap-trinh.jpg'], ['#ff8fa3', '#ffd38a', 'le-khai-giang.jpg'], ['#ffcf4d', '#ff7bc0', 'starlight-kids.jpg'], ['#2fb6e8', '#b36cff', 'dai-thien-van.jpg'], ['#b36cff', '#ff8fa3', 'hoc-bong-2027.png'], ['#5aa9ff', '#c3a8ff', 'giao-vien-yuki.jpg'], ['#ffb057', '#ffe0a3', 'thuyet-trinh.jpg']].map((m, i) => (
            <figure key={m[2]} style={{ ['--h1' as string]: m[0], ['--h2' as string]: m[1] }} className={i === 0 ? 'is-sel' : ''}><span /><figcaption>{m[2]}</figcaption></figure>
          ))}
        </div>
      </section>
    </Shell>
  );
}

/* ---------------- Cài đặt ---------------- */
function Tg({ on = false, l, d }: { on?: boolean; l: string; d?: string }) {
  return <label className="ws05-tg"><span><b>{l}</b>{d && <small>{d}</small>}</span><input type="checkbox" defaultChecked={on} /><i aria-hidden="true" /></label>;
}
function Settings() {
  return (
    <Shell page="quan-tri/cai-dat" title="Cài đặt" sub="Thương hiệu, người dùng, kết nối và thông báo của học viện" actions={<Btn>Lưu thay đổi</Btn>}>
      <div className="ws05-set">
        <nav className="ws05-card ws05-setnav" aria-label="Mục cài đặt">
          {['Thương hiệu', 'Người dùng & phân quyền', 'Kết nối', 'Thông báo', 'Học phí & hoá đơn', 'Tên miền & SEO', 'Sao lưu'].map((s, i) => <span key={s} className={i === 0 ? 'is-on' : ''}>{s}</span>)}
        </nav>
        <div className="ws05-setmain">
          <section className="ws05-card" data-rv>
            <h2 className="ws05-h2s">Thương hiệu</h2>
            <div className="ws05-brandrow">
              <div className="ws05-logobox" aria-hidden="true"><span>✦</span><small>Đổi logo</small></div>
              <div className="ws05-fgrid">
                <label>Tên học viện<input defaultValue="Học viện Tinh Vân" /></label>
                <label>Khẩu hiệu<input defaultValue="Học để bay xa" /></label>
                <label>Hotline<input defaultValue="1900 6868" /></label>
                <label>Font tiêu đề<select defaultValue="f"><option value="f">Fraunces — mềm mại, cổ điển</option><option>Be Vietnam Pro</option></select></label>
              </div>
            </div>
            <p className="ws05-flbl">Bảng màu</p>
            <div className="ws05-swatches">
              {[['#2b2a6b', 'Đêm'], ['#7b6cff', 'Tinh vân'], ['#ffb38a', 'Bình minh'], ['#3cc6b4', 'Bạc hà'], ['#fbf7f1', 'Giấy']].map((c, i) => (
                <span key={c[0]} className={i === 1 ? 'is-on' : ''}><i style={{ background: c[0] }} /><b>{c[1]}</b><small>{c[0]}</small></span>
              ))}
              <span className="ws05-swatches__add">+</span>
            </div>
          </section>
          <section className="ws05-card" data-rv style={{ ['--d' as string]: '60ms' }}>
            <div className="ws05-card__hd"><div><h2>Người dùng & phân quyền</h2><p>7 / 10 tài khoản</p></div><Btn ghost><Ic n="plus" /> Mời thành viên</Btn></div>
            <div className="ws05-tbl">
              <table>
                <thead><tr><th>Thành viên</th><th>Vai trò</th><th>Quyền</th><th>Hoạt động</th><th>Bật</th></tr></thead>
                <tbody>
                  {[
                    ['Trần Mai Hạnh', 'Quản trị viên', 'Toàn quyền', 'Đang trực tuyến', 'vio', true],
                    ['Võ Thành Nam', 'Biên tập nội dung', 'Trang, bài viết, media', '12 phút trước', 'info', true],
                    ['Nguyễn Thị Lan', 'Tư vấn tuyển sinh', 'Ghi danh, học viên', '1 giờ trước', 'ok', true],
                    ['Lê Quốc Bảo', 'Giảng viên', 'Lớp được phân công', 'Hôm qua', 'mute', true],
                    ['Phạm Kế Toán', 'Kế toán', 'Học phí, hoá đơn', '3 ngày trước', 'warn', false]
                  ].map((u, i) => (
                    <tr key={u[0] as string}><td><span className="ws05-who"><Av n={u[0] as string} i={i} s="sm" /><b>{u[0]}</b></span></td><td><Pill t={u[1] as string} k={u[4] as 'ok'} /></td><td>{u[2]}</td><td>{u[3]}</td><td><label className="ws05-tg ws05-tg--mini"><input type="checkbox" defaultChecked={u[5] as boolean} aria-label="Bật tài khoản" /><i aria-hidden="true" /></label></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <div className="ws05-dgrid ws05-dgrid--2">
            <section className="ws05-card" data-rv>
              <h2 className="ws05-h2s">Kết nối</h2>
              <div className="ws05-integ">
                {[['Z', 'Zalo OA', 'Gửi báo cáo tuần cho phụ huynh', true, '#0068ff'], ['V', 'VNPay', 'Thanh toán học phí online', true, '#e3262f'], ['G', 'Google Calendar', 'Đồng bộ lịch dạy giảng viên', true, '#34a853'], ['M', 'Meta Pixel', 'Đo hiệu quả quảng cáo', false, '#1877f2'], ['✉', 'Email SMTP', 'hello@tinhvan.edu.vn', true, '#7b6cff'], ['∑', 'MISA', 'Xuất hoá đơn điện tử', false, '#ff8a00']].map(g => (
                  <div key={g[1] as string} className="ws05-int"><i style={{ background: g[4] as string }}>{g[0]}</i><span><b>{g[1]}</b><small>{g[2]}</small></span><label className="ws05-tg ws05-tg--mini"><input type="checkbox" defaultChecked={g[3] as boolean} aria-label={`Bật ${g[1]}`} /><i aria-hidden="true" /></label></div>
                ))}
              </div>
            </section>
            <section className="ws05-card" data-rv style={{ ['--d' as string]: '60ms' }}>
              <h2 className="ws05-h2s">Thông báo</h2>
              <Tg on l="Có ghi danh mới" d="Gửi tới nhóm Zalo “Tuyển sinh”" />
              <Tg on l="Học phí đến hạn / quá hạn" d="Nhắc học viên trước 3 ngày" />
              <Tg on l="Học viên vắng 2 buổi liên tiếp" d="Báo cố vấn và phụ huynh" />
              <Tg l="Đánh giá dưới 4 sao" d="Email cho Giám đốc học thuật" />
              <Tg l="Báo cáo doanh thu hằng tuần" d="Thứ Hai, 08:00" />
            </section>
          </div>
        </div>
      </div>
    </Shell>
  );
}

export function GiaoDucAdmin({ page }: { page: string }) {
  switch (page) {
    case 'quan-tri/don': return <Enroll />;
    case 'quan-tri/khach-hang': return <Students />;
    case 'quan-tri/noi-dung': return <Content />;
    case 'quan-tri/cai-dat': return <Settings />;
    default: return <Dashboard />;
  }
}

