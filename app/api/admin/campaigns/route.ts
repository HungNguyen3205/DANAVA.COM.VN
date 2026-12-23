import { NextResponse } from 'next/server';
import { actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { CAMPAIGN_CATEGORIES, slugifyCampaign, validCampaignSlug } from '@/lib/campaign';
import { createCampaign, duplicateCampaign, listCampaigns } from '@/lib/campaign-db';
import { ensureFirstCampaign, ensureSpeakerCampaign } from '@/lib/campaign-seed';
import { CAMPAIGN_TEMPLATES, templateById } from '@/lib/campaign-templates';
import { listWebinars } from '@/lib/webinar-db';
import { bad, noStore, readJson, requireAny } from '@/lib/webinar-admin';

/**
 * Quản trị → DANAVA CAMPAIGN → Chiến dịch (hợp đồng API: components/site/campaign/contract.ts).
 * GET                                                   → { campaigns, templates, webinars } (lần đầu tạo NHÁP chiến dịch mẫu)
 * POST { action:'create', name, slug?, category, template } → { campaign }
 * POST { action:'duplicate', id }                        → { campaign }
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const isDup = (e: unknown) => /duplicate|unique|ER_DUP_ENTRY|constraint failed/i.test(e instanceof Error ? e.message : String(e));

export async function GET(req: Request) {
  const user = await requireAny(req, ['content.read']);
  if (user instanceof Response) return user;
  try { await ensureFirstCampaign(); await ensureSpeakerCampaign(); } catch (e) { console.error('[campaign] tạo chiến dịch mẫu lỗi', e); }
  const webinars = await listWebinars({ all: true }).catch(() => []);
  return NextResponse.json({
    campaigns: await listCampaigns(),
    templates: CAMPAIGN_TEMPLATES.map(t => ({ id: t.id, name: t.label, desc: t.desc, category: t.category })),
    webinars: webinars.map(w => ({ id: w.id, slug: w.slug, title: w.content.title, status: w.status }))
  }, { headers: noStore });
}

export async function POST(req: Request) {
  const user = await requireAny(req, ['content.draft']);
  if (user instanceof Response) return user;
  const v = await readJson(req, 5_000);
  if (!v) return bad('Không đọc được dữ liệu gửi lên.');

  if (v.action === 'duplicate') {
    if (typeof v.id !== 'string' || !/^[a-z0-9_]{1,40}$/i.test(v.id)) return bad('Thiếu mã chiến dịch.');
    const c = await duplicateCampaign(v.id, user.name);
    if (!c) return bad('Không tìm thấy chiến dịch.', 404);
    await logAction(actorOf(user), 'nhan-ban-chien-dich', c.slug, c.name);
    return NextResponse.json({ campaign: c }, { headers: noStore });
  }

  if (v.action === 'create') {
    const name = typeof v.name === 'string' ? v.name.trim().slice(0, 200) : '';
    if (name.length < 3) return bad('Nhập tên chiến dịch (ít nhất 3 ký tự).');
    const category = typeof v.category === 'string' ? v.category.trim().slice(0, 80) : '';
    if (category && !(CAMPAIGN_CATEGORIES as readonly string[]).includes(category)) return bad('Danh mục không có trong danh sách.');
    const tpl = templateById(typeof v.template === 'string' ? v.template : 'trong');
    if (!tpl) return bad('Mẫu chiến dịch không tồn tại.');
    const wanted = typeof v.slug === 'string' ? v.slug.trim() : '';
    if (wanted && !validCampaignSlug(wanted)) return bad('Đường dẫn chỉ gồm chữ thường không dấu, số và dấu gạch ngang (3–80 ký tự).');
    const base = wanted || slugifyCampaign(name);
    const root = validCampaignSlug(base) ? base : `chien-dich-${Date.now().toString(36)}`;
    // Slug người dùng tự nhập phải đúng như nhập; slug tự sinh thì thêm -2, -3… khi trùng
    for (let i = 1; i < (wanted ? 2 : 30); i++) {
      const slug = i > 1 ? `${root.slice(0, 75).replace(/-+$/, '')}-${i}` : root;
      let c;
      try { c = await createCampaign({ name, slug, category: category || tpl.category, owner: '', doc: tpl.doc() }, user.name); }
      catch (e) { if (isDup(e)) continue; throw e; }
      if (c === 'slug') continue;
      await logAction(actorOf(user), 'tao-chien-dich', c.slug, `${name} (mẫu ${tpl.label})`);
      return NextResponse.json({ campaign: c }, { headers: noStore });
    }
    return bad('Đường dẫn đã được dùng', 409);
  }
  return bad('Thao tác không hợp lệ.');
}
