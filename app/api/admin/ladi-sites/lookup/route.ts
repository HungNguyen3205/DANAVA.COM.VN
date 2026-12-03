import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { DOMAIN, safeGet } from '@/lib/safe-fetch';
import { cleanRepo } from '@/lib/ladi-sites';

/**
 * Tự tra cứu cho sổ landing (Web làm cho khách): GET ?q=<tên miền | link web | link GitHub>  (hoặc ?domain= như cũ)
 * → { title, registrar, expires, online, source, domain, url, repo, repoName, repoDesc, created }
 *  - Link GitHub: đọc repo qua API GitHub (tên, mô tả, ngày tạo, "Website" của repo hoặc file CNAME) → ra tên miền rồi tra tiếp.
 *    Repo riêng tư cần biến môi trường GITHUB_TOKEN (token chỉ đọc).
 *  - title: tiêu đề trang chủ (tải an toàn qua lib/safe-fetch.ts) — gợi ý "Tên web".
 *  - registrar + expires: RDAP chính thức theo danh sách IANA (.com, .net, .org, .io…).
 *    Đuôi .vn: VNNIC không có RDAP công khai → expires trống (giao diện tự gợi ý = ngày bắt đầu + 1 năm).
 * Kết quả lưu đệm 12 giờ (web không mở được: 10 phút).
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };

type DomainResult = { title: string; registrar: string; expires: string; online: boolean; source: 'rdap' | 'none' };
type Result = DomainResult & { domain: string; url: string; repo: string; repoName: string; repoDesc: string; created: string; error?: string };
const g = globalThis as typeof globalThis & { __ldpLookup2?: Map<string, { at: number; r: DomainResult }>; __ldpRdap?: { at: number; map: Record<string, string> } };
const cache = (g.__ldpLookup2 ??= new Map());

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
  const page = await safeGet(`https://${domain}/`, 'text/html', true) || await safeGet(`http://${domain}/`, 'text/html', true);
  if (!page) return { online: false, title: '' };
  const html = new TextDecoder().decode(page.body);
  const og = /<meta[^>]+property=["']og:site_name["'][^>]*content=["']([^"']+)/i.exec(html)?.[1];
  const t = og || /<title[^>]*>([^<]{1,300})<\/title>/i.exec(html)?.[1] || '';
  return { online: true, title: decode(t).replace(/\s+/g, ' ').trim().slice(0, 120) };
}

async function lookupDomain(domain: string): Promise<DomainResult> {
  const hit = cache.get(domain);
  // Web không mở được (máy chủ chậm, đang bảo trì…) chỉ nhớ 10 phút để lần sau tra lại
  if (hit && Date.now() - hit.at < (hit.r.online ? 12 * 3600_000 : 600_000)) return hit.r;
  const [page, reg] = await Promise.all([pageTitle(domain).catch(() => ({ online: false, title: '' })), rdap(domain)]);
  const r: DomainResult = { title: page.title, online: page.online, registrar: reg?.registrar || '', expires: reg?.expires || '', source: reg?.expires ? 'rdap' : 'none' };
  if (cache.size > 3000) cache.clear();
  cache.set(domain, { at: Date.now(), r });
  return r;
}

/** Repo GitHub → tên, mô tả, ngày tạo, link web (mục "Website" của repo, hoặc file CNAME của GitHub Pages). */
async function github(repo: string) {
  const [owner, name] = repo.replace('https://github.com/', '').split('/');
  const headers: Record<string, string> = { accept: 'application/vnd.github+json', 'user-agent': 'danava-admin', 'x-github-api-version': '2022-11-28' };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const api = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
  const r = await fetch(api, { headers, signal: AbortSignal.timeout(7000) }).catch(() => null);
  if (!r) return { error: 'Không kết nối được GitHub.' };
  if (r.status === 404) return { error: process.env.GITHUB_TOKEN ? 'Không thấy repo này trên GitHub.' : 'Không thấy repo (repo riêng tư cần cài GITHUB_TOKEN trên máy chủ).' };
  if (!r.ok) return { error: r.status === 403 ? 'GitHub đang giới hạn lượt tra cứu, thử lại sau ít phút.' : 'GitHub không trả lời.' };
  const j = await r.json() as { name?: string; description?: string | null; homepage?: string | null; created_at?: string; default_branch?: string };
  let home = (j.homepage || '').trim();
  if (!home) {
    for (const path of ['CNAME', 'public/CNAME', 'static/CNAME', 'docs/CNAME']) {
      const c = await fetch(`${api}/contents/${path}`, { headers: { ...headers, accept: 'application/vnd.github.raw' }, signal: AbortSignal.timeout(5000) }).catch(() => null);
      if (c?.ok) { const t = (await c.text()).trim().split(/\s+/)[0]; if (t) { home = t; break; } }
    }
  }
  return {
    repoName: String(j.name || name).slice(0, 120), repoDesc: String(j.description || '').slice(0, 300),
    created: /^\d{4}-\d{2}-\d{2}/.test(j.created_at || '') ? j.created_at!.slice(0, 10) : '', home
  };
}

const hostOf = (v: string) => {
  try { return new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; }
};

export async function GET(req: Request) {
  const user = await requirePermission(req, 'content.read');
  if (user instanceof Response) return user;
  const sp = new URL(req.url).searchParams;
  const q = (sp.get('q') || sp.get('domain') || '').trim().slice(0, 300);
  const out: Result = { title: '', registrar: '', expires: '', online: false, source: 'none', domain: '', url: '', repo: cleanRepo(q), repoName: '', repoDesc: '', created: '' };
  let host = '';
  if (out.repo) {
    const gh = await github(out.repo);
    if ('error' in gh) return NextResponse.json({ ...out, error: gh.error }, { headers: noStore });
    Object.assign(out, { repoName: gh.repoName, repoDesc: gh.repoDesc, created: gh.created });
    host = gh.home ? hostOf(gh.home) : '';
    if (host) out.url = /^https?:\/\//i.test(gh.home) ? gh.home.replace(/^http:/i, 'https:') : `https://${host}/`;
    if (!host) return NextResponse.json({ ...out, title: gh.repoName, error: 'Repo chưa ghi link web (mục Website hoặc file CNAME) — nhập tên miền giúp nhé.' }, { headers: noStore });
  } else {
    host = hostOf(q);
    if (host) out.url = `https://${host}/`;
  }
  if (!DOMAIN.test(host) || host === 'github.com') return NextResponse.json({ ...out, url: '', error: 'Link hoặc tên miền chưa đúng.' }, { status: out.repo ? 200 : 400, headers: noStore });
  out.domain = host;
  // Web trên github.io / vercel.app / netlify.app: tên miền của nền tảng, không có hạn riêng để tra
  const r = await lookupDomain(host);
  return NextResponse.json({ ...out, ...r, title: r.title || out.repoName }, { headers: noStore });
}
