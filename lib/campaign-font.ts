import { Bricolage_Grotesque } from 'next/font/google';

/*
 * Chữ tiêu đề chiến dịch (theme.headingFont = 'display'): Bricolage Grotesque, có subset tiếng Việt.
 * next/font tải lúc build và tự phục vụ (trình duyệt không gọi Google); chỉ nạp ở trang chiến dịch (CampaignShell).
 * Biến CSS --font-cp-display — xem CAMPAIGN_FONTS trong lib/campaign.ts.
 */
export const campaignDisplayFont = Bricolage_Grotesque({
  subsets: ['vietnamese', 'latin', 'latin-ext'],
  weight: ['600', '700', '800'],
  display: 'swap',
  variable: '--font-cp-display',
  preload: false
});
