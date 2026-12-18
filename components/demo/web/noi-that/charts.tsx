/** Biểu đồ SVG tĩnh cho quản trị mẫu web-noi-that. */

function pts(data: number[], w: number, h: number, pad = 4) {
  const max = Math.max(...data), min = Math.min(...data), span = max - min || 1;
  return data.map((v, i) => [(i / (data.length - 1)) * w, pad + (1 - (v - min) / span) * (h - pad * 2)] as const);
}
function smooth(p: ReadonlyArray<readonly [number, number]>) {
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += ` C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
  }
  return d;
}

export function Spark({ data, color, id }: { data: number[]; color: string; id: string }) {
  const w = 120, h = 40, line = smooth(pts(data, w, h));
  return (
    <svg className="ws08-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id={`ntsp-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".35" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L${w} ${h} L0 ${h}Z`} fill={`url(#ntsp-${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function Area({ a, b, labels }: { a: number[]; b: number[]; labels: string[] }) {
  const w = 640, h = 230, top = 12, bot = 28, left = 40, cw = w - left - 10, ch = h - top - bot;
  const max = Math.max(...a, ...b) * 1.15;
  const P = (d: number[]) => d.map((v, i) => [left + (i / (d.length - 1)) * cw, top + (1 - v / max) * ch] as const);
  const pa = P(a), pb = P(b);
  return (
    <svg className="ws08-area" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Doanh thu ký hợp đồng 12 tháng">
      <defs>
        <linearGradient id="nt-ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c8714f" stopOpacity=".38" /><stop offset="1" stopColor="#c8714f" stopOpacity="0" /></linearGradient>
        <linearGradient id="nt-gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8f9e86" stopOpacity=".3" /><stop offset="1" stopColor="#8f9e86" stopOpacity="0" /></linearGradient>
      </defs>
      {[0, .25, .5, .75, 1].map(g => <g key={g}><line x1={left} x2={w - 10} y1={top + g * ch} y2={top + g * ch} stroke="#e7ddcf" strokeDasharray={g === 1 ? '' : '3 5'} /><text x={left - 8} y={top + g * ch + 4} textAnchor="end" fontSize="10" fill="#9a8f82">{Math.round(max * (1 - g) / 100) / 10}</text></g>)}
      <path d={`${smooth(pb)} L${left + cw} ${top + ch} L${left} ${top + ch}Z`} fill="url(#nt-gb)" />
      <path d={smooth(pb)} fill="none" stroke="#8f9e86" strokeWidth="2" strokeDasharray="5 5" />
      <path d={`${smooth(pa)} L${left + cw} ${top + ch} L${left} ${top + ch}Z`} fill="url(#nt-ga)" />
      <path d={smooth(pa)} fill="none" stroke="#c8714f" strokeWidth="2.6" className="ws08-draw" />
      {labels.map((l, i) => <text key={l} x={left + (i / (labels.length - 1)) * cw} y={h - 8} textAnchor="middle" fontSize="10" fill="#9a8f82">{l}</text>)}
      <g transform={`translate(${pa[pa.length - 1][0]} ${pa[pa.length - 1][1]})`}><circle r="10" fill="#c8714f" opacity=".2" /><circle r="4.5" fill="#fff" stroke="#c8714f" strokeWidth="2.5" /></g>
    </svg>
  );
}

export function Bars({ data, labels, color = '#2f3b4c' }: { data: number[]; labels: string[]; color?: string }) {
  const w = 320, h = 170, max = Math.max(...data), bw = w / data.length;
  return (
    <svg className="ws08-bars" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Biểu đồ cột">
      {data.map((v, i) => {
        const bh = (v / max) * (h - 34);
        return <g key={i}><rect x={i * bw + bw * .22} y={h - 20 - bh} width={bw * .56} height={bh} rx="7" fill={i === data.length - 1 ? '#c8714f' : color} opacity={i === data.length - 1 ? 1 : .18 + (i / data.length) * .6} /><text x={i * bw + bw / 2} y={h - 4} textAnchor="middle" fontSize="10" fill="#9a8f82">{labels[i]}</text></g>;
      })}
    </svg>
  );
}

export function Donut({ parts }: { parts: { v: number; c: string }[] }) {
  const tot = parts.reduce((s, p) => s + p.v, 0), r = 52, C = 2 * Math.PI * r;
  let off = 0;
  return (
    <svg className="ws08-donut" viewBox="0 0 140 140" role="img" aria-label="Tỷ trọng phong cách">
      <circle cx="70" cy="70" r={r} fill="none" stroke="#f1e9de" strokeWidth="18" />
      {parts.map((p, i) => {
        const len = (p.v / tot) * C, el = <circle key={i} cx="70" cy="70" r={r} fill="none" stroke={p.c} strokeWidth="18" strokeDasharray={`${len - 3} ${C - len + 3}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" strokeLinecap="butt" />;
        off += len;
        return el;
      })}
    </svg>
  );
}
