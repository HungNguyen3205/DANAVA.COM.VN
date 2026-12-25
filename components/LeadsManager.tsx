'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Icon } from './AdminIcons';
import { initials } from './AdminShell';
import { csrfToken, leadStatus, timeAgo, useAdminLeads, type AdminLead } from './adminData';
import { useCan } from './admin/ui';
import { Button, Modal, ask } from './admin/kit';
import { Pencil, RotateCcw, Trash2, UserPlus } from 'lucide-react';
import { assigneeShort } from '@/lib/lead-assign';
import { LEAD_EDIT_FIELDS, LEAD_MANUAL_SOURCE, cleanLeadInfo, type LeadInfo } from '@/lib/lead-edit';

export type { AdminLead };

type TrashLead = AdminLead & { deleted_at?: number };
type Msg = { ok: boolean; text: string; undoId?: string; undoName?: string };

const emptyInfo = (): LeadInfo => ({ name: '', phone: '', email: '', business_type: '', service: '', message: '' });
const infoOf = (l: AdminLead): LeadInfo => ({
  name: l.name || '', phone: l.phone || '', email: l.email || '', business_type: l.business_type || '', service: l.service || '', message: l.message || '',
});

/** Lỗi chung khi máy chủ từ chối (không có thông báo riêng). */
const httpError = (status: number, fallback: string) =>
  status === 403 ? 'Bạn không có quyền thực hiện thao tác này.' : status === 401 ? 'Phiên đăng nhập đã hết hạn. Đăng nhập lại rồi thử lại.' : status === 413 ? 'Nội dung quá dài.' : fallback;

