import { NextResponse } from 'next/server';
import { actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { CAMPAIGN_CATEGORIES, CAMPAIGN_LIMITS, cleanCampaignDoc, validCampaignSlug, type Campaign } from '@/lib/campaign';
import { deleteCampaign, getCampaign, saveDraft, updateMeta, type MetaPatch } from '@/lib/campaign-db';
import { ensureSessions, getWebinarById, listSessions } from '@/lib/webinar-db';
import { publicSessions, type PublicSession } from '@/lib/webinar-view';
import { bad, noStore, readJson, requireAny, userCan } from '@/lib/webinar-admin';

/**
 * Một chiến dịch (hợp đồng API: components/site/campaign/contract.ts).
 * GET    → { campaign, sessions, webinar }   (dữ liệu cho khung xem trước: webinar gắn + buổi công khai sắp tới)
 * PUT    { doc, base } → { campaign } | 409 { error, campaign }   lưu nháp
 * PATCH  { name?, slug?, category?, owner?, startsAt?, endsAt? } → { campaign }
 * DELETE → { ok }   chỉ chiến dịch chưa từng xuất bản
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };
const okId = (id: string) => /^[a-z0-9_]{1,40}$/i.test(id);
const isDup = (e: unknown) => /duplicate|unique|ER_DUP_ENTRY|constraint failed/i.test(e instanceof Error ? e.message : String(e));

/** Webinar gắn với bản nháp + buổi công khai sắp tới (giống trang /webinar/[slug]/) */
async function webinarCtx(c: Campaign): Promise<{ webinar: { id: string; slug: string; title: string; format?: string } | null; sessions: PublicSession[] }> {
  if (!c.draft.webinarId) return { webinar: null, sessions: [] };
  try {
    const w = await getWebinarById(c.draft.webinarId);
    if (!w) return { webinar: null, sessions: [] };
    await ensureSessions(w);
    return { webinar: { id: w.id, slug: w.slug, title: w.content.title, format: w.content.format }, sessions: publicSessions(await listSessions([w.id])) };
  } catch { return { webinar: null, sessions: [] }; }
}

export async function GET(req: Request, { params }: Ctx) {
  const user = await requireAny(req, ['content.read']);
  if (user instanceof Response) return user;
  const { id } = await params;
  const c = okId(id) ? await getCampaign(id) : null;
  if (!c) return bad('Không tìm thấy chiến dịch.', 404);
  return NextResponse.json({ campaign: c, ...(await webinarCtx(c)) }, { headers: noStore });
}

export async function PUT(req: Request, { params }: Ctx) {
  const user = await requireAny(req, ['content.draft']);
  if (user instanceof Response) return user;
  const { id } = await params;
  if (!okId(id)) return bad('Không tìm thấy chiến dịch.', 404);
  const v = await readJson(req, CAMPAIGN_LIMITS.docBytes + 50_000);
  if (!v) return bad('Trang quá lớn hoặc dữ liệu không đọc được.', 413);
  if (typeof v.base !== 'number' || !Number.isInteger(v.base)) return bad('Thiếu phiên bản đang sửa.');
  const doc = cleanCampaignDoc(v.doc);
  if (typeof doc === 'string') return bad(doc);
  if (doc.webinarId && !(await getWebinarById(doc.webinarId).catch(() => null))) return bad('Webinar gắn với chiến dịch không còn tồn tại.');
  const r = await saveDraft(id, doc, v.base, user.name);
  if (!r) return bad('Không tìm thấy chiến dịch (có thể đã bị xoá).', 404);
  if (r === 'conflict') {
    return NextResponse.json({ error: 'Người khác vừa lưu chiến dịch này. Tải bản mới rồi sửa tiếp.', campaign: await getCampaign(id) }, { status: 409, headers: noStore });
  }
  await logAction(actorOf(user), 'luu-nhap-chien-dich', r.slug, `${r.name} · phiên bản ${r.version}`);
  return NextResponse.json({ campaign: r }, { headers: noStore });
}

const time = (v: unknown): number | null | undefined | false =>
  v === undefined ? undefined : v === null || v === 0 ? null : typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 4_102_444_800_000 ? Math.floor(v) : false;

export async function PATCH(req: Request, { params }: Ctx) {
  const user = await requireAny(req, ['content.draft']);
  if (user instanceof Response) return user;
  const { id } = await params;
  const before = okId(id) ? await getCampaign(id) : null;
  if (!before) return bad('Không tìm thấy chiến dịch.', 404);
  const v = await readJson(req, 3_000);
  if (!v) return bad('Không đọc được dữ liệu gửi lên.');
  const p: MetaPatch = {};
  if (v.name !== undefined) {
    const name = typeof v.name === 'string' ? v.name.trim().slice(0, 200) : '';
    if (name.length < 3) return bad('Tên chiến dịch cần ít nhất 3 ký tự.');
    p.name = name;
  }
  if (v.slug !== undefined && v.slug !== before.slug) {
    if (!validCampaignSlug(v.slug)) return bad('Đường dẫn chỉ gồm chữ thường không dấu, số và dấu gạch ngang (3–80 ký tự).');
    // Đổi đường dẫn trang đã từng chạy làm hỏng link quảng cáo → chỉ người có quyền xuất bản
    if (before.publishedAt && !userCan(user, 'content.publish')) return bad('Chiến dịch đã xuất bản: chỉ người có quyền xuất bản đổi được đường dẫn.', 403);
    p.slug = v.slug;
  }
  for (const [k, max] of [['category', 80], ['owner', 150]] as const) {
    if (v[k] === undefined) continue;
    if (typeof v[k] !== 'string') return bad('Dữ liệu không hợp lệ.');
    p[k] = (v[k] as string).trim().slice(0, max);
    if (k === 'category' && p.category && !(CAMPAIGN_CATEGORIES as readonly string[]).includes(p.category)) return bad('Danh mục không có trong danh sách.');
  }
  const starts = time(v.startsAt), ends = time(v.endsAt);
  if (starts === false || ends === false) return bad('Ngày bắt đầu / kết thúc không hợp lệ.');
  if (starts !== undefined) p.startsAt = starts;
  if (ends !== undefined) p.endsAt = ends;
  const s = starts !== undefined ? starts : before.startsAt, e = ends !== undefined ? ends : before.endsAt;
  if (s && e && e < s) return bad('Ngày kết thúc phải sau ngày bắt đầu.');

  let r;
  try { r = await updateMeta(id, p, user.name); } catch (err) { if (isDup(err)) r = 'slug' as const; else throw err; }
  if (r === 'slug') return bad('Đường dẫn đã được dùng', 409);
  if (!r) return bad('Không tìm thấy chiến dịch.', 404);
  const changed = Object.keys(p);
  if (changed.length) await logAction(actorOf(user), p.slug ? 'doi-duong-dan-chien-dich' : 'sua-thong-tin-chien-dich', r.slug, p.slug ? `${before.slug} → ${r.slug}` : `${r.name}: ${changed.join(', ')}`);
  return NextResponse.json({ campaign: r }, { headers: noStore });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const user = await requireAny(req, ['content.publish']);
  if (user instanceof Response) return user;
  const { id } = await params;
  const c = okId(id) ? await getCampaign(id) : null;
  if (!c) return bad('Không tìm thấy chiến dịch.', 404);
  const r = await deleteCampaign(id);
  if (r === 'published') return bad('Chiến dịch đã từng xuất bản nên không xoá được (giữ lịch sử). Hãy dùng Lưu trữ.', 409);
  if (!r) return bad('Không tìm thấy chiến dịch.', 404);
  await logAction(actorOf(user), 'xoa-chien-dich', c.slug, c.name);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
