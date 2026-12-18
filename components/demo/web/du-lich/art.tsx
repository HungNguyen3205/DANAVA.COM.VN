/** Tranh phong cảnh SVG + biểu tượng của mẫu web-du-lich (.ws09) — không dùng ảnh ngoài. */

let uid = 0;
export type SceneKind = 'hagiang' | 'halong' | 'hoian' | 'mientay' | 'bien' | 'sapa';

export function Scene({ kind, className, label }: { kind: SceneKind; className?: string; label?: string }) {
  const id = `ws09s${++uid}`;
  const g = (n: string) => `url(#${id}${n})`;
  return (
    <svg className={`ws09-scene ws09-scene--${kind} ${className ?? ''}`} viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label ?? 'Tranh phong cảnh'}>
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          {kind === 'hoian' ? <><stop offset="0" stopColor="#1d1b4b" /><stop offset=".6" stopColor="#4b2c6f" /><stop offset="1" stopColor="#b8577a" /></>
            : kind === 'halong' ? <><stop offset="0" stopColor="#9fd3e0" /><stop offset=".55" stopColor="#f7d9c4" /><stop offset="1" stopColor="#ffc59a" /></>
            : kind === 'bien' ? <><stop offset="0" stopColor="#5ec4d6" /><stop offset=".7" stopColor="#bff0ea" /><stop offset="1" stopColor="#fff3d6" /></>
            : kind === 'mientay' ? <><stop offset="0" stopColor="#ffd6a0" /><stop offset=".6" stopColor="#ffb08a" /><stop offset="1" stopColor="#ff8f7a" /></>
            : kind === 'sapa' ? <><stop offset="0" stopColor="#c8c4f0" /><stop offset=".6" stopColor="#f4d8e8" /><stop offset="1" stopColor="#fff0d8" /></>
            : <><stop offset="0" stopColor="#b9a8e0" /><stop offset=".5" stopColor="#f7c6b4" /><stop offset="1" stopColor="#ffe2a8" /></>}
        </linearGradient>
        <radialGradient id={`${id}sun`}><stop offset="0" stopColor="#fff6d8" /><stop offset=".5" stopColor="#ffd27a" stopOpacity=".9" /><stop offset="1" stopColor="#ffb36b" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}sea`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={kind === 'hoian' ? '#2b2559' : kind === 'bien' ? '#28b3c4' : '#5aa9b8'} /><stop offset="1" stopColor={kind === 'hoian' ? '#120f33' : kind === 'bien' ? '#0f6f8a' : '#1f5d6e'} /></linearGradient>
        <linearGradient id={`${id}mist`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <rect width="800" height="500" fill={g('sky')} />

      {kind === 'hoian' ? (
        <g>
          {[[90, 60], [220, 110], [380, 50], [520, 90], [700, 70], [640, 150], [160, 170], [300, 30]].map(([x, y], i) => <circle key={i} className="ws09-star" cx={x} cy={y} r={i % 3 ? 1.4 : 2.2} fill="#fff" style={{ animationDelay: `${i * .4}s` }} />)}
          <circle cx="640" cy="110" r="38" fill="#fff1c9" /><circle cx="655" cy="100" r="34" fill="#3a2a66" opacity=".22" />
          <rect y="330" width="800" height="170" fill={g('sea')} />
          {[[0, 200, '#f2c14e'], [150, 180, '#e9a64a'], [300, 210, '#f2c14e'], [470, 190, '#efb24f'], [620, 200, '#e9a64a']].map(([x, w, c], i) => (
            <g key={i} transform={`translate(${x} 0)`}>
              <rect x="10" y="215" width={Number(w) - 20} height="115" fill={String(c)} />
              <path d={`M0 222 L${Number(w) / 2} 168 L${w} 222 Z`} fill="#7a3328" />
              <path d={`M0 222 L${w} 222`} stroke="#5a2219" strokeWidth="6" />
              <rect x="34" y="250" width="34" height="80" rx="3" fill="#5a2a1d" opacity=".85" />
              <rect x={Number(w) - 80} y="250" width="44" height="34" rx="3" fill="#ffe6a6" opacity=".8" />
            </g>
          ))}
          {[[60, 230, '#ff5a4e'], [130, 250, '#ffb347'], [210, 225, '#ff6f91'], [290, 245, '#ff5a4e'], [380, 232, '#ffd25e'], [450, 252, '#ff7d4e'], [540, 228, '#ff6f91'], [610, 248, '#ffb347'], [700, 232, '#ff5a4e'], [760, 252, '#ffd25e']].map(([x, y, c], i) => (
            <g key={i} className="ws09-lantern" style={{ animationDelay: `${i * .3}s`, transformOrigin: `${x}px 200px` }}>
              <line x1={x} y1="200" x2={x} y2={Number(y) - 14} stroke="#3b1d14" />
              <circle cx={x} cy={y} r="22" fill={String(c)} opacity=".25" />
              <ellipse cx={x} cy={y} rx="11" ry="14" fill={String(c)} />
              <rect x={Number(x) - 5} y={Number(y) - 16} width="10" height="4" fill="#3b1d14" />
            </g>
          ))}
          <path d="M0 200 Q200 214 400 200 T800 200" stroke="#3b1d14" fill="none" />
          {[[120, 380], [260, 420], [410, 395], [560, 440], [690, 400]].map(([x, y], i) => (
            <g key={i} className="ws09-float" style={{ animationDelay: `${i * .7}s` }}>
              <rect x={Number(x) - 18} y={Number(y) - 4} width="12" height="10" rx="2" fill="#ffd25e" /><circle cx={Number(x) - 12} cy={Number(y) - 8} r="9" fill="#ffd25e" opacity=".3" />
              <path d={`M${Number(x) - 40} ${Number(y) + 22} h60`} stroke="#ffd25e" strokeOpacity=".35" strokeWidth="3" strokeDasharray="6 8" />
            </g>
          ))}
          <path d="M470 372 h120 l-14 18 h-92z" fill="#2a1a12" /><path d="M500 372 q30 -40 60 0" fill="#3b2418" />
        </g>
      ) : kind === 'halong' ? (
        <g>
          <circle cx="560" cy="210" r="120" fill={g('sun')} /><circle cx="560" cy="210" r="42" fill="#fff4d6" />
          <rect y="300" width="800" height="200" fill={g('sea')} />
          {[0, 1, 2, 3, 4].map(i => <path key={i} d={`M${470 + i * 8} ${318 + i * 22} h${180 - i * 30}`} stroke="#fff4d6" strokeOpacity={.7 - i * .12} strokeWidth="3" strokeLinecap="round" />)}
          <g fill="#7fa6b5" opacity=".7">
            <path d="M0 300 C10 250 30 220 50 230 C70 240 80 270 90 300Z" /><path d="M300 300 C305 260 320 240 335 246 C350 252 360 280 365 300Z" /><path d="M700 300 C705 240 730 220 750 236 C770 250 780 280 800 300Z" />
          </g>
          <g fill="#3f6f73">
            <path d="M80 302 C84 210 120 150 150 162 C180 174 190 250 200 302Z" /><path d="M180 302 C185 250 205 225 225 232 C245 240 250 280 255 302Z" />
            <path d="M600 302 C604 230 630 190 655 200 C680 212 690 260 700 302Z" />
          </g>
          <g fill="#2f5a5d" opacity=".35" transform="matrix(1 0 0 -.5 0 453)">
            <path d="M80 302 C84 210 120 150 150 162 C180 174 190 250 200 302Z" /><path d="M600 302 C604 230 630 190 655 200 C680 212 690 260 700 302Z" />
          </g>
          <g fill="#284c4f"><path d="M-20 500 C10 330 60 300 100 320 C140 340 150 420 170 500Z" /><path d="M690 500 C700 360 740 320 780 340 C800 350 810 420 820 500Z" /></g>
          <g className="ws09-boat">
            <path d="M360 372 h110 l-16 20 h-80z" fill="#5a2f24" />
            <path d="M385 372 L392 300 L428 312 L420 372Z" fill="#c4532f" /><path d="M425 372 L432 318 L458 328 L452 372Z" fill="#d9683d" />
            {[318, 334, 350].map(y => <path key={y} d={`M${388 + (372 - y) * .02} ${y} h34`} stroke="#8a3a22" strokeWidth="1.5" />)}
            <path d="M350 398 q60 10 130 0" stroke="#fff" strokeOpacity=".5" fill="none" strokeWidth="2" />
          </g>
          {[[200, 120], [230, 100], [260, 128]].map(([x, y], i) => <path key={i} className="ws09-bird" style={{ animationDelay: `${i * .5}s` }} d={`M${x} ${y} q7 -7 14 0 q7 -7 14 0`} stroke="#3f4a5a" strokeWidth="2" fill="none" />)}
        </g>
      ) : kind === 'bien' ? (
        <g>
          <circle cx="160" cy="120" r="110" fill={g('sun')} /><circle cx="160" cy="120" r="40" fill="#fff8e0" />
          <rect y="290" width="800" height="210" fill={g('sea')} />
          {[0, 1, 2].map(i => <path key={i} className="ws09-wave" style={{ animationDelay: `${i * .8}s` }} d={`M0 ${320 + i * 34} q50 -12 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0`} stroke="#fff" strokeOpacity=".45" strokeWidth="3" fill="none" />)}
          <path d="M0 430 C200 400 400 410 520 440 C640 470 720 450 800 430 L800 500 L0 500Z" fill="#ffe3b3" />
          <g transform="translate(620 220)">
            <path d="M40 220 C46 150 40 80 30 20" stroke="#7a4a2a" strokeWidth="9" fill="none" strokeLinecap="round" />
            <g fill="#2f9e6e"><path d="M30 20 C0 0 -40 10 -60 40 C-20 20 10 26 30 20Z" /><path d="M30 20 C60 -4 100 6 120 36 C80 18 50 24 30 20Z" /><path d="M30 20 C10 -30 40 -50 70 -50 C40 -30 36 -10 30 20Z" /><path d="M30 20 C0 30 -20 60 -20 90 C0 60 16 40 30 20Z" /></g>
          </g>
          <g className="ws09-boat"><path d="M300 330 h60 l-8 10 h-44z" fill="#fff" /><path d="M326 330 L330 280 L352 328Z" fill="#ff7a59" /></g>
        </g>
      ) : kind === 'mientay' ? (
        <g>
          <circle cx="400" cy="250" r="140" fill={g('sun')} /><circle cx="400" cy="250" r="54" fill="#fff0c4" />
          <rect y="300" width="800" height="200" fill="#c96f55" />
          <rect y="300" width="800" height="200" fill={g('mist')} opacity=".5" />
          {[0, 1, 2, 3].map(i => <path key={i} d={`M${340 + i * 10} ${320 + i * 24} h${120 - i * 20}`} stroke="#ffe2b0" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />)}
          {[[60, 1], [140, .8], [610, 1.1], [700, .9], [760, 1]].map(([x, s], i) => (
            <g key={i} transform={`translate(${x} 300) scale(${s})`} fill="#3d2a2a">
              <path d="M0 0 C3 -60 2 -110 -4 -160" stroke="#3d2a2a" strokeWidth="6" fill="none" />
              <path d="M-4 -160 C-40 -170 -70 -150 -80 -130 C-50 -150 -20 -150 -4 -160Z M-4 -160 C30 -180 70 -170 80 -140 C50 -160 20 -160 -4 -160Z M-4 -160 C-20 -200 10 -220 30 -215 C10 -200 0 -180 -4 -160Z M-4 -160 C-30 -140 -40 -110 -36 -90 C-24 -120 -14 -140 -4 -160Z" />
            </g>
          ))}
          <g className="ws09-boat" fill="#3d2a2a"><path d="M330 370 q70 18 140 0 l-10 12 q-60 12 -120 0z" /><path d="M372 360 l20 -20 l20 20z" /><circle cx="392" cy="335" r="6" /></g>
        </g>
      ) : (
        <g>
          <circle cx="520" cy="190" r="130" fill={g('sun')} /><circle cx="520" cy="190" r="46" fill="#fff4d6" />
          <path fill={kind === 'sapa' ? '#a7a3d6' : '#a990c9'} opacity=".75" d="M0 300 C40 220 70 200 95 260 C110 180 140 150 170 250 C200 200 230 170 260 240 C290 150 330 140 350 250 C380 210 410 190 440 250 C470 160 510 150 530 240 C560 200 600 180 620 250 C650 170 690 160 720 250 C750 210 780 200 800 240 L800 500 L0 500Z" />
          <rect y="240" width="800" height="70" fill={g('mist')} className="ws09-mist" />
          <path fill={kind === 'sapa' ? '#6f8fb0' : '#6f6aa8'} d="M0 360 C50 280 90 270 120 330 C150 250 200 240 230 330 C270 290 300 280 330 340 C370 260 420 250 450 340 C490 300 520 290 560 350 C600 270 650 260 680 340 C720 300 760 290 800 320 L800 500 L0 500Z" />
          <rect y="320" width="800" height="60" fill={g('mist')} className="ws09-mist ws09-mist--2" />
          <path fill={kind === 'sapa' ? '#4f8a6a' : '#3f5f6e'} d="M0 420 C80 380 160 370 240 400 C320 430 400 380 480 390 C560 400 640 430 720 400 C760 385 790 390 800 395 L800 500 L0 500Z" />
          {kind === 'sapa'
            ? [0, 1, 2, 3, 4].map(i => <path key={i} d={`M0 ${432 + i * 14} C200 ${410 + i * 14} 420 ${440 + i * 12} 800 ${420 + i * 14}`} stroke="#9fd08a" strokeOpacity=".6" strokeWidth="2" fill="none" />)
            : <path d="M300 500 C360 470 260 450 330 425 C400 400 500 418 450 392" stroke="#ffd9a6" strokeWidth="4" strokeDasharray="10 9" fill="none" strokeLinecap="round" />}
          {[[180, 130], [210, 112], [238, 136], [620, 90]].map(([x, y], i) => <path key={i} className="ws09-bird" style={{ animationDelay: `${i * .6}s` }} d={`M${x} ${y} q7 -7 14 0 q7 -7 14 0`} stroke="#4a3f6a" strokeWidth="2" fill="none" />)}
        </g>
      )}
      <g className="ws09-cloud" fill="#fff" opacity={kind === 'hoian' ? .12 : .75}>
        <ellipse cx="120" cy="90" rx="70" ry="16" /><ellipse cx="150" cy="78" rx="36" ry="16" />
        <ellipse cx="700" cy="140" rx="60" ry="12" /><ellipse cx="680" cy="130" rx="28" ry="12" />
      </g>
    </svg>
  );
}

export function Logo({ light }: { light?: boolean }) {
  return (
    <span className={`ws09-logo${light ? ' ws09-logo--light' : ''}`}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="19" fill="#ffe2a8" /><circle cx="26" cy="14" r="6" fill="#ff7a59" />
        <path d="M2 28 L12 16 L18 23 L25 13 L38 28 A19 19 0 0 1 2 28Z" fill="#0f3b46" />
        <path d="M6 26 q6 -3 12 0 t12 0" stroke="#fff" strokeOpacity=".7" fill="none" />
      </svg>
      <b>Mây Ngàn</b><small>travel</small>
    </span>
  );
}

const ICONS: Record<string, string> = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  ticket: 'M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4zM14 6v12',
  users: 'M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM22 19v-1a4 4 0 0 0-3-3.8M16 3.2a3.5 3.5 0 0 1 0 6.6',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  cog: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0',
  pin: 'M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  cal: 'M4 6h16v14H4zM4 10h16M9 3v5M15 3v5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  plus: 'M12 5v14M5 12h14',
  filter: 'M3 5h18l-7 8v6l-4 2v-8z',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  img: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  bus: 'M5 4h14a1 1 0 0 1 1 1v12H4V5a1 1 0 0 1 1-1zM4 11h16M7 20v-3M17 20v-3M8 14.5h.01M16 14.5h.01',
  check: 'M5 12l5 5L20 7',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  bold: 'M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z',
  italic: 'M10 5h8M6 19h8M14 5l-4 14',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  quote: 'M7 7h4v6H5V9a2 2 0 0 1 2-2zM15 7h4v6h-6V9a2 2 0 0 1 2-2zM5 13c0 3 1 4 3 5M13 13c0 3 1 4 3 5',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'
};
export function Ic({ n, className }: { n: string; className?: string }) {
  return <svg className={className ?? 'ws09-ic'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[n] ?? ICONS.more} /></svg>;
}

/** Bản đồ tuyến mini: các chấm nối nét đứt */
export function Route({ stops, className }: { stops: string[]; className?: string }) {
  const n = stops.length, P = stops.map((_, i) => [16 + (i * 268) / Math.max(1, n - 1), i % 2 ? 18 : 40] as const);
  const d = P.reduce((s, [x, y], i) => (i ? `${s} Q${(P[i - 1][0] + x) / 2} ${i % 2 ? 6 : 52} ${x} ${y}` : `M${x} ${y}`), '');
  return (
    <svg className={className ?? 'ws09-route'} viewBox="0 0 300 60" aria-label={`Lộ trình: ${stops.join(' – ')}`} role="img">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round" />
      {P.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={i === 0 || i === n - 1 ? 5 : 3.5} fill={i === n - 1 ? '#ff7a59' : '#0f3b46'} stroke="#fff" strokeWidth="2" /></g>)}
    </svg>
  );
}
