'use client';
/**
 * Trang chủ → popup "Webinar sắp diễn ra" (dữ liệu thật từ WebinarHome → homeWebinar, chỉ khi phân hệ + công tắc trang chủ bật và còn suất).
 * Hiện sau ~4 giây hoặc khi khách cuộn 30% trang. Đóng → 3 ngày sau mới hiện lại; đã bấm đăng ký → không hiện lại cho buổi đó.
 * Ghi nhớ bằng localStorage (chỉ mã buổi, không có thông tin cá nhân).
 * Thiết kế "công nghệ gặp wellness": nền cực quang, giao diện thật của DANAVA Studio nghiêng 3D, điện thoại nổi, ô lịch,
 * thanh suất còn lại. Mọi chuyển động tắt khi người xem bật "giảm chuyển động".
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ArrowRight, Check, Video, X } from 'lucide-react';
import { trackEvent } from '../track';

export type WebinarPopupData = {
  slug: string; sessionId: string; title: string; thumb: string; phone: string;
  when: string; day: { weekday: string; day: string; month: string; time: string }; format: string;
  speaker: { name: string; title: string; image: string } | null;
  left: number; capacity: number; highlights: string[];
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

/** Tô màu nhấn cho tên sản phẩm ở cuối tiêu đề ("… cùng DANAVA Studio"); tiêu đề khác giữ nguyên. */
function Title({ text }: { text: string }) {
  const m = text.match(/^(.*?)(DANAVA(?:\s+\S+)?)$/);
  if (!m || !m[1].trim()) return <>{text}</>;
  return <>{m[1]}<span className="wbp__glow">{m[2]}</span></>;
}

export function WebinarPopup({ d }: { d: WebinarPopupData }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const href = `/webinar/${d.slug}/`;
  const taken = d.capacity > 0 ? Math.round(((d.capacity - d.left) / d.capacity) * 100) : 0;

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
    closeRef.current?.focus({ preventScroll: true });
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

        {/* Sân khấu: cực quang + giao diện thật của sản phẩm */}
        <div className="wbp__stage" aria-hidden="true">
          <i className="wbp__aurora wbp__aurora--a" /><i className="wbp__aurora wbp__aurora--b" /><i className="wbp__aurora wbp__aurora--c" />
          <i className="wbp__grid" />
          <span className="wbp__live"><i />Miễn phí · Trực tuyến</span>
          {d.thumb && (
            <div className="wbp__screen">
              <span className="wbp__bar"><i /><i /><i /></span>
              <img src={d.thumb} alt="" width={1280} height={800} />
            </div>
          )}
          {d.phone && <div className="wbp__phone"><img src={d.phone} alt="" width={390} height={844} /></div>}
          <div className="wbp__cal">
            <small>{d.day.weekday}</small>
            <b>{d.day.day}</b>
            <span>{d.day.month}</span>
            <em>{d.day.time}</em>
          </div>
          <span className="wbp__meet"><Video />{d.format.replace(/^Trực tuyến qua\s*/i, '') || 'Trực tuyến'}</span>
        </div>

        <div className="wbp__body">
          <p className="wbp__eyebrow"><i aria-hidden="true" />Webinar sắp diễn ra</p>
          <h2 id="wbp-title"><Title text={d.title} /></h2>
          <p className="wbp__when">{d.when}</p>

          {d.speaker && (
            <div className="wbp__speaker">
              {d.speaker.image && <img src={d.speaker.image} alt="" width={96} height={96} />}
              <span><b>{d.speaker.name}</b><small>{d.speaker.title}</small></span>
            </div>
          )}

          {d.highlights.length > 0 && <ul className="wbp__hl">{d.highlights.map(h => <li key={h}><Check aria-hidden="true" />{h}</li>)}</ul>}

          <div className="wbp__seats">
            <span><b>Còn {d.left}/{d.capacity} suất</b>{d.left <= 5 && <em>Sắp hết suất</em>}</span>
            <i role="progressbar" aria-label="Số suất đã được đăng ký" aria-valuenow={taken} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.max(taken, 4)}%` }} /></i>
          </div>

          <div className="wbp__cta">
            <Link className="wbp__go" href={`${href}#dang-ky`} onClick={() => { remember(d.sessionId, true); trackEvent('webinar_popup_click', { webinar: d.slug }); }}>
              <span>Giữ chỗ miễn phí</span><ArrowRight aria-hidden="true" />
            </Link>
            <button type="button" className="wbp__later" onClick={close}>Để sau</button>
          </div>
        </div>
      </div>
    </div>,
    document.querySelector('.s-app') || document.body
  );
}