/** Gọi API Yêu cầu tư vấn (có mã CSRF). Chỉ trả về khi máy chủ báo ok, ngược lại ném lỗi tiếng Việt. */
async function leadsApi(method: 'POST' | 'PATCH' | 'DELETE', body: Record<string, unknown>) {
  const res = await fetch('/api/admin/leads/', {
    method,
    headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new Error(data.error || httpError(res.status, 'Không lưu được. Tải lại trang rồi thử lại.'));
  return data;
}

/** Các ô thông tin khách — dùng chung cho "Sửa thông tin" (trong ngăn) và "Thêm yêu cầu" (hộp thoại). */
function LeadFields({ value, onChange, disabled, idPrefix }: { value: LeadInfo; onChange: (v: LeadInfo) => void; disabled?: boolean; idPrefix: string }) {
  const set = (k: keyof LeadInfo) => (e: { target: { value: string } }) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="ld-form">
      <label className="ld-field ld-form__full">
        <span>Họ tên <em>*</em></span>
        <input id={`${idPrefix}-name`} value={value.name} onChange={set('name')} maxLength={150} required disabled={disabled} autoComplete="off" />
      </label>
      <label className="ld-field">
        <span>Điện thoại <em>*</em></span>
        <input value={value.phone} onChange={set('phone')} maxLength={25} inputMode="tel" required disabled={disabled} autoComplete="off" placeholder="0935 917 677" />
      </label>
      <label className="ld-field">
        <span>Email</span>
        <input type="email" value={value.email} onChange={set('email')} maxLength={200} disabled={disabled} autoComplete="off" />
      </label>
      <label className="ld-field ld-form__full">
        <span>Mô hình kinh doanh</span>
        <input value={value.business_type} onChange={set('business_type')} maxLength={150} disabled={disabled} placeholder="Ví dụ: Phòng gym, CLB Yoga…" />
      </label>
      <label className="ld-field ld-form__full">
        <span>Nhu cầu / dịch vụ</span>
        <input value={value.service} onChange={set('service')} maxLength={200} disabled={disabled} placeholder="Ví dụ: Phần mềm quản lý phòng tập" />
      </label>
      <label className="ld-field ld-form__full">
        <span>Lời nhắn của khách</span>
        <textarea rows={4} value={value.message} onChange={set('message')} maxLength={5000} disabled={disabled} />
      </label>
    </div>
  );
}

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
  const [source, setSource] = useState<'all' | 'landing' | 'manual'>('all');
  const [selected, setSelected] = useState<AdminLead | null>(null);

  const canWrite = useCan('leads.write');
  // Xóa vĩnh viễn (chỉ trong Thùng rác): quyền quản trị hệ thống — app/api/admin/leads/route.ts → PURGE_PERMISSION
  const canPurge = useCan('system.manage');

  // Sửa thông tin khách trong ngăn chi tiết
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<LeadInfo>(emptyInfo);
  const [editBusy, setEditBusy] = useState(false);
  const [editMsg, setEditMsg] = useState<Msg | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Thêm yêu cầu nhập tay
  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState<LeadInfo>(emptyInfo);
  const [addAssignee, setAddAssignee] = useState('');
  const [addBusy, setAddBusy] = useState(false);
  const [addErr, setAddErr] = useState('');

  // Thùng rác (xóa mềm)
  const [view, setView] = useState<'list' | 'trash'>('list');
  const [trash, setTrash] = useState<TrashLead[]>([]);
  const [trashLoading, setTrashLoading] = useState(false);
  const [trashErr, setTrashErr] = useState('');
  const [trashBusy, setTrashBusy] = useState('');
  const [purgeTarget, setPurgeTarget] = useState<TrashLead | null>(null);
  const [purgeText, setPurgeText] = useState('');
  // Danh sách người chăm sóc lấy từ máy chủ (Đội ngũ + tài khoản xử lý khách hàng) — lib/lead-assign.ts
  const [assignees, setAssignees] = useState<string[]>([]);
  const [assigneeErr, setAssigneeErr] = useState('');

  const [picking, setPicking] = useState(false); // đang chọn người (phân công mới hoặc đổi người)
  const [pick, setPick] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignMsg, setAssignMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [rowBusy, setRowBusy] = useState('');
  const [rowMsg, setRowMsg] = useState<Msg | null>(null);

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
    setEditing(false);
    setEditMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  /** Tải Thùng rác (chỉ người xử lý được khách hàng mới thấy). */
  async function loadTrash() {
    setTrashLoading(true);
    setTrashErr('');
    try {
      const res = await fetch('/api/admin/leads/?view=trash&limit=500', { cache: 'no-store' });
      if (!res.ok) throw new Error();
      setTrash((await res.json()).leads || []);
    } catch {
      setTrashErr('Không tải được Thùng rác. Thử lại sau.');
    } finally {
      setTrashLoading(false);
    }
  }
  useEffect(() => {
    if (canWrite) void loadTrash();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canWrite]);

  useEffect(() => {
    if (!selected) return;
    // Đang mở hộp thoại (xác nhận xóa…) thì Esc chỉ đóng hộp thoại, không đóng ngăn
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('.ax-dialog') && setSelected(null);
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

  /** Lưu thông tin khách đã sửa. Giao diện chỉ đổi theo dữ liệu máy chủ trả về. */
  async function saveInfo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    const clean = cleanLeadInfo(form);
    if (typeof clean === 'string') { setEditMsg({ ok: false, text: clean }); return; }
    setEditBusy(true);
    setEditMsg(null);
    try {
      const data = await leadsApi('PATCH', { id: selected.id, info: clean });
      const saved = data.lead as AdminLead;
      const patch: Partial<AdminLead> = {};
      for (const f of LEAD_EDIT_FIELDS) (patch as Record<string, string>)[f] = (saved as Record<string, unknown>)[f] as string ?? '';
      setLeads(prev => prev.map(l => (l.id === selected.id ? { ...l, ...patch } : l)));
      setSelected(cur => (cur && cur.id === selected.id ? { ...cur, ...patch } : cur));
      setEditing(false);
      setEditMsg({ ok: true, text: String(data.message || 'Đã lưu thông tin khách.') });
    } catch (err) {
      setEditMsg({ ok: false, text: err instanceof Error ? err.message : 'Lỗi cập nhật.' });
    } finally {
      setEditBusy(false);
    }
  }

  /** Thêm yêu cầu nhập tay (khách gọi điện…). */
  async function addLead(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const clean = cleanLeadInfo(addForm);
    if (typeof clean === 'string') { setAddErr(clean); return; }
    setAddBusy(true);
    setAddErr('');
    try {
      const data = await leadsApi('POST', { ...clean, assigned_to: addAssignee });
      const lead = { ...(data.lead as AdminLead), created_at: Number(data.lead.created_at) };
      setLeads(prev => [lead, ...prev.filter(l => l.id !== lead.id)]);
      setAddOpen(false);
      setView('list');
      setTab('all');
      setRowMsg({ ok: true, text: `Đã thêm yêu cầu của ${lead.name}.` });
      setSelected(lead);
    } catch (err) {
      setAddErr(err instanceof Error ? err.message : 'Không lưu được.');
    } finally {
      setAddBusy(false);
    }
  }

  function openAdd() {
    setAddForm(emptyInfo());
    setAddAssignee('');
    setAddErr('');
    setAddOpen(true);
  }

  /** Xóa mềm: chuyển vào Thùng rác (khôi phục được). */
  async function deleteLead(l: AdminLead) {
    const ok = await ask(`Xóa yêu cầu của ${l.name}?`, {
      tone: 'danger',
      confirmLabel: 'Chuyển vào Thùng rác',
      body: 'Yêu cầu sẽ được chuyển vào Thùng rác và ẩn khỏi danh sách, số liệu, thông báo. Có thể khôi phục lại bất cứ lúc nào.',
    });
    if (!ok) return;
    setDeleting(true);
    try {
      await leadsApi('DELETE', { id: l.id });
      setLeads(prev => prev.filter(x => x.id !== l.id));
      setSelected(cur => (cur && cur.id === l.id ? null : cur));
      setRowMsg({ ok: true, text: `Đã chuyển yêu cầu của ${l.name} vào Thùng rác.`, undoId: l.id, undoName: l.name });
      void loadTrash();
    } catch (err) {
      setEditMsg({ ok: false, text: err instanceof Error ? err.message : 'Không xóa được.' });
    } finally {
      setDeleting(false);
    }
  }

  /** Khôi phục từ Thùng rác về trạng thái cũ, rồi tải lại danh sách từ máy chủ. */
  async function restore(id: string, name: string) {
    setTrashBusy(id);
    try {
      await leadsApi('PATCH', { id, action: 'restore' });
      setTrash(prev => prev.filter(x => x.id !== id));
      setRowMsg({ ok: true, text: `Đã khôi phục yêu cầu của ${name}.` });
      await reload();
    } catch (err) {
      setRowMsg({ ok: false, text: err instanceof Error ? err.message : 'Không khôi phục được.' });
    } finally {
      setTrashBusy('');
    }
  }

  /** Xóa vĩnh viễn (chỉ trong Thùng rác, quyền quản trị hệ thống): phải gõ đúng chữ XÓA để xác nhận. */
  async function purge() {
    if (!purgeTarget) return;
    const t = purgeTarget;
    setTrashBusy(t.id);
    try {
      await leadsApi('DELETE', { id: t.id, permanent: true });
      setTrash(prev => prev.filter(x => x.id !== t.id));
      setPurgeTarget(null);
      setRowMsg({ ok: true, text: `Đã xóa vĩnh viễn yêu cầu của ${t.name}.` });
    } catch (err) {
      setRowMsg({ ok: false, text: err instanceof Error ? err.message : 'Không xóa được.' });
      setPurgeTarget(null);
    } finally {
      setTrashBusy('');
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
      if (source === 'manual' && l.source !== LEAD_MANUAL_SOURCE) return false;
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
        {view === 'trash' ? (
          <div className="adm-toolbar ld-trashbar">
            <div className="ld-trashbar__title">
              <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setView('list')}>
                <Icon name="arrow" size={16} /> Danh sách
              </button>
              <span>
                <b><Trash2 size={16} aria-hidden="true" /> Thùng rác</b>
                <small>Yêu cầu đã xóa — ẩn khỏi danh sách, số liệu và thông báo. Khôi phục được bất cứ lúc nào.</small>
              </span>
            </div>
            <button type="button" className="adm-btn adm-btn-ghost" onClick={loadTrash} disabled={trashLoading}>
              <Icon name="refresh" size={16} /> {trashLoading ? 'Đang tải…' : 'Tải lại'}
            </button>
          </div>
        ) : (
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
            {canWrite && (
              <button type="button" className="adm-btn adm-btn-primary ld-addbtn" onClick={openAdd}>
                <Icon name="plus" size={16} /> Thêm yêu cầu
              </button>
            )}
            <select aria-label="Lọc theo nguồn" value={source} onChange={e => setSource(e.target.value as 'all' | 'landing' | 'manual')}>
              <option value="all">Tất cả nguồn</option>
              <option value="landing">Phiếu báo giá landing</option>
              <option value="manual">Nhập tay trong admin</option>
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
            {canWrite && (
              <button type="button" className="adm-btn adm-btn-ghost ld-trashbtn" onClick={() => { setView('trash'); void loadTrash(); }} aria-label={`Thùng rác: ${trash.length} yêu cầu`}>
                <Trash2 size={16} aria-hidden="true" /> Thùng rác{trash.length ? <span className="ld-count">{trash.length}</span> : null}
              </button>
            )}
          </div>
        </div>
        )}

        {view === 'list' && error && <p className="adm-inline-error">{error}</p>}
        {view === 'trash' && trashErr && <p className="adm-inline-error">{trashErr}</p>}
        {rowMsg && (
          <p className={rowMsg.ok ? 'adm-ok ld-rowmsg' : 'adm-inline-error ld-rowmsg'} role="status">
            {rowMsg.text}
            {rowMsg.undoId && (
              <button type="button" className="ld-link" disabled={!!trashBusy} onClick={() => void restore(rowMsg.undoId!, rowMsg.undoName || 'khách')}>
                <RotateCcw size={14} aria-hidden="true" /> Hoàn tác
              </button>
            )}
          </p>
        )}

        {view === 'trash' ? (
          <div className="adm-table-wrap">
            <table className="adm-table ld-trash">
              <thead>
                <tr>
                  <th>Khách hàng</th>
                  <th>Liên hệ</th>
                  <th>Nhu cầu</th>
                  <th>Trạng thái trước khi xóa</th>
                  <th>Đã xóa</th>
                  <th><span className="ax-sr">Thao tác</span></th>
                </tr>
              </thead>
              <tbody>
                {trash.map(l => {
                  const st = leadStatus[l.status || 'new'] || leadStatus.new;
                  return (
                    <tr key={l.id}>
                      <td>
                        <div className="adm-person">
                          <span className="adm-avatar sm">{initials(l.name)}</span>
                          <span>
                            <b>{l.name}</b>
                            <small>Gửi {fullDate(l.created_at)}</small>
                          </span>
                        </div>
                      </td>
                      <td>
                        {l.phone && <span className="adm-cell-strong">{l.phone}</span>}
                        {l.email && <small>{l.email}</small>}
                      </td>
                      <td><span className="adm-cell-clip">{l.service || 'Tư vấn chung'}</span></td>
                      <td><span className={`adm-pill tone-${st.tone}`}>{st.label}</span></td>
                      <td><small title={l.deleted_at ? fullDate(l.deleted_at) : ''}>{l.deleted_at ? timeAgo(l.deleted_at) : '—'}</small></td>
                      <td>
                        <div className="ld-trash__acts">
                          <button type="button" className="adm-btn adm-btn-ghost" disabled={trashBusy === l.id} onClick={() => restore(l.id, l.name)}>
                            <RotateCcw size={15} aria-hidden="true" /> {trashBusy === l.id ? 'Đang xử lý…' : 'Khôi phục'}
                          </button>
                          {canPurge && (
                            <button type="button" className="ld-link is-danger" disabled={trashBusy === l.id} onClick={() => { setPurgeText(''); setPurgeTarget(l); }}>
                              Xóa vĩnh viễn
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!trash.length && !trashLoading && (
              <div className="adm-empty">
                <Trash2 size={28} aria-hidden="true" />
                <p>Thùng rác trống.</p>
              </div>
            )}
          </div>
        ) : (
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
        )}
      </section>

      {/* Thêm yêu cầu nhập tay (khách gọi điện, gặp trực tiếp…) */}
      <Modal
        open={addOpen}
        onOpenChange={o => !addBusy && setAddOpen(o)}
        title="Thêm yêu cầu tư vấn"
        description="Nhập tay khách gọi điện hoặc gặp trực tiếp. Nguồn sẽ ghi “Nhập tay trong admin”."
        size="md"
        footer={<>
          <Button variant="ghost" onClick={() => setAddOpen(false)} disabled={addBusy}>Hủy</Button>
          <Button variant="primary" type="submit" form="ld-add" loading={addBusy}><UserPlus size={16} aria-hidden="true" /> Thêm yêu cầu</Button>
        </>}
      >
        <form id="ld-add" onSubmit={addLead} className="ld-addform" noValidate>
          <LeadFields value={addForm} onChange={setAddForm} disabled={addBusy} idPrefix="ld-add" />
          <label className="ld-field">
            <span>Người chăm sóc (không bắt buộc)</span>
            <select value={addAssignee} onChange={e => setAddAssignee(e.target.value)} disabled={addBusy || !assignees.length}>
              <option value="">— Chưa phân công —</option>
              {assignees.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          {addErr && <p className="adm-inline-error ld-formerr" role="alert">{addErr}</p>}
        </form>
      </Modal>

      {/* Xóa vĩnh viễn: xác nhận mạnh — gõ đúng chữ XÓA */}
      <Modal
        open={!!purgeTarget}
        onOpenChange={o => { if (!o && !trashBusy) setPurgeTarget(null); }}
        title="Xóa vĩnh viễn yêu cầu này?"
        description={purgeTarget ? <>Yêu cầu của <b>{purgeTarget.name}</b> sẽ bị xóa hẳn khỏi hệ thống và <b>không thể khôi phục</b>.</> : undefined}
        size="sm"
        footer={<>
          <Button variant="ghost" onClick={() => setPurgeTarget(null)} disabled={!!trashBusy} autoFocus>Hủy</Button>
          <Button variant="danger" onClick={purge} loading={!!trashBusy} disabled={purgeText.trim().toUpperCase() !== 'XÓA'}>Xóa vĩnh viễn</Button>
        </>}
      >
        <label className="ld-field ld-purge">
          <span>Gõ <b>XÓA</b> để xác nhận</span>
          <input value={purgeText} onChange={e => setPurgeText(e.target.value)} autoComplete="off" aria-label="Gõ XÓA để xác nhận" />
        </label>
      </Modal>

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
            const manual = selected.source === LEAD_MANUAL_SOURCE;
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

                  {editing ? (
                    <form className="ld-card ld-edit" onSubmit={saveInfo} aria-labelledby="ld-edit-t" noValidate>
                      <div className="ld-card__head">
                        <h3 className="ld-card__title" id="ld-edit-t">Sửa thông tin khách</h3>
                      </div>
                      <LeadFields value={form} onChange={setForm} disabled={editBusy} idPrefix="ld-edit" />
                      {editMsg && !editMsg.ok && <p className="adm-inline-error ld-formerr" role="alert">{editMsg.text}</p>}
                      <div className="ld-edit__acts">
                        <button type="button" className="adm-btn adm-btn-ghost" disabled={editBusy} onClick={() => { setEditing(false); setEditMsg(null); setForm(infoOf(selected)); }}>
                          Hủy
                        </button>
                        <button type="submit" className="adm-btn adm-btn-primary" disabled={editBusy}>
                          <Icon name="save" size={16} /> {editBusy ? 'Đang lưu…' : 'Lưu thông tin'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <section className="ld-card">
                        <div className="ld-card__head">
                          <h3 className="ld-card__title">Liên hệ</h3>
                          {canWrite && (
                            <button type="button" className="ld-link" onClick={() => { setForm(infoOf(selected)); setEditMsg(null); setEditing(true); }}>
                              <Pencil size={14} aria-hidden="true" /> Sửa thông tin
                            </button>
                          )}
                        </div>
                        <dl className="ld-dl">
                          <div><dt>Điện thoại</dt><dd>{selected.phone || 'Chưa cung cấp'}</dd></div>
                          <div><dt>Email</dt><dd>{selected.email || 'Chưa cung cấp'}</dd></div>
                          <div><dt>Mô hình</dt><dd>{selected.business_type || '—'}</dd></div>
                          <div><dt>{manual ? 'Nguồn' : 'Trang gửi'}</dt><dd title={selected.source || ''}>{manual ? 'Nhập tay trong admin' : page || '—'}</dd></div>
                        </dl>
                        {editMsg && <p className={editMsg.ok ? 'adm-ok ld-cardmsg' : 'adm-inline-error ld-cardmsg'} role="status">{editMsg.text}</p>}
                      </section>

                      <section className="ld-card">
                        <h3 className="ld-card__title">Nhu cầu</h3>
                        <p className="ld-need">{selected.service || 'Tư vấn chung'}</p>
                        <blockquote className={`ld-msg${selected.message ? '' : ' is-empty'}`}>{selected.message || 'Khách không để lại lời nhắn.'}</blockquote>
                      </section>
                    </>
                  )}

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

                  {canWrite && (
                    <section className="ld-danger" aria-label="Xóa yêu cầu">
                      <span>
                        <b>Xóa yêu cầu này</b>
                        <small>Chuyển vào Thùng rác, khôi phục được bất cứ lúc nào.</small>
                      </span>
                      <button type="button" className="ld-danger__btn" disabled={deleting} onClick={() => deleteLead(selected)}>
                        <Trash2 size={15} aria-hidden="true" /> {deleting ? 'Đang xóa…' : 'Xóa yêu cầu'}
                      </button>
                    </section>
                  )}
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
