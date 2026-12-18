/** Trang quản trị "Hiên Mây Studio OS" — tổng quan, dự án & báo giá, khách hàng, nội dung, cài đặt (tĩnh). */
import Link from 'next/link';
import { DemoFx } from '../../fx';
import { Chair, Pendant, Room, Swatch, Vase } from './art';
import { Area, Bars, Donut, Spark } from './charts';

const A = '/demo/web-noi-that/quan-tri/';
const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });

const ICONS: Record<string, string> = {
  home: 'M3 11 12 4l9 7v9h-6v-6H9v6H3z',
  proj: 'M4 20V9l8-5 8 5v11M9 20v-6h6v6',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9c0-4 3-6 7-6s7 2 7 6',
  doc: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .2-1.5-1.5L16.7 4l-3-1-1 2h-1.4l-1-2-3 1 .2 2.7L6 8.2 4 8 3 11l2 1v1.4L3 14l1 3 2-.2 1.5 1.5L7.3 21l3 1 1-2h1.4l1 2 3-1-.2-2.7 1.5-1.5 2 .2 1-3-2-1z',
  web: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
};
const Ic = ({ n }: { n: string }) => <svg className="ws08-ic" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[n]} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" /></svg>;

const MENU = [['', 'Tổng quan', 'home'], ['don', 'Dự án & báo giá', 'proj'], ['khach-hang', 'Khách hàng', 'user'], ['noi-dung', 'Nội dung', 'doc'], ['cai-dat', 'Cài đặt', 'gear']] as const;

function Av({ n, c }: { n: string; c?: string }) {
  const parts = n.split(' '), ini = (parts[parts.length - 2]?.[0] ?? '') + parts[parts.length - 1][0];
  const cols = ['#c8714f', '#8f9e86', '#2f3b4c', '#d39a5e', '#a77c9b', '#5c7a70'];
  return <span className="ws08-av" style={{ background: c ?? cols[n.length % cols.length] }}>{ini}</span>;
}
const Pill = ({ t, k }: { t: string; k: 'ok' | 'warn' | 'info' | 'mute' | 'hot' }) => <span className={`ws08-pill ws08-pill--${k}`}>{t}</span>;

function Shell({ page, title, sub, actions, children }: { page: string; title: string; sub: string; actions?: React.ReactNode; children: React.ReactNode }) {
  const cur = page.replace(/^quan-tri\/?/, '');
  return (
    <main className="ws08 ws08-adm">
      <DemoFx />
      <aside className="ws08-side">
        <Link href={A} className="ws08-side__logo"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 36 V18 a12 12 0 0 1 24 0 V36" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="M14 36 V20 a6 6 0 0 1 12 0 V36" fill="#c8714f" /></svg><span><b>Hiên Mây</b><i>Studio OS</i></span></Link>
        <nav aria-label="Quản trị">
          <p className="ws08-side__lb">Không gian làm việc</p>
          {MENU.map(([p, l, ic]) => <Link key={p} href={A + (p ? p + '/' : '')} aria-current={p === cur ? 'page' : undefined}><Ic n={ic} /><span>{l}</span>{p === 'don' && <em>9</em>}</Link>)}
          <Link href="/demo/web-noi-that/" className="ws08-side__site"><Ic n="web" /><span>Xem website</span></Link>
        </nav>
        <div className="ws08-side__card"><Vase className="ws08-side__vase" c="#e6c9a8" /><b>Mùa cao điểm Tết</b><p>23 công trình cần bàn giao trước 25/01/2027.</p></div>
      </aside>
      <div className="ws08-main">
        <header className="ws08-top">
          <label className="ws08-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" /></svg><input placeholder="Tìm dự án, khách hàng, báo giá…" aria-label="Tìm kiếm" /><kbd>Ctrl K</kbd></label>
          <span className="ws08-top__date">Thứ 6, 18/12/2026</span>
          <button type="button" className="ws08-top__bell" aria-label="Thông báo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg><i>4</i></button>
          <div className="ws08-top__me"><Av n="Trần Minh Khang" c="#2f3b4c" /><span><b>Minh Khang</b><small>Kiến trúc sư trưởng</small></span></div>
        </header>
        <div className="ws08-page">
          <div className="ws08-ptitle"><div><h1>{title}</h1><p>{sub}</p></div>{actions && <div className="ws08-ptitle__a">{actions}</div>}</div>
          {children}
        </div>
      </div>
    </main>
  );
}

const MONTHS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];

