import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { retrieve } from '@/lib/anna-retrieve';
import { getSiteContent } from '@/lib/database';
import { knowledgeChunks } from '@/lib/anna-knowledge';

/**
 * GET ?q= → tài liệu ANNA sẽ đọc cho câu hỏi này (đúng bộ tìm kiếm ANNA dùng khi trả lời khách).
 * Dùng cho ô "Thử câu hỏi của khách" trong Quản trị → Kho tri thức.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const user = await requirePermission(req, 'content.read');
  if (user instanceof Response) return user;
  const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 500);
  if (!q) return NextResponse.json({ mode: 'keyword', articles: [], passages: [], site: [] });
  const { data } = await getSiteContent();
  const r = await retrieve(q, { budget: 300, site: knowledgeChunks(data) });
  return NextResponse.json({
    mode: r.mode,
    articles: r.articles.map(h => ({ id: h.article.id, title: h.article.title, score: h.score })),
    site: r.site.map(h => ({ title: h.chunk.title, score: h.score })),
    passages: r.passages.map(h => ({ doc: h.passage.doc, name: h.passage.name, text: h.passage.text.slice(0, 220), score: h.score }))
  }, { headers: { 'Cache-Control': 'no-store' } });
}
