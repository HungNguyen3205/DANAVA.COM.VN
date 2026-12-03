/**
 * Tải trang / ảnh từ web của khách một cách an toàn (dùng cho logo và tự tra cứu trong sổ landing).
 * Chống SSRF: chỉ tên miền công khai, mọi IP phân giải (kể cả sau chuyển hướng) phải là IP công cộng,
 * cổng 80/443, tối đa MAX byte, 5 giây mỗi lần gọi.
 */
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

export const DOMAIN = /^(?=.{4,120}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
export const MAX = 200_000;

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

/**
 * fetch có giới hạn: tự đi theo tối đa 3 chuyển hướng, kiểm tra lại địa chỉ mỗi lần, cắt ở MAX byte.
 * truncate: quá MAX thì trả phần đầu (đọc tiêu đề trang HTML) thay vì bỏ hẳn (ảnh / favicon).
 */
export async function safeGet(raw: string, accept: string, truncate = false): Promise<{ url: URL; type: string; body: Uint8Array } | null> {
  let next = raw;
  for (let i = 0; i < 4; i++) {
    const u = await safeUrl(next);
    if (!u) return null;
    const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(truncate ? 9000 : 5000), headers: { accept, 'user-agent': 'Mozilla/5.0 (DANAVA admin favicon)' } }).catch(() => null);
    if (!r) return null;
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { next = new URL(r.headers.get('location')!, u).href; continue; }
    if (!r.ok || !r.body) return null;
    const reader = r.body.getReader();
    const parts: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > MAX) {
        await reader.cancel();
        if (!truncate) return null;
        parts.push(value.subarray(0, MAX - size)); size = MAX;
        break;
      }
      size += value.length;
      parts.push(value);
    }
    const body = new Uint8Array(size);
    let off = 0;
    for (const p of parts) { body.set(p, off); off += p.length; }
    return { url: u, type: (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase(), body };
  }
  return null;
}

