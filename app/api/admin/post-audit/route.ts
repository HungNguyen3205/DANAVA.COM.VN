import { NextResponse } from 'next/server';
import { actorOf, requirePermission } from '@/lib/auth';
import { POST_ID } from '@/lib/posts-db';
import { auditState, importAudit, REPORT_MAX, requestAudit } from '@/lib/post-audit';
import { allowAction } from '@/lib/rate-limit';

/**
 * Kiểm tra kỹ thuật bài đã đăng. GET ?id= → trạng thái.
 * POST { action: 'request', id } xin chạy Lighthouse · { action: 'import', name, text, id } nhập báo cáo có sẵn.
 * Trình duyệt chỉ gửi mã bài, không gửi địa chỉ cần kiểm tra.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const json = (v: unknown, status = 200) => NextResponse.json(v, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET(req: Request) {
  const user = await requirePermission(req, 'content.read');
  if (user instanceof Response) return user;
  const id = new URL(req.url).searchParams.get('id') || '';
  return POST_ID.test(id) ? json(await auditState(id)) : json({ error: 'Thiếu mã bài.' }, 400);
}

export async function POST(req: Request) {
  const user = await requirePermission(req, 'content.draft', true);
  if (user instanceof Response) return user;
  if (Number(req.headers.get('content-length') || 0) > REPORT_MAX) return json({ error: 'Tệp quá lớn (tối đa 15 MB).' }, 413);
  let b: Record<string, unknown>;
  try { const t = await req.text(); if (t.length > REPORT_MAX) return json({ error: 'Tệp quá lớn (tối đa 15 MB).' }, 413); b = JSON.parse(t); } catch { return json({ error: 'Không đọc được yêu cầu.' }, 400); }
  if (typeof b?.id !== 'string' || !POST_ID.test(b.id)) return json({ error: 'Thiếu mã bài.' }, 400);
  if (!(await allowAction(req, 'post-audit', { minute: 10, day: 100, siteDay: 200 }))) return json({ error: 'Đã dùng hết lượt kiểm tra trong lúc này. Thử lại sau.' }, 429);
  if (b.action === 'request') {
    const error = await requestAudit(b.id, actorOf(user));
    return error ? json({ error }, 400) : json(await auditState(b.id));
  }
  if (b.action === 'import' && typeof b.text === 'string') {
    const r = await importAudit(typeof b.name === 'string' ? b.name : '', b.text, actorOf(user));
    return 'error' in r ? json(r, 400) : json({ ...(await auditState(b.id)), ...r });
  }
  return json({ error: 'Yêu cầu không hợp lệ.' }, 400);
}
