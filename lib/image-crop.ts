/**
 * Vùng cắt ảnh do người dùng chọn (công cụ "Cắt ảnh" trong admin): chuỗi "x,y,zoom".
 *  - x, y: điểm cần giữ trong khung, tính theo % ảnh (0–100);
 *  - zoom: phóng to 1–3 quanh điểm đó.
 * Không cắt file ảnh thật: cùng một ảnh hiển thị đúng ý ở khung tròn, thẻ dọc hay khung ngang.
 * '' = mặc định (ảnh chân dung: giữ phần đầu, y = 15%).
 */
export type Crop = { x: number; y: number; zoom: number };

export const PORTRAIT_Y = 15;
const CROP = /^(\d{1,3}(?:\.\d{1,2})?),(\d{1,3}(?:\.\d{1,2})?),(\d(?:\.\d{1,2})?)$/;

export function parseCrop(s: string | undefined, defaultY = PORTRAIT_Y): Crop {
  const m = (s || '').match(CROP);
  if (!m) return { x: 50, y: defaultY, zoom: 1 };
  return { x: clamp(+m[1], 0, 100), y: clamp(+m[2], 0, 100), zoom: clamp(+m[3], 1, 3) };
}

export const validCrop = (v: unknown) => v === undefined || v === '' || (typeof v === 'string' && CROP.test(v) && (() => {
  const c = parseCrop(v); const m = v.split(',').map(Number);
  return c.x === m[0] && c.y === m[1] && c.zoom === m[2];
})());

export function cropString(c: Crop) {
  const r = (n: number, d = 1) => String(Math.round(n * 10 ** d) / 10 ** d);
  return `${r(c.x)},${r(c.y)},${r(c.zoom, 2)}`;
}

/** Style cho <img> (object-fit: cover): đặt điểm cần giữ + phóng to quanh điểm đó. */
export function cropStyle(s: string | undefined, defaultY = PORTRAIT_Y): React.CSSProperties {
  const c = parseCrop(s, defaultY);
  const at = `${c.x}% ${c.y}%`;
  return c.zoom > 1 ? { objectPosition: at, transform: `scale(${c.zoom})`, transformOrigin: at } : { objectPosition: at };
}

function clamp(n: number, lo: number, hi: number) { return Math.min(hi, Math.max(lo, n)); }
