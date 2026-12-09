import { bwUser, fail, ok, readJson } from '@/lib/builder/api';
import { listLeads, setLeadStatus, type LeadStatus } from '@/lib/builder/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Khách liên hệ của không gian: ?ws=&site= */
export async function GET(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try {
    const q = new URL(req.url).searchParams;
    return ok({ leads: await listLeads(user, q.get('ws') || '', q.get('site') || '') });
  } catch (e) { return fail(e); }
}

/** Đổi trạng thái: { id, status } */
export async function PATCH(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try {
    const v = await readJson(req);
    await setLeadStatus(user, String(v.id || ''), String(v.status || '') as LeadStatus);
    return ok({ ok: true });
  } catch (e) { return fail(e); }
}
