/** Quản trị "Nhịp Club" — tổng quan, check-in & lịch, hội viên, nội dung, cài đặt (giao diện tĩnh). CSS: app/demo/web/web-gym-spa.css (.ws04-ad*) */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DemoFx } from '../../fx';
import { Area, B, Bars, Donut, Ico, Logo, Ring, Spark, d, ini } from './ui';

const MENU: [string, string, string, string?][] = [['quan-tri', 'Tổng quan', 'grid'], ['quan-tri/don', 'Check-in & lịch', 'cal', '63'], ['quan-tri/khach-hang', 'Hội viên', 'users'], ['quan-tri/noi-dung', 'Nội dung', 'edit'], ['quan-tri/cai-dat', 'Cài đặt', 'cog']];
const C = { v: '#7b5cff', p: '#ff8f73', m: '#3fcfae', s: '#f5b94a', i: '#5aa9ff' };

type St = 'on' | 'in' | 'wait' | 'warn' | 'off' | 'new' | 'draft';
const ST: Record<St, string> = { on: 'Đang hoạt động', in: 'Đang tập', wait: 'Chờ xác nhận', warn: 'Sắp hết hạn', off: 'Đã huỷ', new: 'Mới', draft: 'Bản nháp' };
const Pill = ({ s, children }: { s: St; children?: ReactNode }) => <span className={`ws04-pill ws04-pill--${s}`}>{children ?? ST[s]}</span>;
const Av = ({ n, h = 0 }: { n: string; h?: number }) => <span className={`ws04-aav ws04-aav--${h % 5}`}>{ini(n)}</span>;
const Btn = ({ i, children, ghost }: { i?: string; children: ReactNode; ghost?: boolean }) => <button type="button" className={`ws04-abtn${ghost ? ' ws04-abtn--ghost' : ''}`}>{i && <Ico n={i} s={16} />}{children}</button>;
const Card = ({ title, extra, className = '', children, delay = 0 }: { title?: string; extra?: ReactNode; className?: string; children: ReactNode; delay?: number }) => (
  <section className={`ws04-card ${className}`} data-rv="" style={d(delay)}>
    {title && <header className="ws04-card__h"><h2>{title}</h2>{extra}</header>}
    {children}
  </section>
);
const Tabs = ({ items, on = 0 }: { items: string[]; on?: number }) => <div className="ws04-tabs" role="tablist">{items.map((t, i) => <span key={t} role="tab" aria-selected={i === on} className={i === on ? 'is-on' : ''}>{t}</span>)}</div>;
const Toggle = ({ on }: { on?: boolean }) => <span className={`ws04-tg${on ? ' is-on' : ''}`} role="switch" aria-checked={!!on}><i /></span>;

function Shell({ page, title, sub, actions, children }: { page: string; title: string; sub: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <main className="ws04 ws04-ad">
      <DemoFx />
      <aside className="ws04-ad__side">
        <Link href={`${B}quan-tri/`} className="ws04-ad__brand"><Logo light /><small>Studio OS</small></Link>
        <p className="ws04-ad__grp">Vận hành</p>
        <nav className="ws04-ad__menu">
          {MENU.map(([p, l, i, b]) => <Link key={p} href={`${B}${p}/`} aria-current={p === page ? 'page' : undefined} title={l}><Ico n={i} /><span>{l}</span>{b && <em>{b}</em>}</Link>)}
        </nav>
        <div className="ws04-ad__now">
          <p>Đang ở câu lạc bộ</p>
          <b>63<small> / 180</small></b>
          <div className="ws04-ad__meter"><i style={{ width: '35%' }} /></div>
          <small>Sauna 7/12 · Bể lạnh 2/6</small>
        </div>
        <Link href={B} className="ws04-ad__site"><Ico n="ext" /><span>Xem website</span></Link>
      </aside>
      <div className="ws04-ad__main">
        <header className="ws04-ad__top">
          <label className="ws04-ad__search"><Ico n="search" s={16} /><input placeholder="Tìm hội viên, mã thẻ, lớp học…" /><kbd>Ctrl K</kbd></label>
          <div className="ws04-ad__tools">
            <span className="ws04-ad__branch"><i />Thảo Điền</span>
            <button type="button" className="ws04-ad__icon" aria-label="Thông báo"><Ico n="bell" /><i /></button>
            <span className="ws04-ad__me"><span className="ws04-aav ws04-aav--2">LT</span><span><b>Lâm Thảo</b><small>Quản lý câu lạc bộ</small></span></span>
          </div>
        </header>
        <div className="ws04-ad__head">
          <div><p className="ws04-ad__crumb">Nhịp Club / {MENU.find(m => m[0] === page)?.[1]}</p><h1>{title}</h1><p>{sub}</p></div>
          {actions && <div className="ws04-ad__acts">{actions}</div>}
        </div>
        <div className="ws04-ad__body">{children}</div>
      </div>
    </main>
  );
}

