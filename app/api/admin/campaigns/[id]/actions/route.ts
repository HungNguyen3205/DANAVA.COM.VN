import { NextResponse } from 'next/server';
import { actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { CAMPAIGN_STATUS } from '@/lib/campaign';
import { getCampaign, getRevisionDoc, publishCampaign, rollbackCampaign, setCampaignStatus } from '@/lib/campaign-db';
import { bad, noStore, readJson, requireAny } from '@/lib/webinar-admin';

/**
 * Thao tác vòng đời chiến dịch (quyền xuất bản):
 * POST { action:'publish', at?, note? }               → xuất bản bản nháp (at ở tương lai = hẹn giờ)
 * POST { action:'pause'|'resume'|'archive'|'unarchive' }
 * POST { action:'rollback', revisionId, publish }     → chép phiên bản cũ vào nháp (publish = xuất bản luôn)
 * → { campaign }
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };
const STATUS_ACTIONS = ['pause', 'resume', 'archive', 'unarchive'] as const;
type StatusAction = (typeof STATUS_ACTIONS)[number];
const LOG: Record<StatusAction, string> = { pause: 'tam-dung-chien-dich', resume: 'chay-lai-chien-dich', archive: 'luu-tru-chien-dich', unarchive: 'bo-luu-tru-chien-dich' };
const YEAR = 366 * 86_400_000;

export async function POST(req: Request, { params }: Ctx) {
  const user = await requireAny(req, ['content.publish']);
  if (user instanceof Response) return user;
  const { id } = await params;
  const before = /^[a-z0-9_]{1,40}$/i.test(id) ? await getCampaign(id) : null;
  if (!before) return bad('Không tìm thấy chiến dịch.', 404);
  const v = await readJson(req, 2_000);
  if (!v) return bad('Không đọc được dữ liệu gửi lên.');
  const actor = actorOf(user), now = Date.now();

  if (v.action === 'publish') {
    if (!before.draft.blocks.length) return bad('Trang chưa có khối nào để xuất bản.');
    let at: number | null = null;
    if (v.at !== undefined && v.at !== null && v.at !== 0) {
      if (typeof v.at !== 'number' || !Number.isFinite(v.at)) return bad('Giờ hẹn xuất bản không hợp lệ.');
      if (v.at > now + YEAR) return bad('Giờ hẹn xuất bản quá xa (tối đa 1 năm).');
      at = v.at > now ? Math.floor(v.at) : null;   // giờ đã qua → xuất bản ngay
    }
    const note = typeof v.note === 'string' ? v.note.trim().slice(0, 300) : '';
    const c = await publishCampaign(id, user.name, { at, note });
    if (!c) return bad('Không tìm thấy chiến dịch.', 404);
    await logAction(actor, at ? 'hen-gio-chien-dich' : 'xuat-ban-chien-dich', c.slug, `${c.name} · phiên bản ${c.version}${at ? ` · ${new Date(at).toISOString()}` : ''}${note ? ` · ${note}` : ''}`);
    return NextResponse.json({ campaign: c }, { headers: noStore });
  }

  if (typeof v.action === 'string' && (STATUS_ACTIONS as readonly string[]).includes(v.action)) {
    const action = v.action as StatusAction;
    const c = await setCampaignStatus(id, action, user.name);
    if (c === 'unpublished') return bad('Chiến dịch chưa xuất bản lần nào.', 409);
    if (!c) return bad('Không tìm thấy chiến dịch.', 404);
    await logAction(actor, LOG[action], c.slug, `${c.name}: ${CAMPAIGN_STATUS[before.status].label} → ${CAMPAIGN_STATUS[c.status].label}`);
    return NextResponse.json({ campaign: c }, { headers: noStore });
  }

  if (v.action === 'rollback') {
    if (typeof v.revisionId !== 'string' || !/^[a-z0-9_]{1,40}$/i.test(v.revisionId)) return bad('Thiếu phiên bản cần khôi phục.');
    if (!(await getRevisionDoc(id, v.revisionId))) return bad('Không tìm thấy phiên bản này.', 404);
    const publish = v.publish === true;
    const c = await rollbackCampaign(id, v.revisionId, user.name, publish);
    if (!c) return NextResponse.json({ error: 'Không khôi phục được (có người vừa lưu). Tải lại rồi thử lại.', campaign: await getCampaign(id) }, { status: 409, headers: noStore });
    await logAction(actor, publish ? 'khoi-phuc-xuat-ban-chien-dich' : 'khoi-phuc-chien-dich', c.slug, `${c.name} · từ bản ${v.revisionId}`);
    return NextResponse.json({ campaign: c }, { headers: noStore });
  }

  return bad('Thao tác không hợp lệ.');
}
