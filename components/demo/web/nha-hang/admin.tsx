/** Quản trị nhà hàng "Sông Trăng" — dashboard chàm & vàng trăng: tổng quan, đặt bàn & đơn, khách hàng, nội dung, cài đặt. */
import Link from 'next/link';
import { DemoFx } from '../../fx';
import { AreaChart, Bars, Donut, Spark, initials } from './charts';
import { Moon, Plate } from './site';

const B = '/demo/web-nha-hang/';
const A = B + 'quan-tri/';
const C = { gold: '#d9a74a', coral: '#e2725b', jade: '#2f8f7a', ind: '#3b4aa8', lav: '#8e7cc3', sky: '#4a9fd8' };
const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });

const ICONS: Record<string, string> = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 20c0-3-2-5-5-5',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  cog: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .3-1.5-1.5L17 5l-3-1-1 2h-2L10 4 7 5l.5 2L6 8.5 4 8 3 11l2 1v0l-2 1 1 3 2-.3 1.5 1.5L7 19l3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
  plus: 'M12 5v14M5 12h14',
  filter: 'M4 5h16l-6 8v6l-4-2v-4z',
  dl: 'M12 4v11M7 10l5 5 5-5M5 20h14'
};
export function Ic({ n, className }: { n: string; className?: string }) {
  return <svg className={className || 'ws01-ic'} viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[n]} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

const SIDE = [['', 'Tổng quan', 'home'], ['don', 'Đặt bàn & đơn', 'cal', '12'], ['khach-hang', 'Khách hàng', 'users'], ['noi-dung', 'Nội dung', 'edit'], ['cai-dat', 'Cài đặt', 'cog']] as const;

function Shell({ page, title, crumb, actions, children }: { page: string; title: string; crumb: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="ws01 ws01-ad">
      <DemoFx />
      <aside className="ws01-sb">
        <Link className="ws01-sb__logo" href={A}><Moon className="ws01-sb__m" /><span><b>Sông Trăng</b><small>Bảng điều hành</small></span></Link>
        <nav className="ws01-sb__nav" aria-label="Quản trị">
          <p>Vận hành</p>
          {SIDE.map(([p, l, ic, badge]) => (
            <Link key={p} href={A + (p ? p + '/' : '')} aria-current={page === p ? 'page' : undefined}><Ic n={ic} /><span>{l}</span>{badge && <em>{badge}</em>}</Link>
          ))}
          <p>Kênh</p>
          <Link href={B}><Ic n="globe" /><span>Xem website</span></Link>
        </nav>
        <div className="ws01-sb__card">
          <div className="ws01-sb__lns" aria-hidden="true"><i /><i /><i /></div>
          <b>Đêm Rằm tháng Chạp</b>
          <small>48/60 chỗ đã đặt</small>
          <div className="ws01-bar"><i style={{ width: '80%' }} /></div>
        </div>
      </aside>
      <div className="ws01-main">
        <header className="ws01-tb">
          <div className="ws01-tb__t"><small>Sông Trăng / {crumb}</small><h1>{title}</h1></div>
          <label className="ws01-tb__s"><Ic n="search" /><input placeholder="Tìm khách, mã đặt bàn, món…" /><kbd>Ctrl K</kbd></label>
          <button className="ws01-tb__bell" type="button" aria-label="Thông báo"><Ic n="bell" /><i>5</i></button>
          <div className="ws01-tb__me"><span className="ws01-av ws01-av--gold">NH</span><span><b>Ngọc Hân</b><small>Quản lý ca tối</small></span></div>
        </header>
        {actions && <div className="ws01-acts">{actions}</div>}
        <div className="ws01-body">{children}</div>
      </div>
    </main>
  );
}

const Pill = ({ s }: { s: string }) => {
  const m: Record<string, string> = { 'Đã xác nhận': 'ok', 'Đã đến': 'jade', 'Chờ xác nhận': 'wait', 'Đã hủy': 'bad', 'Đang nấu': 'wait', 'Đang giao': 'ind', 'Hoàn tất': 'ok', 'Mới': 'ind', 'VIP': 'gold', 'Thân thiết': 'jade', 'Khách mới': 'ind', 'Ngủ đông': 'mute', 'Đã đăng': 'ok', 'Nháp': 'mute', 'Hẹn giờ': 'wait' };
  return <span className={`ws01-pill ws01-pill--${m[s] || 'mute'}`}>{s}</span>;
};
const Av = ({ n, v = 0 }: { n: string; v?: number }) => <span className={`ws01-av ws01-av--${['gold', 'coral', 'jade', 'ind', 'lav'][v % 5]}`}>{initials(n)}</span>;
const Tg = ({ on = true }: { on?: boolean }) => <label className="ws01-tg"><input type="checkbox" defaultChecked={on} /><i /></label>;

