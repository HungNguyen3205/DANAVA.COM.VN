/** Minh hoạ SVG của mẫu web-noi-that "Hiên Mây Atelier": phòng phối cảnh, đồ nội thất, mẫu vật liệu, bản đồ (không ảnh ngoài). */

type Tone = { wall: string; side: string; floor: string; win: string; sofa: string; rug: string; acc: string };
export const TONES: Tone[] = [
  { wall: '#efe4d4', side: '#e4d4bf', floor: '#c9a27c', win: '#f7d9c4', sofa: '#c8714f', rug: '#e9d9c3', acc: '#7f8f73' },
  { wall: '#e6e8dc', side: '#d6dacb', floor: '#b48f6c', win: '#dfe9ea', sofa: '#8f9e86', rug: '#efe7d8', acc: '#c8714f' },
  { wall: '#f1dfd3', side: '#e5cdbf', floor: '#a57d5c', win: '#f9e1cf', sofa: '#e6c9a8', rug: '#d8b49a', acc: '#2f3b4c' },
  { wall: '#dfe3e7', side: '#ccd3d9', floor: '#cbb193', win: '#eef0f6', sofa: '#3f4d61', rug: '#e8ded0', acc: '#d39a5e' },
  { wall: '#ece6dc', side: '#ddd4c6', floor: '#8b6a4f', win: '#f4e4cc', sofa: '#efe7da', rug: '#b9a18a', acc: '#5d6b4f' },
  { wall: '#f4e9dc', side: '#eadac6', floor: '#d6b48f', win: '#fbe6d0', sofa: '#b4664a', rug: '#f1e5d2', acc: '#344033' },
];

/** Căn phòng phối cảnh một điểm tụ: cửa vòm, sofa, đèn, cây, tranh */
export function Room({ v = 0, className }: { v?: number; className?: string }) {
  const t = TONES[v % TONES.length], id = `nt-r${v}`;
  return (
    <svg className={className} viewBox="0 0 600 460" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Minh hoạ không gian nội thất">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={t.win} /><stop offset="1" stopColor="#fff8ef" /></linearGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={t.floor} stopOpacity=".75" /><stop offset="1" stopColor={t.floor} /></linearGradient>
        <radialGradient id={`${id}l`} cx=".5" cy=".3" r=".6"><stop offset="0" stopColor="#fff6e0" stopOpacity=".9" /><stop offset="1" stopColor="#fff6e0" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="600" height="460" fill={t.wall} />
      <path d="M0 0 L110 70 L110 330 L0 460Z" fill={t.side} />
      <path d="M600 0 L490 70 L490 330 L600 460Z" fill={t.side} />
      <path d="M0 460 L110 330 L490 330 L600 460Z" fill={`url(#${id}f)`} />
      {[150, 210, 270, 330, 390, 450].map((x, i) => <path key={i} d={`M${x} 330 L${(x - 300) * 1.9 + 300} 460`} stroke="#000" strokeOpacity=".06" />)}
      {/* cửa vòm */}
      {v % 2 === 0
        ? <path d="M240 300 V150 a60 60 0 0 1 120 0 V300Z" fill={`url(#${id}s)`} stroke="#fff" strokeWidth="6" />
        : <rect x="215" y="110" width="170" height="190" rx="8" fill={`url(#${id}s)`} stroke="#fff" strokeWidth="6" />}
      <circle cx="318" cy="170" r="22" fill="#fff3dc" opacity=".9" className="nt-sun" />
      <g className="nt-cloud" fill="#fff" opacity=".85"><ellipse cx="268" cy="200" rx="26" ry="9" /><ellipse cx="285" cy="193" rx="16" ry="9" /></g>
      <path d="M300 102 V300 M240 210 H360" stroke="#fff" strokeWidth="3" opacity={v % 2 === 0 ? 1 : .0} />
      <ellipse cx="300" cy="250" rx="220" ry="160" fill={`url(#${id}l)`} />
      {/* tranh */}
      <rect x="130" y="150" width="62" height="80" rx="3" fill="#fffaf2" stroke={t.acc} strokeWidth="3" />
      <path d="M140 210 q20 -40 42 0" fill="none" stroke={t.sofa} strokeWidth="4" /><circle cx="170" cy="178" r="8" fill={t.acc} opacity=".6" />
      {/* thảm */}
      <ellipse cx="300" cy="398" rx="190" ry="36" fill={t.rug} />
      <ellipse cx="300" cy="398" rx="160" ry="26" fill="none" stroke="#fff" strokeOpacity=".5" strokeDasharray="4 6" />
      {/* sofa */}
      <g>
        <rect x="175" y="300" width="250" height="70" rx="34" fill={t.sofa} />
        <rect x="190" y="330" width="220" height="44" rx="18" fill={t.sofa} style={{ filter: 'brightness(1.08)' }} />
        <rect x="160" y="318" width="40" height="62" rx="20" fill={t.sofa} style={{ filter: 'brightness(.92)' }} />
        <rect x="400" y="318" width="40" height="62" rx="20" fill={t.sofa} style={{ filter: 'brightness(.92)' }} />
        <rect x="215" y="310" width="54" height="38" rx="14" fill="#fff6ea" opacity=".85" transform="rotate(-8 242 329)" />
        <rect x="335" y="312" width="50" height="36" rx="14" fill={t.acc} opacity=".8" transform="rotate(7 360 330)" />
        <path d="M195 380 v10 M405 380 v10" stroke="#5b4636" strokeWidth="5" strokeLinecap="round" />
      </g>
      {/* bàn tròn */}
      <ellipse cx="300" cy="402" rx="52" ry="12" fill="#f8efe3" stroke="#d9c4aa" strokeWidth="2" />
      <path d="M300 412 v28" stroke="#b89a7a" strokeWidth="6" />
      <path d="M292 392 q8 -22 16 0" fill={t.acc} />
      {/* đèn cây cong */}
      <g className="nt-lamp">
        <path d="M470 440 V210 q0 -60 -70 -64" fill="none" stroke="#3a3530" strokeWidth="4" />
        <path d="M372 146 a30 22 0 0 1 60 0Z" fill="#3a3530" />
        <ellipse cx="402" cy="150" rx="26" ry="7" fill="#ffe7b6" className="nt-glow" />
        <ellipse cx="470" cy="442" rx="22" ry="5" fill="#3a3530" />
      </g>
      {/* cây */}
      <g className="nt-plant">
        <path d="M100 440 l10 -56 h40 l10 56Z" fill="#e9dccb" stroke="#cdb79c" />
        {[[-30, 0], [-12, -18], [8, -8], [26, -26], [-24, -36], [14, -44]].map(([dx, dy], i) => (
          <ellipse key={i} cx={130 + dx} cy={350 + dy} rx="12" ry="30" fill={i % 2 ? '#7f8f73' : '#6a7b5f'} transform={`rotate(${dx * 1.4} ${130 + dx} ${380 + dy})`} />
        ))}
      </g>
    </svg>
  );
}

