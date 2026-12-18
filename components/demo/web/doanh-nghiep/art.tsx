/** Minh hoạ SVG + icon nét mảnh cho mẫu "Orbis Việt" (.ws10). Không dùng ảnh ngoài. */
import type { ReactNode } from 'react';

/** Quả cầu mạng lưới: kinh tuyến, vĩ tuyến, các nút kết nối và quỹ đạo */
export function Globe({ className }: { className?: string }) {
  const nodes = [[160, 92], [232, 128], [118, 168], [206, 206], [262, 182], [92, 118], [178, 262], [140, 228], [244, 86]];
  return (
    <svg className={className} viewBox="0 0 360 360" aria-hidden="true">
      <defs>
        <radialGradient id="ws10-gl" cx="38%" cy="32%" r="70%">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".95" />
          <stop offset=".45" stopColor="#bfe9ff" stopOpacity=".55" />
          <stop offset="1" stopColor="#7c6cff" stopOpacity=".35" />
        </radialGradient>
        <linearGradient id="ws10-orb" x1="0" x2="1">
          <stop offset="0" stopColor="#19c3b3" />
          <stop offset=".5" stopColor="#5b8cff" />
          <stop offset="1" stopColor="#c59bff" />
        </linearGradient>
      </defs>
      <circle cx="180" cy="180" r="120" fill="url(#ws10-gl)" />
      <g fill="none" stroke="#3d4f8f" strokeOpacity=".28" strokeWidth="1">
        {[0, 30, 60, 90, 120, 150].map(a => <ellipse key={a} cx="180" cy="180" rx={Math.abs(120 * Math.cos((a * Math.PI) / 180)) || 1} ry="120" />)}
        {[-80, -40, 0, 40, 80].map(y => <ellipse key={y} cx="180" cy={180 + y} rx={Math.sqrt(120 * 120 - y * y)} ry={Math.sqrt(120 * 120 - y * y) * 0.22} />)}
      </g>
      <g stroke="url(#ws10-orb)" strokeWidth="1.4" fill="none" opacity=".9">
        {nodes.slice(1).map((n, i) => <path key={i} d={`M${nodes[i][0]} ${nodes[i][1]} Q180 150 ${n[0]} ${n[1]}`} />)}
      </g>
      {nodes.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="9" fill="#5b8cff" opacity=".18" className="ws10-pulse" style={{ animationDelay: `${i * 0.35}s` }} />
          <circle cx={x} cy={y} r="3.6" fill={i % 3 ? '#19c3b3' : '#ff9f68'} />
        </g>
      ))}
      <ellipse cx="180" cy="180" rx="170" ry="52" fill="none" stroke="url(#ws10-orb)" strokeWidth="1.6" transform="rotate(-18 180 180)" strokeDasharray="4 7" />
      <ellipse cx="180" cy="180" rx="150" ry="40" fill="none" stroke="#c59bff" strokeOpacity=".55" strokeWidth="1" transform="rotate(24 180 180)" />
      <circle r="6" fill="#ff9f68" className="ws10-sat"><animateMotion dur="9s" repeatCount="indefinite" path="M10 180 A170 52 0 1 1 350 180 A170 52 0 1 1 10 180" /></circle>
    </svg>
  );
}

/** Con chip bán dẫn kiểu isometric */
export function Chip({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 240 200" aria-hidden="true">
      <defs>
        <linearGradient id="ws10-chip" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9f0ff" /><stop offset="1" stopColor="#c9d6ff" />
        </linearGradient>
        <linearGradient id="ws10-chipT" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#19c3b3" /><stop offset="1" stopColor="#5b8cff" />
        </linearGradient>
      </defs>
      <g stroke="#5b8cff" strokeOpacity=".5" strokeWidth="1.5">
        {[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={`M${62 + i * 14} ${58 + i * 7} l-20 -10`} />)}
        {[0, 1, 2, 3, 4, 5].map(i => <path key={'b' + i} d={`M${134 + i * 14} ${142 - i * 7} l20 10`} />)}
      </g>
      <path d="M120 40 L200 80 L120 120 L40 80Z" fill="url(#ws10-chipT)" />
      <path d="M40 80 L120 120 L120 140 L40 100Z" fill="#3d4fb0" />
      <path d="M200 80 L120 120 L120 140 L200 100Z" fill="#26358a" />
      <path d="M120 58 L164 80 L120 102 L76 80Z" fill="url(#ws10-chip)" opacity=".9" />
      <g stroke="#5b8cff" strokeWidth="1" fill="none" opacity=".8">
        <path d="M98 80 L120 69 L142 80 L120 91Z" /><path d="M120 69 V58 M142 80 H158 M98 80 H84" />
      </g>
    </svg>
  );
}

