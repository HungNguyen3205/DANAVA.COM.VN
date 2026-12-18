/** Nhịp Club — icon, biểu đồ SVG và tiện ích dùng chung (website + quản trị). CSS: app/demo/web/web-gym-spa.css */
export const B = '/demo/web-gym-spa/';
export const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });
export const ini = (n: string) => n.split(' ').filter(Boolean).slice(-2).map(w => w[0]).join('').toUpperCase();

const P: Record<string, string> = {
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 20c0-3-2-5-5-5',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  cog: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .3-1.5-1.5L17 5l-3-1-1 2h-2l-1-2-3 1 .5 2L6 8.5 4 8l-1 3 2 1v0l-2 1 1 3 2-.3 1.5 1.5L7 19l3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3z',
  ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  plus: 'M12 5v14M5 12h14',
  down: 'M12 4v12M6 11l6 6 6-6M5 20h14',
  filter: 'M4 5h16l-6 8v6l-4-2v-4z',
  pulse: 'M3 12h4l2-6 4 12 2-6h6',
  drop: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
  flame: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 2 1 3 2 3 4 1-2 0-5 0-8z',
  leaf: 'M5 19C5 10 11 5 20 4c0 9-5 15-14 15zM5 19l8-8',
  wave: 'M2 10c3-3 5 3 8 0s5 3 8 0 4 0 4 0M2 16c3-3 5 3 8 0s5 3 8 0 4 0 4 0',
  dumbbell: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  pin: 'M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  phone: 'M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  check: 'M5 12l5 5 9-10',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  img: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
  bold: 'M7 4h6a4 4 0 0 1 0 8H7zM7 12h7a4 4 0 0 1 0 8H7z',
  ital: 'M10 4h8M6 20h8M14 4l-4 16',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  link: 'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1',
  quote: 'M7 7h4v6H5V9zM15 7h4v6h-6V9zM5 13c0 3 1 4 3 4M13 13c0 3 1 4 3 4',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  upload: 'M12 16V4M6 9l6-6 6 6M4 20h16',
  shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
  palette: 'M12 3a9 9 0 0 0 0 18c1 0 2-1 2-2s-1-2 0-3 4 0 5-1 2-3 2-4c0-4-4-8-9-8zM7.5 11h.01M10 7h.01M15 7h.01',
  plug: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2',
  card: 'M3 6h18v12H3zM3 10h18M7 15h4',
  spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  menu: 'M4 7h16M4 12h16M4 17h16',
};
export function Ico({ n, s = 18 }: { n: string; s?: number }) {
  return <svg className="ws04-ico" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n] || P.spark} /></svg>;
}

/* ---------- Biểu đồ ---------- */
const pts = (v: number[], w: number, h: number, pad = 4) => {
  const max = Math.max(...v), min = Math.min(...v), r = max - min || 1;
  return v.map((y, i) => [pad + (i * (w - pad * 2)) / (v.length - 1), pad + (h - pad * 2) * (1 - (y - min) / r)] as [number, number]);
};
const smooth = (p: [number, number][]) => p.reduce((s, [x, y], i) => {
  if (!i) return `M${x},${y}`;
  const [px, py] = p[i - 1], cx = (px + x) / 2;
  return `${s} C${cx},${py} ${cx},${y} ${x},${y}`;
}, '');

export function Spark({ v, c = '#7b5cff', w = 120, h = 36 }: { v: number[]; c?: string; w?: number; h?: number }) {
  const p = pts(v, w, h), line = smooth(p), id = `sp${c.slice(1)}${v.length}${v[0]}`;
  return (
    <svg className="ws04-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} stopOpacity=".35" /><stop offset="1" stopColor={c} stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L${w - 4},${h} L4,${h}Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" />
      <circle cx={p[p.length - 1][0]} cy={p[p.length - 1][1]} r="3" fill={c} />
    </svg>
  );
}