function Dashboard({ page }: { page: string }) {
  const kpis = [
    ['Giá trị hợp đồng tháng 12', '4,82 tỷ', '+18,4%', [2.1, 2.6, 2.4, 3.1, 2.9, 3.6, 3.4, 4.1, 3.8, 4.4, 4.2, 4.8], '#c8714f'],
    ['Công trình đang thi công', '14', '+3', [8, 9, 9, 10, 11, 10, 12, 12, 13, 12, 13, 14], '#2f3b4c'],
    ['Báo giá chờ duyệt', '9', '2,9 tỷ', [4, 6, 5, 7, 6, 8, 7, 6, 9, 8, 7, 9], '#d39a5e'],
    ['Khách tiềm năng mới', '63', '+22%', [30, 34, 31, 40, 38, 45, 42, 48, 51, 49, 57, 63], '#8f9e86'],
  ] as const;
  return (
    <Shell page={page} title="Chào buổi sáng, Khang ☁" sub="Hôm nay có 3 buổi khảo sát, 2 nghiệm thu và 5 báo giá cần phản hồi." actions={<><button type="button" className="ws08-abtn ws08-abtn--ghost">Xuất báo cáo</button><Link href={A + 'don/'} className="ws08-abtn">+ Dự án mới</Link></>}>
      <div className="ws08-kpis">
        {kpis.map(([l, v, ch, data, c], i) => (
          <article key={l} className="ws08-kpi" data-rv style={d(i * 80)}>
            <p>{l}</p><b>{v}</b><span className="ws08-kpi__ch" style={{ color: c }}>{ch} <small>so với tháng 11</small></span>
            <Spark data={[...data]} color={c} id={`k${i}`} />
          </article>
        ))}
      </div>
      <div className="ws08-row ws08-row--21">
        <section className="ws08-panel" data-rv>
          <div className="ws08-panel__h"><div><h2>Doanh thu ký hợp đồng 2026</h2><p>Đơn vị: triệu đồng · tổng 41,6 tỷ</p></div><div className="ws08-legend"><span><i style={{ background: '#c8714f' }} />Thực tế</span><span><i style={{ background: '#8f9e86' }} />Kế hoạch</span></div></div>
          <Area a={[2100, 2600, 2400, 3100, 2900, 3600, 3400, 4100, 3800, 4400, 4200, 4820]} b={[2500, 2500, 2800, 2800, 3000, 3200, 3400, 3500, 3600, 3800, 4000, 4300]} labels={MONTHS} />
        </section>
        <section className="ws08-panel" data-rv style={d(100)}>
          <div className="ws08-panel__h"><div><h2>Phong cách được chọn</h2><p>62 hợp đồng năm 2026</p></div></div>
          <div className="ws08-donutw"><Donut parts={[{ v: 34, c: '#c8714f' }, { v: 24, c: '#8f9e86' }, { v: 18, c: '#2f3b4c' }, { v: 14, c: '#d39a5e' }, { v: 10, c: '#d9cbb8' }]} /><div className="ws08-donutw__c"><b>62</b><span>hợp đồng</span></div></div>
          <ul className="ws08-lg">{[['Japandi', '34%', '#c8714f'], ['Tối giản', '24%', '#8f9e86'], ['Hiện đại ấm', '18%', '#2f3b4c'], ['Indochine', '14%', '#d39a5e'], ['Khác', '10%', '#d9cbb8']].map(([n, p, c]) => <li key={n}><i style={{ background: c }} />{n}<b>{p}</b></li>)}</ul>
        </section>
      </div>
      <div className="ws08-row ws08-row--3">
        <section className="ws08-panel" data-rv>
          <div className="ws08-panel__h"><div><h2>Lịch hôm nay</h2><p>18/12/2026</p></div></div>
          <ul className="ws08-agenda">
            {[['08:30', 'Khảo sát căn hộ Vinhomes Grand Park', 'Nguyễn Thu Trang', '#c8714f'], ['10:00', 'Nghiệm thu bếp — Penthouse Hoàng Hôn', 'Đội thi công 2', '#2f3b4c'], ['14:00', 'Chọn vật liệu tại showroom', 'Anh Đỗ Gia Bảo', '#8f9e86'], ['16:30', 'Trình phương án 3D — Nhà phố Hoa Sứ', 'Chị Hồ Mỹ Linh', '#d39a5e']].map(([t, x, w, c]) => (
              <li key={t} style={{ ['--c' as string]: c }}><time>{t}</time><div><b>{x}</b><span>{w}</span></div></li>
            ))}
          </ul>
        </section>
        <section className="ws08-panel" data-rv style={d(100)}>
          <div className="ws08-panel__h"><div><h2>Khách mới theo kênh</h2><p>8 tuần gần nhất</p></div></div>
          <Bars data={[18, 22, 19, 27, 24, 31, 29, 36]} labels={['T44', 'T45', 'T46', 'T47', 'T48', 'T49', 'T50', 'T51']} />
          <div className="ws08-chan">{[['Website', '42%'], ['Zalo', '27%'], ['Giới thiệu', '19%'], ['Instagram', '12%']].map(([k, v]) => <span key={k}><b>{v}</b>{k}</span>)}</div>
        </section>
        <section className="ws08-panel ws08-mood" data-rv style={d(200)}>
          <div className="ws08-mood__img"><Room v={1} /></div>
          <div className="ws08-mood__b"><span className="ws08-pill ws08-pill--info">Sắp bàn giao</span><h3>Căn hộ Mây Trắng</h3><p>Thảo Điền · 98 m² · Japandi</p><div className="ws08-prog"><i style={{ width: '92%' }} /></div><small>92% · bàn giao 22/12/2026</small></div>
        </section>
      </div>
      <section className="ws08-panel" data-rv>
        <div className="ws08-panel__h"><div><h2>Dự án đang chạy</h2><p>Cập nhật 5 phút trước</p></div><Link href={A + 'don/'} className="ws08-alink">Xem tất cả →</Link></div>
        <div className="ws08-tbl"><table>
          <thead><tr><th>Dự án</th><th>Gia chủ</th><th>Giai đoạn</th><th>Tiến độ</th><th>Giá trị</th><th>Phụ trách</th></tr></thead>
          <tbody>
            {[['Penthouse Hoàng Hôn', 'Đỗ Gia Bảo', 'Thi công', 'warn', 68, '2,35 tỷ', 'Hải Đăng'], ['Nhà phố Hoa Sứ', 'Hồ Mỹ Linh', 'Thiết kế 3D', 'info', 40, '1,12 tỷ', 'Bảo Ngọc'], ['Căn hộ Mây Trắng', 'Phan Ngọc Diệp', 'Bàn giao', 'ok', 92, '860 tr', 'Thu Hà'], ['Villa Sương Sớm', 'Lâm Quốc Tuấn', 'Báo giá', 'hot', 15, '3,80 tỷ', 'Minh Khang'], ['Studio Gió Bấc', 'Vũ Khánh An', 'Thi công', 'warn', 54, '540 tr', 'Hải Đăng']].map(([n, c, s, k, p, v, w]) => (
              <tr key={n as string}><td><b>{n}</b></td><td><span className="ws08-who"><Av n={c as string} />{c}</span></td><td><Pill t={s as string} k={k as 'ok'} /></td><td><div className="ws08-prog ws08-prog--sm"><i style={{ width: `${p}%` }} /></div><small>{p}%</small></td><td>{v}</td><td>{w}</td></tr>
            ))}
          </tbody>
        </table></div>
      </section>
    </Shell>
  );
}

