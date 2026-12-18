/** Quản trị "Lam Ngọc · Sales Studio" — tổng quan, giao dịch, khách hàng, nội dung, cài đặt (giao diện tĩnh). */
import Link from 'next/link';
import { Fragment } from 'react';
import { DemoFx } from '../../fx';
import { FloorPlan, Ic, Logo, ProjectArt } from './art';
import { AreaChart, Donut, Spark, initials } from './charts';
import { href, PROJECTS } from './site';

const NAV: [string, string, string, string][] = [['quan-tri', 'home', 'Tổng quan', ''], ['quan-tri/don', 'deal', 'Giao dịch', '46'], ['quan-tri/khach-hang', 'users', 'Khách hàng', ''], ['quan-tri/noi-dung', 'edit', 'Nội dung', ''], ['quan-tri/cai-dat', 'cog', 'Cài đặt', '']];
const AV = ['#8a86f0', '#f2b48f', '#6cc6c0', '#e58fb0', '#c9a96e', '#7aa7ff', '#a98be0'];
const Av = ({ n, i = 0 }: { n: string; i?: number }) => <span className="ws06a-av" style={{ background: AV[i % AV.length] }}>{initials(n)}</span>;
const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });
const Btn = ({ ic, children, ghost }: { ic: string; children: React.ReactNode; ghost?: boolean }) => <button type="button" className={`ws06a-btn${ghost ? ' ws06a-btn--ghost' : ''}`}><Ic n={ic} />{children}</button>;
const Pill = ({ t, c }: { t: string; c: string }) => <span className={`ws06a-pill ws06a-pill--${c}`}>{t}</span>;