/* ---------- Tổng quan ---------- */
function Overview() {
  const kpis: [string, string, string, string, number[], string][] = [
    ['Doanh thu tháng 12', '1,86 tỷ', '+14,2%', C.v, [40, 44, 42, 50, 55, 53, 61, 66, 70], 'card'],
    ['Lượt check-in hôm nay', '412', '+8,1%', C.p, [20, 32, 28, 40, 38, 46, 44, 52, 58], 'qr'],
    ['Hội viên hoạt động', '3.418', '+126', C.m, [30, 31, 33, 34, 34, 36, 37, 39, 41], 'users'],
    ['Công suất khu nhiệt', '78%', '+5 điểm', C.s, [50, 58, 54, 62, 70, 66, 72, 75, 78], 'flame'],
  ];
  return (
    <Shell page="quan-tri" title="Chào buổi sáng, Thảo" sub="Thứ Sáu, 18/12/2026 · Cơ sở Thảo Điền đang chạy êm — 3 lớp đầy chỗ, 2 việc cần bạn xem." actions={<><Btn ghost i="down">Xuất báo cáo</Btn><Btn i="plus">Thêm hội viên</Btn></>}>
      <div className="ws04-kpis">
        {kpis.map(([l, v, ch, c, s, i], k) => (
          <div key={l} className="ws04-kpi" data-rv="" style={{ ...d(k * 80), ['--c' as string]: c }}>
            <div className="ws04-kpi__h"><span className="ws04-kpi__ic"><Ico n={i} s={17} /></span><span>{l}</span></div>
            <b>{v}</b>
            <div className="ws04-kpi__f"><em>▲ {ch}</em><small>so với tháng 11</small></div>
            <Spark v={s} c={c} />
          </div>
        ))}
      </div>
      <div className="ws04-g ws04-g--21">
        <Card title="Doanh thu theo tuần" extra={<div className="ws04-legend"><span style={{ ['--c' as string]: C.v }}>Gói tập</span><span style={{ ['--c' as string]: C.p }}>Spa & trị liệu</span><Tabs items={['8 tuần', 'Quý', 'Năm']} /></div>} delay={100}>
          <div className="ws04-area__wrap"><Area a={[180, 210, 196, 240, 262, 250, 290, 318]} b={[90, 96, 120, 110, 140, 152, 148, 176]} labels={['T44', 'T45', 'T46', 'T47', 'T48', 'T49', 'T50', 'T51']} /><span className="ws04-tip"><b>T49 · 402 triệu</b><small>Gói tập 250 tr · Spa 152 tr</small></span></div>
        </Card>
        <Card title="Cơ cấu hội viên" delay={180}>
          <div className="ws04-dn">
            <Donut parts={[[46, C.v], [28, C.p], [16, C.m], [10, C.s]]} label="3.418" sub="hội viên" />
            <ul>{[['Nhịp Trọn', '46%', C.v], ['Nhịp Mở', '28%', C.p], ['Thẻ Bình Minh', '16%', C.m], ['PT 1:1', '10%', C.s]].map(([a, b, c]) => <li key={a} style={{ ['--c' as string]: c }}><i />{a}<b>{b}</b></li>)}</ul>
          </div>
        </Card>
      </div>
      <div className="ws04-g ws04-g--3">
        <Card title="Mật độ ngay lúc này" extra={<span className="ws04-live"><i />Trực tiếp</span>} delay={100}>
          <div className="ws04-rings">{[[35, C.v, 'Sàn tập'], [58, C.p, 'Sauna'], [33, C.m, 'Bể lạnh'], [75, C.s, 'Phòng lớp 2']].map(([v, c, l]) => <div key={l as string}><Ring v={v as number} c={c as string} label={l as string} /><span>{l}</span></div>)}</div>
          <div className="ws04-heat"><p>Giờ cao điểm tuần này</p><Bars v={[30, 62, 48, 26, 34, 58, 92, 70, 40]} labels={['5h', '7h', '9h', '12h', '15h', '17h', '18h', '20h', '22h']} hi={6} h={130} /></div>
        </Card>
        <Card title="Lớp sắp diễn ra" extra={<Link href={`${B}quan-tri/don/`} className="ws04-more">Xem lịch</Link>} delay={160}>
          <ul className="ws04-up">
            {[['09:00', 'Yoga Dòng Chảy', 'Studio Mây · Ngọc Hân', 18, 20], ['10:30', 'Pilates Mat', 'Studio Mây · Mai Phương', 11, 16], ['12:15', 'Express 30′', 'Sàn tạ · Gia Huy', 16, 16], ['17:30', 'Đạp Xe Ánh Sáng', 'Phòng Cycle · Minh Đức', 22, 24], ['18:30', 'Boxing Nhịp Đôi', 'Phòng lớp 2 · Gia Huy', 14, 16]].map(([t, n, r, a, b]) => (
              <li key={n as string}><time>{t}</time><div><b>{n}</b><small>{r}</small></div><span className="ws04-cap"><i style={{ width: `${((a as number) / (b as number)) * 100}%` }} /><small>{a}/{b}</small></span></li>
            ))}
          </ul>
        </Card>
        <Card title="Cần bạn xem" delay={220}>
          <ul className="ws04-todo">
            {[['warn', '28 thẻ hết hạn trong 7 ngày', 'Gửi nhắc gia hạn qua Zalo OA'], ['new', '6 yêu cầu tập thử từ website', 'Chưa gọi lại · cũ nhất 12 phút'], ['wait', 'Máy chạy bộ #14 báo lỗi', 'Đã tạo phiếu kỹ thuật'], ['on', 'Đêm Sauna Giáng Sinh', '86/120 vé · còn 6 ngày']].map(([s, a, b]) => <li key={a}><Pill s={s as St}>{s === 'warn' ? 'Gấp' : s === 'new' ? 'Mới' : s === 'wait' ? 'Đang xử lý' : 'Sự kiện'}</Pill><b>{a}</b><small>{b}</small></li>)}
          </ul>
        </Card>
      </div>
      <Card title="Giao dịch gần đây" extra={<Tabs items={['Tất cả', 'Gói tập', 'Spa', 'Bán lẻ']} />} delay={120}>
        <div className="ws04-tw"><table className="ws04-tb">
          <thead><tr><th>Mã</th><th>Hội viên</th><th>Nội dung</th><th>Thanh toán</th><th>Thời gian</th><th className="r">Số tiền</th><th>Trạng thái</th></tr></thead>
          <tbody>
            {[['GD-90412', 'Nguyễn Thu Hà', 'Gia hạn Nhịp Trọn 3 tháng', 'VNPay', '08:42', '4.890.000', 'on'], ['GD-90411', 'Trần Minh Khôi', 'PT 1:1 — 24 buổi', 'Chuyển khoản', '08:15', '9.600.000', 'wait'], ['GD-90410', 'Lê Bảo Ngọc', 'Liệu trình Hồi Sương', 'Thẻ Visa', '07:58', '1.250.000', 'on'], ['GD-90409', 'Phạm Đức Long', 'Thẻ Bình Minh 12 tháng', 'Trả góp 0%', '07:31', '16.900.000', 'on'], ['GD-90408', 'Đỗ Khánh Linh', 'Whey isolate & bình lắc', 'Tiền mặt', '06:50', '1.180.000', 'off']].map(([id, n, c, m, t, v, s], i) => (
              <tr key={id}><td className="mono">{id}</td><td><span className="ws04-who"><Av n={n} h={i} />{n}</span></td><td>{c}</td><td>{m}</td><td>{t}</td><td className="r"><b>{v} ₫</b></td><td><Pill s={s as St}>{s === 'on' ? 'Thành công' : s === 'wait' ? 'Chờ đối soát' : 'Hoàn tiền'}</Pill></td></tr>
            ))}
          </tbody>
        </table></div>
      </Card>
    </Shell>
  );
}

