'use client';
/**
 * Tấm danh thiếp 3D lật được (dùng trong BusinessCard.tsx; CSS: app/profile-canvas.css, tiền tố vc-flip).
 *  - Chạm / bấm thẻ (trừ khi bấm vào link) hoặc nút "Lật thẻ" → đổi sang mặt sau NGAY (không hiệu ứng xoay).
 */
import { useState, type ReactNode } from 'react';
import { RotateCw } from 'lucide-react';

export default function CardFlip({ front, back, label, ui }: { front: ReactNode; back: ReactNode; label: string; ui: { flip: string; front: string; hint: string } }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="vc-flipwrap">
      <div className={`vc-flip${flipped ? ' is-flipped' : ''}`}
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