/** Ghế bành cong */
export function Chair({ c = '#c8714f', className }: { c?: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 200" aria-hidden="true">
      <ellipse cx="100" cy="186" rx="70" ry="8" fill="#000" opacity=".08" />
      <path d="M40 120 C30 40 170 40 160 120Z" fill={c} />
      <rect x="34" y="108" width="132" height="46" rx="22" fill={c} style={{ filter: 'brightness(1.1)' }} />
      <path d="M58 152 l-8 32 M142 152 l8 32" stroke="#6b5240" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
/** Đèn treo */
export function Pendant({ c = '#2f3b4c', className }: { c?: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 200" aria-hidden="true">
      <path d="M60 0 V90" stroke="#3a3530" strokeWidth="2" />
      <path d="M20 130 a40 40 0 0 1 80 0Z" fill={c} />
      <ellipse cx="60" cy="132" rx="30" ry="6" fill="#ffe7b6" />
      <path d="M30 140 L10 200 H110 L90 140Z" fill="#ffe7b6" opacity=".25" />
    </svg>
  );
}
/** Bình gốm */
export function Vase({ c = '#e6c9a8', className }: { c?: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 200" aria-hidden="true">
      <path d="M60 10 q-8 40 -30 60" stroke="#6a7b5f" strokeWidth="2" fill="none" /><ellipse cx="34" cy="64" rx="10" ry="5" fill="#7f8f73" />
      <path d="M60 10 q10 40 26 50" stroke="#6a7b5f" strokeWidth="2" fill="none" /><ellipse cx="86" cy="58" rx="9" ry="4" fill="#8f9e86" />
      <path d="M45 80 h30 q2 20 20 40 q12 40 -10 72 h-50 q-22 -32 -10 -72 q18 -20 20 -40Z" fill={c} />
      <path d="M30 140 q30 10 60 0" stroke="#fff" strokeOpacity=".5" strokeWidth="3" fill="none" />
    </svg>
  );
}
/** Mặt bằng căn hộ nét mảnh */
export function Plan({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 300 200" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="10" y="10" width="280" height="180" strokeWidth="4" />
      <path d="M130 10 V110 H10 M130 150 V190 M200 10 V80 H290 M200 120 V190" strokeWidth="3" />
      <path d="M130 110 a40 40 0 0 1 40 -40" strokeDasharray="3 3" />
      <rect x="30" y="30" width="70" height="50" rx="4" /><rect x="40" y="130" width="60" height="40" rx="18" />
      <circle cx="245" cy="150" r="22" /><rect x="220" y="30" width="55" height="30" rx="3" />
      <path d="M150 140 h30 v30 h-30Z M160 150 h10 v10 h-10Z" />
    </svg>
  );
}

/** Ô mẫu vật liệu: gỗ, đá, vải, mây tre, gạch */
export function Swatch({ kind, className }: { kind: 'go' | 'da' | 'vai' | 'may' | 'gach' | 'dong'; className?: string }) {
  const id = `nt-sw-${kind}`;
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id={id} width="20" height="20" patternUnits="userSpaceOnUse">
          {kind === 'go' && <><rect width="20" height="20" fill="#b98a5e" /><path d="M0 4 q10 3 20 0 M0 12 q10 -3 20 0 M0 17 q10 2 20 0" stroke="#8e6440" strokeWidth=".8" fill="none" /></>}
          {kind === 'da' && <><rect width="20" height="20" fill="#ece8e2" /><path d="M0 6 q8 6 20 2 M4 20 q4 -8 16 -6" stroke="#b9b2a8" strokeWidth=".6" fill="none" /></>}
          {kind === 'vai' && <><rect width="20" height="20" fill="#8f9e86" /><path d="M0 0 L20 20 M20 0 L0 20" stroke="#7d8c74" strokeWidth=".6" /></>}
          {kind === 'may' && <><rect width="20" height="20" fill="#e2c79f" /><path d="M0 10 h20 M10 0 v20" stroke="#bf9f72" strokeWidth="2" /><circle cx="5" cy="5" r="2" fill="#f3e3c8" /><circle cx="15" cy="15" r="2" fill="#f3e3c8" /></>}
          {kind === 'gach' && <><rect width="20" height="20" fill="#c8714f" /><path d="M0 10 h20 M10 0 v10 M0 10 v10 M20 10 v10" stroke="#f1dfd3" strokeWidth="1.4" /></>}
          {kind === 'dong' && <><rect width="20" height="20" fill="#c9a15f" /><path d="M0 20 L20 0" stroke="#f3dca4" strokeWidth="3" opacity=".6" /></>}
        </pattern>
      </defs>
      <rect width="100" height="100" fill={`url(#${id})`} />
    </svg>
  );
}

/** Bản đồ cách điệu cho trang liên hệ */
export function MapArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 600 420" role="img" aria-label="Bản đồ minh hoạ vị trí studio">
      <rect width="600" height="420" fill="#efe6d8" />
      <path d="M0 300 C120 260 200 340 320 300 S520 250 600 280 V420 H0Z" fill="#cfdcd6" />
      <path d="M0 312 C120 272 200 352 320 312 S520 262 600 292" fill="none" stroke="#b5c8c0" strokeWidth="3" />
      {[[60, 40, 120, 90], [210, 30, 110, 70], [360, 50, 160, 80], [70, 160, 100, 80], [400, 160, 140, 70]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="10" fill="#e6dac7" />)}
      <rect x="220" y="140" width="150" height="100" rx="40" fill="#d6e0cb" />
      {[0, 1, 2, 3, 4].map(i => <circle key={i} cx={250 + i * 22} cy={175 + (i % 2) * 22} r="9" fill="#aebf9f" />)}
      <path d="M0 140 H600 M190 0 V280 M340 0 V280 M560 0 L470 420" stroke="#fffaf2" strokeWidth="14" />
      <path d="M0 140 H600 M190 0 V280 M340 0 V280" stroke="#e8d6bd" strokeWidth="1" strokeDasharray="8 8" />
      <path d="M90 250 C160 200 230 150 340 140" fill="none" stroke="#c8714f" strokeWidth="4" strokeDasharray="2 10" strokeLinecap="round" className="nt-route" />
      <g className="nt-pin" transform="translate(340 140)">
        <circle r="34" fill="#c8714f" opacity=".18" className="nt-pulse" />
        <path d="M0 0 C-22 -26 -20 -56 0 -56 S22 -26 0 0Z" fill="#2d2a26" />
        <circle cy="-38" r="8" fill="#f4ede3" />
      </g>
      <text x="360" y="110" fontSize="15" fill="#2d2a26" fontWeight="700">Hiên Mây Atelier</text>
      <text x="360" y="128" fontSize="11" fill="#6f655a">18 Lê Thánh Tôn, Q.1</text>
      <text x="30" y="380" fontSize="13" fill="#5c7a70" fontStyle="italic">Sông Sài Gòn</text>
      <text x="60" y="270" fontSize="11" fill="#6f655a">Nhà thờ Đức Bà</text><circle cx="90" cy="250" r="5" fill="#2d2a26" />
    </svg>
  );
}
