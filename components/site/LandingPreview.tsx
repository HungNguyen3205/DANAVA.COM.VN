'use client';
/**
 * Khung xem trước của trình chỉnh sửa landing page (mở trong iframe của admin).
 * Nhận khối từ cửa sổ cha CÙNG NGUỒN qua postMessage, hiển thị bằng đúng component trang thật,
 * báo lại khối/trường được bấm. Không đọc dữ liệu từ máy chủ → không lộ gì khi mở trực tiếp.
 * Tin nhắn có theme (trang chiến dịch) → bọc trong CampaignShell và truyền ngữ cảnh chiến dịch cho khối.
 * Rê chuột vào khối → viền + thanh công cụ (kéo ⋮⋮ để đổi chỗ, lên/xuống, nhân bản, ẩn, xoá): PreviewBlockTools,
 * gửi 'danava-lp:reorder' / 'danava-lp:action' cho trình chỉnh sửa (giao thức: lib/preview-dnd.ts).
 */
import { useEffect, useState } from 'react';
import type { Service, SiteData } from '@/lib/content';
import { LandingBlocks } from './LandingBlocks';
import { CampaignShell } from './campaign/CampaignShell';
import type { PreviewRender } from './campaign/contract';
import { PreviewBlockTools } from '@/components/admin/editor-dnd/PreviewBlockTools';

type Render = PreviewRender & { services: Service[] };

export function LandingPreview() {
  const [state, setState] = useState<Render | null>(null);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== window.parent) return;
      if (e.data?.type === 'danava-lp:render') setState(e.data as Render);
      if (e.data?.type === 'danava-lp:scroll') {
        const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
        document.querySelector(`[data-block-id="${CSS.escape(String(e.data.id))}"]`)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' });
      }
    };
    addEventListener('message', onMessage);
    document.documentElement.dataset.lpPreview = '1';
    window.parent.postMessage({ type: 'danava-lp:ready' }, location.origin);

    // Ctrl+Z / Ctrl+Shift+Z khi con trỏ đang ở khung xem trước → báo trình chỉnh sửa hoàn tác / làm lại
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k !== 'z' && k !== 'y') return;
      e.preventDefault();
      window.parent.postMessage({ type: k === 'y' || e.shiftKey ? 'danava-lp:redo' : 'danava-lp:undo' }, location.origin);
    };
    document.addEventListener('keydown', onKey);

    // Bấm vào khối/trường → báo trình chỉnh sửa; không mở liên kết, không gửi form khi đang chỉnh
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const block = target.closest<HTMLElement>('[data-block-id]');
      // Ngoài khối (đầu trang, chân trang): không cho rời khung xem trước
      if (!block) { if (target.closest('a')) e.preventDefault(); return; }
      e.preventDefault();
      e.stopPropagation();
      const field = target.closest<HTMLElement>('[data-field]')?.dataset.field || '';
      window.parent.postMessage({ type: 'danava-lp:select', id: block.dataset.blockId, field }, location.origin);
    };
    const onSubmit = (e: Event) => e.preventDefault();
    document.addEventListener('click', onClick, true);
    document.addEventListener('submit', onSubmit, true);
    return () => {
      removeEventListener('message', onMessage);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('submit', onSubmit, true);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  if (!state) return <main className="lp-page lp-preview"><p className="lp-preview__wait">Đang chờ trình chỉnh sửa…</p></main>;
  return (
    <main className="lp-page lp-preview" data-selected={state.selected}>
      <style>{state.selected ? `[data-block-id="${state.selected.replace(/[^a-z0-9_-]/gi, '')}"]{outline:3px solid #f26b1d;outline-offset:-3px}` : ''}</style>
      {!state.blocks.length
        ? <p className="lp-preview__wait">Trang chưa có khối nào. Bấm “Thêm khối” để bắt đầu.</p>
        : state.theme
          ? (
            <CampaignShell theme={state.theme} sticky={state.sticky} preview campaign={state.ctx?.campaign || state.slug}>
              <LandingBlocks blocks={state.blocks} data={{ services: state.services } as SiteData} slug={state.slug} ctx={state.ctx && { ...state.ctx, preview: true }} showHidden />
            </CampaignShell>
          )
          : <LandingBlocks blocks={state.blocks} data={{ services: state.services } as SiteData} slug={state.slug} showHidden />}
      {state.blocks.length > 0 && <PreviewBlockTools blocks={state.blocks} selected={state.selected} />}
    </main>
  );
}
