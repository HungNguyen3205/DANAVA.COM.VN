import { NextResponse, after } from 'next/server';
import { requirePermission, actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { can } from '@/lib/permissions';
import { cleanArticle, kbStatus, KB_SEED } from '@/lib/anna-kb';
import { autoId, blankArticle, enrichArticle } from '@/lib/anna-enrich';
import { warmVectors } from '@/lib/anna-retrieve';
import { approveArticle, deleteArticle, getArticle, importDrafts, listArticles, saveDraft, withdrawArticle } from '@/lib/anna-kb-db';

/**
 * Kho tri thức ANNA (Quản trị → Trợ lý ANNA → Kho tri thức).
 * GET                                  → { records } (cả bản nội bộ: chỉ người đăng nhập admin xem)
 * POST { article: { title, answer, … }, id?, publish? } → lưu bài (quyền soạn nháp). Chỉ cần tiêu đề + nội dung: mã bài tự sinh,
 *        Gemini tự tạo câu hỏi / thẻ / nhóm sản phẩm. publish = duyệt luôn (cần quyền xuất bản).
 *        Trường không gửi lên giữ nguyên như bài đang có.
 * POST { action: 'seed' }              → nhập bộ bài mồi ở trạng thái nháp, bỏ qua mã đã có
 * PATCH { id, action: approve|withdraw } → duyệt / thu hồi (quyền xuất bản)
 * DELETE ?id=                          → xóa bài (quyền xuất bản)
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const noStore = { 'Cache-Control': 'no-store' };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });
/** Các trường người dùng sửa được; phần còn lại do máy chủ và AI quản lý. */
const EDITABLE = ['title', 'answer', 'audience', 'conditions', 'handoff', 'sourceRef', 'effectiveFrom', 'expiresAt'] as const;
const ID = /^[A-Z0-9][A-Z0-9-]{1,38}[A-Z0-9]$/;

export async function GET(req: Request) {
  const user = await requirePermission(req, 'content.read');
  if (user instanceof Response) return user;
  const records = (await listArticles()).map(r => ({ ...r, status: kbStatus(r) }));
  return NextResponse.json({ records }, { headers: noStore });
}

export async function POST(req: Request) {
  if (Number(req.headers.get('content-length') || 0) > 100_000) return new Response(null, { status: 413 });
  const user = await requirePermission(req, 'content.draft', true);
  if (user instanceof Response) return user;
  let v: { article?: unknown; id?: unknown; publish?: unknown; action?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  const actor = actorOf(user);

  if (v.action === 'seed') {
    const added = await importDrafts(KB_SEED, actor.name);
    if (added) await logAction(actor, 'anna-nhap-bai-moi', '', `${added} bài`);
    return NextResponse.json({ added }, { headers: noStore });
  }

  const id = typeof v.id === 'string' && ID.test(v.id) ? v.id : '';
  const old = id ? await getArticle(id) : null;
  if (v.id && !old) return bad('Bài này không còn trong kho (có thể vừa bị xóa).', 404);
  const publish = v.publish === true;
  if (publish && !can(user.role, 'content.publish')) return bad('Bạn không có quyền duyệt bài. Hãy lưu nháp để người phụ trách duyệt.', 403);

  const input = (v.article && typeof v.article === 'object' ? v.article : {}) as Record<string, unknown>;
  const base = old?.draft || blankArticle(autoId());
  const edits = Object.fromEntries(EDITABLE.filter(k => k in input).map(k => [k, input[k]]));
  const clean = cleanArticle({ ...base, ...edits });
  if (typeof clean === 'string') return bad(clean);

  // AI đọc lại khi bài chưa có khóa hoặc nội dung vừa đổi
  const changed = !clean.ai || clean.title !== base.title || clean.answer !== base.answer;
  const enriched = changed ? await enrichArticle(clean) : null;
  const a = enriched || clean;
  let r = await saveDraft(a, actor.name, old ? id : undefined);
  if (r === 'missing') return bad('Bài này không còn trong kho (có thể vừa bị xóa).', 404);
  if (r === 'full') return bad('Kho đã đủ số bài tối đa.', 409);
  if (r === 'exists') return bad('Không lưu được bài, thử lại.', 409);
  await logAction(actor, 'anna-luu-bai', a.id, a.title);
  if (publish) {
    r = (await approveArticle(a.id, actor.name)) || r;
    await logAction(actor, 'anna-duyet-bai', a.id, `phiên bản ${r.live?.version}`);
    after(warmVectors); // tính sẵn vector ý nghĩa, khách hỏi không phải chờ
  }
  return NextResponse.json({ record: { ...r, status: kbStatus(r) }, learned: !changed || !!enriched }, { headers: noStore });
}

export async function PATCH(req: Request) {
  const user = await requirePermission(req, 'content.publish', true);
  if (user instanceof Response) return user;
  let v: { id?: unknown; action?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  const id = typeof v.id === 'string' && ID.test(v.id) ? v.id : '';
  if (!id) return bad('Thiếu mã bài.');
  const actor = actorOf(user);
  if (v.action === 'approve') {
    const r = await approveArticle(id, actor.name);
    if (!r) return bad('Không tìm thấy bài.', 404);
    await logAction(actor, 'anna-duyet-bai', id, `phiên bản ${r.live?.version}`);
    after(warmVectors); // tính sẵn vector ý nghĩa của bài vừa duyệt (Gemini), khách hỏi không phải chờ
    return NextResponse.json({ record: { ...r, status: kbStatus(r) } }, { headers: noStore });
  }
  if (v.action === 'withdraw') {
    if (!(await withdrawArticle(id, actor.name))) return bad('Không tìm thấy bài.', 404);
    await logAction(actor, 'anna-thu-hoi-bai', id);
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  return bad('Thao tác không hợp lệ.');
}

export async function DELETE(req: Request) {
  const user = await requirePermission(req, 'content.publish', true);
  if (user instanceof Response) return user;
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!ID.test(id)) return bad('Thiếu mã bài.');
  if (!(await deleteArticle(id))) return bad('Không tìm thấy bài.', 404);
  await logAction(actorOf(user), 'anna-xoa-bai', id);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
