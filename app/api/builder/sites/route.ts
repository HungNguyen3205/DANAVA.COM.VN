import { bwUser, fail, ok, readJson } from '@/lib/builder/api';
import { createSite, listSites } from '@/lib/builder/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Danh sách website của một không gian: ?ws= */
export async function GET(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try { return ok({ sites: await listSites(user, new URL(req.url).searchParams.get('ws') || '') }); } catch (e) { return fail(e); }
}

/** Tạo website từ mẫu: { ws, name, kind, template, brand: { brand, logo, logoAlt, primary }, contact: { phone, email, zalo, address } } */
export async function POST(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try {
    const v = await readJson(req);
    const b = (v.brand && typeof v.brand === 'object' ? v.brand : {}) as Record<string, unknown>;
    const c = (v.contact && typeof v.contact === 'object' ? v.contact : {}) as Record<string, unknown>;
    const str = (x: unknown) => (typeof x === 'string' ? x : '');
    const site = await createSite(user, String(v.ws || ''), {
      name: str(v.name), kind: v.kind === 'landing' ? 'landing' : 'multi', template: str(v.template),
      brand: { brand: str(b.brand), logo: str(b.logo), logoAlt: str(b.logoAlt), primary: str(b.primary) },
      contact: { phone: str(c.phone), email: str(c.email), zalo: str(c.zalo), address: str(c.address) }
    });
    return ok({ site }, 201);
  } catch (e) { return fail(e); }
}
