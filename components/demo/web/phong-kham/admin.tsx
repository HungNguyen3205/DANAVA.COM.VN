/** Quản trị "Lam An Clinic" — tổng quan, lịch hẹn, bệnh nhân, nội dung, cài đặt (giao diện tĩnh). CSS: app/demo/web/web-phong-kham.css (.ws03-ad*) */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DemoFx } from '../../fx';
import { Area, Donut, Ico, Ring, Spark, ini } from './charts';

const B = '/demo/web-phong-kham/';
const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });
const MENU = [['quan-tri', 'Tổng quan', 'grid'], ['quan-tri/don', 'Lịch hẹn', 'cal'], ['quan-tri/khach-hang', 'Bệnh nhân', 'users'], ['quan-tri/noi-dung', 'Nội dung', 'edit'], ['quan-tri/cai-dat', 'Cài đặt', 'cog']];
const C = { teal: '#0e9f8e', navy: '#0b2b3c', coral: '#ff7a59', sky: '#5bb8e0', lilac: '#9b8cf0', sun: '#f4b740' };

type St = 'ok' | 'wait' | 'in' | 'late' | 'cancel' | 'new';
const ST: Record<St, string> = { ok: 'Đã xác nhận', wait: 'Đang chờ', in: 'Đang khám', late: 'Trễ hẹn', cancel: 'Đã huỷ', new: 'Mới đặt' };
const Pill = ({ s, children }: { s: St; children?: ReactNode }) => <span className={`ws03-st ws03-st--${s}`}>{children ?? ST[s]}</span>;
const Av = ({ n, h = 0 }: { n: string; h?: number }) => <span className={`ws03-aav ws03-aav--${h % 5}`}>{ini(n)}</span>;

const APPTS: [string, string, string, string, string, St, string][] = [
  ['LA-24816', 'Nguyễn Thị Hồng Nhung', 'Sản phụ khoa', 'ThS.BS Nguyễn Hà My', '08:30', 'in', '350.000'],
  ['LA-24817', 'Trần Gia Bảo (5 tuổi)', 'Nhi khoa', 'BS.CKII Trần Minh Thư', '08:45', 'wait', '250.000'],
  ['LA-24818', 'Lê Văn Phúc', 'Tim mạch', 'TS.BS Lê Quang Huy', '09:00', 'ok', '1.250.000'],
  ['LA-24819', 'Phạm Thu Hà', 'Tiêu hoá', 'BS.CKI Phạm Đức Anh', '09:15', 'late', '2.400.000'],
  ['LA-24820', 'Võ Minh Khang', 'Gói Toàn diện', 'BS. Hoàng Minh Khoa', '09:30', 'new', '3.890.000'],
  ['LA-24821', 'Đặng Ngọc Ánh', 'Da liễu', 'BS. Lý Thanh Tâm', '10:00', 'cancel', '280.000'],
];

function Shell({ page, title, sub, actions, children }: { page: string; title: string; sub: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <main className="ws03 ws03-ad">
      <DemoFx />
      <aside className="ws03-ad__side">
        <Link className="ws03-ad__brand" href={`${B}quan-tri/`}><i aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M16 4c5 4 7 8 7 12s-3 9-7 12c-4-3-7-8-7-12s2-8 7-12z" /><path d="M10 16h12M16 10v12" /></svg></i><span>Lam An<small>Clinic OS</small></span></Link>
        <p className="ws03-ad__group">Vận hành</p>
        <nav className="ws03-ad__menu">{MENU.map(([p, l, i]) => <Link key={p} href={`${B}${p}/`} aria-current={p === page ? 'page' : undefined}><Ico n={i} /><span>{l}</span>{p === 'quan-tri/don' && <em>12</em>}</Link>)}</nav>
        <div className="ws03-ad__shift">
          <p>Ca trực hôm nay</p>
          <div className="ws03-ad__stack">{['Trần Minh Thư', 'Lê Quang Huy', 'Nguyễn Hà My', 'Phạm Đức Anh'].map((n, i) => <Av key={n} n={n} h={i} />)}<span>+14</span></div>
          <small>18 bác sĩ · 32 điều dưỡng</small>
        </div>
        <Link className="ws03-ad__site" href={B}><Ico n="ext" /><span>Xem website</span></Link>
      </aside>
      <div className="ws03-ad__main">
        <header className="ws03-ad__top">
          <label className="ws03-ad__search"><Ico n="search" /><input placeholder="Tìm bệnh nhân, mã hẹn, bác sĩ…" /><kbd>Ctrl K</kbd></label>
          <div className="ws03-ad__tools">
            <span className="ws03-ad__date"><Ico n="cal" />Thứ Sáu, 18/12/2026</span>
            <button type="button" className="ws03-ad__icon" aria-label="Thông báo"><Ico n="bell" /><i /></button>
            <span className="ws03-ad__me"><span className="ws03-aav ws03-aav--1">QT</span><span><b>Quỳnh Trang</b><small>Quản lý vận hành</small></span></span>
          </div>
        </header>
        <div className="ws03-ad__head">
          <div><h1>{title}</h1><p>{sub}</p></div>
          {actions && <div className="ws03-ad__acts">{actions}</div>}
        </div>
        <div className="ws03-ad__body">{children}</div>
      </div>
    </main>
  );
}
const Btn = ({ i, children, ghost }: { i?: string; children: ReactNode; ghost?: boolean }) => <button type="button" className={`ws03-abtn${ghost ? ' ws03-abtn--ghost' : ''}`}>{i && <Ico n={i} />}{children}</button>;
const Card = ({ title, extra, className = '', children, delay = 0 }: { title?: string; extra?: ReactNode; className?: string; children: ReactNode; delay?: number }) => (
  <section className={`ws03-card ${className}`} data-rv style={d(delay)}>
    {title && <header className="ws03-card__h"><h2>{title}</h2>{extra}</header>}
    {children}
  </section>
);
const Tabs = ({ items, on = 0 }: { items: string[]; on?: number }) => <div className="ws03-tabs">{items.map((t, i) => <button key={t} type="button" aria-pressed={i === on}>{t}</button>)}</div>;

