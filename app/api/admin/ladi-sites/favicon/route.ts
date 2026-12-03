import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { requirePermission } from '@/lib/auth';

/**
 * Logo (favicon) của web khách cho Bảng gia hạn: GET ?domain=<tên miền>.
 * Máy chủ tự lấy từ chính web đó (không gửi danh sách tên miền cho dịch vụ bên thứ ba): đọc trang chủ,
 * ưu tiên apple-touch-icon → icon trong <link> → /favicon.ico. Lưu đệm trong bộ nhớ 1 ngày.
 * Chống SSRF: chỉ tên miền công khai, mọi IP phân giải (kể cả sau chuyển hướng) phải là IP công cộng.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DOMAIN = /^(?=.{4,120}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
const MAX = 200_000;
type Hit = { at: number; type: string; body: Uint8Array } | { at: number; miss: true };
const g = globalThis as typeof globalThis & { __ldpIcons?: Map<string, Hit> };
const cache = (g.__ldpIcons ??= new Map());

function privateIp(ip: string) {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith('::ffff:')) return privateIp(v.slice(7));
    return v === '::' || v === '::1' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe8') || v.startsWith('fe9') || v.startsWith('fea') || v.startsWith('feb');
  }
  const [a, b] = ip.split('.').map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

async function safeUrl(raw: string): Promise<URL | null> {
  let u: URL;
  try { u = new URL(raw); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || (u.port && !['80', '443'].includes(u.port))) return null;
  const host = u.hostname.toLowerCase();
  if (isIP(host) || !DOMAIN.test(host)) return null;
  try {
    const addrs = await lookup(host, { all: true });
    if (!addrs.length || addrs.some(a => privateIp(a.address))) return null;
  } catch { return null; }
  return u;
}

/** fetch có giới hạn: tự đi theo tối đa 3 chuyển hướng, kiểm tra lại địa chỉ mỗi lần, cắt ở MAX byte. */
async function get(raw: string, accept: string): Promise<{ url: URL; type: string; body: Uint8Array } | null> {
  let next = raw;
  for (let i = 0; i < 4; i++) {
    const u = await safeUrl(next);
    if (!u) return null;
    const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(5000), headers: { accept, 'user-agent': 'Mozilla/5.0 (DANAVA admin favicon)' } }).catch(() => null);
    if (!r) return null;
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { next = new URL(r.headers.get('location')!, u).href; continue; }
    if (!r.ok || !r.body) return null;
    const reader = r.body.getReader();
    const parts: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX) { await reader.cancel(); return null; }
      parts.push(value);
    }
    const body = new Uint8Array(size);
    let off = 0;
    for (const p of parts) { body.set(p, off); off += p.length; }
    return { url: u, type: (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase(), body };
  }
  return null;
}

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
