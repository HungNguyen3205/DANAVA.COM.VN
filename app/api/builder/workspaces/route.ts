import { bwUser, fail, ok, readJson } from '@/lib/builder/api';
import { createWorkspace, renameWorkspace, workspaceUsage } from '@/lib/builder/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Hạn mức đã dùng của một không gian: ?ws= */
export async function GET(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try { return ok(await workspaceUsage(user, new URL(req.url).searchParams.get('ws') || '')); } catch (e) { return fail(e); }
}

/** Tạo không gian làm việc (Quản trị / Chủ website): { name } */
export async function POST(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try { const v = await readJson(req); return ok({ workspace: await createWorkspace(user, String(v.name || '')) }, 201); } catch (e) { return fail(e); }
}

/** Đổi tên: { ws, name } */
export async function PATCH(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try { const v = await readJson(req); await renameWorkspace(user, String(v.ws || ''), String(v.name || '')); return ok({ ok: true }); } catch (e) { return fail(e); }
}