export function Area({ a, b, labels, h = 220 }: { a: number[]; b: number[]; labels: string[]; h?: number }) {
  const w = 640, max = Math.max(...a, ...b) * 1.1;
  const map = (v: number[]) => v.map((y, i) => [24 + (i * (w - 40)) / (v.length - 1), 14 + (h - 44) * (1 - y / max)] as [number, number]);
  const pa = map(a), pb = map(b);
  return (
    <svg className="ws04-area" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Biểu đồ doanh thu">
      <defs>
        <linearGradient id="ws04ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7b5cff" stopOpacity=".38" /><stop offset="1" stopColor="#7b5cff" stopOpacity="0" /></linearGradient>
        <linearGradient id="ws04gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff8f73" stopOpacity=".34" /><stop offset="1" stopColor="#ff8f73" stopOpacity="0" /></linearGradient>
      </defs>
      {[0, 1, 2, 3].map(i => <line key={i} x1="24" x2={w - 16} y1={14 + i * ((h - 44) / 3)} y2={14 + i * ((h - 44) / 3)} stroke="currentColor" strokeOpacity=".08" />)}
      <path d={`${smooth(pa)} L${pa[pa.length - 1][0]},${h - 30} L24,${h - 30}Z`} fill="url(#ws04ga)" />
      <path d={`${smooth(pb)} L${pb[pb.length - 1][0]},${h - 30} L24,${h - 30}Z`} fill="url(#ws04gb)" />
      <path d={smooth(pa)} fill="none" stroke="#7b5cff" strokeWidth="2.6" />
      <path d={smooth(pb)} fill="none" stroke="#ff8f73" strokeWidth="2.6" strokeDasharray="1 0" />
      {pa.map(([x, y], i) => i === pa.length - 3 && <g key={i}><line x1={x} x2={x} y1={y} y2={h - 30} stroke="#7b5cff" strokeOpacity=".4" strokeDasharray="3 4" /><circle cx={x} cy={y} r="5" fill="#fff" stroke="#7b5cff" strokeWidth="3" /></g>)}
      {labels.map((l, i) => <text key={l} x={24 + (i * (w - 40)) / (labels.length - 1)} y={h - 8} textAnchor="middle" fontSize="11" fill="currentColor" fillOpacity=".5">{l}</text>)}
    </svg>
  );
}

export function Bars({ v, labels, hi = -1, h = 150 }: { v: number[]; labels: string[]; hi?: number; h?: number }) {
  const w = 320, max = Math.max(...v), bw = (w - 20) / v.length;
  return (
    <svg className="ws04-bars" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Biểu đồ cột">
      <defs><linearGradient id="ws04gbar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7b5cff" /><stop offset="1" stopColor="#c9a8ff" /></linearGradient></defs>
      {v.map((y, i) => {
        const bh = (h - 30) * (y / max);
        return <g key={i}><rect x={10 + i * bw + bw * .18} y={h - 22 - bh} width={bw * .64} height={bh} rx="6" fill={i === hi ? '#ff8f73' : 'url(#ws04gbar)'} opacity={i === hi ? 1 : .85} /><text x={10 + i * bw + bw / 2} y={h - 6} textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity=".5">{labels[i]}</text></g>;
      })}
    </svg>
  );
}

export function Donut({ parts, label, sub }: { parts: [number, string][]; label: string; sub: string }) {
  const tot = parts.reduce((s, [v]) => s + v, 0), R = 52, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <svg className="ws04-donut" viewBox="0 0 140 140" role="img" aria-label={sub}>
      <circle cx="70" cy="70" r={R} fill="none" stroke="currentColor" strokeOpacity=".07" strokeWidth="16" />
      {parts.map(([v, c], i) => {
        const len = (v / tot) * C, el = <circle key={i} cx="70" cy="70" r={R} fill="none" stroke={c} strokeWidth="16" strokeDasharray={`${Math.max(len - 3, 0)} ${C}`} strokeDashoffset={-acc} strokeLinecap="round" transform="rotate(-90 70 70)" />;
        acc += len; return el;
      })}
      <text x="70" y="68" textAnchor="middle" fontSize="22" fontWeight="800" fill="currentColor">{label}</text>
      <text x="70" y="86" textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity=".55">{sub}</text>
    </svg>
  );
}

export function Ring({ v, c, label }: { v: number; c: string; label: string }) {
  const R = 30, C = 2 * Math.PI * R;
  return (
    <svg className="ws04-ring" viewBox="0 0 80 80" role="img" aria-label={`${label} ${v}%`}>
      <circle cx="40" cy="40" r={R} fill="none" stroke="currentColor" strokeOpacity=".08" strokeWidth="8" />
      <circle cx="40" cy="40" r={R} fill="none" stroke={c} strokeWidth="8" strokeDasharray={`${(v / 100) * C} ${C}`} strokeLinecap="round" transform="rotate(-90 40 40)" />
      <text x="40" y="45" textAnchor="middle" fontSize="15" fontWeight="800" fill="currentColor">{v}%</text>
    </svg>
  );
}

/** Logo: vòng nhịp — nửa sóng tim (tập), nửa gợn nước (phục hồi) */
export function Logo({ light }: { light?: boolean }) {
  return (
    <span className={`ws04-logo${light ? ' ws04-logo--l' : ''}`}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <defs><linearGradient id="ws04lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7b5cff" /><stop offset=".55" stopColor="#ff8f73" /><stop offset="1" stopColor="#7fe3c8" /></linearGradient></defs>
        <circle cx="20" cy="20" r="18" fill="url(#ws04lg)" />
        <path d="M7 21h6l2.5-6 4 12 3-9 2 3h8.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <b>Nhịp<i>club</i></b>
    </span>
  );
}