/** Dây chuyền nhà máy nét mảnh */
export function Factory({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 420 200" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 170 V96 l60 -30 v30 l60 -30 v30 l60 -30 v104" />
      <path d="M200 170 V70 h40 v-40 h18 v40 h34 v100" />
      <path d="M292 170 V110 h108 v60" />
      <path d="M10 170 H410" />
      <g strokeDasharray="3 5"><path d="M249 30 c-6 -10 6 -14 0 -24" /></g>
      {[36, 96, 156].map(x => <rect key={x} x={x} y="120" width="22" height="16" rx="2" />)}
      <rect x="214" y="96" width="62" height="22" rx="3" />
      <path d="M300 150 h92" /><circle cx="314" cy="150" r="7" /><circle cx="346" cy="150" r="7" /><circle cx="378" cy="150" r="7" />
      <rect x="320" y="124" width="22" height="18" rx="2" className="ws10-box" />
      <path d="M220 140 h50 M220 152 h50" opacity=".6" />
    </svg>
  );
}

/** Khối hình học 3D mờ ảo dùng làm nền */
export function Shapes({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 600 500" aria-hidden="true">
      <defs>
        <linearGradient id="ws10-s1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a8f0e6" /><stop offset="1" stopColor="#5b8cff" /></linearGradient>
        <linearGradient id="ws10-s2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd9bd" /><stop offset="1" stopColor="#c59bff" /></linearGradient>
        <radialGradient id="ws10-s3" cx="35%" cy="30%"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#9db8ff" /></radialGradient>
      </defs>
      <g className="ws10-float">
        <path d="M110 120 l70 -40 l70 40 v80 l-70 40 l-70 -40Z" fill="url(#ws10-s1)" opacity=".85" />
        <path d="M110 120 l70 40 l70 -40 M180 160 v80" stroke="#fff" strokeOpacity=".6" fill="none" />
      </g>
      <circle cx="450" cy="140" r="64" fill="url(#ws10-s3)" className="ws10-float ws10-d2" />
      <g className="ws10-float ws10-d3">
        <path d="M380 330 a70 70 0 1 0 140 0 a70 22 0 1 0 -140 0" fill="url(#ws10-s2)" opacity=".9" />
        <ellipse cx="450" cy="330" rx="70" ry="22" fill="#fff" opacity=".5" />
      </g>
      <path d="M90 380 l60 -100 l60 100Z" fill="url(#ws10-s2)" opacity=".7" className="ws10-float ws10-d2" />
    </svg>
  );
}

