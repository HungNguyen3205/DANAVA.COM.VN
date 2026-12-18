/** Minh hoạ SVG cho mẫu "Sương Đồi Retreat" — đồi thông Đà Lạt trong sương, biệt thự đèn vàng, trăng & mây. */

const P: Record<string, string> = {
  home: 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
  bed: 'M3 18V7M3 13h18v5M21 18v-5a3 3 0 00-3-3h-7v3M7 10.5a1.5 1.5 0 100 .01',
  users: 'M16 19v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 10a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM21 19v-1a4 4 0 00-3-3.8M15.5 3.2a3.5 3.5 0 010 6.6',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  cog: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-2.7 1.1V21a2 2 0 11-4 0v-.1a1.6 1.6 0 00-2.7-1.1l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.6 1.6 0 00-1.1-2.7H3a2 2 0 110-4h.1a1.6 1.6 0 001.1-2.7l-.1-.1a2 2 0 112.8-2.8l.1.1a1.6 1.6 0 002.7-1.1V3a2 2 0 114 0v.1a1.6 1.6 0 002.7 1.1l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 001.1 2.7H21a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1z',
  globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4',
  bell: 'M6 16V11a6 6 0 1112 0v5l1.5 2h-15zM10 20.5a2 2 0 004 0',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  plus: 'M12 5v14M5 12h14',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  star: 'M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z',
  wifi: 'M2.5 9a14 14 0 0119 0M5.5 12.5a9.5 9.5 0 0113 0M8.7 15.8a5 5 0 016.6 0M12 19h.01',
  coffee: 'M4 9h13v5a5 5 0 01-5 5H9a5 5 0 01-5-5zM17 10h1.5a2.5 2.5 0 010 5H17M8 3v3M12 3v3',
  leaf: 'M5 19c8 0 14-6 14-15C10 4 5 9 5 15zM5 19l7-7',
  map: 'M12 21s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12zM12 11.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  filter: 'M3 5h18l-7 8v6l-4 2v-8z',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  img: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5a1.5 1.5 0 100-.01',
  list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  moon: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  spa: 'M12 20c-4 0-8-2.5-8-7 3 0 6 1.5 8 4 2-2.5 5-4 8-4 0 4.5-4 7-8 7zM12 17c-1.5-2-2-4.5-2-6.5C10 8 11 5.5 12 4c1 1.5 2 4 2 6.5 0 2-.5 4.5-2 6.5z',
  pool: 'M2 18c2 0 2-1.5 4-1.5S8 18 10 18s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M8 15V5a2 2 0 014 0M16 15V5a2 2 0 00-4 0M8 9h8M8 12.5h8',
  car: 'M5 16h14M3 16v-3l2-5h14l2 5v3h-2M7 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
  bold: 'M7 4h6a4 4 0 010 8H7zM7 12h7a4 4 0 010 8H7z',
  italic: 'M10 4h8M6 20h8M15 4L9 20',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  quote: 'M7 7h4v5a5 5 0 01-4 5M14 7h4v5a5 5 0 01-4 5',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  key: 'M14.5 13a5 5 0 10-4.5-2.8L3 17v3h3v-2h2v-2h2l1.5-1.5A5 5 0 0014.5 13zM16 8h.01',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  chev: 'M9 6l6 6-6 6',
  login: 'M14 4h5v16h-5M4 12h11M11 8l4 4-4 4',
  logout: 'M10 4H5v16h5M20 12H9M16 8l4 4-4 4',
  heart: 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7a4.3 4.3 0 017.5 2.8C19.5 15.4 12 20 12 20z',
  area: 'M4 4h6M4 4v6M20 20h-6M20 20v-6M4 4l6 6M20 20l-6-6',
  view: 'M2 18l6-8 4 5 3-3 7 6zM17 7a2 2 0 100-.01',
  upload: 'M12 16V5M7 10l5-5 5 5M5 20h14'
};

