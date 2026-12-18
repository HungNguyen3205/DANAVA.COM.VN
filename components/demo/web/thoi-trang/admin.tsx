/** Trang quản trị "Sương Studio" — tổng quan, đơn hàng, khách hàng, nội dung, cài đặt (giao diện minh hoạ, dữ liệu giả). */
import Link from 'next/link';
import { DemoFx } from '../../fx';
import { AreaChart, BarChart, Donut, Ring, Spark } from './charts';
import { Garment, PRODUCTS } from './art';

const B = '/demo/web-thoi-trang/';
const ROSE = '#c7786a', INK = '#1b1917', SAGE = '#8d9b82', SAND = '#d8b98c', MIST = '#9fb3c2';

const I: Record<string, string> = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  bag: 'M5 8h14l-1 12H6zM9 8a3 3 0 016 0',
  users: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 6.5M18 14a5.5 5.5 0 014 6',
  pen: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  cog: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 13a7.5 7.5 0 000-2l2-1.6-2-3.4-2.4 1a7.5 7.5 0 00-1.7-1L15 3.5h-4l-.4 2.5a7.5 7.5 0 00-1.7 1l-2.4-1-2 3.4 2 1.6a7.5 7.5 0 000 2l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 001.7 1l.4 2.5h4l.4-2.5a7.5 7.5 0 001.7-1l2.4 1 2-3.4z',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5',
  box: 'M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10',
  truck: 'M2 6h12v10H2zM14 10h4l3 3v3h-7M6 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z',
  plus: 'M12 5v14M5 12h14',
  dl: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  alert: 'M12 3l10 18H2zM12 10v5M12 18v.5',
  filter: 'M3 5h18l-7 8v6l-4 2v-8z'
};
export const Ic = ({ n }: { n: string }) => <svg className="ws07-svgi" viewBox="0 0 24 24" aria-hidden="true"><path d={I[n]} /></svg>;

const NAV: [string, string, string, string?][] = [
  ['quan-tri', 'Tổng quan', 'home'], ['quan-tri/don', 'Đơn hàng', 'bag', '18'], ['quan-tri/khach-hang', 'Khách hàng', 'users'], ['quan-tri/noi-dung', 'Nội dung', 'pen'], ['quan-tri/cai-dat', 'Cài đặt', 'cog']
];

const Av = ({ n, c }: { n: string; c?: string }) => {
  const ini = n.split(' ').slice(-2).map(w => w[0]).join('');
  const cols = [ROSE, SAGE, '#b98a5e', '#6f7d9a', '#a2788f', '#5f8a87'];
  return <span className="ws07-av" style={{ background: c ?? cols[n.length % cols.length] }}>{ini}</span>;
};
const Pill = ({ t, k }: { t: string; k: 'ok' | 'wait' | 'ship' | 'pack' | 'bad' | 'mute' | 'vip' }) => <span className={`ws07-pill ws07-pill--${k}`}>{t}</span>;

function Shell({ page, title, sub, actions, children }: { page: string; title: string; sub: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="ws07 ws07--admin">
      <DemoFx />
      <aside className="ws07-sb">
        <Link className="ws07-sb__logo" href={B + 'quan-tri/'}><span>S</span><div>Sương<small>Studio quản trị</small></div></Link>
        <p className="ws07-sb__lbl">Cửa hàng</p>
        <nav>
          {NAV.map(([p, l, ic, n]) => (
            <Link key={p} href={B + p + '/'} aria-current={p === page ? 'page' : undefined}><Ic n={ic} /><span>{l}</span>{n && <em>{n}</em>}</Link>
          ))}
          <Link href={B} className="ws07-sb__site"><Ic n="eye" /><span>Xem website</span><i>↗</i></Link>
        </nav>
        <div className="ws07-sb__card">
          <Ring v={72} size={46} stroke={5} color={ROSE} track="rgba(255,255,255,.12)"><b>72%</b></Ring>
          <div><b>Mục tiêu tháng 12</b><small>1,82 / 2,5 tỷ đồng</small></div>
        </div>
      </aside>
      <div className="ws07-main">
        <header className="ws07-tb">
          <label className="ws07-tb__s"><Ic n="search" /><input placeholder="Tìm đơn, sản phẩm, khách hàng…" aria-label="Tìm kiếm" /><kbd>Ctrl K</kbd></label>
          <span className="ws07-tb__date">Thứ Sáu, 18/12/2026</span>
          <span className="ws07-tb__ic" aria-label="Thông báo"><Ic n="bell" /><i>5</i></span>
          <span className="ws07-tb__me"><Av n="Lê Lan Anh" c={ROSE} /><span><b>Lan Anh</b><small>Quản lý cửa hàng</small></span></span>
        </header>
        <div className="ws07-ph">
          <div><h1>{title}</h1><p>{sub}</p></div>
          {actions && <div className="ws07-ph__a">{actions}</div>}
        </div>
        <div className="ws07-body">{children}</div>
      </div>
    </main>
  );
}
const Btn = ({ ic, t, pri }: { ic: string; t: string; pri?: boolean }) => <span className={`ws07-abtn${pri ? ' ws07-abtn--pri' : ''}`}><Ic n={ic} />{t}</span>;

