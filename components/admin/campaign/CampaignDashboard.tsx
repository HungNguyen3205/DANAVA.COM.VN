'use client';
/**
 * DANAVA CAMPAIGN → Chiến dịch → Tổng quan: số thật của mọi chiến dịch trong 7/30/90 ngày hoặc toàn bộ.
 * Dữ liệu: GET /api/admin/campaigns/dashboard/?range= (lib/campaign-dashboard.ts). null = "chưa có dữ liệu", không đoán số.
 */
import '../../../app/admin/campaign-dashboard.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { CAMPAIGN_STATUS, type CampaignStatus } from '@/lib/campaign';
import { DASHBOARD_RANGES, type CampaignDashboard as Dashboard, type CampaignStat, type DashboardRange, type SeriesPoint } from '@/lib/campaign-dashboard';
import { ErrorState, LoadingState, StatusBadge, TabBar, type Tone } from '../kit';
import { Empty } from '../ui';
import { capi, errText } from './api';

const NA = 'chưa có dữ liệu';
const nf = new Intl.NumberFormat('vi-VN');
const fmtN = (n: number | null) => (n === null ? NA : nf.format(n));
const fmtP = (r: number | null) => (r === null ? NA : `${(r * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`);
const RANGE_TABS = (Object.keys(DASHBOARD_RANGES) as DashboardRange[]).map(id => ({ id, label: DASHBOARD_RANGES[id] }));

const statusOf = (s: string) => (s in CAMPAIGN_STATUS ? CAMPAIGN_STATUS[s as CampaignStatus] : { label: s, tone: 'neutral' as const });

export default function CampaignDashboard({ open }: { open: (id: string) => void }) {
  const [range, setRange] = useState<DashboardRange>('30');
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setError(''); setData(null);
    capi<Dashboard>(`/dashboard/?range=${range}`).then(setData, e => setError(errText(e)));
  }, [range]);
  useEffect(load, [load]);

  return (
    <div className="cpd">
      <TabBar size="sm" tabs={RANGE_TABS} value={range} onChange={id => setRange(id as DashboardRange)} label="Khoảng thời gian" />
      {error ? <ErrorState retry={load}>{error}</ErrorState> : !data ? <LoadingState /> : <Body data={data} open={open} />}
    </div>
  );
}

function Body({ data, open }: { data: Dashboard; open: (id: string) => void }) {
  const t = data.totals;
  if (!t.campaigns) return <Empty title="Chưa có chiến dịch">Tạo chiến dịch ở tab Danh sách, số liệu sẽ hiện ở đây khi có người xem và đăng ký.</Empty>;
  const tiles: { label: string; value: string; empty: boolean; hint?: string }[] = [
    { label: 'Chiến dịch đang chạy', value: `${nf.format(t.active)} / ${nf.format(t.campaigns)}`, empty: false },
    { label: 'Lượt xem trang', value: fmtN(t.views), empty: t.views === null },
    { label: 'Người đăng ký webinar', value: fmtN(t.registrations), empty: t.registrations === null, hint: 'Số điện thoại khác nhau' },
    { label: 'Đã tham dự', value: fmtN(t.attended), empty: t.attended === null, hint: t.attendRate !== null ? `${fmtP(t.attendRate)} người đăng ký` : 'Theo điểm danh' },
    { label: 'Lead tư vấn', value: fmtN(t.leads), empty: t.leads === null, hint: 'Form trên trang chiến dịch' },
    { label: 'Tỷ lệ chuyển đổi', value: fmtP(t.conversion), empty: t.conversion === null, hint: 'Người liên hệ / lượt xem' },
    { label: 'Thành khách (CRM)', value: t.crm ? nf.format(t.crm.won) : NA, empty: !t.crm, hint: t.crm ? `${nf.format(t.crm.contacted)}/${nf.format(t.crm.linked)} đã liên hệ` : undefined }
  ];
  return (
    <>
      <ul className="cpd-kpis" aria-label="Chỉ số tổng">
        {tiles.map(k => (
          <li key={k.label} className="cpd-kpi">
            <span>{k.label}</span>
            <b className={k.empty ? 'is-empty' : undefined}>{k.value}</b>
            {k.hint && <small>{k.hint}</small>}
          </li>
        ))}
      </ul>
      <div className="cpd-charts">
        <BarChart title="Lượt xem trang chiến dịch" unit="lượt xem" series={data.series} pick={p => p.views} color="var(--ax-navy)" bucket={data.bucket} />
        <BarChart title="Người đăng ký webinar" unit="người đăng ký" series={data.series} pick={p => p.registrations} color="var(--ax-accent)" bucket={data.bucket} />
      </div>
      <CampaignTable rows={data.campaigns} open={open} />
      {data.notes.length > 0 && <ul className="cpd-notes">{data.notes.map(n => <li key={n}>{n}</li>)}</ul>}
    </>
  );
}

