/** Hình minh hoạ SVG của mẫu thời trang "Sương Atelier": trang phục trên móc, người mẫu vẽ tay, huy hiệu chữ xoay. */
export type GKind = 'dress' | 'coat' | 'tee' | 'skirt' | 'pants' | 'bag' | 'knit';

const SHAPES: Record<GKind, { body: string; detail?: string; hanger?: boolean }> = {
  dress: { body: 'M80 46 L86 46 L90 84 L110 84 L114 46 L120 46 L124 92 Q134 112 128 128 L162 236 Q100 252 38 236 L72 128 Q66 112 76 92 Z', detail: 'M76 128 Q100 138 124 128 M100 140 L92 238 M100 140 L110 240 M82 160 L62 236 M118 160 L140 236', hanger: true },
  coat: { body: 'M72 44 L100 54 L128 44 L156 58 L174 156 L158 160 L148 100 L150 240 L50 240 L52 100 L42 160 L26 156 L44 58 Z', detail: 'M100 54 L86 118 L100 150 M100 54 L114 118 L100 150 M100 150 L100 240 M58 168 L142 168 M108 178 h0 M108 200 h0', hanger: true },
  tee: { body: 'M74 42 Q100 58 126 42 L168 64 L156 104 L140 96 L142 210 L58 210 L60 96 L44 104 L32 64 Z', detail: 'M88 46 L100 66 L112 46 M100 66 L100 206 M104 86 h0 M104 116 h0 M104 146 h0 M104 176 h0', hanger: true },
  knit: { body: 'M74 44 Q100 58 126 44 L160 60 L178 188 L160 192 L146 104 L144 212 L56 212 L54 104 L40 192 L22 188 L40 60 Z', detail: 'M80 46 Q100 64 120 46 M56 198 L144 198 M56 204 L144 204 M24 178 L40 180 M160 180 L176 178 M76 120 L100 150 L124 120 M76 150 L100 180 L124 150', hanger: true },
  skirt: { body: 'M66 50 L134 50 L136 64 L172 226 Q100 240 28 226 L64 64 Z', detail: 'M64 64 L136 64 M78 64 L60 230 M92 64 L86 234 M108 64 L114 234 M122 64 L140 230' },
  pants: { body: 'M62 40 L138 40 L150 236 L112 236 L100 100 L88 236 L50 236 Z', detail: 'M62 54 L138 54 M100 54 L100 100 M76 60 Q72 80 66 86 M124 60 Q128 80 134 86' },
  bag: { body: 'M44 104 Q46 92 58 92 L142 92 Q154 92 156 104 L166 218 Q166 230 154 230 L46 230 Q34 230 34 218 Z', detail: 'M66 92 Q66 40 100 40 Q134 40 134 92 M76 92 Q76 54 100 54 Q124 54 124 92 M38 132 L162 132 M92 132 v22 h16 v-22' }
};

export function Garment({ k, c, className }: { k: GKind; c: string; className?: string }) {
  const s = SHAPES[k];
  const id = `gm-${k}-${c.replace('#', '')}`;
  return (
    <svg className={className} viewBox="0 0 200 260" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".38" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".18" /></linearGradient>
      </defs>
      <ellipse cx="100" cy="248" rx="64" ry="7" fill="#000" opacity=".08" />
      {s.hanger && <path d="M100 30 Q100 14 110 14 Q118 14 118 22 Q118 28 110 30 M100 30 L58 48 L142 48 Z" fill="none" stroke="#6b5f55" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />}
      <path d={s.body} fill={c} />
      <path d={s.body} fill={`url(#${id})`} />
      {s.detail && <path d={s.detail} fill="none" stroke="#000" strokeOpacity=".16" strokeWidth="2.2" strokeLinecap="round" />}
    </svg>
  );
}

