'use client';
/**
 * Gửi một sự kiện tới GA4 và Meta Pixel nếu trang đã nạp (components/TrackingTags.tsx) — không thêm mã theo dõi mới.
 * Khách chưa đồng ý cookie → GA4 chạy chế độ ẩn danh, Pixel chưa nạp. KHÔNG truyền tên, số điện thoại, email vào params.
 */
type Win = { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void };
export function trackEvent(name: string, params: Record<string, string | number> = {}) {
  const w = window as unknown as Win;
  try { w.gtag?.('event', name, params); } catch {}
  try {
    if (name === 'generate_lead') w.fbq?.('track', 'Lead', params);
    else w.fbq?.('trackCustom', name, params);
  } catch {}
}
