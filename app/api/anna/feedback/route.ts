import { sameOrigin } from '@/lib/origin';
import { signingKey, trustedHistory, type SignedTurn } from '@/lib/anna-chat';
import { annaApiKey } from '@/lib/anna-server';
import { ANNA_LIMITS } from '@/lib/anna-shared';
import { recordGap } from '@/lib/anna-gaps-db';

/**
 * POST { turn: { q, a, sig }, prev?: { q, a, sig }, helpful: boolean } — khách đánh giá một câu trả lời của ANNA.
 * Chỉ nhận lượt có chữ ký hợp lệ của máy chủ (đúng là câu ANNA đã trả lời). Chỉ LƯU khi khách chọn "Chưa đúng ý"
 * (đã xóa số điện thoại, email); "Hữu ích" không lưu gì. Mỗi lượt chỉ tính một lần.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const ok = () => Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
const seen = new Set<string>();

const asTurn = (v: unknown): SignedTurn | null => {
  const t = v as Partial<SignedTurn> | null;
  if (!t || typeof t.q !== 'string' || typeof t.a !== 'string' || typeof t.sig !== 'string') return null;
  if (t.q.length > ANNA_LIMITS.message || t.a.length > ANNA_LIMITS.answer || t.sig.length > 128) return null;
  return { q: t.q, a: t.a, sig: t.sig };
};

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response(null, { status: 403 });
  if (Number(req.headers.get('content-length') || 0) > 40_000) return new Response(null, { status: 413 });
  const apiKey = annaApiKey();
  if (!apiKey) return new Response(null, { status: 503 });
  let body: { turn?: unknown; prev?: unknown; helpful?: unknown };
  try { body = await req.json(); } catch { return new Response(null, { status: 400 }); }
  const turn = asTurn(body.turn);
  if (!turn || typeof body.helpful !== 'boolean') return new Response(null, { status: 400 });
  const key = signingKey(apiKey);
  if (!trustedHistory(key, [turn]).length) return new Response(null, { status: 400 });
  if (body.helpful) return ok();
  if (seen.has(turn.sig)) return ok();
  seen.add(turn.sig);
  if (seen.size > 5000) seen.delete(seen.values().next().value as string);
  const prev = asTurn(body.prev);
  const context = prev && trustedHistory(key, [prev]).length ? prev.q : undefined;
  await recordGap({ question: turn.q, context, answer: turn.a, reason: 'unhelpful' });
  return ok();
}
