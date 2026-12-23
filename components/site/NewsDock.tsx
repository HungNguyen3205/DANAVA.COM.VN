'use client';
/**
 * DANAVA NEWS – nút loa nổi góc trái (đối xứng nút Liên hệ bên phải).
 * Bấm mở bảng "Sự kiện nổi bật"; chấm đỏ đếm số tin, ẩn khi khách đã mở xem (nhớ trên trình duyệt) tới khi danh sách tin đổi.
 * Nội dung: Quản trị → Website → Trang → Trang chủ → DANAVA NEWS (lib/news-dock.ts).
 */
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarHeart, ChevronRight, Gift, Megaphone, Newspaper, X } from 'lucide-react';
import type { NewsKind, NewsRow } from '@/lib/news-dock';

const ICONS: Record<NewsKind, typeof Gift> = { 'su-kien': CalendarHeart, 'tin-tuc': Newspaper, 'uu-dai': Gift };
const SEEN = 'danava-news-seen';

/** Mã ngắn của danh sách tin: đổi tin thì chấm đỏ hiện lại. */
function sign(rows: NewsRow[]) {
  let h = 0;
  for (const c of rows.map(r => r.title + r.href).join('|')) h = (h * 31 + c.charCodeAt(0)) | 0;
  return String(h);
}

const external = (href: string) => href.startsWith('https://');

export function NewsDock({ rows, label, heading, allLabel, allHref, kinds, openLabel, closeLabel }: {
  rows: NewsRow[]; label: string; heading: string; allLabel: string; allHref: string;
  kinds: Record<NewsKind, string>; openLabel: string; closeLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [unseen, setUnseen] = useState(false);
  const box = useRef<HTMLElement>(null);
  const key = sign(rows);

  useEffect(() => {
    try { setUnseen(localStorage.getItem(SEEN) !== key); } catch { setUnseen(true); }
  }, [key]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector<HTMLButtonElement>('.nd__main')?.focus(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  if (!rows.length) return null;
  const toggle = () => {
    setOpen(o => !o);
    if (unseen) { setUnseen(false); try { localStorage.setItem(SEEN, key); } catch {} }
  };
  const close = () => setOpen(false);

  return (
    <aside ref={box} className={`nd${open ? ' is-open' : ''}${unseen ? ' is-new' : ''}`} aria-label={label}>
      <button type="button" className="nd__main" aria-expanded={open} aria-controls="nd-panel" aria-label={open ? closeLabel : openLabel} onClick={toggle}>
        <span className="nd__waves" aria-hidden="true"><i /><i /></span>
        {open ? <X aria-hidden="true" /> : <Megaphone aria-hidden="true" />}
        {unseen && <b className="nd__badge" aria-hidden="true">{rows.length > 9 ? '9+' : rows.length}</b>}
        <span className="nd__tip" aria-hidden="true">{label}</span>
      </button>
      <div id="nd-panel" className="nd__panel" role="region" aria-label={heading} inert={!open}>
        <div className="nd__head">
          <p className="nd__title">{heading}</p>
          {allHref && <Link className="nd__all" href={allHref} onClick={close}>{allLabel} <ArrowRight aria-hidden="true" /></Link>}
        </div>
        <ul className="nd__list">
          {rows.map((r, i) => {
            const Icon = ICONS[r.kind] || Newspaper;
            const inner = (
              <>
                <span className={`nd__thumb nd__thumb--${r.kind}`}>
                  {r.image ? <img src={r.image} alt="" loading="lazy" width={96} height={64} /> : <Icon aria-hidden="true" />}
                </span>
                <span className="nd__text">
                  <small className={`nd__kind nd__kind--${r.kind}`}>{kinds[r.kind]}</small>
                  <b>{r.title}</b>
                  {r.text && <span>{r.text}</span>}
                </span>
                <ChevronRight className="nd__go" aria-hidden="true" />
              </>
            );
            return (
              <li key={`${r.href}-${i}`}>
                {external(r.href)
                  ? <a className="nd__item" href={r.href} target="_blank" rel="noopener" onClick={close}>{inner}</a>
                  : <Link className="nd__item" href={r.href} onClick={close}>{inner}</Link>}
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
