/**
 * Tải ảnh bìa (thumbnail) cho các video TikTok và Facebook trong lib/media-video-catalog.json
 * về public/assets/video-covers/<platform>-<id>.webp.
 * Chạy: node scripts/video-covers.mjs [--force]
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const OUT_DIR = path.resolve('public/assets/video-covers');
const CATALOG_PATH = path.resolve('lib/media-video-catalog.json');
const COVERS_JSON_PATH = path.resolve('lib/media-video-covers.json');
const FORCE = process.argv.includes('--force');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function parseTarget(url) {
  const u = new URL(url);
  const host = u.hostname.toLowerCase().replace(/^(www|m|web|mbasic)\./, '');
  if (host === 'tiktok.com') {
    const m = u.pathname.match(/^\/@([A-Za-z0-9._]{1,40})\/video\/(\d{8,25})\/?$/);
    if (m) return { platform: 'tiktok', id: m[2], url };
  }
  if (host === 'facebook.com') {
    const reel = u.pathname.match(/^\/reel\/(\d{5,25})\/?$/);
    if (reel) return { platform: 'facebook', id: reel[1], url };
    const page = u.pathname.match(/^\/([A-Za-z0-9.]{1,80})\/videos\/(?:[^/]+\/)?(\d{5,25})\/?$/);
    if (page) return { platform: 'facebook', id: page[2], url };
  }
  return null;
}

function unescapeUrl(raw) {
  return raw
    .replace(/\\u0026/g, '&')
    .replace(/\\u002F/g, '/')
    .replace(/\\\//g, '/')
    .replace(/&amp;/g, '&');
}

async function fetchTiktokThumb(url, id) {
  try {
    const res = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(15000)
    });
    if (res.ok) {
      const data = await res.json();
      if (typeof data?.thumbnail_url === 'string' && data.thumbnail_url.startsWith('https://')) {
        return data.thumbnail_url;
      }
    }
  } catch {
    // thử nguồn kế tiếp
  }
  const candidates = [
    `https://www.tiktok.com/player/v1/${id}`,
    url
  ];
  const patterns = [
    /"originCover"\s*:\s*"([^"]+)"/,
    /"cover"\s*:\s*"([^"]+)"/,
    /"poster"\s*:\s*"([^"]+)"/,
    /poster=["'](https:\/\/[^"']+)["']/i,
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i
  ];
  for (const target of candidates) {
    try {
      const res = await fetch(target, {
        headers: {
          'User-Agent': UA,
          Accept: 'text/html,application/xhtml+xml',
          'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8'
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(15000)
      });
      if (!res.ok) continue;
      const html = await res.text();
      for (const re of patterns) {
        const m = html.match(re);
        if (m?.[1]) {
          const imgUrl = unescapeUrl(m[1]);
          if (imgUrl.startsWith('https://')) return imgUrl;
        }
      }
    } catch {
      // thử nguồn kế tiếp
    }
  }
  return '';
}

async function fetchFacebookThumb(url) {
  // 1) Thử trang plugin nhúng công khai (nhẹ, không cần đăng nhập)
  const candidates = [
    `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`,
    url
  ];
  for (const target of candidates) {
    try {
      const res = await fetch(target, {
        headers: {
          'User-Agent': UA,
          Accept: 'text/html,application/xhtml+xml',
          'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate'
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(15000)
      });
      if (!res.ok) continue;
      const html = await res.text();
      const patterns = [
        /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
        /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
        /"thumbnailUrl"\s*:\s*"([^"]+)"/,
        /"preferred_thumbnail"\s*:\s*\{\s*"image"\s*:\s*\{\s*"uri"\s*:\s*"([^"]+)"/,
        /<img[^>]+class="[^"]*scaledImageFit[^"]*"[^>]+src="([^"]+)"/i,
        /background-image:\s*url\(&quot;(https:\/\/scontent[^&]+)&quot;\)/i,
        /(https:\\\/\\\/scontent[^"'\s\\]+\.(?:jpg|jpeg|png|webp)[^"'\s\\]*)/i,
        /(https:\/\/scontent[^"'\s]+\.(?:jpg|jpeg|png|webp)[^"'\s]*)/i
      ];
      for (const re of patterns) {
        const m = html.match(re);
        if (m?.[1]) {
          const imgUrl = unescapeUrl(m[1]);
          if (imgUrl.startsWith('https://') && !imgUrl.includes('rsrc.php') && !imgUrl.includes('static.xx.fbcdn.net')) {
            return imgUrl;
          }
        }
      }
    } catch {
      // thử nguồn kế tiếp
    }
  }
  return '';
}

async function downloadToWebp(imgUrl, outFile) {
  const res = await fetch(imgUrl, {
    headers: { 'User-Agent': UA, Accept: 'image/*,*/*;q=0.8' },
    redirect: 'follow',
    signal: AbortSignal.timeout(20000)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1024) throw new Error(`Quá nhỏ (${buf.length} bytes)`);
  await sharp(buf)
    .rotate()
    .resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(outFile);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  const targets = [];
  const seen = new Set();
  for (const row of catalog) {
    const t = parseTarget(row[0]);
    if (!t) continue;
    const key = `${t.platform}-${t.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    targets.push({ ...t, key, file: path.join(OUT_DIR, `${key}.webp`) });
  }

  let ok = 0, skipped = 0, failed = 0;
  const failedList = [];

  // Chạy 4 luồng song song để nhanh nhưng không bị rate-limit
  let cursor = 0;
  async function worker() {
    while (cursor < targets.length) {
      const item = targets[cursor++];
      if (!FORCE && fs.existsSync(item.file) && fs.statSync(item.file).size > 500) {
        skipped++;
        continue;
      }
      try {
        const thumbUrl = item.platform === 'tiktok'
          ? await fetchTiktokThumb(item.url, item.id)
          : await fetchFacebookThumb(item.url);
        if (!thumbUrl) {
          failed++;
          failedList.push(`${item.key}: không tìm thấy URL ảnh bìa`);
          continue;
        }
        await downloadToWebp(thumbUrl, item.file);
        ok++;
      } catch (err) {
        failed++;
        failedList.push(`${item.key}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  await Promise.all(Array.from({ length: 4 }, () => worker()));

  const coverMap = fs.existsSync(COVERS_JSON_PATH)
    ? JSON.parse(fs.readFileSync(COVERS_JSON_PATH, 'utf8'))
    : {};
  for (const name of fs.readdirSync(OUT_DIR).sort()) {
    const m = name.match(/^(facebook|tiktok)-(\d+)\.webp$/);
    if (!m) continue;
    coverMap[`${m[1]}:${m[2]}`] = `/assets/video-covers/${name}`;
  }
  const sorted = Object.fromEntries(Object.entries(coverMap).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(COVERS_JSON_PATH, JSON.stringify(sorted, null, 2) + '\n', 'utf8');

  console.log(`Xong: tải mới ${ok}, có sẵn ${skipped}, không lấy được ${failed} / tổng ${targets.length} (đã ghi ${Object.keys(coverMap).length} ảnh bìa vào lib/media-video-covers.json)`);
  if (failedList.length) {
    console.log('Chi tiết chưa lấy được:');
    for (const line of failedList) console.log(' -', line);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
