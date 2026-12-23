'use client';
/** Cài đặt → Email tự động: bật/tắt, hộp thư gửi, lượt chạy gần nhất, số thư 30 ngày, chạy ngay, gửi thử. */
import { useCallback, useEffect, useState } from 'react';
import { Mail, Play, Send } from 'lucide-react';
import { MAIL_KIND, type MailKind } from '@/lib/webinar-mail';
import { Button, Card, StatusBadge } from '../kit';
import { useCan } from '../ui';
import { Switch } from '../../AdminContentEditors';
import { errText, wapi } from './api';
import type { AdminWebinar } from './WebinarAdmin';
import { SenderMailboxButton } from '../CrmScreen';

type Info = {
  enabled: boolean; sender: { ready: boolean; label: string; error: string };
  lastRun: { at: number; sent: number; failed: number; error?: string } | null; counts: { kind: string; status: string; n: number }[];
  /** Bật/tắt từng loại thư (API trả về khi đã hỗ trợ; chưa có → không hiện cột Bật) */
  kinds?: Record<MailKind, boolean>;
};
const WHEN: Record<MailKind, string> = {
  confirm: 'Ngay khi đăng ký', 'remind-1d': '24 giờ trước buổi', 'remind-1h': '1 giờ trước buổi (kèm link Meet nếu đã nhập)',
  'remind-10m': '10–20 phút trước giờ bắt đầu, kèm link Meet (người đăng ký trước hơn 30 phút)',
  thanks: 'Sau buổi, người Đã tham dự', missed: 'Sau buổi, người Không tham dự (khi đã có video / tài liệu)',
  'day-7': '7 ngày sau buổi, người Đã tham dự chưa thành khách (kèm link liên hệ tư vấn)'
};