function Kpis({ items }: { items: [string, string, string, boolean, number[], string][] }) {
  return (
    <div className="ws07-kpis">
      {items.map(([l, v, ch, up, sp, c], i) => (
        <div key={l} className="ws07-kpi" data-rv style={{ ['--d' as string]: `${i * 80}ms` }}>
          <p>{l}</p>
          <b>{v}</b>
          <span className={up ? 'is-up' : 'is-dn'}>{up ? '▲' : '▼'} {ch}<small> so với tuần trước</small></span>
          <Spark d={sp} color={c} className="ws07-kpi__sp" />
        </div>
      ))}
    </div>
  );
}

/* ---------- Tổng quan ---------- */
const ORDERS = [
  ['#SU-26418', 'Nguyễn Minh Anh', '0912 *** 284', [0, 6], '3.180.000', 'VNPay', 'ok', 'Chờ đóng gói', 'pack', 'GHN', '09:42'],
  ['#SU-26417', 'Trần Bảo Ngọc', '0987 *** 113', [1], '3.450.000', 'MoMo', 'ok', 'Đang giao', 'ship', 'GHTK', '09:15'],
  ['#SU-26416', 'Phạm Thu Hà', '0903 *** 562', [3, 2, 5], '4.200.000', 'COD', 'wait', 'Chờ xác nhận', 'wait', '—', '08:58'],
  ['#SU-26415', 'Lê Hoàng Yến', '0934 *** 771', [7], '1.590.000', 'Thẻ', 'ok', 'Hoàn tất', 'ok', 'Ninja Van', '08:31'],
  ['#SU-26414', 'Vũ Khánh Linh', '0868 *** 409', [4, 2], '1.940.000', 'COD', 'wait', 'Đang giao', 'ship', 'GHN', '07:50'],
  ['#SU-26413', 'Đỗ Mai Phương', '0977 *** 035', [8], '2.980.000', 'VNPay', 'ok', 'Chờ đóng gói', 'pack', 'GHN', 'Hôm qua'],
  ['#SU-26412', 'Hoàng Gia Hân', '0919 *** 650', [6, 3], '2.210.000', 'MoMo', 'ok', 'Hoàn tất', 'ok', 'GHTK', 'Hôm qua'],
  ['#SU-26411', 'Bùi Thanh Tâm', '0945 *** 218', [5], '2.390.000', 'Hoàn tiền', 'bad', 'Đổi trả', 'bad', 'GHN', 'Hôm qua'],
  ['#SU-26410', 'Ngô Phương Thảo', '0901 *** 827', [0], '1.890.000', 'VNPay', 'ok', 'Hoàn tất', 'ok', 'Giao nhanh', '16/12'],
  ['#SU-26409', 'Đặng Quỳnh Chi', '0938 *** 446', [1, 4], '4.500.000', 'COD', 'wait', 'Đang giao', 'ship', 'GHN', '16/12']
] as const;

const Thumbs = ({ ix }: { ix: readonly number[] }) => (
  <span className="ws07-thumbs">{ix.map(i => <span key={i} style={{ background: PRODUCTS[i].bg }}><Garment k={PRODUCTS[i].k} c={PRODUCTS[i].c} /></span>)}</span>
);

