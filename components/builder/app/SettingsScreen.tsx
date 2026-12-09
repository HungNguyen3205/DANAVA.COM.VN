'use client';
/** Cài đặt không gian làm việc: tên, thành viên & vai trò, hạn mức, trạng thái tích hợp (thật — chưa cấu hình thì ghi rõ). */
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, Plus, Trash2, CheckCircle2, CircleDashed, Clock } from 'lucide-react';
import { api, ApiError, fmtBytes } from './client';
import { canManage, useBuilder } from './BuilderGate';
import { Confirm, Dialog, toast } from './ui';

type Member = { userId: string; username: string; name: string; role: 'manager' | 'editor' | 'viewer' };
type Candidate = { id: string; username: string; name: string };
type Usage = { sites: number; sitesQuota: number; storage: number; storageQuota: number };
const ROLES = [
  { value: 'manager', label: 'Quản lý', desc: 'Toàn quyền trong không gian: thành viên, website, xóa vĩnh viễn.' },
  { value: 'editor', label: 'Biên tập', desc: 'Tạo, sửa, xuất bản website và xử lý khách liên hệ.' },
  { value: 'viewer', label: 'Chỉ xem', desc: 'Xem website và khách liên hệ, không sửa.' }
] as const;

const INTEGRATIONS: { name: string; state: 'on' | 'off' | 'later'; text: string }[] = [
  { name: 'Lưu khách liên hệ từ form', state: 'on', text: 'Đang hoạt động. Khách gửi form trên website đã xuất bản → lưu vào mục Khách liên hệ.' },
  { name: 'Môi trường thử nghiệm /s/…', state: 'on', text: 'Đang hoạt động. Trang thử nghiệm gắn “noindex”, không xuất hiện trên Google.' },
  { name: 'Email thông báo khách mới', state: 'off', text: 'Chưa cấu hình máy chủ gửi thư cho Web Builder.' },
  { name: 'Tên miền riêng của khách', state: 'later', text: 'Giai đoạn sau. Hiện chỉ ghi nhận tên miền mong muốn; chưa xác minh DNS, chưa cấp SSL.' },
  { name: 'Trợ lý AI viết nội dung', state: 'later', text: 'Chưa kích hoạt. Không có nút AI giả trong trình chỉnh sửa.' },
  { name: 'Mã đo lường (GA4, Pixel) của khách', state: 'later', text: 'Giai đoạn sau. Website khách hiện không gắn mã đo lường nào, kể cả của DANAVA.' }
];

