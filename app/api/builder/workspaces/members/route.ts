import { bwUser, fail, ok, readJson } from '@/lib/builder/api';
import { isWsRole, listMembers, removeMember, setMember } from '@/lib/builder/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try { return ok(await listMembers(user, new URL(req.url).searchParams.get('ws') || '')); } catch (e) { return fail(e); }
}

/** Thêm / đổi vai trò: { ws, userId, role } */
export async function PUT(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try {
    const v = await readJson(req);
    if (!isWsRole(v.role)) return ok({ error: 'Vai trò không hợp lệ.' }, 400);
    await setMember(user, String(v.ws || ''), String(v.userId || ''), v.role);
    return ok(await listMembers(user, String(v.ws || '')));
  } catch (e) { return fail(e); }
}

/** Gỡ thành viên: { ws, userId } */
export async function DELETE(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try {
    const v = await readJson(req);
    await removeMember(user, String(v.ws || ''), String(v.userId || ''));
    return ok(await listMembers(user, String(v.ws || '')));
  } catch (e) { return fail(e); }
}