function AdminShell({ page, title, sub, actions, children }: { page: string; title: string; sub: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="ws06 ws06--admin">
      <DemoFx />
      <aside className="ws06a-side">
        <Link href={href('quan-tri')} className="ws06a-brand"><Logo light /><small>Sales Studio</small></Link>
        <nav aria-label="Quản trị">
          {NAV.map(([p, ic, l, b]) => <Link key={p} href={href(p)} aria-current={p === page ? 'page' : undefined}><Ic n={ic} /><span>{l}</span>{b && <em>{b}</em>}</Link>)}
          <Link href={href('')} className="ws06a-site"><Ic n="globe" /><span>Xem website</span></Link>
        </nav>
        <div className="ws06a-goal">
          <small>Chỉ tiêu Quý IV</small><b>1.240 / 1.500 tỷ</b>
          <i><span style={{ width: '83%' }} /></i><p>Còn 13 ngày · đạt 83%</p>
        </div>
      </aside>
      <div className="ws06a-main">
        <header className="ws06a-top">
          <label className="ws06a-search"><Ic n="search" /><input placeholder="Tìm căn, khách hàng, hợp đồng…" aria-label="Tìm kiếm" /><kbd>Ctrl K</kbd></label>
          <span className="ws06a-date"><Ic n="cal" /> Thứ Sáu, 18/12/2026</span>
          <button className="ws06a-bell" type="button" aria-label="Thông báo"><Ic n="bell" /><i>7</i></button>
          <span className="ws06a-me"><span className="ws06a-av" style={{ background: '#f2b48f' }}>TT</span><span><b>Võ Thanh Trúc</b><small>Giám đốc kinh doanh</small></span></span>
        </header>
        <div className="ws06a-page">
          <div className="ws06a-head">
            <div><h1>{title}</h1><p>{sub}</p></div>
            {actions && <div className="ws06a-actions">{actions}</div>}
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}

/* ============ Tổng quan ============ */
export function Dashboard() {
  const kpi: [string, string, string, number[], string][] = [
    ['Doanh số tháng 12', '486,2 tỷ', '+21,6%', [210, 260, 240, 300, 330, 310, 380, 420, 400, 486], '#8a86f0'],
    ['Căn đã ký HĐ', '128', '+18 căn', [70, 82, 76, 90, 96, 101, 110, 108, 119, 128], '#e8916a'],
    ['Lead mới', '1.942', '+9,4%', [1200, 1350, 1300, 1500, 1580, 1490, 1700, 1820, 1760, 1942], '#3fa9a1'],
    ['Tỷ lệ chuyển đổi', '6,6%', '+0,8 điểm', [4.8, 5, 5.2, 5.1, 5.6, 5.9, 6, 6.2, 6.4, 6.6], '#c9a96e']
  ];
  return (
    <AdminShell page="quan-tri" title="Chào buổi sáng, chị Trúc" sub="Hôm nay có 14 lịch xem nhà mẫu, 6 hợp đồng chờ ký và 3 căn penthouse vừa được giữ chỗ." actions={<><Btn ic="download" ghost>Xuất báo cáo</Btn><Btn ic="plus">Tạo giao dịch</Btn></>}>
      <div className="ws06a-hero" data-rv="">
        <div><small>Mở bán đợt 3 · Lam Ngọc Riverside</small><h2>412 / 612 căn đã có chủ</h2><p>Tháp A còn 38 căn view sông · tháp B mở bảng hàng ngày 20/12.</p></div>
        <div className="ws06a-hero__ring"><Donut parts={[{ v: 67, c: '#f2b48f' }, { v: 33, c: 'rgba(255,255,255,.18)' }]} label="67%" sub="đã bán" /></div>
        <div className="ws06a-hero__art" aria-hidden="true"><ProjectArt id="adh" kind="tower" hue={248} /></div>
      </div>
      <div className="ws06a-kpis">
        {kpi.map(([l, v, dl, s, c], i) => (
          <div key={l} className="ws06a-kpi" data-rv="" style={{ ...d(i * 80), color: c }}>
            <p>{l}</p><b>{v}</b><small>▲ {dl}</small><Spark v={s} className="ws06a-kpi__sp" />
          </div>
        ))}
      </div>
      <div className="ws06a-grid ws06a-grid--21">
        <section className="ws06a-card" data-rv="">
          <div className="ws06a-card__h"><h2>Doanh số ký hợp đồng</h2><div className="ws06a-legend"><span style={{ ['--c' as string]: '#8a86f0' }}>2026</span><span style={{ ['--c' as string]: '#f2b48f' }}>2025</span></div><div className="ws06a-seg"><b>12 tháng</b><span>Quý</span><span>Tuần</span></div></div>
          <p className="ws06a-big">4.268 tỷ ₫ <small>+31% so với 2025</small></p>
          <AreaChart className="ws06a-area" series={[[210, 240, 380, 290, 320, 360, 410, 380, 300, 350, 420, 486], [180, 200, 260, 240, 250, 270, 300, 290, 230, 260, 300, 340]]} colors={['#8a86f0', '#f2b48f']} labels={['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12']} />
        </section>
        <section className="ws06a-card" data-rv="" style={d(120)}>
          <div className="ws06a-card__h"><h2>Cơ cấu theo dự án</h2></div>
          <div className="ws06a-donut">
            <Donut parts={[{ v: 44, c: '#8a86f0' }, { v: 24, c: '#f2b48f' }, { v: 18, c: '#6cc6c0' }, { v: 14, c: '#e58fb0' }]} label="128" sub="căn tháng 12" />
            <ul>{[['Riverside', '44%', '#8a86f0'], ['Tây Hồ', '24%', '#f2b48f'], ['The Lagoon', '18%', '#6cc6c0'], ['Garden', '14%', '#e58fb0']].map(([l, v, c]) => <li key={l} style={{ ['--c' as string]: c }}><span>{l}</span><b>{v}</b></li>)}</ul>
          </div>
        </section>
      </div>
      <div className="ws06a-grid ws06a-grid--3">
        <section className="ws06a-card" data-rv="">
          <div className="ws06a-card__h"><h2>Phễu bán hàng</h2><small>Tháng 12</small></div>
          <div className="ws06a-funnel">{[['Lead', 1942, 100], ['Tư vấn', 864, 72], ['Xem nhà mẫu', 412, 52], ['Giữ chỗ', 186, 34], ['Đặt cọc', 141, 24], ['Ký HĐ', 128, 18]].map(([l, v, w], i) => (
            <div key={l} style={{ ['--w' as string]: `${w}%`, ['--i' as string]: i }}><span>{l}</span><b>{Number(v).toLocaleString('vi-VN')}</b></div>
          ))}</div>
        </section>
        <section className="ws06a-card" data-rv="" style={d(100)}>
          <div className="ws06a-card__h"><h2>Bảng xếp hạng chuyên viên</h2></div>
          <ol className="ws06a-rank">{[['Đặng Quốc Bảo', '62,4 tỷ', 14], ['Huỳnh Mai Anh', '58,1 tỷ', 12], ['Trịnh Gia Huy', '47,9 tỷ', 11], ['Lý Khánh Vy', '41,2 tỷ', 9], ['Bùi Đức Thắng', '36,7 tỷ', 8]].map(([n, v, c], i) => (
            <li key={n as string}><em>{i + 1}</em><Av n={n as string} i={i} /><span><b>{n}</b><small>{c} căn</small></span><strong>{v}</strong></li>
          ))}</ol>
        </section>
        <section className="ws06a-card" data-rv="" style={d(200)}>
          <div className="ws06a-card__h"><h2>Lịch xem nhà mẫu hôm nay</h2><small>14 lịch</small></div>
          <ul className="ws06a-agenda">{[['09:00', 'Gia đình anh Phúc', 'Riverside · 3PN', 'ok'], ['10:30', 'Chị Lê Hồng Nhung', 'Tây Hồ · Penthouse', 'ok'], ['14:00', 'Anh Kenji Sato', 'Tower · sàn văn phòng', 'wait'], ['16:00', 'Ông Trương Văn Định', 'The Lagoon · biệt thự', 'ok'], ['18:30', 'Chị Ngô Bảo Châu', 'Riverside · 2PN', 'wait']].map(([t, n, p, s]) => (
            <li key={t}><b>{t}</b><span><strong>{n}</strong><small>{p}</small></span><Pill t={s === 'ok' ? 'Đã xác nhận' : 'Chờ gọi lại'} c={s === 'ok' ? 'ok' : 'wait'} /></li>
          ))}</ul>
        </section>
      </div>
      <section className="ws06a-card" data-rv="">
        <div className="ws06a-card__h"><h2>Giao dịch gần đây</h2><div className="ws06a-seg"><b>Tất cả</b><span>Đặt cọc</span><span>Ký HĐ</span></div></div>
        <div className="ws06a-tablewrap"><table className="ws06a-table">
          <thead><tr><th>Mã</th><th>Khách hàng</th><th>Căn</th><th>Giá trị</th><th>Chuyên viên</th><th>Trạng thái</th><th>Ngày</th></tr></thead>
          <tbody>{[['GD-2612-086', 'Nguyễn Thị Thanh Hương', 'RS-A-3708 · 3PN', '14,8 tỷ', 'Đặng Quốc Bảo', ['Đã ký HĐ', 'ok']], ['GD-2612-085', 'Phan Minh Quân', 'TH-1204 · 2PN', '12,9 tỷ', 'Huỳnh Mai Anh', ['Đặt cọc', 'violet']], ['GD-2612-084', 'Công ty CP Sao Việt', 'TW-22 · Sàn 1.800 m²', '2,2 tỷ/năm', 'Trịnh Gia Huy', ['Đàm phán', 'wait']], ['GD-2612-083', 'Lâm Thị Kim Ngân', 'LG-V12 · Biệt thự', '26,5 tỷ', 'Lý Khánh Vy', ['Giữ chỗ', 'peach']], ['GD-2612-082', 'Hoàng Gia Bảo', 'RS-B-2105 · 2PN', '10,6 tỷ', 'Bùi Đức Thắng', ['Huỷ', 'no']]].map(([c, n, u, v, s, st], i) => (
            <tr key={c as string}><td className="ws06a-mono">{c}</td><td><span className="ws06a-who"><Av n={n as string} i={i + 2} />{n}</span></td><td>{u}</td><td><b>{v}</b></td><td>{s}</td><td><Pill t={(st as string[])[0]} c={(st as string[])[1]} /></td><td>{18 - i}/12/2026</td></tr>
          ))}</tbody>
        </table></div>
      </section>
    </AdminShell>
  );
}

/* ============ Giao dịch: kanban + bảng hàng ============ */
export function Deals() {
  const cols: [string, string, [string, string, string, string][]][] = [
    ['Lead mới', 'lead', [['Trần Quốc Việt', 'Riverside · 2PN', '11 tỷ', 'Facebook'], ['Mai Phương Thảo', 'Tây Hồ · 3PN', '16 tỷ', 'Website'], ['Đỗ Hải Nam', 'Garden · Shophouse', '29 tỷ', 'Sự kiện']]],
    ['Tư vấn', 'talk', [['Nguyễn Khánh Linh', 'The Lagoon · V08', '24 tỷ', 'Giới thiệu'], ['Vũ Đình Long', 'Riverside · 3PN', '14,2 tỷ', 'Zalo']]],
    ['Giữ chỗ', 'hold', [['Lâm Thị Kim Ngân', 'LG-V12 · Biệt thự', '26,5 tỷ', '50 triệu'], ['Kenji Sato', 'RS-A-4001 · PH', '38 tỷ', '200 triệu'], ['Phạm Anh Tuấn', 'TH-0906 · 2PN', '12,4 tỷ', '50 triệu']]],
    ['Đặt cọc', 'dep', [['Phan Minh Quân', 'TH-1204 · 2PN', '12,9 tỷ', '10%'], ['Trương Mỹ Lệ', 'RS-B-1810 · 1PN', '8,7 tỷ', '10%']]],
    ['Ký HĐ', 'sign', [['Nguyễn Thị Thanh Hương', 'RS-A-3708 · 3PN', '14,8 tỷ', '18/12'], ['Lê Văn Hoà', 'MĐ-V21 · Villa', '15,6 tỷ', '17/12']]]
  ];
  const floors = [30, 29, 28, 27, 26, 25, 24, 23, 22, 21];
  const st = (f: number, u: number) => { const k = (f * 7 + u * 13) % 10; return k < 4 ? 'sold' : k < 6 ? 'dep' : k < 7 ? 'hold' : 'free'; };
  return (
    <AdminShell page="quan-tri/don" title="Giao dịch" sub="46 giao dịch đang mở · tổng giá trị 682 tỷ ₫ · cập nhật 08:42 hôm nay." actions={<><Btn ic="filter" ghost>Bộ lọc</Btn><Btn ic="plus">Thêm giao dịch</Btn></>}>
      <div className="ws06a-tabs"><b>Kanban</b><span>Bảng hàng</span><span>Danh sách</span><span>Hợp đồng</span><em>Dự án: Lam Ngọc Riverside ▾</em></div>
      <div className="ws06a-kanwrap" data-rv="">
        <div className="ws06a-kan">{cols.map(([t, k, cards]) => (
          <section key={t} className={`ws06a-col ws06a-col--${k}`}>
            <header><i /><h2>{t}</h2><span>{cards.length}</span><Ic n="more" /></header>
            {cards.map(([n, u, v, m], i) => (
              <article key={n} className="ws06a-deal">
                <p className="ws06a-deal__u">{u}</p>
                <div className="ws06a-deal__w"><Av n={n} i={i + t.length} /><b>{n}</b></div>
                <div className="ws06a-deal__f"><strong>{v}</strong><small>{k === 'lead' || k === 'talk' ? `Nguồn: ${m}` : k === 'sign' ? `Ký ${m}` : k === 'hold' ? `Phí giữ ${m}` : `Cọc ${m}`}</small></div>
                {k === 'hold' && <div className="ws06a-deal__t"><Ic n="clock" /> Hết hạn giữ chỗ sau {i + 1} ngày</div>}
              </article>
            ))}
            <button type="button" className="ws06a-col__add"><Ic n="plus" /> Thêm thẻ</button>
          </section>
        ))}</div>
      </div>
      <div className="ws06a-grid ws06a-grid--21">
        <section className="ws06a-card" data-rv="">
          <div className="ws06a-card__h"><h2>Bảng hàng · Tháp A, tầng 21–30</h2><div className="ws06a-ulegend">{[['free', 'Còn trống'], ['hold', 'Giữ chỗ'], ['dep', 'Đã cọc'], ['sold', 'Đã bán']].map(([k, l]) => <span key={k} className={`is-${k}`}>{l}</span>)}</div></div>
          <div className="ws06a-unitwrap"><div className="ws06a-units">
            <span className="ws06a-units__c" />{[1, 2, 3, 4, 5, 6, 7, 8].map(u => <span key={u} className="ws06a-units__c">0{u}</span>)}
            {floors.map(f => <Fragment key={f}><span className="ws06a-units__f">T{f}</span>{[1, 2, 3, 4, 5, 6, 7, 8].map(u => <span key={`${f}-${u}`} className={`ws06a-unit is-${st(f, u)}${f === 27 && u === 8 ? ' is-pick' : ''}`} title={`A-${f}0${u}`}>{f}0{u}</span>)}</Fragment>)}
          </div></div>
        </section>
        <section className="ws06a-card ws06a-unitcard" data-rv="" style={d(120)}>
          <div className="ws06a-card__h"><h2>Căn A-2708</h2><Pill t="Còn trống" c="ok" /></div>
          <div className="ws06a-plan"><FloorPlan type="3PN" /></div>
          <dl className="ws06a-dl">{[['Loại', '3PN · góc'], ['Diện tích', '118,4 m²'], ['Hướng', 'Đông Nam · view sông'], ['Đơn giá', '125 triệu/m²'], ['Tổng giá', '14,8 tỷ'], ['Chiết khấu', '9% nếu TT 95%']].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <div className="ws06a-row"><Btn ic="key">Giữ chỗ</Btn><Btn ic="download" ghost>Phiếu tính giá</Btn></div>
        </section>
      </div>
    </AdminShell>
  );
}

/* ============ Khách hàng ============ */
export function Customers() {
  const rows: [string, string, string, string, string, [string, string], string, string][] = [
    ['Nguyễn Thị Thanh Hương', '0903 ••• 218', 'Riverside · 3PN', '14 – 16 tỷ', 'Website', ['Đã mua', 'ok'], 'Đặng Quốc Bảo', 'Hôm nay'],
    ['Kenji Sato', '0938 ••• 552', 'Riverside · Penthouse', '35 – 40 tỷ', 'Giới thiệu', ['Giữ chỗ', 'peach'], 'Trịnh Gia Huy', 'Hôm nay'],
    ['Phan Minh Quân', '0912 ••• 409', 'Tây Hồ · 2PN', '12 – 13 tỷ', 'Facebook', ['Đặt cọc', 'violet'], 'Huỳnh Mai Anh', 'Hôm qua'],
    ['Lâm Thị Kim Ngân', '0987 ••• 130', 'The Lagoon · biệt thự', '25 – 30 tỷ', 'Sự kiện', ['Giữ chỗ', 'peach'], 'Lý Khánh Vy', '16/12'],
    ['Vũ Đình Long', '0909 ••• 775', 'Riverside · 3PN', '13 – 15 tỷ', 'Zalo', ['Tư vấn', 'wait'], 'Bùi Đức Thắng', '16/12'],
    ['Mai Phương Thảo', '0977 ••• 864', 'Tây Hồ · 3PN', '15 – 17 tỷ', 'Website', ['Lead mới', 'lead'], 'Chưa phân', '15/12'],
    ['Đỗ Hải Nam', '0918 ••• 021', 'Garden · Shophouse', '28 – 32 tỷ', 'Sự kiện', ['Tư vấn', 'wait'], 'Đặng Quốc Bảo', '14/12'],
    ['Trương Mỹ Lệ', '0934 ••• 690', 'Riverside · 1PN', '8 – 9 tỷ', 'Google', ['Đặt cọc', 'violet'], 'Huỳnh Mai Anh', '12/12']
  ];
  return (
    <AdminShell page="quan-tri/khach-hang" title="Khách hàng" sub="8.426 khách hàng · 312 khách VIP · 1.942 lead mới trong tháng." actions={<><Btn ic="download" ghost>Nhập Excel</Btn><Btn ic="plus">Thêm khách</Btn></>}>
      <div className="ws06a-segs">{[['Tất cả', '8.426', '#8a86f0'], ['VIP · trên 20 tỷ', '312', '#c9a96e'], ['Đang nóng', '486', '#e8916a'], ['Nhà đầu tư', '1.208', '#3fa9a1'], ['Kiều bào', '264', '#e58fb0']].map(([l, v, c], i) => (
        <div key={l} className={i === 0 ? 'is-on' : ''} style={{ ['--c' as string]: c }} data-rv=""><small>{l}</small><b>{v}</b></div>
      ))}</div>
      <div className="ws06a-grid ws06a-grid--31">
        <section className="ws06a-card" data-rv="">
          <div className="ws06a-card__h ws06a-card__h--tools"><label className="ws06a-search ws06a-search--in"><Ic n="search" /><input placeholder="Tên, số điện thoại…" aria-label="Tìm khách" /></label><div className="ws06a-seg"><b>Mọi giai đoạn</b><span>Nguồn ▾</span><span>Ngân sách ▾</span></div></div>
          <div className="ws06a-tablewrap"><table className="ws06a-table">
            <thead><tr><th><input type="checkbox" aria-label="Chọn tất cả" /></th><th>Khách hàng</th><th>Nhu cầu</th><th>Ngân sách</th><th>Nguồn</th><th>Giai đoạn</th><th>Phụ trách</th><th>Liên hệ</th></tr></thead>
            <tbody>{rows.map(([n, p, need, b, src, [s, c], who, last], i) => (
              <tr key={n} className={i === 1 ? 'is-sel' : ''}><td><input type="checkbox" defaultChecked={i === 1} aria-label={`Chọn ${n}`} /></td><td><span className="ws06a-who"><Av n={n} i={i} /><span><b>{n}</b><small>{p}</small></span></span></td><td>{need}</td><td>{b}</td><td>{src}</td><td><Pill t={s} c={c} /></td><td>{who}</td><td>{last}</td></tr>
            ))}</tbody>
          </table></div>
          <div className="ws06a-foot"><span>1–8 / 8.426</span><div className="ws06a-pager"><b>1</b><span>2</span><span>3</span><span>…</span><span>1.054</span></div></div>
        </section>
        <aside className="ws06a-card ws06a-profile" data-rv="" style={d(120)}>
          <div className="ws06a-profile__top"><span className="ws06a-av ws06a-av--xl" style={{ background: '#7aa7ff' }}>KS</span><h2>Kenji Sato</h2><p>Giám đốc khu vực · Nhà đầu tư Nhật Bản</p><div className="ws06a-row ws06a-row--c"><Pill t="VIP" c="gold" /><Pill t="Giữ chỗ" c="peach" /></div></div>
          <div className="ws06a-score"><small>Điểm tiềm năng</small><b>92</b><i><span style={{ width: '92%' }} /></i></div>
          <dl className="ws06a-dl">{[['Điện thoại', '0938 ••• 552'], ['Email', 'k.sato@•••.jp'], ['Quan tâm', 'Penthouse RS-A-4001'], ['Ngân sách', '35 – 40 tỷ'], ['Phụ trách', 'Trịnh Gia Huy']].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <h3>Hoạt động</h3>
          <ol className="ws06a-act">{[['Giữ chỗ RS-A-4001 · 200 triệu', '18/12 · 08:12'], ['Xem nhà mẫu cùng gia đình', '15/12 · 10:30'], ['Nhận bảng giá penthouse qua email', '12/12 · 16:04'], ['Đăng ký từ sự kiện “Tầng mây”', '29/11 · 20:15']].map(([t, w]) => <li key={t}><b>{t}</b><small>{w}</small></li>)}</ol>
          <div className="ws06a-row"><Btn ic="phone">Gọi</Btn><Btn ic="mail" ghost>Gửi email</Btn></div>
        </aside>
      </div>
    </AdminShell>
  );
}

/* ============ Nội dung (CMS) ============ */
export function Content() {
  return (
    <AdminShell page="quan-tri/noi-dung" title="Nội dung" sub="Bài viết, trang dự án và thư viện hình ảnh của website." actions={<><Btn ic="eye" ghost>Xem trước</Btn><Btn ic="check">Xuất bản</Btn></>}>
      <div className="ws06a-tabs"><b>Bài viết · 174</b><span>Trang dự án · 24</span><span>Trang tĩnh · 9</span><span>Thư viện · 1.286</span></div>
      <div className="ws06a-cms">
        <aside className="ws06a-card ws06a-posts" data-rv="">
          <label className="ws06a-search ws06a-search--in"><Ic n="search" /><input placeholder="Tìm bài viết" aria-label="Tìm bài viết" /></label>
          {[['Toàn cảnh BĐS hạng sang 2026', 'Đang soạn', 'violet'], ['Riverside cất nóc tháp B', 'Đã đăng', 'ok'], ['5 cách đón hoàng hôn ở ban công', 'Đã đăng', 'ok'], ['Luật Đất đai 2024: người mua cần biết', 'Hẹn giờ 20/12', 'peach'], ['Đêm nhạc “Tầng mây”', 'Đã đăng', 'ok'], ['Trần cao 3,2 m thay đổi điều gì?', 'Bản nháp', 'wait']].map(([t, s, c], i) => (
            <div key={t} className={`ws06a-post${i === 0 ? ' is-on' : ''}`}><b>{t}</b><span><Pill t={s} c={c} /><small>{18 - i * 3}/12</small></span></div>
          ))}
        </aside>
        <section className="ws06a-card ws06a-editor" data-rv="" style={d(100)}>
          <div className="ws06a-tool">{['heading', 'bold', 'italic', 'link', 'quote', 'list', 'image', 'play'].map(i => <span key={i}><Ic n={i} /></span>)}<em>Đã lưu tự động · 08:41</em></div>
          <div className="ws06a-doc">
            <p className="ws06a-doc__cat">Thị trường · 8 phút đọc</p>
            <h2>Toàn cảnh bất động sản hạng sang 2026: khi tầm nhìn trở thành tài sản</h2>
            <p>Phân khúc căn hộ có tầm nhìn sông, vịnh, hồ tăng giá trung bình 14%/năm — cao gấp đôi mặt bằng chung. Đây là 5 xu hướng định hình thị trường năm 2027.</p>
            <figure className="ws06a-doc__img"><ProjectArt id="cms" kind="bay" hue={262} /><figcaption>Lam Ngọc Tây Hồ lúc hoàng hôn · minh hoạ</figcaption></figure>
            <div className="ws06a-block is-focus"><span className="ws06a-block__h"><Ic n="quote" /> Trích dẫn</span><blockquote>“Tầm nhìn không thể xây thêm — đó là lý do nó trở thành tài sản khan hiếm nhất.”</blockquote></div>
            <div className="ws06a-embed"><ProjectArt id="cmse" kind="tower" hue={248} /><span><small>Khối dự án</small><b>Lam Ngọc Riverside</b><em>Từ 8,6 tỷ · Thủ Đức</em></span><Ic n="link" /></div>
            <button type="button" className="ws06a-addblock"><Ic n="plus" /> Thêm khối: đoạn văn, ảnh, bảng giá, mặt bằng, video…</button>
          </div>
        </section>
        <aside className="ws06a-card ws06a-meta" data-rv="" style={d(200)}>
          <h3>Xuất bản</h3>
          <dl className="ws06a-dl">{[['Trạng thái', 'Đang soạn'], ['Hiển thị', 'Công khai'], ['Hẹn giờ', '20/12/2026 · 07:00'], ['Tác giả', 'Phạm Thu Ngọc']].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <h3>SEO</h3>
          <div className="ws06a-serp"><small>lamngocland.vn › tin-tuc</small><b>Toàn cảnh BĐS hạng sang 2026 | Lam Ngọc Land</b><p>Căn hộ có tầm nhìn tăng giá 14%/năm. 5 xu hướng định hình thị trường 2027…</p></div>
          <div className="ws06a-score"><small>Điểm SEO</small><b>86</b><i><span style={{ width: '86%' }} /></i></div>
          <h3>Thẻ</h3>
          <div className="ws06a-tags">{['căn hộ hạng sang', 'view sông', 'thị trường 2027', 'đầu tư'].map(t => <span key={t}>{t}</span>)}</div>
        </aside>
      </div>
      <section className="ws06a-card" data-rv="">
        <div className="ws06a-card__h"><h2>Thư viện hình ảnh</h2><small>1.286 tệp · 4,2 GB</small><Btn ic="plus" ghost>Tải lên</Btn></div>
        <div className="ws06a-media">{(['tower', 'twin', 'villa', 'bay', 'hill', 'office', 'resort', 'shop'] as const).map((k, i) => (
          <figure key={k} className={i === 2 ? 'is-on' : ''}><ProjectArt id={`md${i}`} kind={k} hue={200 + i * 12} /><figcaption>{PROJECTS[i].n.toLowerCase().replace(/\s+/g, '-')}.jpg</figcaption></figure>
        ))}</div>
      </section>
    </AdminShell>
  );
}

/* ============ Cài đặt ============ */
export function Settings() {
  const T = ({ on }: { on?: boolean }) => <span className={`ws06a-tg${on ? ' is-on' : ''}`} role="switch" aria-checked={!!on}><i /></span>;
  return (
    <AdminShell page="quan-tri/cai-dat" title="Cài đặt" sub="Thương hiệu, người dùng, tích hợp và thông báo của hệ thống." actions={<Btn ic="check">Lưu thay đổi</Btn>}>
      <div className="ws06a-set">
        <nav className="ws06a-card ws06a-setnav" data-rv="">{[['sparkle', 'Thương hiệu'], ['users', 'Người dùng & quyền'], ['link', 'Tích hợp'], ['bell', 'Thông báo'], ['shield', 'Bảo mật'], ['deal', 'Thanh toán']].map(([ic, l], i) => <span key={l} className={i === 0 ? 'is-on' : ''}><Ic n={ic} />{l}</span>)}</nav>
        <div className="ws06a-setbody">
          <section className="ws06a-card" data-rv="">
            <div className="ws06a-card__h"><h2>Thương hiệu</h2><small>Áp dụng cho website và tài liệu bán hàng</small></div>
            <div className="ws06a-brandset">
              <div className="ws06a-logo"><Logo /><small>logo-lamngoc.svg · 4 KB</small><Btn ic="image" ghost>Đổi logo</Btn></div>
              <div><p className="ws06a-lbl">Bảng màu</p><div className="ws06a-sw">{[['#141a3a', 'Đêm'], ['#8a86f0', 'Iris'], ['#f2b48f', 'Hoàng hôn'], ['#c9a96e', 'Champagne'], ['#f7f3ee', 'Ngọc trai']].map(([c, n], i) => <span key={c} className={i === 1 ? 'is-on' : ''}><i style={{ background: c }} /><b>{n}</b><small>{c}</small></span>)}</div>
                <p className="ws06a-lbl">Phông chữ</p><div className="ws06a-fonts"><span className="is-on"><b className="ws06a-ff1">Aa</b>Cormorant · Tiêu đề</span><span><b>Aa</b>Be Vietnam Pro · Nội dung</span></div></div>
            </div>
          </section>
          <section className="ws06a-card" data-rv="">
            <div className="ws06a-card__h"><h2>Người dùng & phân quyền</h2><Btn ic="plus" ghost>Mời thành viên</Btn></div>
            <div className="ws06a-tablewrap"><table className="ws06a-table">
              <thead><tr><th>Thành viên</th><th>Vai trò</th><th>Dự án</th><th>Đăng nhập</th><th>2FA</th></tr></thead>
              <tbody>{[['Võ Thanh Trúc', 'Quản trị viên', 'Tất cả', 'Đang hoạt động', true], ['Phạm Thu Ngọc', 'Biên tập nội dung', 'Tất cả', '2 giờ trước', true], ['Đặng Quốc Bảo', 'Trưởng nhóm sale', 'Riverside, Garden', '15 phút trước', true], ['Huỳnh Mai Anh', 'Chuyên viên', 'Tây Hồ', 'Hôm qua', false], ['Đại lý Hưng Thịnh', 'Đối tác phân phối', 'The Lagoon', '3 ngày trước', false]].map(([n, r, p, l, f], i) => (
                <tr key={n as string}><td><span className="ws06a-who"><Av n={n as string} i={i} />{n}</span></td><td><Pill t={r as string} c={i === 0 ? 'gold' : i === 4 ? 'peach' : 'violet'} /></td><td>{p}</td><td>{l}</td><td><T on={f as boolean} /></td></tr>
              ))}</tbody>
            </table></div>
          </section>
          <div className="ws06a-grid ws06a-grid--2">
            <section className="ws06a-card" data-rv="">
              <div className="ws06a-card__h"><h2>Tích hợp</h2></div>
              <ul className="ws06a-ints">{[['Zl', 'Zalo OA', 'Gửi bảng giá & nhắc lịch', true, '#2f80ed'], ['Fb', 'Facebook Lead Ads', 'Đồng bộ lead mỗi 5 phút', true, '#4267b2'], ['GA', 'Google Analytics 4', 'Theo dõi chuyển đổi', true, '#f2a93b'], ['VP', 'VNPay', 'Thu phí giữ chỗ online', false, '#d6334a'], ['eS', 'Chữ ký số eSign', 'Ký hợp đồng điện tử', false, '#3fa9a1']].map(([k, n, s, on, c]) => (
                <li key={n as string}><span className="ws06a-int" style={{ background: c as string }}>{k}</span><span><b>{n}</b><small>{s}</small></span><T on={on as boolean} /></li>
              ))}</ul>
            </section>
            <section className="ws06a-card" data-rv="" style={d(100)}>
              <div className="ws06a-card__h"><h2>Thông báo</h2></div>
              <ul className="ws06a-ints">{[['Lead mới từ website', 'Ngay lập tức · Zalo + email', true], ['Giữ chỗ sắp hết hạn', 'Trước 24 giờ', true], ['Hợp đồng chờ duyệt', 'Mỗi sáng 8:00', true], ['Báo cáo doanh số tuần', 'Thứ Hai · email', false], ['Bình luận bài viết', 'Gộp cuối ngày', false]].map(([n, s, on]) => (
                <li key={n as string}><span className="ws06a-int ws06a-int--i"><Ic n="bell" /></span><span><b>{n}</b><small>{s}</small></span><T on={on as boolean} /></li>
              ))}</ul>
            </section>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}


