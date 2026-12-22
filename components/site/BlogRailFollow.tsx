'use client';

import { useEffect } from 'react';

/**
 * Cột bên bài viết chạy theo bài khi cuộn (như SEODO). Cột ngắn hơn màn hình: dính ngay dưới đầu trang.
 * Cột dài hơn: cuộn cùng bài tới khi đáy cột chạm đáy màn hình rồi đứng lại, nên khối cuối (mục lục) luôn thấy.
 * Chỉ tính vị trí dính (--rail-top); việc dính do CSS position: sticky lo, không nghe sự kiện cuộn.
 */
export function BlogRailFollow() {
  useEffect(() => {
    const rail = document.querySelector<HTMLElement>('.bl-rail');
    if (!rail || typeof ResizeObserver === 'undefined') return;
    const place = () => {
      const head = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s-header-h')) || 72;
      const top = Math.min(head + 24, window.innerHeight - rail.offsetHeight - 24);
      rail.style.setProperty('--rail-top', `${Math.round(top)}px`);
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(rail);
    window.addEventListener('resize', place);
    return () => { watch.disconnect(); window.removeEventListener('resize', place); };
  }, []);
  return null;
}
