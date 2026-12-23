'use client';
/**
 * Hiệu ứng xuất hiện khi cuộn tới: thêm lớp .is-in cho các section [data-anim] trong .cp.
 * Người xem bật "giảm chuyển động" hoặc trình duyệt không có IntersectionObserver → hiện ngay.
 * Theo dõi thay đổi DOM (khung xem trước render lại khi sửa) để quét khối mới.
 */
import { useEffect, useRef } from 'react';

export function CampaignReveal() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.closest('.cp');
    if (!root) return;
    const pending = () => Array.from(root.querySelectorAll<HTMLElement>('[data-anim]:not(.is-in)'));
    const watch = (fn: () => void) => {
      const mo = new MutationObserver(fn);
      mo.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-anim', 'class'] });
      return mo;
    };
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof IntersectionObserver === 'undefined') {
      const show = () => pending().forEach(el => el.classList.add('is-in'));
      show();
      const mo = watch(show);
      return () => mo.disconnect();
    }
    const shown = new WeakSet<Element>();
    const observed = new WeakSet<Element>();
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) { shown.add(e.target); e.target.classList.add('is-in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    const scan = () => {
      for (const el of pending()) {
        // React render lại có thể ghi đè className (mất .is-in) của khối đã hiện → gắn lại, không chạy hiệu ứng lần nữa
        if (shown.has(el)) el.classList.add('is-in');
        else if (!observed.has(el)) { observed.add(el); io.observe(el); }
      }
    };
    scan();
    const mo = watch(scan);
    return () => { mo.disconnect(); io.disconnect(); };
  }, []);
  return <span ref={ref} hidden aria-hidden="true" />;
}
