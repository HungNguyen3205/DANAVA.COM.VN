import { requirePermission } from '@/lib/auth';
import { DOMAIN, MAX, safeGet } from '@/lib/safe-fetch';

/**
 * Logo (favicon) của web khách cho Bảng gia hạn: GET ?domain=<tên miền>.
 * Máy chủ tự lấy từ chính web đó (không gửi danh sách tên miền cho dịch vụ bên thứ ba): đọc trang chủ,
 * ưu tiên apple-touch-icon → icon trong <link> → /favicon.ico. Lưu đệm trong bộ nhớ 1 ngày.
 * Tải an toàn qua lib/safe-fetch.ts (chống SSRF).
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Hit = { at: number; type: string; body: Uint8Array } | { at: number; miss: true };
const g = globalThis as typeof globalThis & { __ldpIcons?: Map<string, Hit> };
const cache = (g.__ldpIcons ??= new Map());
const get = safeGet;

const IMAGE = /^image\/(png|x-icon|vnd\.microsoft\.icon|jpeg|gif|webp|svg\+xml)$/;
function sniffType(b: Uint8Array, type: string) {
  if (b[0] === 0x89 && b[1] === 0x50) return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg';
  if (b[0] === 0x00 && b[1] === 0x00 && b[2] === 0x01) return 'image/x-icon';
  if (b[0] === 0x47 && b[1] === 0x49) return 'image/gif';
  if (b[8] === 0x57 && b[9] === 0x45) return 'image/webp';
  return IMAGE.test(type) && type !== 'image/svg+xml' ? type : ''; // SVG bỏ qua (có thể chứa script)
}

async function findIcon(domain: string) {
  const candidates: string[] = [];
  const page = await get(`https://${domain}/`, 'text/html');
  const base = page?.url || new URL(`https://${domain}/`);
  if (page && page.type.includes('html')) {
    const html = new TextDecoder().decode(page.body.subarray(0, MAX));
    const links = [...html.matchAll(/<link\b[^>]*>/gi)].map(m => m[0]);
    const pick = (re: RegExp) => links.filter(l => re.test(l)).map(l => /href\s*=\s*["']?([^"'\s>]+)/i.exec(l)?.[1]).filter(Boolean) as string[];
    for (const href of [...pick(/rel\s*=\s*["']?apple-touch-icon/i), ...pick(/rel\s*=\s*["'][^"']*\bicon\b/i)]) {
      if (!/\.svg(\?|$)/i.test(href)) try { candidates.push(new URL(href.replace(/&amp;/g, '&'), base).href); } catch {}
    }
  }
  candidates.push(new URL('/favicon.ico', base).href);
  for (const c of [...new Set(candidates)].slice(0, 5)) {
    const r = await get(c, 'image/*');
    const type = r && r.body.length > 60 ? sniffType(r.body, r.type) : '';
    if (r && type) return { type, body: r.body };
  }
  return null;
}

export async function GET(req: Request) {
  const user = await requirePermission(req, 'content.read');
  if (user instanceof Response) return user;
  const domain = (new URL(req.url).searchParams.get('domain') || '').toLowerCase().replace(/^www\./, '');
  if (!DOMAIN.test(domain)) return new Response(null, { status: 400 });
  let hit = cache.get(domain);
  if (!hit || Date.now() - hit.at > 86400_000) {
    const icon = await findIcon(domain).catch(() => null);
    hit = icon ? { at: Date.now(), ...icon } : { at: Date.now(), miss: true };
    if (cache.size > 3000) cache.clear();
    cache.set(domain, hit);
  }
  if ('miss' in hit) return new Response(null, { status: 404, headers: { 'Cache-Control': 'private, max-age=3600' } });
  return new Response(new Uint8Array(hit.body), {
    headers: { 'Content-Type': hit.type, 'Cache-Control': 'private, max-age=604800', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" }
  });
}
