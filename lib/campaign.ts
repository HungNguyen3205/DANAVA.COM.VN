/**
 * DANAVA CAMPAIGN PLATFORM — dữ liệu một chiến dịch (dùng chung máy chủ + trình duyệt, không import gì của máy chủ).
 *
 * Một chiến dịch = trang /campaign/{slug}/ dựng bằng khối của trình dựng /lp/ (lib/page-blocks.ts) + theme riêng + SEO riêng
 * + (tuỳ chọn) một webinar đã có trong phân hệ Webinar (dùng chung buổi, số suất, người đăng ký — không có bảng đăng ký riêng).
 * Bản nháp (draft) và bản đang chạy (published) lưu tách nhau (lib/campaign-db.ts): sửa nháp không đổi trang đang chạy quảng cáo.
 * Toàn bộ là dữ liệu có cấu trúc đã kiểm tra: không HTML, CSS hay JavaScript tuỳ ý.
 */
import { okImage, okLink, validPageBlock, type PageBlock } from './page-blocks.ts';

/* ------------------------------------------------------------ Theme riêng của chiến dịch */
export const CAMPAIGN_FONTS = {
  bvp: { label: 'Be Vietnam Pro (chữ thương hiệu DANAVA)', css: 'var(--font-bvp), "Be Vietnam Pro", system-ui, sans-serif' },
  display: { label: 'Bricolage Grotesque (tiêu đề chiến dịch)', css: 'var(--font-cp-display), var(--font-bvp), system-ui, sans-serif' },
  system: { label: 'Chữ hệ thống', css: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' }
} as const;
export type CampaignFont = keyof typeof CAMPAIGN_FONTS;

export type CampaignTheme = {
  primary: string;    // màu chính (nút phụ, tiêu đề nền sáng)
  accent: string;     // màu nhấn (nút chính, dòng nhấn)
  secondary: string;  // màu phụ (dấu tích, đường nối)
  dark: string;       // nền tối (hero, quà tặng, form)
  surface: string;    // nền trang
  heading: string;    // màu tiêu đề trên nền sáng
  text: string;       // màu chữ nội dung
  headingFont: CampaignFont;
  bodyFont: CampaignFont;
  headingWeight: 600 | 700 | 800;
  /** Hệ số cỡ tiêu đề (%) */
  headingScale: number;
  radius: number;     // bo góc (px)
  container: number;  // độ rộng khung nội dung (px)
  spacing: number;    // khoảng cách giữa các khối (px)
  button: 'pill' | 'rounded' | 'square';
};

export const DEFAULT_THEME: CampaignTheme = {
  primary: '#13244f', accent: '#f26b1d', secondary: '#0d9488', dark: '#08172d', surface: '#f6f3ee', heading: '#0b1b3a', text: '#2d3654',
  headingFont: 'bvp', bodyFont: 'bvp', headingWeight: 800, headingScale: 100, radius: 24, container: 1200, spacing: 112, button: 'pill'
};

export const THEME_LIMITS = { headingScale: [80, 130], radius: [0, 40], container: [960, 1440], spacing: [56, 176] } as const;
export const THEME_STEP = { headingScale: 5, radius: 2, container: 40, spacing: 8 } as const;
export const THEME_COLORS: { key: keyof CampaignTheme; label: string }[] = [
  { key: 'primary', label: 'Màu chính' }, { key: 'accent', label: 'Màu nhấn (nút chính)' }, { key: 'secondary', label: 'Màu phụ' },
  { key: 'dark', label: 'Nền tối' }, { key: 'surface', label: 'Nền trang' }, { key: 'heading', label: 'Màu tiêu đề' }, { key: 'text', label: 'Màu chữ' }
];
const HEX = /^#[0-9a-f]{6}$/i;

/** Biến CSS của theme: chỉ đặt trong phạm vi trang chiến dịch (.cp), không đổi theme website chính. */
export function themeVars(t: CampaignTheme): Record<string, string> {
  return {
    '--cp-primary': t.primary, '--cp-accent': t.accent, '--cp-secondary': t.secondary, '--cp-dark': t.dark, '--cp-surface': t.surface,
    '--cp-heading': t.heading, '--cp-text': t.text, '--cp-hfont': CAMPAIGN_FONTS[t.headingFont].css, '--cp-bfont': CAMPAIGN_FONTS[t.bodyFont].css,
    '--cp-hweight': String(t.headingWeight), '--cp-hscale': String(t.headingScale / 100), '--cp-radius': `${t.radius}px`, '--cp-container': `${t.container}px`,
    '--cp-space': `${t.spacing}px`, '--cp-btn-radius': t.button === 'pill' ? '999px' : t.button === 'rounded' ? '12px' : '2px'
  };
}

/* ------------------------------------------------------------ Tài liệu chiến dịch (phần có bản nháp / bản xuất bản) */
export type CampaignSeo = { title: string; description: string; image: string; canonical: string; noindex: boolean };
export type CampaignDoc = {
  blocks: PageBlock[];
  theme: CampaignTheme;
  seo: CampaignSeo;
  /** Webinar dùng chung (Webinar & Workshop): lịch buổi, số suất, form đăng ký. '' = không gắn webinar. */
  webinarId: string;
  /** Nút đăng ký dính đáy màn hình trên điện thoại ('' = tắt) */
  sticky: { label: string; href: string };
};

export const BLANK_SEO: CampaignSeo = { title: '', description: '', image: '', canonical: '', noindex: false };
export const blankDoc = (blocks: PageBlock[] = []): CampaignDoc => ({ blocks, theme: { ...DEFAULT_THEME }, seo: { ...BLANK_SEO }, webinarId: '', sticky: { label: '', href: '#dang-ky' } });

export const CAMPAIGN_LIMITS = { blocks: 40, docBytes: 400_000 } as const;

const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (v: unknown, [lo, hi]: readonly [number, number], step: number, fb: number) => {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fb;
  return Math.min(hi, Math.max(lo, Math.round(n / step) * step));
};

export function cleanTheme(v: unknown): CampaignTheme | string {
  if (!obj(v)) return 'Theme không hợp lệ.';
  const t = { ...DEFAULT_THEME };
  for (const { key } of THEME_COLORS) {
    const c = v[key];
    if (c === undefined) continue;
    if (typeof c !== 'string' || !HEX.test(c)) return 'Màu phải ở dạng #RRGGBB.';
    (t as Record<string, unknown>)[key] = c.toLowerCase();
  }
  for (const k of ['headingFont', 'bodyFont'] as const) if (v[k] !== undefined) {
    if (typeof v[k] !== 'string' || !Object.hasOwn(CAMPAIGN_FONTS, v[k] as string)) return 'Font không có trong danh sách.';
    t[k] = v[k] as CampaignFont;
  }
  if (v.headingWeight !== undefined) {
    if (![600, 700, 800].includes(v.headingWeight as number)) return 'Độ đậm tiêu đề không hợp lệ.';
    t.headingWeight = v.headingWeight as 600 | 700 | 800;
  }
  if (v.button !== undefined) {
    if (!['pill', 'rounded', 'square'].includes(v.button as string)) return 'Kiểu nút không hợp lệ.';
    t.button = v.button as CampaignTheme['button'];
  }
  for (const k of ['headingScale', 'radius', 'container', 'spacing'] as const) t[k] = num(v[k], THEME_LIMITS[k], THEME_STEP[k], DEFAULT_THEME[k]);
  return t;
}

/** Canonical: trống, đường dẫn trong website hoặc https://… */
const okCanonical = (v: string) => v === '' || (okLink(v) && !v.startsWith('#'));

/** Kiểm tra toàn bộ tài liệu trước khi lưu (máy chủ). Trả lỗi đọc được nếu sai. */
export function cleanCampaignDoc(v: unknown): CampaignDoc | string {
  if (!obj(v)) return 'Dữ liệu chiến dịch không hợp lệ.';
  if (!Array.isArray(v.blocks)) return 'Thiếu danh sách khối.';
  if (v.blocks.length > CAMPAIGN_LIMITS.blocks) return `Tối đa ${CAMPAIGN_LIMITS.blocks} khối mỗi trang.`;
  const ids = new Set<string>();
  for (const [i, b] of v.blocks.entries()) {
    if (!validPageBlock(b)) return `Khối thứ ${i + 1} có dữ liệu không hợp lệ (chữ quá dài, đường dẫn hoặc ảnh sai).`;
    if (ids.has(b.id)) return 'Có hai khối trùng mã.';
    ids.add(b.id);
  }
  const theme = cleanTheme(v.theme ?? {});
  if (typeof theme === 'string') return theme;
  const s = obj(v.seo) ? v.seo : {};
  const seo: CampaignSeo = { title: str(s.title, 120), description: str(s.description, 300), image: str(s.image, 300), canonical: str(s.canonical, 300), noindex: s.noindex === true };
  if (!okImage(seo.image)) return 'Ảnh chia sẻ (SEO) phải chọn từ thư viện ảnh.';
  if (!okCanonical(seo.canonical)) return 'Canonical phải là đường dẫn trong website hoặc https://…';
  const webinarId = str(v.webinarId, 40);
  if (webinarId && !/^[a-z0-9_-]{6,40}$/i.test(webinarId)) return 'Webinar gắn với chiến dịch không hợp lệ.';
  const st = obj(v.sticky) ? v.sticky : {};
  const sticky = { label: str(st.label, 40), href: str(st.href, 300) || '#dang-ky' };
  if (!okLink(sticky.href)) return 'Đường dẫn nút dính đáy không hợp lệ.';
  const doc: CampaignDoc = { blocks: v.blocks as PageBlock[], theme, seo, webinarId, sticky };
  if (JSON.stringify(doc).length > CAMPAIGN_LIMITS.docBytes) return 'Trang quá lớn: bớt khối hoặc rút gọn nội dung.';
  return doc;
}

/* ------------------------------------------------------------ Trạng thái, đường dẫn */
export const CAMPAIGN_STATUS = {
  draft: { label: 'Bản nháp', tone: 'neutral' },
  scheduled: { label: 'Đã lên lịch', tone: 'info' },
  active: { label: 'Đang chạy', tone: 'success' },
  paused: { label: 'Tạm dừng', tone: 'warning' },
  archived: { label: 'Lưu trữ', tone: 'neutral' }
} as const;
export type CampaignStatus = keyof typeof CAMPAIGN_STATUS;

export const CAMPAIGN_CATEGORIES = ['Webinar', 'Workshop', 'Ra mắt sản phẩm', 'DANAVA Studio', 'Digital Marketing', 'Website & Landing Page', 'Setup Gym', 'AI & Automation', 'Sự kiện', 'Thu thập khách hàng', 'Khác'] as const;

/** Slug: chữ thường không dấu, số, gạch nối (3–80 ký tự) */
export const validCampaignSlug = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) && v.length >= 3 && v.length <= 80;
export function slugifyCampaign(v: string) {
  return v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}

