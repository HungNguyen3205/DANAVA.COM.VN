/** Biểu đồ SVG tĩnh dùng chung cho trang quản trị của mẫu web-du-lich và web-doanh-nghiep (màu theo currentColor / tham số). */

const pts = (v: number[], w: number, h: number, pad = 4) => {
  const max = Math.max(...v), min = Math.min(...v), r = max - min || 1;
  return v.map((y, i) => [pad + (i * (w - pad * 2)) / (v.length - 1), pad + (h - pad * 2) * (1 - (y - min) / r)] as const);
};
/** Đường cong mượt (Catmull-Rom → Bézier) */
const smooth = (p: readonly (readonly [number, number])[]) =>
  p.reduce((d, [x, y], i) => {
    if (!i) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
    const [x0, y0] = p[i - 2] ?? p[i - 1], [x1, y1] = p[i - 1], [x3, y3] = p[i + 1] ?? [x, y];
    const c1 = [x1 + (x - x0) / 6, y1 + (y - y0) / 6], c2 = [x - (x3 - x1) / 6, y - (y3 - y1) / 6];
    return `${d} C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }, '');

let uid = 0;
/** Đường xu hướng nhỏ trong thẻ KPI */
export function Spark({ v, className, w = 120, h = 36 }: { v: number[]; className?: string; w?: number; h?: number }) {
  const p = pts(v, w, h), d = smooth(p), id = `sp${++uid}`;
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".35" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
      <path d={`${d} L${w - 4} ${h} L4 ${h} Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={p[p.length - 1][0]} cy={p[p.length - 1][1]} r="3" fill="currentColor" />
    </svg>
  );
}

/** Biểu đồ vùng nhiều chuỗi, có lưới và nhãn trục X */
export function AreaChart({ series, colors, labels, className, h = 220 }: { series: number[][]; colors: string[]; labels: string[]; className?: string; h?: number }) {
  const w = 640, all = series.flat(), max = Math.max(...all) * 1.12, ph = h - 26;
  const scale = (v: number[]) => v.map((y, i) => [8 + (i * (w - 16)) / (v.length - 1), 6 + (ph - 6) * (1 - y / max)] as const);
  const id = `ar${++uid}`;
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Biểu đồ">
      <defs>{colors.map((c, i) => <linearGradient key={i} id={`${id}-${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} stopOpacity=".32" /><stop offset="1" stopColor={c} stopOpacity="0" /></linearGradient>)}</defs>
      {[0, 1, 2, 3].map(i => <line key={i} x1="0" x2={w} y1={6 + (i * (ph - 6)) / 3} y2={6 + (i * (ph - 6)) / 3} stroke="currentColor" strokeOpacity=".1" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />)}
      {series.map((s, i) => { const p = scale(s), d = smooth(p); return (
        <g key={i}>
          <path d={`${d} L${w - 8} ${ph} L8 ${ph} Z`} fill={`url(#${id}-${i})`} />
          <path d={d} fill="none" stroke={colors[i]} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </g>
      ); })}
      {labels.map((l, i) => <text key={l + i} x={8 + (i * (w - 16)) / (labels.length - 1)} y={h - 6} fontSize="11" textAnchor={i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'} fill="currentColor" fillOpacity=".55">{l}</text>)}
    </svg>
  );
}

/** Cột đứng */
export function Bars({ v, colors, labels, className, h = 160 }: { v: number[]; colors: string[]; labels?: string[]; className?: string; h?: number }) {
  const w = 320, max = Math.max(...v), bw = (w / v.length) * 0.56, ph = labels ? h - 20 : h;
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Biểu đồ cột">
      {v.map((y, i) => { const bh = (ph - 4) * (y / max), x = (i + 0.22) * (w / v.length); return (
        <g key={i}>
          <rect x={x} y={ph - bh} width={bw} height={bh} rx="5" fill={colors[i % colors.length]} />
          {labels && <text x={x + bw / 2} y={h - 5} fontSize="10.5" textAnchor="middle" fill="currentColor" fillOpacity=".55">{labels[i]}</text>}
        </g>
      ); })}
    </svg>
  );
}

/** Vòng tròn tỉ trọng */
export function Donut({ parts, className, label, sub }: { parts: { v: number; c: string }[]; className?: string; label?: string; sub?: string }) {
  const tot = parts.reduce((a, p) => a + p.v, 0), r = 42, C = 2 * Math.PI * r;
  let off = 0;
  return (
    <svg className={className} viewBox="0 0 120 120" role="img" aria-label="Biểu đồ tròn">
      <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeOpacity=".08" strokeWidth="14" />
      {parts.map((p, i) => { const len = (p.v / tot) * C, el = (
        <circle key={i} cx="60" cy="60" r={r} fill="none" stroke={p.c} strokeWidth="14" strokeDasharray={`${Math.max(0, len - 2.5)} ${C}`} strokeDashoffset={-off} transform="rotate(-90 60 60)" strokeLinecap="butt" />
      ); off += len; return el; })}
      {label && <text x="60" y={sub ? 60 : 65} textAnchor="middle" fontSize="18" fontWeight="800" fill="currentColor">{label}</text>}
      {sub && <text x="60" y="77" textAnchor="middle" fontSize="9.5" fill="currentColor" fillOpacity=".6">{sub}</text>}
    </svg>
  );
}

/** Chữ cái đầu cho avatar */
export const initials = (name: string) => { const w = name.trim().split(/\s+/); return ((w.length > 1 ? w[w.length - 2][0] : '') + w[w.length - 1][0]).toUpperCase(); };