/* ---------- Check-in & lịch ---------- */
const ROOMS = ['Studio Mây', 'Phòng Cycle', 'Phòng lớp 2', 'Sàn tạ', 'Khu nhiệt'];
const SLOTS = ['06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00'];
const EVENTS: [number, number, number, string, string, string][] = [
  [0, 1, 1, 'Yoga Dòng Chảy', 'Ngọc Hân · 18/20', 'v'], [0, 3, 1.5, 'Pilates Mat', 'Mai Phương · 11/16', 'm'],
  [1, 0, 1, 'Cycle Bình Minh', 'Minh Đức · 24/24', 'p'], [1, 4, 1, 'Cycle Nhạc Pop', 'Minh Đức · 15/24', 'p'],
  [2, 0.5, 1, 'HIIT Bình Minh', 'Gia Huy · 16/16', 's'], [2, 2.5, 1.5, 'Boxing Cơ Bản', 'Gia Huy · 9/14', 's'],
  [3, 1, 2, 'PT · Trần Minh Khôi', 'HLV Quốc Bảo', 'i'], [3, 6, 0.5, 'Express 30′', 'Gia Huy · 16/16', 's'],
  [4, 2, 1.2, 'Nghi thức Nóng – Lạnh', 'Hướng dẫn · 10/12', 'm'], [4, 4.5, 1.5, 'Thiền Hơi Nước', 'Mai Anh · 6/8', 'v'],
];
function Checkin() {
  return (
    <Shell page="quan-tri/don" title="Check-in & lịch" sub="Theo dõi lượt vào cửa theo thời gian thực, lịch lớp theo phòng và lịch hẹn huấn luyện cá nhân." actions={<><Btn ghost i="qr">Quét mã</Btn><Btn i="plus">Tạo lớp / lịch hẹn</Btn></>}>
      <div className="ws04-mini">
        {[['Check-in hôm nay', '412', C.v], ['Đang trong câu lạc bộ', '63', C.p], ['Lớp hôm nay', '18', C.m], ['Lịch PT', '24', C.s], ['Vắng không báo', '3', '#e2557a']].map(([l, v, c], i) => <div key={l} data-rv="" style={{ ...d(i * 60), ['--c' as string]: c }}><b>{v}</b><span>{l}</span></div>)}
      </div>
      <div className="ws04-g ws04-g--12">
        <Card title="Dòng check-in" extra={<span className="ws04-live"><i />Trực tiếp</span>} className="ws04-feed" delay={80}>
          <ul>
            {[['Nguyễn Thu Hà', 'Nhịp Trọn', 'Cổng 1 · Face ID', '09:12', 'in'], ['Võ Thành Đạt', 'Nhịp Mở', 'Cổng 2 · Thẻ', '09:11', 'in'], ['Lê Bảo Ngọc', 'Spa', 'Lễ tân · Hồi Sương 90′', '09:08', 'wait'], ['Hoàng Anh Thư', 'Thẻ Bình Minh', 'Cổng 1 · Face ID', '09:05', 'in'], ['Đặng Quốc Việt', 'Nhịp Mở', 'Thẻ hết hạn 16/12', '09:03', 'warn'], ['Bùi Gia Hân', 'Nhịp Trọn', 'Cổng 2 · QR', '09:01', 'in'], ['Trịnh Minh Châu', 'PT 1:1', 'Cổng 1 · Face ID', '08:58', 'in']].map(([n, p, g, t, s], i) => (
              <li key={n} style={d(i * 50)}><Av n={n} h={i} /><div><b>{n}</b><small>{p} · {g}</small></div><span><time>{t}</time><Pill s={s as St}>{s === 'in' ? 'Vào cửa' : s === 'wait' ? 'Chờ phòng' : 'Cần gia hạn'}</Pill></span></li>
            ))}
          </ul>
        </Card>
        <Card title="Lịch phòng — Thứ Sáu 18/12" extra={<div className="ws04-cal__nav"><Tabs items={['Ngày', 'Tuần', 'Tháng']} /><span className="ws04-ib">‹</span><span className="ws04-ib">›</span></div>} delay={140}>
          <div className="ws04-sched__wrap">
            <div className="ws04-sched" style={{ ['--n' as string]: SLOTS.length }}>
              <div className="ws04-sched__hd"><span />{ROOMS.map(r => <b key={r}>{r}</b>)}</div>
              <div className="ws04-sched__bd">
                <div className="ws04-sched__t">{SLOTS.map(s => <span key={s}>{s}</span>)}</div>
                {ROOMS.map((r, ri) => (
                  <div key={r} className="ws04-sched__col">
                    {EVENTS.filter(e => e[0] === ri).map(([, s, l, n, m, c]) => <div key={n} className={`ws04-ev ws04-ev--${c}`} style={{ top: `calc(${s} * var(--row))`, height: `calc(${l} * var(--row) - 6px)` }}><b>{n}</b><small>{SLOTS[Math.floor(s)]} · {m}</small></div>)}
                  </div>
                ))}
                <i className="ws04-sched__now" style={{ top: 'calc(3.2 * var(--row))' }}><span>09:12</span></i>
              </div>
            </div>
          </div>
        </Card>
      </div>
      <Card title="Lịch hẹn huấn luyện cá nhân & trị liệu" extra={<Tabs items={['Hôm nay (24)', 'Ngày mai (19)', 'Chờ xác nhận (5)']} />} delay={120}>
        <div className="ws04-tw"><table className="ws04-tb">
          <thead><tr><th>Giờ</th><th>Hội viên</th><th>Dịch vụ</th><th>Phụ trách</th><th>Phòng</th><th>Buổi</th><th>Trạng thái</th><th /></tr></thead>
          <tbody>
            {[['09:00', 'Trần Minh Khôi', 'PT sức mạnh', 'Trần Quốc Bảo', 'Sàn tạ', '7/24', 'in'], ['09:30', 'Lê Bảo Ngọc', 'Hồi Sương 90′', 'Nguyễn Mai Anh', 'Phòng trị liệu 3', '—', 'wait'], ['10:00', 'Phạm Thanh Tâm', 'PT giảm mỡ', 'Phạm Gia Huy', 'Khu functional', '15/24', 'on'], ['11:00', 'Ngô Hải Yến', 'Phục hồi Thể thao', 'Lý Khánh Vy', 'Phòng trị liệu 1', '—', 'on'], ['14:00', 'Đinh Công Minh', 'Đo InBody + tư vấn', 'Võ Thanh Trúc', 'Phòng tư vấn', '—', 'new'], ['16:30', 'Huỳnh Kim Ngân', 'PT Pilates máy', 'Mai Phương', 'Studio Mây', '3/12', 'off']].map(([t, n, s, c, r, b, st], i) => (
              <tr key={n}><td className="mono">{t}</td><td><span className="ws04-who"><Av n={n} h={i + 1} />{n}</span></td><td>{s}</td><td>{c}</td><td>{r}</td><td>{b}</td><td><Pill s={st as St}>{st === 'in' ? 'Đang tập' : st === 'wait' ? 'Chờ xác nhận' : st === 'on' ? 'Đã xác nhận' : st === 'new' ? 'Mới đặt' : 'Đã huỷ'}</Pill></td><td><span className="ws04-ib"><Ico n="more" s={16} /></span></td></tr>
            ))}
          </tbody>
        </table></div>
      </Card>
    </Shell>
  );
}

