import { bwUser, fail, ok, readJson } from '@/lib/builder/api';
import { publishSite } from '@/lib/builder/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Xuất bản bản nháp đã lưu: { note?, rev } — rev phải khớp bản nháp trên máy chủ (đã lưu xong) */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try {
    const v = await readJson(req);
    return ok({ meta: await publishSite(user, (await params).id, String(v.note || ''), v.rev == null ? undefined : Number(v.rev)) });
  } catch (e) { return fail(e); }
}