export const Ic = ({ n, className }: { n: string; className?: string }) => (
  <svg className={`ws02-ic${className ? ' ' + className : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n] ?? P.dots} /></svg>
);

export const Logo = ({ light }: { light?: boolean }) => (
  <span className={`ws02-logo${light ? ' ws02-logo--light' : ''}`}>
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="26" cy="13" r="6" fill="#f3b08a" />
      <path d="M2 32 L13 17 L19 24 L25 15 L38 32Z" fill="currentColor" />
      <path d="M4 27c6-2 10 2 16 0s10-2 16 0" stroke="#e9e4f2" strokeWidth="2" fill="none" strokeLinecap="round" opacity=".9" />
    </svg>
    <span><b>Sương Đồi</b><small>Retreat · Đà Lạt</small></span>
  </span>
);

type Tone = 'dawn' | 'dusk' | 'night' | 'lake' | 'pine' | 'rose';
const SKY: Record<Tone, [string, string, string, string]> = {
  // trên, giữa, dưới, mặt trời / trăng
  dawn: ['#c9c3e6', '#f6d2c0', '#fbe9dc', '#f3b08a'],
  dusk: ['#5a4f8f', '#d58f8a', '#f4c59c', '#ffd9a8'],
  night: ['#121c33', '#2c3463', '#5b5a8e', '#f8eccf'],
  lake: ['#a8c8d8', '#dfe9ea', '#f5efe4', '#fff4dd'],
  pine: ['#9fb9ad', '#d9e3d4', '#f3efe2', '#f7d9a6'],
  rose: ['#e7b8c6', '#f6d9d2', '#fbeee6', '#f39c86']
};
const HILL: Record<Tone, string[]> = {
  dawn: ['#b4a9d6', '#8e86b8', '#5d6f86', '#2f5a4f', '#1e3a34'],
  dusk: ['#8f6c9b', '#6f557f', '#4d4566', '#33384f', '#1e2735'],
  night: ['#3a4272', '#2b3359', '#212844', '#182033', '#0f1626'],
  lake: ['#b7cdd1', '#8eaeb5', '#6a8f92', '#3f6a66', '#24463f'],
  pine: ['#bccdbf', '#93ad9c', '#6c8f7b', '#3f6655', '#22423a'],
  rose: ['#d7b3c4', '#b48fa8', '#8a6f8b', '#4f5a6b', '#2c3a3f']
};

let sid = 0;
/** Phong cảnh đồi thông trong sương — dùng cho hero, thẻ phòng, bài viết */
export function Scene({ tone = 'dawn', villa = false, className, stars, lake }: { tone?: Tone; villa?: boolean; className?: string; stars?: boolean; lake?: boolean }) {
  const id = `ws02s${++sid}`, [a, b, c, sun] = SKY[tone], h = HILL[tone], dark = tone === 'night' || tone === 'dusk';
  const pines = (y: number, n: number, s: number, fill: string, seed: number) =>
    Array.from({ length: n }, (_, i) => {
      const x = ((i * 97 + seed * 41) % 400) + ((i * 13) % 7), sc = s * (0.7 + ((i * 37 + seed) % 10) / 22);
      return <path key={i} d={`M${x} ${y - 30 * sc} l${7 * sc} ${12 * sc} h-${3 * sc} l${8 * sc} ${11 * sc} h-${4 * sc} l${9 * sc} ${11 * sc} h-${34 * sc} l${9 * sc} -${11 * sc} h-${4 * sc} l${8 * sc} -${11 * sc} h-${3 * sc}z`} fill={fill} />;
    });
  return (
    <svg className={className} viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset=".55" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient>
        <radialGradient id={`${id}g`}><stop offset="0" stopColor={sun} stopOpacity=".9" /><stop offset="1" stopColor={sun} stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}m`}><stop offset="0" stopColor="#fff" stopOpacity={dark ? '.25' : '.8'} /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="400" height="260" fill={`url(#${id}k)`} />
      {stars && Array.from({ length: 34 }, (_, i) => <circle key={i} className="ws02-twinkle" style={{ animationDelay: `${(i % 7) * 0.4}s` }} cx={(i * 53) % 400} cy={(i * 29) % 120} r={i % 5 ? 0.8 : 1.4} fill="#fff" />)}
      <circle cx="292" cy="78" r="70" fill={`url(#${id}g)`} />
      <circle cx="292" cy="78" r={tone === 'night' ? 18 : 24} fill={sun} />
      {tone === 'night' && <circle cx="300" cy="72" r="16" fill={a} opacity=".9" />}
      <g className="ws02-cloud"><path d="M40 70c4-12 22-14 28-4 8-6 22 0 20 10H34c-4-2 0-6 6-6z" fill="#fff" opacity={dark ? '.18' : '.7'} /></g>
      <g className="ws02-cloud ws02-cloud--2"><path d="M300 120c3-9 17-11 22-3 6-5 17 0 15 8h-41c-3-2 0-5 4-5z" fill="#fff" opacity={dark ? '.14' : '.6'} /></g>
      <path d="M0 150 C60 110 110 128 160 112 S260 96 310 118 S380 110 400 104 V260H0Z" fill={h[0]} />
      <ellipse className="ws02-mist" cx="140" cy="146" rx="230" ry="18" fill={`url(#${id}m)`} />
      <path d="M0 176 C50 150 100 160 150 146 S240 140 290 156 S370 140 400 146 V260H0Z" fill={h[1]} />
      {pines(176, 9, 0.75, h[2], 1)}
      <ellipse className="ws02-mist ws02-mist--2" cx="280" cy="182" rx="240" ry="20" fill={`url(#${id}m)`} />
      <path d="M0 206 C70 180 130 196 200 182 S320 176 400 190 V260H0Z" fill={h[3]} />
      {villa && (
        <g transform="translate(232 150)">
          <path d="M0 40 L26 18 L52 40Z" fill={h[4]} />
          <rect x="6" y="38" width="40" height="22" fill={dark ? '#2a2f44' : '#f7f1e8'} />
          <rect x="12" y="44" width="9" height="9" rx="1" fill="#ffd27a" className="ws02-glow" />
          <rect x="30" y="44" width="9" height="9" rx="1" fill="#ffd27a" className="ws02-glow" style={{ animationDelay: '1.2s' }} />
          <path d="M44 24v-8h4v12" fill={h[4]} />
        </g>
      )}
      {pines(214, 7, 1.15, h[4], 3)}
      {lake ? (
        <g><path d="M0 226 C80 214 160 222 240 216 S360 214 400 220 V260H0Z" fill={a} opacity=".75" />
          {[0, 1, 2, 3].map(i => <path key={i} d={`M${40 + i * 90} ${234 + (i % 2) * 8}h${30 - i * 3}`} stroke="#fff" strokeOpacity=".6" strokeLinecap="round" />)}</g>
      ) : <path d="M0 236 C90 220 180 232 260 224 S360 226 400 230 V260H0Z" fill={h[4]} />}
    </svg>
  );
}

/** Họa tiết hoa dã quỳ / cánh hoa mai anh đào nhỏ trang trí */
export const Blossom = ({ className, c = '#f3b08a' }: { className?: string; c?: string }) => (
  <svg className={className} viewBox="0 0 40 40" aria-hidden="true">
    {[0, 72, 144, 216, 288].map(r => <ellipse key={r} cx="20" cy="10" rx="5.5" ry="9" fill={c} opacity=".85" transform={`rotate(${r} 20 20)`} />)}
    <circle cx="20" cy="20" r="4" fill="#c8964a" />
  </svg>
);