const WEEKS = ['30/11', '07/12', '14/12', '21/12', '28/12', '04/01', '11/01', '18/01', '25/01', '01/02'];

function Orders({ page }: { page: string }) {
  const cols = [
    ['Khảo sát', '#9a8f82', [['Căn hộ Grand Park', 'Nguyễn Thu Trang', '85 m²', '~900 tr'], ['Nhà phố Thủ Đức', 'Trịnh Văn Nam', '160 m²', '~1,6 tỷ']]],
    ['Thiết kế', '#8f9e86', [['Nhà phố Hoa Sứ', 'Hồ Mỹ Linh', '240 m²', '1,12 tỷ'], ['Quán trà Mộc', 'Đinh Hải Yến', '90 m²', '480 tr']]],
    ['Báo giá', '#d39a5e', [['Villa Sương Sớm', 'Lâm Quốc Tuấn', '520 m²', '3,80 tỷ'], ['Căn hộ Sky 89', 'Mai Anh Thư', '110 m²', '1,05 tỷ']]],
    ['Thi công', '#c8714f', [['Penthouse Hoàng Hôn', 'Đỗ Gia Bảo', '310 m²', '2,35 tỷ'], ['Studio Gió Bấc', 'Vũ Khánh An', '48 m²', '540 tr']]],
    ['Bàn giao', '#2f3b4c', [['Căn hộ Mây Trắng', 'Phan Ngọc Diệp', '98 m²', '860 tr']]],
  ] as const;
  const gantt = [
    ['Penthouse Hoàng Hôn', [[0, 2, 'Phá dỡ', '#9a8f82'], [2, 5, 'Mộc & đá', '#c8714f'], [5, 7, 'Hoàn thiện', '#2f3b4c']]],
    ['Nhà phố Hoa Sứ', [[0, 3, 'Thiết kế 3D', '#8f9e86'], [3, 4, 'Báo giá', '#d39a5e'], [4, 9, 'Thi công', '#c8714f']]],
    ['Căn hộ Mây Trắng', [[0, 3, 'Hoàn thiện', '#2f3b4c'], [3, 4, 'Bàn giao', '#5c7a70']]],
    ['Villa Sương Sớm', [[1, 3, 'Báo giá', '#d39a5e'], [3, 10, 'Thi công dự kiến', '#c8714f']]],
    ['Studio Gió Bấc', [[0, 1, 'Điện nước', '#9a8f82'], [1, 4, 'Mộc', '#c8714f'], [4, 5, 'Styling', '#a77c9b']]],
    ['Quán trà Mộc', [[2, 5, 'Thiết kế', '#8f9e86'], [5, 6, 'Báo giá', '#d39a5e']]],
  ] as const;
  const quote = [
    ['Phòng khách', 'Sofa module vải lanh 3,2 m', 'bộ', 1, 68000000],
    ['Phòng khách', 'Kệ tivi gỗ sồi âm tường', 'md', 4.2, 6800000],
    ['Bếp', 'Tủ bếp trên + dưới, cánh sơn PU', 'md', 7.5, 9200000],
    ['Bếp', 'Mặt đá travertine Ý', 'm²', 4.8, 7400000],
    ['Phòng ngủ', 'Giường bọc nệm đầu cao 1m8', 'bộ', 2, 32500000],
    ['Toàn nhà', 'Hệ đèn âm trần & đèn hắt', 'gói', 1, 54000000],
    ['Toàn nhà', 'Styling: tranh, gốm, cây, rèm', 'gói', 1, 85000000],
  ] as const;
  const vnd = (n: number) => n.toLocaleString('vi-VN') + 'đ';
  const sub = quote.reduce((s, q) => s + q[3] * q[4], 0), vat = Math.round(sub * 0.08);
  const today = 2.6;
  return (
    <Shell page={page} title="Dự án & báo giá" sub="9 dự án đang mở · 2,9 tỷ báo giá chờ khách duyệt" actions={<><button type="button" className="ws08-abtn ws08-abtn--ghost">Bộ lọc</button><button type="button" className="ws08-abtn">+ Tạo báo giá</button></>}>
      <div className="ws08-tabs" role="tablist"><button type="button" className="is-on">Pipeline</button><button type="button">Tiến độ (Gantt)</button><button type="button">Báo giá</button><button type="button">Đã lưu trữ</button></div>
      <div className="ws08-kanban">
        {cols.map(([t, c, items], ci) => (
          <section key={t} className="ws08-kcol" style={{ ['--c' as string]: c }} data-rv>
            <h3><i />{t}<span>{items.length}</span></h3>
            {items.map(([n, w, a, v], i) => (
              <article key={n} className="ws08-kcard" data-rv style={d(ci * 80 + i * 60)}>
                <b>{n}</b><span className="ws08-who"><Av n={w} />{w}</span>
                <div className="ws08-kcard__f"><small>{a}</small><strong>{v}</strong></div>
              </article>
            ))}
            <button type="button" className="ws08-kadd">+ Thêm thẻ</button>
          </section>
        ))}
      </div>
      <section className="ws08-panel" data-rv>
        <div className="ws08-panel__h"><div><h2>Tiến độ thi công</h2><p>Tuần 30/11/2026 – 07/02/2027</p></div><div className="ws08-seg"><button type="button">Ngày</button><button type="button" className="is-on">Tuần</button><button type="button">Tháng</button></div></div>
        <div className="ws08-gantt-w"><div className="ws08-gantt" style={{ ['--n' as string]: WEEKS.length }}>
          <div className="ws08-gantt__h"><span />{WEEKS.map(w => <span key={w}>{w}</span>)}</div>
          {gantt.map(([n, bars]) => (
            <div key={n} className="ws08-gantt__r"><b>{n}</b><div className="ws08-gantt__t">
              {bars.map(([s, e, l, c]) => <i key={l + s} style={{ left: `${(s / WEEKS.length) * 100}%`, width: `${((e - s) / WEEKS.length) * 100}%`, background: c }}>{l}</i>)}
            </div></div>
          ))}
          <div className="ws08-gantt__now" style={{ left: `calc(170px + (100% - 170px) * ${today / WEEKS.length})` }}><span>Hôm nay</span></div>
        </div></div>
      </section>
      <div className="ws08-row ws08-row--21">
        <section className="ws08-panel" data-rv>
          <div className="ws08-panel__h"><div><h2>Báo giá BG-2026-118 · Nhà phố Hoa Sứ</h2><p>Bản nháp lần 2 · cập nhật 17/12/2026</p></div><Pill t="Chờ khách duyệt" k="warn" /></div>
          <div className="ws08-tbl"><table className="ws08-quote">
            <thead><tr><th>Khu vực</th><th>Hạng mục</th><th>ĐVT</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead>
            <tbody>
              {quote.map(([z, n, u, q, p]) => <tr key={n}><td><span className="ws08-zone">{z}</span></td><td>{n}</td><td>{u}</td><td><span className="ws08-cell">{q.toLocaleString('vi-VN')}</span></td><td><span className="ws08-cell">{vnd(p)}</span></td><td><b>{vnd(Math.round(q * p))}</b></td></tr>)}
              <tr className="ws08-quote__add"><td colSpan={6}>+ Thêm hạng mục từ thư viện vật liệu</td></tr>
            </tbody>
          </table></div>
        </section>
        <aside className="ws08-panel ws08-qsum" data-rv style={d(100)}>
          <h2>Tổng báo giá</h2>
          <dl>
            <div><dt>Tạm tính</dt><dd>{vnd(sub)}</dd></div>
            <div><dt>Chiết khấu thiết kế (50%)</dt><dd>−42.000.000đ</dd></div>
            <div><dt>VAT 8%</dt><dd>{vnd(vat)}</dd></div>
            <div className="ws08-qsum__t"><dt>Tổng cộng</dt><dd>{vnd(sub - 42000000 + vat)}</dd></div>
          </dl>
          <div className="ws08-qsum__pay"><p>Tiến độ thanh toán</p><div className="ws08-stack"><i style={{ width: '30%', background: '#c8714f' }}>30%</i><i style={{ width: '40%', background: '#d39a5e' }}>40%</i><i style={{ width: '25%', background: '#8f9e86' }}>25%</i><i style={{ width: '5%', background: '#2f3b4c' }} /></div><small>Ký HĐ · Thi công thô · Hoàn thiện · Bảo hành</small></div>
          <div className="ws08-qsum__sw">{(['go', 'da', 'vai', 'dong'] as const).map(k => <Swatch key={k} kind={k} />)}</div>
          <button type="button" className="ws08-abtn ws08-abtn--full">Gửi báo giá qua Zalo</button>
          <button type="button" className="ws08-abtn ws08-abtn--ghost ws08-abtn--full">Xuất PDF</button>
        </aside>
      </div>
    </Shell>
  );
}

