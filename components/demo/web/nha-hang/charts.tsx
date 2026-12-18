/** Biểu đồ SVG tĩnh dùng cho trang quản trị mẫu web-nha-hang & web-khach-san (không thư viện, không JS phía client). */

function pts(data: number[], w: number, h: number, pad = 6) {
  const max = Math.max(...data), min = Math.min(...data, 0);
  const span = max - min || 1;
  return data.map((v, i) => [(i / (data.length - 1)) * w, pad + (1 - (v - min) / span) * (h - pad * 2)] as const);
}
/** Đường cong mượt (Catmull-Rom → Bézier) */
function smooth(p: ReadonlyArray<readonly [number, number]>) {
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    const c1x = b[0] + (c[0] - a[0]) / 6, c1y = b[1] + (c[1] - a[1]) / 6, c2x = c[0] - (e[0] - b[0]) / 6, c2y = c[1] - (e[1] - b[1]) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
  }
  return d;
}

export function Spark({ data, color, className, fill = true }: { data: number[]; color: string; className?: string; fill?: boolean }) {
  const w = 120, h = 36, p = pts(data, w, h, 4), line = smooth(p);
  const id = 'sp' + data.join('').slice(0, 12) + color.length;
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: color, stopOpacity: .35 }} /><stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} /></linearGradient></defs>
      {fill && <path d={`${line} L${w} ${h} L0 ${h}Z`} style={{ fill: `url(#${id})` }} />}
      <path d={line} fill="none" style={{ stroke: color }} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function AreaChart({ series, labels, className, height = 220, unit = '' }: { series: { data: number[]; color: string; name: string }[]; labels: string[]; className?: string; height?: number; unit?: string }) {
  const w = 640, h = height, top = 10, bottom = 26, left = 36, cw = w - left - 8, ch = h - top - bottom;
  const max = Math.max(...series.flatMap(s => s.data)) * 1.12;
  const toP = (d: number[]) => d.map((v, i) => [left + (i / (d.length - 1)) * cw, top + (1 - v / max) * ch] as const);
  const grid = [0, .25, .5, .75, 1];
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Biểu đồ">
      <defs>
        {series.map((s, i) => (
          <linearGradient key={i} id={`ar${i}${s.name.length}${h}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: s.color, stopOpacity: .32 }} /><stop offset="1" style={{ stopColor: s.color, stopOpacity: 0 }} />
          </linearGradient>
        ))}
      </defs>
      {grid.map(g => (
        <g key={g}>
          <line x1={left} x2={w - 8} y1={top + g * ch} y2={top + g * ch} stroke="currentColor" strokeOpacity=".1" strokeDasharray={g === 1 ? '' : '3 5'} />
          <text x={left - 8} y={top + g * ch + 4} textAnchor="end" fontSize="10" fill="currentColor" fillOpacity=".5">{Math.round(max * (1 - g))}{unit}</text>
        </g>
      ))}
      {labels.map((l, i) => <text key={i} x={left + (i / (labels.length - 1)) * cw} y={h - 6} textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity=".5">{l}</text>)}
      {series.map((s, i) => {
        const p = toP(s.data), line = smooth(p), last = p[p.length - 1];
        return (
          <g key={i}>
            <path d={`${line} L${last[0]} ${top + ch} L${left} ${top + ch}Z`} style={{ fill: `url(#ar${i}${s.name.length}${h})` }} />
            <path d={line} fill="none" style={{ stroke: s.color }} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx={last[0]} cy={last[1]} r="4.5" style={{ fill: s.color }} stroke="#fff" strokeWidth="2" />
          </g>
        );
      })}
    </svg>
  );
}

export function Donut({ parts, className, label, sub }: { parts: { v: number; color: string }[]; className?: string; label?: string; sub?: string }) {
  const r = 52, c = 2 * Math.PI * r, total = parts.reduce((s, p) => s + p.v, 0);
  let acc = 0;
  return (
    <svg className={className} viewBox="0 0 140 140" role="img" aria-label="Biểu đồ tròn">
      <circle cx="70" cy="70" r={r} fill="none" stroke="currentColor" strokeOpacity=".08" strokeWidth="16" />
      {parts.map((p, i) => {
        const len = (p.v / total) * c, off = acc; acc += len;
        return <circle key={i} cx="70" cy="70" r={r} fill="none" style={{ stroke: p.color }} strokeWidth="16" strokeDasharray={`${Math.max(len - 3, 0)} ${c}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" strokeLinecap="butt" />;
      })}
      {label && <text x="70" y="70" textAnchor="middle" fontSize="22" fontWeight="700" fill="currentColor">{label}</text>}
      {sub && <text x="70" y="90" textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity=".55">{sub}</text>}
    </svg>
  );
}

export function Bars({ data, labels, color, className, hi = -1, hiColor }: { data: number[]; labels: string[]; color: string; className?: string; hi?: number; hiColor?: string }) {
  const w = 360, h = 160, bw = w / data.length, max = Math.max(...data) * 1.1;
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h + 22}`} role="img" aria-label="Biểu đồ cột">
      {data.map((v, i) => {
        const bh = (v / max) * h;
        return (
          <g key={i}>
            <rect x={i * bw + bw * .2} y={h - bh} width={bw * .6} height={bh} rx={Math.min(6, bw * .2)} style={{ fill: i === hi ? hiColor || color : color }} opacity={i === hi ? 1 : .75} />
            <text x={i * bw + bw / 2} y={h + 16} textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity=".55">{labels[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Ảnh đại diện chữ cái đầu (2 chữ cuối của tên Việt) */
export function initials(name: string) {
  const w = name.trim().split(/\s+/);
  return (w.length > 1 ? w[w.length - 2][0] + w[w.length - 1][0] : w[0].slice(0, 2)).toUpperCase();
}