export function MailCard({ webinars, enabled, onToggle, busy }: { webinars: AdminWebinar[]; enabled: boolean; onToggle: (v: boolean) => void; busy: boolean }) {
  const canLeads = useCan('leads.write'), canPublish = useCan('content.publish');
  const canWrite = canLeads || canPublish;
  const [info, setInfo] = useState<Info | null>(null);
  const [msg, setMsg] = useState(''), [working, setWorking] = useState(false);
  const [test, setTest] = useState({ to: '', kind: 'confirm' as MailKind, webinarId: webinars[0]?.id || '' });
  const load = useCallback(() => { wapi<Info>('/mail/').then(setInfo, e => setMsg(errText(e))); }, []);
  useEffect(load, [load, enabled]);
  const count = (k: string, st: string) => info?.counts.filter(c => c.kind === k && c.status === st).reduce((n, c) => n + c.n, 0) || 0;
  const act = async (body: Record<string, unknown>, ok: (r: Record<string, unknown>) => string) => {
    setWorking(true); setMsg('');
    try { setMsg(ok(await wapi('/mail/', 'POST', body))); load(); } catch (e) { setMsg(errText(e)); } finally { setWorking(false); }
  };

  return (
    <Card title="Email tự động" description="Xác nhận, nhắc lịch, cảm ơn và hỏi thăm — mỗi người mỗi loại thư tối đa một lần. Chỉ gửi cho người có để lại email. Từng loại bật/tắt riêng; công tắc chung tắt thì không gửi loại nào.">
      <div className="wa-switches">
        <Switch on={enabled} title="Tự động gửi email cho người đăng ký" sub={info?.sender.ready ? `Gửi từ ${info.sender.label}` : 'Cần hộp thư gửi trước khi bật'} onChange={v => canWrite && !busy && (!v || info?.sender.ready) && onToggle(v)} accent />
      </div>
      {info && (
        <div className={`wa-sender${info.sender.ready ? '' : ' is-missing'}`}>
          <p>{info.sender.ready
            ? <>Gửi từ <b>{info.sender.label}</b> (hộp thư mặc định).</>
            : <><b>Chưa có hộp thư gửi email.</b> Thêm một Gmail (dùng Mật khẩu ứng dụng của Google) để hệ thống gửi thư.</>}
            {' '}<span className="wa-muted">Hộp thư dùng chung với Nhắc gia hạn ở Hồ sơ khách hàng.</span></p>
          <SenderMailboxButton onChanged={load} />
        </div>
      )}
      {info && (
        <>
          <div className="ax-table-wrap wa-mailtable">
            <table className="ax-table">
              <caption className="ax-sr">Email tự động 30 ngày gần đây</caption>
              <thead><tr>{info.kinds && <th>Bật</th>}<th>Loại thư</th><th>Gửi khi</th><th style={{ textAlign: 'right' }}>Đã gửi</th><th style={{ textAlign: 'right' }}>Lỗi</th></tr></thead>
              <tbody>{(Object.keys(MAIL_KIND) as MailKind[]).map(k => (
                <tr key={k}>{info.kinds && <td data-label="Bật"><input type="checkbox" checked={!!info.kinds[k]} disabled={!canWrite || working} aria-label={`Bật ${MAIL_KIND[k].toLowerCase()}`} onChange={e => { const on = e.target.checked; act({ action: 'kind', kind: k, on }, () => `${on ? 'Đã bật' : 'Đã tắt'} ${MAIL_KIND[k].toLowerCase()}.`); }} /></td>}<td data-label="Loại thư">{MAIL_KIND[k]}</td><td data-label="Gửi khi" className="wa-muted">{WHEN[k]}</td><td data-label="Đã gửi" style={{ textAlign: 'right' }}>{count(k, 'sent')}</td><td data-label="Lỗi" style={{ textAlign: 'right' }}>{count(k, 'failed') ? <StatusBadge tone="danger">{count(k, 'failed')}</StatusBadge> : 0}</td></tr>
              ))}</tbody>
            </table>
          </div>
          <p className="wa-hint">
            {info.lastRun ? <>Lượt kiểm tra gần nhất: {new Date(info.lastRun.at).toLocaleString('vi-VN')} — gửi {info.lastRun.sent}, lỗi {info.lastRun.failed}{info.lastRun.error && !info.lastRun.sent ? ` (${info.lastRun.error})` : ''}.</> : 'Chưa chạy lượt nào.'}
            {' '}Hệ thống tự kiểm tra mỗi 5 phút; cài thêm cron 10 phút trên cPanel để chắc chắn đúng giờ. Chi tiết từng thư xem trong nhật ký của người đăng ký.
          </p>
        </>
      )}
      {canWrite && (
        <div className="wa-mailacts">
          <Button size="sm" loading={working} disabled={!enabled} onClick={() => act({ action: 'run' }, r => `Đã kiểm tra: gửi ${r.sent}, lỗi ${r.failed}${r.error ? ` — ${r.error}` : ''}.`)}><Play size={14} /> Chạy ngay</Button>
          <form className="wa-mailtest" onSubmit={e => { e.preventDefault(); act({ action: 'test', ...test }, () => `Đã gửi thử tới ${test.to}. Kiểm tra cả hộp thư Spam.`); }}>
            <Mail size={15} aria-hidden="true" />
            <input type="email" required value={test.to} placeholder="Email nhận thử" onChange={e => setTest({ ...test, to: e.target.value })} aria-label="Email nhận thử" />
            <select value={test.kind} onChange={e => setTest({ ...test, kind: e.target.value as MailKind })} aria-label="Loại thư">{(Object.keys(MAIL_KIND) as MailKind[]).map(k => <option key={k} value={k}>{MAIL_KIND[k]}</option>)}</select>
            <select value={test.webinarId} onChange={e => setTest({ ...test, webinarId: e.target.value })} aria-label="Webinar">{webinars.map(w => <option key={w.id} value={w.id}>{w.content.title}</option>)}</select>
            <Button size="sm" type="submit" loading={working} disabled={!info?.sender.ready}><Send size={14} /> Gửi thử</Button>
          </form>
        </div>
      )}
      {msg && <p className="wa-hint" role="status">{msg}</p>}
    </Card>
  );
}
