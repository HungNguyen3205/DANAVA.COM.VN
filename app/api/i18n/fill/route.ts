import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isForeign } from '@/lib/i18n';
import { FILL_MAX_PATHS, fillTranslations } from '@/lib/i18n-fill';

/**
 * Tự dịch các câu chưa có bản dịch trên trang khách đang xem bằng English / 日本語 (components/site/AutoTranslate.tsx).
 * POST { loc: 'en' | 'ja', paths: [khóa data-cms…] } → { added, pending }. added > 0 → trang tải lại phần nội dung.
 * Công khai nhưng an toàn: chỉ dịch câu tiếng Việt đang xuất bản (lib/i18n-fill.ts), chỉ nhận yêu cầu từ chính website,
 * giới hạn số lần mỗi địa chỉ IP.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };

const hits = new Map<string, number[]>();
function limited(ip: string, now = Date.now()) {
  const list = (hits.get(ip) || []).filter(t => now - t < 10 * 60_000);
  if (list.length >= 40) return true;
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return false;
}

export async function POST(req: Request) {
  const site = req.headers.get('sec-fetch-site');
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
  if ((site && site !== 'same-origin') || (origin && new URL(origin).host !== host)) return new Response(null, { status: 403 });
  if (Number(req.headers.get('content-length') || 0) > 40_000) return new Response(null, { status: 413 });
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';
  if (limited(ip)) return NextResponse.json({ added: 0, pending: 0 }, { status: 429, headers: noStore });
  let v: { loc?: unknown; paths?: unknown };
  try { v = await req.json(); } catch { return new Response(null, { status: 400 }); }
  if (!isForeign(v.loc) || !Array.isArray(v.paths)) return new Response(null, { status: 400 });
  const paths = v.paths.filter((p): p is string => typeof p === 'string' && p.length <= 120).slice(0, FILL_MAX_PATHS);
  const r = await fillTranslations(v.loc, paths).catch(() => ({ added: 0, pending: 0 }));
  if (r.added) { try { revalidatePath('/', 'layout'); } catch {} }
  return NextResponse.json(r, { headers: noStore });
}
