/**
 * HỢP ĐỒNG CHUNG giữa các phần của DANAVA Campaign Platform (Phase 2/3).
 * Các nhóm làm song song dựa vào đây — đổi gì ở đây phải báo các phần còn lại.
 *
 * Luồng hiển thị (một component cho cả trang thật và xem trước):
 *   app/(site)/campaign/[slug]/page.tsx
 *     → <CampaignShell theme sticky preview campaignSlug>        (components/site/campaign/CampaignShell.tsx)
 *         <LandingBlocks blocks data slug ctx={CampaignCtx} />    (components/site/LandingBlocks.tsx)
 *     LandingBlocks: khối thuộc BLOCKS cũ → render như cũ; khối chiến dịch → renderCampaignBlock(b, ctx)
 *     (components/site/campaign/CampaignBlock.tsx) → gọi renderBlockA / renderBlockB.
 *   Khung bọc <section> (data-block-id, style, anim, ẩn theo thiết bị, ảnh nền, anchor) do LandingBlocks.styleOf làm cho MỌI khối.
 *
 * Xem trước trong admin: components/site/LandingPreview.tsx nhận postMessage PreviewRender (bên dưới) và render
 *   <CampaignShell theme={msg.theme} …><LandingBlocks … ctx={msg.ctx} showHidden /></CampaignShell> khi msg.theme có mặt.
 */
import type { ReactNode } from 'react';
import type { CampaignTheme } from '@/lib/campaign';
import type { PageBlock } from '@/lib/page-blocks';
import type { PublicSession } from '@/lib/webinar-view';

/** Ngữ cảnh chiến dịch truyền xuống từng khối */
export type CampaignCtx = {
  /** slug chiến dịch, ví dụ 'from-operation-to-growth' — ghi vào utm.campaign khi đăng ký */
  campaign: string;
  /** webinar gắn với chiến dịch (null = chưa gắn hoặc webinar tắt → khối register hiện form thu khách thường /api/landing… — xem LandingForm) */
  webinar: { id: string; slug: string; title: string; format?: string } | null;
  /** các buổi công khai sắp tới (đọc từ DB, đã có số suất còn lại) */
  sessions: PublicSession[];
  /** true khi đang trong khung xem trước của trình chỉnh sửa hoặc ?ban-nhap=1: không gửi analytics, form không gửi thật */
  preview: boolean;
};

/** Mỗi file khối trả ReactNode cho type mình phụ trách, undefined cho type khác */
export type BlockRenderer = (b: PageBlock, ctx: CampaignCtx | undefined) => ReactNode | undefined;

/**
 * Lớp CSS dùng chung (định nghĩa trong app/(site)/site-campaign.css — phần Shell):
 *   .cp            gốc trang chiến dịch, mang biến --cp-* từ themeVars()
 *   .cp-kicker     nhãn nhỏ viết hoa phía trên tiêu đề
 *   .cp-h1 .cp-h2  tiêu đề (font --cp-hfont, weight --cp-hweight, scale --cp-hscale)
 *   .cp-accent     chữ nhấn màu --cp-accent
 *   .cp-lead       câu dẫn
 *   .cp-head       cụm kicker+h2+lead đầu mỗi khối (căn giữa khi khối align=center)
 *   .cp-actions    hàng nút
 *   .cp-btn .cp-btn--primary .cp-btn--ghost   nút bo theo --cp-btn-radius
 *   .cp-card       thẻ nền trắng bo --cp-radius
 * Biến theme (lib/campaign.ts themeVars): --cp-primary --cp-accent --cp-secondary --cp-dark --cp-surface --cp-heading --cp-text
 *   --cp-hfont --cp-bfont --cp-hweight --cp-hscale (số, nhân với cỡ chữ tiêu đề) --cp-radius --cp-container --cp-space --cp-btn-radius
 * Mỗi nhóm khối có CSS riêng: site-campaign-a.css (nhóm A), site-campaign-b.css (nhóm B); tiền tố lớp: .cpa-*, .cpb-*.
 * Hiệu ứng xuất hiện: section có data-anim="fade|up|left|right|scale" → CampaignReveal thêm lớp .is-in khi vào màn hình.
 */

/** Tin nhắn trình chỉnh sửa → khung xem trước */
export type PreviewRender = {
  type: 'danava-lp:render';
  blocks: PageBlock[];
  services: unknown[];
  slug: string;
  selected: string;
  /** chỉ có với chiến dịch */
  theme?: CampaignTheme;
  ctx?: CampaignCtx;
  sticky?: { label: string; href: string };
};

/**
 * API quản trị (app/api/admin/campaigns/…) — JSON, cần CSRF như các API admin khác (lib/webinar-admin.ts):
 *  GET    /api/admin/campaigns                     → { campaigns: CampaignListItem[], templates: {id,name,desc}[], webinars: {id,slug,title,status}[] }
 *                                                     (lần đầu: tự tạo NHÁP FIRST_CAMPAIGN nếu chưa có — không xuất bản)
 *  POST   /api/admin/campaigns {action:'create', name, slug?, category, template} → { campaign }
 *  POST   /api/admin/campaigns {action:'duplicate', id}                        → { campaign }
 *  GET    /api/admin/campaigns/[id]                → { campaign: Campaign, sessions: PublicSession[], webinar: CampaignCtx['webinar'] }
 *  PUT    /api/admin/campaigns/[id] {doc, base}    → { campaign } | 409 { error, campaign }   (lưu nháp; content.draft)
 *  PATCH  /api/admin/campaigns/[id] {name?, slug?, category?, owner?, startsAt?, endsAt?} → { campaign } (đổi slug khi đã xuất bản: content.publish)
 *  DELETE /api/admin/campaigns/[id]                → { ok } (chỉ chiến dịch chưa từng xuất bản; content.publish)
 *  POST   /api/admin/campaigns/[id]/actions {action:'publish', at?, note?} | {action:'pause'|'resume'|'archive'|'unarchive'}
 *                                                  | {action:'rollback', revisionId, publish:boolean}  → { campaign }  (content.publish)
 *  GET    /api/admin/campaigns/[id]/revisions      → { revisions: Revision[] }
 */
export const CAMPAIGN_API = '/api/admin/campaigns';
