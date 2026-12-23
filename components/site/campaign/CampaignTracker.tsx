'use client';
/**
 * Đo sự kiện trên trang chiến dịch (GA4 / Meta Pixel sẵn có, components/site/track.ts). Không gửi dữ liệu cá nhân:
 *  campaign_view (mở trang) · campaign_cta_click (nút tới form #dang-ky hoặc .cp-btn trong .cp, kèm id khối / sticky)
 * Xem trước (?ban-nhap=1, khung trình chỉnh sửa) không gửi gì.
 */
import { useEffect } from 'react';
import { trackEvent } from '../track';

export function CampaignTracker({ slug, preview }: { slug: string; preview: boolean }) {
  useEffect(() => {
    if (preview) return;
    trackEvent('campaign_view', { campaign: slug });
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.('a, button');
      if (!el) return;
      const cta = el.getAttribute('href') === '#dang-ky' || (el.classList.contains('cp-btn') && !!el.closest('.cp'));
      if (!cta) return;
      const block = el.closest('[data-block-id]')?.getAttribute('data-block-id') || (el.closest('.cp-sticky') ? 'sticky' : 'page');
      trackEvent('campaign_cta_click', { campaign: slug, location: block.slice(0, 60) });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [slug, preview]);
  return null;
}