/* ---------- Hội viên ---------- */
function Members() {
  const rows: [string, string, string, string, number, St, string][] = [
    ['Nguyễn Thu Hà', 'NC-02418', 'Nhịp Trọn', '18/03/2027', 86, 'on', '0903 *** 218'],
    ['Trần Minh Khôi', 'NC-02417', 'PT 1:1', '30/01/2027', 64, 'on', '0918 *** 552'],
    ['Đặng Quốc Việt', 'NC-01962', 'Nhịp Mở', '16/12/2026', 22, 'warn', '0977 *** 104'],
    ['Hoàng Anh Thư', 'NC-01530', 'Thẻ Bình Minh', '02/09/2027', 92, 'on', '0938 *** 671'],
    ['Lê Bảo Ngọc', 'NC-02430', 'Nhịp Trọn', '18/12/2027', 8, 'new', '0901 *** 390'],
    ['Phạm Đức Long', 'NC-02429', 'Thẻ Bình Minh', '18/12/2027', 4, 'new', '0912 *** 845'],
    ['Bùi Gia Hân', 'NC-01877', 'Nhịp Trọn', '24/12/2026', 71, 'warn', '0986 *** 233'],
    ['Võ Thành Đạt', 'NC-01204', 'Nhịp Mở', '—', 0, 'off', '0965 *** 718'],
  ];
  return (
    <Shell page="quan-tri/khach-hang" title="Hội viên" sub="3.418 hội viên đang hoạt động · 126 hội viên mới trong tháng 12 · tỷ lệ gia hạn 81%." actions={<><Btn ghost i="down">Nhập từ Excel</Btn><Btn i="plus">Thêm hội viên</Btn></>}>
      <div className="ws04-seg">
        {[['Tất cả', '3.418', C.v, [30, 32, 33, 34, 36, 38]], ['Mới tháng này', '126', C.m, [8, 12, 10, 16, 18, 22]], ['Sắp hết hạn', '28', C.s, [12, 18, 14, 20, 24, 28]], ['Có nguy cơ rời', '41', '#e2557a', [20, 24, 30, 28, 36, 41]]].map(([l, v, c, s], i) => (
          <div key={l as string} className={`ws04-seg__c${i === 0 ? ' is-on' : ''}`} data-rv="" style={{ ...d(i * 70), ['--c' as string]: c as string }}><span>{l}</span><b>{v}</b><Spark v={s as number[]} c={c as string} w={90} h={28} /></div>
        ))}
      </div>
      <div className="ws04-g ws04-g--mem">
        <Card className="ws04-mem" delay={100}>
          <div className="ws04-fbar">
            <label className="ws04-fbar__s"><Ico n="search" s={16} /><input placeholder="Tìm theo tên, số điện thoại, mã thẻ…" /></label>
            {['Gói: Tất cả', 'Cơ sở: Thảo Điền', 'Huấn luyện viên', 'Trạng thái'].map(f => <span key={f} className="ws04-fbar__f">{f}<small>▾</small></span>)}
            <span className="ws04-ib"><Ico n="filter" s={16} /></span>
          </div>
          <div className="ws04-tw"><table className="ws04-tb">
            <thead><tr><th><span className="ws04-cb" /></th><th>Hội viên</th><th>Mã thẻ</th><th>Gói</th><th>Hết hạn</th><th>Mức tích cực</th><th>Trạng thái</th></tr></thead>
            <tbody>
              {rows.map(([n, id, p, e, a, s, ph], i) => (
                <tr key={id} className={i === 0 ? 'is-sel' : ''}><td><span className={`ws04-cb${i === 0 ? ' is-on' : ''}`} /></td><td><span className="ws04-who"><Av n={n} h={i} /><span><b>{n}</b><small>{ph}</small></span></span></td><td className="mono">{id}</td><td>{p}</td><td>{e}</td><td><span className="ws04-act"><i style={{ width: `${a}%`, background: a > 60 ? C.m : a > 20 ? C.s : '#e2557a' }} /></span><small className="ws04-act__n">{a}%</small></td><td><Pill s={s} /></td></tr>
              ))}
            </tbody>
          </table></div>
          <div className="ws04-tfoot"><span>Hiển thị 1–8 trên 3.418</span><div className="ws04-pg"><span>‹</span><span className="is-on">1</span><span>2</span><span>3</span><span>…</span><span>428</span><span>›</span></div></div>
        </Card>
        <Card className="ws04-prof" delay={180}>
          <div className="ws04-prof__cover" aria-hidden="true" />
          <div className="ws04-prof__id"><span className="ws04-aav ws04-aav--0 ws04-aav--xl">TH</span><h2>Nguyễn Thu Hà</h2><p>NC-02418 · Hội viên từ 03/2024</p><Pill s="on">Nhịp Trọn · còn 90 ngày</Pill></div>
          <div className="ws04-prof__stats">{[['148', 'buổi tập'], ['36', 'lần xông'], ['−9,2', 'kg mỡ']].map(([a, b]) => <div key={b}><b>{a}</b><span>{b}</span></div>)}</div>
          <h3>Thành phần cơ thể · InBody</h3>
          <Spark v={[31.4, 30.2, 29.1, 27.8, 26.5, 25.1, 24.0, 22.2]} c={C.p} w={260} h={60} />
          <p className="ws04-prof__note">Tỷ lệ mỡ: 31,4% → <b>22,2%</b> trong 8 tháng</p>
          <h3>Hoạt động gần đây</h3>
          <ul className="ws04-prof__tl">
            <li><i style={{ background: C.v }} /><b>Check-in Cổng 1</b><small>Hôm nay, 09:12</small></li>
            <li><i style={{ background: C.m }} /><b>Nghi thức Nóng – Lạnh</b><small>16/12/2026, 20:30</small></li>
            <li><i style={{ background: C.p }} /><b>Gia hạn Nhịp Trọn 3 tháng</b><small>15/12/2026 · 4.890.000 ₫</small></li>
          </ul>
          <div className="ws04-prof__acts"><Btn ghost i="phone">Gọi</Btn><Btn i="mail">Nhắn Zalo</Btn></div>
        </Card>
      </div>
    </Shell>
  );
}

