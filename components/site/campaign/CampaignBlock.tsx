/**
 * Hiển thị một khối chiến dịch (khối không thuộc nhóm /lp/ cũ): nhóm A → nhóm B → ô giữ chỗ.
 * Khung <section> (style, anim, ẩn theo thiết bị, ảnh nền, anchor) do LandingBlocks bọc bên ngoài.
 */
import type { ReactNode } from 'react';
import { blockDef, type PageBlock } from '@/lib/page-blocks';
import type { CampaignCtx } from './contract';
import { renderBlockA } from './blocks-a';
import { renderBlockB } from './blocks-b';

export function renderCampaignBlock(b: PageBlock, ctx: CampaignCtx | undefined): ReactNode {
  const a = renderBlockA(b, ctx);
  if (a !== undefined) return a;
  const r = renderBlockB(b, ctx);
  if (r !== undefined) return r;
  const label = blockDef(b.type)?.label || b.type;
  return <div className="lpb-placeholder">Khối “{label}” chưa hiển thị được ở đây.</div>;
}