function Customers({ page }: { page: string }) {
  const rows = [
    ['Nguyễn Thu Trang', '0909 314 728', 'Căn hộ Grand Park', '900 triệu', 'Khảo sát', 'info', 'Website', '18/12'],
    ['Hồ Mỹ Linh', '0938 552 106', 'Nhà phố Hoa Sứ', '1,12 tỷ', 'Thiết kế', 'info', 'Giới thiệu', '17/12'],
    ['Lâm Quốc Tuấn', '0903 778 412', 'Villa Sương Sớm', '3,80 tỷ', 'Báo giá', 'hot', 'Instagram', '16/12'],
    ['Đỗ Gia Bảo', '0918 220 937', 'Penthouse Hoàng Hôn', '2,35 tỷ', 'Thi công', 'warn', 'Zalo', '15/12'],
    ['Phan Ngọc Diệp', '0977 641 205', 'Căn hộ Mây Trắng', '860 triệu', 'Bàn giao', 'ok', 'Website', '14/12'],
    ['Vũ Khánh An', '0965 109 384', 'Studio Gió Bấc', '540 triệu', 'Thi công', 'warn', 'Zalo', '12/12'],
    ['Mai Anh Thư', '0932 845 670', 'Căn hộ Sky 89', '1,05 tỷ', 'Báo giá', 'hot', 'Website', '10/12'],
    ['Trịnh Văn Nam', '0986 402 113', 'Nhà phố Thủ Đức', '1,6 tỷ', 'Mới', 'mute', 'Facebook', '09/12'],
  ] as const;
  return (
    <Shell page={page} title="Khách hàng" sub="1.284 gia chủ · 63 khách mới tháng này" actions={<><button type="button" className="ws08-abtn ws08-abtn--ghost">Nhập Excel</button><button type="button" className="ws08-abtn">+ Thêm khách</button></>}>
      <div className="ws08-kpis ws08-kpis--mini">
        {[['Tổng khách', '1.284'], ['Đang có dự án', '38'], ['Tỷ lệ chốt', '31%'], ['Hài lòng', '4,9/5']].map(([l, v], i) => <article key={l} className="ws08-kpi" data-rv style={d(i * 60)}><p>{l}</p><b>{v}</b></article>)}
      </div>
      <div className="ws08-row ws08-row--21">
        <section className="ws08-panel" data-rv>
          <div className="ws08-panel__h ws08-panel__h--wrap"><div className="ws08-seg"><button type="button" className="is-on">Tất cả</button><button type="button">Tiềm năng</button><button type="button">Đang làm</button><button type="button">Đã bàn giao</button></div><div className="ws08-fchips"><span>Nguồn: Tất cả ▾</span><span>Ngân sách ▾</span></div></div>
          <div className="ws08-tbl"><table>
            <thead><tr><th>Khách hàng</th><th>Công trình</th><th>Ngân sách</th><th>Trạng thái</th><th>Nguồn</th><th>Liên hệ gần nhất</th></tr></thead>
            <tbody>{rows.map(([n, ph, p, b, s, k, src, dt], i) => (
              <tr key={n} className={i === 2 ? 'is-sel' : ''}><td><span className="ws08-who"><Av n={n} /><span><b>{n}</b><small>{ph}</small></span></span></td><td>{p}</td><td>{b}</td><td><Pill t={s} k={k} /></td><td>{src}</td><td>{dt}/2026</td></tr>
            ))}</tbody>
          </table></div>
          <div className="ws08-pager"><span>Hiển thị 1–8 / 1.284</span><div><button type="button">‹</button><button type="button" className="is-on">1</button><button type="button">2</button><button type="button">3</button><button type="button">›</button></div></div>
        </section>
        <aside className="ws08-panel ws08-prof" data-rv style={d(100)}>
          <div className="ws08-prof__hd"><Av n="Lâm Quốc Tuấn" c="#c8714f" /><div><h2>Lâm Quốc Tuấn</h2><p>Villa Sương Sớm · Đà Lạt</p></div></div>
          <div className="ws08-prof__tags"><Pill t="VIP" k="hot" /><Pill t="Wabi-sabi" k="mute" /><Pill t="Có 2 con nhỏ" k="mute" /></div>
          <dl className="ws08-prof__dl"><div><dt>Ngân sách</dt><dd>3,8 tỷ</dd></div><div><dt>Diện tích</dt><dd>520 m²</dd></div><div><dt>Dự kiến khởi công</dt><dd>05/01/2027</dd></div></dl>
          <h3>Moodboard đã chọn</h3>
          <div className="ws08-prof__mood"><Swatch kind="go" /><Swatch kind="da" /><Swatch kind="may" /><div className="ws08-prof__room"><Room v={4} /></div></div>
          <h3>Hoạt động</h3>
          <ol className="ws08-act">
            <li><b>Gửi báo giá BG-2026-121</b><span>16/12 · Minh Khang</span></li>
            <li><b>Trình phương án 3D lần 2</b><span>10/12 · Bảo Ngọc</span></li>
            <li><b>Khảo sát hiện trạng tại Đà Lạt</b><span>28/11 · Minh Khang</span></li>
            <li><b>Liên hệ qua Instagram</b><span>20/11 · tự động</span></li>
          </ol>
          <div className="ws08-prof__btns"><button type="button" className="ws08-abtn">Gọi điện</button><button type="button" className="ws08-abtn ws08-abtn--ghost">Nhắn Zalo</button></div>
        </aside>
      </div>
    </Shell>
  );
}