function Dashboard() {
  const rev = [38, 42, 40, 47, 52, 49, 58, 61, 57, 66, 72, 69, 78, 84, 80, 88, 94, 90, 101, 108, 104, 112, 118, 126, 121, 132, 140, 136, 148, 156];
  const prev = [30, 33, 35, 34, 38, 40, 41, 43, 45, 44, 48, 50, 52, 51, 55, 58, 57, 60, 62, 64, 66, 65, 70, 72, 74, 73, 78, 80, 82, 84];
  const heat = Array.from({ length: 7 }, (_, r) => Array.from({ length: 12 }, (_, c) => Math.round((Math.sin(c / 2 + r) + 1.2) * 30 + (c > 6 ? 30 : 0) + (r > 4 ? 15 : 0))));
  return (
    <>
      <div className="ws07-hello" data-rv>
        <div>
          <p className="ws07-kick">Chào buổi sáng, Lan Anh</p>
          <h2>Hôm nay Sương đã bán <em>34 sản phẩm</em> — nhiều nhất là Đầm lụa Hơi Thở.</h2>
        </div>
        <div className="ws07-hello__art" aria-hidden="true"><Garment k="dress" c="#f0c9bf" /><Garment k="coat" c="#e3d2ad" /></div>
      </div>
      <Kpis items={[
        ['Doanh thu hôm nay', '48.620.000đ', '12,4%', true, [4, 6, 5, 8, 7, 9, 12], ROSE],
        ['Đơn hàng', '186', '8,1%', true, [10, 12, 11, 15, 14, 18, 19], SAGE],
        ['Tỉ lệ chuyển đổi', '3,8%', '0,4%', true, [3, 3.2, 3.1, 3.5, 3.4, 3.6, 3.8], '#b98a5e'],
        ['Tỉ lệ hoàn trả', '2,1%', '0,3%', false, [3, 2.8, 2.9, 2.4, 2.6, 2.2, 2.1], MIST]
      ]} />
      <div className="ws07-g2">
        <section className="ws07-panel ws07-panel--chart" data-rv>
          <div className="ws07-panel__h"><div><h3>Doanh thu 30 ngày</h3><p><b>1,82 tỷ đồng</b> · tăng 38% so với cùng kỳ 2025</p></div>
            <div className="ws07-seg"><span>7 ngày</span><span className="is-on">30 ngày</span><span>12 tháng</span></div></div>
          <div className="ws07-legend"><span><i style={{ background: ROSE }} />Tháng 12/2026</span><span><i style={{ background: INK, opacity: .4 }} />Tháng 12/2025</span></div>
          <AreaChart series={[{ d: rev, color: ROSE }, { d: prev, color: '#8a817a', fill: false, dash: true }]} labels={['1/12', '', '', '', '', '6/12', '', '', '', '', '11/12', '', '', '', '', '16/12', '', '', '', '', '21/12', '', '', '', '', '26/12', '', '', '', '30/12']} yTicks={['0', '40tr', '80tr', '120tr', '160tr']} max={160} focus={17} h={260} className="ws07-chart" />
        </section>
        <section className="ws07-panel" data-rv style={{ ['--d' as string]: '100ms' }}>
          <div className="ws07-panel__h"><h3>Kênh bán hàng</h3><span className="ws07-more">⋯</span></div>
          <div className="ws07-donut">
            <Donut parts={[[46, ROSE], [24, SAND], [18, SAGE], [12, MIST]]} size={170} stroke={24}><b>1.284</b><small>đơn tháng này</small></Donut>
            <ul>{[['Website', 46, ROSE], ['Instagram', 24, SAND], ['Shopee', 18, SAGE], ['Cửa hàng', 12, MIST]].map(([l, v, c]) => <li key={l as string}><i style={{ background: c as string }} />{l}<b>{v}%</b></li>)}</ul>
          </div>
        </section>
      </div>
      <div className="ws07-g3">
        <section className="ws07-panel" data-rv>
          <div className="ws07-panel__h"><h3>Sản phẩm bán chạy</h3><span className="ws07-link">Xem tất cả</span></div>
          <ul className="ws07-top">
            {[[0, 214, 92], [1, 168, 74], [6, 151, 66], [3, 122, 54], [5, 96, 42]].map(([ix, n, w], k) => (
              <li key={ix}><span className="ws07-top__n">{k + 1}</span><Thumbs ix={[ix]} /><div><b>{PRODUCTS[ix].n}</b><span className="ws07-bar2"><i style={{ width: `${w}%` }} /></span></div><em>{n} chiếc</em></li>
            ))}
          </ul>
        </section>
        <section className="ws07-panel" data-rv style={{ ['--d' as string]: '80ms' }}>
          <div className="ws07-panel__h"><h3>Lượt xem theo giờ</h3><span className="ws07-meta">Tuần này</span></div>
          <div className="ws07-heat">
            {heat.map((r, ri) => <div key={ri}><small>{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][ri]}</small>{r.map((v, ci) => <i key={ci} style={{ opacity: Math.min(1, v / 110) + 0.08 }} />)}</div>)}
            <p><small /><span>8h</span><span>12h</span><span>16h</span><span>20h</span></p>
          </div>
          <p className="ws07-note">Khung giờ vàng: <b>20:00 – 22:00 tối thứ Bảy</b>. Gợi ý: hẹn giờ đăng bài Instagram lúc 19:45.</p>
        </section>
        <section className="ws07-panel" data-rv style={{ ['--d' as string]: '160ms' }}>
          <div className="ws07-panel__h"><h3>Cảnh báo tồn kho</h3><Pill t="4 mẫu" k="bad" /></div>
          <ul className="ws07-stock">
            {[[0, 'Size S', 3, 'bad'], [7, 'Size M', 5, 'wait'], [1, 'Size L', 2, 'bad'], [8, 'Size M', 7, 'wait']].map(([ix, s, n, k]) => (
              <li key={`${ix}${s}`}><Thumbs ix={[ix as number]} /><div><b>{PRODUCTS[ix as number].n}</b><small>{s} · còn {n} chiếc</small></div><Pill t={k === 'bad' ? 'Sắp hết' : 'Thấp'} k={k as 'bad'} /></li>
            ))}
          </ul>
          <span className="ws07-abtn ws07-abtn--full"><Ic n="box" />Tạo phiếu nhập xưởng</span>
        </section>
      </div>
      <section className="ws07-panel" data-rv>
        <div className="ws07-panel__h"><h3>Đơn hàng gần đây</h3><Link className="ws07-link" href={B + 'quan-tri/don/'}>Tất cả đơn hàng →</Link></div>
        <div className="ws07-tw"><table className="ws07-tbl">
          <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Sản phẩm</th><th>Tổng tiền</th><th>Trạng thái</th><th>Thời gian</th></tr></thead>
          <tbody>{ORDERS.slice(0, 5).map(o => (
            <tr key={o[0]}><td><b>{o[0]}</b></td><td><span className="ws07-who"><Av n={o[1]} />{o[1]}</span></td><td><Thumbs ix={o[3]} /></td><td><b>{o[4]}đ</b></td><td><Pill t={o[7]} k={o[8]} /></td><td className="ws07-mu">{o[10]}</td></tr>
          ))}</tbody>
        </table></div>
      </section>
    </>
  );
}

