'use client';
/** Trình thiết kế trang chiến dịch (khối + theme + xem trước) — KHUNG, nhóm Editor sẽ viết. */
import type { Service } from '@/lib/content';
import type { CampaignDoc } from '@/lib/campaign';
import type { CampaignCtx } from '@/components/site/campaign/contract';

export type CampaignDesignerProps = { doc: CampaignDoc; onChange: (doc: CampaignDoc) => void; campaign: string; ctx: CampaignCtx; services: Service[] };

export default function CampaignDesigner(_: CampaignDesignerProps) {
  return <p>Đang dựng trình thiết kế…</p>;
}