function Content({ page }: { page: string }) {
  return (
    <Shell page={page} title="Nội dung" sub="Bài viết, trang và thư viện hình ảnh của website" actions={<><button type="button" className="ws08-abtn ws08-abtn--ghost">Xem trước</button><button type="button" className="ws08-abtn">Xuất bản</button></>}>
      <div className="ws08-cms">
        <aside className="ws08-panel ws08-cms__list" data-rv>
          <div className="ws08-seg"><button type="button" className="is-on">Bài viết</button><button type="button">Trang</button><button type="button">Công trình</button></div>
          {[['Sống chậm trong 70 m²…', 'Đang sửa', 'warn'], ['Màu đất nung trở lại…', 'Đã đăng', 'ok'], ['Căn hộ 50 m² vẫn có góc đọc sách…', 'Đã đăng', 'ok'], ['Travertine hay đá mài…', 'Hẹn giờ 20/12', 'info'], ['Đón Tết 2027: sắp lại phòng khách', 'Nháp', 'mute'], ['Ba lớp ánh sáng phòng ngủ', 'Đã đăng', 'ok']].map(([t, s, k], i) => (
            <div key={t} className={`ws08-cms__it ${i === 0 ? 'is-on' : ''}`}><b>{t}</b><Pill t={s} k={k as 'ok'} /></div>
          ))}
        </aside>
        <section className="ws08-panel ws08-ed" data-rv style={d(80)}>
          <div className="ws08-ed__bar" role="toolbar" aria-label="Định dạng">
            {['H1', 'H2', 'B', 'I', '“ ”', '• —', '🔗', '▦', '⧉'].map(t => <button key={t} type="button">{t}</button>)}
            <span className="ws08-ed__sp" /><span className="ws08-ed__save">✓ Đã lưu 10:42</span>
          </div>
          <div className="ws08-ed__doc">
            <p className="ws08-ed__cat">Cẩm nang · 8 phút đọc</p>
            <h2 className="ws08-ed__title">Sống chậm trong 70 m²: hành trình cải tạo căn hộ cũ của một gia đình trẻ</h2>
            <div className="ws08-ed__blk"><span className="ws08-ed__h">⋮⋮</span><p>Căn hộ năm 2004 của anh Tùng và chị Vy từng tối và bí. Sau 9 tuần, ban công trở thành vườn rau, phòng khách có góc trà và bé Mít có căn phòng riêng ngập nắng.</p></div>
            <figure className="ws08-ed__blk ws08-ed__fig is-sel"><span className="ws08-ed__h">⋮⋮</span><div className="ws08-ed__img"><Room v={5} /></div><figcaption>Phòng khách sau cải tạo — gỗ sồi, vải lanh và đèn cong.</figcaption><div className="ws08-ed__pop"><button type="button">Thay ảnh</button><button type="button">Căn chỉnh</button><button type="button">Alt</button></div></figure>
            <blockquote className="ws08-ed__blk"><span className="ws08-ed__h">⋮⋮</span>“Chúng tôi muốn mỗi góc nhà đều có lý do để ngồi xuống.”</blockquote>
            <div className="ws08-ed__blk ws08-ed__gal"><span className="ws08-ed__h">⋮⋮</span><Swatch kind="go" /><Swatch kind="vai" /><Swatch kind="gach" /></div>
            <button type="button" className="ws08-ed__add">+ Thêm khối: đoạn văn, ảnh, thư viện, trích dẫn, nút…</button>
          </div>
        </section>
        <aside className="ws08-cms__side">
          <section className="ws08-panel" data-rv style={d(140)}>
            <h3>Xuất bản</h3>
            <dl className="ws08-prof__dl"><div><dt>Trạng thái</dt><dd><Pill t="Đang sửa" k="warn" /></dd></div><div><dt>Chuyên mục</dt><dd>Cẩm nang</dd></div><div><dt>Tác giả</dt><dd>Lê Bảo Ngọc</dd></div><div><dt>Lên lịch</dt><dd>20/12/2026 · 08:00</dd></div></dl>
          </section>
          <section className="ws08-panel" data-rv style={d(200)}>
            <h3>SEO <span className="ws08-score">86</span></h3>
            <div className="ws08-serp"><small>hienmay.vn › nhat-ky › song-cham-70m2</small><b>Sống chậm trong 70 m² — cải tạo căn hộ cũ | Hiên Mây</b><p>Hành trình 9 tuần biến căn hộ năm 2004 thành tổ ấm ngập nắng cho gia đình trẻ…</p></div>
            <ul className="ws08-checks"><li className="ok">Từ khoá trong tiêu đề</li><li className="ok">Ảnh có văn bản thay thế</li><li>Thêm 1 liên kết nội bộ</li></ul>
          </section>
        </aside>
      </div>
      <section className="ws08-panel" data-rv>
        <div className="ws08-panel__h"><div><h2>Thư viện hình ảnh</h2><p>1.946 tệp · 8,2 GB / 20 GB</p></div><button type="button" className="ws08-abtn ws08-abtn--ghost">Tải lên</button></div>
        <div className="ws08-media">
          {[0, 1, 2, 3, 4, 5].map(i => <figure key={i}><Room v={i} /><figcaption>phoi-canh-{i + 1}.webp</figcaption></figure>)}
          {(['go', 'da', 'may'] as const).map(k => <figure key={k}><Swatch kind={k} /><figcaption>vat-lieu-{k}.webp</figcaption></figure>)}
          <figure className="ws08-media__obj"><Chair c="#c8714f" /><figcaption>ghe-banh.svg</figcaption></figure>
          <figure className="ws08-media__obj"><Pendant /><figcaption>den-treo.svg</figcaption></figure>
          <figure className="ws08-media__up"><span>+</span><figcaption>Kéo thả tệp</figcaption></figure>
        </div>
      </section>
    </Shell>
  );
}