/* ---------- Nội dung ---------- */
function Content() {
  return (
    <Shell page="quan-tri/noi-dung" title="Nội dung" sub="Bài viết Nhật ký Nhịp, trang website và thư viện media — chỉnh sửa trực quan, xem trước trước khi đăng." actions={<><Btn ghost i="eye">Xem trước</Btn><Btn i="upload">Đăng bài</Btn></>}>
      <Tabs items={['Bài viết (48)', 'Trang (7)', 'Gói & bảng giá', 'Thư viện media (312)']} />
      <div className="ws04-g ws04-g--ed">
        <Card className="ws04-posts-l" delay={60}>
          <label className="ws04-fbar__s"><Ico n="search" s={16} /><input placeholder="Tìm bài viết…" /></label>
          <ul>
            {[['Tại sao người tập nặng nên ngâm lạnh', 'Đang sửa · Mai Anh', 'draft', true], ['Tắm tương phản nóng – lạnh: 3 vòng là đủ?', '16/12 · 2.140 lượt xem', 'on'], ['Lịch tập 3 buổi/tuần cho người bận rộn', '14/12 · 3.802 lượt xem', 'on'], ['Đêm Sauna Giáng Sinh', 'Hẹn đăng 20/12 · 08:00', 'wait'], ['Bữa sau tập: đạm bao nhiêu là đủ?', '11/12 · 1.906 lượt xem', 'on']].map(([t, m, s, on]) => (
              <li key={t as string} className={on ? 'is-on' : ''}><b>{t}</b><span><small>{m}</small><Pill s={s as St}>{s === 'draft' ? 'Nháp' : s === 'wait' ? 'Hẹn giờ' : 'Đã đăng'}</Pill></span></li>
            ))}
          </ul>
        </Card>
        <Card className="ws04-editor" delay={120}>
          <div className="ws04-tool">
            <span className="ws04-tool__sel">Đoạn văn ▾</span>
            {['bold', 'ital', 'link', 'list', 'quote', 'img'].map(i => <span key={i} className={`ws04-ib${i === 'bold' ? ' is-on' : ''}`}><Ico n={i} s={16} /></span>)}
            <span className="ws04-tool__sp" />
            <span className="ws04-tool__save"><i />Đã lưu tự động 09:14</span>
          </div>
          <div className="ws04-doc">
            <p className="ws04-doc__cat">Phục hồi · 9 phút đọc</p>
            <h2 contentEditable suppressContentEditableWarning>Tại sao người tập nặng nên ngâm lạnh — và khi nào thì không nên</h2>
            <div className="ws04-doc__cover"><div className="ws04-art ws04-art--0"><i /><i /><i /></div><span className="ws04-doc__hint"><Ico n="img" s={16} />Đổi ảnh bìa</span></div>
            <p>Ngâm lạnh ở 8–12°C trong 2–3 phút giúp giảm cảm giác đau mỏi cơ sau buổi tập cường độ cao. Nhưng nếu mục tiêu chính của bạn là <mark>tăng khối cơ</mark>, hãy giữ khoảng cách ít nhất 6 giờ sau buổi tập tạ.</p>
            <div className="ws04-blk ws04-blk--q"><span className="ws04-blk__h">⋮⋮ Trích dẫn</span><blockquote>“Lạnh là công cụ, không phải nghi lễ. Dùng đúng lúc mới có ích.” — Nguyễn Mai Anh</blockquote></div>
            <div className="ws04-blk ws04-blk--cta"><span className="ws04-blk__h">⋮⋮ Khối kêu gọi</span><div><b>Thử nghi thức Nóng – Lạnh miễn phí</b><span className="ws04-abtn">Đặt lịch</span></div></div>
            <div className="ws04-addblk"><Ico n="plus" s={16} />Thêm khối: <span>Văn bản</span><span>Ảnh</span><span>Bảng giá</span><span>Lịch lớp</span><span>Video</span></div>
          </div>
        </Card>
        <div className="ws04-ed-side">
          <Card title="Xuất bản" delay={160}>
            <dl className="ws04-dl"><dt>Trạng thái</dt><dd><Pill s="draft" /></dd><dt>Hiển thị</dt><dd>Công khai</dd><dt>Hẹn giờ</dt><dd>20/12/2026 · 07:00</dd><dt>Tác giả</dt><dd><span className="ws04-who"><Av n="Nguyễn Mai Anh" h={3} />Mai Anh</span></dd></dl>
          </Card>
          <Card title="SEO & chia sẻ" delay={200}>
            <div className="ws04-seo"><small>nhipclub.vn › nhat-ky › ngam-lanh</small><b>Ngâm lạnh sau tập: lợi ích & thời điểm vàng | Nhịp Club</b><p>Ngâm lạnh giảm đau cơ nhanh, nhưng nếu mục tiêu là tăng cơ…</p></div>
            <div className="ws04-score"><Ring v={86} c={C.m} label="Điểm SEO" /><span><b>Điểm SEO tốt</b><small>Thêm 1 liên kết nội bộ để đạt 92</small></span></div>
          </Card>
        </div>
      </div>
      <Card title="Thư viện media" extra={<Btn ghost i="upload">Tải lên</Btn>} delay={120}>
        <div className="ws04-media">
          {['bia-ngam-lanh.webp', 'sauna-go-thong.webp', 'lop-hiit.webp', 'phong-tri-lieu-3.webp', 'be-lanh.webp', 'studio-may.webp', 'tra-thao-moc.webp', 'event-giang-sinh.webp'].map((f, i) => (
            <figure key={f} className={i === 0 ? 'is-on' : ''}><div className={`ws04-art ws04-art--${i % 6}`}><i /><i /><i /></div><figcaption>{f}<small>{[248, 312, 190, 276, 154, 330, 120, 402][i]} KB</small></figcaption></figure>
          ))}
        </div>
      </Card>
    </Shell>
  );
}