/* ---------- Đơn hàng ---------- */
function Orders() {
  const stages: [string, number, string, string][] = [['Chờ xác nhận', 18, 'wait', '#e3b35c'], ['Đang đóng gói', 32, 'pack', MIST], ['Đang giao', 54, 'ship', SAGE], ['Hoàn tất hôm nay', 41, 'ok', ROSE]];
  return (
    <>
      <div className="ws07-flow">
        {stages.map(([l, n, ic, c], i) => (
          <div key={l} className="ws07-flow__i" data-rv style={{ ['--d' as string]: `${i * 80}ms`, ['--c' as string]: c }}>
            <span className="ws07-flow__ic"><Ic n={['alert', 'box', 'truck', 'bag'][i]} /></span>
            <div><b>{n}</b><p>{l}</p></div>
            <span className="ws07-flow__bar"><i style={{ width: `${[24, 46, 78, 58][i]}%` }} /></span>
            <small>{ic === 'wait' ? 'Cần xử lý trước 12:00' : ic === 'pack' ? 'Trung bình 2,4 giờ/đơn' : ic === 'ship' ? '6 đơn giao chậm' : '+12% so với hôm qua'}</small>
          </div>
        ))}
      </div>
      <div className="ws07-g2 ws07-g2--orders">
        <section className="ws07-panel" data-rv>
          <div className="ws07-tabs">
            {[['Tất cả', '1.284'], ['Chờ xác nhận', '18'], ['Đóng gói', '32'], ['Đang giao', '54'], ['Hoàn tất', '1.174'], ['Đổi trả', '6']].map(([t, n], i) => <span key={t} className={i === 0 ? 'is-on' : ''}>{t}<em>{n}</em></span>)}
          </div>
          <div className="ws07-filters">
            <label className="ws07-tb__s ws07-tb__s--sm"><Ic n="search" /><input placeholder="Mã đơn, tên, số điện thoại…" aria-label="Tìm đơn" /></label>
            <select aria-label="Thanh toán" defaultValue=""><option value="">Mọi hình thức thanh toán</option><option>COD</option><option>VNPay</option><option>MoMo</option></select>
            <select aria-label="Vận chuyển" defaultValue=""><option value="">Mọi đơn vị giao</option><option>GHN</option><option>GHTK</option></select>
            <span className="ws07-abtn"><Ic n="filter" />01/12 – 18/12</span>
          </div>
          <div className="ws07-tw"><table className="ws07-tbl ws07-tbl--orders">
            <thead><tr><th><input type="checkbox" aria-label="Chọn tất cả" /></th><th>Mã đơn</th><th>Khách hàng</th><th>Sản phẩm</th><th>Tổng tiền</th><th>Thanh toán</th><th>Trạng thái</th><th>Vận chuyển</th><th>Thời gian</th></tr></thead>
            <tbody>{ORDERS.map((o, i) => (
              <tr key={o[0]} className={i === 2 ? 'is-sel' : ''}>
                <td><input type="checkbox" defaultChecked={i === 2} aria-label={`Chọn ${o[0]}`} /></td>
                <td><b>{o[0]}</b></td>
                <td><span className="ws07-who"><Av n={o[1]} /><span>{o[1]}<small>{o[2]}</small></span></span></td>
                <td><Thumbs ix={o[3]} /></td>
                <td><b>{o[4]}đ</b></td>
                <td><span className={`ws07-pay ws07-pay--${o[6]}`}>{o[5]}</span></td>
                <td><Pill t={o[7]} k={o[8]} /></td>
                <td className="ws07-mu">{o[9]}</td>
                <td className="ws07-mu">{o[10]}</td>
              </tr>
            ))}</tbody>
          </table></div>
          <div className="ws07-tfoot"><span>Hiển thị 1–10 trong 1.284 đơn</span><span className="ws07-pg"><i>‹</i><i className="is-on">1</i><i>2</i><i>3</i><i>…</i><i>129</i><i>›</i></span></div>
        </section>
        <aside className="ws07-panel ws07-od" data-rv style={{ ['--d' as string]: '120ms' }}>
          <div className="ws07-panel__h"><div><p className="ws07-kick">Chi tiết đơn</p><h3>#SU-26416</h3></div><Pill t="Chờ xác nhận" k="wait" /></div>
          <div className="ws07-od__c"><Av n="Phạm Thu Hà" /><div><b>Phạm Thu Hà</b><small>Khách thân thiết · 7 đơn</small></div></div>
          <p className="ws07-od__addr">24 ngõ 92 Nguyễn Khánh Toàn, Cầu Giấy, Hà Nội</p>
          <ul className="ws07-od__items">
            {[[3, 'Size M · Xanh lá me', '920.000'], [2, 'Size S · Trắng ngà', '890.000'], [5, 'Màu nâu bò', '2.390.000']].map(([ix, v, p]) => (
              <li key={ix as number}><Thumbs ix={[ix as number]} /><div><b>{PRODUCTS[ix as number].n}</b><small>{v} · ×1</small></div><em>{p}đ</em></li>
            ))}
          </ul>
          <dl className="ws07-od__sum"><dt>Tạm tính</dt><dd>4.200.000đ</dd><dt>Phí giao hàng</dt><dd>Miễn phí</dd><dt>Mã MUASUONG</dt><dd>−0đ</dd><dt>Thu hộ (COD)</dt><dd><b>4.200.000đ</b></dd></dl>
          <ol className="ws07-od__tl">
            <li className="is-on"><b>Đặt hàng qua website</b><small>08:58 · 18/12</small></li>
            <li><b>Gọi xác nhận</b><small>Đang chờ — gọi lần 1 lúc 09:10</small></li>
            <li><b>Đóng gói & gói quà</b><small>Khách yêu cầu thiệp viết tay</small></li>
            <li><b>Bàn giao GHN</b><small>Dự kiến 15:00</small></li>
          </ol>
          <div className="ws07-od__a"><span className="ws07-abtn">Huỷ đơn</span><span className="ws07-abtn ws07-abtn--pri">Xác nhận đơn</span></div>
        </aside>
      </div>
    </>
  );
}