export type CampaignMeta = {
  id: string; slug: string; name: string; category: string; owner: string; status: CampaignStatus;
  startsAt: number | null; endsAt: number | null; publishAt: number | null;
  version: number; publishedVersion: number | null; publishedAt: number | null; publishedBy: string;
  createdAt: number; createdBy: string; updatedAt: number; updatedBy: string;
};
export type Campaign = CampaignMeta & { draft: CampaignDoc; published: CampaignDoc | null };

/** Khách thấy bản xuất bản khi: đang chạy, hoặc đã tới giờ hẹn xuất bản. Tạm dừng → trang báo tạm dừng; lưu trữ / nháp → không có. */
export function publicState(c: Pick<CampaignMeta, 'status' | 'publishAt'> & { published: unknown }, now = Date.now()): 'live' | 'paused' | 'hidden' {
  if (!c.published) return 'hidden';
  if (c.status === 'active') return 'live';
  if (c.status === 'scheduled') return c.publishAt && c.publishAt <= now ? 'live' : 'hidden';
  if (c.status === 'paused') return 'paused';
  return 'hidden';
}

/** Bản nháp đã khác bản đang chạy (sửa sau lần xuất bản gần nhất) */
export const hasUnpublished = (c: Pick<CampaignMeta, 'version' | 'publishedVersion'>) => c.publishedVersion === null || c.version !== c.publishedVersion;
