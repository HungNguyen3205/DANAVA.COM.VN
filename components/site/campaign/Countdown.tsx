'use client';
/**
 * Phần chạy ở trình duyệt của nhóm khối A (components/site/campaign/blocks-a.tsx):
 *  - <Countdown>  đếm ngược tới buổi webinar gần nhất (giờ Việt Nam). Máy chủ chỉ vẽ khung + "--" để không lệch hydrate;
 *                 số đếm chạy sau khi trang đã vào trình duyệt.
 *  - <LazyVideo>  video diễn giả: chỉ hiện ảnh + nút phát, bấm mới tải iframe YouTube/Vimeo hoặc file MP4.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Play } from 'lucide-react';
import type { PublicSession } from '@/lib/webinar-view';

const VN_OFFSET = 7 * 3600_000; // Việt Nam không đổi giờ mùa hè
const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const two = (n: number) => String(n).padStart(2, '0');

/** "Thứ Bảy, 27/12 · 20:30" — tự tính theo UTC+7 để máy chủ và trình duyệt ra cùng một chuỗi. */
export function vnSessionLabel(ms: number) {
  const d = new Date(ms + VN_OFFSET);
  return `${WEEKDAYS[d.getUTCDay()]}, ${two(d.getUTCDate())}/${two(d.getUTCMonth() + 1)} · ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
}

/** Buổi gần nhất còn nhận đăng ký; không có thì buổi sắp tới đầu tiên. */
function pick(sessions: PublicSession[], now?: number) {
  const up = now === undefined ? sessions : sessions.filter(x => x.startsAt > now);
  return up.find(x => x.open && x.left > 0) || up[0] || null;
}

export function Countdown({ sessions, field }: { sessions: PublicSession[]; field?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const target = pick(sessions, now ?? undefined);
  if (!target) return null;
  const left = now === null ? null : Math.max(0, target.startsAt - now);
  const parts: [string, string][] = left === null
    ? [['--', 'ngày'], ['--', 'giờ'], ['--', 'phút'], ['--', 'giây']]
    : [[two(Math.floor(left / 86400_000)), 'ngày'], [two(Math.floor(left / 3600_000) % 24), 'giờ'], [two(Math.floor(left / 60_000) % 60), 'phút'], [two(Math.floor(left / 1000) % 60), 'giây']];
  return (
    <div className="cpa-count" data-field={field}>
      <p className="cpa-count__label">
        <span className="cpa-count__live" aria-hidden="true" />
        Buổi gần nhất · <strong>{vnSessionLabel(target.startsAt)}</strong>
        {target.open && target.left > 0 && target.left <= 10 ? <span className="cpa-count__seats">Còn {target.left} suất</span> : null}
      </p>
      <div className="cpa-count__grid" role="timer" aria-live="off" aria-label="Thời gian còn lại tới buổi gần nhất">
        {parts.map(([v, u]) => <span key={u} className="cpa-count__cell"><b suppressHydrationWarning>{v}</b><small>{u}</small></span>)}
      </div>
    </div>
  );
}

export function LazyVideo({ kind, src, label, children }: { kind: 'iframe' | 'file'; src: string; label: string; children: ReactNode }) {
  const [on, setOn] = useState(false);
  if (on) {
    return kind === 'file'
      ? <video className="cpa-video__media" src={src} controls autoPlay playsInline />
      : <iframe className="cpa-video__media" src={`${src}${src.includes('?') ? '&' : '?'}autoplay=1`} title={label} loading="lazy"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />;
  }
  return (
    <button type="button" className="cpa-video__poster" onClick={() => setOn(true)} aria-label={label}>
      {children}
      <span className="cpa-video__play" aria-hidden="true"><Play /></span>
    </button>
  );
}