export function SettingsScreen() {
  const { user, ws, reloadWorkspaces, setWs } = useBuilder();
  const manager = canManage(ws);
  const superUser = user.role === 'owner' || user.role === 'admin';
  const [usage, setUsage] = useState<Usage | null>(null);
  const [members, setMembers] = useState<Member[] | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [error, setError] = useState<ApiError | null>(null);
  const [name, setName] = useState(ws?.name || '');
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [creating, setCreating] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);

  const load = useCallback(async () => {
    if (!ws) return;
    setError(null);
    try {
      const [u, m] = await Promise.all([
        api<Usage>(`/api/builder/workspaces/?ws=${ws.id}`),
        api<{ members: Member[]; candidates: Candidate[] }>(`/api/builder/workspaces/members/?ws=${ws.id}`)
      ]);
      setUsage(u); setMembers(m.members); setCandidates(m.candidates);
    } catch (e) { setError(e as ApiError); }
  }, [ws]);
  useEffect(() => { setName(ws?.name || ''); load(); }, [ws, load]);

  async function rename(e: FormEvent) {
    e.preventDefault();
    if (!ws || name.trim() === ws.name) return;
    setSaving(true);
    try { await api('/api/builder/workspaces/', { method: 'PATCH', body: { ws: ws.id, name: name.trim() } }); await reloadWorkspaces(); toast('Đã đổi tên không gian làm việc.'); }
    catch (err) { toast((err as Error).message, 'error'); }
    setSaving(false);
  }
  async function setRole(userId: string, role: string) {
    if (!ws) return;
    try { const v = await api<{ members: Member[]; candidates: Candidate[] }>('/api/builder/workspaces/members/', { method: 'PUT', body: { ws: ws.id, userId, role } }); setMembers(v.members); setCandidates(v.candidates); toast('Đã cập nhật vai trò.'); return true; }
    catch (err) { toast((err as Error).message, 'error'); return false; }
  }
  async function remove(m: Member) {
    if (!ws) return;
    try { const v = await api<{ members: Member[]; candidates: Candidate[] }>('/api/builder/workspaces/members/', { method: 'DELETE', body: { ws: ws.id, userId: m.userId } }); setMembers(v.members); setCandidates(v.candidates); setRemoving(null); toast('Đã gỡ thành viên.'); }
    catch (err) { toast((err as Error).message, 'error'); }
  }

  if (!ws) return null;
  return (
    <div className="bd-page bd-page--narrow">
      <div className="bd-page__head"><div><h1>Cài đặt</h1><p>Không gian làm việc <b>{ws.name}</b> · vai trò của bạn: {ROLES.find(r => r.value === ws.role)?.label}</p></div>
        {superUser && <button className="bd-btn" onClick={() => setCreating(true)}><Plus aria-hidden="true" /> Không gian mới</button>}
      </div>
      {error && <div className="bd-state" role="alert"><AlertTriangle aria-hidden="true" className="bd-state__icon" /><h2>Chưa tải được cài đặt</h2><p>{error.message}</p><button className="bd-btn" onClick={load}>Thử lại</button></div>}

      <section className="bd-card" aria-labelledby="st-name">
        <h2 id="st-name">Tên không gian làm việc</h2>
        <form className="bd-row-form" onSubmit={rename}>
          <label className="bd-field"><span className="bd-sr">Tên</span><input value={name} onChange={e => setName(e.target.value)} maxLength={150} readOnly={!manager} /></label>
          {manager && <button className="bd-btn bd-btn--primary" disabled={saving || name.trim() === ws.name || name.trim().length < 2}>Lưu</button>}
        </form>
        <p className="bd-muted">Mỗi không gian làm việc tách biệt hoàn toàn: website, ảnh và khách liên hệ của không gian này không hiển thị ở không gian khác.</p>
      </section>

      <section className="bd-card" aria-labelledby="st-quota">
        <h2 id="st-quota">Hạn mức</h2>
        {!usage ? <p className="bd-muted" role="status">Đang tải…</p> : (
          <div className="bd-quota-grid">
            <div><strong>{usage.sites} / {usage.sitesQuota}</strong><span>website (kể cả trong thùng rác)</span></div>
            <div><strong>{fmtBytes(usage.storage)} / {fmtBytes(usage.storageQuota)}</strong><span>dung lượng ảnh</span></div>
            <div><strong>6 MB</strong><span>tối đa mỗi ảnh tải lên</span></div>
          </div>
        )}
      </section>

      <section className="bd-card" aria-labelledby="st-members">
        <div className="bd-card__head"><h2 id="st-members">Thành viên</h2>{manager && <button className="bd-btn bd-btn--sm" onClick={() => setAdding(true)} disabled={!candidates.length}><Plus aria-hidden="true" /> Thêm</button>}</div>
        <p className="bd-muted">Quản trị và Chủ website DANAVA luôn có quyền Quản lý ở mọi không gian, không cần thêm vào đây.</p>
        {!members ? <p className="bd-muted" role="status">Đang tải…</p> : !members.length ? <p className="bd-muted">Chưa có thành viên riêng.</p> : (
          <ul className="bd-members">
            {members.map(m => (
              <li key={m.userId}>
                <div><strong>{m.name}</strong><small>{m.username}</small></div>
                <label><span className="bd-sr">Vai trò của {m.name}</span>
                  <select value={m.role} disabled={!manager} onChange={e => setRole(m.userId, e.target.value)}>{ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}</select>
                </label>
                {manager && <button className="bd-icon-btn bd-icon-btn--danger" aria-label={`Gỡ ${m.name}`} onClick={() => setRemoving(m)}><Trash2 aria-hidden="true" /></button>}
              </li>
            ))}
          </ul>
        )}
        <dl className="bd-roles">{ROLES.map(r => <div key={r.value}><dt>{r.label}</dt><dd>{r.desc}</dd></div>)}</dl>
      </section>

      <section className="bd-card" aria-labelledby="st-int">
        <h2 id="st-int">Tích hợp & tính năng</h2>
        <ul className="bd-integrations">
          {INTEGRATIONS.map(i => (
            <li key={i.name} className={`is-${i.state}`}>
              {i.state === 'on' ? <CheckCircle2 aria-hidden="true" /> : i.state === 'off' ? <CircleDashed aria-hidden="true" /> : <Clock aria-hidden="true" />}
              <div><strong>{i.name} <em>{i.state === 'on' ? 'Đang hoạt động' : i.state === 'off' ? 'Chưa cấu hình' : 'Giai đoạn sau'}</em></strong><p>{i.text}</p></div>
            </li>
          ))}
        </ul>
      </section>

      {adding && <AddMember candidates={candidates} onClose={() => setAdding(false)} onAdd={async (id, role) => { if (await setRole(id, role)) setAdding(false); }} />}
      {creating && <CreateWorkspace onClose={() => setCreating(false)} onDone={async id => { await reloadWorkspaces(); setWs(id); setCreating(false); toast('Đã tạo không gian làm việc.'); }} />}
      {removing && <Confirm title="Gỡ thành viên?" danger confirm="Gỡ" text={<p><b>{removing.name}</b> sẽ không còn thấy website, ảnh và khách liên hệ của không gian này.</p>} onConfirm={() => remove(removing)} onClose={() => setRemoving(null)} />}
    </div>
  );
}

