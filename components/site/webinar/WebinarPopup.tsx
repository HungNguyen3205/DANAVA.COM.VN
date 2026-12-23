'use client';
/**
 * Trang chủ → popup "Webinar sắp diễn ra" (dữ liệu thật từ WebinarHome → homeWebinar, chỉ khi phân hệ + công tắc trang chủ bật và còn suất).
 * Hiện sau ~4 giây hoặc khi khách cuộn 30% trang. Đóng → 3 ngày sau mới hiện lại; đã bấm đăng ký → không hiện lại cho buổi đó.
 * Ghi nhớ bằng localStorage (chỉ mã buổi, không có thông tin cá nhân).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Mic, Users, X } from 'lucide-react';
import { trackEvent } from '../track';

export type WebinarPopupData = {
  slug: string; sessionId: string; title: string; thumb: string;
  when: string; speaker: string; left: number; capacity: number; highlights: string[];
};

const KEY = 'danava-webinar-popup';
const SNOOZE = 3 * 24 * 3600e3;

function seen(sessionId: string) {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null') as { id?: string; at?: number; done?: boolean } | null;
    if (!v || v.id !== sessionId) return false;
    return !!v.done || Date.now() - (v.at || 0) < SNOOZE;
  } catch { return false; }
}
function remember(sessionId: string, done = false) {
  try { localStorage.setItem(KEY, JSON.stringify({ id: sessionId, at: Date.now(), done })); } catch {}
}

export function WebinarPopup({ d }: { d: WebinarPopupData }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const href = `/webinar/${d.slug}/`;

  useEffect(() => {
    if (seen(d.sessionId)) return;
    let fired = false;
    const show = () => {
      if (fired) return;
      fired = true;
      cleanup();
      setOpen(true);
      trackEvent('webinar_popup_view', { webinar: d.slug });
    };
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      if (h > 0 && scrollY / h > 0.3) show();
    };
    const t = window.setTimeout(show, 4000);
    addEventListener('scroll', onScroll, { passive: true });
    function cleanup() { clearTimeout(t); removeEventListener('scroll', onScroll); }
    return cleanup;
  }, [d.sessionId, d.slug]);

  const close = useCallback(() => { remember(d.sessionId); setOpen(false); }, [d.sessionId]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open, close]);

  if (!open) return null;
  // Gắn vào cuối .s-app (giữ kiểu nút của trang): nằm trên menu, khung cookie và ANNA (không bị kẹt trong lớp xếp chồng của trang)
  return createPortal(
    <div className="wbp" onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="wbp__box" role="dialog" aria-modal="true" aria-labelledby="wbp-title">
        <button ref={closeRef} type="button" className="wbp__x" onClick={close} aria-label="Đóng"><X aria-hidden="true" /></button>
        {d.thumb && <div className="wbp__img"><img src={d.thumb} alt="" width={1280} height={800} /><span className="wbp__live"><i aria-hidden="true" />Miễn phí · trực tuyến</span></div>}
        <div className="wbp__body">
          <p className="wbn-eyebrow">Webinar sắp diễn ra</p>
          <h2 id="wbp-title">{d.title}</h2>
          <ul className="wbp__meta">
            <li><CalendarDays aria-hidden="true" />{d.when}</li>
            {d.speaker && <li><Mic aria-hidden="true" />{d.speaker}</li>}
            <li><Users aria-hidden="true" /><span>Còn <b>{d.left}/{d.capacity}</b> suất</span></li>
          </ul>
          {d.highlights.length > 0 && <ul className="wbp__hl">{d.highlights.map(h => <li key={h}>{h}</li>)}</ul>}
          <div className="wbp__cta">
            <Link className="s-btn s-btn--primary" href={`${href}#dang-ky`} onClick={() => { remember(d.sessionId, true); trackEvent('webinar_popup_click', { webinar: d.slug }); }}>
              Đăng ký miễn phí <ArrowRight aria-hidden="true" />
            </Link>
            <button type="button" className="wbp__later" onClick={close}>Để sau</button>
          </div>
        </div>
      </div>
    </div>,
    document.querySelector('.s-app') || document.body
  );
}
