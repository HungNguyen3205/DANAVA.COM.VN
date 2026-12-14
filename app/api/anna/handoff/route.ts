/**
 * POST /api/anna/handoff/ { history: [{ q, a, sig }] } → { draft, ai }
 * Bản tóm tắt nhu cầu để KHÁCH xem, sửa và xác nhận trước khi gửi nhân viên (gửi bằng /api/lead/).
 * Chỉ dùng lượt hội thoại có chữ ký máy chủ — không ai chèn được "lời ANNA" giả vào bản tóm tắt. Không lưu gì ở bước này.
 */
import { sameOrigin } from '@/lib/origin';
import { getSiteContent } from '@/lib/database';
import { block } from '@/lib/blocks';
import { signingKey, trustedHistory, type SignedTurn } from '@/lib/anna-chat';
import { allowQuestion } from '@/lib/anna-limit';
import { annaApiKey } from '@/lib/anna-server';
import { summarizeNeed } from '@/lib/anna-handoff-ai';
import { ANNA_LIMITS } from '@/lib/anna-shared';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY = 120_000;
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

function parseHistory(value: unknown): SignedTurn[] | null {
  const history = (value as { history?: unknown } | null)?.history;
  if (!Array.isArray(history) || !history.length || history.length > ANNA_LIMITS.turns) return null;
  for (const t of history) {
    if (!t || typeof t.q !== 'string' || typeof t.a !== 'string' || typeof t.sig !== 'string') return null;
    if (t.q.length > ANNA_LIMITS.message || t.a.length > ANNA_LIMITS.answer || t.sig.length > 128) return null;
  }
  return history.map(({ q, a, sig }) => ({ q, a, sig }));
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: 'Yêu cầu không hợp lệ.' }, 403);
  const apiKey = annaApiKey();
  if (!apiKey) return json({ error: 'Trợ lý AI chưa sẵn sàng.' }, 503);
  if (Number(req.headers.get('content-length') || 0) > MAX_BODY) return json({ error: 'Nội dung quá dài.' }, 413);
  let history: SignedTurn[] | null = null;
  try {
    const raw = await req.text();
    if (raw.length <= MAX_BODY) history = parseHistory(JSON.parse(raw));
  } catch {}
  if (!history) return json({ error: 'Dữ liệu không hợp lệ.' }, 400);

  const key = signingKey(apiKey);
  const turns = trustedHistory(key, history);
  if (!turns.length) return json({ error: 'Dữ liệu không hợp lệ.' }, 400);

  try {
    const { data } = await getSiteContent();
    if (!block(data, 'anna').enabled) return json({ error: 'Trợ lý AI chưa sẵn sàng.' }, 503);
    // Tính như một lượt hỏi: không ai gọi tóm tắt liên tục để tiêu hết lượt AI miễn phí
    if (!(await allowQuestion(req, key))) return json({ error: 'Đã đạt giới hạn lượt hỏi. Bạn thử lại sau hoặc nhắn trực tiếp cho DANAVA.' }, 429);
    const services = data.services.filter(s => s.published !== false).map(s => ({ id: s.id, title: s.title }));
    return json(await summarizeNeed(turns, services, apiKey, req.signal));
  } catch (error) {
    console.error('[anna-handoff] route failed', (error as Error)?.name);
    return json({ error: 'Không thể xử lý yêu cầu lúc này. Vui lòng thử lại sau.' }, 500);
  }
}
