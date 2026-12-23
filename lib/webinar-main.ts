/**
 * Một webinar duy nhất: mọi lối vào webinar (/webinar/, /webinar/<slug>/, menu, popup trang chủ) dẫn về
 * landing page xoay quanh diễn giả Lê Tấn Thành (chiến dịch SPEAKER_CAMPAIGN) — CHỈ khi chiến dịch đó đang chạy.
 * Chưa xuất bản / tạm dừng / lưu trữ → các trang webinar cũ vẫn chạy như trước (không dẫn khách vào trang 404).
 * Trang cảm ơn /webinar/cam-on/ và dữ liệu đăng ký giữ nguyên (form trên landing ghi vào cùng webinar).
 */
import { publicState } from './campaign.ts';
import { getCampaignBySlug } from './campaign-db.ts';
import { SPEAKER_CAMPAIGN } from './campaign-templates.ts';

export const MAIN_WEBINAR_PATH = `/campaign/${SPEAKER_CAMPAIGN.slug}/`;

/** Đường dẫn landing webinar chính nếu đang chạy, ngược lại null. Lỗi database → null (giữ trang cũ). */
export async function mainWebinarLanding(now = Date.now()): Promise<string | null> {
  try {
    const c = await getCampaignBySlug(SPEAKER_CAMPAIGN.slug);
    return c && publicState(c, now) === 'live' ? MAIN_WEBINAR_PATH : null;
  } catch {
    return null;
  }
}
