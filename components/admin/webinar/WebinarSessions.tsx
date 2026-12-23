'use client';
/**
 * Lịch buổi webinar: xem buổi sắp tới / đã qua, tạo buổi một lần, tạo ngay buổi định kỳ còn thiếu,
 * sửa giờ, sức chứa, link Google Meet, ghi chú, đóng/mở/huỷ. Máy chủ kiểm tra trùng giờ và quyền.
 */
import { useCallback, useEffect, useState } from 'react';
import { CalendarPlus, Repeat, Video } from 'lucide-react';
import { SESSION_STATUS, scheduleText, vnDate, vnRange, type SessionStatus } from '@/lib/webinar';
import type { AdminSession } from '@/lib/webinar-db';
import { Button, DataTable, ErrorState, LoadingState, Modal, StatusBadge, type Tone } from '../kit';
import { useCan } from '../ui';
import { errText, fromLocalInput, toLocalInput, wapi } from './api';
import type { AdminWebinar } from './WebinarAdmin';

const TONE: Record<SessionStatus, Tone> = { open: 'success', closed: 'warning', cancelled: 'neutral' };
type Draft = { id?: string; webinarId: string; start: string; minutes: number; capacity: number; meetUrl: string; note: string; status: SessionStatus };

export function WebinarSessions({ webinars }: { webinars: AdminWebinar[] }) {
  const canDraft = useCan('content.draft'), canLeads = useCan('leads.write');
  const canWrite = canDraft || canLeads;
  const [webinar, setWebinar] = useState(webinars[0]?.id || '');
  const [past, setPast] = useState(false);
  const [rows, setRows] = useState<AdminSession[] | null>(null);
  const [error, setError] = useState(''), [msg, setMsg] = useState('');
  const [edit, setEdit] = useState<Draft | null>(null);
  const w = webinars.find(x => x.id === webinar);

  const load = useCallback(() => {
    setError('');
    const now = Date.now();
    const q = new URLSearchParams({ from: String(past ? now - 180 * 86_400_000 : now - 3 * 3600_000) });
    if (past) q.set('to', String(now));
    if (webinar) q.set('webinar', webinar);
    wapi<{ sessions: AdminSession[] }>(`/sessions/?${q}`).then(r => setRows(past ? [...r.sessions].reverse() : r.sessions), e => setError(errText(e)));
  }, [webinar, past]);
  useEffect(load, [load]);

  const generate = async () => {
    if (!w) return;
    setMsg('');
    try {
      const r = await wapi<{ added: number }>('/sessions/', 'POST', { action: 'generate', webinarId: w.id });
      setMsg(r.added ? `Đã tạo thêm ${r.added} buổi theo lịch định kỳ.` : 'Lịch định kỳ đã đủ buổi, không cần tạo thêm.');
      load();
    } catch (e) { setMsg(errText(e)); }
  };
  const newDraft = (): Draft => ({ webinarId: webinar, start: '', minutes: w?.content.durationMin || 45, capacity: w?.content.schedule.capacity || 20, meetUrl: '', note: '', status: 'open' });
  const editDraft = (s: AdminSession): Draft => ({ id: s.id, webinarId: s.webinarId, start: toLocalInput(s.startsAt), minutes: Math.round((s.endsAt - s.startsAt) / 60_000), capacity: s.capacity, meetUrl: s.meetUrl, note: s.note, status: s.status });

  return (
    <div className="wa-stack">
      <div className="wa-bar">
        <label className="ldp-field wa-bar__pick"><span>Webinar</span>
          <select value={webinar} onChange={e => setWebinar(e.target.value)}>{webinars.map(x => <option key={x.id} value={x.id}>{x.content.title}</option>)}</select>
        </label>
        <div className="wa-seg" role="group" aria-label="Thời gian">
          <button type="button" aria-pressed={!past} onClick={() => setPast(false)}>Sắp tới</button>
          <button type="button" aria-pressed={past} onClick={() => setPast(true)}>Đã qua</button>
        </div>
        {canWrite && w && <>
          {w.content.recurring && <Button size="sm" onClick={generate}><Repeat size={14} /> Tạo buổi định kỳ còn thiếu</Button>}
          <Button size="sm" variant="primary" onClick={() => setEdit(newDraft())}><CalendarPlus size={14} /> Thêm buổi</Button>
        </>}
      </div>
      {w && <p className="wa-hint">{w.content.recurring ? <>Lịch định kỳ: <b>{scheduleText(w.content.schedule)}</b>, {w.content.schedule.capacity} suất/buổi, tạo sẵn {w.content.schedule.weeksAhead} tuần. Đổi ở tab Nội dung webinar → Lịch định kỳ.</> : 'Webinar này không có lịch định kỳ: thêm từng buổi bằng nút Thêm buổi.'}</p>}
      {msg && <p className="wa-hint" role="status">{msg}</p>}
      {error ? <ErrorState retry={load}>{error}</ErrorState> : !rows ? <LoadingState /> : (
        <DataTable caption="Các buổi webinar" rows={rows} rowKey={r => r.id} onRowClick={canWrite ? r => setEdit(editDraft(r)) : undefined}
          empty={<p className="wa-empty">{past ? 'Chưa có buổi nào đã diễn ra.' : 'Chưa có buổi sắp tới.'}</p>}
          columns={[
            { key: 'd', header: 'Ngày', primary: true, cell: r => <span className="wa-person"><b>{vnDate(r.startsAt)}</b><small>{vnRange(r.startsAt, r.endsAt)}{r.slotAt ? ' · đã dời giờ' : ''}</small></span> },
            { key: 'seat', header: 'Suất', cell: r => <span className="wa-seats"><i style={{ width: `${Math.min(100, (r.taken / r.capacity) * 100)}%` }} /><b>{r.taken}/{r.capacity}</b>{r.waitlist ? <small> +{r.waitlist} chờ</small> : null}</span> },
            { key: 'st', header: 'Trạng thái', cell: r => <StatusBadge tone={TONE[r.status]}>{SESSION_STATUS[r.status]}</StatusBadge> },
            { key: 'meet', header: 'Google Meet', hideOnMobile: true, cell: r => r.meetUrl ? <a href={r.meetUrl} target="_blank" rel="noopener noreferrer" className="wa-link"><Video size={14} /> Mở link</a> : <span className="wa-muted">Chưa có</span> },
            { key: 'n', header: 'Ghi chú', hideOnMobile: true, cell: r => r.note || '' }
          ]} />
      )}
      {edit && <SessionEditor draft={edit} title={webinars.find(x => x.id === edit.webinarId)?.content.title || ''} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
    </div>
  );
}

function SessionEditor({ draft, title, onClose, onSaved }: { draft: Draft; title: string; onClose: () => void; onSaved: () => void }) {
  const [v, setV] = useState(draft);
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const save = async () => {
    const startsAt = fromLocalInput(v.start);
    if (!startsAt) return setErr('Chọn ngày giờ bắt đầu.');
    setBusy(true); setErr('');
    try {
      const body = { webinarId: v.webinarId, startsAt, endsAt: startsAt + v.minutes * 60_000, capacity: v.capacity, meetUrl: v.meetUrl.trim(), note: v.note, status: v.status };
      await wapi('/sessions/', v.id ? 'PUT' : 'POST', v.id ? { id: v.id, ...body } : body);
      onSaved();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open onOpenChange={o => !o && onClose()} title={v.id ? 'Sửa buổi' : 'Thêm buổi'} description={title}
      footer={<><Button onClick={onClose}>Huỷ</Button><Button variant="primary" loading={busy} onClick={save}>Lưu buổi</Button></>}>
      <div className="ldp-form">
        <label className="ldp-field"><span>Bắt đầu (giờ Việt Nam)</span><input type="datetime-local" value={v.start} onChange={e => setV({ ...v, start: e.target.value })} /></label>
        <label className="ldp-field"><span>Thời lượng (phút)</span><input type="number" min={15} max={480} value={v.minutes} onChange={e => setV({ ...v, minutes: Math.max(15, Number(e.target.value) || 45) })} /></label>
        <label className="ldp-field"><span>Sức chứa (người)</span><input type="number" min={1} max={1000} value={v.capacity} onChange={e => setV({ ...v, capacity: Math.max(1, Number(e.target.value) || 1) })} /></label>
        <label className="ldp-field"><span>Trạng thái</span>
          <select value={v.status} onChange={e => setV({ ...v, status: e.target.value as SessionStatus })}>{Object.entries(SESSION_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </label>
        <label className="ldp-field ldp-field--wide"><span>Link Google Meet</span><input type="url" value={v.meetUrl} placeholder="https://meet.google.com/…" onChange={e => setV({ ...v, meetUrl: e.target.value })} /><small>Chỉ người quản trị thấy; gửi cho khách ở bước nhắc lịch.</small></label>
        <label className="ldp-field ldp-field--wide"><span>Ghi chú nội bộ</span><input value={v.note} maxLength={300} onChange={e => setV({ ...v, note: e.target.value })} /></label>
      </div>
      {v.status === 'cancelled' && draft.status !== 'cancelled' && <p className="wa-hint">Huỷ buổi sẽ ẩn buổi khỏi form đăng ký. Người đã đăng ký vẫn giữ nguyên để bạn liên hệ dời buổi.</p>}
      {err && <p className="ldp-err" role="alert">{err}</p>}
    </Modal>
  );
}