/** Người mẫu vẽ nét (minh hoạ thời trang), váy dài bay theo gió. */
export function Figure({ className, dress = '#c7786a', scarf = '#ead9b0' }: { className?: string; dress?: string; scarf?: string }) {
  return (
    <svg className={className} viewBox="0 0 300 600" aria-hidden="true">
      <defs>
        <linearGradient id="fig-dress" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={dress} /><stop offset="1" stopColor="#8f4f45" /></linearGradient>
        <linearGradient id="fig-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f1d9c9" /><stop offset="1" stopColor="#dfbba5" /></linearGradient>
      </defs>
      <ellipse cx="150" cy="584" rx="96" ry="10" fill="#000" opacity=".1" />
      {/* tóc búi + đầu */}
      <circle cx="158" cy="44" r="18" fill="#2a211d" />
      <ellipse cx="150" cy="74" rx="21" ry="27" fill="url(#fig-skin)" />
      <path d="M128 70 Q128 42 152 44 Q172 46 172 70 Q166 56 150 56 Q136 58 128 70Z" fill="#2a211d" />
      <rect x="142" y="96" width="16" height="22" rx="6" fill="url(#fig-skin)" />
      {/* tay */}
      <path d="M118 128 Q100 200 112 262 Q116 270 120 262 Q114 204 130 140Z" fill="url(#fig-skin)" />
      <path d="M182 128 Q206 180 214 226 Q216 236 208 232 Q196 188 172 142Z" fill="url(#fig-skin)" />
      {/* váy */}
      <path className="fig-hem" d="M120 118 Q150 128 180 118 L184 170 Q176 196 182 214 Q236 360 262 560 Q200 586 150 574 Q96 588 34 566 Q72 380 116 214 Q122 196 116 170Z" fill="url(#fig-dress)" />
      <path d="M118 212 Q150 226 184 212" fill="none" stroke="#000" strokeOpacity=".2" strokeWidth="3" />
      <path d="M150 230 Q140 400 120 572 M160 236 Q190 400 214 572 M136 236 Q100 380 74 566" fill="none" stroke="#000" strokeOpacity=".12" strokeWidth="2" />
      {/* khăn lụa bay */}
      <path className="fig-scarf" d="M138 114 Q120 150 70 150 Q30 148 6 176 Q40 160 74 168 Q124 170 150 124Z" fill={scarf} opacity=".95" />
    </svg>
  );
}

/** Huy hiệu chữ chạy vòng tròn (xoay chậm). */
export function Badge({ text, className, center }: { text: string; className?: string; center?: React.ReactNode }) {
  return (
    <div className={className}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <defs><path id={`bd-${text.length}`} d="M100 100 m-78 0 a78 78 0 1 1 156 0 a78 78 0 1 1 -156 0" /></defs>
        <text fontSize="15.5" letterSpacing="4.2" fill="currentColor"><textPath href={`#bd-${text.length}`}>{text}</textPath></text>
      </svg>
      {center && <b>{center}</b>}
    </div>
  );
}

export type Prod = { n: string; k: GKind; c: string; bg: string; p: string; o?: string; tag?: string; sw: string[]; cat: string };
export const PRODUCTS: Prod[] = [
  { n: 'Đầm lụa Hơi Thở', k: 'dress', c: '#d9a39a', bg: '#f3e1da', p: '1.890.000', tag: 'Mới', sw: ['#d9a39a', '#2b2a33', '#e9dcc6'], cat: 'Đầm' },
  { n: 'Áo khoác dạ Sớm Mai', k: 'coat', c: '#b98a5e', bg: '#efe3d2', p: '3.450.000', tag: 'Bán chạy', sw: ['#b98a5e', '#3b3a40'], cat: 'Áo khoác' },
  { n: 'Sơ mi linen Gió Hồ Tây', k: 'tee', c: '#ece6d8', bg: '#dfe4e2', p: '890.000', sw: ['#ece6d8', '#9fb3c2', '#8d9b82'], cat: 'Áo' },
  { n: 'Chân váy xếp ly Lá Me', k: 'skirt', c: '#8d9b82', bg: '#e6eadf', p: '920.000', o: '1.150.000', tag: '−20%', sw: ['#8d9b82', '#ead9b0'], cat: 'Chân váy' },
  { n: 'Quần ống suông Phố Cổ', k: 'pants', c: '#3b3a42', bg: '#e4e1e6', p: '1.050.000', sw: ['#3b3a42', '#c9b79a', '#ece6d8'], cat: 'Quần' },
  { n: 'Túi da Mây Chiều', k: 'bag', c: '#a85a3a', bg: '#f1ddd0', p: '2.390.000', tag: 'Thủ công', sw: ['#a85a3a', '#1f1d1b'], cat: 'Phụ kiện' },
  { n: 'Áo len Bếp Lửa', k: 'knit', c: '#c7786a', bg: '#f4e4dc', p: '1.290.000', tag: 'Mới', sw: ['#c7786a', '#ead9b0', '#6f7d6a'], cat: 'Áo' },
  { n: 'Đầm suông Sen Hồ', k: 'dress', c: '#c4d0bd', bg: '#e9efe5', p: '1.590.000', sw: ['#c4d0bd', '#e7c6c0'], cat: 'Đầm' },
  { n: 'Áo khoác tweed Hàng Đào', k: 'coat', c: '#e3d2ad', bg: '#f4ecdc', p: '2.980.000', tag: 'Giới hạn', sw: ['#e3d2ad', '#c7786a'], cat: 'Áo khoác' }
];