function Dashboard() {
  const kpi: [string, string, string, number[], string, string][] = [
    ['Lượt khám hôm nay', '186', '+12,4%', [120, 135, 128, 150, 162, 158, 186], C.teal, 'pulse'],
    ['Lịch hẹn mới', '74', '+8,1%', [40, 52, 48, 61, 58, 66, 74], C.sky, 'cal'],
    ['Doanh thu ngày', '412,6tr', '+15,2%', [280, 310, 295, 340, 372, 360, 412], C.coral, 'money'],
    ['Hài lòng (CSAT)', '4,92', '+0,04', [4.7, 4.8, 4.78, 4.85, 4.88, 4.9, 4.92], C.lilac, 'star'],
  ];
  return (
    <Shell page="quan-tri" title="Chào buổi sáng, Trang 🌤" sub="Phòng khám đang vận hành ổn định — 12 lịch hẹn cần xác nhận, thời gian chờ trung bình 12 phút." actions={<><Btn ghost i="dl">Xuất báo cáo</Btn><Btn i="plus">Tạo lịch hẹn</Btn></>}>
      <div className="ws03-kpis">
        {kpi.map(([l, v, ch, s, c, i], k) => (
          <article key={l} className="ws03-kpi" data-rv style={{ ...d(k * 80), ['--c' as string]: c }}>
            <div className="ws03-kpi__h"><i><Ico n={i} /></i><span>{l}</span></div>
            <b>{v}</b><small className="ws03-up"><Ico n="up" />{ch} so với tuần trước</small>
            <Spark className="ws03-kpi__sp" data={s} />
          </article>
        ))}
      </div>
      <div className="ws03-grid ws03-grid--21">
        <Card title="Lượt khám 30 ngày" extra={<Tabs items={['30 ngày', 'Quý', 'Năm']} />}>
          <div className="ws03-legend"><span style={{ ['--c' as string]: C.teal }}>Năm nay <b>4.982</b></span><span style={{ ['--c' as string]: C.sky }}>Đặt trực tuyến <b>2.716</b></span><span style={{ ['--c' as string]: '#9aa9b4' }}>Cùng kỳ 2025</span></div>
          <Area id="pk-a" w={720} h={230} labels={['19/11', '25/11', '01/12', '07/12', '13/12', '18/12']}
            series={[{ data: [128, 142, 138, 155, 149, 170, 162, 175, 168, 182, 178, 190, 186], color: C.teal }, { data: [60, 72, 70, 84, 80, 95, 90, 102, 98, 110, 104, 116, 112], color: C.sky }, { data: [110, 118, 115, 124, 120, 130, 126, 132, 129, 138, 134, 140, 138], color: '#9aa9b4', dash: true }]} />
        </Card>
        <Card title="Theo chuyên khoa" delay={100}>
          <div className="ws03-donut">
            <Donut parts={[{ v: 28, color: C.teal }, { v: 22, color: C.sky }, { v: 18, color: C.coral }, { v: 14, color: C.lilac }, { v: 18, color: C.sun }]} size={168} stroke={20}><b className="ws03-donut__v">4.982</b><small>lượt khám</small></Donut>
            <ul>{[['Nhi khoa', 28, C.teal], ['Sản phụ khoa', 22, C.sky], ['Tim mạch', 18, C.coral], ['Tiêu hoá', 14, C.lilac], ['Khác', 18, C.sun]].map(([n, v, c]) => <li key={n as string} style={{ ['--c' as string]: c as string }}><span>{n}</span><b>{v}%</b></li>)}</ul>
          </div>
        </Card>
      </div>
      <div className="ws03-grid ws03-grid--3">
        <Card title="Hàng chờ trực tiếp" extra={<span className="ws03-livetag"><i />Trực tiếp</span>}>
          <ol className="ws03-queue">
            {[['A-031', 'Trần Gia Bảo', 'Nhi · P.203', 'in', 'Đang khám'], ['A-032', 'Lê Hoàng Yến', 'Nhi · P.203', 'wait', '~ 6 phút'], ['B-118', 'Lê Văn Phúc', 'Tim · P.305', 'wait', '~ 9 phút'], ['C-044', 'Phạm Thu Hà', 'Nội soi · P.410', 'late', 'Trễ 8 phút'], ['X-207', 'Ngô Quốc Việt', 'Xét nghiệm', 'ok', 'Đã lấy mẫu']].map(([no, n, r, s, t]) => (
              <li key={no}><span className="ws03-queue__no">{no}</span><span className="ws03-queue__n"><b>{n}</b><small>{r}</small></span><Pill s={s as St}>{t}</Pill></li>
            ))}
          </ol>
        </Card>
        <Card title="Công suất phòng khám" delay={80}>
          <ul className="ws03-bars">
            {[['Nhi khoa', 92], ['Sản phụ khoa', 78], ['Tim mạch', 64], ['Chẩn đoán hình ảnh', 85], ['Xét nghiệm', 71], ['Tiêu hoá', 48]].map(([n, v]) => (
              <li key={n}><span>{n}</span><i><em style={{ width: `${v}%` }} className={+v > 85 ? 'is-hot' : ''} /></i><b>{v}%</b></li>
            ))}
          </ul>
        </Card>
        <Card title="Bác sĩ đang trực" delay={160}>
          <ul className="ws03-onduty">
            {[['Trần Minh Thư', 'Nhi khoa', 86], ['Nguyễn Hà My', 'Sản phụ khoa', 72], ['Lê Quang Huy', 'Tim mạch', 58], ['Phạm Đức Anh', 'Tiêu hoá', 44]].map(([n, r, v], i) => (
              <li key={n as string}><Av n={n as string} h={i} /><span><b>BS. {n}</b><small>{r} · {Math.round(+v / 4)} lượt</small></span><Ring v={+v} size={42} stroke={5} color={C.teal}><small className="ws03-ring__t">{v}%</small></Ring></li>
            ))}
          </ul>
        </Card>
      </div>
      <Card title="Lịch hẹn gần nhất" extra={<Link className="ws03-alink" href={`${B}quan-tri/don/`}>Xem tất cả <Ico n="arrow" /></Link>}>
        <Appts />
      </Card>
    </Shell>
  );
}

