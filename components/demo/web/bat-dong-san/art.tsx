/** Hình minh hoạ SVG cho mẫu "Lam Ngọc Land": đường chân trời lúc chạng vạng, toà tháp, mặt bằng căn hộ, bản đồ, biểu tượng. */

const ICONS: Record<string, string> = {
  home: 'M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10',
  deal: 'M4 7h16v12H4zM9 7V5h6v2M4 12h16',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M16 3.5a4 4 0 0 1 0 7.5M18 15c2.4.6 4 2.4 4 6',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  cog: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .2-1.4-1.4L17 5l-3-1-1 2h-2L10 4 7 5l.4 1.8L6 8.2 4 8l-1 3 2 1v0l-2 1 1 3 2-.2 1.4 1.4L7 19l3 1 1-2h2l1 2 3-1-.4-1.8 1.4-1.4 2 .2 1-3z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',
  plus: 'M12 5v14M5 12h14',
  download: 'M12 4v11M7 10l5 5 5-5M4 20h16',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  bed: 'M3 18V7M3 13h18v5M21 13a3 3 0 0 0-3-3h-7v3M7 11.5a1.5 1.5 0 1 0 0-.1',
  area: 'M4 4h16v16H4zM4 9h5V4M15 20v-6h5',
  filter: 'M4 5h16l-6 7v6l-4 2v-8z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9.5a1.5 1.5 0 1 0 0-.1',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  check: 'M5 12.5l4.5 4.5L19 7',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  key: 'M14.5 9.5a4.5 4.5 0 1 1-.1 0M11.3 12.7 3 21M6 18l2 2M8 16l2 2',
  building: 'M5 21V5l7-2v18M12 7l7 2v12M3 21h18M8 8h1M8 12h1M8 16h1M15 12h1M15 16h1',
  chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  cal: 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  heart: 'M12 20s-8-4.6-8-10.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 15.4 12 20 12 20z',
  bold: 'M7 4h6a4 4 0 0 1 0 8H7zM7 12h7a4 4 0 0 1 0 8H7z',
  italic: 'M10 4h8M6 20h8M14 4l-4 16',
  quote: 'M7 11H4V7h4v4l-2 5M17 11h-3V7h4v4l-2 5',
  heading: 'M6 4v16M18 4v16M6 12h12',
  play: 'M7 4l13 8-13 8z',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  wave: 'M2 12c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3M2 18c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3',
  leaf: 'M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19l8-8',
  car: 'M4 16v-4l2-5h12l2 5v4M4 16h16M4 16v3h3v-3M17 16v3h3v-3M7.5 13h.01M16.5 13h.01',
  menu: 'M4 7h16M4 12h16M4 17h16',
};

export function Ic({ n, className }: { n: string; className?: string }) {
  return (
    <svg className={className ?? 'ws06-ic'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[n] ?? ICONS.more} />
    </svg>
  );
}

export function Logo({ light }: { light?: boolean }) {
  return (
    <span className={`ws06-logo${light ? ' ws06-logo--light' : ''}`}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <defs><linearGradient id="ws06lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2b48f" /><stop offset="1" stopColor="#8a86f0" /></linearGradient></defs>
        <path d="M20 3 L33 37 H7 Z" fill="none" stroke="url(#ws06lg)" strokeWidth="2" />
        <path d="M20 12 L27 37 H13 Z" fill="url(#ws06lg)" opacity=".85" />
        <circle cx="20" cy="7" r="2" fill="#f2b48f" />
      </svg>
      <span><b>Lam Ngọc</b><small>Land · Since 2008</small></span>
    </span>
  );
}

/* ---- Đường chân trời lúc chạng vạng ---- */
type B = [x: number, w: number, h: number, top?: 'flat' | 'spire' | 'slant' | 'arch' | 'step'];
const BACK: B[] = [[0, 70, 210], [60, 50, 260, 'slant'], [120, 80, 180], [210, 46, 300, 'spire'], [270, 90, 230, 'step'], [380, 60, 280], [450, 70, 200, 'arch'], [890, 70, 240, 'slant'], [970, 60, 310, 'spire'], [1040, 90, 210], [1140, 60, 270, 'step'], [1210, 80, 230], [1300, 70, 290, 'arch'], [1380, 70, 200]];
const FRONT: B[] = [[20, 90, 160], [120, 60, 230, 'slant'], [190, 100, 140], [300, 64, 260, 'arch'], [376, 84, 190, 'step'], [470, 70, 330, 'spire'], [550, 90, 220], [810, 90, 250, 'step'], [910, 70, 300, 'slant'], [990, 100, 180], [1100, 64, 260, 'arch'], [1176, 90, 200], [1276, 60, 240, 'spire'], [1346, 100, 150]];

