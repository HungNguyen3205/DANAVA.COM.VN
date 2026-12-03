import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { DOMAIN, safeGet } from '@/lib/safe-fetch';

/**
 * Tự tra cứu một tên miền cho sổ landing (Web làm cho khách): GET ?domain=<tên miền>
 * → { title, registrar, expires, online, source }
 *  - title: tiêu đề trang chủ (tải an toàn qua lib/safe-fetch.ts) — gợi ý "Tên web".
 *  - registrar + expires: RDAP chính thức theo danh sách IANA (.com, .net, .org, .io…).
 *    Đuôi .vn: VNNIC không có RDAP công khai → expires trống (giao diện tự gợi ý = ngày bắt đầu + 1 năm).
 * Kết quả lưu đệm 12 giờ.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };

type Result = { title: string; registrar: string; expires: string; online: boolean; source: 'rdap' | 'none' };
const g = globalThis as typeof globalThis & { __ldpLookup?: Map<string, { at: number; r: Result }>; __ldpRdap?: { at: number; map: Record<string, string> } };
const cache = (g.__ldpLookup ??= new Map());

/** Danh sách máy chủ RDAP theo đuôi tên miền (IANA bootstrap), tải lại mỗi ngày. */
async function rdapBase(tld: string): Promise<string> {
  if (!g.__ldpRdap || Date.now() - g.__ldpRdap.at > 86400_000) {
    try {
      const j = await (await fetch('https://data.iana.org/rdap/dns.json', { signal: AbortSignal.timeout(6000) })).json() as { services: [string[], string[]][] };
      const map: Record<string, string> = {};
      for (const [tlds, urls] of j.services) { const u = urls.find(x => x.startsWith('https://')); if (u) for (const t of tlds) map[t.toLowerCase()] = u; }
      g.__ldpRdap = { at: Date.now(), map };
    } catch { if (!g.__ldpRdap) return ''; }
  }
  return g.__ldpRdap!.map[tld] || '';
}

type Rdap = { events?: { eventAction: string; eventDate: string }[]; entities?: { roles?: string[]; vcardArray?: [string, [string, unknown, string, string][]] }[] };
async function rdap(domain: string) {
  const parts = domain.split('.');
  const base = await rdapBase(parts.slice(-1)[0]);
  if (!base) return null;
  try {
    const r = await fetch(`${base.replace(/\/?$/, '/')}domain/${domain}`, { signal: AbortSignal.timeout(7000), headers: { accept: 'application/rdap+json' } });
    if (!r.ok) return null;
    const j = await r.json() as Rdap;
    const exp = j.events?.find(e => e.eventAction === 'expiration')?.eventDate || '';
    const reg = j.entities?.find(e => e.roles?.includes('registrar'))?.vcardArray?.[1]?.find(v => v[0] === 'fn')?.[3] || '';
    return { expires: /^\d{4}-\d{2}-\d{2}/.test(exp) ? exp.slice(0, 10) : '', registrar: String(reg).slice(0, 80) };
  } catch { return null; }
}

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s: string) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e: string) => e[0] === '#' ? String.fromCodePoint(parseInt(e.slice(e[1] === 'x' || e[1] === 'X' ? 2 : 1), e[1] === 'x' || e[1] === 'X' ? 16 : 10) || 32) : ENT[e.toLowerCase()] ?? m);

async function pageTitle(domain: string) {
  const page = await safeGet(`https://${domain}/`, 'text/html') || await safeGet(`http://${domain}/`, 'text/html');
  if (!page) return { online: false, title: '' };
  const html = new TextDecoder().decode(page.body);
  const og = /<meta[^>]+property=["']og:site_name["'][^>]*content=["']([^"']+)/i.exec(html)?.[1];
  const t = og || /<title[^>]*>([^<]{1,300})<\/title>/i.exec(html)?.[1] || '';
  return { online: true, title: decode(t).replace(/\s+/g, ' ').trim().slice(0, 120) };
}

export async function GET(req: Request) {
  const user = await requirePermission(req, 'content.read');
  if (user instanceof Response) return user;
  const domain = (new URL(req.url).searchParams.get('domain') || '').trim().toLowerCase().replace(/^www\./, '');
  if (!DOMAIN.test(domain)) return NextResponse.json({ error: 'Tên miền chưa đúng.' }, { status: 400, headers: noStore });
  const hit = cache.get(domain);
  if (hit && Date.now() - hit.at < 12 * 3600_000) return NextResponse.json(hit.r, { headers: noStore });
  const [page, reg] = await Promise.all([pageTitle(domain).catch(() => ({ online: false, title: '' })), rdap(domain)]);
  const r: Result = { title: page.title, online: page.online, registrar: reg?.registrar || '', expires: reg?.expires || '', source: reg?.expires ? 'rdap' : 'none' };
  if (cache.size > 3000) cache.clear();
  cache.set(domain, { at: Date.now(), r });
  return NextResponse.json(r, { headers: noStore });
}
