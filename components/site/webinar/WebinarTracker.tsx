'use client';
/**
 * Đo sự kiện trên trang một webinar (GA4 / Meta Pixel sẵn có, components/site/track.ts). Không gửi dữ liệu cá nhân.
 *  webinar_view (mở trang) · webinar_cta_click (nút tới form, kèm vị trí) · click_hotline · click_zalo · studio_demo_click
 * Đăng ký / lỗi / chọn buổi / bắt đầu điền form đo trong WebinarForm; thêm lịch đo ở trang cảm ơn.
 */
import { useEffect } from 'react';
import { trackEvent } from '../track';

export function WebinarTracker({ slug, preview }: { slug: string; preview: boolean }) {
  useEffect(() => {
    if (preview) return;
    trackEvent('webinar_view', { webinar: slug });
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      const where = a.classList.contains('wbn-sticky') ? 'sticky' : a.closest('section')?.className.split(' ')[0] || 'page';
      if (href === '#dang-ky') trackEvent('webinar_cta_click', { webinar: slug, location: where });
      else if (href.startsWith('tel:')) trackEvent('click_hotline', { location: `webinar-${where}` });
      else if (/zalo\.me/i.test(href)) trackEvent('click_zalo', { location: `webinar-${where}` });
      else if (/studio\.danava\.vn|\/giai-phap\/danava-studio\//i.test(href)) trackEvent('studio_demo_click', { location: `webinar-${where}` });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [slug, preview]);
  return null;
}