function Appts() {
  return (
    <div className="ws03-tbl">
      <table>
        <thead><tr><th>Mã hẹn</th><th>Bệnh nhân</th><th>Chuyên khoa</th><th>Bác sĩ</th><th>Giờ</th><th>Trạng thái</th><th className="r">Tạm tính</th><th /></tr></thead>
        <tbody>{APPTS.map(([id, n, s, doc, t, st, m], i) => (
          <tr key={id}><td className="mono">{id}</td><td><span className="ws03-who"><Av n={n} h={i} /><b>{n}</b></span></td><td>{s}</td><td>{doc}</td><td>{t}</td><td><Pill s={st} /></td><td className="r"><b>{m}đ</b></td><td><Ico n="dots" /></td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function Schedule() {
  const docs = [['BS. Trần Minh Thư', 'Nhi khoa'], ['ThS.BS Nguyễn Hà My', 'Sản phụ khoa'], ['TS.BS Lê Quang Huy', 'Tim mạch'], ['BS.CKI Phạm Đức Anh', 'Tiêu hoá'], ['BS. Lý Thanh Tâm', 'Da liễu']];
  const hours = ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
  // [cột bác sĩ, bắt đầu (giờ từ 7:00, bước 0.5), độ dài, tên, loại]
  const ev: [number, number, number, string, string][] = [
    [0, 0, 1, 'Bé Gia Bảo · sốt', 'a'], [0, 1.5, 1, 'Bé Yến · khám định kỳ', 'b'], [0, 3, 1.5, 'Tiêm chủng (3 bé)', 'c'], [0, 6.5, 1, 'Bé An · ho kéo dài', 'a'], [0, 8, 1, 'Tư vấn dinh dưỡng', 'b'],
    [1, 1, 1, 'Hồng Nhung · thai 24 tuần', 'd'], [1, 2.5, 1.5, 'Siêu âm 5D · Mai Anh', 'c'], [1, 6, 1, 'Tầm soát HPV', 'b'], [1, 7.5, 1.5, 'Khám thai · Thảo Vy', 'd'],
    [2, 2, 1, 'Lê Văn Phúc · holter', 'a'], [2, 3.5, 2, 'Siêu âm tim (2 ca)', 'c'], [2, 7, 1, 'Tái khám huyết áp', 'b'],
    [3, 0.5, 1.5, 'Nội soi · Phạm Thu Hà', 'e'], [3, 3, 1, 'Điều trị HP', 'a'], [3, 6.5, 2, 'Nội soi đại tràng', 'e'],
    [4, 1.5, 1, 'Soi da · Ngọc Ánh', 'b'], [4, 4, 1, 'Mụn viêm · tái khám', 'a'], [4, 7, 1.5, 'Laser điều trị', 'c'],
  ];
  return (
    <Shell page="quan-tri/don" title="Lịch hẹn" sub="Thứ Sáu, 18/12/2026 · 74 lịch hẹn · 12 chờ xác nhận · 3 trễ hẹn" actions={<><Btn ghost i="filter">Bộ lọc</Btn><Btn i="plus">Thêm lịch hẹn</Btn></>}>
      <div className="ws03-schtop" data-rv>
        <Tabs items={['Ngày', 'Tuần', 'Danh sách', 'Hàng chờ']} />
        <div className="ws03-days">{[['T2', 14], ['T3', 15], ['T4', 16], ['T5', 17], ['T6', 18], ['T7', 19], ['CN', 20]].map(([w, n]) => <button key={n} type="button" aria-pressed={n === 18}><small>{w}</small><b>{n}</b><i style={{ width: `${30 + (+n * 7) % 60}%` }} /></button>)}</div>
        <div className="ws03-legend ws03-legend--sm"><span style={{ ['--c' as string]: C.teal }}>Khám</span><span style={{ ['--c' as string]: C.sky }}>Tái khám</span><span style={{ ['--c' as string]: C.lilac }}>Thủ thuật</span><span style={{ ['--c' as string]: C.coral }}>Thai sản</span><span style={{ ['--c' as string]: C.sun }}>Nội soi</span></div>
      </div>
      <div className="ws03-grid ws03-grid--sch">
        <Card className="ws03-card--flush">
          <div className="ws03-cal">
            <div className="ws03-cal__grid" style={{ ['--cols' as string]: docs.length, ['--rows' as string]: hours.length * 2 }}>
              <div className="ws03-cal__corner">GMT+7</div>
              {docs.map(([n, s], i) => <div key={n} className="ws03-cal__doc" style={{ gridColumn: i + 2 }}><Av n={n} h={i} /><span><b>{n}</b><small>{s}</small></span></div>)}
              {hours.map((h, i) => <div key={h} className="ws03-cal__h" style={{ gridRow: `${i * 2 + 2} / span 2` }}>{h}</div>)}
              {hours.map((h, i) => <div key={'l' + h} className="ws03-cal__line" style={{ gridRow: i * 2 + 2 }} />)}
              <div className="ws03-cal__lunch" style={{ gridRow: '12 / span 2' }}>Nghỉ trưa</div>
              <div className="ws03-cal__now" style={{ gridRow: 7 }}><span>09:42</span></div>
              {ev.map(([c, s, len, t, k], i) => (
                <div key={i} className={`ws03-ev ws03-ev--${k}`} style={{ gridColumn: c + 2, gridRow: `${s * 2 + 2} / span ${len * 2}` }}>
                  <b>{t}</b><small>{hours[Math.floor(s)].slice(0, 2)}:{s % 1 ? '30' : '00'} · {len * 60} phút</small>
                </div>
              ))}
            </div>
          </div>
        </Card>
        <div className="ws03-stack">
          <Card title="Đang gọi số" delay={80} className="ws03-call">
            <div className="ws03-call__big"><small>Phòng 203 · Nhi khoa</small><b>A-031</b><span>Trần Gia Bảo</span></div>
            <div className="ws03-call__next">{['A-032', 'A-033', 'A-034'].map((n, i) => <span key={n}><b>{n}</b><small>~{(i + 1) * 6} phút</small></span>)}</div>
          </Card>
          <Card title="Chờ xác nhận" extra={<span className="ws03-count">12</span>} delay={140}>
            <ul className="ws03-pend">
              {[['Võ Minh Khang', 'Gói Toàn diện · T7 19/12 07:30', 'Website'], ['Hoàng Bảo Ngọc', 'Nhi khoa · T7 19/12 08:30', 'Zalo'], ['Lâm Quốc Thịnh', 'Tim mạch · CN 20/12 08:00', 'Tổng đài'], ['Mai Thanh Trúc', 'Sản phụ khoa · T2 21/12 09:00', 'Website']].map(([n, x, src], i) => (
                <li key={n}><Av n={n} h={i + 2} /><span><b>{n}</b><small>{x}</small></span><em>{src}</em><span className="ws03-pend__act"><button type="button" aria-label="Xác nhận"><Ico n="check" /></button></span></li>
              ))}
            </ul>
          </Card>
          <Card title="Tỉ lệ đến khám" delay={200}>
            <div className="ws03-show"><Ring v={91} size={92} stroke={9} color={C.teal}><b>91%</b></Ring><p><b>3</b> trễ hẹn · <b>4</b> huỷ hôm nay.<br />Nhắc lịch tự động qua Zalo giúp giảm 38% vắng mặt.</p></div>
          </Card>
        </div>
      </div>
      <Card title="Danh sách lịch hẹn hôm nay" extra={<Tabs items={['Tất cả 74', 'Chờ 12', 'Đang khám 9', 'Hoàn tất 41']} />}><Appts /></Card>
    </Shell>
  );
}

function Patients() {
  const rows: [string, string, number, string, string, string, string, string][] = [
    ['BN-008214', 'Nguyễn Thị Hồng Nhung', 31, 'Nữ', 'Thai sản', '18/12/2026', '14.620.000', 'VIP'],
    ['BN-011532', 'Lê Văn Phúc', 58, 'Nam', 'Tim mạch', '18/12/2026', '28.400.000', 'Mạn tính'],
    ['BN-019874', 'Trần Gia Bảo', 5, 'Nam', 'Nhi khoa', '18/12/2026', '6.250.000', 'Gia đình'],
    ['BN-005621', 'Phạm Thu Hà', 44, 'Nữ', 'Tiêu hoá', '11/12/2026', '9.870.000', 'BHYT'],
    ['BN-021003', 'Võ Minh Khang', 36, 'Nam', 'Gói khám', '02/12/2026', '3.890.000', 'Mới'],
    ['BN-014477', 'Đặng Ngọc Ánh', 27, 'Nữ', 'Da liễu', '28/11/2026', '4.120.000', 'BHTM'],
    ['BN-003318', 'Hoàng Văn Tùng', 67, 'Nam', 'Cơ xương khớp', '25/11/2026', '17.300.000', 'Mạn tính'],
  ];
  return (
    <Shell page="quan-tri/khach-hang" title="Bệnh nhân" sub="24.318 hồ sơ · 1.204 hồ sơ mới trong tháng 12" actions={<><Btn ghost i="dl">Nhập / xuất</Btn><Btn i="plus">Hồ sơ mới</Btn></>}>
      <div className="ws03-kpis ws03-kpis--seg">
        {[['Tổng hồ sơ', '24.318', C.teal, 'users'], ['Tái khám đúng hẹn', '82%', C.sky, 'check'], ['Bệnh mạn tính', '3.417', C.coral, 'heart'], ['Liên kết bảo hiểm', '61%', C.lilac, 'shield']].map(([l, v, c, i], k) => (
          <article key={l} className="ws03-kpi ws03-kpi--mini" data-rv style={{ ...d(k * 70), ['--c' as string]: c }}><div className="ws03-kpi__h"><i><Ico n={i} /></i><span>{l}</span></div><b>{v}</b></article>
        ))}
      </div>
      <div className="ws03-grid ws03-grid--pt">
        <Card className="ws03-card--flush">
          <div className="ws03-tbar">
            <Tabs items={['Tất cả', 'VIP', 'Mạn tính', 'Gia đình', 'Cần tái khám']} />
            <div className="ws03-tbar__r"><label className="ws03-ad__search ws03-ad__search--sm"><Ico n="search" /><input placeholder="Tên, SĐT, mã BN" /></label><Btn ghost i="filter">Lọc</Btn></div>
          </div>
          <div className="ws03-tbl">
            <table>
              <thead><tr><th><input type="checkbox" aria-label="Chọn tất cả" /></th><th>Bệnh nhân</th><th>Tuổi</th><th>Chuyên khoa chính</th><th>Lần khám gần nhất</th><th>Nhóm</th><th className="r">Tổng chi trả</th></tr></thead>
              <tbody>{rows.map(([id, n, a, g, s, last, m, tag], i) => (
                <tr key={id} className={i === 0 ? 'is-sel' : ''}><td><input type="checkbox" defaultChecked={i === 0} aria-label={n} /></td><td><span className="ws03-who"><Av n={n} h={i} /><span><b>{n}</b><small className="mono">{id} · {g}</small></span></span></td><td>{a}</td><td>{s}</td><td>{last}</td><td><span className={`ws03-tag ws03-tag--${i % 4}`}>{tag}</span></td><td className="r"><b>{m}đ</b></td></tr>
              ))}</tbody>
            </table>
          </div>
          <div className="ws03-pager"><span>Hiển thị 1–7 trên 24.318</span><span className="ws03-pager__n">{['‹', '1', '2', '3', '…', '3474', '›'].map((p, i) => <button key={i} type="button" aria-pressed={p === '1'}>{p}</button>)}</span></div>
        </Card>
        <Card className="ws03-prof" delay={120}>
          <div className="ws03-prof__top"><span className="ws03-aav ws03-aav--0 ws03-aav--xl">HN</span><h2>Nguyễn Thị Hồng Nhung</h2><p>BN-008214 · Nữ, 31 tuổi · 0905 ••• 218</p><div className="ws03-prof__tags"><span className="ws03-tag ws03-tag--0">VIP</span><span className="ws03-tag ws03-tag--2">Thai 24 tuần</span></div></div>
          <div className="ws03-prof__vitals">{[['Huyết áp', '112/74'], ['Cân nặng', '58,4 kg'], ['Nhóm máu', 'O+']].map(([k, v]) => <span key={k}><small>{k}</small><b>{v}</b></span>)}</div>
          <h3>Dòng thời gian</h3>
          <ol className="ws03-tline">
            {[['18/12', 'Khám thai 24 tuần', 'ThS.BS Nguyễn Hà My · đang khám', 'in'], ['20/11', 'Siêu âm hình thái', 'Kết quả bình thường', 'ok'], ['22/10', 'Xét nghiệm Double test', 'Nguy cơ thấp', 'ok'], ['05/09', 'Đăng ký gói Thai sản', '14.620.000đ', 'new']].map(([dt, t, x, s]) => (
              <li key={dt} className={`is-${s}`}><small>{dt}</small><b>{t}</b><span>{x}</span></li>
            ))}
          </ol>
          <div className="ws03-prof__acts"><Btn ghost i="chat">Nhắn Zalo</Btn><Btn i="cal">Đặt tái khám</Btn></div>
        </Card>
      </div>
    </Shell>
  );
}

function Content() {
  return (
    <Shell page="quan-tri/noi-dung" title="Nội dung website" sub="Trang, bài viết cẩm nang, thư viện ảnh và menu — chỉnh sửa trực quan, xem trước tức thì." actions={<><Btn ghost i="eye">Xem trước</Btn><Btn i="check">Xuất bản</Btn></>}>
      <div className="ws03-grid ws03-grid--ed">
        <Card className="ws03-tree">
          <Tabs items={['Trang', 'Bài viết', 'Menu']} on={1} />
          <ul className="ws03-tree__list">
            {[['7 dấu hiệu sốt ở trẻ cần đưa đi khám ngay', 'Nhi khoa · bản nháp', 1], ['Huyết áp buổi sáng cao hơn buổi tối?', 'Tim mạch · đã đăng', 0], ['Ăn Tết không lo tăng đường huyết', 'Dinh dưỡng · hẹn 20/12', 0], ['Siêu âm 5D tuần thứ mấy là đẹp nhất?', 'Sản · đã đăng', 0], ['Nội soi không đau: chuẩn bị gì?', 'Tiêu hoá · đã đăng', 0]].map(([t, s, on]) => (
              <li key={t as string} className={on ? 'is-on' : ''}><b>{t}</b><small>{s}</small></li>
            ))}
          </ul>
          <button type="button" className="ws03-abtn ws03-abtn--ghost ws03-abtn--full"><Ico n="plus" />Bài viết mới</button>
        </Card>
        <Card className="ws03-editor" delay={80}>
          <div className="ws03-toolbar">
            {['undo', 'bold', 'italic', 'link', 'list', 'quote', 'img', 'video'].map(i => <button key={i} type="button" aria-label={i}><Ico n={i} /></button>)}
            <span className="ws03-toolbar__sep" /><select defaultValue="Đoạn văn" aria-label="Định dạng"><option>Đoạn văn</option><option>Tiêu đề 2</option></select>
            <span className="ws03-toolbar__save"><i />Đã lưu tự động 09:41</span>
          </div>
          <div className="ws03-doc-ed">
            <p className="ws03-doc-ed__cat">Nhi khoa · Cẩm nang</p>
            <h2 contentEditable suppressContentEditableWarning>7 dấu hiệu sốt ở trẻ cần đưa đi khám ngay, không chờ qua đêm</h2>
            <div className="ws03-doc-ed__hero" aria-hidden="true"><span /><span /><span /><em><Ico n="img" />Ảnh bìa · 1600×900 · sot-o-tre.webp</em></div>
            <p>Sốt là cách cơ thể chống lại nhiễm trùng, và phần lớn các cơn sốt ở trẻ sẽ tự lui sau 2–3 ngày. Tuy vậy, có những dấu hiệu cho thấy bé cần được bác sĩ thăm khám <mark>ngay trong đêm</mark>.</p>
            <div className="ws03-block"><span className="ws03-block__k">Khối · Danh sách nổi bật</span><ul><li>Trẻ dưới 3 tháng sốt từ 38°C</li><li>Co giật, lơ mơ, khó đánh thức</li><li>Phát ban không mất khi ấn</li></ul></div>
            <div className="ws03-block ws03-block--cta"><span className="ws03-block__k">Khối · Nút kêu gọi</span><b>Đặt lịch khám Nhi trong 30 giây</b><span className="ws03-abtn">Đặt lịch</span></div>
            <p className="ws03-doc-ed__add"><Ico n="plus" />Gõ “/” để thêm khối: tiêu đề, ảnh, bảng, câu hỏi thường gặp, bác sĩ…</p>
          </div>
        </Card>
        <div className="ws03-stack">
          <Card title="Xuất bản" delay={140}>
            <dl className="ws03-meta">
              <div><dt>Trạng thái</dt><dd><Pill s="wait">Bản nháp</Pill></dd></div>
              <div><dt>Tác giả</dt><dd>BS.CKII Trần Minh Thư</dd></div>
              <div><dt>Kiểm duyệt y khoa</dt><dd><Pill s="ok">Đã duyệt</Pill></dd></div>
              <div><dt>Hẹn giờ</dt><dd>19/12/2026 · 07:00</dd></div>
            </dl>
          </Card>
          <Card title="SEO" delay={200}>
            <div className="ws03-seo"><small>lamanclinic.vn › cam-nang › sot-o-tre</small><b>7 dấu hiệu sốt ở trẻ cần đưa đi khám ngay | Lam An</b><p>Bác sĩ Nhi liệt kê 7 dấu hiệu sốt nguy hiểm và cách hạ sốt đúng tại nhà…</p></div>
            <div className="ws03-score"><Ring v={86} size={46} stroke={5} color={C.teal}><small className="ws03-ring__t">86</small></Ring><span>Điểm SEO tốt · thiếu 1 liên kết nội bộ</span></div>
          </Card>
        </div>
      </div>
      <div className="ws03-grid ws03-grid--2">
        <Card title="Thư viện ảnh" extra={<Btn ghost i="plus">Tải lên</Btn>}>
          <div className="ws03-media">{Array.from({ length: 8 }, (_, i) => <figure key={i} className={`ws03-thumb ws03-thumb--${'abcd'[i % 4]}`}><span /><span /><span /><figcaption>{['sot-o-tre', 'sieu-am-5d', 'phong-cho', 'bs-minh-thu', 'xet-nghiem', 'noi-soi', 'goi-kham', 'tet-2027'][i]}.webp</figcaption></figure>)}</div>
        </Card>
        <Card title="Menu chính" extra={<Btn ghost i="plus">Thêm mục</Btn>} delay={80}>
          <ol className="ws03-menu-ed">{[['Trang chủ', '/'], ['Giới thiệu', '/gioi-thieu'], ['Chuyên khoa', '/chuyen-khoa', ['Nhi khoa', 'Sản phụ khoa', 'Tim mạch']], ['Cẩm nang', '/cam-nang'], ['Liên hệ', '/lien-he']].map(([n, u, sub]) => (
            <li key={n as string}><span className="ws03-grip" aria-hidden="true">⋮⋮</span><b>{n}</b><small>{u}</small><Ico n="edit" />
              {Array.isArray(sub) && <ol>{sub.map(s => <li key={s}><span className="ws03-grip" aria-hidden="true">⋮⋮</span><b>{s}</b></li>)}</ol>}</li>
          ))}</ol>
        </Card>
      </div>
    </Shell>
  );
}

const Tog = ({ on, label, sub }: { on?: boolean; label: string; sub?: string }) => (
  <label className="ws03-tog"><span><b>{label}</b>{sub && <small>{sub}</small>}</span><input type="checkbox" defaultChecked={on} /><i aria-hidden="true" /></label>
);

function Settings() {
  return (
    <Shell page="quan-tri/cai-dat" title="Cài đặt" sub="Thương hiệu, giờ làm việc, phân quyền nhân sự và kết nối." actions={<Btn i="check">Lưu thay đổi</Btn>}>
      <div className="ws03-grid ws03-grid--set">
        <nav className="ws03-setnav" data-rv>{[['palette', 'Thương hiệu'], ['clock', 'Giờ làm việc'], ['users', 'Nhân sự & quyền'], ['link', 'Kết nối'], ['bell', 'Thông báo'], ['shield', 'Bảo mật']].map(([i, l], k) => <a key={l} href="#" aria-current={k === 0 ? 'true' : undefined}><Ico n={i} />{l}</a>)}</nav>
        <div className="ws03-stack">
          <Card title="Thương hiệu">
            <div className="ws03-brandset">
              <div className="ws03-logoup"><i aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M16 4c5 4 7 8 7 12s-3 9-7 12c-4-3-7-8-7-12s2-8 7-12z" /><path d="M10 16h12M16 10v12" /></svg></i><span><b>logo-lam-an.svg</b><small>Khuyên dùng SVG, nền trong suốt</small></span><Btn ghost>Thay</Btn></div>
              <div className="ws03-fields">
                <label><span>Tên phòng khám</span><input defaultValue="Lam An Clinic" /></label>
                <label><span>Khẩu hiệu</span><input defaultValue="Chăm sóc dịu dàng như bình minh" /></label>
              </div>
              <div><p className="ws03-lbl">Bảng màu</p><div className="ws03-swatches">{[['#0e9f8e', 'Ngọc lam'], ['#0b2b3c', 'Đại dương'], ['#ff7a59', 'San hô'], ['#eaf6fb', 'Sương sớm'], ['#9b8cf0', 'Oải hương']].map(([c, n], i) => <span key={c} className={i === 0 ? 'is-on' : ''}><i style={{ background: c }} /><b>{n}</b><small>{c}</small></span>)}</div></div>
              <div><p className="ws03-lbl">Phông chữ tiêu đề</p><div className="ws03-fonts">{[['Fraunces', 'var(--f-fraunces)'], ['Be Vietnam Pro', 'var(--font-bvp)'], ['Lora', 'var(--f-lora)']].map(([n, f], i) => <span key={n} className={i === 0 ? 'is-on' : ''} style={{ fontFamily: f }}>Aa<small>{n}</small></span>)}</div></div>
            </div>
          </Card>
          <Card title="Nhân sự & phân quyền" extra={<Btn ghost i="plus">Mời thành viên</Btn>} delay={80}>
            <div className="ws03-tbl">
              <table>
                <thead><tr><th>Thành viên</th><th>Vai trò</th><th>Lịch hẹn</th><th>Hồ sơ bệnh án</th><th>Nội dung</th><th>Hoạt động</th></tr></thead>
                <tbody>{[['Quỳnh Trang', 'Quản lý vận hành', 3, 3, 3, 'Đang trực tuyến'], ['BS. Trần Minh Thư', 'Bác sĩ trưởng khoa', 3, 3, 2, '5 phút trước'], ['Lê Thị Thảo', 'Lễ tân', 3, 1, 0, '12 phút trước'], ['Nguyễn Văn Đạt', 'Biên tập nội dung', 0, 0, 3, 'Hôm qua']].map(([n, r, a, b, c, t], i) => (
                  <tr key={n as string}><td><span className="ws03-who"><Av n={n as string} h={i} /><b>{n}</b></span></td><td><span className={`ws03-tag ws03-tag--${i}`}>{r}</span></td>{[a, b, c].map((x, k) => <td key={k}><span className={`ws03-perm ws03-perm--${x}`}>{['Không', 'Xem', 'Sửa', 'Toàn quyền'][x as number]}</span></td>)}<td><small>{t}</small></td></tr>
                ))}</tbody>
              </table>
            </div>
          </Card>
          <div className="ws03-grid ws03-grid--2">
            <Card title="Kết nối" delay={120}>
              <ul className="ws03-integ">{[['Zalo OA', 'Gửi nhắc lịch & kết quả', 1, '#0068ff'], ['Google Lịch', 'Đồng bộ lịch bác sĩ', 1, '#34a853'], ['VNPay', 'Thanh toán đặt cọc', 1, '#e11d48'], ['SMS Brandname', 'LAMANCLINIC', 0, '#f59e0b'], ['HIS bệnh viện', 'Đồng bộ hồ sơ HL7', 0, '#6366f1']].map(([n, s, on, c]) => (
                <li key={n as string}><i style={{ background: c as string }}>{(n as string)[0]}</i><span><b>{n}</b><small>{s}</small></span><Tog on={!!on} label="" /></li>
              ))}</ul>
            </Card>
            <Card title="Thông báo" delay={180}>
              <div className="ws03-togs">
                <Tog on label="Lịch hẹn mới" sub="Đẩy thông báo cho lễ tân" />
                <Tog on label="Bệnh nhân trễ hẹn quá 10 phút" sub="Nhắn Zalo tự động" />
                <Tog on label="Kết quả xét nghiệm bất thường" sub="Báo bác sĩ phụ trách" />
                <Tog label="Báo cáo doanh thu hằng ngày" sub="Email lúc 21:00" />
                <Tog on label="Đánh giá dưới 4 sao" sub="Báo quản lý trong 5 phút" />
              </div>
            </Card>
          </div>
        </div>
      </div>
    </Shell>
  );
}

export function ClinicAdmin({ page }: { page: string }) {
  switch (page) {
    case 'quan-tri/don': return <Schedule />;
    case 'quan-tri/khach-hang': return <Patients />;
    case 'quan-tri/noi-dung': return <Content />;
    case 'quan-tri/cai-dat': return <Settings />;
    default: return <Dashboard />;
  }
}
