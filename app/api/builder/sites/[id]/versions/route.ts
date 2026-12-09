import { bwUser, fail, ok, readJson } from '@/lib/builder/api';
import { listVersions, restoreVersion } from '@/lib/builder/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try { return ok({ versions: await listVersions(user, (await params).id) }); } catch (e) { return fail(e); }
}

/** Quay lại: { version, mode: 'draft' | 'publish' } */
export async function POST(req: Request, { params }: Ctx) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try {
    const v = await readJson(req);
    return ok({ meta: await restoreVersion(user, (await params).id, Number(v.version), v.mode === 'publish' ? 'publish' : 'draft') });
  } catch (e) { return fail(e); }
}
