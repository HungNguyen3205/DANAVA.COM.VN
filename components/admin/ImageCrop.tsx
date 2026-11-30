'use client';
/**
 * Nút "Cắt ảnh" + hộp thoại chọn vùng hiển thị (lib/image-crop.ts). Không cắt file: lưu điểm cần giữ + mức phóng to,
 * nên cùng một ảnh hiển thị đúng ý ở mọi khung (thẻ dọc, ảnh tròn, khung ngang).
 *  - Ảnh gốc bên trái: bấm vào chỗ muốn giữ (thường là khuôn mặt).
 *  - Khung xem trước bên phải: kéo ảnh để chỉnh; thanh trượt để phóng to.
 */
import { useEffect, useRef, useState } from 'react';
import { Crop as CropIcon, RotateCcw, X } from 'lucide-react';
import { cropString, cropStyle, parseCrop, PORTRAIT_Y, type Crop } from '@/lib/image-crop';

export type CropFrame = { label: string; ratio: number; round?: boolean };
export const FRAMES = {
  card: { label: 'Thẻ trang Đội ngũ', ratio: 4 / 5 },
  circle: { label: 'Ảnh tròn hồ sơ', ratio: 1, round: true },
  wide: { label: 'Khung ngang', ratio: 16 / 10 },
  photo: { label: 'Khung ảnh 4:3', ratio: 4 / 3 }
} satisfies Record<string, CropFrame>;

export function CropButton({ src, value, onChange, frames, defaultY = PORTRAIT_Y, label = 'Cắt ảnh' }: {
  src: string; value: string | undefined; onChange: (crop: string) => void; frames: CropFrame[]; defaultY?: number; label?: string;
}) {
  const [open, setOpen] = useState(false);
  if (!src) return null;
  return (
    <>
      <button type="button" className="admin-secondary icr-btn" onClick={() => setOpen(true)}>
        <CropIcon size={15} /> {label}{value ? ' · đã chỉnh' : ''}
      </button>
      {open && <CropDialog src={src} value={value} frames={frames} defaultY={defaultY} onClose={() => setOpen(false)} onApply={c => { onChange(c); setOpen(false); }} />}
    </>
  );
}

function CropDialog({ src, value, frames, defaultY, onClose, onApply }: {
  src: string; value: string | undefined; frames: CropFrame[]; defaultY: number; onClose: () => void; onApply: (crop: string) => void;
}) {
  const [c, setC] = useState<Crop>(() => parseCrop(value, defaultY));
  const drag = useRef<{ x: number; y: number; w: number; h: number; start: Crop } | null>(null);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [onClose]);

  const clamp = (n: number) => Math.min(100, Math.max(0, n));
  // Bấm vào ảnh gốc: điểm đó thành tâm cần giữ
  function pick(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    setC({ ...c, x: clamp(((e.clientX - r.left) / r.width) * 100), y: clamp(((e.clientY - r.top) / r.height) * 100) });
  }
  // Kéo trong khung xem trước: kéo ảnh sang phải = nhìn phần bên trái
  function down(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    drag.current = { x: e.clientX, y: e.clientY, w: r.width, h: r.height, start: c };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    setC({ ...d.start, x: clamp(d.start.x - ((e.clientX - d.x) / d.w) * 100 / d.start.zoom), y: clamp(d.start.y - ((e.clientY - d.y) / d.h) * 100 / d.start.zoom) });
  }
  const style = cropStyle(cropString(c), defaultY);

  return (
    <div className="icr" role="dialog" aria-modal="true" aria-label="Cắt ảnh" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="icr__card">
        <div className="icr__head">
          <b>Cắt ảnh</b>
          <button type="button" aria-label="Đóng" onClick={onClose}><X size={18} /></button>
        </div>
        <p className="field-note">Bấm vào ảnh gốc ở chỗ muốn giữ (thường là khuôn mặt), hoặc kéo ảnh trong khung xem trước. Kéo thanh trượt để phóng to. File ảnh gốc không bị thay đổi.</p>
        <div className="icr__body">
          <div className="icr__source" onClick={pick} title="Bấm để chọn điểm cần giữ">
            <img src={src} alt="Ảnh gốc" draggable={false} />
            <span className="icr__dot" style={{ left: `${c.x}%`, top: `${c.y}%` }} aria-hidden="true" />
          </div>
          <div className="icr__previews">
            {frames.map(f => (
              <figure key={f.label} className="icr__frame-wrap">
                <div
                  className={`icr__frame${f.round ? ' is-round' : ''}`}
                  style={{ aspectRatio: String(f.ratio) }}
                  onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
                >
                  <img src={src} alt="" draggable={false} style={style} />
                </div>
                <figcaption>{f.label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
        <label className="icr__zoom">
          <span>Phóng to <b>{c.zoom.toFixed(2)}×</b></span>
          <input type="range" min={1} max={3} step={0.05} value={c.zoom} onChange={e => setC({ ...c, zoom: Number(e.target.value) })} />
        </label>
        <div className="icr__actions">
          <button type="button" className="admin-secondary" onClick={() => setC(parseCrop('', defaultY))}><RotateCcw size={15} /> Về mặc định</button>
          <span />
          <button type="button" className="admin-secondary" onClick={onClose}>Hủy</button>
          <button type="button" className="admin-primary" onClick={() => {
            const d = parseCrop('', defaultY);
            onApply(c.x === d.x && c.y === d.y && c.zoom === 1 ? '' : cropString(c));
          }}>Áp dụng</button>
        </div>
      </div>
    </div>
  );
}
