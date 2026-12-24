import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { retrieve } from '@/lib/anna-retrieve';
import { getSiteContent } from '@/lib/database';
import { knowledgeChunks } from '@/lib/anna-knowledge';
import { annaApiKey, answer } from '@/lib/anna-server';
import { NO_WEBINAR, webinarKnowledge } from '@/lib/anna-webinar';

/**
 * POST { q } → { answer, error?, mode, sources }: câu trả lời THẬT của ANNA (cùng AI, cùng quy tắc, cùng kho tri thức như khách nhận)
 * kèm tên các bài / tài liệu đã đọc. Dùng cho ô "Hỏi thử ANNA". Câu hỏi thử không ghi vào hộp câu hỏi chưa có bài.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 90;
const noStore = { 'Cache-Control': 'no-store' };

const ERRORS = {
  unavailable: 'Khóa Gemini không dùng được. Kiểm tra lại ở Cài đặt website → Theo dõi & tích hợp.',
  busy: 'Gemini đang bận hoặc hết lượt miễn phí. Thử lại sau vài phút.',
  limit: 'Đã quá số câu hỏi cho phép. Thử lại sau.',
  failed: 'Chưa nhận được câu trả lời từ Gemini. Thử lại.'
};

export async function POST(req: Request) {
  if (Number(req.headers.get('content-length') || 0) > 10_000) return new Response(null, { status: 413 });
  const user = await requirePermission(req, 'content.read', true);
  if (user instanceof Response) return user;
  let v: { q?: unknown };
  try { v = await req.json(); } catch { return NextResponse.json({ error: 'Không đọc được câu hỏi.' }, { status: 400, headers: noStore }); }
  const q = typeof v.q === 'string' ? v.q.trim().slice(0, 500) : '';
  if (!q) return NextResponse.json({ error: 'Nhập câu hỏi trước.' }, { status: 400, headers: noStore });

  const { data } = await getSiteContent();
  const web = await webinarKnowledge().catch(() => NO_WEBINAR);
  const apiKey = annaApiKey();
  const ask = async () => {
    if (!apiKey) return { answer: '', error: 'Chưa có khóa AI nên ANNA chưa trả lời được. Nhập khóa Gemini ở Cài đặt website → Theo dõi & tích hợp.' };
    let text = '', error: string | undefined;
    for await (const e of answer({ data, apiKey, message: q, history: [], signal: req.signal, test: true })) {
      if (e.type === 'delta') text += e.text;
      else if (e.type === 'replace') text = e.text;
      else if (e.type === 'error') error = ERRORS[e.code];
    }
    return { answer: text.trim(), error };
  };
  const [reply, found] = await Promise.all([ask(), retrieve(q, { budget: 60, site: [...knowledgeChunks(data), ...web.chunks], signal: req.signal })]);
  return NextResponse.json({
    ...reply,
    mode: found.mode,
    sources: [
      ...found.articles.map(h => ({ kind: 'article', id: h.article.id, title: h.article.title })),
      ...found.passages.map(h => ({ kind: 'doc', title: h.passage.name })),
      ...found.site.map(h => ({ kind: 'site', title: h.chunk.title }))
    ].filter((s, i, all) => all.findIndex(x => x.kind === s.kind && x.title === s.title) === i)
  }, { headers: noStore });
}
