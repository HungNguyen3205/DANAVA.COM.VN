'use client';
import { useEffect, useState } from 'react';

/**
 * Đếm ngược tới buổi webinar thật (startsAt/endsAt là mốc UTC từ database; hiển thị giờ Asia/Ho_Chi_Minh ở máy chủ).
 * Trước giờ: ngày · giờ · phút · giây. Trong buổi: "Đang diễn ra". Sau buổi: liveText/endedText. Không có lịch: không render (trang tự hiện "Lịch webinar sẽ được cập nhật").
 */
/** Chữ hiển thị (trang /webinar/ truyền bản đã sửa / đã dịch từ lib/webinar-text.ts). */
export type CountdownText = { days: string; hours: string; minutes: string; seconds: string; live: string; ended: string };
const VI: CountdownText = { days: 'ngày', hours: 'giờ', minutes: 'phút', seconds: 'giây', live: 'Buổi webinar đang diễn ra', ended: 'Buổi này đã kết thúc. Chọn buổi tiếp theo trong form đăng ký.' };

export function Countdown({ startsAt, endsAt, text = VI }: { startsAt: number; endsAt: number; text?: CountdownText }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return <p className="wbx-count" aria-hidden="true"><span className="wbx-count__ph">&nbsp;</span></p>;
  if (now >= endsAt) return <p className="wbx-count wbx-count--done" role="status">{text.ended}</p>;
  if (now >= startsAt) return <p className="wbx-count wbx-count--live" role="status"><span className="wbx-dot" aria-hidden="true" /> {text.live}</p>;
  const left = Math.floor((startsAt - now) / 1000);
  const parts: [number, string][] = [[Math.floor(left / 86400), text.days], [Math.floor(left % 86400 / 3600), text.hours], [Math.floor(left % 3600 / 60), text.minutes], [left % 60, text.seconds]];
  return (
    <p className="wbx-count" aria-label={parts.map(([n, l]) => `${n} ${l}`).join(' ')}>
      {parts.map(([n, l]) => <span key={l} className="wbx-count__u" aria-hidden="true"><b>{String(n).padStart(2, '0')}</b><small>{l}</small></span>)}
    </p>
  );
}