/* ---------- Khách hàng ---------- */
function Customers() {
  const segs: [string, string, string, string][] = [['Hội viên Lụa', '312', 'Chi tiêu > 15 triệu/năm', ROSE], ['Thân thiết', '1.846', 'Từ 3 đơn trở lên', '#b98a5e'], ['Khách mới', '624', 'Tháng 12/2026', SAGE], ['Ngủ đông', '958', '> 120 ngày chưa mua', MIST]];
  const rows = [
    ['Nguyễn Minh Anh', 'Hội viên Lụa', 'vip', '42.680.000', 23, '18/12/2026', ['Đầm', 'Lụa']],
    ['Đỗ Mai Phương', 'Hội viên Lụa', 'vip', '31.200.000', 17, '17/12/2026', ['Áo khoác']],
    ['Phạm Thu Hà', 'Thân thiết', 'ok', '12.450.000', 7, '18/12/2026', ['May đo']],
    ['Trần Bảo Ngọc', 'Thân thiết', 'ok', '9.870.000', 6, '18/12/2026', ['Linen']],
    ['Hoàng Gia Hân', 'Thân thiết', 'ok', '7.320.000', 5, '17/12/2026', ['Len']],
    ['Vũ Khánh Linh', 'Khách mới', 'ship', '1.940.000', 1, '18/12/2026', ['Instagram']],
    ['Lý Thanh Trúc', 'Ngủ đông', 'mute', '5.680.000', 4, '02/07/2026', ['Cần chăm sóc']],
    ['Châu Ngọc Diệp', 'Khách mới', 'ship', '2.980.000', 1, '16/12/2026', ['Shopee']]
  ] as const;
  return (
    <>
      <div className="ws07-segs">
        {segs.map(([n, v, s, c], i) => (
          <div key={n} className="ws07-seg2" data-rv style={{ ['--d' as string]: `${i * 80}ms`, ['--c' as string]: c }}>
            <span className="ws07-seg2__dot" /><p>{n}</p><b>{v}</b><small>{s}</small>
            <Spark d={[3, 5, 4, 6, 7, 6, 8, 9].map((x, k) => x + ((k * (i + 2)) % 3))} color={c} className="ws07-seg2__sp" />
          </div>
        ))}
      </div>
      <div className="ws07-g2 ws07-g2--orders">
        <section className="ws07-panel" data-rv>
          <div className="ws07-tabs">{[['Tất cả', '3.740'], ['Hội viên Lụa', '312'], ['Thân thiết', '1.846'], ['Mới', '624'], ['Ngủ đông', '958']].map(([t, n], i) => <span key={t} className={i === 0 ? 'is-on' : ''}>{t}<em>{n}</em></span>)}</div>
          <div className="ws07-tw"><table className="ws07-tbl">
            <thead><tr><th>Khách hàng</th><th>Hạng</th><th>Tổng chi tiêu</th><th>Số đơn</th><th>Mua gần nhất</th><th>Nhãn</th></tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={r[0]} className={i === 0 ? 'is-sel' : ''}><td><span className="ws07-who"><Av n={r[0]} /><span>{r[0]}<small>{['minhanh.ng', 'maiphuong.do', 'thuha.pham', 'baongoc.tr', 'giahan.hg', 'khanhlinh.vu', 'thanhtruc.ly', 'ngocdiep.chau'][i]}@gmail.com</small></span></span></td><td><Pill t={r[1]} k={r[2]} /></td><td><b>{r[3]}đ</b></td><td>{r[4]}</td><td className="ws07-mu">{r[5]}</td><td>{r[6].map(t => <span key={t} className="ws07-chip ws07-chip--sm">{t}</span>)}</td></tr>
            ))}</tbody>
          </table></div>
        </section>
        <aside className="ws07-panel ws07-prof" data-rv style={{ ['--d' as string]: '120ms' }}>
          <div className="ws07-prof__top"><Av n="Nguyễn Minh Anh" c={ROSE} /><h3>Nguyễn Minh Anh</h3><p>Hội viên Lụa từ 03/2021 · Hà Nội</p>
            <div className="ws07-prof__tags"><span className="ws07-chip ws07-chip--sm">Size S</span><span className="ws07-chip ws07-chip--sm">Thích màu đất</span><span className="ws07-chip ws07-chip--sm">Sinh nhật 24/12</span></div></div>
          <div className="ws07-prof__k"><div><b>42,7tr</b><small>Chi tiêu</small></div><div><b>23</b><small>Đơn hàng</small></div><div><b>0%</b><small>Hoàn trả</small></div></div>
          <p className="ws07-kick">Chi tiêu 12 tháng</p>
          <BarChart d={[2.1, 0, 3.4, 1.2, 4.8, 2.2, 0, 5.6, 3.1, 4.4, 6.2, 9.4]} labels={['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']} color={ROSE} soft="#ecd3cb" hi={11} h={150} w={320} className="ws07-chart" />
          <div className="ws07-prof__note"><b>Gợi ý chăm sóc</b><p>Sinh nhật sau 6 ngày — gửi thiệp & mã quà 500.000đ cho chiếc áo len Bếp Lửa cô ấy đã thêm vào yêu thích.</p><span className="ws07-abtn ws07-abtn--pri">Gửi qua Zalo</span></div>
        </aside>
      </div>
      <section className="ws07-panel" data-rv>
        <div className="ws07-panel__h"><div><h3>Tỉ lệ quay lại theo tháng đầu mua</h3><p>Phần trăm khách mua lại sau N tháng</p></div></div>
        <div className="ws07-tw"><table className="ws07-cohort">
          <thead><tr><th>Nhóm</th><th>Khách</th>{[1, 2, 3, 4, 5, 6].map(m => <th key={m}>Tháng {m}</th>)}</tr></thead>
          <tbody>{[['07/2026', 412, [38, 29, 24, 21, 19, 17]], ['08/2026', 388, [41, 31, 26, 22, 20]], ['09/2026', 455, [44, 34, 28, 25]], ['10/2026', 502, [46, 36, 30]], ['11/2026', 590, [49, 38]], ['12/2026', 624, [52]]].map(([m, n, v]) => (
            <tr key={m as string}><td><b>{m}</b></td><td className="ws07-mu">{n}</td>{[0, 1, 2, 3, 4, 5].map(k => { const x = (v as number[])[k]; return <td key={k}>{x !== undefined && <span style={{ background: `rgba(199,120,106,${x / 60})`, color: x > 35 ? '#fff' : INK }}>{x}%</span>}</td>; })}</tr>
          ))}</tbody>
        </table></div>
      </section>
    </>
  );
}

