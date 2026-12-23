'use client';
/**
 * Trang cảm ơn sau khi đăng ký (/webinar/cam-on/). Thông tin lấy từ sessionStorage do form ghi SAU KHI máy chủ đã lưu,
 * nên URL không chứa tên / số điện thoại. Mở trực tiếp (không có dữ liệu) → lời nhắn chung.
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CalendarPlus, CheckCircle2, Download, Hourglass, MessageCircle, MonitorPlay, Rocket } from 'lucide-react';
import { googleCalendarUrl, icsFile, vnDate, vnRange } from '@/lib/webinar';
import { REG_STORE } from './WebinarForm';
import { trackEvent } from '../track';

type Reg = { name: string; code: string; waitlist: boolean; webinar?: { title: string; slug: string; format: string }; session?: { startsAt: number; endsAt: number } };

export function WebinarThanks({ zalo, siteUrl }: { zalo: string; siteUrl: string }) {
  const [reg, setReg] = useState<Reg | null | undefined>(undefined);
  useEffect(() => {
    try { setReg(JSON.parse(sessionStorage.getItem(REG_STORE) || 'null')); } catch { setReg(null); }
  }, []);

  if (reg === undefined) return <div className="wbt-card wbt-card--skeleton" aria-busy="true" />;
  const s = reg?.session, w = reg?.webinar;
  const url = w ? `${siteUrl}/webinar/${w.slug}/` : `${siteUrl}/webinar/`;
  const details = `Webinar DANAVA – ${w?.format || 'Google Meet'}.\nMã đăng ký: ${reg?.code || ''}\nDANAVA sẽ gửi link tham gia qua Zalo / điện thoại trước buổi webinar.\n${url}`;
  const ev = s && w ? { uid: reg!.code, title: `Webinar DANAVA: ${w.title}`, startsAt: s.startsAt, endsAt: s.endsAt, details, url } : null;
  const downloadIcs = () => {
    if (!ev) return;
    trackEvent('webinar_add_calendar', { type: 'ics' });
    const blob = new Blob([icsFile(ev)], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `webinar-danava-${reg!.code}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <div className="wbt-card">
      <span className={`wbt-icon${reg?.waitlist ? ' wbt-icon--wait' : ''}`} aria-hidden="true">{reg?.waitlist ? <Hourglass /> : <CheckCircle2 />}</span>
      <h1>{!reg ? 'Cảm ơn bạn đã quan tâm webinar DANAVA' : reg.waitlist ? 'Bạn đã vào danh sách chờ' : 'Đăng ký thành công!'}</h1>
      {reg ? (
        <>
          <p className="wbt-lead">
            Cảm ơn <b>{reg.name}</b>. {reg.waitlist
              ? 'Buổi bạn chọn đã đủ suất; DANAVA sẽ báo ngay khi có suất trống hoặc mời bạn sang buổi gần nhất.'
              : 'Suất của bạn đã được giữ.'}
          </p>
          <dl className="wbt-info">
            <div><dt>Mã đăng ký</dt><dd className="wbt-code">{reg.code}</dd></div>
            {w && <div><dt>Webinar</dt><dd>{w.title}</dd></div>}
            {s && <div><dt>Thời gian</dt><dd>{vnDate(s.startsAt)} · {vnRange(s.startsAt, s.endsAt)} (giờ Việt Nam)</dd></div>}
            {w && <div><dt>Hình thức</dt><dd>{w.format}</dd></div>}
          </dl>
          <div className="wbt-steps">
            <h2>Nhận link tham gia thế nào?</h2>
            <ol>
              <li>Đội ngũ DANAVA liên hệ qua <b>Zalo / số điện thoại</b> bạn vừa đăng ký để xác nhận.</li>
              <li>Link Google Meet được gửi trước giờ bắt đầu. Bạn nên lưu lịch ngay bên dưới.</li>
              <li>Vào đúng giờ để xem demo và đặt câu hỏi trực tiếp; giữ mã <b>{reg.code}</b> khi cần đổi lịch.</li>
            </ol>
          </div>
          {ev && !reg.waitlist && (
            <div className="wbt-actions">
              <a className="s-btn s-btn--primary" href={googleCalendarUrl(ev)} target="_blank" rel="noopener" onClick={() => trackEvent('webinar_add_calendar', { type: 'google' })}><CalendarPlus aria-hidden="true" /> Thêm vào Google Calendar</a>
              <button type="button" className="s-btn s-btn--secondary" onClick={downloadIcs}><Download aria-hidden="true" /> Tải lịch (.ics)</button>
            </div>
          )}
        </>
      ) : (
        <p className="wbt-lead">Nếu bạn vừa đăng ký, DANAVA sẽ liên hệ qua Zalo / điện thoại để xác nhận và gửi link tham gia. Bạn cũng có thể xem các buổi webinar đang mở.</p>
      )}
      <div className="wbt-actions wbt-actions--more">
        <a className="s-btn s-btn--secondary" href={zalo} target="_blank" rel="noopener"><MessageCircle aria-hidden="true" /> Nhắn Zalo DANAVA</a>
        <Link className="s-btn s-btn--secondary" href="/giai-phap/danava-studio/"><MonitorPlay aria-hidden="true" /> Khám phá DANAVA Studio</Link>
        <Link className="s-btn s-btn--secondary" href="/lien-he/#dang-ky-tu-van"><Rocket aria-hidden="true" /> Đăng ký trải nghiệm 14 ngày</Link>
        {!reg && <Link className="s-btn s-btn--primary" href="/webinar/">Xem webinar đang mở</Link>}
      </div>
    </div>
  );
}
