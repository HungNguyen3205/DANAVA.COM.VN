/** Biểu đồ SVG tĩnh + bộ icon nét mảnh dùng chung cho giao diện quản trị của các mẫu website (phong-kham, gym-spa). Màu lấy từ currentColor / prop. */
import type { CSSProperties, ReactNode } from 'react';

const xy = (data: number[], w: number, h: number, pad = 3, lo?: number, hi?: number) => {
  const max = hi ?? Math.max(...data), min = lo ?? Math.min(...data);
  return data.map((v, i) => [pad + (i * (w - 2 * pad)) / (data.length - 1), h - pad - ((v - min) / (max - min || 1)) * (h - 2 * pad)]);
};
/** Đường cong mượt (Catmull-Rom → Bézier) */
const smooth = (p: number[][]) => p.reduce((d, q, i, a) => {
  if (!i) return `M${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
  const p0 = a[i - 2] || a[i - 1], p1 = a[i - 1], p3 = a[i + 1] || q;
  const c1 = [p1[0] + (q[0] - p0[0]) / 6, p1[1] + (q[1] - p0[1]) / 6], c2 = [q[0] - (p3[0] - p1[0]) / 6, q[1] - (p3[1] - p1[1]) / 6];
  return `${d} C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
}, '');

export function Spark({ data, className, w = 120, h = 40 }: { data: number[]; className?: string; w?: number; h?: number }) {
  const d = smooth(xy(data, w, h));
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={`${d} L${w - 3} ${h} L3 ${h}Z`} fill="currentColor" fillOpacity=".14" />
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Biểu đồ vùng nhiều chuỗi, có lưới và nhãn trục X */
export function Area({ id, series, labels, w = 640, h = 220, max, grid = '#000', text = '#888' }: {
  id: string; series: { data: number[]; color: string; dash?: boolean }[]; labels: string[]; w?: number; h?: number; max?: number; grid?: string; text?: string;
}) {
  const hi = max ?? Math.max(...series.flatMap(s => s.data)) * 1.1, ch = h - 26;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" aria-hidden="true" style={{ display: 'block', overflow: 'visible' }}>
      <defs>{series.map((s, i) => (
        <linearGradient key={i} id={`${id}-${i}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={s.color} stopOpacity=".32" /><stop offset="1" stopColor={s.color} stopOpacity="0" /></linearGradient>
      ))}</defs>
      {[0, 1, 2, 3, 4].map(i => <line key={i} x1="0" x2={w} y1={6 + (i * (ch - 6)) / 4} y2={6 + (i * (ch - 6)) / 4} stroke={grid} strokeOpacity=".08" strokeDasharray={i === 4 ? '' : '3 5'} />)}
      {series.map((s, i) => {
        const d = smooth(xy(s.data, w, ch, 6, 0, hi));
        return (
          <g key={i}>
            {!s.dash && <path d={`${d} L${w - 6} ${ch} L6 ${ch}Z`} fill={`url(#${id}-${i})`} />}
            <path d={d} fill="none" stroke={s.color} strokeWidth="2.4" strokeDasharray={s.dash ? '5 6' : undefined} strokeLinecap="round" />
          </g>
        );
      })}
      {labels.map((l, i) => <text key={i} x={6 + (i * (w - 12)) / (labels.length - 1)} y={h - 4} fontSize="11" fill={text} textAnchor={i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'}>{l}</text>)}
    </svg>
  );
}

/** Biểu đồ vành khuyên; nội dung giữa đặt qua children (HTML) */
export function Donut({ parts, size = 150, stroke = 18, track = 'rgba(0,0,0,.06)', children, className }: {
  parts: { v: number; color: string }[]; size?: number; stroke?: number; track?: string; children?: ReactNode; className?: string;
}) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, sum = parts.reduce((a, p) => a + p.v, 0);
  let acc = 0;
  return (
    <div className={className} style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        {parts.map((p, i) => {
          const len = (p.v / sum) * c, el = <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color} strokeWidth={stroke} strokeDasharray={`${Math.max(0, len - 3)} ${c}`} strokeDashoffset={-acc} strokeLinecap="round" />;
          acc += len;
          return el;
        })}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', textAlign: 'center' }}>{children}</div>
    </div>
  );
}

/** Vòng tiến độ đơn */
export function Ring({ v, size = 56, stroke = 6, color, track = 'rgba(0,0,0,.08)', children }: { v: number; size?: number; stroke?: number; color: string; track?: string; children?: ReactNode }) {
  return <Donut parts={[{ v, color }, { v: 100 - v, color: 'transparent' }]} size={size} stroke={stroke} track={track}>{children}</Donut>;
}

const ICONS: Record<string, string> = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M16 3.5a4 4 0 0 1 0 7.5M18 15c2.5.6 4 2.6 4 6',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  cog: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.4z',
  ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',
  plus: 'M12 5v14M5 12h14',
  filter: 'M4 5h16l-6 8v6l-4-2v-4z',
  dl: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  img: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  text: 'M5 6h14M12 6v13M9 19h6',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  pulse: 'M3 12h4l2-5 4 10 2-5h6',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  money: 'M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 10v4M18 10v4',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.5 2.9 1-6.1L3.2 9.5l6.1-.9z',
  check: 'M5 12l5 5 9-10',
  chat: 'M4 5h16v11H9l-5 4z',
  bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
  drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z',
  pin: 'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  up: 'M7 14l5-5 5 5',
  down: 'M7 10l5 5 5-5',
  bold: 'M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z',
  italic: 'M11 5h6M7 19h6M14 5l-4 14',
  quote: 'M7 7h4v4c0 3-2 5-4 6M14 7h4v4c0 3-2 5-4 6',
  video: 'M4 6h11v12H4zM15 10l5-3v10l-5-3',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18',
  palette: 'M12 21a9 9 0 1 1 9-9c0 2-1.5 3-3 3h-2a2 2 0 0 0-1.5 3.3A1.7 1.7 0 0 1 12 21zM7.5 11h.01M10 7h.01M15 7.5h.01',
  key: 'M14 10a4 4 0 1 0-3 3.9L13 16h2v2h2v2h3v-3l-6.1-6.1',
  door: 'M5 21V4h11v17M16 4l3 1v16M12 12h.01M3 21h18',
  dumbbell: 'M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12',
  leaf: 'M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l7-7',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z',
  menu: 'M4 7h16M4 12h16M4 17h16',
};

export function Ico({ n, className, style }: { n: string; className?: string; style?: CSSProperties }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[n] || ICONS.dots} />
    </svg>
  );
}

/** Chữ cái đầu cho avatar: "Trần Minh Thư" → "MT" */
export const ini = (name: string) => name.replace(/^(BS\.|ThS\.|TS\.|PT|KTV)\s*/i, '').split(' ').slice(-2).map(w => w[0]).join('').toUpperCase();
