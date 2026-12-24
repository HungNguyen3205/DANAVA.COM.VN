'use client';
import { useEffect, useState } from 'react';

/**
 * Đếm ngược tới buổi webinar thật (startsAt/endsAt là mốc UTC từ database; hiển thị giờ Asia/Ho_Chi_Minh ở máy chủ).
 * Trước giờ: ngày · giờ · phút · giây. Trong buổi: "Đang diễn ra". Sau buổi: liveText/endedText. Không có lịch: không render (trang tự hiện "Lịch webinar sẽ được cập nhật").
 */
export function Countdown({ startsAt, endsAt, endedText = 'Buổi này đã kết thúc. Chọn buổi tiếp theo trong form đăng ký.' }: { startsAt: number; endsAt: number; endedText?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return <p className="wbx-count" aria-hidden="true"><span className="wbx-count__ph">&nbsp;</span></p>;
  if (now >= endsAt) return <p className="wbx-count wbx-count--done" role="status">{endedText}</p>;
  if (now >= startsAt) return <p className="wbx-count wbx-count--live" role="status"><span className="wbx-dot" aria-hidden="true" /> Buổi webinar đang diễn ra</p>;
  const left = Math.floor((startsAt - now) / 1000);
  const parts: [number, string][] = [[Math.floor(left / 86400), 'ngày'], [Math.floor(left % 86400 / 3600), 'giờ'], [Math.floor(left % 3600 / 60), 'phút'], [left % 60, 'giây']];
  return (
    <p className="wbx-count" aria-label={`Còn ${parts.map(([n, l]) => `${n} ${l}`).join(' ')} tới buổi webinar`}>
      {parts.map(([n, l]) => <span key={l} className="wbx-count__u" aria-hidden="true"><b>{String(n).padStart(2, '0')}</b><small>{l}</small></span>)}
    </p>
  );
}
