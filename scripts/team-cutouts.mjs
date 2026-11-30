/**
 * Tách nền ảnh chân dung đội ngũ (chụp nền trắng studio) → ảnh trong suốt cho hiệu ứng "người nổi lên khỏi thẻ".
 *   node scripts/team-cutouts.mjs            # mọi ảnh public/assets/team/*.webp → public/assets/team/cut/<mã>.webp
 *   node scripts/team-cutouts.mjs a b        # chỉ các mã a, b
 * Cách làm: loang (flood fill) từ mép trên/trái/phải qua các điểm gần trắng NỐI LIỀN với mép → nền;
 * áo sơ mi trắng nằm bên trong người (không nối với mép qua vùng trắng) nên giữ nguyên.
 * Viền người được làm mềm (alpha theo độ trắng + làm mờ nhẹ) để tóc, vai không bị răng cưa.
 * Sau khi chạy: cập nhật danh sách TEAM_CUTOUTS trong lib/team-seed.ts (script in ra).
 */
import sharp from 'sharp';
import { readdirSync, mkdirSync } from 'node:fs';
import { join, parse } from 'node:path';

const DIR = 'public/assets/team', OUT = join(DIR, 'cut');
mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
const files = readdirSync(DIR).filter(f => f.endsWith('.webp') && (!only.length || only.includes(parse(f).name)));

const BG = 236;      // điểm "nền": cả ba kênh ≥ BG và gần như không màu
const SOFT = 26;     // vùng chuyển: alpha tăng dần khi kênh tối nhất giảm từ 255 xuống 255 - SOFT*...

for (const f of files) {
  const { data, info } = await sharp(join(DIR, f)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const n = w * h;
  const minC = new Uint8Array(n), chroma = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
    const mn = Math.min(r, g, b), mx = Math.max(r, g, b);
    minC[i] = mn; chroma[i] = mx - mn;
  }
  const isBg = i => minC[i] >= BG && chroma[i] <= 14;
  // Loang từ mép trên, trái, phải (không từ mép dưới: quần/áo thường chạm mép dưới)
  const bg = new Uint8Array(n), stack = [];
  const seed = i => { if (!bg[i] && isBg(i)) { bg[i] = 1; stack.push(i); } };
  for (let x = 0; x < w; x++) seed(x);
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  while (stack.length) {
    const i = stack.pop(), x = i % w, y = (i - x) / w;
    if (x > 0) seed(i - 1); if (x < w - 1) seed(i + 1); if (y > 0) seed(i - w); if (y < h - 1) seed(i + w);
  }
  // Bảo vệ áo sơ mi trắng: trên mỗi hàng, giữ mọi điểm nằm giữa điểm "có người" trái nhất và phải nhất
  // (điểm không trắng: tóc, da, vest, quần, bóng đổ trên áo); làm mượt theo ±10 hàng để lấp chỗ hở.
  const L = new Int32Array(h).fill(w), R = new Int32Array(h).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (minC[i] < 243 || chroma[i] > 16) { if (x < L[y]) L[y] = x; if (x > R[y]) R[y] = x; }
  }
  const SL = new Int32Array(h), SR = new Int32Array(h);
  for (let y = 0; y < h; y++) {
    let l = w, r = -1;
    for (let k = Math.max(0, y - 10); k <= Math.min(h - 1, y + 10); k++) { if (L[k] < l) l = L[k]; if (R[k] > r) r = R[k]; }
    SL[y] = l; SR[y] = r;
  }
  for (let i = 0; i < n; i++) {
    if (!bg[i]) continue;
    const x = i % w, y = (i - x) / w;
    if (SR[y] >= 0 && x > SL[y] + 1 && x < SR[y] - 1) bg[i] = 0;
  }
  // Alpha: nền = 0; điểm người sát nền (trong 2px) = theo độ trắng; còn lại = 255
  const alpha = new Uint8Array(n).fill(255);
  for (let i = 0; i < n; i++) if (bg[i]) alpha[i] = 0;
  const near = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (bg[i]) continue;
    const x = i % w, y = (i - x) / w;
    for (let dy = -2; dy <= 2 && !near[i]; dy++) for (let dx = -2; dx <= 2; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && xx < w && yy >= 0 && yy < h && bg[yy * w + xx]) { near[i] = 1; break; }
    }
    if (near[i]) alpha[i] = Math.max(0, Math.min(255, Math.round((255 - minC[i]) * 255 / (SOFT * 3))));
  }
  // Làm mềm mép: làm mờ 3×3 chỉ ở vùng chuyển
  const soft = Uint8Array.from(alpha);
  for (let i = 0; i < n; i++) {
    if (!near[i] && !bg[i]) continue;
    const x = i % w, y = (i - x) / w;
    let s = 0, c = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && xx < w && yy >= 0 && yy < h) { s += alpha[yy * w + xx]; c++; }
    }
    soft[i] = Math.round(s / c);
  }
  const rgba = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) { rgba[i * 4] = data[i * 3]; rgba[i * 4 + 1] = data[i * 3 + 1]; rgba[i * 4 + 2] = data[i * 3 + 2]; rgba[i * 4 + 3] = soft[i]; }
  const out = join(OUT, f);
  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 84, alphaQuality: 90 }).toFile(out);
  const pct = Math.round(bg.reduce((a, b) => a + b, 0) / n * 100);
  console.log(`${parse(f).name}: nền ${pct}% → ${out}`);
}
