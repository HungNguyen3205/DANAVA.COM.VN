'use client';
/**
 * Mục lục nổi của trang /about/: tô sáng chương đang đọc khi cuộn (chữ và liên kết vẫn render từ máy chủ).
 */
import { useEffect, useRef, useState } from 'react';

export type Chapter = { id: string; label: string; /** thuộc tính vùng chỉnh (cms.ts ct().a) */ a?: Record<string, string> };

export function AboutChapters({ items, label }: { items: Chapter[]; label: string }) {
  const [cur, setCur] = useState(items[0]?.id ?? '');
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(es => {
      es.forEach(e => seen.set(e.target.id, e.isIntersecting));
      const first = items.find(it => seen.get(it.id));
      if (first) setCur(first.id);
    }, { rootMargin: '-35% 0px -55% 0px' });
    items.forEach(it => { const el = document.getElementById(it.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [items]);

  // Giữ chương đang đọc trong khung nhìn của thanh mục lục (màn hình hẹp cuộn ngang)
  useEffect(() => {
    const a = nav.current?.querySelector<HTMLElement>(`a[href="#${cur}"]`);
    const box = nav.current?.querySelector<HTMLElement>('ol');
    if (a && box) box.scrollTo({ left: a.offsetLeft - box.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' });
  }, [cur]);

  return (
    <nav className="ab-chapters" aria-label={label} ref={nav}>
      <ol>
        {items.map((it, i) => (
          <li key={it.id}>
            <a href={`#${it.id}`} className={it.id === cur ? 'is-on' : undefined} aria-current={it.id === cur ? 'true' : undefined}>
              <b>{String(i + 1).padStart(2, '0')}</b><span {...it.a}>{it.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
