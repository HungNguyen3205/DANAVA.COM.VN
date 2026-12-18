/**
 * Biểu đồ SVG tĩnh dùng chung cho trang quản trị của các mẫu website (thời trang, nội thất).
 * Màu truyền vào bằng chuỗi CSS (vd. 'var(--rose)'), không dùng class → không phụ thuộc CSS của mẫu.
 */
type Pt = [number, number];
const f = (n: number) => Math.round(n * 10) / 10;

/** Đường cong mượt qua các điểm (Catmull-Rom → Bézier). */
function smooth(pts: Pt[]) {
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}
const gid = (s: string) => 'g' + Array.from(s).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);

export function Spark({ d, color = 'currentColor', w = 120, h = 38, className }: { d: number[]; color?: string; w?: number; h?: number; className?: string }) {
  const mx = Math.max(...d), mn = Math.min(...d), r = mx - mn || 1;
  const pts: Pt[] = d.map((v, i) => [(i / (d.length - 1)) * w, h - 3 - ((v - mn) / r) * (h - 8)]);
  const line = smooth(pts), id = gid(d.join() + color + 'sp');
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".32" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L${w} ${h} L0 ${h}Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export type Series = { d: number[]; color: string; fill?: boolean; dash?: boolean };
/** Biểu đồ vùng nhiều chuỗi, có lưới + nhãn trục. */
export function AreaChart({ series, labels, yTicks, w = 640, h = 240, max, ink = 'currentColor', className, focus }: { series: Series[]; labels: string[]; yTicks?: string[]; w?: number; h?: number; max?: number; ink?: string; className?: string; focus?: number }) {
  const L = 44, B = 26, T = 10, R = 8, iw = w - L - R, ih = h - B - T;
  const top = max ?? Math.max(...series.flatMap(s => s.d)) * 1.1;
  const n = series[0].d.length, x = (i: number) => L + (i / (n - 1)) * iw, y = (v: number) => T + ih - (v / top) * ih;
  const ticks = yTicks ?? ['0', '', '', ''];
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Biểu đồ">
      {ticks.map((t, i) => {
        const yy = T + ih - (i / (ticks.length - 1)) * ih;
        return <g key={i}><line x1={L} x2={w - R} y1={yy} y2={yy} stroke={ink} strokeOpacity=".1" strokeDasharray={i ? '3 5' : undefined} /><text x={L - 10} y={yy + 4} textAnchor="end" fontSize="11" fill={ink} fillOpacity=".5">{t}</text></g>;
      })}
      {labels.map((l, i) => l && <text key={i} x={L + (i / (labels.length - 1)) * iw} y={h - 6} textAnchor="middle" fontSize="11" fill={ink} fillOpacity=".5">{l}</text>)}
      {series.map((s, k) => {
        const line = smooth(s.d.map((v, i) => [x(i), y(v)] as Pt)), id = gid(s.d.join() + s.color + k);
        return (
          <g key={k}>
            {s.fill !== false && <><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.color} stopOpacity=".34" /><stop offset="1" stopColor={s.color} stopOpacity="0" /></linearGradient></defs>
              <path d={`${line} L${x(n - 1)} ${T + ih} L${L} ${T + ih}Z`} fill={`url(#${id})`} /></>}
            <path d={line} fill="none" stroke={s.color} strokeWidth={s.dash ? 1.6 : 2.6} strokeDasharray={s.dash ? '5 6' : undefined} strokeLinecap="round" />
          </g>
        );
      })}
      {focus !== undefined && <g>
        <line x1={x(focus)} x2={x(focus)} y1={T} y2={T + ih} stroke={ink} strokeOpacity=".25" strokeDasharray="2 4" />
        <circle cx={x(focus)} cy={y(series[0].d[focus])} r="6" fill="#fff" stroke={series[0].color} strokeWidth="3" />
      </g>}
    </svg>
  );
}

/** Cột (+ đường tuỳ chọn). hi = chỉ số cột nổi bật. */
export function BarChart({ d, labels, color, soft, hi, line, lineColor, w = 640, h = 240, ink = 'currentColor', className, yTicks }: { d: number[]; labels: string[]; color: string; soft?: string; hi?: number; line?: number[]; lineColor?: string; w?: number; h?: number; ink?: string; className?: string; yTicks?: string[] }) {
  const L = yTicks ? 44 : 6, B = 26, T = 10, R = 6, iw = w - L - R, ih = h - B - T;
  const top = Math.max(...d, ...(line ?? [0])) * 1.12, n = d.length, slot = iw / n, bw = Math.min(34, slot * 0.56);
  const cx = (i: number) => L + slot * i + slot / 2, y = (v: number) => T + ih - (v / top) * ih;
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Biểu đồ cột">
      {(yTicks ?? ['', '', '', '']).map((t, i, a) => {
        const yy = T + ih - (i / (a.length - 1)) * ih;
        return <g key={i}><line x1={L} x2={w - R} y1={yy} y2={yy} stroke={ink} strokeOpacity=".09" strokeDasharray={i ? '3 5' : undefined} />{t && <text x={L - 10} y={yy + 4} textAnchor="end" fontSize="11" fill={ink} fillOpacity=".5">{t}</text>}</g>;
      })}
      {d.map((v, i) => <rect key={i} x={cx(i) - bw / 2} y={y(v)} width={bw} height={T + ih - y(v)} rx={Math.min(8, bw / 3)} fill={i === hi || hi === undefined ? color : soft ?? color} />)}
      {labels.map((l, i) => <text key={i} x={cx(i)} y={h - 6} textAnchor="middle" fontSize="11" fill={ink} fillOpacity={i === hi ? 0.9 : 0.5} fontWeight={i === hi ? 700 : 400}>{l}</text>)}
      {line && <><path d={smooth(line.map((v, i) => [cx(i), y(v)] as Pt))} fill="none" stroke={lineColor} strokeWidth="2.4" strokeLinecap="round" />
        {line.map((v, i) => <circle key={i} cx={cx(i)} cy={y(v)} r="3.6" fill="#fff" stroke={lineColor} strokeWidth="2" />)}</>}
    </svg>
  );
}

/** Vành khuyên: parts = [giá trị, màu]. children hiện ở giữa. */
export function Donut({ parts, size = 168, stroke = 22, className, children, track = 'rgba(0,0,0,.06)' }: { parts: [number, string][]; size?: number; stroke?: number; className?: string; children?: React.ReactNode; track?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, sum = parts.reduce((s, p) => s + p[0], 0);
  let acc = 0;
  return (
    <div className={className} style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        {parts.map(([v, col], i) => {
          const len = (v / sum) * c, off = acc; acc += len;
          return <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={col} strokeWidth={stroke} strokeDasharray={`${Math.max(0, len - 3)} ${c}`} strokeDashoffset={-off} strokeLinecap="butt" />;
        })}
      </svg>
      {children && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', textAlign: 'center' }}>{children}</div>}
    </div>
  );
}

/** Vòng tiến độ đơn. */
export function Ring({ v, size = 54, stroke = 6, color, track = 'rgba(0,0,0,.08)', className, children }: { v: number; size?: number; stroke?: number; color: string; track?: string; className?: string; children?: React.ReactNode }) {
  return <Donut parts={[[v, color], [100 - v, 'transparent']]} size={size} stroke={stroke} track={track} className={className}>{children}</Donut>;
}