/* ---------- Tổng quan ---------- */
const REV = [32, 35, 31, 38, 42, 51, 56, 36, 34, 39, 41, 45, 58, 61, 38, 37, 42, 44, 48, 62, 66, 40, 41, 43, 47, 52, 68, 71, 46, 49];
const DEL = [8, 9, 7, 10, 11, 12, 14, 9, 9, 10, 12, 11, 15, 16, 10, 11, 12, 12, 13, 17, 18, 11, 12, 13, 13, 15, 19, 20, 14, 15];
function Dashboard() {
  const kpi = [
    ['Doanh thu hôm nay', '48.600.000 ₫', '+12,4%', [22, 28, 25, 31, 30, 36, 42, 48], C.gold],
    ['Lượt đặt bàn', '64', '+8 so với T6 trước', [40, 44, 39, 52, 49, 55, 58, 64], C.coral],
    ['Công suất bàn', '87%', 'Kín sân hiên', [60, 66, 70, 68, 75, 80, 84, 87], C.jade],
    ['Đánh giá trung bình', '4,9 ★', '36 đánh giá mới', [4.6, 4.7, 4.7, 4.8, 4.8, 4.9, 4.8, 4.9], C.lav]
  ] as const;
  return (
    <Shell page="" title="Chào buổi tối, Hân 🌙" crumb="Tổng quan" actions={<><span className="ws01-seg"><span>Hôm nay</span><span className="is-on">30 ngày</span><span>Quý</span><span>Năm</span></span><span className="ws01-acts__sp" /><button className="ws01-abtn ws01-abtn--ghost" type="button"><Ic n="dl" />Xuất báo cáo</button><Link className="ws01-abtn" href={A + 'don/'}><Ic n="plus" />Đặt bàn mới</Link></>}>
      <div className="ws01-hello" data-rv>
        <div><small>Thứ Sáu, 18/12/2026 · Hội An 24°C, trời quang</small><h2>Tối nay trăng tròn 87% — dự kiến kín bàn sân hiên lúc 19:00</h2><p>12 yêu cầu đặt bàn chờ xác nhận · 3 bàn sinh nhật · 1 tiệc thuyền 8 khách lúc 19:30</p></div>
        <div className="ws01-hello__art" aria-hidden="true"><Moon className="ws01-hello__m" /><i /><i /><i /></div>
      </div>
      <div className="ws01-kpis">
        {kpi.map(([t, v, s, data, c], i) => (
          <article key={t} className="ws01-card ws01-kpi" data-rv style={d(i * 80)}>
            <small>{t}</small><b>{v}</b><span className="ws01-kpi__d">{s}</span>
            <Spark className="ws01-kpi__sp" data={[...data]} color={c} />
          </article>
        ))}
      </div>
      <div className="ws01-g2">
        <article className="ws01-card" data-rv>
          <div className="ws01-card__h"><div><h3>Doanh thu 30 ngày</h3><small>triệu đồng · 19/11 – 18/12/2026</small></div><div className="ws01-lg"><span><i style={{ background: C.gold }} />Tại chỗ · 1,34 tỷ</span><span><i style={{ background: C.coral }} />Giao đi · 382 tr</span></div></div>
          <AreaChart className="ws01-chart" series={[{ data: REV, color: C.gold, name: 'tai-cho' }, { data: DEL, color: C.coral, name: 'giao' }]} labels={['19/11', '24/11', '29/11', '04/12', '09/12', '14/12', '18/12']} unit="tr" />
        </article>
        <article className="ws01-card" data-rv style={d(100)}>
          <div className="ws01-card__h"><div><h3>Nguồn đặt bàn</h3><small>tháng 12/2026</small></div></div>
          <div className="ws01-donut">
            <Donut className="ws01-donut__c" label="1.286" sub="lượt đặt" parts={[{ v: 42, color: C.gold }, { v: 26, color: C.jade }, { v: 18, color: C.coral }, { v: 14, color: C.lav }]} />
            <ul>{[['Website', 42, C.gold], ['Zalo OA', 26, C.jade], ['Google Maps', 18, C.coral], ['Gọi điện', 14, C.lav]].map(([n, v, c]) => <li key={n as string}><i style={{ background: c as string }} />{n}<b>{v}%</b></li>)}</ul>
          </div>
        </article>
      </div>
      <div className="ws01-g3">
        <article className="ws01-card" data-rv>
          <div className="ws01-card__h"><div><h3>Sơ đồ bàn tối nay</h3><small>Cập nhật 18:42</small></div><div className="ws01-lg"><span><i className="ws01-dot--busy" />Có khách</span><span><i className="ws01-dot--res" />Đã đặt</span><span><i className="ws01-dot--free" />Trống</span></div></div>
          <div className="ws01-floor">
            <div className="ws01-floor__river" aria-hidden="true">sông Hoài</div>
            {Array.from({ length: 24 }, (_, i) => {
              const s = [0, 1, 1, 0, 2, 1, 0, 0, 1, 2, 2, 0, 1, 0, 1, 1, 2, 0, 0, 1, 2, 1, 0, 1][i];
              return <span key={i} className={`ws01-tbl ws01-tbl--${['busy', 'res', 'free'][s]} ${i % 5 === 0 ? 'is-round' : ''}`}>{i < 8 ? 'S' : i < 16 ? 'L' : 'P'}{(i % 8) + 1}</span>;
            })}
          </div>
        </article>
        <article className="ws01-card" data-rv style={d(80)}>
          <div className="ws01-card__h"><div><h3>Món bán chạy</h3><small>7 ngày qua</small></div></div>
          <ul className="ws01-top">
            {[['Cao lầu lửa than', 412, 0], ['Cá thu nướng lá chuối', 318, 1], ['Gỏi hoa chuối tôm đất', 276, 2], ['Chè sen long nhãn', 241, 3], ['Bò lúc lắc tiêu xanh', 188, 4]].map(([n, v, p]) => (
              <li key={n as string}><Plate v={p as number} className="ws01-top__p" /><span><b>{n}</b><i style={{ width: `${((v as number) / 412) * 100}%` }} /></span><em>{v}</em></li>
            ))}
          </ul>
        </article>
        <article className="ws01-card" data-rv style={d(160)}>
          <div className="ws01-card__h"><div><h3>Sắp đến</h3><small>Đặt bàn trong 2 giờ tới</small></div><Link className="ws01-more" href={A + 'don/'}>Tất cả</Link></div>
          <ul className="ws01-up">
            {[['19:00', 'Phạm Thu Trang', '4 khách · S3 · Sinh nhật 🎂', 'Đã xác nhận'], ['19:15', 'David Wilson', '2 khách · S1 · Thực đơn nếm thử', 'Đã xác nhận'], ['19:30', 'Lê Hoàng Nam', '8 khách · Thuyền 2', 'Chờ xác nhận'], ['20:00', 'Võ Ngọc Mai', '3 khách · L4', 'Đã xác nhận'], ['20:30', 'Trịnh Gia Bảo', '6 khách · Phòng riêng', 'Chờ xác nhận']].map(([t, n, s, st], i) => (
              <li key={t}><time>{t}</time><Av n={n} v={i} /><span><b>{n}</b><small>{s}</small></span><Pill s={st} /></li>
            ))}
          </ul>
        </article>
      </div>
      <div className="ws01-g2 ws01-g2--rev">
        <article className="ws01-card" data-rv>
          <div className="ws01-card__h"><div><h3>Khách theo khung giờ</h3><small>trung bình tuần này</small></div></div>
          <Bars className="ws01-chart" data={[12, 28, 46, 64, 58, 41, 22]} labels={['17h', '18h', '19h', '20h', '21h', '22h', '23h']} color={C.ind} hi={3} hiColor={C.gold} />
        </article>
        <article className="ws01-card" data-rv style={d(100)}>
          <div className="ws01-card__h"><div><h3>Đánh giá mới</h3><small>Google · TripAdvisor · Website</small></div></div>
          <ul className="ws01-revs">
            {[['Minh Anh', 'Không gian bên sông quá thơ, phục vụ rất tinh tế. Sẽ quay lại dịp Tết!', 'Google · 2 giờ trước'], ['Sarah L.', 'Best cao lầu in Hội An, the tasting menu was unforgettable.', 'TripAdvisor · hôm qua'], ['Quốc Bảo', 'Tiệc thuyền tuyệt vời, chỉ tiếc trời hơi gió.', 'Website · hôm qua']].map(([n, q, s], i) => (
              <li key={n}><Av n={n} v={i + 2} /><div><p><b>{n}</b><span className="ws01-stars">{i === 2 ? '★★★★☆' : '★★★★★'}</span></p><p>{q}</p><small>{s}</small></div></li>
            ))}
          </ul>
        </article>
      </div>
    </Shell>
  );
}

