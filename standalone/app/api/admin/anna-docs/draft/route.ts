import { NextResponse } from 'next/server';
import { requirePermission, actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { DOC_ID, getDoc, markDrafted } from '@/lib/anna-docs-db';
import { listArticles, saveDraft } from '@/lib/anna-kb-db';
import { draftFromDocument } from '@/lib/anna-draft';

/**
 * POST { id } → AI (Gemini) đọc tài liệu và soạn bài hỏi–đáp ở trạng thái NHÁP trong kho tri thức → { added, ids }.
 * Chỉ chạy khi người dùng bấm nút. Bài chỉ được ANNA dùng sau khi người có quyền xuất bản duyệt.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 180;
const noStore = { 'Cache-Control': 'no-store' };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });
const running = new Set<string>();

export async function POST(req: Request) {
  const user = await requirePermission(req, 'content.draft', true);
  if (user instanceof Response) return user;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return bad('Máy chủ chưa có khóa GEMINI_API_KEY nên AI chưa soạn được bài. Bạn vẫn có thể tự viết bài ở tab Bài trả lời.', 503);
  let v: { id?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  const id = typeof v.id === 'string' && DOC_ID.test(v.id) ? v.id : '';
  const doc = id ? await getDoc(id) : null;
  if (!doc) return bad('Không tìm thấy tài liệu.', 404);
  if (running.has(id)) return bad('AI đang soạn bài cho tài liệu này, chờ một chút.', 409);
  running.add(id);
  try {
    // Đánh số tiếp theo bài đã soạn từ tài liệu này (soạn lại không ghi đè bài cũ)
    const prefix = `DOC-${id.slice(0, 6).toUpperCase()}-`;
    const used = (await listArticles()).map(r => r.draft.id).filter(x => x.startsWith(prefix)).map(x => Number(x.slice(prefix.length)) || 0);
    const list = await draftFromDocument(doc, apiKey, (used.length ? Math.max(...used) : 0) + 1);
    if (typeof list === 'string') return bad(list, 502);
    const actor = actorOf(user);
    const ids: string[] = [];
    for (const a of list) {
      const r = await saveDraft(a, `${actor.name} (AI)`);
      if (typeof r !== 'string') ids.push(a.id);
    }
    await markDrafted(id, ids.length);
    await logAction(actor, 'anna-ai-soan-bai', id, `${ids.length} bài từ ${doc.name}`);
    return NextResponse.json({ added: ids.length, ids }, { headers: noStore });
  } finally {
    running.delete(id);
  }
}
