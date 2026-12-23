/**
 * Khung trang chiến dịch: phạm vi .cp mang biến theme (--cp-*), chữ tiêu đề riêng, nút đăng ký dính đáy trên điện thoại,
 * hiệu ứng xuất hiện khi cuộn. Dùng chung cho trang thật /campaign/{slug}/ và khung xem trước của trình chỉnh sửa.
 */
import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import { themeVars, type CampaignTheme } from '@/lib/campaign';
import { campaignDisplayFont } from '@/lib/campaign-font';
import { okLink } from '@/lib/page-blocks';
import { CampaignReveal } from './CampaignReveal';
import '@/app/(site)/site-campaign.css';

export type CampaignShellProps = { theme: CampaignTheme; sticky?: { label: string; href: string }; preview: boolean; campaign: string; children: ReactNode };

function StickyCta({ label, href }: { label: string; href: string }) {
  const target = href && okLink(href) ? href : '#dang-ky';
  const inner = <><span>{label}</span><span className="cp-sticky__arrow" aria-hidden="true">→</span></>;
  return (
    <div className="cp-sticky">
      {target.startsWith('/')
        ? <Link className="cp-btn cp-btn--primary cp-sticky__btn" href={target}>{inner}</Link>
        : <a className="cp-btn cp-btn--primary cp-sticky__btn" href={target} {...(target.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})}>{inner}</a>}
    </div>
  );
}

export function CampaignShell({ theme, sticky, preview, campaign, children }: CampaignShellProps) {
  const label = sticky?.label.trim() || '';
  return (
    <div
      className={`cp ${campaignDisplayFont.variable}${label ? ' cp--has-sticky' : ''}${preview ? ' cp--preview' : ''}`}
      style={themeVars(theme) as CSSProperties}
      data-campaign={campaign}
    >
      {children}
      {label && <StickyCta label={label} href={sticky?.href || ''} />}
      <CampaignReveal />
    </div>
  );
}
