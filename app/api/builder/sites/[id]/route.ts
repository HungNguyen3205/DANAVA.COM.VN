import { bwUser, fail, ok, readJson } from '@/lib/builder/api';
import { LIMITS } from '@/lib/builder/schema';
import { destroySite, duplicateSite, getSite, saveDraft, trashSite, updateSiteSettings } from '@/lib/builder/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

/** Bản nháp + thông tin website */
export async function GET(req: Request, { params }: Ctx) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try { return ok(await getSite(user, (await params).id)); } catch (e) { return fail(e); }
}

/** Lưu bản nháp: { doc, rev } (rev = bản nháp đang sửa; khác bản trên máy chủ → 409) */
export async function PUT(req: Request, { params }: Ctx) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try {
    const v = await readJson(req, LIMITS.docBytes * 2);
    return ok({ meta: await saveDraft(user, (await params).id, v.doc, Number(v.rev)) });
  } catch (e) { return fail(e); }
}

/** Thao tác: { action: 'settings', name?, slug?, domain? } | { action: 'duplicate' } | { action: 'trash' } | { action: 'restore' } */
export async function PATCH(req: Request, { params }: Ctx) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try {
    const id = (await params).id, v = await readJson(req);
    if (v.action === 'settings') return ok({ meta: await updateSiteSettings(user, id, v) });
    if (v.action === 'duplicate') return ok({ meta: await duplicateSite(user, id) }, 201);
    if (v.action === 'trash' || v.action === 'restore') return ok({ meta: await trashSite(user, id, v.action === 'trash') });
    return ok({ error: 'Thao tác không hợp lệ.' }, 400);
  } catch (e) { return fail(e); }
}

/** Xóa vĩnh viễn website đã ở thùng rác (quyền Quản lý) */
export async function DELETE(req: Request, { params }: Ctx) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try { await destroySite(user, (await params).id); return ok({ ok: true }); } catch (e) { return fail(e); }
}
