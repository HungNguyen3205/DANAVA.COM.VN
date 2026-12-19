import { NextResponse, after } from 'next/server';
import { requirePermission, actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { cleanArticle, KB_LIMITS } from '@/lib/anna-kb';
import { approveArticle, getArticle, saveDraft } from '@/lib/anna-kb-db';
import { enrichArticle } from '@/lib/anna-enrich';
import { warmVectors } from '@/lib/anna-retrieve';
import { can } from '@/lib/permissions';
import { faqId } from '@/lib/anna-gaps';
import { GAP_KEY, deleteGap, getGap, listGaps, openGapCount, setGapStatus } from '@/lib/anna-gaps-db';

/**
 * Vòng học ANNA (Quản trị → Trợ lý ANNA → Kho tri thức → tab Câu hỏi chưa có bài).
 * GET                                        → { gaps }
 * GET ?count=1                               → { open } số câu đang chờ (số trên menu)
 * POST { key, action: 'write', article, publish? } → tạo bài mới trả lời câu hỏi; publish = duyệt luôn (cần quyền xuất bản)
 * POST { key, action: 'attach', articleId }  → thêm câu hỏi vào "câu hỏi thường gặp" của bài có sẵn (bài cần duyệt lại)
 * PATCH { key, status: open|ignored }        → mở lại / bỏ qua
 * DELETE ?key=                               → xóa (quyền xuất bản)
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });

export async function GET(req: Request) {
  const user = await requirePermission(req, 'content.read');
  if (user instanceof Response) return user;
  if (new URL(req.url).searchParams.get('count')) return NextResponse.json({ open: await openGapCount() }, { headers: noStore });
  return NextResponse.json({ gaps: await listGaps() }, { headers: noStore });
}

export async function POST(req: Request) {
  if (Number(req.headers.get('content-length') || 0) > 60_000) return new Response(null, { status: 413 });
  const user = await requirePermission(req, 'content.draft', true);
  if (user instanceof Response) return user;
  let v: { key?: unknown; action?: unknown; article?: unknown; articleId?: unknown; publish?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  const gap = typeof v.key === 'string' && GAP_KEY.test(v.key) ? await getGap(v.key) : null;
  if (!gap) return bad('Không tìm thấy câu hỏi (có thể đã quá 90 ngày và tự xóa).', 404);
  const actor = actorOf(user);

  if (v.action === 'write') {
    const publish = v.publish === true && can(user.role, 'content.publish');
    const input = (v.article && typeof v.article === 'object' ? v.article : {}) as Record<string, unknown>;
    const a = cleanArticle({
      ...input, id: faqId(), language: 'vi', questions: [gap.question, ...(Array.isArray(input.questions) ? input.questions : [])],
      sourceRef: typeof input.sourceRef === 'string' && input.sourceRef.trim() ? input.sourceRef : 'Câu hỏi của khách trên website'
    });
    if (typeof a === 'string') return bad(a);
    const r = await saveDraft((await enrichArticle(a)) || a, actor.name);
    if (typeof r === 'string') return bad(r === 'full' ? 'Kho đã đủ số bài tối đa.' : 'Không lưu được bài, thử lại.', 409);
    await setGapStatus(gap.key, 'done', actor.name, a.id);
    await logAction(actor, 'anna-viet-bai-tu-cau-hoi', a.id, gap.question.slice(0, 120));
    if (publish) {
      const done = await approveArticle(a.id, actor.name);
      await logAction(actor, 'anna-duyet-bai', a.id, `phiên bản ${done?.live?.version}`);
      after(warmVectors);
    }
    return NextResponse.json({ articleId: a.id, published: publish }, { headers: noStore });
  }

  if (v.action === 'attach') {
    const id = typeof v.articleId === 'string' ? v.articleId : '';
    const rec = id ? await getArticle(id) : null;
    if (!rec) return bad('Không tìm thấy bài.', 404);
    const questions = rec.draft.questions.includes(gap.question) ? rec.draft.questions : [...rec.draft.questions, gap.question].slice(-KB_LIMITS.questions);
    const a = cleanArticle({ ...rec.draft, questions });
    if (typeof a === 'string') return bad(a);
    const r = await saveDraft(a, actor.name, rec.draft.id);
    if (typeof r === 'string') return bad('Không lưu được bài, thử lại.', 409);
    await setGapStatus(gap.key, 'done', actor.name, a.id);
    await logAction(actor, 'anna-them-cau-hoi-vao-bai', a.id, gap.question.slice(0, 120));
    return NextResponse.json({ articleId: a.id, needsApproval: !!rec.live }, { headers: noStore });
  }
  return bad('Thao tác không hợp lệ.');
}

export async function PATCH(req: Request) {
  const user = await requirePermission(req, 'content.draft', true);
  if (user instanceof Response) return user;
  let v: { key?: unknown; status?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  const key = typeof v.key === 'string' && GAP_KEY.test(v.key) ? v.key : '';
  if (!key || (v.status !== 'open' && v.status !== 'ignored')) return bad('Thao tác không hợp lệ.');
  if (!(await setGapStatus(key, v.status, actorOf(user).name))) return bad('Không tìm thấy câu hỏi.', 404);
  return NextResponse.json({ ok: true }, { headers: noStore });
}

export async function DELETE(req: Request) {
  const user = await requirePermission(req, 'content.publish', true);
  if (user instanceof Response) return user;
  const key = new URL(req.url).searchParams.get('key') || '';
  if (!GAP_KEY.test(key) || !(await deleteGap(key))) return bad('Không tìm thấy câu hỏi.', 404);
  await logAction(actorOf(user), 'anna-xoa-cau-hoi', key);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
