import { NextResponse } from 'next/server';
import { cronAllowed } from '@/lib/cron-auth';
import { claimAudit, finishAudit, REPORT_MAX } from '@/lib/post-audit';

/**
 * Cổng cho máy kiểm tra (scripts/audit-worker.mjs), header x-audit-key: <DANAVA_AUDIT_KEY>.
 * Chưa có khóa (≥ 24 ký tự) hoặc sai khóa → 404. Máy kiểm tra chỉ nhận địa chỉ bài đang công khai và trả báo cáo.
 *   { action: 'claim' } → { job: { id, url } | null }
 *   { action: 'done', id, report } | { action: 'fail', id, error } → { accepted }
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const json = (v: unknown, status = 200) => NextResponse.json(v, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: Request) {
  if (!cronAllowed(req, process.env.DANAVA_AUDIT_KEY, 'x-audit-key')) return new Response(null, { status: 404 });
  if (Number(req.headers.get('content-length') || 0) > REPORT_MAX) return json({ error: 'Báo cáo quá lớn.' }, 413);
  let b: Record<string, unknown>;
  try { const t = await req.text(); if (t.length > REPORT_MAX) return json({ error: 'Báo cáo quá lớn.' }, 413); b = JSON.parse(t); } catch { return json({ error: 'Không đọc được yêu cầu.' }, 400); }
  if (b?.action === 'claim') return json({ job: await claimAudit() });
  if (typeof b?.id !== 'string' || !/^a_[0-9a-f]{32}$/.test(b.id)) return json({ error: 'Thiếu mã yêu cầu.' }, 400);
  if (b.action === 'done') return json({ accepted: await finishAudit(b.id, b.report) });
  if (b.action === 'fail') return json({ accepted: await finishAudit(b.id, null, typeof b.error === 'string' && b.error.trim() ? b.error : 'Máy kiểm tra báo lỗi.') });
  return json({ error: 'Yêu cầu không hợp lệ.' }, 400);
}