/* ---------- Nội dung ---------- */
function Content() {
  return (
    <>
      <div className="ws07-tabs ws07-tabs--top">{['Trang', 'Bài tạp chí', 'Lookbook', 'Banner', 'Menu', 'Thư viện ảnh'].map((t, i) => <span key={t} className={i === 2 ? 'is-on' : ''}>{t}</span>)}</div>
      <div className="ws07-cms">
        <aside className="ws07-panel ws07-cms__tree" data-rv>
          <p className="ws07-kick">Lookbook</p>
          <ul>
            {[['Mùa Sương Muối', 'Đang sửa', true], ['Lụa Bảo Lộc', 'Đã đăng'], ['Linen Hồ Tây', 'Đã đăng'], ['Tết Bính Ngọ 2027', 'Hẹn 05/01'], ['Hè Phố Biển', 'Bản nháp']].map(([t, s, on]) => (
              <li key={t as string} className={on ? 'is-on' : ''}><span>{t}</span><small>{s}</small></li>
            ))}
          </ul>
          <span className="ws07-abtn ws07-abtn--full"><Ic n="plus" />Lookbook mới</span>
          <p className="ws07-kick" style={{ marginTop: 22 }}>Menu chính</p>
          <ul className="ws07-menu">{['Trang chủ', 'Câu chuyện', 'Cửa hàng', '— Đầm', '— Áo khoác', 'Tạp chí', 'Liên hệ'].map(m => <li key={m}><i>⋮⋮</i>{m}</li>)}</ul>
        </aside>
        <section className="ws07-panel ws07-ed" data-rv style={{ ['--d' as string]: '80ms' }}>
          <div className="ws07-ed__tool">
            {['H1', 'H2', 'B', 'I', 'U', '“ ”', '≡', '⌘ Liên kết', '▣ Ảnh', '◫ Sản phẩm'].map(t => <span key={t}>{t}</span>)}
            <em>Đã lưu tự động 09:48</em>
          </div>
          <input className="ws07-ed__title" defaultValue="Mùa Sương Muối — Thu Đông 2026" aria-label="Tiêu đề" />
          <p className="ws07-ed__url">suongatelier.vn/lookbook/<b>mua-suong-muoi</b></p>
          <div className="ws07-blk ws07-blk--hero"><span className="ws07-blk__h"><i>⋮⋮</i>Khối ảnh bìa · toàn màn hình</span>
            <div className="ws07-blk__hero"><span className="ws07-sun" /><Garment k="coat" c="#b98a5e" /><Garment k="dress" c="#d9a39a" /><p>Mùa sương muối</p></div></div>
          <div className="ws07-blk"><span className="ws07-blk__h"><i>⋮⋮</i>Đoạn văn</span>
            <p className="ws07-blk__txt">Ba mươi hai thiết kế chụp trên phố Phan Đình Phùng lúc 6 giờ sáng, khi sương còn đọng trên lá sấu. Bảng màu lấy cảm hứng từ <u>vỏ bàng, lá chàm và gạch cũ</u>.</p></div>
          <div className="ws07-blk"><span className="ws07-blk__h"><i>⋮⋮</i>Lưới sản phẩm · 4 món được gắn</span>
            <div className="ws07-blk__grid">{[1, 0, 6, 3].map(ix => <span key={ix} style={{ background: PRODUCTS[ix].bg }}><Garment k={PRODUCTS[ix].k} c={PRODUCTS[ix].c} /></span>)}</div></div>
          <div className="ws07-blk ws07-blk--add">+ Thêm khối: Văn bản · Ảnh · Video · Trích dẫn · Sản phẩm · Nút</div>
        </section>
        <aside className="ws07-cms__side">
          <section className="ws07-panel" data-rv style={{ ['--d' as string]: '140ms' }}>
            <div className="ws07-panel__h"><h3>Xuất bản</h3><Pill t="Bản nháp" k="mute" /></div>
            <dl className="ws07-od__sum"><dt>Hiển thị</dt><dd>Công khai</dd><dt>Hẹn giờ</dt><dd>20/12 · 19:45</dd><dt>Tác giả</dt><dd>Phạm Khôi</dd></dl>
            <div className="ws07-od__a"><span className="ws07-abtn">Xem trước</span><span className="ws07-abtn ws07-abtn--pri">Hẹn đăng</span></div>
          </section>
          <section className="ws07-panel" data-rv style={{ ['--d' as string]: '200ms' }}>
            <div className="ws07-panel__h"><h3>Xem trên điện thoại</h3></div>
            <div className="ws07-phone"><div><span className="ws07-sun" /><Garment k="coat" c="#b98a5e" /><b>Mùa sương muối</b><small>32 thiết kế · Thu Đông 2026</small><i /><i /><i /></div></div>
          </section>
          <section className="ws07-panel" data-rv style={{ ['--d' as string]: '260ms' }}>
            <div className="ws07-panel__h"><h3>SEO</h3><Ring v={86} size={44} stroke={5} color={SAGE}><b style={{ fontSize: 11 }}>86</b></Ring></div>
            <div className="ws07-serp"><small>suongatelier.vn › lookbook</small><b>Mùa Sương Muối — Lookbook Thu Đông 2026 | Sương</b><p>32 thiết kế lụa tơ tằm, dạ Ý và len cho mùa đông Hà Nội…</p></div>
          </section>
        </aside>
      </div>
      <section className="ws07-panel" data-rv>
        <div className="ws07-panel__h"><div><h3>Thư viện ảnh</h3><p>1.284 tệp · 4,2 GB / 20 GB</p></div><Btn ic="dl" t="Tải ảnh lên" /></div>
        <div className="ws07-media">
          {PRODUCTS.concat(PRODUCTS.slice(0, 3)).map((p, i) => <figure key={i} className={i === 4 ? 'is-sel' : ''} style={{ background: p.bg }}><Garment k={p.k} c={p.c} /><figcaption>{`lookbook-${String(i + 1).padStart(2, '0')}.webp`}</figcaption></figure>)}
        </div>
      </section>
    </>
  );
}

