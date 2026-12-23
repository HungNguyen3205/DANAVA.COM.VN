/**
 * Tạo chiến dịch đầu tiên FROM OPERATION TO GROWTH ở dạng NHÁP (một lần duy nhất).
 * Cờ campaign_settings 'seeded' giữ cho chiến dịch mẫu đã bị xoá không tự tạo lại. Không bao giờ xuất bản.
 */
import { campaignSetting, createCampaign, getCampaignBySlug, setCampaignSetting } from './campaign-db.ts';
import { FIRST_CAMPAIGN, SPEAKER_CAMPAIGN, templateById } from './campaign-templates.ts';
import { getWebinar } from './webinar-db.ts';

export const SEED_FLAG = 'seeded';
const BY = 'Hệ thống';

/** Trả về true nếu lần gọi này vừa tạo chiến dịch mẫu. */
export async function ensureFirstCampaign(): Promise<boolean> {
  if (await campaignSetting(SEED_FLAG)) return false;
  const tpl = templateById(FIRST_CAMPAIGN.template);
  if (!tpl) return false;
  let created = false;
  if (!(await getCampaignBySlug(FIRST_CAMPAIGN.slug))) {
    const w = await getWebinar(FIRST_CAMPAIGN.webinarSlug, { preview: true }).catch(() => null);
    const doc = { ...tpl.doc(), webinarId: w?.id || '' };
    try {
      created = (await createCampaign({ name: FIRST_CAMPAIGN.name, slug: FIRST_CAMPAIGN.slug, category: FIRST_CAMPAIGN.category, owner: '', doc }, BY)) !== 'slug';
    } catch { /* hai yêu cầu cùng lúc: bên kia đã tạo (slug UNIQUE) */ }
  }
  try { await setCampaignSetting(SEED_FLAG, '1', BY); } catch { /* bên kia vừa ghi cờ */ }
  return created;
}

/** Trang webinar xoay quanh diễn giả Lê Tấn Thành — NHÁP, tạo một lần (cờ riêng). */
export const SPEAKER_SEED_FLAG = 'seeded-speaker';
export async function ensureSpeakerCampaign(): Promise<boolean> {
  if (await campaignSetting(SPEAKER_SEED_FLAG)) return false;
  const tpl = templateById(SPEAKER_CAMPAIGN.template);
  if (!tpl) return false;
  let created = false;
  if (!(await getCampaignBySlug(SPEAKER_CAMPAIGN.slug))) {
    const w = await getWebinar(SPEAKER_CAMPAIGN.webinarSlug, { preview: true }).catch(() => null);
    const doc = { ...tpl.doc(), webinarId: w?.id || '' };
    try {
      created = (await createCampaign({ name: SPEAKER_CAMPAIGN.name, slug: SPEAKER_CAMPAIGN.slug, category: SPEAKER_CAMPAIGN.category, owner: '', doc }, BY)) !== 'slug';
    } catch { /* bên kia đã tạo */ }
  }
  try { await setCampaignSetting(SPEAKER_SEED_FLAG, '1', BY); } catch { /* bên kia vừa ghi cờ */ }
  return created;
}