function AddMember({ candidates, onClose, onAdd }: { candidates: Candidate[]; onClose: () => void; onAdd: (id: string, role: string) => void }) {
  const [id, setId] = useState(candidates[0]?.id || ''), [role, setRole] = useState('editor');
  return (
    <Dialog title="Thêm thành viên" onClose={onClose} footer={<><button className="bd-btn" onClick={onClose}>Hủy</button><button className="bd-btn bd-btn--primary" disabled={!id} onClick={() => onAdd(id, role)}>Thêm</button></>}>
      <label className="bd-field"><span>Tài khoản DANAVA</span><select value={id} onChange={e => setId(e.target.value)}>{candidates.map(c => <option key={c.id} value={c.id}>{c.name} ({c.username})</option>)}</select></label>
      <fieldset className="bd-radio-cards"><legend>Vai trò</legend>
        {ROLES.map(r => <label key={r.value} className={role === r.value ? 'is-on' : ''}><input type="radio" name="role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} /><strong>{r.label}</strong><small>{r.desc}</small></label>)}
      </fieldset>
    </Dialog>
  );
}

function CreateWorkspace({ onClose, onDone }: { onClose: () => void; onDone: (id: string) => void }) {
  const [name, setName] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function submit() {
    setBusy(true); setError('');
    try { const v = await api<{ workspace: { id: string } }>('/api/builder/workspaces/', { method: 'POST', body: { name: name.trim() } }); onDone(v.workspace.id); }
    catch (e) { setError((e as Error).message); setBusy(false); }
  }
  return (
    <Dialog title="Tạo không gian làm việc" onClose={onClose} footer={<><button className="bd-btn" onClick={onClose}>Hủy</button><button className="bd-btn bd-btn--primary" disabled={busy || name.trim().length < 2} onClick={submit}>Tạo</button></>}>
      <label className="bd-field"><span>Tên (thường là tên khách hàng hoặc dự án)</span><input value={name} onChange={e => setName(e.target.value)} maxLength={150} autoFocus /></label>
      {error && <p className="bd-alert bd-alert--error" role="alert">{error}</p>}
    </Dialog>
  );
}
