/** Khung trang chiến dịch — KHUNG, nhóm Shell sẽ viết. */
import type { ReactNode } from 'react';
import type { CampaignTheme } from '@/lib/campaign';

export type CampaignShellProps = { theme: CampaignTheme; sticky?: { label: string; href: string }; preview: boolean; campaign: string; children: ReactNode };

export function CampaignShell({ children }: CampaignShellProps) {
  return <div className="cp">{children}</div>;
}