function Tg({ on }: { on?: boolean }) {
  return <label className="ws08-tg"><input type="checkbox" defaultChecked={on} /><i /></label>;
}

function Settings({ page }: { page: string }) {
  return (
    <Shell page={page} title="Cài đặt" sub="Thương hiệu, người dùng, tích hợp và thông báo" actions={<button type="button" className="ws08-abtn">Lưu thay đổi</button>}>
      <div className="ws08-set">
        <nav className="ws08-panel ws08-set__nav" aria-label="Mục cài đặt">
          {['Thương hiệu', 'Người dùng & phân quyền', 'Tích hợp', 'Thông báo', 'Thanh toán', 'Tên miền'].map((t, i) => <a key={t} href={`#s${i}`} className={i === 0 ? 'is-on' : ''}>{t}</a>)}
        </nav>
        <div className="ws08-set__main">
          <section className="ws08-panel" id="s0" data-rv>
            <h2>Thương hiệu</h2>
            <div className="ws08-brand">
              <div className="ws08-brand__logo"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 36 V18 a12 12 0 0 1 24 0 V36" fill="none" stroke="#2d2a26" strokeWidth="2.4" /><path d="M14 36 V20 a6 6 0 0 1 12 0 V36" fill="#c8714f" /></svg><button type="button" className="ws08-abtn ws08-abtn--ghost">Đổi logo</button></div>
              <div className="ws08-brand__f">
                <label>Tên studio<input defaultValue="Hiên Mây Atelier" /></label>
                <label>Khẩu hiệu<input defaultValue="Nhà là nơi những giấc mơ được bày biện" /></label>
                <div><p className="ws08-lbl">Bảng màu</p><div className="ws08-colors">{[['#c8714f', 'Đất nung'], ['#8f9e86', 'Rêu'], ['#2f3b4c', 'Mực'], ['#f4ede3', 'Lanh'], ['#d39a5e', 'Mật ong']].map(([c, n], i) => <button key={c} type="button" className={i === 0 ? 'is-on' : ''}><i style={{ background: c }} /><span>{n}<small>{c}</small></span></button>)}</div></div>
                <div><p className="ws08-lbl">Phông chữ</p><div className="ws08-fonts"><span className="is-on"><b style={{ fontFamily: 'var(--f-fraunces), serif' }}>Aa</b>Fraunces + Be Vietnam Pro</span><span><b style={{ fontFamily: 'var(--f-cormorant), serif' }}>Aa</b>Cormorant + Josefin</span><span><b style={{ fontFamily: 'var(--f-prata), serif' }}>Aa</b>Prata + Nunito</span></div></div>
              </div>
            </div>
          </section>
          <section className="ws08-panel" id="s1" data-rv>
            <div className="ws08-panel__h"><h2>Người dùng & phân quyền</h2><button type="button" className="ws08-abtn ws08-abtn--ghost">+ Mời thành viên</button></div>
            <div className="ws08-tbl"><table>
              <thead><tr><th>Thành viên</th><th>Vai trò</th><th>Dự án</th><th>Báo giá</th><th>Nội dung</th><th>Hoạt động</th></tr></thead>
              <tbody>{[['Trần Minh Khang', 'Quản trị', [1, 1, 1], 'Đang trực tuyến'], ['Lê Bảo Ngọc', 'Thiết kế', [1, 0, 1], '5 phút trước'], ['Phạm Hải Đăng', 'Thi công', [1, 0, 0], '1 giờ trước'], ['Võ Thu Hà', 'Biên tập', [0, 0, 1], 'Hôm qua'], ['Ngô Thanh Tâm', 'Kế toán', [0, 1, 0], '2 ngày trước']].map(([n, r, p, a]) => (
                <tr key={n as string}><td><span className="ws08-who"><Av n={n as string} />{n}</span></td><td><Pill t={r as string} k={r === 'Quản trị' ? 'hot' : 'mute'} /></td>{(p as number[]).map((v, i) => <td key={i}><span className={`ws08-perm ${v ? 'is-on' : ''}`}>{v ? '✓' : '—'}</span></td>)}<td><small>{a}</small></td></tr>
              ))}</tbody>
            </table></div>
          </section>
          <section className="ws08-panel" id="s2" data-rv>
            <h2>Tích hợp</h2>
            <div className="ws08-integ">
              {[['Zalo OA', 'Nhận khách và gửi báo giá qua Zalo', '#0068ff', 'Z', true], ['Google Calendar', 'Đồng bộ lịch khảo sát, nghiệm thu', '#1a73e8', 'G', true], ['Google Analytics 4', 'Theo dõi lượt xem công trình', '#e37400', 'A', true], ['Facebook Pixel', 'Đo hiệu quả quảng cáo', '#1877f2', 'f', false], ['MISA AMIS', 'Xuất hoá đơn & công nợ', '#d71920', 'M', false], ['SketchUp Cloud', 'Đính kèm mô hình 3D vào dự án', '#005f9e', 'S', true]].map(([n, x, c, l, on]) => (
                <article key={n as string}><span className="ws08-integ__lg" style={{ background: c as string }}>{l}</span><div><b>{n}</b><p>{x}</p></div><Tg on={on as boolean} /></article>
              ))}
            </div>
          </section>
          <section className="ws08-panel" id="s3" data-rv>
            <h2>Thông báo</h2>
            <ul className="ws08-notif">
              {[['Khách mới để lại yêu cầu', 'Gửi qua Zalo & email cho nhóm kinh doanh', true], ['Báo giá được khách xem', 'Nhắc người phụ trách gọi lại trong 2 giờ', true], ['Dự án trễ tiến độ', 'Cảnh báo khi một giai đoạn trễ quá 3 ngày', true], ['Bản tin tuần', 'Tóm tắt doanh thu & lịch tuần mới vào sáng thứ 2', false]].map(([t, x, on]) => (
                <li key={t as string}><div><b>{t}</b><p>{x}</p></div><Tg on={on as boolean} /></li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </Shell>
  );
}

export function NoiThatAdmin({ page }: { page: string }) {
  switch (page) {
    case 'quan-tri/don': return <Orders page={page} />;
    case 'quan-tri/khach-hang': return <Customers page={page} />;
    case 'quan-tri/noi-dung': return <Content page={page} />;
    case 'quan-tri/cai-dat': return <Settings page={page} />;
    default: return <Dashboard page={page} />;
  }
}
