/**
 * Báo cáo "Nguồn truy cập" (admin → Báo cáo → Nguồn truy cập): khách đến từ đâu, vào trang nào đầu tiên, ở lại bao lâu.
 * Gom theo PHIÊN (một lần ghé thăm): nguồn + trang vào = lượt xem đầu tiên của phiên; thời gian = tổng giây tương tác của phiên.
 * Dữ liệu: bảng visits (chỉ trình duyệt đồng ý đo lường, không IP, không tính quản trị viên). Nguồn cũ (tên miền thô) được chuẩn hóa.
 */
import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { db } from '@/lib/database';
import { DIRECT, normalizeStored } from '@/lib/traffic-source';

export const dynamic = 'force-dynamic';

type Row = { session: string; visitor: string; path: string; source: string; started: number; seconds: number };
type Agg = { sessions: number; visitors: Set<string>; seconds: number; pages: number; bounces: number; landing: Map<string, { sessions: number; seconds: number }>; viewed: Map<string, { views: number; seconds: number }> };

export async function GET(req: Request) {
  const user = await requirePermission(req, 'reports.read');
  if (user instanceof Response) return user;
  const asked = Number(new URL(req.url).searchParams.get('days'));
  const days = [7, 30, 90].includes(asked) ? asked : 30;
  const since = Date.now() - days * 86400_000;
  const rows = await (await db()).all<Row>('SELECT session,visitor,path,source,started,seconds FROM visits WHERE started>=? ORDER BY started LIMIT 200000', [since]);

  // 1) Gom lượt xem thành phiên (theo thứ tự thời gian: lượt đầu = trang vào + nguồn)
  const sessions = new Map<string, { visitor: string; source: string; landing: string; seconds: number; pages: number; views: Row[] }>();
  for (const r of rows) {
    const s = sessions.get(r.session);
    if (!s) sessions.set(r.session, { visitor: r.visitor, source: normalizeStored(r.source), landing: r.path, seconds: Number(r.seconds) || 0, pages: 1, views: [r] });
    else { s.seconds += Number(r.seconds) || 0; s.pages++; s.views.push(r); }
  }

  // 2) Gom phiên theo nguồn
  const by = new Map<string, Agg>();
  for (const s of sessions.values()) {
    let a = by.get(s.source);
    if (!a) by.set(s.source, a = { sessions: 0, visitors: new Set(), seconds: 0, pages: 0, bounces: 0, landing: new Map(), viewed: new Map() });
    a.sessions++; a.visitors.add(s.visitor); a.seconds += s.seconds; a.pages += s.pages; if (s.pages === 1) a.bounces++;
    const l = a.landing.get(s.landing) || { sessions: 0, seconds: 0 }; l.sessions++; l.seconds += s.seconds; a.landing.set(s.landing, l);
    for (const v of s.views) { const p = a.viewed.get(v.path) || { views: 0, seconds: 0 }; p.views++; p.seconds += Number(v.seconds) || 0; a.viewed.set(v.path, p); }
  }

  const round = (n: number) => Math.round(n);
  const sources = [...by.entries()].map(([source, a]) => ({
    source, direct: source === DIRECT,
    sessions: a.sessions, visitors: a.visitors.size,
    avgSeconds: round(a.seconds / a.sessions), pagesPerSession: Math.round((a.pages / a.sessions) * 10) / 10, bounceRate: round((a.bounces / a.sessions) * 100),
    landing: [...a.landing.entries()].map(([path, l]) => ({ path, sessions: l.sessions, avgSeconds: round(l.seconds / l.sessions) })).sort((x, y) => y.sessions - x.sessions).slice(0, 12),
    pages: [...a.viewed.entries()].map(([path, p]) => ({ path, views: p.views, avgSeconds: round(p.seconds / p.views) })).sort((x, y) => y.views - x.views).slice(0, 12)
  })).sort((x, y) => y.sessions - x.sessions);

  const total = sources.reduce((n, s) => n + s.sessions, 0);
  const referred = sources.filter(s => !s.direct).reduce((n, s) => n + s.sessions, 0);
  const allSeconds = [...sessions.values()].reduce((n, s) => n + s.seconds, 0);
  return NextResponse.json({
    days, total, referred, avgSeconds: total ? round(allSeconds / total) : 0,
    sources: sources.slice(0, 30)
  }, { headers: { 'Cache-Control': 'no-store' } });
}
