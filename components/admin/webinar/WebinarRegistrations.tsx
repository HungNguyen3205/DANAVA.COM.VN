'use client';
/**
 * Người đăng ký webinar: bảng có lọc + phân trang (máy chủ), hoặc dạng bảng kéo theo trạng thái (kanban).
 * Bấm một người → hộp chi tiết: đổi trạng thái/điểm danh, người phụ trách, ghi chú, chuyển buổi, nhật ký, mở hồ sơ CRM.
 * Xuất CSV theo bộ lọc hiện tại (máy chủ ghi nhật ký thao tác).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Download, KanbanSquare, List, RefreshCw } from 'lucide-react';
import { REG_STATUS, vnDate, vnRange, type RegStatus } from '@/lib/webinar';
import type { Activity, AdminReg, AdminSession } from '@/lib/webinar-db';
import { Button, DataTable, ErrorState, LoadingState, Modal, StatusBadge, type Tone } from '../kit';
import { useCan } from '../ui';
import { errText, wapi } from './api';
import type { AdminWebinar } from './WebinarAdmin';

export const REG_TONE: Record<RegStatus, Tone> = { registered: 'info', confirmed: 'accent', attended: 'success', no_show: 'danger', waitlist: 'warning', cancelled: 'neutral' };
const BOARD: RegStatus[] = ['registered', 'confirmed', 'attended', 'no_show', 'waitlist', 'cancelled'];
const SIZE = 50;

type Page = { items: AdminReg[]; total: number; owners: string[] };

export function WebinarRegistrations({ webinars }: { webinars: AdminWebinar[] }) {
  const canWrite = useCan('leads.write');
  const [f, setF] = useState({ webinar: '', session: '', status: '', owner: '', q: '', campaign: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [view, setView] = useState<'list' | 'board'>('list');
  const [data, setData] = useState<Page | null>(null);
  const [error, setError] = useState('');
  const [sessions, setSessions] = useState<AdminSession[]>([]);
  const [open, setOpen] = useState<AdminReg | null>(null);
  const title = useMemo(() => new Map(webinars.map(w => [w.id, w.content.title])), [webinars]);

  const query = useMemo(() => new URLSearchParams(Object.entries(f).filter(([, v]) => v)), [f]);
  const load = useCallback(() => {
    setError('');
    const q = new URLSearchParams(query);
    q.set('page', String(view === 'board' ? 1 : page)); q.set('size', String(view === 'board' ? 200 : SIZE));
    wapi<Page>(`/registrations/?${q}`).then(setData, e => setError(errText(e)));
  }, [query, page, view]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => {
    // Buổi từ 120 ngày trước: để lọc theo buổi và chuyển buổi
    wapi<{ sessions: AdminSession[] }>(`/sessions/?from=${Date.now() - 120 * 86_400_000}`).then(r => setSessions(r.sessions), () => setSessions([]));
  }, []);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setPage(1); setF({ ...f, [k]: e.target.value, ...(k === 'webinar' ? { session: '' } : {}) }); };
  const pages = data ? Math.max(1, Math.ceil(data.total / SIZE)) : 1;
  const sessionLabel = (s: Pick<AdminSession, 'startsAt' | 'endsAt'>) => `${vnDate(s.startsAt)} · ${vnRange(s.startsAt, s.endsAt)}`;

  return (
    <div className="wa-stack">
      <div className="wa-filters">
        <label className="ldp-field wa-filters__q"><span>Tìm</span><input type="search" value={f.q} placeholder="Tên, số điện thoại, email, mã WB-…" onChange={set('q')} /></label>
        <label className="ldp-field"><span>Webinar</span>
          <select value={f.webinar} onChange={set('webinar')}><option value="">Tất cả</option>{webinars.map(w => <option key={w.id} value={w.id}>{w.content.title}</option>)}</select>
        </label>
        <label className="ldp-field"><span>Buổi</span>
          <select value={f.session} onChange={set('session')}><option value="">Tất cả buổi</option>
            {sessions.filter(s => !f.webinar || s.webinarId === f.webinar).map(s => <option key={s.id} value={s.id}>{sessionLabel(s)}{f.webinar ? '' : ` — ${title.get(s.webinarId) || ''}`}</option>)}
          </select>
        </label>
        {view === 'list' && <label className="ldp-field"><span>Trạng thái</span>
          <select value={f.status} onChange={set('status')}><option value="">Tất cả</option>{BOARD.map(s => <option key={s} value={s}>{REG_STATUS[s]}</option>)}</select>
        </label>}
        <label className="ldp-field"><span>Phụ trách</span>
          <select value={f.owner} onChange={set('owner')}><option value="">Tất cả</option><option value="-">Chưa giao</option>{data?.owners.map(o => <option key={o} value={o}>{o}</option>)}</select>
        </label>
        <label className="ldp-field"><span>Chiến dịch</span><input type="search" value={f.campaign} placeholder="utm_campaign" onChange={set('campaign')} /></label>
        <label className="ldp-field"><span>Đăng ký từ</span><input type="date" value={f.from} onChange={set('from')} /></label>
        <label className="ldp-field"><span>đến</span><input type="date" value={f.to} onChange={set('to')} /></label>
      </div>
      <div className="wa-bar">
        <span className="wa-bar__count">{data ? <><b>{data.total}</b> người đăng ký</> : '…'}</span>
        <div className="wa-seg" role="group" aria-label="Kiểu xem">
          <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}><List size={15} /> Danh sách</button>
          <button type="button" aria-pressed={view === 'board'} onClick={() => { setView('board'); setF({ ...f, status: '' }); }}><KanbanSquare size={15} /> Theo trạng thái</button>
        </div>
        <Button size="sm" onClick={load}><RefreshCw size={14} /> Tải lại</Button>
        <a className="ax-btn ax-btn--secondary ax-btn--sm" href={`/api/admin/webinar/registrations/?${query}&export=csv`}><Download size={14} /> Xuất CSV</a>
      </div>

      {error ? <ErrorState retry={load}>{error}</ErrorState> : !data ? <LoadingState /> : view === 'board' ? (
        <div className="wa-board">
          {BOARD.map(st => {
            const items = data.items.filter(r => r.status === st);
            return (
              <section key={st} className="wa-board__col" aria-label={REG_STATUS[st]}>
                <h3><StatusBadge tone={REG_TONE[st]}>{REG_STATUS[st]}</StatusBadge><i>{items.length}</i></h3>
                {items.map(r => (
                  <button key={r.id} type="button" className="wa-card" onClick={() => setOpen(r)}>
                    <b>{r.name}</b>
                    <small>{title.get(r.webinarId) || ''}</small>
                    <small>{sessionLabel(r)}</small>
                    {r.owner && <em>{r.owner}</em>}
                  </button>
                ))}
                {!items.length && <p className="wa-empty">Trống</p>}
              </section>
            );
          })}
          {data.total > data.items.length && <p className="wa-hint">Đang hiện {data.items.length}/{data.total} người mới nhất. Lọc theo webinar hoặc buổi để xem đủ.</p>}
        </div>
      ) : (
        <>
          <DataTable caption="Người đăng ký webinar" rows={data.items} rowKey={r => r.id} onRowClick={setOpen}
            empty={<p className="wa-empty">Chưa có ai đăng ký khớp bộ lọc.</p>}
            columns={[
              { key: 'n', header: 'Người đăng ký', primary: true, cell: r => <span className="wa-person"><b>{r.name}</b><small>{r.phone}{r.extra.company ? ` · ${r.extra.company}` : ''}</small></span> },
              { key: 'w', header: 'Webinar / buổi', cell: r => <span className="wa-person"><span>{title.get(r.webinarId) || '—'}</span><small>{sessionLabel(r)}</small></span> },
              { key: 'st', header: 'Trạng thái', cell: r => <StatusBadge tone={REG_TONE[r.status]}>{REG_STATUS[r.status]}</StatusBadge> },
              { key: 'src', header: 'Nguồn', hideOnMobile: true, cell: r => r.source || 'Trực tiếp' },
              { key: 'o', header: 'Phụ trách', hideOnMobile: true, cell: r => r.owner || <span className="wa-muted">Chưa giao</span> },
              { key: 'c', header: 'Mã', hideOnMobile: true, cell: r => <code>{r.code}</code> }
            ]} />
          {pages > 1 && (
            <div className="wa-pager">
              <Button size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Trước</Button>
              <span>Trang {page}/{pages}</span>
              <Button size="sm" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Sau</Button>
            </div>
          )}
        </>
      )}
      {open && <RegDetail reg={open} webinarTitle={title.get(open.webinarId) || ''} sessions={sessions.filter(s => s.webinarId === open.webinarId)} canWrite={canWrite}
        onClose={() => setOpen(null)} onSaved={() => { setOpen(null); load(); }} />}
    </div>
  );
}

function RegDetail({ reg, webinarTitle, sessions, canWrite, onClose, onSaved }: {
  reg: AdminReg; webinarTitle: string; sessions: AdminSession[]; canWrite: boolean; onClose: () => void; onSaved: () => void;
}) {
  const [v, setV] = useState({ status: reg.status, owner: reg.owner, note: reg.note, sessionId: reg.sessionId, log: '' });
  const [acts, setActs] = useState<Activity[] | null>(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => { wapi<{ activities: Activity[] }>(`/registrations/?activities=${encodeURIComponent(reg.id)}`).then(r => setActs(r.activities), () => setActs([])); }, [reg.id]);
  const changed = v.status !== reg.status || v.owner !== reg.owner || v.note !== reg.note || v.sessionId !== reg.sessionId || v.log.trim();
  const save = async () => {
    setBusy(true); setErr('');
    try {
      await wapi('/registrations/', 'PUT', { id: reg.id, ...(v.status !== reg.status && { status: v.status }), owner: v.owner, note: v.note, ...(v.sessionId !== reg.sessionId && { sessionId: v.sessionId }), log: v.log.trim() });
      onSaved();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  const info: [string, string][] = [
    ['Số điện thoại', reg.phone], ['Email', reg.email], ['Doanh nghiệp', reg.extra.company], ['Mô hình', reg.extra.model], ['Tỉnh/thành', reg.extra.province],
    ['Số cơ sở', reg.extra.branches], ['Quy mô', reg.extra.members], ['Phần mềm đang dùng', reg.extra.software], ['Cần tư vấn', reg.extra.need],
    ['Nội dung quan tâm', reg.extra.interest || ''], ['Câu hỏi gửi trước', reg.extra.question || ''], ['Nhận thông tin', reg.extra.marketing ? 'Đồng ý' : ''],
    ['Nguồn', reg.source || 'Trực tiếp'], ['Chiến dịch', reg.utm.utm_campaign || ''], ['Đăng ký lúc', new Date(reg.createdAt).toLocaleString('vi-VN')]
  ];
  return (
    <Modal open onOpenChange={o => !o && onClose()} size="lg" title={reg.name} description={<>{webinarTitle} · mã <code>{reg.code}</code></>}
      footer={<>
        {reg.crmId && <Link className="ax-btn ax-btn--ghost ax-btn--md" href={`/admin/crm/?id=${encodeURIComponent(reg.crmId)}`}>Mở hồ sơ CRM</Link>}
        <Button onClick={onClose}>Đóng</Button>
        {canWrite && <Button variant="primary" loading={busy} disabled={!changed} onClick={save}>Lưu thay đổi</Button>}
      </>}>
      <div className="wa-detail">
        <dl className="wa-info">{info.filter(([, x]) => x).map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
        <div className="ldp-form">
          <label className="ldp-field"><span>Trạng thái / điểm danh</span>
            <select value={v.status} disabled={!canWrite} onChange={e => setV({ ...v, status: e.target.value as RegStatus })}>{BOARD.map(s => <option key={s} value={s}>{REG_STATUS[s]}</option>)}</select>
          </label>
          <label className="ldp-field"><span>Người phụ trách</span><input value={v.owner} maxLength={80} disabled={!canWrite} placeholder="Tên nhân viên" onChange={e => setV({ ...v, owner: e.target.value })} /></label>
          <label className="ldp-field ldp-field--wide"><span>Buổi tham gia</span>
            <select value={v.sessionId} disabled={!canWrite} onChange={e => setV({ ...v, sessionId: e.target.value })}>
              {!sessions.some(s => s.id === reg.sessionId) && <option value={reg.sessionId}>{vnDate(reg.startsAt)} · {vnRange(reg.startsAt, reg.endsAt)}</option>}
              {sessions.map(s => <option key={s.id} value={s.id} disabled={s.status === 'cancelled' && s.id !== reg.sessionId}>{vnDate(s.startsAt)} · {vnRange(s.startsAt, s.endsAt)} — {s.taken}/{s.capacity} suất{s.status === 'cancelled' ? ' (đã huỷ)' : ''}</option>)}
            </select>
          </label>
          <label className="ldp-field ldp-field--wide"><span>Ghi chú</span><textarea rows={2} value={v.note} maxLength={1000} disabled={!canWrite} onChange={e => setV({ ...v, note: e.target.value })} /></label>
          {canWrite && <label className="ldp-field ldp-field--wide"><span>Thêm vào nhật ký chăm sóc</span><input value={v.log} maxLength={500} placeholder="vd. Đã gọi xác nhận, khách hẹn tham gia" onChange={e => setV({ ...v, log: e.target.value })} /></label>}
        </div>
        {err && <p className="ldp-err" role="alert">{err}</p>}
        <h4 className="wa-sub">Nhật ký</h4>
        {!acts ? <LoadingState rows={2} /> : !acts.length ? <p className="wa-empty">Chưa có hoạt động.</p> : (
          <ol className="wa-log">{acts.map(a => <li key={a.id}><time>{new Date(a.createdAt).toLocaleString('vi-VN')}</time><span>{a.text}</span>{a.actor && <small>{a.actor}</small>}</li>)}</ol>
        )}
      </div>
    </Modal>
  );
}
