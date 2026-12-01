/**
 * Mã QR mang thương hiệu cho danh thiếp (BusinessCard.tsx; CSS: app/profile-canvas.css, tiền tố vc-qr):
 * chấm tròn navy, 3 ô định vị bo góc lõi cam, logo "D" ở giữa (mức sửa lỗi H → vẫn quét được khi có logo che).
 * Không dùng hook → chạy được ở server component lẫn client component.
 */
import qrcode from 'qrcode-generator';

export default function BrandQr({ value, label }: { value: string; label: string }) {
  const code = qrcode(0, 'H');
  code.addData(value);
  code.make();
  const n = code.getModuleCount(), q = 2, size = n + q * 2;
  // Vùng logo giữa (~22% cạnh, làm tròn số lẻ để cân giữa)
  const logo = Math.max(5, Math.round(n * 0.22) | 1), l0 = (n - logo) / 2;
  const finder = (x: number, y: number) => (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
  const inLogo = (x: number, y: number) => x >= l0 - .5 && x < l0 + logo + .5 && y >= l0 - .5 && y < l0 + logo + .5;
  let dots = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!code.isDark(y, x) || finder(x, y) || inLogo(x, y)) continue;
    const cx = x + q + .5, cy = y + q + .5;
    dots += `M${cx - .42} ${cy}a.42 .42 0 1 0 .84 0a.42 .42 0 1 0 -.84 0z`;
  }
  const eyes = [[0, 0], [n - 7, 0], [0, n - 7]];
  const id = `bq${Math.abs([...value].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7))}`;
  return (
    <svg className="nl-qr vc-qrcode" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
      <defs>
        <linearGradient id={`${id}n`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2b4294" /><stop offset="1" stopColor="#13244f" /></linearGradient>
        <linearGradient id={`${id}o`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffbf3f" /><stop offset="1" stopColor="#e0650a" /></linearGradient>
      </defs>
      <rect width={size} height={size} rx="2" fill="#fff" />
      <path d={dots} fill={`url(#${id}n)`} />
      {eyes.map(([x, y], i) => (
        <g key={i} transform={`translate(${x + q} ${y + q})`}>
          <rect x=".5" y=".5" width="6" height="6" rx="1.8" fill="none" stroke={`url(#${id}n)`} strokeWidth="1" />
          <rect x="2" y="2" width="3" height="3" rx=".9" fill={`url(#${id}o)`} />
        </g>
      ))}
      {/* Logo chữ D (cắt phần biểu tượng bên trái của logo DANAVA: rộng 158px, cao 135px → khung vuông 158, căn giữa dọc) */}
      <rect x={l0 + q - .4} y={l0 + q - .4} width={logo + .8} height={logo + .8} rx="1.4" fill="#fff" />
      <svg x={l0 + q + .5} y={l0 + q + .5} width={logo - 1} height={logo - 1} viewBox="0 -11.5 158 158">
        <image href="/assets/danava-logo-trim.png" width="554" height="135" />
      </svg>
    </svg>
  );
}
