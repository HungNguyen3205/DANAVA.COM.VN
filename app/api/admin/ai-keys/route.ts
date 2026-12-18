import { NextResponse } from 'next/server';
import { actorOf, requirePermission } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { aiKeyError, aiKeyStatus, isAiKey, saveAiKey, testAiKey } from '@/lib/ai-keys';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });

/**
 * Khóa API AI (Gemini / Anthropic). Không bao giờ trả giá trị khóa, chỉ nguồn và 4 ký tự cuối.
 * GET → integrations.read. PUT { name, value } (value '' = xoá) và POST { name } (gọi thử) → system.manage.
 */
export async function GET(req: Request) {
  const user = await requirePermission(req, 'integrations.read');
  if (user instanceof Response) return user;
  return NextResponse.json(await aiKeyStatus(), { headers: noStore });
}

async function body(req: Request): Promise<Record<string, unknown> | null> {
  if (Number(req.headers.get('content-length') || 0) > 2_000) return null;
  try { const v = await req.json(); return v && typeof v === 'object' ? v : null; } catch { return null; }
}

export async function PUT(req: Request) {
  const user = await requirePermission(req, 'system.manage', true);
  if (user instanceof Response) return user;
  const v = await body(req);
  if (!v || !isAiKey(v.name) || typeof v.value !== 'string') return bad('Dữ liệu gửi lên không hợp lệ.');
  const value = v.value.trim();
  const problem = aiKeyError(v.name, value);
  if (problem) return bad(problem);
  const error = await saveAiKey(v.name, value, user.name);
  if (error) return bad(error, 503);
  await logAction(actorOf(user), value ? 'luu-khoa-ai' : 'xoa-khoa-ai', v.name, '');
  return NextResponse.json({ ...(await aiKeyStatus()), test: value ? await testAiKey(v.name) : null }, { headers: noStore });
}

export async function POST(req: Request) {
  const user = await requirePermission(req, 'system.manage', true);
  if (user instanceof Response) return user;
  const v = await body(req);
  if (!v || !isAiKey(v.name)) return bad('Dữ liệu gửi lên không hợp lệ.');
  return NextResponse.json(await testAiKey(v.name), { headers: noStore });
}
