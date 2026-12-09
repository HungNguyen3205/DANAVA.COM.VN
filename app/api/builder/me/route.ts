import { bwUser, fail, ok } from '@/lib/builder/api';
import { listWorkspaces } from '@/lib/builder/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Người dùng hiện tại + các không gian làm việc được vào. */
export async function GET(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try {
    return ok({ user: { id: user.id, name: user.name, role: user.role }, workspaces: await listWorkspaces(user) });
  } catch (e) { return fail(e); }
}
