/**
 * Biểu đồ SVG tĩnh dùng cho trang quản trị của mẫu web-giao-duc và web-bat-dong-san.
 * Không có JS — chỉ tính đường vẽ lúc render. Màu lấy theo class / biến CSS của từng mẫu.
 */

function pts(data: number[], w: number, h: number, pad = 4, min?: number, max?: number) {
  const lo = min ?? Math.min(...data), hi = max ?? Math.max(...data);
  const span = hi - lo || 1;
  return data.map((v, i) => [pad + (i * (w - pad * 2)) / Math.max(1, data.length - 1), pad + (1 - (v - lo) / span) * (h - pad * 2)] as const);
}

/** Đường cong mượt (Catmull-Rom → Bezier) */
function smooth(p: readonly (readonly [number, number])[]) {
  if (!p.length) return '';
  let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

export function Spark({ data, className, id }: { data: number[]; className?: string; id: string }) {
  const w = 120, h = 40, p = pts(data, w, h, 3), line = smooth(p);
  const last = p[p.length - 1];
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity=".32" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${last[0]},${h} L${p[0][0]},${h} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Biểu đồ vùng nhiều chuỗi, có lưới và nhãn trục X */
export function AreaChart({ series, labels, id, className, h = 220, ticks }: {
  series: { data: number[]; color: string; dash?: boolean; fill?: boolean }[]; labels: string[]; id: string; className?: string; h?: number; ticks?: string[];
}) {
  const w = 640, pb = 26, pl = ticks ? 38 : 4, all = series.flatMap(s => s.data);
  const max = Math.max(...all) * 1.12, min = 0, ih = h - pb;
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Biểu đồ">
      <defs>
        {series.map((s, i) => (
          <linearGradient key={i} id={`${id}-${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={s.color} stopOpacity=".34" />
            <stop offset="1" stopColor={s.color} stopOpacity="0" />
          </linearGradient>
        ))}
      </defs>
      {[0, 1, 2, 3].map(i => {
        const y = 8 + (i * (ih - 8)) / 3;
        return <g key={i}>
          <line x1={pl} x2={w} y1={y} y2={y} stroke="currentColor" strokeOpacity=".1" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
          {ticks && <text x="0" y={y + 4} fontSize="11" fill="currentColor" fillOpacity=".5">{ticks[i]}</text>}
        </g>;
      })}
      {series.map((s, i) => {
        const p = pts(s.data, w - pl, ih, 8, min, max).map(([x, y]) => [x + pl, y] as const), line = smooth(p);
        return <g key={i}>
          {s.fill !== false && <path d={`${line} L${p[p.length - 1][0]},${ih} L${p[0][0]},${ih} Z`} fill={`url(#${id}-${i})`} />}
          <path d={line} fill="none" stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dash ? '6 6' : undefined} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </g>;
      })}
      {labels.map((l, i) => (
        <text key={l + i} x={pl + 8 + (i * (w - pl - 16)) / Math.max(1, labels.length - 1)} y={h - 6} fontSize="11" textAnchor="middle" fill="currentColor" fillOpacity=".5">{l}</text>
      ))}
    </svg>
  );
}

/** Cột dọc — trả về HTML (dễ responsive hơn SVG) */
export function Bars({ data, labels, className, hi }: { data: number[]; labels: string[]; className?: string; hi?: number }) {
  const max = Math.max(...data);
  return (
    <div className={className} role="img" aria-label="Biểu đồ cột">
      {data.map((v, i) => (
        <div key={i} data-hi={i === hi ? '' : undefined}>
          <i style={{ height: `${Math.max(6, (v / max) * 100)}%` }} />
          <b>{labels[i]}</b>
        </div>
      ))}
    </div>
  );
}

/** Vòng tròn chia phần */
export function Donut({ parts, className, children, size = 160, stroke = 18 }: {
  parts: { v: number; c: string }[]; className?: string; children?: React.ReactNode; size?: number; stroke?: number;
}) {
  const r = (size - stroke) / 2, C = 2 * Math.PI * r, total = parts.reduce((a, b) => a + b.v, 0);
  let acc = 0;
  return (
    <div className={className} style={{ position: 'relative', width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity=".08" strokeWidth={stroke} />
        {parts.map((p, i) => {
          const len = (p.v / total) * C, off = acc; acc += len;
          return <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.c} strokeWidth={stroke} strokeDasharray={`${Math.max(0, len - 3)} ${C}`} strokeDashoffset={-off} strokeLinecap="round" />;
        })}
      </svg>
      {children && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', textAlign: 'center' }}>{children}</div>}
    </div>
  );
}

/** Ảnh đại diện chữ cái đầu: "Nguyễn Minh Anh" → "MA" */
export function initials(name: string) {
  const w = name.trim().split(/\s+/);
  return (w.length > 1 ? w[w.length - 2][0] + w[w.length - 1][0] : w[0].slice(0, 2)).toUpperCase();
}