/* ---------- Cài đặt ---------- */
function Settings() {
  return (
    <Shell page="quan-tri/cai-dat" title="Cài đặt" sub="Thương hiệu, màu sắc, người dùng & phân quyền, kết nối và thông báo của Nhịp Club." actions={<><Btn ghost>Huỷ</Btn><Btn i="check">Lưu thay đổi</Btn></>}>
      <div className="ws04-g ws04-g--set">
        <nav className="ws04-setnav" data-rv="">
          {[['palette', 'Thương hiệu'], ['users', 'Người dùng & quyền'], ['plug', 'Kết nối'], ['bell', 'Thông báo'], ['card', 'Thanh toán'], ['shield', 'Bảo mật']].map(([i, l], k) => <span key={l} className={k === 0 ? 'is-on' : ''}><Ico n={i} s={17} />{l}</span>)}
        </nav>
        <div className="ws04-setb">
          <Card title="Nhận diện thương hiệu" delay={60}>
            <div className="ws04-brandset">
              <div className="ws04-up-logo"><Logo /><small>Logo · SVG · 40 KB</small><Btn ghost i="upload">Thay logo</Btn></div>
              <div className="ws04-fields">
                <label><span>Tên câu lạc bộ</span><input defaultValue="Nhịp Club" /></label>
                <label><span>Khẩu hiệu</span><input defaultValue="Tập thật mạnh. Thả thật sâu." /></label>
                <label><span>Tên miền</span><input defaultValue="nhipclub.vn" /></label>
                <label><span>Phông tiêu đề</span><select defaultValue="u"><option value="u">Unbounded + Cormorant</option><option value="b">Be Vietnam Pro</option></select></label>
              </div>
            </div>
            <h3 className="ws04-h3">Bảng màu</h3>
            <div className="ws04-sw">
              {[['Hoàng hôn tím', '#7b5cff'], ['Đào ấm', '#ff8f73'], ['Bạc hà', '#7fe3c8'], ['Đêm sâu', '#1b1433'], ['Kem sữa', '#fbf5ee']].map(([n, c], i) => <div key={c} className={i === 0 ? 'is-on' : ''}><i style={{ background: c }} /><b>{n}</b><small>{c.toUpperCase()}</small></div>)}
              <div className="ws04-sw__add"><Ico n="plus" /></div>
            </div>
            <div className="ws04-prev" aria-hidden="true"><span>Xem trước</span><div><b>Tập thật mạnh.</b><em>Thả thật sâu.</em><i>Tập thử miễn phí</i></div></div>
          </Card>
          <Card title="Người dùng & phân quyền" extra={<Btn ghost i="plus">Mời thành viên</Btn>} delay={100}>
            <div className="ws04-tw"><table className="ws04-tb">
              <thead><tr><th>Thành viên</th><th>Vai trò</th><th>Cơ sở</th><th>Đăng nhập gần nhất</th><th>Xác thực 2 lớp</th></tr></thead>
              <tbody>
                {[['Lâm Thảo', 'Quản lý câu lạc bộ', 'Tất cả', 'Đang trực tuyến', true], ['Trần Quốc Bảo', 'Trưởng huấn luyện', 'Thảo Điền', '18/12 · 06:02', true], ['Nguyễn Mai Anh', 'Trưởng khu trị liệu', 'Thảo Điền', '18/12 · 08:47', true], ['Hồ Ngọc Diệp', 'Lễ tân', 'Thảo Điền', '18/12 · 05:41', false], ['Châu Văn Lợi', 'Kế toán', 'Tất cả', '17/12 · 17:20', true]].map(([n, r, b, t, f], i) => (
                  <tr key={n as string}><td><span className="ws04-who"><Av n={n as string} h={i + 2} />{n}</span></td><td><span className={`ws04-role ws04-role--${i % 4}`}>{r}</span></td><td>{b}</td><td>{t}</td><td><Toggle on={f as boolean} /></td></tr>
                ))}
              </tbody>
            </table></div>
          </Card>
          <div className="ws04-g ws04-g--2">
            <Card title="Kết nối" delay={120}>
              <ul className="ws04-int">
                {[['Zalo OA', 'Nhắc gia hạn & lịch lớp', true, '#0068ff'], ['VNPay', 'Thanh toán online', true, '#e2353a'], ['Cổng Face ID', '2 cổng · trực tuyến', true, '#1b1433'], ['Google Calendar', 'Đồng bộ lịch PT', false, '#34a853'], ['MISA', 'Xuất hoá đơn điện tử', false, '#f5a623']].map(([n, s, on, c]) => <li key={n as string}><i style={{ background: c as string }}>{(n as string)[0]}</i><span><b>{n}</b><small>{s}</small></span><Toggle on={on as boolean} /></li>)}
              </ul>
            </Card>
            <Card title="Thông báo" delay={160}>
              <ul className="ws04-noti">
                {[['Thẻ sắp hết hạn (7 ngày)', 'Zalo · Email', true], ['Yêu cầu tập thử mới', 'Ứng dụng · SMS', true], ['Lớp đầy chỗ', 'Ứng dụng', true], ['Báo cáo doanh thu cuối ngày', 'Email 22:00', false], ['Thiết bị báo lỗi', 'Ứng dụng · Zalo', true]].map(([a, b, on]) => <li key={a as string}><span><b>{a}</b><small>{b}</small></span><Toggle on={on as boolean} /></li>)}
              </ul>
            </Card>
          </div>
        </div>
      </div>
    </Shell>
  );
}

export function GymSpaAdmin({ page }: { page: string }) {
  switch (page) {
    case 'quan-tri/don': return <Checkin />;
    case 'quan-tri/khach-hang': return <Members />;
    case 'quan-tri/noi-dung': return <Content />;
    case 'quan-tri/cai-dat': return <Settings />;
    default: return <Overview />;
  }
}