function shape([x, w, h, top = 'flat']: B, base: number) {
  const y = base - h;
  switch (top) {
    case 'spire': return `M${x} ${base}V${y + 18}L${x + w / 2} ${y - 34}L${x + w} ${y + 18}V${base}Z`;
    case 'slant': return `M${x} ${base}V${y + 24}L${x + w} ${y}V${base}Z`;
    case 'arch': return `M${x} ${base}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${base}Z`;
    case 'step': return `M${x} ${base}V${y + 30}H${x + w * .2}V${y + 12}H${x + w * .4}V${y}H${x + w * .6}V${y + 12}H${x + w * .8}V${y + 30}H${x + w}V${base}Z`;
    default: return `M${x} ${base}V${y}H${x + w}V${base}Z`;
  }
}

/** Phong cảnh thành phố hoàng hôn với toà tháp biểu tượng ở giữa; `id` phải duy nhất trên trang */
export function Skyline({ id, className, tower = true }: { id: string; className?: string; tower?: boolean }) {
  const base = 470;
  return (
    <svg className={className} viewBox="0 -360 1440 960" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141a3a" /><stop offset=".45" stopColor="#3b3a7a" /><stop offset=".72" stopColor="#a17bb0" /><stop offset=".9" stopColor="#f2b48f" /><stop offset="1" stopColor="#ffd9b8" />
        </linearGradient>
        <linearGradient id={`${id}-bk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6c5f9e" /><stop offset="1" stopColor="#9d7fae" /></linearGradient>
        <linearGradient id={`${id}-fr`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#262b5c" /><stop offset="1" stopColor="#1a1f45" /></linearGradient>
        <linearGradient id={`${id}-tw`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#1d2350" /><stop offset=".45" stopColor="#4a4fa0" /><stop offset=".55" stopColor="#8a86f0" /><stop offset="1" stopColor="#1d2350" /></linearGradient>
        <linearGradient id={`${id}-wt`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b3a7a" /><stop offset="1" stopColor="#141a3a" /></linearGradient>
        <pattern id={`${id}-win`} width="14" height="18" patternUnits="userSpaceOnUse"><rect x="4" y="5" width="5" height="7" rx="1" fill="#ffd3a1" opacity=".38" /></pattern>
        <pattern id={`${id}-win2`} width="22" height="16" patternUnits="userSpaceOnUse"><rect x="3" y="4" width="16" height="2" fill="#ffe2bf" opacity=".55" /></pattern>
        <radialGradient id={`${id}-sun`}><stop offset="0" stopColor="#fff4e3" /><stop offset=".35" stopColor="#ffd0a8" stopOpacity=".9" /><stop offset="1" stopColor="#f2b48f" stopOpacity="0" /></radialGradient>
      </defs>
      <rect y="-360" width="1440" height="960" fill={`url(#${id}-sky)`} />
      <g className="ws06-stars" fill="#fff">
        {[[80, 40], [210, 90], [330, 30], [520, 70], [640, 20], [760, 110], [880, 50], [1010, 90], [1150, 30], [1260, 80], [1380, 40], [430, 130], [1320, 140], [170, 150]].map(([x, y], i) => <circle key={i} cx={x} cy={y * 2.4 - 330} r={i % 3 ? 1.2 : 1.8} style={{ animationDelay: `${i * 0.37}s` }} />)}
      </g>
      <circle cx={tower ? 1050 : 720} cy="430" r="190" fill={`url(#${id}-sun)`} />
      <g className="ws06-cloud" fill="#fff" opacity=".18"><ellipse cx="260" cy="250" rx="160" ry="16" /><ellipse cx="330" cy="236" rx="90" ry="12" /><ellipse cx="1120" cy="300" rx="190" ry="14" /><ellipse cx="1190" cy="288" rx="80" ry="10" /></g>
      <g fill={`url(#${id}-bk)`} opacity=".75">{BACK.map((b, i) => <path key={i} d={shape(b, base)} />)}</g>
      {tower && (
        <g className="ws06-tower" transform="translate(330 0)">
          <path d={`M640 ${base}V170Q648 120 720 60Q792 120 800 170V${base}Z`} fill={`url(#${id}-tw)`} />
          <path d={`M640 ${base}V170Q648 120 720 60Q792 120 800 170V${base}Z`} fill={`url(#${id}-win2)`} />
          <path d="M720 60V18" stroke="#ffd9b8" strokeWidth="2" /><circle className="ws06-beacon" cx="720" cy="16" r="4" fill="#fff1dc" />
          <path d="M660 170H780M650 260H790M645 350H795" stroke="#c9b6ff" strokeOpacity=".35" />
          <path d={`M720 60Q760 140 760 ${base}`} stroke="#fff" strokeOpacity=".22" fill="none" strokeWidth="6" />
        </g>
      )}
      <g fill={`url(#${id}-fr)`}>{FRONT.map((b, i) => <path key={i} d={shape(b, base)} />)}</g>
      <g fill={`url(#${id}-win)`}>{FRONT.map((b, i) => <path key={i} d={shape(b, base)} />)}</g>
      <rect y={base} width="1440" height={600 - base} fill={`url(#${id}-wt)`} />
      <g opacity=".22" transform={`translate(0 ${base * 2}) scale(1 -1)`} fill="#8a86f0">{FRONT.map((b, i) => <path key={i} d={shape(b, base)} />)}{tower && <path transform="translate(330 0)" d={`M640 ${base}V170Q648 120 720 60Q792 120 800 170V${base}Z`} />}</g>
      <g className="ws06-ripples" stroke="#ffd9b8" strokeLinecap="round" opacity=".5">
        {[[520, 492, 60], [700, 505, 120], [880, 520, 70], [610, 540, 90], [800, 560, 50], [300, 530, 40], [1100, 545, 60]].map(([x, y, w], i) => <line key={i} x1={x} x2={x + w} y1={y} y2={y} style={{ animationDelay: `${i * 0.5}s` }} />)}
      </g>
    </svg>
  );
}

/* ---- Minh hoạ dự án: nhiều dáng kiến trúc ---- */
export type Kind = 'tower' | 'villa' | 'twin' | 'resort' | 'office' | 'shop' | 'hill' | 'bay';
export function ProjectArt({ kind, hue = 250, className, id }: { kind: Kind; hue?: number; className?: string; id: string }) {
  const sky = [`hsl(${hue} 45% 22%)`, `hsl(${hue + 30} 40% 55%)`, `hsl(${hue + 90} 70% 82%)`];
  const body = `hsl(${hue} 40% 18%)`, glow = '#ffd9a8';
  return (
    <svg className={className} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky[0]} /><stop offset=".65" stopColor={sky[1]} /><stop offset="1" stopColor={sky[2]} /></linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={body} /><stop offset=".5" stopColor={`hsl(${hue} 45% 42%)`} /><stop offset="1" stopColor={body} /></linearGradient>
        <pattern id={`${id}w`} width="12" height="14" patternUnits="userSpaceOnUse"><rect x="3" y="4" width="5" height="6" fill={glow} opacity=".55" /></pattern>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}s)`} />
      <circle cx="300" cy="80" r="26" fill="#fff4e3" opacity=".85" />
      <circle cx="300" cy="80" r="60" fill="#fff4e3" opacity=".12" />
      {kind === 'tower' && <>
        <path d="M150 300V90Q160 50 200 30Q240 50 250 90V300Z" fill={`url(#${id}g)`} /><path d="M150 300V90Q160 50 200 30Q240 50 250 90V300Z" fill={`url(#${id}w)`} />
        <path d="M60 300V170H120V300ZM280 300V140H340V300Z" fill={body} opacity=".8" /><path d="M60 300V170H120V300ZM280 300V140H340V300Z" fill={`url(#${id}w)`} opacity=".7" />
      </>}
      {kind === 'twin' && <>
        <path d="M110 300V60L170 40V300ZM230 300V40L290 60V300Z" fill={`url(#${id}g)`} /><path d="M110 300V60L170 40V300ZM230 300V40L290 60V300Z" fill={`url(#${id}w)`} />
        <path d="M170 120H230V136H170Z" fill={glow} opacity=".75" /><path d="M40 300V200H90V300ZM310 300V190H370V300Z" fill={body} opacity=".7" />
      </>}
      {kind === 'villa' && <>
        <path d="M0 250Q200 220 400 250V300H0Z" fill={`hsl(${hue + 120} 25% 30%)`} />
        <path d="M80 250V170H230V150H330V250Z" fill="#f4efe7" /><path d="M70 172H240M220 150H340" stroke={body} strokeWidth="6" />
        <path d="M100 190H210V240H100ZM245 170H315V240H245Z" fill={glow} opacity=".85" /><path d="M155 190V240M280 170V240" stroke="#f4efe7" strokeWidth="3" />
        <rect x="60" y="262" width="280" height="14" rx="7" fill="#9fe3e0" opacity=".85" />
      </>}
      {kind === 'resort' && <>
        <path d="M0 230Q100 200 200 225T400 215V300H0Z" fill={`hsl(${hue + 150} 35% 36%)`} />
        {[60, 160, 260].map((x, i) => <g key={x}><path d={`M${x} ${235 - i * 6}L${x + 45} ${195 - i * 6}L${x + 90} ${235 - i * 6}Z`} fill={body} /><rect x={x + 18} y={235 - i * 6} width="54" height="26" fill="#f4efe7" /><rect x={x + 30} y={241 - i * 6} width="30" height="14" fill={glow} opacity=".85" /></g>)}
        <path d="M0 278H400V300H0Z" fill="#7fd3d6" opacity=".7" />
      </>}
      {kind === 'office' && <>
        <path d="M120 300V70H280V300Z" fill={`url(#${id}g)`} />
        {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M120 ${84 + i * 16}H280`} stroke={glow} strokeOpacity={i % 3 ? .35 : .7} strokeWidth="3" />)}
        <path d="M120 70L200 40L280 70Z" fill={body} /><path d="M40 300V180H100V300ZM300 300V160H360V300Z" fill={body} opacity=".75" />
      </>}
      {kind === 'shop' && <>
        {[30, 110, 190, 270].map((x, i) => <g key={x}><rect x={x} y={140 - (i % 2) * 14} width="74" height={160 + (i % 2) * 14} fill={i % 2 ? '#f4efe7' : '#e9dfd2'} /><rect x={x + 10} y={160 - (i % 2) * 14} width="54" height="40" fill={glow} opacity=".8" /><rect x={x + 10} y="230" width="54" height="70" fill={body} /><rect x={x + 8} y="222" width="58" height="6" fill={`hsl(${hue + 20} 50% 60%)`} /></g>)}
      </>}
      {kind === 'hill' && <>
        <path d="M0 210Q120 130 220 190T400 170V300H0Z" fill={`hsl(${hue + 130} 25% 32%)`} />
        <path d="M0 250Q160 200 400 240V300H0Z" fill={`hsl(${hue + 130} 30% 22%)`} />
        {[[90, 180], [190, 192], [290, 178]].map(([x, y]) => <g key={x}><path d={`M${x} ${y}l30-26 30 26z`} fill={body} /><rect x={x + 6} y={y} width="48" height="24" fill="#f4efe7" /><rect x={x + 16} y={y + 6} width="28" height="12" fill={glow} /></g>)}
        {[40, 140, 250, 350].map(x => <path key={x} d={`M${x} 250l10-40 10 40z`} fill={`hsl(${hue + 140} 35% 18%)`} />)}
      </>}
      {kind === 'bay' && <>
        <path d="M0 220Q60 120 120 200Q170 110 240 190Q300 130 400 210V300H0Z" fill={`hsl(${hue + 40} 25% 40%)`} opacity=".7" />
        <path d="M0 240H400V300H0Z" fill="#6fc5d0" opacity=".75" />
        <path d="M150 240V150H250V240Z" fill="#f4efe7" /><path d="M160 160H240V230H160Z" fill={`url(#${id}w)`} /><path d="M140 150H260" stroke={body} strokeWidth="6" />
        <path d="M150 250Q200 262 250 250" stroke="#fff" strokeOpacity=".6" fill="none" />
      </>}
    </svg>
  );
}

/* ---- Mặt bằng căn hộ (bản vẽ blueprint) ---- */
export function FloorPlan({ className, type = '2PN' }: { className?: string; type?: '1PN' | '2PN' | '3PN' | 'PH' }) {
  const rooms: [number, number, number, number, string, string][] =
    type === '1PN' ? [[20, 20, 220, 170, 'Phòng khách & bếp', '38 m²'], [240, 20, 140, 170, 'Phòng ngủ', '16 m²'], [20, 190, 120, 90, 'WC', '5 m²'], [140, 190, 240, 90, 'Ban công', '8 m²']]
    : type === '3PN' ? [[20, 20, 200, 150, 'Phòng khách', '46 m²'], [220, 20, 160, 110, 'Phòng ngủ chính', '24 m²'], [220, 130, 160, 80, 'Phòng ngủ 2', '14 m²'], [20, 170, 110, 110, 'Bếp', '14 m²'], [130, 170, 90, 110, 'Phòng ngủ 3', '12 m²'], [220, 210, 160, 70, 'Lô-gia', '10 m²']]
    : type === 'PH' ? [[20, 20, 240, 160, 'Sảnh & phòng khách', '82 m²'], [260, 20, 120, 160, 'Master suite', '42 m²'], [20, 180, 130, 100, 'Bếp đảo', '24 m²'], [150, 180, 110, 100, 'Thư viện', '18 m²'], [260, 180, 120, 100, 'Hồ bơi riêng', '30 m²']]
    : [[20, 20, 210, 160, 'Phòng khách', '34 m²'], [230, 20, 150, 120, 'Phòng ngủ chính', '18 m²'], [230, 140, 150, 80, 'Phòng ngủ 2', '12 m²'], [20, 180, 120, 100, 'Bếp', '10 m²'], [140, 180, 90, 100, 'WC', '6 m²'], [230, 220, 150, 60, 'Ban công', '7 m²']];
  return (
    <svg className={className} viewBox="0 0 400 300" role="img" aria-label={`Mặt bằng căn ${type}`}>
      <defs><pattern id={`fpg${type}`} width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="currentColor" strokeOpacity=".08" /></pattern></defs>
      <rect width="400" height="300" fill={`url(#fpg${type})`} />
      {rooms.map(([x, y, w, h, n, a], i) => (
        <g key={i} className="ws06-room">
          <rect x={x} y={y} width={w} height={h} fill="currentColor" fillOpacity={i === 0 ? .08 : .03} stroke="currentColor" strokeWidth={3} />
          <text x={x + w / 2} y={y + h / 2 - 2} textAnchor="middle" fontSize="11" fill="currentColor" fontWeight="600">{n}</text>
          <text x={x + w / 2} y={y + h / 2 + 13} textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity=".6">{a}</text>
        </g>
      ))}
      <path d="M60 20a24 24 0 0 1 24 24M60 20v24" fill="none" stroke="currentColor" strokeOpacity=".6" />
      <path d="M20 292H380M20 288v8M380 288v8" stroke="currentColor" strokeOpacity=".5" />
    </svg>
  );
}

/* ---- Bản đồ tối giản cho trang liên hệ ---- */
export function MapArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Bản đồ văn phòng Lam Ngọc Land">
      <rect width="800" height="520" fill="#1a1f45" />
      <defs><pattern id="ws06mp" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#8a86f0" strokeOpacity=".12" /></pattern></defs>
      <rect width="800" height="520" fill="url(#ws06mp)" />
      <path d="M-20 330C120 290 180 380 320 350S520 200 640 240 820 200 840 190V260C760 280 700 300 640 300S470 410 330 420 90 380-20 400Z" fill="#3b4a9a" opacity=".55" />
      <path d="M-20 360C120 330 190 405 325 385S520 240 640 270 800 230 840 225" fill="none" stroke="#9fb4ff" strokeOpacity=".35" strokeWidth="2" strokeDasharray="6 8" />
      <g stroke="#c9b6ff" strokeOpacity=".28" strokeWidth="6" fill="none" strokeLinecap="round"><path d="M80 0V520M0 140H800M420 0L300 520M560 0V230M0 460H800M700 520L620 0" /></g>
      <g stroke="#c9b6ff" strokeOpacity=".14" strokeWidth="3" fill="none"><path d="M200 0V300M0 80H420M480 140V520M240 230H800M0 250H300" /></g>
      <g fill="#262b5c">{[[100, 30, 80, 90], [220, 100, 70, 30], [460, 40, 80, 80], [600, 60, 90, 60], [110, 170, 70, 50], [590, 160, 80, 60], [500, 470, 90, 40], [140, 470, 120, 40]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="6" />)}</g>
      <g fill="#2f6b5a" opacity=".7"><circle cx="360" cy="190" r="34" /><circle cx="710" cy="420" r="26" /></g>
      <text x="330" y="440" fill="#c9b6ff" fillOpacity=".6" fontSize="14" fontStyle="italic">Sông Sài Gòn</text>
      <text x="560" y="100" fill="#f4efe7" fillOpacity=".4" fontSize="12">Đ. Tôn Đức Thắng</text>
      <g className="ws06-pin" transform="translate(440 200)">
        <circle r="46" fill="#f2b48f" opacity=".18" /><circle r="26" fill="#f2b48f" opacity=".28" />
        <path d="M0 8s-16-14-16-26a16 16 0 0 1 32 0C16-6 0 8 0 8z" fill="#f2b48f" /><circle cy="-18" r="6" fill="#1a1f45" />
      </g>
    </svg>
  );
}
