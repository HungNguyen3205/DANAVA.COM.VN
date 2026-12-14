import { NextResponse, after } from 'next/server';
import { requirePermission, actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { cleanArticle, kbStatus, KB_SEED } from '@/lib/anna-kb';
import { warmVectors } from '@/lib/anna-retrieve';
import { approveArticle, deleteArticle, importDrafts, listArticles, saveDraft, withdrawArticle } from '@/lib/anna-kb-db';

/**
 * Kho tri thức ANNA (Quản trị → Trợ lý ANNA → Kho tri thức).
 * GET                                  → { records } (cả bản nội bộ: chỉ người đăng nhập admin xem)
 * POST { article, previousId? }        → lưu bản đang soạn (quyền soạn nháp)
 * POST { action: 'seed' }              → nhập bộ bài mồi ở trạng thái nháp, bỏ qua mã đã có
 * PATCH { id, action: approve|withdraw } → duyệt / thu hồi (quyền xuất bản)
 * DELETE ?id=                          → xóa bài (quyền xuất bản)
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });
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
  let v: { article?: unknown; previousId?: unknown; action?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  const actor = actorOf(user);

  if (v.action === 'seed') {
    const added = await importDrafts(KB_SEED, actor.name);
    if (added) await logAction(actor, 'anna-nhap-bai-moi', '', `${added} bài`);
    return NextResponse.json({ added }, { headers: noStore });
  }

  const a = cleanArticle(v.article);
  if (typeof a === 'string') return bad(a);
  const previousId = typeof v.previousId === 'string' && ID.test(v.previousId) ? v.previousId : undefined;
  const r = await saveDraft(a, actor.name, previousId);
  if (r === 'exists') return bad(`Mã ${a.id} đã có bài khác dùng.`, 409);
  if (r === 'missing') return bad('Bài này không còn trong kho (có thể vừa bị xóa).', 404);
  if (r === 'full') return bad('Kho đã đủ số bài tối đa.', 409);
  await logAction(actor, 'anna-luu-bai', a.id, previousId && previousId !== a.id ? `đổi mã từ ${previousId}` : a.title);
  return NextResponse.json({ record: { ...r, status: kbStatus(r) } }, { headers: noStore });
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