/** Bản đồ Việt Nam cách điệu bằng chấm + ghim văn phòng */
export function MapArt({ className }: { className?: string }) {
  const dots: [number, number][] = [];
  const shape = (x: number, y: number) => {
    // Hình chữ S đơn giản hoá
    const cx = y < 140 ? 150 + (y - 60) * 0.35 : y < 260 ? 178 + Math.sin((y - 140) / 40) * 22 : 190 - (y - 260) * 0.45;
    const w = y < 130 ? 70 - (y - 40) * 0.4 : y < 300 ? 22 : 40;
    return Math.abs(x - cx) < w / 2;
  };
  for (let y = 40; y <= 380; y += 12) for (let x = 60; x <= 300; x += 12) if (shape(x, y)) dots.push([x, y]);
  return (
    <svg className={className} viewBox="0 0 360 420" aria-hidden="true">
      <g fill="#5b8cff">{dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" opacity={0.25 + ((i * 7) % 10) / 20} />)}</g>
      <path d="M150 74 C220 120 160 200 186 230 C210 260 170 320 166 352" fill="none" stroke="url(#ws10-orbm)" strokeWidth="2" strokeDasharray="5 6" />
      <defs><linearGradient id="ws10-orbm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#19c3b3" /><stop offset="1" stopColor="#c59bff" /></linearGradient></defs>
      {[[150, 74, 'Hà Nội'], [186, 230, 'Đà Nẵng'], [166, 352, 'TP.HCM']].map(([x, y, t]) => (
        <g key={t as string} transform={`translate(${x} ${y})`}>
          <circle r="16" fill="#19c3b3" opacity=".2" className="ws10-pulse" />
          <circle r="6" fill="#0b1530" stroke="#fff" strokeWidth="2" />
          <rect x="14" y="-13" width={(t as string).length * 8 + 16} height="26" rx="13" fill="#fff" stroke="#dfe6f7" />
          <text x="22" y="5" fontSize="12" fontWeight="700" fill="#0b1530">{t}</text>
        </g>
      ))}
    </svg>
  );
}

const P: Record<string, ReactNode> = {
  chip: <><rect x="6" y="6" width="12" height="12" rx="2" /><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" /></>,
  factory: <><path d="M3 21V10l5 3V10l5 3V6h4v15M3 21h18M17 21V3h3v18" /></>,
  cloud: <path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18Z" />,
  shield: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6Z" /><path d="M9 12l2 2 4-4" /></>,
  ai: <><circle cx="12" cy="12" r="3" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3" /></>,
  bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7Z" />,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  deal: <><path d="M3 7h13l5 5-5 5H3Z" /><circle cx="8" cy="12" r="1.5" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" /></>,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16Z" /><path d="M13 7l4 4" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  bell: <><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4Z" /><path d="M10 21h4" /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  phone: <path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2Z" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
  pin: <><path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12Z" /><circle cx="12" cy="9" r="2.5" /></>,
  leaf: <path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15ZM5 19l7-7" />,
  doc: <><path d="M6 3h8l4 4v14H6Z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-9 9" /></>,
  check: <path d="M5 12l5 5 9-10" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  filter: <path d="M3 5h18l-7 8v6l-4 2v-8Z" />,
  bold: <path d="M7 4h6a4 4 0 0 1 0 8H7Zm0 8h7a4 4 0 0 1 0 8H7Z" />,
  italic: <path d="M10 4h8M6 20h8M14 4l-4 16" />,
  list: <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />,
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  quote: <path d="M7 7h4v6H5v-2a4 4 0 0 1 2-4Zm8 0h4v6h-6v-2a4 4 0 0 1 2-4Z" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" />,
  out: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />,
};
export function Ic({ n, className }: { n: string; className?: string }) {
  return (
    <svg className={className ?? 'ws10-ic'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[n]}</svg>
  );
}

/** Đường cong mượt cho biểu đồ */
export const smooth = (pts: number[][]) => pts.reduce((d, q, i, a) => {
  if (!i) return `M${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
  const p0 = a[i - 2] || a[i - 1], p1 = a[i - 1], p3 = a[i + 1] || q;
  const c1 = [p1[0] + (q[0] - p0[0]) / 6, p1[1] + (q[1] - p0[1]) / 6], c2 = [q[0] - (p3[0] - p1[0]) / 6, q[1] - (p3[1] - p1[1]) / 6];
  return `${d} C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
}, '');
const pts = (data: number[], w: number, h: number, pad = 4) => {
  const max = Math.max(...data), min = Math.min(...data);
  return data.map((v, i) => [pad + (i * (w - 2 * pad)) / (data.length - 1), h - pad - ((v - min) / (max - min || 1)) * (h - 2 * pad)]);
};

export function Spark({ data, color = '#5b8cff' }: { data: number[]; color?: string }) {
  const d = smooth(pts(data, 120, 40));
  return (
    <svg className="ws10-spark" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true">
      <path d={`${d} L116 40 L4 40Z`} fill={color} fillOpacity=".14" />
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Biểu đồ vùng 2 chuỗi có lưới + nhãn */
export function Area({ a, b, labels }: { a: number[]; b: number[]; labels: string[] }) {
  const W = 640, H = 220, max = Math.max(...a, ...b) * 1.1;
  const to = (data: number[]) => data.map((v, i) => [30 + (i * (W - 40)) / (data.length - 1), H - 24 - (v / max) * (H - 40)]);
  const da = smooth(to(a)), db = smooth(to(b));
  return (
    <svg className="ws10-area" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="ws10-ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5b8cff" stopOpacity=".35" /><stop offset="1" stopColor="#5b8cff" stopOpacity="0" /></linearGradient>
        <linearGradient id="ws10-gl2" x1="0" x2="1"><stop offset="0" stopColor="#19c3b3" /><stop offset=".6" stopColor="#5b8cff" /><stop offset="1" stopColor="#c59bff" /></linearGradient>
      </defs>
      {[0, 1, 2, 3].map(i => <line key={i} x1="30" x2={W - 10} y1={16 + i * 46} y2={16 + i * 46} stroke="#e4e9f6" strokeDasharray="3 5" />)}
      <path d={`${da} L${W - 10} ${H - 24} L30 ${H - 24}Z`} fill="url(#ws10-ga)" />
      <path d={da} fill="none" stroke="url(#ws10-gl2)" strokeWidth="3" strokeLinecap="round" />
      <path d={db} fill="none" stroke="#ff9f68" strokeWidth="2" strokeDasharray="6 6" />
      {to(a).map(([x, y], i) => i === a.length - 3 ? <g key={i}><line x1={x} x2={x} y1={y} y2={H - 24} stroke="#5b8cff" strokeOpacity=".4" /><circle cx={x} cy={y} r="6" fill="#fff" stroke="#5b8cff" strokeWidth="3" /></g> : null)}
      {labels.map((l, i) => <text key={l} x={30 + (i * (W - 40)) / (labels.length - 1)} y={H - 4} fontSize="11" textAnchor="middle" fill="#8a94b3">{l}</text>)}
    </svg>
  );
}

export function Donut({ parts }: { parts: { v: number; c: string }[] }) {
  const total = parts.reduce((s, p) => s + p.v, 0), r = 52, C = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg className="ws10-donut" viewBox="0 0 140 140" aria-hidden="true">
      <circle cx="70" cy="70" r={r} fill="none" stroke="#eef1fa" strokeWidth="16" />
      {parts.map((p, i) => {
        const len = (p.v / total) * C, el = <circle key={i} cx="70" cy="70" r={r} fill="none" stroke={p.c} strokeWidth="16" strokeDasharray={`${len - 3} ${C - len + 3}`} strokeDashoffset={-acc} transform="rotate(-90 70 70)" strokeLinecap="round" />;
        acc += len; return el;
      })}
    </svg>
  );
}