/* ---------- Cài đặt ---------- */
const Tg = ({ on, l, s }: { on?: boolean; l: string; s?: string }) => (
  <label className="ws07-tg"><span><b>{l}</b>{s && <small>{s}</small>}</span><input type="checkbox" defaultChecked={on} /></label>
);
function Settings() {
  return (
    <div className="ws07-set">
      <nav className="ws07-panel ws07-set__nav" data-rv>
        {['Thương hiệu', 'Thành viên & quyền', 'Thanh toán', 'Vận chuyển', 'Tích hợp', 'Thông báo', 'Thuế & hoá đơn', 'Tên miền'].map((t, i) => <span key={t} className={i === 0 ? 'is-on' : ''}>{t}</span>)}
      </nav>
      <div className="ws07-set__body">
        <section className="ws07-panel" data-rv>
          <div className="ws07-panel__h"><div><h3>Thương hiệu</h3><p>Logo, màu và phông chữ dùng trên website, email và hoá đơn.</p></div></div>
          <div className="ws07-brand">
            <div className="ws07-brand__logo"><span>Sương</span><small>Kéo thả logo SVG/PNG</small></div>
            <div className="ws07-fields">
              <label>Tên cửa hàng<input defaultValue="Sương Atelier" /></label>
              <label>Khẩu hiệu<input defaultValue="May chậm, mặc lâu, sống mềm" /></label>
              <label>Phông tiêu đề<select defaultValue="f"><option value="f">Fraunces — nghiêng, cổ điển</option><option>Cormorant</option></select></label>
              <label>Email hỗ trợ<input defaultValue="hello@suongatelier.vn" /></label>
            </div>
          </div>
          <p className="ws07-kick">Bảng màu</p>
          <div className="ws07-pal">
            {[['Giấy', '#f5f0e8'], ['Mực', INK], ['Hồng đất', ROSE], ['Lá me', SAGE], ['Bơ', '#ead9b0']].map(([n, c], i) => (
              <div key={n} className={i === 2 ? 'is-on' : ''}><i style={{ background: c }} /><b>{n}</b><small>{c}</small></div>
            ))}
            <div className="ws07-pal__add">+</div>
          </div>
        </section>
        <section className="ws07-panel" data-rv>
          <div className="ws07-panel__h"><div><h3>Thành viên & phân quyền</h3><p>5 / 10 chỗ của gói Pro</p></div><Btn ic="plus" t="Mời thành viên" pri /></div>
          <div className="ws07-tw"><table className="ws07-tbl">
            <thead><tr><th>Thành viên</th><th>Vai trò</th><th>Quyền</th><th>Hoạt động</th></tr></thead>
            <tbody>{[['Nguyễn Thu Sương', 'Chủ sở hữu', 'vip', 'Toàn quyền', 'Vừa xong'], ['Lê Lan Anh', 'Quản lý', 'ok', 'Đơn · Khách · Nội dung', '2 phút trước'], ['Phạm Khôi', 'Biên tập', 'ship', 'Nội dung · Thư viện ảnh', '1 giờ trước'], ['Trần Minh Hằng', 'Kho & xưởng', 'pack', 'Tồn kho · Đơn hàng', 'Hôm qua'], ['Vũ Thảo My', 'CSKH', 'wait', 'Đơn hàng (chỉ xem)', '3 ngày trước']].map(r => (
              <tr key={r[0]}><td><span className="ws07-who"><Av n={r[0]} />{r[0]}</span></td><td><Pill t={r[1]} k={r[2] as 'ok'} /></td><td className="ws07-mu">{r[3]}</td><td className="ws07-mu">{r[4]}</td></tr>
            ))}</tbody>
          </table></div>
        </section>
        <div className="ws07-g2 ws07-g2--even">
          <section className="ws07-panel" data-rv>
            <div className="ws07-panel__h"><h3>Tích hợp</h3></div>
            <ul className="ws07-int">
              {[['VNPay', 'Cổng thanh toán', '#e44d4d', true], ['MoMo', 'Ví điện tử', '#a50064', true], ['GHN', 'Giao hàng nhanh', '#f26522', true], ['Shopee', 'Đồng bộ tồn kho', '#ee4d2d', true], ['Zalo OA', 'Tin nhắn chăm sóc', '#0068ff', false], ['Google Analytics 4', 'Đo lường', '#f9ab00', true]].map(([n, s, c, on]) => (
                <li key={n as string}><span className="ws07-int__l" style={{ background: c as string }}>{(n as string)[0]}</span><div><b>{n}</b><small>{s}</small></div><label className="ws07-tg ws07-tg--mini"><input type="checkbox" defaultChecked={on as boolean} aria-label={`Bật ${n}`} /></label></li>
              ))}
            </ul>
          </section>
          <section className="ws07-panel" data-rv style={{ ['--d' as string]: '100ms' }}>
            <div className="ws07-panel__h"><h3>Thông báo</h3></div>
            <Tg on l="Đơn hàng mới" s="Gửi qua Zalo & email ngay khi có đơn" />
            <Tg on l="Tồn kho dưới 5 chiếc" s="Báo cho xưởng và quản lý" />
            <Tg l="Đánh giá dưới 4 sao" s="Thông báo tức thì cho CSKH" />
            <Tg on l="Báo cáo doanh thu tuần" s="Thứ Hai, 08:00" />
            <Tg l="Khách bỏ quên giỏ hàng" s="Tự động nhắc sau 3 giờ" />
          </section>
        </div>
        <div className="ws07-savebar"><span>Có 2 thay đổi chưa lưu</span><span className="ws07-abtn">Huỷ</span><span className="ws07-abtn ws07-abtn--pri">Lưu thay đổi</span></div>
      </div>
    </div>
  );
}

