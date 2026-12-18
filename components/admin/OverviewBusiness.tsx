'use client';
/**
 * Tổng quan → "Doanh thu" và "Khách hàng (hội viên)": hai biểu đồ 12 tháng gần nhất, tính từ hồ sơ khách hàng (CRM).
 *  - Doanh thu: cột theo tháng = tổng hoá đơn (dịch vụ có giá theo ngày bắt đầu, hợp đồng theo ngày ký) — lib/crm.ts billing().
 *  - Khách hàng: đường số khách tích luỹ theo tháng tạo hồ sơ; tooltip có số khách mới trong tháng.
 * Hai thước đo khác đơn vị → hai biểu đồ riêng (không dùng hai trục). Có tooltip khi rê chuột và bảng số liệu.
 */
import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { CRM_PHASE, CRM_STAGE, billing, stageOf, summarize, type CrmCustomer, type CrmPhase } from '@/lib/crm';
import { Icon } from '../AdminIcons';

const vnd = (n: number) => new Intl.NumberFormat('vi-VN').format(Math.round(n)) + ' đ';
/** 1.250.000.000 → "1,25 tỷ"; 3.500.000 → "3,5 tr" */
function short(n: number) {
  const f = (v: number) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: v < 10 ? 2 : 1 }).format(v);
  if (n >= 1e9) return `${f(n / 1e9)} tỷ`;
  if (n >= 1e6) return `${f(n / 1e6)} tr`;
  if (n >= 1e3) return `${f(n / 1e3)}k`;
  return String(Math.round(n));
}
/** Mốc trục đẹp: 0, step, 2·step… ≥ max */
function ticks(max: number, n = 4) {
  if (max <= 0) return [0, 1];
  const raw = max / n, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
  const step = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

type Month = { key: string; label: string; long: string; revenue: number; paid: number; owed: number; bills: number; added: number; total: number };

function months(list: CrmCustomer[], now = new Date()): Month[] {
  const out: Month[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    out.push({ key, label: `T${d.getMonth() + 1}`, long: `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`, revenue: 0, paid: 0, owed: 0, bills: 0, added: 0, total: 0 });
  }
  const at = new Map(out.map(m => [m.key, m]));
  const first = out[0].key;
  let before = 0;
  for (const c of list) {
    for (const b of billing(c).bills) {
      const m = at.get(b.date.slice(0, 7));
      if (!m) continue;
      m.revenue += b.amount; m.paid += b.paid; m.owed += b.owed; m.bills++;
    }
    const d = new Date(c.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (key < first) before++;
    else at.get(key) && at.get(key)!.added++;
  }
  let run = before;
  for (const m of out) { run += m.added; m.total = run; }
  return out;
}

/* ---------------------------------------------------------------- Biểu đồ */
/** Tooltip ở hai mép lệch vào trong để không tràn khung */
const tipShift = (i: number, n: number) => (i < 2 ? '-12%' : i > n - 3 ? '-88%' : '-50%');
const W = 560, H = 220, L = 52, R = 12, T = 14, B = 28;
const PW = W - L - R, PH = H - T - B;

function Axis({ tk, fmt }: { tk: number[]; fmt: (n: number) => string }) {
  const top = tk[tk.length - 1];
  return <g className="obz-axis">{tk.map(v => { const y = T + PH - (v / top) * PH; return <g key={v}><line x1={L} x2={W - R} y1={y} y2={y} /><text x={L - 8} y={y + 4} textAnchor="end">{fmt(v)}</text></g>; })}</g>;
}

function RevenueChart({ data }: { data: Month[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const tk = ticks(Math.max(...data.map(d => d.revenue)));
  const top = tk[tk.length - 1];
  const slot = PW / data.length, bw = Math.min(26, slot - 10);
  const h = hover === null ? null : data[hover];
  return (
    <div className="obz-plot" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Doanh thu 12 tháng: ${data.map(d => `${d.long} ${vnd(d.revenue)}`).join('; ')}`}>
        <Axis tk={tk} fmt={short} />
        {data.map((d, i) => {
          const x = L + i * slot + (slot - bw) / 2, bh = top ? (d.revenue / top) * PH : 0, y = T + PH - bh;
          const r = Math.min(4, bh / 2, bw / 2);
          return (
            <g key={d.key} className={`obz-bar${hover === i ? ' is-on' : ''}${hover !== null && hover !== i ? ' is-dim' : ''}`}>
              {bh > 0 && <path d={`M${x},${T + PH} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${T + PH} Z`} />}
              <text x={x + bw / 2} y={H - 8} textAnchor="middle" className="obz-x">{d.label}</text>
              <rect x={L + i * slot} y={T} width={slot} height={PH + B} fill="transparent" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${d.long}: ${vnd(d.revenue)}`} />
            </g>
          );
        })}
        <line className="obz-base" x1={L} x2={W - R} y1={T + PH} y2={T + PH} />
      </svg>
      {h && hover !== null && (
        <div className="obz-tip" style={{ left: `${((L + hover * slot + slot / 2) / W) * 100}%`, ['--tx' as string]: tipShift(hover, data.length) }}>
          <b>{h.long}</b>
          <span><i className="is-rev" />Doanh thu <strong>{vnd(h.revenue)}</strong></span>
          <span>Đã thu <strong>{vnd(h.paid)}</strong></span>
          {h.owed > 0 && <span>Còn nợ <strong>{vnd(h.owed)}</strong></span>}
          <small>{h.bills} hoá đơn</small>
        </div>
      )}
    </div>
  );
}

