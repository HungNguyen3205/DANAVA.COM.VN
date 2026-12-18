/** Quản trị "Orbis Việt" — CRM B2B: Tổng quan, Cơ hội bán hàng, Khách hàng, Nội dung, Cài đặt (.ws10). */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DemoFx } from '../../fx';
import { Ic, Spark, Area, Donut } from './art';

const B = '/demo/web-doanh-nghiep';
const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });
const MENU = [['quan-tri', 'grid', 'Tổng quan'], ['quan-tri/don', 'deal', 'Cơ hội bán hàng'], ['quan-tri/khach-hang', 'users', 'Khách hàng'], ['quan-tri/noi-dung', 'edit', 'Nội dung'], ['quan-tri/cai-dat', 'gear', 'Cài đặt']];
const COLORS = ['#5b8cff', '#19c3b3', '#c59bff', '#ff9f68', '#f472b6', '#38bdf8'];
const Av = ({ t, i = 0 }: { t: string; i?: number }) => <span className="ws10-av" style={{ ['--c' as string]: COLORS[i % COLORS.length] }}>{t}</span>;
const Pill = ({ t, k }: { t: string; k: string }) => <span className={`ws10-pill ws10-p-${k}`}>{t}</span>;

function Shell({ page, title, sub, actions, children }: { page: string; title: string; sub: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <main className="ws10 ws10-admin">
      <DemoFx />
      <aside className="ws10-side">
        <Link href={`${B}/quan-tri/`} className="ws10-side-logo">
          <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="#7fe3d8" strokeWidth="3" /><ellipse cx="16" cy="16" rx="15" ry="5" fill="none" stroke="#ff9f68" strokeWidth="1.6" transform="rotate(-25 16 16)" /><circle cx="16" cy="16" r="4" fill="#9db8ff" /></svg>
          <b>Orbis<i>CRM</i></b>
        </Link>
        <nav>
          {MENU.map(([p, ic, t]) => (
            <Link key={p} href={`${B}/${p}/`} className={page === p ? 'is-on' : undefined}><Ic n={ic} /><span className="ws10-side-t">{t}</span>{p === 'quan-tri/don' && <em>12</em>}</Link>
          ))}
        </nav>
        <div className="ws10-side-card">
          <small>Mục tiêu quý IV</small>
          <b>38,2 / 45 tỷ</b>
          <div className="ws10-bar"><i style={{ width: '85%' }} /></div>
          <span>Còn 13 ngày · đạt 85%</span>
        </div>
        <Link href={`${B}/`} className="ws10-side-web"><Ic n="out" /><span className="ws10-side-t">Xem website</span></Link>
      </aside>
      <div className="ws10-main">
        <header className="ws10-top">
          <label className="ws10-search"><Ic n="search" /><input placeholder="Tìm khách hàng, cơ hội, báo giá…" aria-label="Tìm kiếm" /><kbd>Ctrl K</kbd></label>
          <div className="ws10-top-r">
            <button className="ws10-icbtn" aria-label="Thông báo"><Ic n="bell" /><i>5</i></button>
            <div className="ws10-me"><Av t="PT" i={2} /><div><b>Phạm Thu Trang</b><small>Giám đốc Kinh doanh</small></div></div>
          </div>
        </header>
        <div className="ws10-body">
          <div className="ws10-ph">
            <div><h1>{title}</h1><p>{sub}</p></div>
            {actions && <div className="ws10-ph-act">{actions}</div>}
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}

const Btn = ({ children, ghost }: { children: ReactNode; ghost?: boolean }) => <button className={`ws10-abtn${ghost ? ' is-ghost' : ''}`}>{children}</button>;

function Dashboard() {
  const kpi = [
    ['Doanh thu ký kết', '38,2 tỷ', '+18,4%', [12, 18, 15, 22, 26, 24, 31, 38], '#5b8cff'],
    ['Giá trị pipeline', '126 tỷ', '+9,1%', [80, 92, 88, 101, 98, 112, 119, 126], '#19c3b3'],
    ['Tỷ lệ chốt', '27,6%', '+3,2 điểm', [20, 22, 21, 24, 23, 26, 25, 27.6], '#c59bff'],
    ['Chu kỳ bán TB', '64 ngày', '−8 ngày', [80, 78, 75, 74, 70, 68, 66, 64], '#ff9f68'],
  ] as const;
  return (
    <>
      <div className="ws10-hello" data-rv>
        <div><small>Thứ Sáu, 18/12/2026</small><h2>Chào buổi sáng, Trang ✦</h2><p>Có <b>3 hợp đồng</b> chờ ký và <b>5 báo giá</b> hết hạn trong tuần này.</p></div>
        <div className="ws10-hello-orb" aria-hidden="true"><i /><i /><i /></div>
      </div>
      <div className="ws10-kpis">
        {kpi.map(([t, v, c, data, col], i) => (
          <div key={t} className="ws10-kpi" data-rv style={d(i * 80)}>
            <small>{t}</small><b>{v}</b><span className="ws10-up">{c}</span>
            <Spark data={[...data]} color={col} />
          </div>
        ))}
      </div>
      <div className="ws10-grid2">
        <section className="ws10-card" data-rv>
          <div className="ws10-card-h"><h3>Doanh thu theo tháng</h3><div className="ws10-tabs"><span>Quý</span><span className="is-on">Năm</span></div></div>
          <div className="ws10-legend"><span><i style={{ background: '#5b8cff' }} />2026 · 248 tỷ</span><span><i style={{ background: '#ff9f68' }} />2025 · 196 tỷ</span></div>
          <Area a={[14, 16, 19, 18, 22, 21, 24, 23, 26, 25, 30, 38]} b={[12, 13, 15, 14, 17, 16, 18, 17, 19, 20, 22, 25]} labels={['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12']} />
        </section>
        <section className="ws10-card" data-rv style={d(100)}>
          <div className="ws10-card-h"><h3>Phễu bán hàng</h3><small>126 tỷ</small></div>
          <div className="ws10-funnel">
            {[['Tiềm năng', 48, '52 tỷ', 100], ['Khảo sát', 31, '34 tỷ', 78], ['Báo giá', 19, '24 tỷ', 58], ['Đàm phán', 9, '11 tỷ', 40], ['Ký kết', 6, '5,2 tỷ', 26]].map(([t, n, v, w], i) => (
              <div key={t as string} style={{ ['--w' as string]: `${w}%`, ['--c' as string]: COLORS[i] }}><i /><span>{t}</span><b>{n}</b><em>{v}</em></div>
            ))}
          </div>
        </section>
      </div>
      <div className="ws10-grid3">
        <section className="ws10-card" data-rv>
          <div className="ws10-card-h"><h3>Doanh thu theo giải pháp</h3></div>
          <div className="ws10-donut-wrap">
            <Donut parts={[{ v: 42, c: '#5b8cff' }, { v: 24, c: '#19c3b3' }, { v: 18, c: '#c59bff' }, { v: 16, c: '#ff9f68' }]} />
            <div className="ws10-donut-c"><b>248</b><small>tỷ đồng</small></div>
          </div>
          <ul className="ws10-dl">{[['Nhà máy thông minh', '42%', '#5b8cff'], ['IoT & Digital Twin', '24%', '#19c3b3'], ['AI chất lượng', '18%', '#c59bff'], ['Năng lượng xanh', '16%', '#ff9f68']].map(([t, v, c]) => <li key={t}><i style={{ background: c }} />{t}<b>{v}</b></li>)}</ul>
        </section>
        <section className="ws10-card" data-rv style={d(80)}>
          <div className="ws10-card-h"><h3>Xếp hạng kinh doanh</h3><small>Tháng 12</small></div>
          <div className="ws10-rank">
            {[['LH', 'Lê Hoàng', 9.4], ['MQ', 'Mai Quyên', 7.8], ['ĐK', 'Đỗ Khang', 6.1], ['TN', 'Trịnh Nhi', 4.6], ['BS', 'Bùi Sơn', 3.2]].map(([a, n, v], i) => (
              <div key={n as string}><em>{i + 1}</em><Av t={a as string} i={i} /><span>{n}</span><div className="ws10-bar"><i style={{ width: `${(v as number) * 10}%`, background: COLORS[i] }} /></div><b>{String(v).replace('.', ',')} tỷ</b></div>
            ))}
          </div>
        </section>
        <section className="ws10-card" data-rv style={d(160)}>
          <div className="ws10-card-h"><h3>Việc hôm nay</h3><small>4/7</small></div>
          <ul className="ws10-tasks">
            {[['Gửi báo giá Sao Mai Foods giai đoạn 2', '09:30', 1], ['Demo Digital Twin cho Lạc Hồng Auto', '10:30', 1], ['Họp pháp chế hợp đồng Vinametal', '13:30', 1], ['Khảo sát nhà máy Tân Long Pharma', '14:00', 1], ['Gọi lại Phú Thành Steel', '15:30', 0], ['Cập nhật forecast quý I/2027', '16:00', 0], ['Duyệt bài “Orbis One 5.0”', '17:00', 0]].map(([t, h, ok]) => (
              <li key={t as string} className={ok ? 'is-done' : undefined}><span className="ws10-cb">{ok ? <Ic n="check" /> : null}</span><p>{t}</p><small>{h}</small></li>
            ))}
          </ul>
        </section>
      </div>
      <section className="ws10-card" data-rv>
        <div className="ws10-card-h"><h3>Hợp đồng gần đây</h3><span className="ws10-link">Xem tất cả <Ic n="arrow" /></span></div>
        <div className="ws10-tbl-wrap">
          <table className="ws10-tbl">
            <thead><tr><th>Mã HĐ</th><th>Khách hàng</th><th>Giải pháp</th><th>Giá trị</th><th>Ngày ký</th><th>Trạng thái</th></tr></thead>
            <tbody>
              {[['HĐ-2612-041', 'Sao Mai Foods', 'Nhà máy thông minh', '8,6 tỷ', '16/12/2026', ['Đã ký', 'ok']], ['HĐ-2612-040', 'Đông Á Textile', 'AI kiểm định', '3,2 tỷ', '14/12/2026', ['Đã ký', 'ok']], ['HĐ-2612-039', 'Vinametal', 'IoT & Digital Twin', '5,4 tỷ', '12/12/2026', ['Chờ ký', 'warn']], ['HĐ-2612-038', 'Mekong Agri', 'Năng lượng xanh', '2,1 tỷ', '09/12/2026', ['Pháp chế', 'info']], ['HĐ-2612-037', 'Tân Long Pharma', 'Bảo mật OT', '1,4 tỷ', '05/12/2026', ['Đã huỷ', 'bad']]].map(([m, c, s, v, dt, [st, k]], i) => (
                <tr key={m as string}><td className="ws10-mono">{m}</td><td><div className="ws10-co"><Av t={(c as string).split(' ').map(w => w[0]).join('').slice(0, 2)} i={i} />{c}</div></td><td>{s}</td><td><b>{v}</b></td><td>{dt}</td><td><Pill t={st} k={k} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function Pipeline() {
  const cols: [string, string, [string, string, string, string, number, string][]][] = [
    ['Tiềm năng', '#8a94b3', [['Phú Thành Steel', 'Hệ thống MES 2 xưởng cán', '4,2 tỷ', 'BS', 20, '22/12'], ['Hải Đăng Plastic', 'IoT giám sát máy ép', '1,1 tỷ', 'TN', 15, '28/12'], ['An Phát Paper', 'Điện mặt trời áp mái', '6,8 tỷ', 'ĐK', 10, '05/01']]],
    ['Khảo sát', '#19c3b3', [['Tân Long Pharma', 'Bảo mật OT nhà máy GMP', '1,9 tỷ', 'MQ', 35, '18/12'], ['Bình Minh Dairy', 'Digital Twin dây chuyền sữa', '3,6 tỷ', 'LH', 40, '21/12']]],
    ['Báo giá', '#5b8cff', [['Sao Mai Foods', 'Nhà máy thông minh GĐ2', '12,4 tỷ', 'LH', 60, '19/12'], ['Kim Long Wood', 'AI phân loại gỗ', '2,3 tỷ', 'TN', 55, '23/12'], ['Đại Việt Cable', 'MES + ERP tích hợp', '5,1 tỷ', 'ĐK', 50, '30/12']]],
    ['Đàm phán', '#c59bff', [['Lạc Hồng Auto', 'Robot hàn + Digital Twin', '9,8 tỷ', 'MQ', 75, '20/12'], ['Mekong Agri', 'Kho lạnh thông minh', '3,4 tỷ', 'BS', 70, '24/12']]],
    ['Ký kết', '#ff9f68', [['Vinametal', 'IoT & Digital Twin', '5,4 tỷ', 'LH', 95, '19/12'], ['Đông Á Textile', 'AI kiểm định GĐ2', '2,8 tỷ', 'MQ', 90, '22/12']]],
  ];
  return (
    <>
      <div className="ws10-pipe-sum" data-rv>
        {[['Tổng pipeline', '126 tỷ'], ['Dự báo có trọng số', '58,4 tỷ'], ['Cơ hội đang mở', '48'], ['Sắp hết hạn', '5']].map(([t, v]) => <div key={t}><small>{t}</small><b>{v}</b></div>)}
        <div className="ws10-tabs"><span className="is-on">Kanban</span><span>Danh sách</span><span>Lịch</span></div>
      </div>
      <div className="ws10-kanban-wrap">
        <div className="ws10-kanban">
          {cols.map(([t, c, cards], ci) => (
            <div key={t} className="ws10-col" style={{ ['--c' as string]: c }} data-rv>
              <div className="ws10-col-h"><i /><b>{t}</b><em>{cards.length}</em><span>{cards.reduce((s, k) => s + parseFloat(k[2].replace(',', '.')), 0).toFixed(1).replace('.', ',')} tỷ</span></div>
              {cards.map(([co, s, v, a, p, dl], i) => (
                <article key={co} className={`ws10-deal${ci === 3 && i === 0 ? ' is-lift' : ''}`}>
                  <div className="ws10-deal-t"><b>{co}</b><Ic n="more" /></div>
                  <p>{s}</p>
                  <div className="ws10-deal-v"><b>{v}</b><span>{p}%</span></div>
                  <div className="ws10-bar"><i style={{ width: `${p}%`, background: c }} /></div>
                  <div className="ws10-deal-f"><Av t={a} i={ci + i} /><small><Ic n="clock" /> {dl}</small>{p >= 50 && <span className="ws10-doc"><Ic n="doc" /> Báo giá</span>}</div>
                </article>
              ))}
              <button className="ws10-add"><Ic n="plus" /> Thêm cơ hội</button>
            </div>
          ))}
        </div>
      </div>
      <div className="ws10-grid2">
        <section className="ws10-card" data-rv>
          <div className="ws10-card-h"><h3>Báo giá & Hợp đồng</h3><div className="ws10-tabs"><span className="is-on">Báo giá</span><span>Hợp đồng</span></div></div>
          <div className="ws10-tbl-wrap">
            <table className="ws10-tbl">
              <thead><tr><th>Số</th><th>Khách hàng</th><th>Giá trị</th><th>Hiệu lực</th><th>Trạng thái</th></tr></thead>
              <tbody>
                {[['BG-1218', 'Sao Mai Foods', '12,4 tỷ', '31/12/2026', ['Đã gửi', 'info']], ['BG-1215', 'Kim Long Wood', '2,3 tỷ', '25/12/2026', ['Đã xem', 'warn']], ['BG-1211', 'Đại Việt Cable', '5,1 tỷ', '10/01/2027', ['Nháp', 'mute']], ['BG-1207', 'Lạc Hồng Auto', '9,8 tỷ', '20/12/2026', ['Chấp nhận', 'ok']]].map(([n, c, v, h, [s, k]]) => (
                  <tr key={n as string}><td className="ws10-mono">{n}</td><td>{c}</td><td><b>{v}</b></td><td>{h}</td><td><Pill t={s} k={k} /></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="ws10-card ws10-detail" data-rv style={d(100)}>
          <div className="ws10-card-h"><h3>Lạc Hồng Auto</h3><Pill t="Đàm phán" k="info" /></div>
          <p className="ws10-muted">Robot hàn + Digital Twin · 9,8 tỷ · xác suất 75%</p>
          <ol className="ws10-act">
            {[['Gửi bản hợp đồng nháp v3', 'Mai Quyên · 17/12, 16:20', 'doc'], ['Cuộc gọi với Giám đốc Kỹ thuật — đồng ý phạm vi', 'Mai Quyên · 16/12, 10:05', 'phone'], ['Demo Digital Twin tại nhà máy Vĩnh Phúc', 'Lê Quang Đức · 12/12', 'chip'], ['Gửi báo giá BG-1207', 'Mai Quyên · 08/12', 'mail']].map(([t, m, ic]) => (
              <li key={t}><span><Ic n={ic} /></span><div><b>{t}</b><small>{m}</small></div></li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}

function Customers() {
  const rows: [string, string, string, string, string, number, [string, string]][] = [
    ['Sao Mai Foods', 'Thực phẩm', 'Long An', 'Nguyễn Thị Hoa', '24,6 tỷ', 92, ['Chiến lược', 'ok']],
    ['Vinametal', 'Thép', 'Hải Phòng', 'Trần Đức Thịnh', '18,2 tỷ', 84, ['Chiến lược', 'ok']],
    ['Lạc Hồng Auto', 'Ô tô', 'Vĩnh Phúc', 'Phan Văn Lộc', '15,9 tỷ', 78, ['Đang mở rộng', 'info']],
    ['Đông Á Textile', 'Dệt may', 'Bình Dương', 'Trần Minh Long', '11,4 tỷ', 88, ['Chiến lược', 'ok']],
    ['Tân Long Pharma', 'Dược phẩm', 'Bắc Ninh', 'Đặng Mỹ Linh', '6,3 tỷ', 61, ['Cần chăm sóc', 'warn']],
    ['Mekong Agri', 'Nông nghiệp', 'Cần Thơ', 'Lý Thanh Tùng', '5,5 tỷ', 70, ['Đang mở rộng', 'info']],
    ['Phú Thành Steel', 'Thép', 'Bà Rịa – Vũng Tàu', 'Hồ Quốc Bảo', '—', 34, ['Tiềm năng', 'mute']],
    ['Hải Đăng Plastic', 'Nhựa', 'Đồng Nai', 'Vũ Thu Hà', '0,8 tỷ', 42, ['Rủi ro rời bỏ', 'bad']],
  ];
  return (
    <>
      <div className="ws10-kpis">
        {[['Tổng khách hàng', '326', '+14 tháng này'], ['Khách hàng chiến lược', '42', 'chiếm 68% doanh thu'], ['Điểm sức khoẻ TB', '74/100', '+4 điểm'], ['NPS', '62', 'Xuất sắc']].map(([t, v, s], i) => (
          <div key={t} className="ws10-kpi ws10-kpi-s" data-rv style={d(i * 70)}><small>{t}</small><b>{v}</b><span className="ws10-up">{s}</span></div>
        ))}
      </div>
      <section className="ws10-card" data-rv>
        <div className="ws10-card-h ws10-toolbar">
          <div className="ws10-tabs"><span className="is-on">Tất cả · 326</span><span>Chiến lược · 42</span><span>Cần chăm sóc · 18</span><span>Tiềm năng · 97</span></div>
          <div className="ws10-tools"><span className="ws10-chip-f"><Ic n="filter" /> Ngành: Tất cả</span><span className="ws10-chip-f">Khu vực: Toàn quốc</span></div>
        </div>
        <div className="ws10-tbl-wrap">
          <table className="ws10-tbl ws10-tbl-cus">
            <thead><tr><th>Doanh nghiệp</th><th>Ngành</th><th>Khu vực</th><th>Người liên hệ</th><th>Doanh thu luỹ kế</th><th>Sức khoẻ</th><th>Phân loại</th></tr></thead>
            <tbody>
              {rows.map(([c, n, kv, p, v, h, [s, k]], i) => (
                <tr key={c} className={i === 2 ? 'is-sel' : undefined}>
                  <td><div className="ws10-co"><Av t={c.split(' ').map(w => w[0]).join('').slice(0, 2)} i={i} /><div><b>{c}</b><small>MST 0{310 + i * 7}4{i}82{i}</small></div></div></td>
                  <td>{n}</td><td>{kv}</td><td>{p}</td><td><b>{v}</b></td>
                  <td><div className="ws10-health"><div className="ws10-bar"><i style={{ width: `${h}%`, background: h > 75 ? '#19c3b3' : h > 50 ? '#ffb454' : '#f26d7d' }} /></div><span>{h}</span></div></td>
                  <td><Pill t={s} k={k} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="ws10-tbl-f"><span>Hiển thị 1–8 trên 326</span><div className="ws10-pager-s"><span>‹</span><span className="is-on">1</span><span>2</span><span>3</span><span>›</span></div></div>
      </section>
      <div className="ws10-grid2">
        <section className="ws10-card ws10-profile" data-rv>
          <div className="ws10-profile-h"><Av t="LH" i={3} /><div><h3>Lạc Hồng Auto</h3><p>Sản xuất linh kiện ô tô · 1.800 nhân sự · Vĩnh Phúc</p></div></div>
          <div className="ws10-profile-k">{[['3', 'Hợp đồng'], ['15,9 tỷ', 'Doanh thu'], ['2', 'Nhà máy'], ['2019', 'Khách từ']].map(([v, t]) => <div key={t}><b>{v}</b><small>{t}</small></div>)}</div>
          <h4>Người liên hệ</h4>
          <div className="ws10-contacts">{[['PL', 'Phan Văn Lộc', 'Giám đốc Kỹ thuật'], ['NT', 'Ngô Thanh Tâm', 'Trưởng phòng Mua hàng'], ['HV', 'Hà Việt', 'Kế toán trưởng']].map(([a, n, r], i) => <div key={n}><Av t={a} i={i + 1} /><div><b>{n}</b><small>{r}</small></div><Ic n="mail" /></div>)}</div>
        </section>
        <section className="ws10-card" data-rv style={d(100)}>
          <div className="ws10-card-h"><h3>Phân bố theo ngành</h3></div>
          <div className="ws10-bars">
            {[['Dệt may', 62], ['Thực phẩm', 54], ['Điện tử', 48], ['Ô tô', 39], ['Logistics', 35], ['Dược', 31], ['Thép', 29], ['Năng lượng', 22]].map(([t, v], i) => (
              <div key={t as string}><span style={{ height: `${(v as number) * 1.4}%`, background: `linear-gradient(180deg, ${COLORS[i % 4]}, ${COLORS[(i + 1) % 4]}55)` }}><em>{v}</em></span><small>{t}</small></div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

function Content() {
  return (
    <>
      <div className="ws10-tabs ws10-tabs-l" data-rv><span className="is-on">Bài viết · 86</span><span>Trang · 12</span><span>Giải pháp · 6</span><span>Thư viện · 1.248</span></div>
      <div className="ws10-editor">
        <section className="ws10-card ws10-ed" data-rv>
          <div className="ws10-ed-bar">
            {['bold', 'italic', 'list', 'quote', 'link', 'image'].map(n => <span key={n}><Ic n={n} /></span>)}
            <i />
            <span className="ws10-ed-sel">Đoạn văn ▾</span>
            <em><span className="ws10-dot" /> Đã lưu 10:42</em>
          </div>
          <div className="ws10-ed-doc">
            <span className="ws10-tag">Sự kiện</span>
            <h2 contentEditable={false}>Orbis Việt ra mắt Orbis One 5.0 với trợ lý AI cho quản đốc</h2>
            <p>Ngày 12/12/2026 tại Hà Nội, Orbis Việt chính thức giới thiệu phiên bản 5.0 của nền tảng Orbis One — lần đầu tích hợp trợ lý AI trò chuyện bằng tiếng Việt với dữ liệu dây chuyền theo thời gian thực.</p>
            <div className="ws10-block ws10-block-on">
              <small className="ws10-block-l">Khối · Ảnh minh hoạ</small>
              <div className="ws10-block-img"><svg viewBox="0 0 400 120" aria-hidden="true"><defs><linearGradient id="ws10-bi" x1="0" x2="1"><stop offset="0" stopColor="#19c3b3" /><stop offset=".5" stopColor="#5b8cff" /><stop offset="1" stopColor="#c59bff" /></linearGradient></defs><rect width="400" height="120" rx="12" fill="url(#ws10-bi)" opacity=".25" /><circle cx="200" cy="60" r="34" fill="url(#ws10-bi)" /><ellipse cx="200" cy="60" rx="80" ry="18" fill="none" stroke="#fff" strokeWidth="2" transform="rotate(-14 200 60)" /></svg></div>
              <small>Chú thích: Giao diện trợ lý AI trên màn hình điều khiển trung tâm.</small>
            </div>
            <div className="ws10-block ws10-block-q">“Chúng tôi muốn mỗi quản đốc có một kỹ sư dữ liệu luôn ở bên cạnh.” — Phạm Thu Trang</div>
            <div className="ws10-block ws10-block-stats"><div><b>5.0</b><small>Phiên bản</small></div><div><b>40+</b><small>Tính năng mới</small></div><div><b>320</b><small>Nhà máy cập nhật</small></div></div>
            <button className="ws10-add-block"><Ic n="plus" /> Thêm khối: Văn bản · Ảnh · Trích dẫn · Số liệu · Nút CTA</button>
          </div>
        </section>
        <aside className="ws10-ed-side">
          <section className="ws10-card" data-rv style={d(80)}>
            <div className="ws10-card-h"><h3>Xuất bản</h3><Pill t="Nháp" k="mute" /></div>
            <ul className="ws10-kv"><li><span>Trạng thái</span><b>Chờ duyệt</b></li><li><span>Lịch đăng</span><b>19/12/2026 · 08:00</b></li><li><span>Tác giả</span><b>Phạm Thu Trang</b></li><li><span>Ngôn ngữ</span><b>VI · EN</b></li></ul>
            <div className="ws10-row-btn"><Btn ghost>Xem trước</Btn><Btn>Lên lịch</Btn></div>
          </section>
          <section className="ws10-card" data-rv style={d(140)}>
            <div className="ws10-card-h"><h3>SEO</h3><b className="ws10-score">86</b></div>
            <div className="ws10-serp"><small>orbisviet.vn › tin-tuc › orbis-one-5</small><b>Orbis One 5.0: Trợ lý AI cho quản đốc nhà máy</b><p>Nền tảng sản xuất thông minh Orbis One 5.0 tích hợp trợ lý AI tiếng Việt, dự báo bảo trì và…</p></div>
          </section>
          <section className="ws10-card" data-rv style={d(200)}>
            <div className="ws10-card-h"><h3>Thư viện media</h3><span className="ws10-link">Tải lên</span></div>
            <div className="ws10-media">
              {[0, 1, 2, 3, 4, 5].map(i => <div key={i} className={`ws10-m ws10-m${i}`}>{i === 1 && <span><Ic n="check" /></span>}</div>)}
            </div>
          </section>
        </aside>
      </div>
      <section className="ws10-card" data-rv>
        <div className="ws10-card-h"><h3>Bài viết gần đây</h3><Btn><Ic n="plus" /> Bài mới</Btn></div>
        <div className="ws10-tbl-wrap">
          <table className="ws10-tbl">
            <thead><tr><th>Tiêu đề</th><th>Chuyên mục</th><th>Tác giả</th><th>Lượt xem</th><th>Ngày</th><th>Trạng thái</th></tr></thead>
            <tbody>
              {[['Hoàn thành nhà máy thông minh cho Sao Mai Foods', 'Dự án', 'Lê Quang Đức', '4.812', '08/12/2026', ['Đã đăng', 'ok']], ['Báo cáo ESG 2026', 'Bền vững', 'Võ Ngọc Anh', '2.390', '02/12/2026', ['Đã đăng', 'ok']], ['Digital Twin là gì?', 'Công nghệ', 'Lê Quang Đức', '9.127', '27/11/2026', ['Đã đăng', 'ok']], ['Tổng kết Orbis Summit 2026', 'Sự kiện', 'Mai Quyên', '—', '22/12/2026', ['Lên lịch', 'info']], ['Case study: Lạc Hồng Auto', 'Dự án', 'Đỗ Khang', '—', '—', ['Nháp', 'mute']]].map(([t, c, a, v, dt, [s, k]]) => (
                <tr key={t as string}><td><b>{t}</b></td><td>{c}</td><td>{a}</td><td>{v}</td><td>{dt}</td><td><Pill t={s} k={k} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

const Tg = ({ on }: { on?: boolean }) => <span className={`ws10-tg${on ? ' is-on' : ''}`} role="switch" aria-checked={!!on}><i /></span>;

function Settings() {
  return (
    <div className="ws10-set">
      <nav className="ws10-set-nav" data-rv>
        {['Thương hiệu', 'Giao diện', 'Người dùng & Phân quyền', 'Tích hợp', 'Thông báo', 'Bảo mật', 'Hoá đơn'].map((t, i) => <span key={t} className={i === 0 ? 'is-on' : undefined}>{t}</span>)}
      </nav>
      <div className="ws10-set-main">
        <section className="ws10-card" data-rv>
          <div className="ws10-card-h"><h3>Thương hiệu</h3><Btn>Lưu thay đổi</Btn></div>
          <div className="ws10-brand">
            <div className="ws10-brand-logo"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="#19c3b3" strokeWidth="3" /><ellipse cx="16" cy="16" rx="15" ry="5" fill="none" stroke="#ff9f68" strokeWidth="1.6" transform="rotate(-25 16 16)" /><circle cx="16" cy="16" r="4" fill="#5b8cff" /></svg><small>Đổi logo</small></div>
            <div className="ws10-fields">
              <label>Tên doanh nghiệp<input defaultValue="Công ty CP Công nghệ Orbis Việt" /></label>
              <label>Khẩu hiệu<input defaultValue="Kiến tạo nhà máy biết suy nghĩ" /></label>
              <label>Tên miền<input defaultValue="orbisviet.vn" /></label>
            </div>
          </div>
          <h4>Bảng màu</h4>
          <div className="ws10-swatches">
            {[['#0b1530', 'Chủ đạo'], ['#5b8cff', 'Nhấn'], ['#19c3b3', 'Phụ'], ['#c59bff', 'Ánh tím'], ['#ff9f68', 'Ấm']].map(([c, t], i) => (
              <div key={c} className={i === 1 ? 'is-on' : undefined}><span style={{ background: c }} /><b>{t}</b><small>{c}</small></div>
            ))}
            <div className="ws10-sw-add"><Ic n="plus" /></div>
          </div>
          <h4>Phông chữ</h4>
          <div className="ws10-fonts"><div className="is-on"><b style={{ fontFamily: 'var(--f-unbounded)' }}>Aa</b><small>Unbounded · Tiêu đề</small></div><div><b style={{ fontFamily: 'var(--font-bvp)' }}>Aa</b><small>Be Vietnam Pro · Nội dung</small></div><div><b style={{ fontFamily: 'var(--f-spaceg)' }}>Aa</b><small>Space Grotesk</small></div></div>
        </section>
        <section className="ws10-card" data-rv>
          <div className="ws10-card-h"><h3>Người dùng & Phân quyền</h3><Btn ghost><Ic n="plus" /> Mời thành viên</Btn></div>
          <div className="ws10-tbl-wrap">
            <table className="ws10-tbl">
              <thead><tr><th>Thành viên</th><th>Vai trò</th><th>Truy cập gần nhất</th><th>2FA</th></tr></thead>
              <tbody>
                {[['PT', 'Phạm Thu Trang', 'trang.pt@orbisviet.vn', 'Quản trị viên', '2 phút trước', true], ['LH', 'Lê Hoàng', 'hoang.le@orbisviet.vn', 'Trưởng nhóm KD', '1 giờ trước', true], ['MQ', 'Mai Quyên', 'quyen.mai@orbisviet.vn', 'Kinh doanh', 'Hôm qua', true], ['VA', 'Võ Ngọc Anh', 'anh.vn@orbisviet.vn', 'Biên tập viên', '3 ngày trước', false]].map(([a, n, e, r, t, f], i) => (
                  <tr key={n as string}><td><div className="ws10-co"><Av t={a as string} i={i + 2} /><div><b>{n}</b><small>{e}</small></div></div></td><td><Pill t={r as string} k={i === 0 ? 'info' : 'mute'} /></td><td>{t}</td><td><Tg on={f as boolean} /></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <div className="ws10-grid2">
          <section className="ws10-card" data-rv>
            <div className="ws10-card-h"><h3>Tích hợp</h3></div>
            <div className="ws10-integ">
              {[['Zalo OA', 'Nhận lead & nhắn tin', '#0068ff', true], ['MISA AMIS', 'Đồng bộ hoá đơn', '#1aa1e6', true], ['Google Workspace', 'Lịch & email', '#ea4335', true], ['Microsoft Teams', 'Họp trực tuyến', '#6264a7', false], ['Slack', 'Thông báo nhóm', '#4a154b', false]].map(([n, s, c, on]) => (
                <div key={n as string}><span className="ws10-integ-ic" style={{ background: c as string }}>{(n as string)[0]}</span><div><b>{n}</b><small>{s}</small></div><Tg on={on as boolean} /></div>
              ))}
            </div>
          </section>
          <section className="ws10-card" data-rv style={d(100)}>
            <div className="ws10-card-h"><h3>Thông báo</h3></div>
            <div className="ws10-notif">
              <div className="ws10-notif-h"><span /><b>Email</b><b>Ứng dụng</b><b>Zalo</b></div>
              {[['Cơ hội mới được giao', 1, 1, 1], ['Báo giá được khách xem', 0, 1, 1], ['Hợp đồng sắp hết hạn', 1, 1, 0], ['Bình luận bài viết', 0, 1, 0], ['Báo cáo tuần', 1, 0, 0]].map(([t, a, b, c]) => (
                <div key={t as string}><span>{t}</span><Tg on={!!a} /><Tg on={!!b} /><Tg on={!!c} /></div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export function CorpAdmin({ page }: { page: string }) {
  switch (page) {
    case 'quan-tri/don':
      return <Shell page={page} title="Cơ hội bán hàng" sub="48 cơ hội đang mở · cập nhật 18/12/2026, 09:12" actions={<><Btn ghost><Ic n="filter" /> Bộ lọc</Btn><Btn><Ic n="plus" /> Tạo cơ hội</Btn></>}><Pipeline /></Shell>;
    case 'quan-tri/khach-hang':
      return <Shell page={page} title="Khách hàng" sub="Quản lý doanh nghiệp, người liên hệ và sức khoẻ tài khoản" actions={<><Btn ghost>Xuất Excel</Btn><Btn><Ic n="plus" /> Thêm khách hàng</Btn></>}><Customers /></Shell>;
    case 'quan-tri/noi-dung':
      return <Shell page={page} title="Nội dung" sub="Soạn thảo bài viết, trang và thư viện media của website" actions={<><Btn ghost>Xem trước</Btn><Btn>Xuất bản</Btn></>}><Content /></Shell>;
    case 'quan-tri/cai-dat':
      return <Shell page={page} title="Cài đặt" sub="Thương hiệu, người dùng, tích hợp và thông báo"><Settings /></Shell>;
    default:
      return <Shell page="quan-tri" title="Tổng quan" sub="Hiệu quả kinh doanh tháng 12/2026" actions={<><Btn ghost>Tháng 12 ▾</Btn><Btn><Ic n="plus" /> Tạo báo giá</Btn></>}><Dashboard /></Shell>;
  }
}