/* ------------------------------------------------------------ Biểu đồ cột nhỏ (SVG, một chuỗi, một trục) */
function BarChart({ title, unit, series, pick, color, bucket }: { title: string; unit: string; series: SeriesPoint[]; pick: (p: SeriesPoint) => number | null; color: string; bucket: 'day' | 'month' }) {
  const [hover, setHover] = useState<number | null>(null);
  const values = series.map(pick);
  const missing = values.every(v => v === null);
  const total = values.reduce<number>((s, v) => s + (v || 0), 0);
  const max = Math.max(0, ...values.map(v => v || 0));
  const W = 600, H = 150, L = 34, B = 20, T = 8;
  const n = Math.max(1, series.length);
  const step = (W - L) / n;
  const bw = Math.max(2, Math.min(24, step - 2)); // khe 2px giữa các cột
  const y = (v: number) => (max ? H - B - ((H - B - T) * v) / max : H - B);
  const tickIdx = [...new Set([0, Math.floor((n - 1) / 2), n - 1])];
  const label = bucket === 'day' ? 'ngày' : 'tháng';
  const h = hover !== null ? series[hover] : null;

  return (
    <figure className="cpd-chart">
      <figcaption>{title}<small>{missing ? NA : `Tổng ${nf.format(total)}`}</small></figcaption>
      {missing ? <div className="cpd-chart__empty">Chưa có dữ liệu</div> : !total ? <div className="cpd-chart__empty">Chưa có {unit} trong khoảng này</div> : (
        <>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title} theo ${label}: tổng ${nf.format(total)}, cao nhất ${nf.format(max)}`} onMouseLeave={() => setHover(null)}>
            <line className="cpd-grid" x1={L} x2={W} y1={T} y2={T} strokeDasharray="2 3" />
            <line className="cpd-grid" x1={L} x2={W} y1={H - B} y2={H - B} />
            <text className="cpd-axis" x={L - 6} y={T + 3} textAnchor="end">{nf.format(max)}</text>
            <text className="cpd-axis" x={L - 6} y={H - B + 3} textAnchor="end">0</text>
            {series.map((p, i) => {
              const v = values[i] || 0;
              const x = L + i * step + (step - bw) / 2;
              const top = y(v);
              return (
                <g key={p.key} className="cpd-col" tabIndex={0} aria-label={`${p.label}: ${nf.format(v)} ${unit}`}
                  onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}>
                  <rect className="cpd-hit" x={L + i * step} y={T} width={step} height={H - B - T} />
                  {v > 0 && <path className="cpd-bar" fill={color} d={barPath(x, top, bw, H - B - top)} />}
                </g>
              );
            })}
            {tickIdx.map(i => <text key={i} className="cpd-axis" x={L + i * step + step / 2} y={H - 5} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{series[i]?.label}</text>)}
          </svg>
          <div className="cpd-chart__tip" aria-live="polite">{h ? `${h.label}: ${fmtN(pick(h))} ${unit}` : `Rê chuột hoặc dùng Tab để xem từng ${label}.`}</div>
          <table className="ax-sr">
            <caption>{title} theo {label}</caption>
            <thead><tr><th scope="col">{label}</th><th scope="col">{unit}</th></tr></thead>
            <tbody>{series.map(p => <tr key={p.key}><td>{p.label}</td><td>{fmtN(pick(p))}</td></tr>)}</tbody>
          </table>
        </>
      )}
    </figure>
  );
}

/** Cột bo 4px ở đầu, đáy phẳng trên trục */
function barPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/* ------------------------------------------------------------ Bảng chiến dịch */
type SortKey = 'registrations' | 'views' | 'attended' | 'leads' | 'conversion' | 'won';
const COLS: { key: SortKey; label: string }[] = [
  { key: 'views', label: 'Lượt xem' },
  { key: 'registrations', label: 'Đăng ký' },
  { key: 'attended', label: 'Tham dự' },
  { key: 'leads', label: 'Lead' },
  { key: 'conversion', label: 'Chuyển đổi' },
  { key: 'won', label: 'CRM' }
];
const sortVal = (c: CampaignStat, k: SortKey) => (k === 'won' ? c.crm?.won ?? null : c[k]);

function CampaignTable({ rows, open }: { rows: CampaignStat[]; open: (id: string) => void }) {
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'registrations', desc: true });
  const sorted = useMemo(() => [...rows].sort((a, b) => {
    const x = sortVal(a, sort.key), y = sortVal(b, sort.key);
    if (x === null && y === null) return a.name.localeCompare(b.name, 'vi');
    if (x === null) return 1; // chưa có dữ liệu luôn ở cuối
    if (y === null) return -1;
    return (sort.desc ? y - x : x - y) || a.name.localeCompare(b.name, 'vi');
  }), [rows, sort]);
  const toggle = (key: SortKey) => setSort(s => (s.key === key ? { key, desc: !s.desc } : { key, desc: true }));
  const na = <span className="cpd-na">{NA}</span>;

  return (
    <div className="ax-table-wrap">
      <table className="ax-table cpd-table">
        <caption className="ax-sr">Số liệu từng chiến dịch, bấm tiêu đề cột để sắp xếp</caption>
        <thead>
          <tr>
            <th scope="col">Chiến dịch</th>
            {COLS.map(c => {
              const on = sort.key === c.key;
              return (
                <th key={c.key} scope="col" className="num" aria-sort={on ? (sort.desc ? 'descending' : 'ascending') : 'none'}>
                  <button type="button" className="cpd-sort" onClick={() => toggle(c.key)}>
                    {c.label}{on && (sort.desc ? <ArrowDown size={12} aria-hidden="true" /> : <ArrowUp size={12} aria-hidden="true" />)}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map(c => {
            const st = statusOf(c.status);
            return (
              <tr key={c.id}>
                <td>
                  <button type="button" className="cpd-name" onClick={() => open(c.id)}>{c.name}</button>
                  <small>/campaign/{c.slug}/ · <StatusBadge tone={st.tone as Tone}>{st.label}</StatusBadge></small>
                </td>
                <td className="num">{c.views === null ? na : nf.format(c.views)}</td>
                <td className="num">{c.registrations === null ? na : nf.format(c.registrations)}</td>
                <td className="num">{c.attended === null ? na : <>{nf.format(c.attended)}{c.attendRate !== null && <small>{fmtP(c.attendRate)}</small>}</>}</td>
                <td className="num">{c.leads === null ? na : nf.format(c.leads)}</td>
                <td className="num">{c.conversion === null ? na : fmtP(c.conversion)}</td>
                <td className="num">{c.crm === null ? na : <>{nf.format(c.crm.won)} thành khách<small>{nf.format(c.crm.contacted)}/{nf.format(c.crm.linked)} đã liên hệ</small></>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