export function FashionAdmin({ page }: { page: string }) {
  switch (page) {
    case 'quan-tri/don': return <Shell page={page} title="Đơn hàng" sub="1.284 đơn trong tháng 12 · 104 đơn cần xử lý" actions={<><Btn ic="dl" t="Xuất Excel" /><Btn ic="plus" t="Tạo đơn" pri /></>}><Orders /></Shell>;
    case 'quan-tri/khach-hang': return <Shell page={page} title="Khách hàng" sub="3.740 khách · 312 hội viên Lụa" actions={<><Btn ic="dl" t="Xuất danh sách" /><Btn ic="plus" t="Thêm khách" pri /></>}><Customers /></Shell>;
    case 'quan-tri/noi-dung': return <Shell page={page} title="Nội dung" sub="Trang, tạp chí, lookbook và menu của website" actions={<><Btn ic="eye" t="Xem trước" /><Btn ic="plus" t="Tạo mới" pri /></>}><Content /></Shell>;
    case 'quan-tri/cai-dat': return <Shell page={page} title="Cài đặt" sub="Thiết lập cửa hàng Sương Atelier"><Settings /></Shell>;
    default: return <Shell page="quan-tri" title="Tổng quan" sub="Số liệu cập nhật lúc 09:48 · 18/12/2026" actions={<><Btn ic="dl" t="Báo cáo" /><Btn ic="plus" t="Thêm sản phẩm" pri /></>}><Dashboard /></Shell>;
  }
}