/* ---------- Đặt bàn & đơn ---------- */
const ZONES = ['Sân hiên sát sông', 'Tầng lầu ngắm phố', 'Phòng riêng', 'Thuyền trên sông'];
const SLOTS: [number, number, number, string, string, string][] = [
  // zone, startCol (0 = 17:00, mỗi cột 30 phút), span, tên, chi tiết, kiểu
  [0, 1, 3, 'Phạm Thu Trang', '4 khách · S3', 'ok'], [0, 4, 3, 'David Wilson', '2 · S1', 'ok'], [0, 7, 4, 'Ng. Thảo Vy', '5 · S5', 'wait'], [0, 2, 2, 'Kim Ji-woo', '2 · S7', 'ok'],
  [1, 0, 3, 'Đoàn Khánh Linh', '3 · L2', 'jade'], [1, 3, 4, 'Võ Ngọc Mai', '3 · L4', 'ok'], [1, 8, 3, 'Hồ Tấn Phát', '6 · L6', 'wait'],
  [2, 4, 5, 'Trịnh Gia Bảo', '6 khách · tiệc công ty', 'wait'], [2, 0, 3, 'Lưu Bích Ngọc', '10 · sinh nhật', 'jade'],
  [3, 5, 4, 'Lê Hoàng Nam', 'Thuyền 2 · 8 khách', 'gold'], [3, 1, 3, 'Anna Müller', 'Thuyền 1 · 2 khách', 'ok']
];
function Orders() {
  return (
    <Shell page="don" title="Đặt bàn & đơn" crumb="Đặt bàn & đơn" actions={<><span className="ws01-seg"><span className="is-on">Đặt bàn</span><span>Giao đi · 9</span><span>Tiệc & sự kiện</span></span><span className="ws01-acts__sp" /><button className="ws01-abtn ws01-abtn--ghost" type="button"><Ic n="filter" />Lọc</button><button className="ws01-abtn" type="button"><Ic n="plus" />Tạo đặt bàn</button></>}>
      <div className="ws01-days" data-rv>
        {[['T2', '14', 'Nghỉ'], ['T3', '15', '38'], ['T4', '16', '41'], ['T5', '17', '52'], ['T6', '18', '64'], ['T7', '19', '71'], ['CN', '20', '58']].map(([w, n, c], i) => (
          <span key={n} className={i === 4 ? 'is-on' : ''}><small>{w}</small><b>{n}</b><em>{c === 'Nghỉ' ? c : c + ' bàn'}</em></span>
        ))}
      </div>
      <article className="ws01-card ws01-tlv" data-rv>
        <div className="ws01-card__h"><div><h3>Dòng thời gian · Thứ Sáu 18/12</h3><small>64 lượt đặt · 212 khách · công suất 87%</small></div><div className="ws01-lg"><span><i style={{ background: C.jade }} />Đã đến</span><span><i style={{ background: C.ind }} />Đã xác nhận</span><span><i style={{ background: C.gold }} />Tiệc thuyền</span><span><i style={{ background: C.coral }} />Chờ xác nhận</span></div></div>
        <div className="ws01-tlv__scroll">
          <div className="ws01-tlv__grid">
            <span className="ws01-tlv__corner">Khu vực</span>
            {Array.from({ length: 12 }, (_, i) => <span key={i} className="ws01-tlv__hr">{17 + Math.floor(i / 2)}:{i % 2 ? '30' : '00'}</span>)}
            {ZONES.map((z, zi) => (
              <div key={z} className="ws01-tlv__row" style={{ gridRow: zi + 2 }}>
                <span className="ws01-tlv__z">{z}</span>
                {SLOTS.filter(s => s[0] === zi).map(([, st, sp, n, info, k], i) => (
                  <span key={n} className={`ws01-tlv__b ws01-tlv__b--${k}`} style={{ gridColumn: `${st + 2} / span ${sp}`, gridRow: (i % 2) + 1 }}><b>{n}</b><small>{info}</small></span>
                ))}
              </div>
            ))}
            <span className="ws01-tlv__now" style={{ left: 'calc(150px + (100% - 150px) * 3.4 / 12)' }}><em>18:42</em></span>
          </div>
        </div>
      </article>
      <div className="ws01-kanban">
        {[
          ['Mới', C.ind, [['#GH-2381', 'Bùi Văn Tâm', '2 cao lầu · 1 chè sen', '445.000', '18:40'], ['#GH-2382', 'Ng. Hải Yến', 'Mâm sum vầy (4 người)', '2.900.000', '18:41']]],
          ['Đang nấu', C.gold, [['#GH-2377', 'Trần Thu Hà', 'Cá thu nướng · cơm', '380.000', '18:22'], ['#GH-2378', 'Phan Đức', '3 bánh xèo · nem lụi', '570.000', '18:25'], ['#GH-2379', 'Mai Lan', 'Mì Quảng chay x2', '290.000', '18:30']]],
          ['Đang giao', C.coral, [['#GH-2372', 'Đỗ Quang', 'GrabFood · 4 món', '820.000', '18:05'], ['#GH-2374', 'Hà My', 'ShopeeFood · 2 món', '330.000', '18:12']]],
          ['Hoàn tất', C.jade, [['#GH-2369', 'Lý Kiến', '5 món · tip 50k', '1.120.000', '17:48'], ['#GH-2370', 'Châu Anh', 'Combo đôi', '650.000', '17:52']]]
        ].map(([col, c, cards], ci) => (
          <section key={col as string} className="ws01-kb" data-rv style={d(ci * 80)}>
            <h3><i style={{ background: c as string }} />{col as string}<em>{(cards as string[][]).length}</em></h3>
            {(cards as string[][]).map(([id, n, it, p, t], i) => (
              <article key={id} className="ws01-kb__c">
                <p><b>{id}</b><time>{t}</time></p>
                <div className="ws01-kb__who"><Av n={n} v={i + ci} /><span>{n}</span></div>
                <small>{it}</small>
                <p><strong>{p} ₫</strong>{ci === 1 && <span className="ws01-kb__eta">~ {8 + i * 4} phút</span>}</p>
              </article>
            ))}
          </section>
        ))}
      </div>
      <article className="ws01-card" data-rv>
        <div className="ws01-card__h"><div><h3>Danh sách đặt bàn</h3><small>Hiển thị 8 / 64</small></div><label className="ws01-mini-s"><Ic n="search" /><input placeholder="Tìm tên, SĐT…" /></label></div>
        <div className="ws01-tw">
          <table className="ws01-tbl-t">
            <thead><tr><th>Mã</th><th>Khách</th><th>Giờ</th><th>Khách</th><th>Khu / bàn</th><th>Nguồn</th><th>Ghi chú</th><th>Cọc</th><th>Trạng thái</th></tr></thead>
            <tbody>
              {[
                ['DB-1842', 'Phạm Thu Trang', '19:00', 4, 'Sân hiên · S3', 'Website', 'Sinh nhật, cần nến', '—', 'Đã xác nhận'],
                ['DB-1843', 'David Wilson', '19:15', 2, 'Sân hiên · S1', 'Google', 'Thực đơn nếm thử', '—', 'Đã xác nhận'],
                ['DB-1844', 'Lê Hoàng Nam', '19:30', 8, 'Thuyền 2', 'Zalo OA', 'Cầu hôn 💍', '1.440.000', 'Chờ xác nhận'],
                ['DB-1838', 'Đoàn Khánh Linh', '17:00', 3, 'Tầng lầu · L2', 'Gọi điện', 'Ăn chay 1 người', '—', 'Đã đến'],
                ['DB-1845', 'Võ Ngọc Mai', '20:00', 3, 'Tầng lầu · L4', 'Website', '', '—', 'Đã xác nhận'],
                ['DB-1846', 'Trịnh Gia Bảo', '20:30', 6, 'Phòng riêng', 'Website', 'Hóa đơn VAT', '1.200.000', 'Chờ xác nhận'],
                ['DB-1839', 'Kim Ji-woo', '18:00', 2, 'Sân hiên · S7', 'Google', 'Dị ứng đậu phộng', '—', 'Đã đến'],
                ['DB-1840', 'Hoàng Tuấn', '18:30', 4, 'Sân hiên · S2', 'Zalo OA', '', '—', 'Đã hủy']
              ].map(([id, n, t, g, z, s, note, dep, st], i) => (
                <tr key={id as string}><td><code>{id}</code></td><td><span className="ws01-who"><Av n={n as string} v={i} /><b>{n}</b></span></td><td>{t}</td><td>{g}</td><td>{z}</td><td>{s}</td><td className="ws01-muted">{note || '—'}</td><td>{dep}</td><td><Pill s={st as string} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </Shell>
  );
}

/* ---------- Khách hàng ---------- */
const CUS = [
  ['Phạm Thu Trang', '0905 118 226', 24, '38.400.000', '18/12/2026', 'VIP', 'Bàn S3, rượu nếp'],
  ['David Wilson', '+61 412 880 193', 3, '6.250.000', '18/12/2026', 'Khách mới', 'Tasting menu'],
  ['Lê Hoàng Nam', '0914 552 870', 11, '21.900.000', '02/12/2026', 'Thân thiết', 'Thuyền riêng'],
  ['Nguyễn Thảo Vy', '0935 027 441', 18, '29.750.000', '11/12/2026', 'VIP', 'Ăn chay'],
  ['Kim Ji-woo', '+82 10 4821 0912', 2, '2.180.000', '18/12/2026', 'Khách mới', 'Dị ứng đậu phộng'],
  ['Trịnh Gia Bảo', '0988 340 112', 7, '15.600.000', '24/11/2026', 'Thân thiết', 'Hóa đơn VAT'],
  ['Hồ Tấn Phát', '0903 662 015', 1, '1.250.000', '03/06/2026', 'Ngủ đông', '—'],
  ['Võ Ngọc Mai', '0947 208 559', 9, '12.300.000', '28/11/2026', 'Thân thiết', 'Bàn tầng lầu']
] as const;
function Customers() {
  return (
    <Shell page="khach-hang" title="Khách hàng" crumb="Khách hàng" actions={<><span className="ws01-seg"><span className="is-on">Tất cả · 3.482</span><span>VIP · 214</span><span>Thân thiết · 968</span><span>Ngủ đông · 640</span></span><span className="ws01-acts__sp" /><button className="ws01-abtn ws01-abtn--ghost" type="button"><Ic n="dl" />Xuất Excel</button><button className="ws01-abtn" type="button"><Ic n="plus" />Thêm khách</button></>}>
      <div className="ws01-segs">
        {[['VIP', '214', 'chi tiêu > 20 triệu/năm', C.gold, [3, 4, 4, 5, 6, 6, 7]], ['Thân thiết', '968', 'từ 5 lượt ghé', C.jade, [5, 6, 6, 7, 8, 8, 9]], ['Khách mới tháng 12', '182', '+24% so với T11', C.ind, [2, 3, 5, 4, 6, 7, 9]], ['Ngủ đông', '640', 'trên 120 ngày chưa quay lại', C.coral, [9, 8, 8, 7, 7, 6, 6]]].map(([t, v, s, c, data], i) => (
          <article key={t as string} className="ws01-card ws01-segc" data-rv style={{ ...d(i * 80), ['--c' as string]: c as string }}>
            <small>{t as string}</small><b>{v as string}</b><span>{s as string}</span><Spark className="ws01-segc__sp" data={data as number[]} color={c as string} fill={false} />
          </article>
        ))}
      </div>
      <div className="ws01-g2 ws01-g2--cus">
        <article className="ws01-card" data-rv>
          <div className="ws01-card__h"><div><h3>Danh sách khách</h3><small>Sắp xếp theo lần ghé gần nhất</small></div><label className="ws01-mini-s"><Ic n="search" /><input placeholder="Tên, SĐT, ghi chú…" /></label></div>
          <div className="ws01-filters"><span>Hạng: Tất cả ▾</span><span>Nguồn: Tất cả ▾</span><span>Sinh nhật trong tháng</span><span>Có dị ứng</span></div>
          <div className="ws01-tw">
            <table className="ws01-tbl-t">
              <thead><tr><th><input type="checkbox" aria-label="Chọn tất cả" /></th><th>Khách hàng</th><th>Lượt ghé</th><th>Tổng chi tiêu</th><th>Lần gần nhất</th><th>Hạng</th><th>Sở thích</th></tr></thead>
              <tbody>
                {CUS.map(([n, ph, v, sp, last, tier, pref], i) => (
                  <tr key={n} className={i === 0 ? 'is-sel' : ''}><td><input type="checkbox" defaultChecked={i === 0} aria-label={n} /></td><td><span className="ws01-who"><Av n={n} v={i} /><span><b>{n}</b><small>{ph}</small></span></span></td><td>{v}</td><td><b>{sp} ₫</b></td><td>{last}</td><td><Pill s={tier} /></td><td className="ws01-muted">{pref}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
        <aside className="ws01-card ws01-prof" data-rv style={d(120)}>
          <div className="ws01-prof__top"><span className="ws01-av ws01-av--gold ws01-av--xl">TT</span><h3>Phạm Thu Trang</h3><small>Khách từ 03/2019 · Đà Nẵng</small><Pill s="VIP" /></div>
          <div className="ws01-prof__nums"><span><b>24</b><small>lượt ghé</small></span><span><b>38,4tr</b><small>chi tiêu</small></span><span><b>1.600k</b><small>TB/lần</small></span></div>
          <h4>Chi tiêu 12 tháng</h4>
          <Bars className="ws01-chart" data={[2, 1.6, 3.2, 2.4, 1.8, 4.1, 2.2, 3.5, 2.8, 1.9, 3.6, 4.4]} labels={['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']} color={C.lav} hi={11} hiColor={C.gold} />
          <h4>Ghi chú phục vụ</h4>
          <ul className="ws01-prof__tags"><li>Bàn S3 sát sông</li><li>Rượu nếp cẩm</li><li>Không hành</li><li>Sinh nhật 18/12</li></ul>
          <h4>Hoạt động</h4>
          <ol className="ws01-act">
            <li><i style={{ background: C.gold }} /><span><b>Đặt bàn 4 khách</b> — tối nay 19:00, sinh nhật<small>Website · 2 ngày trước</small></span></li>
            <li><i style={{ background: C.jade }} /><span><b>Đánh giá 5★</b> trên Google<small>11/12/2026</small></span></li>
            <li><i style={{ background: C.ind }} /><span><b>Nhận voucher</b> sinh nhật 500.000 ₫<small>01/12/2026</small></span></li>
          </ol>
        </aside>
      </div>
    </Shell>
  );
}

/* ---------- Nội dung ---------- */
function Content() {
  return (
    <Shell page="noi-dung" title="Nội dung website" crumb="Nội dung" actions={<><span className="ws01-seg"><span>Trang</span><span className="is-on">Bài viết</span><span>Thực đơn</span><span>Thư viện ảnh</span></span><span className="ws01-acts__sp" /><button className="ws01-abtn ws01-abtn--ghost" type="button">Xem trước</button><button className="ws01-abtn" type="button">Đăng bài</button></>}>
      <div className="ws01-cms">
        <aside className="ws01-card ws01-cms__list" data-rv>
          <label className="ws01-mini-s"><Ic n="search" /><input placeholder="Tìm bài viết…" /></label>
          {[['Hai trăm hoa đăng và một đêm Rằm tháng Chạp', 'Nháp', 'Sửa 4 phút trước'], ['Mùa cá thu Cửa Đại đã về', 'Đã đăng', '12/12 · 1.284 lượt xem'], ['Cách ủ nước mắm gừng 90 ngày', 'Đã đăng', '08/12 · 2.031 lượt xem'], ['Thực đơn Tết Bính Ngọ 2027', 'Hẹn giờ', 'Đăng 05/01/2027 08:00'], ['Đêm hoa đăng tháng 11', 'Đã đăng', '02/12 · 946 lượt xem']].map(([t, s, m], i) => (
            <div key={t} className={`ws01-cms__it ${i === 0 ? 'is-on' : ''}`}><b>{t}</b><p><Pill s={s} /><small>{m}</small></p></div>
          ))}
        </aside>
        <article className="ws01-card ws01-ed" data-rv style={d(80)}>
          <div className="ws01-ed__bar">
            {['H1', 'H2', 'B', 'I', 'U', '❝', '≡', '🔗', '🖼', '▶', '⋯'].map(b => <button key={b} type="button">{b}</button>)}
            <span className="ws01-ed__saved">● Đã lưu tự động</span>
          </div>
          <div className="ws01-ed__cover" aria-hidden="true"><Moon className="ws01-ed__m" /><div className="ws01-ed__lns"><i /><i /><i /><i /></div><span>Ảnh bìa · 1600×900 · Thay ảnh</span></div>
          <input className="ws01-ed__title" defaultValue="Hai trăm hoa đăng và một đêm Rằm tháng Chạp" aria-label="Tiêu đề" />
          <div className="ws01-ed__blocks">
            <div className="ws01-blk"><span className="ws01-blk__h">⋮⋮ Đoạn văn</span><p>Chuẩn bị cho đêm tiệc lớn nhất năm: từ việc gấp hoa đăng bằng giấy dó, chọn bài dân ca, đến thực đơn 11 món được bếp trưởng thử nghiệm suốt ba tuần.</p></div>
            <div className="ws01-blk ws01-blk--on"><span className="ws01-blk__h">⋮⋮ Trích dẫn</span><blockquote>“Mỗi hoa đăng là một lời chúc — năm nay chúng tôi muốn thả hai trăm lời chúc cùng lúc.” <cite>— Bếp trưởng Minh Khoa</cite></blockquote></div>
            <div className="ws01-blk"><span className="ws01-blk__h">⋮⋮ Thư viện ảnh · 3 ảnh</span><div className="ws01-blk__gal"><Plate v={1} /><Plate v={2} /><Plate v={4} /></div></div>
            <div className="ws01-blk ws01-blk--add">+ Thêm khối: Đoạn văn · Ảnh · Món ăn · Nút đặt bàn · Video</div>
          </div>
        </article>
        <aside className="ws01-cms__side">
          <div className="ws01-card" data-rv style={d(140)}>
            <h3>Xuất bản</h3>
            <dl className="ws01-dl"><dt>Trạng thái</dt><dd><Pill s="Nháp" /></dd><dt>Chuyên mục</dt><dd>Sự kiện</dd><dt>Tác giả</dt><dd>Trần Minh Khoa</dd><dt>Hẹn giờ</dt><dd>20/12/2026 · 07:00</dd></dl>
            <div className="ws01-phone" aria-hidden="true"><div className="ws01-phone__in"><div className="ws01-phone__cover"><Moon className="ws01-phone__m" /></div><b>Hai trăm hoa đăng và một đêm…</b><i /><i /><i /><span>Đặt bàn</span></div></div>
          </div>
          <div className="ws01-card" data-rv style={d(200)}>
            <h3>SEO <span className="ws01-score">86</span></h3>
            <div className="ws01-serp"><small>songtrang.vn › nhat-ky-bep</small><b>Đêm Rằm tháng Chạp — tiệc hoa đăng bên sông Hoài</b><p>Thực đơn 11 món, 200 hoa đăng và nhạc dân ca xứ Quảng. Chỉ 60 chỗ…</p></div>
            <ul className="ws01-chk"><li className="is-ok">Từ khóa trong tiêu đề</li><li className="is-ok">Mô tả 148/160 ký tự</li><li>Thêm alt cho 1 ảnh</li></ul>
          </div>
        </aside>
      </div>
      <div className="ws01-g2 ws01-g2--rev">
        <article className="ws01-card" data-rv>
          <div className="ws01-card__h"><div><h3>Thực đơn trên website</h3><small>Bật/tắt “còn món” cập nhật ngay</small></div><button className="ws01-abtn ws01-abtn--ghost" type="button"><Ic n="plus" />Thêm món</button></div>
          <div className="ws01-tw">
            <table className="ws01-tbl-t">
              <thead><tr><th>Món</th><th>Nhóm</th><th>Giá</th><th>Nhãn</th><th>Còn món</th></tr></thead>
              <tbody>{[['Cao lầu lửa than', 'Món chính', '185.000', 'Đặc trưng', true, 0], ['Cá thu nướng lá chuối', 'Món chính', '320.000', '—', true, 1], ['Gỏi hoa chuối tôm đất', 'Khai vị', '165.000', 'Đặc trưng', true, 2], ['Chè sen long nhãn', 'Tráng miệng', '75.000', '—', false, 3], ['Mì Quảng nấm rừng', 'Món chay', '145.000', 'Chay', true, 4]].map(([n, g, p, t, on, v]) => (
                <tr key={n as string}><td><span className="ws01-who"><Plate v={v as number} className="ws01-who__p" /><b>{n}</b></span></td><td>{g}</td><td>{p} ₫</td><td>{t}</td><td><Tg on={on as boolean} /></td></tr>
              ))}</tbody>
            </table>
          </div>
        </article>
        <article className="ws01-card" data-rv style={d(100)}>
          <div className="ws01-card__h"><div><h3>Thư viện ảnh</h3><small>248 tệp · 1,2 GB / 5 GB</small></div><button className="ws01-abtn ws01-abtn--ghost" type="button">Tải lên</button></div>
          <div className="ws01-media">{[0, 1, 2, 3, 4, 5, 6, 7].map(i => <figure key={i} className={`ws01-media__it ws01-post__art--${i % 6} ${i === 2 ? 'is-sel' : ''}`}><Plate v={i} /></figure>)}</div>
        </article>
      </div>
    </Shell>
  );
}

/* ---------- Cài đặt ---------- */
function Settings() {
  return (
    <Shell page="cai-dat" title="Cài đặt" crumb="Cài đặt" actions={<><span className="ws01-seg"><span className="is-on">Chung</span><span>Đặt bàn</span><span>Thanh toán</span><span>Nhân sự</span><span>Tích hợp</span></span><span className="ws01-acts__sp" /><button className="ws01-abtn" type="button">Lưu thay đổi</button></>}>
      <div className="ws01-set-g">
        <article className="ws01-card" data-rv>
          <h3>Thương hiệu</h3>
          <div className="ws01-brand">
            <div className="ws01-brand__logo"><Moon className="ws01-brand__m" /><small>Logo · SVG</small></div>
            <div className="ws01-fields">
              <label><small>Tên nhà hàng</small><input defaultValue="Sông Trăng Riverside" /></label>
              <label><small>Khẩu hiệu</small><input defaultValue="Bữa tối chậm rãi dưới ánh trăng phố Hội" /></label>
            </div>
          </div>
          <h4>Màu chủ đạo</h4>
          <div className="ws01-sw">{['#141a3d', '#d9a74a', '#e2725b', '#2f8f7a', '#f5ecd9', '#8e7cc3'].map((c, i) => <span key={c} className={i === 1 ? 'is-on' : ''} style={{ background: c }} title={c} />)}<span className="ws01-sw__add">+</span></div>
          <h4>Phông chữ</h4>
          <div className="ws01-fonts"><span className="is-on"><b style={{ fontFamily: 'var(--f-cormorant)' }}>Aa</b>Cormorant</span><span><b style={{ fontFamily: 'var(--f-playfair)' }}>Aa</b>Playfair</span><span><b style={{ fontFamily: 'var(--f-prata)' }}>Aa</b>Prata</span></div>
        </article>
        <article className="ws01-card" data-rv style={d(80)}>
          <h3>Giờ mở cửa & sức chứa</h3>
          <ul className="ws01-hrs">
            {[['Thứ Hai', '', false], ['Thứ Ba', '17:00 – 22:30', true], ['Thứ Tư', '17:00 – 22:30', true], ['Thứ Năm', '17:00 – 22:30', true], ['Thứ Sáu', '17:00 – 23:30', true], ['Thứ Bảy', '17:00 – 23:30', true], ['Chủ Nhật', '11:00 – 14:00, 17:00 – 22:30', true]].map(([dd, h, on]) => (
              <li key={dd as string}><Tg on={on as boolean} /><b>{dd}</b><span>{on ? h : 'Nghỉ'}</span></li>
            ))}
          </ul>
          <div className="ws01-fields ws01-fields--3">
            <label><small>Số bàn</small><input defaultValue="38" /></label>
            <label><small>Khách tối đa / ca</small><input defaultValue="140" /></label>
            <label><small>Giữ bàn (phút)</small><input defaultValue="15" /></label>
          </div>
        </article>
        <article className="ws01-card" data-rv>
          <div className="ws01-card__h"><div><h3>Người dùng & phân quyền</h3><small>6 / 10 tài khoản</small></div><button className="ws01-abtn ws01-abtn--ghost" type="button"><Ic n="plus" />Mời</button></div>
          <ul className="ws01-users">
            {[['Nguyễn Thị Hạnh', 'Chủ sở hữu', 'hanh@songtrang.vn'], ['Ngọc Hân', 'Quản lý', 'han@songtrang.vn'], ['Trần Minh Khoa', 'Bếp trưởng', 'khoa@songtrang.vn'], ['Lê Bảo Châu', 'Lễ tân', 'chau@songtrang.vn'], ['Phạm Gia Huy', 'Biên tập nội dung', 'huy@songtrang.vn']].map(([n, r, e], i) => (
              <li key={n}><Av n={n} v={i} /><span><b>{n}</b><small>{e}</small></span><select defaultValue={r} aria-label="Vai trò">{['Chủ sở hữu', 'Quản lý', 'Bếp trưởng', 'Lễ tân', 'Biên tập nội dung'].map(o => <option key={o}>{o}</option>)}</select></li>
            ))}
          </ul>
        </article>
        <article className="ws01-card" data-rv style={d(80)}>
          <h3>Tích hợp</h3>
          <div className="ws01-integ">
            {[['Zalo OA', 'Xác nhận đặt bàn tự động', true, '#0068ff'], ['Google Business', 'Đồng bộ giờ & đánh giá', true, '#ea4335'], ['VNPAY', 'Thu cọc tiệc thuyền', true, '#d71920'], ['MoMo', 'Thanh toán QR', false, '#a50064'], ['GrabFood', 'Nhận đơn giao đi', true, '#00b14f'], ['ShopeeFood', 'Nhận đơn giao đi', false, '#ee4d2d']].map(([n, s, on, c]) => (
              <div key={n as string} className="ws01-integ__it"><i style={{ background: c as string }}>{(n as string)[0]}</i><span><b>{n}</b><small>{s}</small></span><Tg on={on as boolean} /></div>
            ))}
          </div>
        </article>
        <article className="ws01-card ws01-set-g__full" data-rv>
          <h3>Thông báo</h3>
          <div className="ws01-tw">
            <table className="ws01-tbl-t ws01-noti">
              <thead><tr><th>Sự kiện</th><th>Email</th><th>Zalo</th><th>Ứng dụng</th><th>SMS</th></tr></thead>
              <tbody>{[['Đặt bàn mới', 1, 1, 1, 0], ['Khách hủy bàn', 1, 1, 1, 1], ['Đơn giao đi mới', 0, 1, 1, 0], ['Đánh giá dưới 4★', 1, 1, 0, 0], ['Báo cáo doanh thu cuối ngày', 1, 0, 0, 0]].map(([n, ...v]) => (
                <tr key={n as string}><td>{n}</td>{v.map((x, i) => <td key={i}><Tg on={!!x} /></td>)}</tr>
              ))}</tbody>
            </table>
          </div>
        </article>
      </div>
    </Shell>
  );
}

export function NhaHangAdmin({ page }: { page: string }) {
  switch (page) {
    case 'quan-tri/don': return <Orders />;
    case 'quan-tri/khach-hang': return <Customers />;
    case 'quan-tri/noi-dung': return <Content />;
    case 'quan-tri/cai-dat': return <Settings />;
    default: return <Dashboard />;
  }
}
