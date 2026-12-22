'use client';

import { useEffect, useRef, useState } from 'react';
import { ListOrdered, X } from 'lucide-react';

type TocItem = { id: string; title: string; sub?: boolean };

/**
 * Trợ đọc bài viết: thanh tiến độ đọc trên đầu trang + mục lục sáng mục đang đọc.
 * Khi đã cuộn qua hộp mục lục trong bài, hiện nút "Mục lục" nổi để mở nhanh.
 */
export function ArticleReading({ toc, label = 'Mục lục' }: { toc: TocItem[]; label?: string }) {
  const bar = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  const [open, setOpen] = useState(false);
  const key = toc.map(t => t.id).join('|');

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
      const inline = document.getElementById('s-article-toc');
      const past = inline ? inline.getBoundingClientRect().bottom < 0 : false;
      const end = r.bottom < window.innerHeight * 0.5;
      setShow(Boolean(key) && past && !end);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (frame) cancelAnimationFrame(frame); };
  }, [key]);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', esc); };
  }, [open]);

  return (
    <>
      <div ref={bar} className="s-read-progress" aria-hidden="true"><i /></div>
      {toc.length > 0 && (
        <div ref={box} className={`s-toc-float${show || open ? ' is-show' : ''}${open ? ' is-open' : ''}`}>
          <nav id="s-toc-float-list" className="s-toc-float__panel" aria-label={label} inert={!open}>
            <p className="s-toc-float__title">{label}</p>
            <ol className="s-article-toc__list">
              {toc.map(t => (
                <li key={t.id} className={t.sub ? 's-article-toc__sub' : undefined}>
                  <a href={`#${t.id}`} onClick={() => setOpen(false)}>{t.title}</a>
                </li>
              ))}
            </ol>
          </nav>
          <button type="button" className="s-toc-float__btn" aria-expanded={open} aria-controls="s-toc-float-list" onClick={() => setOpen(o => !o)} tabIndex={show || open ? 0 : -1}>
            {open ? <X aria-hidden="true" /> : <ListOrdered aria-hidden="true" />}<span>{label}</span>
          </button>
        </div>
      )}
    </>
  );
}
