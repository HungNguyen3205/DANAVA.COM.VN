'use client';

import { useEffect, useRef } from 'react';

/**
 * Trợ đọc bài viết: thanh tiến độ đọc trên đầu trang + mục lục sáng mục đang đọc.
 * Chỉ đổi thuộc tính/biến CSS, không vẽ lại React khi cuộn.
 */
export function ArticleReading({ ids }: { ids: string[] }) {
  const bar = useRef<HTMLDivElement>(null);
  const key = ids.join('|');

  useEffect(() => {
    const body = document.querySelector<HTMLElement>('.s-article-body');
    if (!body) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = body.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      const done = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
      bar.current?.style.setProperty('--read', done.toFixed(4));

      // Mục đang đọc: tiêu đề cuối cùng đã đi qua 1/3 trên màn hình
      const line = window.innerHeight / 3;
      let current = '';
      for (const id of key ? key.split('|') : []) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      for (const a of document.querySelectorAll<HTMLAnchorElement>('.s-article-toc__list a')) {
        const on = current !== '' && a.getAttribute('href') === `#${current}`;
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      }
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (frame) cancelAnimationFrame(frame); };
  }, [key]);

  return <div ref={bar} className="s-read-progress" aria-hidden="true"><i /></div>;
}
