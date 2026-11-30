/**
 * Phân loại nguồn khách cho báo cáo "Nguồn truy cập" (admin → Báo cáo).
 *  - Link giới thiệu có mã: ?utm_source=… / ?ref=… / ?src=… → "Giới thiệu: <mã>" (tên mạng xã hội quen thuộc thì gom về tên đó).
 *  - Mã nhận diện quảng cáo trong link: fbclid → Facebook, gclid → Google Ads, ttclid → TikTok, zarsrc → Zalo.
 *  - Còn lại theo trang trước đó (referrer): tên miền → tên dễ đọc (m.facebook.com → Facebook, google.com.vn → Google…).
 *  - Không có gì / từ chính website → "Trực tiếp".
 * Dùng cả khi ghi (app/api/analytics) lẫn khi đọc báo cáo (dữ liệu cũ lưu tên miền thô vẫn được gom đúng).
 */

const KNOWN: [RegExp, string][] = [
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, 'Facebook'],
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)(zalo\.me|zalo\.vn|zaloapp\.com)$/, 'Zalo'],
  [/(^|\.)(tiktok\.com)$/, 'TikTok'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'LinkedIn'],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, 'X (Twitter)'],
  [/(^|\.)(googleadservices\.com|doubleclick\.net)$/, 'Google Ads'],
  [/(^|\.)google\.[a-z.]+$/, 'Google'],
  [/(^|\.)bing\.com$/, 'Bing'],
  [/(^|\.)coccoc\.com$/, 'Cốc Cốc'],
  [/(^|\.)(chatgpt\.com|openai\.com)$/, 'ChatGPT'],
  [/(^|\.)danava\.vn$/, 'danava.vn']
];
/** Mã nguồn hay gặp trong link (utm_source) → tên thống nhất với nguồn theo tên miền */
const ALIAS: Record<string, string> = {
  facebook: 'Facebook', fb: 'Facebook', messenger: 'Facebook', instagram: 'Instagram', ig: 'Instagram', zalo: 'Zalo', tiktok: 'TikTok',
  youtube: 'YouTube', google: 'Google', 'google-ads': 'Google Ads', googleads: 'Google Ads', linkedin: 'LinkedIn', email: 'Email', newsletter: 'Email'
};

export const DIRECT = 'Trực tiếp';
export const REFERRAL_PREFIX = 'Giới thiệu: ';

/** Tên miền → tên nguồn dễ đọc (không khớp danh sách → giữ tên miền, bỏ "www.") */
export function labelOfHost(host: string): string {
  const h = host.toLowerCase().replace(/^www\./, '');
  if (!h) return DIRECT;
  for (const [re, name] of KNOWN) if (re.test(h)) return name;
  return h.slice(0, 120);
}

/** Mã trong link (đã làm sạch) → tên nguồn */
export function labelOfCampaign(code: string): string {
  const c = code.toLowerCase();
  return ALIAS[c] || REFERRAL_PREFIX + c;
}

/** Làm sạch mã nguồn trong link: chữ, số, . _ - (tối đa 60 ký tự) */
export const cleanCampaign = (v: unknown): string => (typeof v === 'string' && /^[\p{L}\p{N}._-]{1,60}$/u.test(v.trim()) ? v.trim().toLowerCase() : '');

/** Nguồn của một lượt xem khi ghi: mã trong link (ưu tiên) → referrer → trực tiếp */
export function classifySource(campaign: string, referrer: string, ownHost: string): string {
  if (campaign) return labelOfCampaign(campaign);
  if (!referrer) return DIRECT;
  let host = '';
  try { host = new URL(referrer).hostname; } catch { return DIRECT; }
  const own = ownHost.toLowerCase().replace(/^www\./, '').split(':')[0];
  if (!host || host.replace(/^www\./, '') === own || host === 'localhost') return DIRECT;
  return labelOfHost(host);
}

/** Chuẩn hóa giá trị đã lưu (bản cũ lưu tên miền thô) để gom báo cáo */
export function normalizeStored(source: string): string {
  if (!source || source === DIRECT) return DIRECT;
  if (source.startsWith(REFERRAL_PREFIX) || !source.includes('.') || /\s/.test(source)) return source;
  return labelOfHost(source);
}
