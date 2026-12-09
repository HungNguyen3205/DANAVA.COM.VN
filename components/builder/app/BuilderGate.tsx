'use client';
/**
 * Cổng đăng nhập + bối cảnh chung của DANAVA Web Builder: người dùng, không gian làm việc đang chọn, trạng thái mạng.
 * Dùng chung tài khoản với trang quản trị DANAVA (/api/admin/session/). Phiên hết hạn giữa chừng: hiện hộp đăng nhập lại
 * NGAY TRÊN màn hình đang làm (không mất nội dung chưa lưu trong trình chỉnh sửa).
 */
import { createContext, useCallback, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Loader2, LockKeyhole, WifiOff } from 'lucide-react';
import { api, setCsrf } from './client';

export type Workspace = { id: string; name: string; role: 'manager' | 'editor' | 'viewer' };
export type BwUser = { id: string; name: string; role: string };
type Ctx = {
  user: BwUser;
  workspaces: Workspace[];
  ws: Workspace | null;
  setWs: (id: string) => void;
  reloadWorkspaces: () => Promise<void>;
  online: boolean;
  logout: () => Promise<void>;
};
const BuilderContext = createContext<Ctx | null>(null);
export const useBuilder = () => {
  const c = useContext(BuilderContext);
  if (!c) throw Error('useBuilder ngoài BuilderGate');
  return c;
};
export const canEdit = (ws: Workspace | null) => !!ws && ws.role !== 'viewer';
export const canManage = (ws: Workspace | null) => !!ws && ws.role === 'manager';

const WS_KEY = 'bw-workspace';

function Login({ onDone, again }: { onDone: () => void; again?: boolean }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const username = String(f.get('username') || '').trim().toLowerCase(), password = String(f.get('password') || '');
    if (!password) return setError('Vui lòng nhập mật khẩu.');
    setBusy(true); setError('');
    try {
      const r = await fetch('/api/admin/session/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(username ? { username, password } : { password }) });
      const v = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(v.error || 'Đăng nhập không thành công.');
      setCsrf(v.csrf || '');
      onDone();
    } catch (err) {
      setError(err instanceof TypeError ? 'Không kết nối được máy chủ.' : (err as Error).message);
    }
    setBusy(false);
  }
  return (
    <form className="bd-login__card" onSubmit={submit} noValidate>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/danava-logo.png" alt="DANAVA" width={128} height={64} className="bd-login__logo" />
      <h1>{again ? 'Phiên đăng nhập đã hết hạn' : 'DANAVA Web Builder'}</h1>
      <p>{again ? 'Đăng nhập lại để tiếp tục. Nội dung đang sửa vẫn được giữ trên màn hình.' : 'Tạo và quản lý website cho khách hàng. Dùng tài khoản quản trị DANAVA của bạn.'}</p>
      <label className="bd-field"><span>Tên đăng nhập</span><input name="username" autoComplete="username" placeholder="Để trống nếu dùng mật khẩu chủ website" /></label>
      <label className="bd-field"><span>Mật khẩu</span><input name="password" type="password" autoComplete="current-password" required /></label>
      {error && <p className="bd-alert bd-alert--error" role="alert">{error}</p>}
      <button className="bd-btn bd-btn--primary bd-btn--block" disabled={busy}>{busy ? <Loader2 className="bd-spin" aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />} Đăng nhập</button>
    </form>
  );
}

export function BuilderGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'loading' | 'login' | 'ready' | 'error'>('loading');
  const [user, setUser] = useState<BwUser | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [wsId, setWsId] = useState('');
  const [expired, setExpired] = useState(false);
  const [online, setOnline] = useState(true);

  const load = useCallback(async () => {
    try {
      const s = await fetch('/api/admin/session/', { cache: 'no-store' }).then(r => r.json());
      if (!s.authenticated) { setState('login'); return; }
      setCsrf(s.csrf || '');
      const me = await api<{ user: BwUser; workspaces: Workspace[] }>('/api/builder/me/');
      setUser(me.user);
      setWorkspaces(me.workspaces);
      let saved = '';
      try { saved = localStorage.getItem(WS_KEY) || ''; } catch {}
      setWsId(me.workspaces.some(w => w.id === saved) ? saved : me.workspaces[0]?.id || '');
      setState('ready');
    } catch {
      setState('error');
    }
  }, []);

  useEffect(() => {
    load();
    const exp = () => setExpired(true);
    const on = () => setOnline(true), off = () => setOnline(false);
    setOnline(navigator.onLine);
    window.addEventListener('bw-session-expired', exp);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('bw-session-expired', exp); window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, [load]);

  const setWs = (id: string) => { setWsId(id); try { localStorage.setItem(WS_KEY, id); } catch {} };
  const reloadWorkspaces = async () => {
    const me = await api<{ workspaces: Workspace[] }>('/api/builder/me/');
    setWorkspaces(me.workspaces);
  };
  const logout = async () => {
    const s = await fetch('/api/admin/session/', { cache: 'no-store' }).then(r => r.json()).catch(() => ({}));
    await fetch('/api/admin/session/', { method: 'DELETE', headers: { 'x-csrf-token': s.csrf || '' } }).catch(() => {});
    setUser(null); setState('login');
  };

  if (state === 'loading') return <div className="bd-boot" role="status"><Loader2 className="bd-spin" aria-hidden="true" /> Đang mở DANAVA Web Builder…</div>;
  if (state === 'error') return <div className="bd-boot"><WifiOff aria-hidden="true" /><p>Không kết nối được máy chủ.</p><button className="bd-btn" onClick={() => { setState('loading'); load(); }}>Thử lại</button></div>;
  if (state === 'login' || !user) return <div className="bd-login"><Login onDone={() => { setState('loading'); load(); }} /></div>;

  const ws = workspaces.find(w => w.id === wsId) || null;
  return (
    <BuilderContext.Provider value={{ user, workspaces, ws, setWs, reloadWorkspaces, online, logout }}>
      {!online && <div className="bd-offline" role="alert"><WifiOff aria-hidden="true" /> Mất kết nối mạng — thay đổi chưa được lưu lên máy chủ. Builder sẽ thử lại khi có mạng.</div>}
      {workspaces.length === 0
        ? <div className="bd-boot bd-boot--noaccess"><LockKeyhole aria-hidden="true" /><h1>Bạn chưa có quyền vào Web Builder</h1><p>Tài khoản <b>{user.name}</b> chưa được thêm vào không gian làm việc nào. Hãy nhờ quản trị DANAVA thêm bạn vào nhóm phù hợp.</p><button className="bd-btn" onClick={logout}>Đăng xuất</button></div>
        : children}
      {expired && (
        <div className="bd-modal" role="dialog" aria-modal="true" aria-label="Đăng nhập lại">
          <Login again onDone={() => setExpired(false)} />
        </div>
      )}
    </BuilderContext.Provider>
  );
}