function MembersChart({ data }: { data: Month[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const tk = ticks(Math.max(...data.map(d => d.total), 4)).map(Math.round).filter((v, i, a) => a.indexOf(v) === i);
  const top = tk[tk.length - 1];
  const slot = PW / data.length;
  const pts = data.map((d, i) => [L + i * slot + slot / 2, T + PH - (d.total / top) * PH] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${pts[pts.length - 1][0]},${T + PH} L${pts[0][0]},${T + PH} Z`;
  const h = hover === null ? null : data[hover];
  return (
    <div className="obz-plot" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Số khách hàng 12 tháng: ${data.map(d => `${d.long} ${d.total}`).join('; ')}`}>
        <defs><linearGradient id="obz-mem" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f26b1d" stopOpacity=".22" /><stop offset="1" stopColor="#f26b1d" stopOpacity="0" /></linearGradient></defs>
        <Axis tk={tk} fmt={v => String(Math.round(v))} />
        <path d={area} fill="url(#obz-mem)" />
        <path d={line} className="obz-line" />
        {hover !== null && <line className="obz-cross" x1={pts[hover][0]} x2={pts[hover][0]} y1={T} y2={T + PH} />}
        {data.map((d, i) => (
          <g key={d.key}>
            <text x={pts[i][0]} y={H - 8} textAnchor="middle" className="obz-x">{d.label}</text>
            {(hover === i || i === data.length - 1) && <circle cx={pts[i][0]} cy={pts[i][1]} r={hover === i ? 5.5 : 4.5} className="obz-dot" />}
            <rect x={L + i * slot} y={T} width={slot} height={PH + B} fill="transparent" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${d.long}: ${d.total} khách, mới ${d.added}`} />
          </g>
        ))}
        <text x={pts[pts.length - 1][0] - 8} y={pts[pts.length - 1][1] - 10} textAnchor="end" className="obz-end">{data[data.length - 1].total} khách</text>
      </svg>
      {h && hover !== null && (
        <div className="obz-tip" style={{ left: `${(pts[hover][0] / W) * 100}%`, ['--tx' as string]: tipShift(hover, data.length) }}>
          <b>{h.long}</b>
          <span><i className="is-mem" />Tổng khách <strong>{h.total}</strong></span>
          <span>Khách mới <strong>+{h.added}</strong></span>
        </div>
      )}
    </div>
  );
}

function DataTable({ data }: { data: Month[] }) {
  return (
    <details className="obz-table">
      <summary>Xem bảng số liệu</summary>
      <table>
        <thead><tr><th>Tháng</th><th>Doanh thu</th><th>Đã thu</th><th>Còn nợ</th><th>Khách mới</th><th>Tổng khách</th></tr></thead>
        <tbody>{[...data].reverse().map(d => <tr key={d.key}><td>{d.long}</td><td>{vnd(d.revenue)}</td><td>{vnd(d.paid)}</td><td>{vnd(d.owed)}</td><td>+{d.added}</td><td>{d.total}</td></tr>)}</tbody>
      </table>
    </details>
  );
}

/* ---------------------------------------------------------------- Khối trên Tổng quan */
/** Mục "Kinh doanh" của Tổng quan: doanh thu, khách hàng, quy trình chăm sóc và (aside) yêu cầu tư vấn mới. */
export default function OverviewBusiness({ aside }: { aside?: ReactNode }) {
  const [list, setList] = useState<CrmCustomer[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch('/api/admin/crm/', { cache: 'no-store' }).then(r => (r.ok ? r.json() : Promise.reject())).then(v => setList(v.items || [])).catch(() => setError(true));
  }, []);
  const data = useMemo(() => (list ? months(list) : null), [list]);
  if (error) return aside ? <div className="ov-row">{aside}</div> : null;
  if (!data || !list) return <div className="ov-row obz"><section className="ov-card obz-skel" /><section className="ov-card obz-skel" /></div>;

  const cur = data[data.length - 1], prev = data[data.length - 2];
  const year = data.reduce((n, d) => n + d.revenue, 0);
  const owed = data.reduce((n, d) => n + d.owed, 0);
  const change = prev.revenue ? Math.round(((cur.revenue - prev.revenue) / prev.revenue) * 100) : null;
  const active = list.filter(c => summarize(c).using.length > 0).length;
  const added = data.slice(-3).reduce((n, d) => n + d.added, 0);
  const phase = (p: CrmPhase) => list.filter(c => stageOf(c) !== 'that-bai' && CRM_STAGE[stageOf(c)].phase === p);
  const quoted = list.filter(c => stageOf(c) === 'bao-gia' || stageOf(c) === 'dam-phan').length;
  const won = list.filter(c => CRM_STAGE[stageOf(c)].phase !== 'truoc').length, lost = list.filter(c => stageOf(c) === 'that-bai').length;
  const rate = won + lost ? Math.round((won / (won + lost)) * 100) : null;

  return (
    <>
      <div className="ov-row obz">
        <section className="ov-card obz-card">
          <div className="ov-card__head">
            <div><h2>Doanh thu</h2><p>12 tháng gần nhất · theo hoá đơn trong hồ sơ khách hàng</p></div>
            <Link href="/admin/crm/" className="ov-link">Hồ sơ khách hàng <Icon name="arrow" size={14} /></Link>
          </div>
          <div className="obz-kpi">
            <div><strong>{vnd(cur.revenue)}</strong><small>Tháng này{change !== null && <em className={change >= 0 ? 'is-up' : 'is-down'}>{change >= 0 ? '▲' : '▼'} {Math.abs(change)}% so với tháng trước</em>}</small></div>
            <div><strong>{year ? short(year) : '0 đ'}</strong><small>Cộng 12 tháng</small></div>
            {owed > 0 && <div className="is-owe"><strong>{short(owed)}</strong><small>Còn phải thu</small></div>}
          </div>
          {year > 0 ? <RevenueChart data={data} /> : (
            <div className="obz-empty">
              <span aria-hidden="true">{[38, 62, 46, 80, 58, 92].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</span>
              <p><b>Chưa có doanh thu được ghi</b>Mở hồ sơ khách → tab <em>Hoá đơn</em> → <em>Tạo hoá đơn</em>, hoặc ghi giá vào dịch vụ. Biểu đồ tự cập nhật.</p>
              <Link href="/admin/crm/" className="ax-btn ax-btn--secondary">Mở hồ sơ khách hàng</Link>
            </div>
          )}
          {year > 0 && <DataTable data={data} />}
        </section>
        <section className="ov-card obz-card">
          <div className="ov-card__head">
            <div><h2>Khách hàng · hội viên</h2><p>Tổng số khách theo tháng tạo hồ sơ</p></div>
            <Link href="/admin/crm/" className="ov-link">Danh sách <Icon name="arrow" size={14} /></Link>
          </div>
          <div className="obz-kpi">
            <div><strong>{list.length}</strong><small>Tổng khách hàng</small></div>
            <div><strong>{active}</strong><small>Đang dùng dịch vụ</small></div>
            <div><strong>+{added}</strong><small>Mới trong 3 tháng</small></div>
          </div>
          <MembersChart data={data} />
        </section>
      </div>
      <div className="ov-row obz">
        <section className="ov-card obz-card">
          <div className="ov-card__head">
            <div><h2>Quy trình chăm sóc</h2><p>Trước → Trong → Sau · {quoted} khách đang chờ chốt báo giá</p></div>
            <Link href="/admin/crm/?xem=quy-trinh" className="ov-link">Mở kanban <Icon name="arrow" size={14} /></Link>
          </div>
          <div className="obz-flow">
            {(Object.keys(CRM_PHASE) as CrmPhase[]).map((p, i) => (
              <Link key={p} href="/admin/crm/?xem=quy-trinh" className={`obz-flow__it is-${p}`}>
                <small>{i + 1}. {CRM_PHASE[p].label}</small><b>{phase(p).length}</b><span>{CRM_PHASE[p].long}</span>
              </Link>
            ))}
          </div>
          <div className="obz-rate">
            <span className="obz-rate__bar" role="img" aria-label={`Tỉ lệ chốt ${rate ?? 0}%`}><i style={{ width: `${rate ?? 0}%` }} /></span>
            <small>{rate === null ? 'Chưa có khách chốt hoặc chưa thành công' : <>Tỉ lệ chốt deal <b>{rate}%</b> · {won} đã chốt · {lost} chưa thành công</>}</small>
          </div>
        </section>
        {aside}
      </div>
    </>
  );
}
