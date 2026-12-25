'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Icon } from './AdminIcons';
import { initials } from './AdminShell';
import { csrfToken, leadStatus, timeAgo, useAdminLeads, type AdminLead } from './adminData';
import { useCan } from './admin/ui';
import { assigneeShort } from '@/lib/lead-assign';

export type { AdminLead };

const tabs = [
  { key: 'all', label: 'Tất cả' },
  { key: 'new', label: 'Mới' },
  { key: 'assigned', label: 'Đã phân công' },
  { key: 'contacted', label: 'Đang trao đổi' },
  { key: 'completed', label: 'Hoàn tất' },
];

const fullDate = (ms: number) =>
  new Date(ms).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function LeadsManager() {
  const { leads, setLeads, loading, error, reload } = useAdminLeads(100);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('all');
  const [source, setSource] = useState<'all' | 'landing'>('all');
  const [selected, setSelected] = useState<AdminLead | null>(null);

  const canWrite = useCan('leads.write');
  // Danh sách người chăm sóc lấy từ máy chủ (Đội ngũ + tài khoản xử lý khách hàng) — lib/lead-assign.ts
  const [assignees, setAssignees] = useState<string[]>([]);
  const [assigneeErr, setAssigneeErr] = useState('');

  const [picking, setPicking] = useState(false); // đang chọn người (phân công mới hoặc đổi người)
  const [pick, setPick] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignMsg, setAssignMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [rowBusy, setRowBusy] = useState('');
  const [rowMsg, setRowMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [status, setStatus] = useState('new');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let live = true;
    fetch('/api/admin/leads/?view=assignees', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
      .then(v => live && setAssignees(Array.isArray(v.assignees) ? v.assignees : []))
      .catch(() => live && setAssigneeErr('Không tải được danh sách nhân sự. Tải lại trang để phân công.'));
    return () => { live = false; };
  }, []);

  // Mở khách khác: nạp lại ô trạng thái / ghi chú, thoát chế độ chọn người
  const selectedId = selected?.id;
  useEffect(() => {
    if (!selected) return;
    setStatus(selected.status || 'new');
    setNote(selected.assigned_note || '');
    setSaveMsg(null);
    setAssignMsg(null);
    setPicking(false);
    setPick(selected.assigned_to || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSelected(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  /** Gửi thay đổi lên máy chủ; chỉ cập nhật giao diện bằng dữ liệu máy chủ trả về (trạng thái có thể được tính lại). */
  async function patchLead(id: string, body: { assigned_to?: string; status?: string; assigned_note?: string }) {
    const res = await fetch('/api/admin/leads/', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() },
      body: JSON.stringify({ id, ...body }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.error || (res.status === 403 ? 'Bạn không có quyền xử lý yêu cầu tư vấn.' : res.status === 401 ? 'Phiên đăng nhập đã hết hạn. Đăng nhập lại rồi thử lại.' : 'Không lưu được. Tải lại trang rồi thử lại.'));
    }
    const saved = data.lead as { assigned_to: string; status: string; assigned_note: string };
    setLeads(prev => prev.map(l => (l.id === id ? { ...l, ...saved } : l)));
    setSelected(cur => (cur && cur.id === id ? { ...cur, ...saved } : cur));
    return { saved, message: String(data.message || 'Đã lưu.') };
  }

  /** Phân công / đổi người / bỏ phân công (assigned_to = '') trong ngăn chi tiết. */
  async function changeAssignee(next: string) {
    if (!selected) return;
    setAssigning(true);
    setAssignMsg(null);
    try {
      const { saved, message } = await patchLead(selected.id, { assigned_to: next });
      setStatus(saved.status); // máy chủ có thể đổi Mới ↔ Đã phân công
      setPicking(false);
      setPick(saved.assigned_to);
      setAssignMsg({ ok: true, text: message });
    } catch (err) {
      setAssignMsg({ ok: false, text: err instanceof Error ? err.message : 'Lỗi cập nhật.' });
    } finally {
      setAssigning(false);
    }
  }

  /** Phân công nhanh ngay trên dòng của bảng. */
  async function quickAssign(l: AdminLead, next: string) {
    setRowBusy(l.id);
    setRowMsg(null);
    try {
      const { message } = await patchLead(l.id, { assigned_to: next });
      setRowMsg({ ok: true, text: `${l.name}: ${message}` });
    } catch (err) {
      setRowMsg({ ok: false, text: `${l.name}: ${err instanceof Error ? err.message : 'Lỗi cập nhật.'}` });
    } finally {
      setRowBusy('');
    }
  }

  async function saveProgress(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      const { saved } = await patchLead(selected.id, { status, assigned_note: note });
      setStatus(saved.status);
      setSaveMsg({ ok: true, text: saved.status !== status ? `Đã lưu. Trạng thái: ${leadStatus[saved.status]?.label || saved.status}.` : 'Đã lưu tiến độ.' });
    } catch (err) {
      setSaveMsg({ ok: false, text: err instanceof Error ? err.message : 'Lỗi cập nhật.' });
    } finally {
      setSaving(false);
    }
  }

  /** Các lựa chọn trong ô chọn người: danh sách nhân sự + người đang phụ trách nếu không còn trong danh sách (dữ liệu cũ). */
  const optionsFor = (current?: string) => (current && !assignees.includes(current) ? [current, ...assignees] : assignees);

  const countBy = (k: string) => (k === 'all' ? leads.length : leads.filter(l => (l.status || 'new') === k).length);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return leads.filter(l => {
      if (tab !== 'all' && (l.status || 'new') !== tab) return false;
      if (source === 'landing' && l.source !== 'phieu-landing') return false;
      if (!q) return true;
      return [l.name, l.phone, l.email, l.service, l.business_type, l.assigned_to].some(v => (v || '').toLowerCase().includes(q));
    });
  }, [leads, query, tab, source]);

  const week = Date.now() - 7 * 86400_000;

  return (
    <div className="adm-leads">
      <div className="adm-stats">
        <article className="adm-card adm-stat tone-amber">
          <span className="adm-stat-label">
            <Icon name="inbox" size={16} /> Tổng yêu cầu
          </span>
          <strong>{leads.length}</strong>
          <span className="adm-stat-foot">
            <em className="up">+{leads.filter(l => l.created_at >= week).length}</em> trong 7 ngày
          </span>
        </article>
        <article className="adm-card adm-stat tone-rose">
          <span className="adm-stat-label">
            <Icon name="bell" size={16} /> Chờ phân công
          </span>
          <strong>{countBy('new')}</strong>
          <span className="adm-stat-foot">Cần liên hệ lại sớm</span>
        </article>
        <article className="adm-card adm-stat tone-violet">
          <span className="adm-stat-label">
            <Icon name="phone" size={16} /> Đang trao đổi
          </span>
          <strong>{countBy('contacted') + countBy('assigned')}</strong>
          <span className="adm-stat-foot">Đã có người phụ trách</span>
        </article>
        <article className="adm-card adm-stat tone-green">
          <span className="adm-stat-label">
            <Icon name="check" size={16} /> Hoàn tất
          </span>
          <strong>{countBy('completed')}</strong>
          <span className="adm-stat-foot">
            {leads.length ? Math.round((countBy('completed') / leads.length) * 100) : 0}% tổng yêu cầu
          </span>
        </article>
      </div>

      <section className="adm-card adm-table-card">
        <div className="adm-toolbar">
          <div className="adm-tabs" role="tablist" aria-label="Lọc theo trạng thái">
            {tabs.map(t => (
              <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}>
                {t.label}
                <span>{countBy(t.key)}</span>
              </button>
            ))}
          </div>
          <div className="adm-toolbar-right">
            <select aria-label="Lọc theo nguồn" value={source} onChange={e => setSource(e.target.value as 'all' | 'landing')}>
              <option value="all">Tất cả nguồn</option>
              <option value="landing">Phiếu báo giá landing</option>
            </select>
            <label className="adm-input-icon">
              <Icon name="search" size={16} />
              <input
                placeholder="Tìm tên, SĐT, dịch vụ…"
                aria-label="Tìm khách hàng"
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
            </label>
            <button type="button" className="adm-btn adm-btn-ghost" onClick={reload} disabled={loading} aria-label="Tải lại danh sách">
              <Icon name="refresh" size={16} /> {loading ? 'Đang tải…' : 'Tải lại'}
            </button>
          </div>
        </div>

        {error && <p className="adm-inline-error">{error}</p>}
        {rowMsg && <p className={rowMsg.ok ? 'adm-ok ld-rowmsg' : 'adm-inline-error ld-rowmsg'} role="status">{rowMsg.text}</p>}

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Khách hàng</th>
                <th>Liên hệ</th>
                <th>Nhu cầu</th>
                <th>Trạng thái</th>
                <th>Phụ trách</th>
                <th>Gửi lúc</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(l => {
                const st = leadStatus[l.status || 'new'] || leadStatus.new;
                return (
                  <tr
                    key={l.id}
                    className={selected?.id === l.id ? 'is-selected' : ''}
                    tabIndex={0}
                    onClick={() => setSelected(l)}
                    onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setSelected(l))}
                    aria-label={`Mở chi tiết ${l.name}`}
                  >
                    <td>
                      <div className="adm-person">
                        <span className="adm-avatar sm">{initials(l.name)}</span>
                        <span>
                          <b>{l.name}</b>
                          {l.business_type && <small>{l.business_type}</small>}
                        </span>
                      </div>
                    </td>
                    <td>
                      {l.phone && <span className="adm-cell-strong">{l.phone}</span>}
                      {l.email && <small>{l.email}</small>}
                    </td>
                    <td>
                      <span className="adm-cell-clip">{l.service || 'Tư vấn chung'}</span>
                    </td>
                    <td>
                      <span className={`adm-pill tone-${st.tone}`}>{st.label}</span>
                    </td>
                    <td onClick={canWrite ? e => e.stopPropagation() : undefined} onKeyDown={canWrite ? e => e.stopPropagation() : undefined}>
                      {canWrite && assignees.length ? (
                        <select
                          className={`ld-rowpick${l.assigned_to ? ' is-set' : ''}`}
                          value={l.assigned_to || ''}
                          disabled={rowBusy === l.id}
                          aria-label={`Người chăm sóc của ${l.name}`}
                          title={l.assigned_to || 'Chưa phân công'}
                          onChange={e => quickAssign(l, e.target.value)}
                        >
                          <option value="">— Chưa phân công —</option>
                          {optionsFor(l.assigned_to).map(m => (
                            <option key={m} value={m}>{assigneeShort(m)}</option>
                          ))}
                        </select>
                      ) : l.assigned_to ? (
                        <span className="adm-cell-strong">{assigneeShort(l.assigned_to)}</span>
                      ) : (
                        <small className="adm-muted">Chưa có</small>
                      )}
                    </td>
                    <td>
                      <small title={fullDate(l.created_at)}>{timeAgo(l.created_at)}</small>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!filtered.length && !loading && (
            <div className="adm-empty">
              <Icon name="inbox" size={28} />
              <p>{query || tab !== 'all' ? 'Không có khách hàng phù hợp bộ lọc.' : 'Chưa có yêu cầu tư vấn nào từ website.'}</p>
            </div>
          )}
        </div>
      </section>

      {/* Ngăn chi tiết trượt từ phải: đầu ngăn gọn (ảnh, tên, giờ gửi, đóng) → các thẻ nội dung cuộn → thanh lưu tiến độ */}
      <div className={`adm-drawer-wrap ${selected ? 'is-open' : ''}`} aria-hidden={!selected}>
        <button className="adm-drawer-scrim" aria-label="Đóng chi tiết" tabIndex={-1} onClick={() => setSelected(null)} />
        <aside className="adm-drawer ld-drawer" role="dialog" aria-modal="true" aria-label="Chi tiết khách hàng">
          {selected && (() => {
            const st = leadStatus[selected.status || 'new'] || leadStatus.new;
            const phoneDigits = (selected.phone || '').replace(/[^\d+]/g, '');
            const zalo = phoneDigits.replace(/^\+84/, '0').replace(/\D/g, '');
            const page = selected.source ? selected.source.replace(/^https?:\/\/[^/]+/, '') || '/' : '';
            const current = selected.assigned_to || '';
            return (
              <>
                <header className="ld-head">
                  {/* Không dùng lớp "lg": trùng với khung màn đăng nhập (admin-login.css → .lg cao 100svh) */}
                  <span className="ld-avatar" aria-hidden="true">{initials(selected.name)}</span>
                  <div className="ld-head__text">
                    <h2 title={selected.name}>{selected.name}</h2>
                    <p>
                      Gửi {timeAgo(selected.created_at)} · {fullDate(selected.created_at)}
                    </p>
                  </div>
                  <span className={`adm-pill tone-${st.tone} ld-head__pill`}>{st.label}</span>
                  <button type="button" className="ld-close" aria-label="Đóng" onClick={() => setSelected(null)}>
                    <Icon name="x" size={18} />
                  </button>
                </header>

                <div className="ld-body">
                  {(selected.phone || selected.email) && (
                    <div className="ld-quick">
                      {selected.phone && (
                        <a className="ld-quick__btn is-call" href={`tel:${phoneDigits}`}>
                          <Icon name="phone" size={16} /> Gọi
                        </a>
                      )}
                      {zalo && (
                        <a className="ld-quick__btn is-zalo" href={`https://zalo.me/${zalo}`} target="_blank" rel="noopener noreferrer">
                          <b aria-hidden="true">Z</b> Zalo
                        </a>
                      )}
                      {selected.email && (
                        <a className="ld-quick__btn" href={`mailto:${selected.email}`}>
                          <Icon name="mail" size={16} /> Email
                        </a>
                      )}
                    </div>
                  )}

                  <section className="ld-card">
                    <h3 className="ld-card__title">Liên hệ</h3>
                    <dl className="ld-dl">
                      <div><dt>Điện thoại</dt><dd>{selected.phone || 'Chưa cung cấp'}</dd></div>
                      <div><dt>Email</dt><dd>{selected.email || 'Chưa cung cấp'}</dd></div>
                      <div><dt>Mô hình</dt><dd>{selected.business_type || '—'}</dd></div>
                      <div><dt>Trang gửi</dt><dd title={selected.source || ''}>{page || '—'}</dd></div>
                    </dl>
                  </section>

                  <section className="ld-card">
                    <h3 className="ld-card__title">Nhu cầu</h3>
                    <p className="ld-need">{selected.service || 'Tư vấn chung'}</p>
                    <blockquote className={`ld-msg${selected.message ? '' : ' is-empty'}`}>{selected.message || 'Khách không để lại lời nhắn.'}</blockquote>
                  </section>

                  <section className="ld-card ld-care" aria-labelledby="ld-care-t">
                    <div className="ld-card__head">
                      <h3 className="ld-card__title" id="ld-care-t">Người chăm sóc</h3>
                      {canWrite && current && !picking && (
                        <div className="ld-care__acts">
                          <button type="button" className="ld-link" disabled={assigning || !assignees.length} onClick={() => { setPick(current); setPicking(true); setAssignMsg(null); }}>
                            Đổi người
                          </button>
                          <button type="button" className="ld-link is-danger" disabled={assigning} onClick={() => changeAssignee('')}>
                            {assigning ? 'Đang lưu…' : 'Bỏ phân công'}
                          </button>
                        </div>
                      )}
                    </div>

                    {current && !picking ? (
                      <div className="ld-person">
                        <span className="ld-person__ava" aria-hidden="true">{initials(assigneeShort(current))}</span>
                        <span className="ld-person__text">
                          <b>{assigneeShort(current)}</b>
                          {current.includes('—') && <small>{current.split('—').slice(1).join('—').trim()}</small>}
                        </span>
                      </div>
                    ) : canWrite ? (
                      <div className="ld-pick">
                        {!current && !picking && <p className="ld-hint">Chưa có người chăm sóc. Chọn một người để giao khách này.</p>}
                        <div className="ld-pick__row">
                          <select
                            value={pick}
                            onChange={e => setPick(e.target.value)}
                            aria-label="Chọn người chăm sóc"
                            disabled={assigning || !assignees.length}
                          >
                            <option value="">— Chọn người chăm sóc —</option>
                            {optionsFor(current).map(m => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="adm-btn adm-btn-primary"
                            disabled={assigning || !pick || pick === current}
                            onClick={() => changeAssignee(pick)}
                          >
                            {assigning ? 'Đang lưu…' : current ? 'Lưu người mới' : 'Phân công'}
                          </button>
                          {picking && (
                            <button type="button" className="adm-btn adm-btn-ghost" disabled={assigning} onClick={() => { setPicking(false); setPick(current); }}>
                              Hủy
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="ld-hint">Chưa có người chăm sóc.</p>
                    )}
                    {assigneeErr && canWrite && <p className="adm-inline-error">{assigneeErr}</p>}
                    {assignMsg && <p className={assignMsg.ok ? 'adm-ok' : 'adm-inline-error'} role="status">{assignMsg.text}</p>}
                  </section>

                  <form id="ld-progress" onSubmit={saveProgress} className="ld-card">
                    <h3 className="ld-card__title">Tiến độ & ghi chú</h3>
                    <div className="ld-field">
                      <span>Trạng thái</span>
                      <div className="adm-segment ld-segment" role="radiogroup" aria-label="Trạng thái xử lý">
                        {Object.entries(leadStatus).map(([k, v]) => (
                          <button type="button" key={k} role="radio" aria-checked={status === k} className={`tone-${v.tone}`} disabled={!canWrite} onClick={() => setStatus(k)}>
                            {v.label}
                          </button>
                        ))}
                      </div>
                      {status === 'assigned' && !current && <small className="ld-hint">Chưa có người chăm sóc: lưu xong sẽ về “Mới”.</small>}
                    </div>
                    <label className="ld-field">
                      <span>Ghi chú nội bộ</span>
                      <textarea
                        rows={3}
                        value={note}
                        maxLength={2000}
                        readOnly={!canWrite}
                        onChange={e => setNote(e.target.value)}
                        placeholder="Ví dụ: Đã hẹn gọi tư vấn DANAVA Studio lúc 14h ngày mai…"
                      />
                    </label>
                  </form>
                </div>

                {canWrite && (
                  <footer className="ld-foot">
                    {saveMsg ? <span className={saveMsg.ok ? 'adm-ok' : 'adm-inline-error'} role="status">{saveMsg.text}</span> : <span />}
                    <button type="submit" form="ld-progress" className="adm-btn adm-btn-primary" disabled={saving}>
                      <Icon name="save" size={16} /> {saving ? 'Đang lưu…' : 'Lưu tiến độ'}
                    </button>
                  </footer>
                )}
              </>
            );
          })()}
        </aside>
      </div>
    </div>
  );
}
