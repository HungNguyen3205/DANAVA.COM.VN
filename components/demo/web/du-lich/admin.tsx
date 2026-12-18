/** Quản trị "Mây Ngàn · Điều hành" — tổng quan, booking, khách hàng, nội dung, cài đặt (giao diện tĩnh). */
import Link from 'next/link';
import { DemoFx } from '../../fx';
import { Ic, Logo, Scene } from './art';
import { AreaChart, Bars, Donut, Spark, initials } from './charts';
import { href, TOURS } from './site';

const NAV = [['quan-tri', 'home', 'Tổng quan', ''], ['quan-tri/don', 'ticket', 'Booking', '28'], ['quan-tri/khach-hang', 'users', 'Khách hàng', ''], ['quan-tri/noi-dung', 'edit', 'Nội dung', ''], ['quan-tri/cai-dat', 'cog', 'Cài đặt', '']];
const AV = ['#ff7a59', '#f6c453', '#7cc6b8', '#b9a8e0', '#ff9fb2', '#8ec5ff', '#9bd48c'];
const Av = ({ n, i = 0 }: { n: string; i?: number }) => <span className="ws09a-av" style={{ background: AV[i % AV.length] }}>{initials(n)}</span>;

export function AdminShell({ page, title, sub, actions, children }: { page: string; title: string; sub: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="ws09 ws09--admin">
      <DemoFx />
      <aside className="ws09a-side">
        <Link href={href('quan-tri')} className="ws09a-brand"><Logo light /><small>Điều hành</small></Link>
        <nav aria-label="Quản trị">
          {NAV.map(([p, ic, l, b]) => <Link key={p} href={href(p)} aria-current={p === page ? 'page' : undefined}><Ic n={ic} /><span>{l}</span>{b && <em>{b}</em>}</Link>)}
          <Link href={href('')} className="ws09a-site"><Ic n="globe" /><span>Xem website</span></Link>
        </nav>
        <div className="ws09a-season">
          <p>Mùa cao điểm Tết</p><b>86%</b><small>chỗ đã bán · 412 / 480</small>
          <i><span style={{ width: '86%' }} /></i>
        </div>
        <div className="ws09a-side__art" aria-hidden="true"><Scene kind="hagiang" /></div>
      </aside>
      <div className="ws09a-main">
        <header className="ws09a-top">
          <label className="ws09a-search"><Ic n="search" /><input placeholder="Tìm booking, khách, tour…" aria-label="Tìm kiếm" /><kbd>Ctrl K</kbd></label>
          <span className="ws09a-date"><Ic n="cal" /> Thứ Sáu, 18/12/2026</span>
          <button className="ws09a-bell" type="button" aria-label="Thông báo"><Ic n="bell" /><i>5</i></button>
          <span className="ws09a-me"><span className="ws09a-av" style={{ background: '#ff7a59' }}>LA</span><span><b>Lan Anh</b><small>Trưởng điều hành</small></span></span>
        </header>
        <div className="ws09a-page">
          <div className="ws09a-head">
            <div><h1>{title}</h1><p>{sub}</p></div>
            {actions && <div className="ws09a-actions">{actions}</div>}
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}

const Btn = ({ ic, children, ghost }: { ic: string; children: React.ReactNode; ghost?: boolean }) => <button type="button" className={`ws09a-btn${ghost ? ' ws09a-btn--ghost' : ''}`}><Ic n={ic} />{children}</button>;

/* ============ Tổng quan ============ */
export function Dashboard() {
  const kpi = [
    ['Doanh thu tháng 12', '4,82 tỷ', '+18,4%', [3, 4, 3.6, 5, 4.6, 6, 5.8, 7.2, 6.9, 8.4], '#ff7a59'],
    ['Booking mới', '326', '+12%', [20, 24, 22, 30, 28, 26, 34, 38, 36, 42], '#0f8f8a'],
    ['Khách đang trên tour', '148', '11 đoàn', [8, 10, 9, 12, 14, 13, 15, 14, 16, 15], '#7a6cc9'],
    ['Tỷ lệ lấp chỗ', '86%', '+6 điểm', [62, 66, 70, 68, 74, 76, 79, 82, 84, 86], '#e8a93a']
  ] as const;
  return (
    <AdminShell page="quan-tri" title="Chào buổi sáng, Lan Anh" sub="Hôm nay có 3 đoàn khởi hành, 2 đoàn về và 14 booking chờ xác nhận." actions={<><Btn ic="download" ghost>Xuất báo cáo</Btn><Btn ic="plus">Tạo booking</Btn></>}>
      <div className="ws09a-kpis">
        {kpi.map(([l, v, d, s, c], i) => (
          <div key={l} className="ws09a-kpi" data-rv="" style={{ ['--d' as string]: `${i * 80}ms`, color: c }}>
            <p>{l}</p><b>{v}</b><small>{d}</small><Spark v={[...s]} className="ws09a-kpi__sp" />
          </div>
        ))}
      </div>
      <div className="ws09a-grid ws09a-grid--21">
        <section className="ws09a-card" data-rv="">
          <div className="ws09a-card__h"><h2>Doanh thu theo tháng</h2><div className="ws09a-legend"><span style={{ ['--c' as string]: '#ff7a59' }}>2026</span><span style={{ ['--c' as string]: '#7cc6b8' }}>2025</span></div><div className="ws09a-seg"><b>12 tháng</b><span>Quý</span><span>Tuần</span></div></div>
          <p className="ws09a-big">38,6 tỷ ₫ <small>+22% so với 2025</small></p>
          <AreaChart className="ws09a-area" series={[[1.8, 2.1, 3.4, 2.9, 3.1, 3.6, 4.2, 3.8, 2.7, 3.3, 3.9, 4.8], [1.5, 1.9, 2.6, 2.4, 2.6, 3.0, 3.3, 3.1, 2.2, 2.6, 3.0, 3.6]]} colors={['#ff7a59', '#7cc6b8']} labels={['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12']} />
        </section>
        <section className="ws09a-card" data-rv="" style={{ ['--d' as string]: '120ms' }}>
          <div className="ws09a-card__h"><h2>Khách theo miền</h2></div>
          <div className="ws09a-donut">
            <Donut parts={[{ v: 46, c: '#0f8f8a' }, { v: 31, c: '#ff7a59' }, { v: 23, c: '#f6c453' }]} label="2.418" sub="khách tháng 12" />
            <ul>{[['Miền Bắc', '46%', '#0f8f8a'], ['Miền Trung', '31%', '#ff7a59'], ['Miền Nam', '23%', '#f6c453']].map(([l, v, c]) => <li key={l} style={{ ['--c' as string]: c }}><span>{l}</span><b>{v}</b></li>)}</ul>
          </div>
        </section>
      </div>
      <div className="ws09a-grid ws09a-grid--3">
        <section className="ws09a-card" data-rv="">
          <div className="ws09a-card__h"><h2>Đoàn khởi hành sắp tới</h2><Link href={href('quan-tri/don')} className="ws09a-more">Lịch</Link></div>
          <ul className="ws09a-deps">
            {[['20/12', 'Hà Giang mùa hoa', 'Giàng A Páo', 14, 16], ['21/12', 'Du thuyền Hạ Long', 'Trần Quốc Bảo', 22, 24], ['23/12', 'Hội An đèn lồng', 'Lê Thị Hoài', 9, 16], ['24/12', 'Sa Pa săn mây', 'Lò Văn Thắng', 15, 16], ['26/12', 'Phú Quốc đảo ngọc', 'Nguyễn Mỹ Duyên', 11, 20]].map(([d, t, g, s, m]) => (
              <li key={String(t)}><b className="ws09a-deps__d">{String(d).split('/')[0]}<small>Th12</small></b><div><p>{t}</p><small>HDV: {g}</small><i><span style={{ width: `${(Number(s) / Number(m)) * 100}%` }} /></i></div><em>{s}/{m}</em></li>
            ))}
          </ul>
        </section>
        <section className="ws09a-card" data-rv="" style={{ ['--d' as string]: '100ms' }}>
          <div className="ws09a-card__h"><h2>Đoàn đang trên đường</h2><span className="ws09a-live">Trực tiếp</span></div>
          <div className="ws09a-livemap">
            <svg viewBox="0 0 200 260" aria-label="Bản đồ đoàn đang đi" role="img">
              <path d="M70 10 C100 8 120 20 118 40 C116 56 96 60 98 76 C100 96 128 110 132 140 C136 168 150 186 146 206 C142 230 112 240 96 252 C90 238 106 220 104 204 C102 186 120 170 112 146 C104 120 80 106 76 84 C72 62 90 48 76 34 C62 22 50 14 70 10Z" fill="#e6f3f0" stroke="#7cc6b8" strokeWidth="1.5" />
              {[[84, 20, 'Hà Giang'], [104, 44, 'Hạ Long'], [122, 140, 'Hội An'], [112, 230, 'Cần Thơ'], [96, 246, 'Phú Quốc']].map(([x, y, l], i) => (
                <g key={i}><circle className="ws09a-ping" cx={x} cy={y} r="9" fill="#ff7a59" opacity=".3" style={{ animationDelay: `${i * .4}s` }} /><circle cx={x} cy={y} r="4" fill="#ff7a59" stroke="#fff" strokeWidth="1.5" /><text x={Number(x) + 9} y={Number(y) + 4} fontSize="9" fill="#0f3b46">{l}</text></g>
              ))}
            </svg>
            <ul>{[['11', 'đoàn'], ['148', 'khách'], ['0', 'sự cố']].map(([n, l]) => <li key={l}><b>{n}</b>{l}</li>)}</ul>
          </div>
        </section>
        <section className="ws09a-card" data-rv="" style={{ ['--d' as string]: '200ms' }}>
          <div className="ws09a-card__h"><h2>Đánh giá mới</h2><span className="ws09a-pill ws09a-pill--ok">4,9 ★</span></div>
          <ul className="ws09a-reviews">
            {[['Phạm Thu Hà', 'Hà Giang 4N3Đ', 'Anh Páo dẫn đoàn quá tâm lý, cảnh đẹp như mơ.'], ['Đỗ Minh Khang', 'Hạ Long 2N1Đ', 'Phòng du thuyền sạch, đồ ăn hải sản ngon.'], ['Vũ Ngọc Lan', 'Hội An 3N2Đ', 'Lịch trình thoải mái, ông bà rất hài lòng.']].map(([n, t, q], i) => (
              <li key={n}><Av n={n} i={i} /><div><p><b>{n}</b> · <small>{t}</small></p><p>{q}</p><span className="ws09a-stars">★★★★★</span></div></li>
            ))}
          </ul>
        </section>
      </div>
      <section className="ws09a-card" data-rv="">
        <div className="ws09a-card__h"><h2>Tour bán chạy tháng 12</h2><div className="ws09a-seg"><b>Doanh thu</b><span>Số khách</span></div></div>
        <div className="ws09a-scroll">
          <table className="ws09a-table">
            <thead><tr><th>Tour</th><th>Miền</th><th>Booking</th><th>Lấp chỗ</th><th>Doanh thu</th><th>Xu hướng</th></tr></thead>
            <tbody>
              {TOURS.slice(0, 5).map((t, i) => (
                <tr key={t.n}><td><span className="ws09a-thumb"><Scene kind={t.k} /></span><b>{t.n}</b></td><td>{t.r}</td><td>{[84, 61, 57, 49, 38][i]}</td><td><span className="ws09a-meter"><i style={{ width: `${[94, 88, 81, 76, 70][i]}%` }} /></span>{[94, 88, 81, 76, 70][i]}%</td><td><b>{['1,24 tỷ', '892 tr', '726 tr', '584 tr', '412 tr'][i]}</b></td><td><Spark v={[[3, 4, 5, 4, 6, 7, 8], [4, 3, 5, 6, 5, 7, 7], [2, 3, 3, 4, 5, 5, 6], [5, 4, 4, 5, 6, 5, 6], [3, 3, 4, 3, 4, 5, 5]][i]} className="ws09a-tsp" w={90} h={26} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminShell>
  );
}

/* ============ Booking ============ */
const BK = [
  ['MN-26-1842', 'Phạm Thu Hà', 'Hà Giang – Mùa hoa tam giác mạch', '20/12', '2 NL', '10.980.000', 'Đã thanh toán', 'ok', 'Giàng A Páo'],
  ['MN-26-1841', 'Công ty Sao Việt', 'Du thuyền Hạ Long 5 sao', '21/12', '18 NL', '70.020.000', 'Cọc 50%', 'warn', 'Trần Quốc Bảo'],
  ['MN-26-1839', 'Lê Hoàng Nam', 'Hội An – Đêm phố đèn lồng', '23/12', '2 NL + 1 TE', '10.625.000', 'Chờ thanh toán', 'wait', 'Chưa phân công'],
  ['MN-26-1836', 'Nguyễn Bảo Ngọc', 'Sa Pa – Săn mây Fansipan', '24/12', '4 NL', '15.960.000', 'Đã thanh toán', 'ok', 'Lò Văn Thắng'],
  ['MN-26-1833', 'Trịnh Gia Huy', 'Phú Quốc – Đảo ngọc', '26/12', '2 NL + 2 TE', '20.370.000', 'Cọc 30%', 'warn', 'Nguyễn Mỹ Duyên'],
  ['MN-26-1830', 'Hoàng Mai Anh', 'Miền Tây sông nước', '27/12', '3 NL', '8.670.000', 'Đã huỷ', 'bad', '—'],
  ['MN-26-1827', 'Đặng Quốc Việt', 'Xuyên Việt 12 ngày', '02/01', '2 NL', '49.800.000', 'Đã thanh toán', 'ok', 'Phạm Hải Đăng'],
  ['MN-26-1825', 'Bùi Thanh Tâm', 'Cao Bằng – Bản Giốc', '28/12', '5 NL', '20.750.000', 'Chờ thanh toán', 'wait', 'Chưa phân công']
];
export function Bookings() {
  const seats: Record<number, [number, number]> = { 19: [12, 16], 20: [14, 16], 21: [22, 24], 23: [9, 16], 24: [15, 16], 26: [11, 20], 27: [8, 16], 28: [16, 16], 29: [6, 16], 30: [13, 24], 31: [20, 20], 22: [5, 12], 25: [16, 16] };
  return (
    <AdminShell page="quan-tri/don" title="Booking & lịch khởi hành" sub="326 booking tháng 12 · 14 chờ xác nhận · doanh thu ghi nhận 4,82 tỷ ₫" actions={<><Btn ic="filter" ghost>Bộ lọc</Btn><Btn ic="plus">Booking mới</Btn></>}>
      <div className="ws09a-tabs">{[['Tất cả', 326], ['Chờ thanh toán', 14], ['Đã cọc', 41], ['Đã xác nhận', 198], ['Đang đi', 11], ['Huỷ', 9]].map(([l, n], i) => <span key={l} className={i === 0 ? 'is-on' : ''}>{l}<em>{n}</em></span>)}</div>
      <div className="ws09a-grid ws09a-grid--21">
        <section className="ws09a-card" data-rv="">
          <div className="ws09a-card__h"><h2>Lịch khởi hành · Tháng 12/2026</h2><div className="ws09a-legend"><span style={{ ['--c' as string]: '#0f8f8a' }}>Còn chỗ</span><span style={{ ['--c' as string]: '#e8a93a' }}>Gần đầy</span><span style={{ ['--c' as string]: '#ff5f57' }}>Hết chỗ</span></div></div>
          <div className="ws09a-cal">
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(d => <b key={d}>{d}</b>)}
            <span className="is-out">30</span>
            {Array.from({ length: 31 }, (_, i) => i + 1).map(d => {
              const s = seats[d], r = s ? s[0] / s[1] : 0;
              return (
                <span key={d} className={`${d === 18 ? 'is-today ' : ''}${d < 18 ? 'is-past' : ''}`}>
                  <small>{d}</small>
                  {s && <i className={r >= 1 ? 'is-full' : r > .8 ? 'is-hot' : ''}><em style={{ width: `${r * 100}%` }} />{s[0]}/{s[1]}</i>}
                </span>
              );
            })}
            {[1, 2, 3].map(d => <span key={`n${d}`} className="is-out">{d}</span>)}
          </div>
        </section>
        <section className="ws09a-card" data-rv="" style={{ ['--d' as string]: '120ms' }}>
          <div className="ws09a-card__h"><h2>Phân công hướng dẫn viên</h2></div>
          <div className="ws09a-gantt">
            <div className="ws09a-gantt__days">{[19, 20, 21, 22, 23, 24, 25, 26, 27, 28].map(d => <span key={d}>{d}</span>)}</div>
            {[['Giàng A Páo', 1, 4, 'Hà Giang', '#ff7a59'], ['Trần Quốc Bảo', 2, 2, 'Hạ Long', '#0f8f8a'], ['Lê Thị Hoài', 4, 3, 'Hội An', '#e8a93a'], ['Lò Văn Thắng', 5, 3, 'Sa Pa', '#7a6cc9'], ['Nguyễn Mỹ Duyên', 7, 4, 'Phú Quốc', '#ff7aa2'], ['Phạm Hải Đăng', 0, 0, 'Nghỉ phép', '#ccc']].map(([n, s, l, t, c], i) => (
              <div key={String(n)} className="ws09a-gantt__row"><span><Av n={String(n)} i={i} />{String(n).split(' ').slice(-2).join(' ')}</span>
                <div>{Number(l) > 0 ? <i style={{ left: `${Number(s) * 10}%`, width: `${Number(l) * 10}%`, background: String(c) }}>{t}</i> : <em>{t}</em>}</div></div>
            ))}
          </div>
          <p className="ws09a-hint"><Ic n="bell" /> 2 booking ngày 23 & 28/12 chưa có hướng dẫn viên.</p>
        </section>
      </div>
      <section className="ws09a-card" data-rv="">
        <div className="ws09a-card__h"><h2>Danh sách booking</h2><label className="ws09a-search ws09a-search--sm"><Ic n="search" /><input placeholder="Mã, tên khách…" aria-label="Tìm booking" /></label></div>
        <div className="ws09a-scroll">
          <table className="ws09a-table">
            <thead><tr><th><input type="checkbox" aria-label="Chọn tất cả" /></th><th>Mã</th><th>Khách hàng</th><th>Tour</th><th>Khởi hành</th><th>Số khách</th><th>Tổng tiền</th><th>Thanh toán</th><th>Hướng dẫn viên</th><th /></tr></thead>
            <tbody>
              {BK.map(([id, n, t, d, q, m, st, k, g], i) => (
                <tr key={id}><td><input type="checkbox" aria-label={`Chọn ${id}`} defaultChecked={i === 2} /></td><td className="ws09a-mono">{id}</td><td><span className="ws09a-who"><Av n={n} i={i} /><b>{n}</b></span></td><td>{t}</td><td>{d}</td><td>{q}</td><td><b>{m}₫</b></td><td><span className={`ws09a-pill ws09a-pill--${k}`}>{st}</span></td><td>{g === 'Chưa phân công' ? <span className="ws09a-pill ws09a-pill--wait">+ Phân công</span> : g}</td><td><Ic n="more" /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="ws09a-tfoot"><span>Hiển thị 1–8 / 326</span><span className="ws09a-pages"><b>1</b><span>2</span><span>3</span><span>…</span><span>41</span></span></div>
      </section>
    </AdminShell>
  );
}

/* ============ Khách hàng ============ */
export function Customers() {
  const rows = [
    ['Phạm Thu Hà', '0912 *** 468', 7, '48.600.000', 'VIP', 'Hà Giang · 20/12', ['Thích trekking', 'Ăn chay']],
    ['Công ty Sao Việt', '028 *** 6868', 4, '212.400.000', 'Doanh nghiệp', 'Hạ Long · 21/12', ['Team building']],
    ['Lê Hoàng Nam', '0987 *** 210', 1, '10.625.000', 'Mới', 'Hội An · 23/12', ['Có trẻ nhỏ']],
    ['Nguyễn Bảo Ngọc', '0903 *** 775', 3, '27.300.000', 'Thân thiết', 'Sa Pa · 24/12', ['Chụp ảnh']],
    ['Trịnh Gia Huy', '0938 *** 129', 2, '31.900.000', 'Thân thiết', 'Phú Quốc · 26/12', ['Gia đình']],
    ['Đặng Quốc Việt', '0976 *** 552', 9, '96.750.000', 'VIP', 'Xuyên Việt · 02/01', ['Khách Nhật', 'Phòng đơn']],
    ['Vũ Ngọc Lan', '0915 *** 801', 2, '14.200.000', 'Thân thiết', 'Hội An · 09/2026', ['Người cao tuổi']]
  ] as const;
  const tier: Record<string, string> = { VIP: 'vip', 'Doanh nghiệp': 'biz', Mới: 'new', 'Thân thiết': 'ok' };
  return (
    <AdminShell page="quan-tri/khach-hang" title="Khách hàng" sub="6.842 hồ sơ · 1.204 khách quay lại năm 2026" actions={<><Btn ic="download" ghost>Nhập Excel</Btn><Btn ic="plus">Thêm khách</Btn></>}>
      <div className="ws09a-segs">
        {[['Khách mới', '412', 'tháng này', '#7cc6b8', [3, 5, 4, 6, 8, 7, 9]], ['Thân thiết', '1.204', 'đi ≥ 2 lần', '#f6c453', [6, 6, 7, 8, 8, 9, 10]], ['VIP', '186', 'chi ≥ 40 triệu', '#ff7a59', [2, 3, 3, 4, 4, 5, 6]], ['Doanh nghiệp', '74', 'đoàn MICE', '#b9a8e0', [4, 3, 5, 4, 6, 6, 7]]].map(([l, n, s, c, v], i) => (
          <div key={String(l)} className="ws09a-segcard" style={{ ['--c' as string]: String(c), color: String(c) }} data-rv="" data-d={i}><p>{l}</p><b>{n}</b><small>{s}</small><Spark v={v as number[]} className="ws09a-kpi__sp" /></div>
        ))}
      </div>
      <div className="ws09a-grid ws09a-grid--21">
        <section className="ws09a-card" data-rv="">
          <div className="ws09a-card__h"><div className="ws09a-seg"><b>Tất cả</b><span>VIP</span><span>Doanh nghiệp</span><span>Sinh nhật tháng 12</span></div><label className="ws09a-search ws09a-search--sm"><Ic n="search" /><input placeholder="Tên, SĐT, email…" aria-label="Tìm khách" /></label></div>
          <div className="ws09a-scroll">
            <table className="ws09a-table">
              <thead><tr><th>Khách hàng</th><th>Liên hệ</th><th>Số chuyến</th><th>Tổng chi</th><th>Hạng</th><th>Chuyến gần nhất</th><th>Ghi chú</th></tr></thead>
              <tbody>{rows.map(([n, p, c, m, t, l, tags], i) => (
                <tr key={n} className={i === 0 ? 'is-sel' : ''}><td><span className="ws09a-who"><Av n={n} i={i} /><b>{n}</b></span></td><td className="ws09a-mono">{p}</td><td>{c}</td><td><b>{m}₫</b></td><td><span className={`ws09a-pill ws09a-pill--${tier[t]}`}>{t}</span></td><td>{l}</td><td>{tags.map(x => <span key={x} className="ws09a-tag">{x}</span>)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </section>
        <section className="ws09a-card ws09a-profile" data-rv="" style={{ ['--d' as string]: '120ms' }}>
          <div className="ws09a-profile__cover"><Scene kind="hagiang" /></div>
          <span className="ws09a-av ws09a-av--xl" style={{ background: '#ff7a59' }}>TH</span>
          <h2>Phạm Thu Hà</h2><p>thuha.pham@gmail.com · Hà Nội</p>
          <div className="ws09a-profile__stats"><span><b>7</b>chuyến</span><span><b>48,6tr</b>đã chi</span><span><b>4.860</b>điểm</span></div>
          <h3>Hành trình cùng Mây Ngàn</h3>
          <ol className="ws09a-trail">
            {[['20/12/2026', 'Hà Giang – Mùa hoa', 'Sắp đi'], ['08/2026', 'Phú Quốc 4N3Đ', '★★★★★'], ['04/2026', 'Sa Pa săn mây', '★★★★★'], ['10/2025', 'Hội An đèn lồng', '★★★★☆'], ['03/2024', 'Hạ Long du thuyền', '★★★★★']].map(([d, t, s]) => <li key={d}><small>{d}</small><b>{t}</b><span>{s}</span></li>)}
          </ol>
          <div className="ws09a-row"><Btn ic="phone" ghost>Gọi</Btn><Btn ic="mail">Gửi ưu đãi</Btn></div>
        </section>
      </div>
    </AdminShell>
  );
}

/* ============ Nội dung ============ */
export function Content() {
  return (
    <AdminShell page="quan-tri/noi-dung" title="Nội dung website" sub="Trang, bài cẩm nang, thư viện ảnh và menu — chỉnh sửa trực tiếp, xem trước trên điện thoại." actions={<><Btn ic="eye" ghost>Xem trước</Btn><Btn ic="check">Xuất bản</Btn></>}>
      <div className="ws09a-cms">
        <aside className="ws09a-card ws09a-tree" data-rv="">
          <div className="ws09a-seg"><b>Trang</b><span>Bài viết</span><span>Tour</span></div>
          <ul>
            {[['Trang chủ', 'Đã xuất bản'], ['Về chúng tôi', 'Đã xuất bản'], ['Tour', 'Đã xuất bản'], ['Cẩm nang', 'Đã xuất bản'], ['Hà Giang mùa đông…', 'Bản nháp'], ['Liên hệ', 'Đã xuất bản'], ['Ưu đãi Tết 2027', 'Hẹn giờ 20/12']].map(([t, s], i) => <li key={t} className={i === 4 ? 'is-on' : ''}><Ic n={i === 4 ? 'edit' : 'img'} /><span><b>{t}</b><small>{s}</small></span></li>)}
          </ul>
          <h3>Menu chính</h3>
          <ul className="ws09a-menu">{['Trang chủ', 'Về chúng tôi', 'Tour', '— Miền Bắc', '— Miền Trung', 'Cẩm nang', 'Liên hệ'].map(m => <li key={m}><Ic n="menu" />{m}</li>)}</ul>
        </aside>
        <section className="ws09a-card ws09a-editor" data-rv="" style={{ ['--d' as string]: '100ms' }}>
          <div className="ws09a-toolbar">
            {['bold', 'italic', 'link', 'list', 'quote', 'img'].map(i => <button key={i} type="button" aria-label={i}><Ic n={i} /></button>)}
            <select defaultValue="h2" aria-label="Kiểu chữ"><option value="h2">Tiêu đề 2</option><option>Đoạn văn</option></select>
            <span className="ws09a-saved"><Ic n="check" /> Đã lưu 09:42</span>
          </div>
          <div className="ws09a-doc">
            <p className="ws09a-doc__cat">Cẩm nang · Kinh nghiệm</p>
            <h2 contentEditable suppressContentEditableWarning>Hà Giang mùa đông: khi hoa cải vàng và sương muối gặp nhau</h2>
            <div className="ws09a-block ws09a-block--img"><Scene kind="hagiang" /><span>Ảnh bìa · 1600×900 · <u>Thay ảnh</u></span></div>
            <p contentEditable suppressContentEditableWarning>Tháng 12 là lúc cao nguyên đá đổi màu. Chúng tôi đi lại cung Quản Bạ – Đồng Văn – Mèo Vạc để ghi lại những điểm ngắm hoa cải đẹp nhất…</p>
            <div className="ws09a-block ws09a-block--tour"><span className="ws09a-thumb"><Scene kind="hagiang" /></span><div><small>Khối tour nhúng</small><b>Hà Giang – Mùa hoa tam giác mạch</b><p>4N3Đ · 5.490.000₫ · còn 4 chỗ</p></div><span className="ws09a-pill ws09a-pill--ok">Tự cập nhật giá</span></div>
            <blockquote className="ws09a-block ws09a-block--quote">“Đến Hà Giang vào mùa đông, hãy dậy sớm — sương muối chỉ ở lại đến 8 giờ.”</blockquote>
            <button className="ws09a-addblock" type="button"><Ic n="plus" /> Thêm khối: đoạn văn, ảnh, tour, bản đồ, câu hỏi…</button>
          </div>
        </section>
        <aside className="ws09a-cms__side" data-rv="" style={{ ['--d' as string]: '200ms' }}>
          <section className="ws09a-card">
            <h3>Xuất bản</h3>
            <dl className="ws09a-dl"><dt>Trạng thái</dt><dd><span className="ws09a-pill ws09a-pill--wait">Bản nháp</span></dd><dt>Tác giả</dt><dd>Giàng A Páo</dd><dt>Hẹn giờ</dt><dd>20/12/2026 · 08:00</dd></dl>
            <h3>SEO</h3>
            <div className="ws09a-seo"><small>mayngan.vn › cam-nang › ha-giang-mua-dong</small><b>Hà Giang mùa đông: hoa cải vàng & sương muối</b><p>Lịch chợ phiên, điểm ngắm hoa cải và mẹo giữ ấm khi đi Hà Giang tháng 12…</p></div>
            <p className="ws09a-score"><i><span style={{ width: '82%' }} /></i> Điểm SEO 82/100</p>
          </section>
          <section className="ws09a-card ws09a-phone">
            <h3>Xem trên điện thoại</h3>
            <div className="ws09a-phone__frame"><Scene kind="hagiang" /><b>Hà Giang mùa đông</b><i /><i /><i /></div>
          </section>
        </aside>
      </div>
      <section className="ws09a-card" data-rv="">
        <div className="ws09a-card__h"><h2>Thư viện ảnh</h2><span className="ws09a-muted">248 tệp · 1,8 GB / 10 GB</span><Btn ic="plus" ghost>Tải lên</Btn></div>
        <div className="ws09a-media">
          {(['hagiang', 'halong', 'hoian', 'sapa', 'bien', 'mientay', 'halong', 'hoian'] as const).map((k, i) => <figure key={i} className={i === 1 ? 'is-sel' : ''}><Scene kind={k} /><figcaption>{['ma-pi-leng', 'lan-ha-bay', 'pho-hoi', 'fansipan', 'sao-beach', 'cai-rang', 'du-thuyen', 'den-long'][i]}.webp</figcaption></figure>)}
        </div>
      </section>
    </AdminShell>
  );
}

/* ============ Cài đặt ============ */
export function Settings() {
  const Tg = ({ on }: { on?: boolean }) => <span className={`ws09a-toggle${on ? ' is-on' : ''}`} role="switch" aria-checked={!!on} />;
  return (
    <AdminShell page="quan-tri/cai-dat" title="Cài đặt" sub="Thương hiệu, người dùng, cổng thanh toán và thông báo." actions={<Btn ic="check">Lưu thay đổi</Btn>}>
      <div className="ws09a-tabs">{['Thương hiệu', 'Người dùng & quyền', 'Tích hợp', 'Thông báo', 'Thanh toán', 'Tên miền'].map((t, i) => <span key={t} className={i === 0 ? 'is-on' : ''}>{t}</span>)}</div>
      <div className="ws09a-grid ws09a-grid--2">
        <section className="ws09a-card" data-rv="">
          <h2>Nhận diện thương hiệu</h2>
          <div className="ws09a-brandrow"><span className="ws09a-logobox"><Logo /></span><div><b>Logo chính</b><small>SVG · nền trong suốt</small><div className="ws09a-row"><Btn ic="img" ghost>Thay logo</Btn></div></div></div>
          <label className="ws09a-field"><span>Tên doanh nghiệp</span><input defaultValue="Công ty TNHH Lữ hành Mây Ngàn" /></label>
          <label className="ws09a-field"><span>Khẩu hiệu</span><input defaultValue="Đi để thấy mây chạm vào núi" /></label>
          <p className="ws09a-label">Bảng màu</p>
          <div className="ws09a-swatches">{[['#0f3b46', 'Mực núi'], ['#ff7a59', 'San hô'], ['#f6c453', 'Nắng'], ['#b9a8e0', 'Oải hương'], ['#fbf4ea', 'Giấy']].map(([c, n], i) => <span key={c} className={i === 1 ? 'is-on' : ''}><i style={{ background: c }} /><b>{n}</b><small>{c}</small></span>)}</div>
          <p className="ws09a-label">Phông chữ</p>
          <div className="ws09a-fonts"><span className="is-on"><b style={{ fontFamily: 'var(--f-fraunces)' }}>Aa</b>Fraunces</span><span><b style={{ fontFamily: 'var(--f-playfair)' }}>Aa</b>Playfair</span><span><b style={{ fontFamily: 'var(--f-lora)' }}>Aa</b>Lora</span></div>
        </section>
        <section className="ws09a-card" data-rv="" style={{ ['--d' as string]: '100ms' }}>
          <div className="ws09a-card__h"><h2>Người dùng & phân quyền</h2><Btn ic="plus" ghost>Mời</Btn></div>
          <ul className="ws09a-users">
            {[['Lan Anh Nguyễn', 'Trưởng điều hành', 'Quản trị'], ['Hải Đăng Nguyễn', 'Giám đốc', 'Chủ sở hữu'], ['Minh Thư Trần', 'Kinh doanh', 'Booking'], ['A Páo Giàng', 'Hướng dẫn viên', 'Chỉ xem lịch'], ['Thanh Hương Lê', 'Marketing', 'Nội dung']].map(([n, r, q], i) => (
              <li key={n}><Av n={n} i={i} /><span><b>{n}</b><small>{r}</small></span><select defaultValue={q} aria-label={`Quyền của ${n}`}><option>{q}</option><option>Quản trị</option><option>Chỉ xem</option></select></li>
            ))}
          </ul>
        </section>
        <section className="ws09a-card" data-rv="">
          <h2>Tích hợp</h2>
          <ul className="ws09a-integr">
            {[['Zalo OA', 'Gửi xác nhận booking & nhắc lịch', '#0068ff', true], ['VNPay', 'Thanh toán thẻ nội địa, QR', '#e2231a', true], ['MoMo', 'Ví điện tử', '#a50064', true], ['Google Analytics 4', 'Đo lường truy cập', '#f9ab00', true], ['Google Sheets', 'Đồng bộ danh sách đoàn', '#0f9d58', false], ['Mailchimp', 'Thư mùa hằng tháng', '#ffe01b', false]].map(([n, d, c, on]) => (
              <li key={String(n)}><span className="ws09a-ilogo" style={{ background: String(c) }}>{String(n)[0]}</span><span><b>{n}</b><small>{d}</small></span><Tg on={!!on} /></li>
            ))}
          </ul>
        </section>
        <section className="ws09a-card" data-rv="" style={{ ['--d' as string]: '100ms' }}>
          <h2>Thông báo</h2>
          <table className="ws09a-notif"><thead><tr><th>Sự kiện</th><th>Email</th><th>Zalo</th><th>Ứng dụng</th></tr></thead>
            <tbody>{[['Booking mới', 1, 1, 1], ['Khách thanh toán', 1, 0, 1], ['Đoàn gần đầy (> 90%)', 0, 1, 1], ['Đánh giá dưới 4 sao', 1, 1, 1], ['Báo cáo tuần', 1, 0, 0]].map(([e, a, b, c]) => <tr key={String(e)}><td>{e}</td><td><Tg on={!!a} /></td><td><Tg on={!!b} /></td><td><Tg on={!!c} /></td></tr>)}</tbody>
          </table>
          <div className="ws09a-quiet"><Ic n="clock" /><span><b>Giờ yên lặng</b><small>22:00 – 6:30 · trừ sự cố khẩn cấp của đoàn</small></span><Tg on /></div>
        </section>
      </div>
      <section className="ws09a-card ws09a-usage" data-rv="">
        <h2>Dung lượng & gói dịch vụ</h2>
        <div className="ws09a-usage__row">
          <Bars v={[42, 55, 48, 61, 70, 66, 82]} colors={['#7cc6b8', '#0f8f8a']} labels={['T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12']} className="ws09a-bars" />
          <div><p>Gói <b>Doanh nghiệp</b> · gia hạn 01/03/2027</p><p>Lượt truy cập tháng 12: <b>82.400</b></p><p>Email đã gửi: <b>12.860 / 50.000</b></p></div>
        </div>
      </section>
    </AdminShell>
  );
}
