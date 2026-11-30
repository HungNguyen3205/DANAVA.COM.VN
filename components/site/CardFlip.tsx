'use client';
/**
 * Tấm danh thiếp 3D lật được (dùng trong BusinessCard.tsx; CSS: app/profile-canvas.css, tiền tố vc-flip).
 *  - Chạm / bấm thẻ (trừ khi bấm vào link) hoặc nút "Lật thẻ" → xoay sang mặt sau.
 *  - Máy tính: thẻ nghiêng theo chuột + vệt sáng ép kim (--rx, --ry, --mx, --my).
 *  - Mở trang: hé lật một lần để người xem biết thẻ có 2 mặt (tắt khi người dùng giảm chuyển động).
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { RotateCw } from 'lucide-react';

export default function CardFlip({ front, back, label, ui }: { front: ReactNode; back: ReactNode; label: string; ui: { flip: string; front: string; hint: string } }) {
  const [flipped, setFlipped] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a = setTimeout(() => box.current?.classList.add('is-peek'), 900);
    const b = setTimeout(() => box.current?.classList.remove('is-peek'), 1900);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  const tilt = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = box.current!, r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', `${(x - .5) * 12}deg`);
    el.style.setProperty('--rx', `${(.5 - y) * 10}deg`);
    el.style.setProperty('--mx', `${x * 100}%`);
    el.style.setProperty('--my', `${y * 100}%`);
  };
  const reset = () => { const el = box.current; if (el) { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); } };

  return (
    <div className="vc-flipwrap">
      <div ref={box} className={`vc-flip${flipped ? ' is-flipped' : ''}`} onPointerMove={tilt} onPointerLeave={reset}
        onClick={e => { if (!(e.target as HTMLElement).closest('a, button, figure')) setFlipped(v => !v); }}>
        <div className="vc-flip__in">
          <div className="vc-face vc-face--front" aria-hidden={flipped}>{front}</div>
          <div className="vc-face vc-face--back" aria-hidden={!flipped}>{back}</div>
        </div>
      </div>
      <button type="button" className="vc-fliphint" onClick={() => setFlipped(v => !v)} aria-pressed={flipped} aria-label={`${ui.flip} · ${label}`}>
        <RotateCw aria-hidden="true" />{flipped ? ui.front : ui.flip}<small>{ui.hint}</small>
      </button>
    </div>
  );
}
