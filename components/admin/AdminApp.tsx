'use client';
/**
 * Ứng dụng quản trị cài về máy (chỉ /admin/, tách khỏi website) + thông báo khách mới.
 * - AdminAppBoot (gắn ở app/admin/layout.tsx): đăng ký service worker public/admin-sw.js phạm vi /admin/
 *   và giữ sự kiện "cài ứng dụng" của trình duyệt để nút "Cài về máy" dùng.
 * - AdminAppScreen (Hệ thống → Ứng dụng & thông báo): cài về máy, giữ đăng nhập, bật / thử / tắt thông báo trên máy đang dùng.
 */
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { BellRing, CheckCircle2, Download, KeyRound, MonitorSmartphone, Share, SquarePlus } from 'lucide-react';
import { csrfToken } from '../adminData';
import { useCan } from './ui';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(f => f());
const subscribeInstall = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

const SW_URL = '/admin-sw.js';
const SCOPE = '/admin/';

export function AdminAppBoot() {
  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register(SW_URL, { scope: SCOPE }).catch(() => { /* trình duyệt chặn: bỏ qua */ });
    const onPrompt = (e: Event) => { e.preventDefault(); deferred = e as InstallEvent; emit(); };
    const onInstalled = () => { deferred = null; emit(); };
    addEventListener('beforeinstallprompt', onPrompt);
    addEventListener('appinstalled', onInstalled);
    return () => { removeEventListener('beforeinstallprompt', onPrompt); removeEventListener('appinstalled', onInstalled); };
  }, []);
  return null;
}

/**
 * Nút "Tải về" ở thanh menu admin: trình duyệt cho cài thẳng (Chrome/Edge/Android) → hiện hộp cài, cài xong app tự mở vào /admin/;
 * không cho (iPhone/Safari, Firefox, đã cài) → false để nơi gọi mở trang hướng dẫn Hệ thống → Ứng dụng & thông báo.
 * Đang mở trong app đã cài thì installed = true (ẩn nút).
 */
export function useAdminInstall() {
  const event = useSyncExternalStore(subscribeInstall, () => deferred, () => null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => { setInstalled(standalone()); }, []);
  const install = useCallback(async () => {
    if (!deferred) return false;
    await deferred.prompt();
    await deferred.userChoice.catch(() => null);
    deferred = null; emit();
    return true;
  }, []);
  return { installed, canPrompt: !!event, install };
}

const standalone = () => typeof window !== 'undefined' && (matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
const isIos = () => typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
const device = () => {
  const ua = navigator.userAgent;
  const os = /Android/.test(ua) ? 'Android' : isIos() ? 'iPhone/iPad' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'Máy tính';
  const br = /Edg\//.test(ua) ? 'Edge' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Trình duyệt';
  return `${br} · ${os}${standalone() ? ' (ứng dụng)' : ''}`;
};
const keyBytes = (b64: string) => { const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64.length % 4)) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); };

async function api<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (init.method && init.method !== 'GET') { headers['x-csrf-token'] = await csrfToken(); headers['Content-Type'] = 'application/json'; }
  const r = await fetch(url, { ...init, headers, cache: 'no-store' });
  const j = await r.json().catch(() => ({})) as T & { error?: string };
  if (!r.ok) throw new Error(j.error || 'Máy chủ chưa phản hồi. Thử lại sau.');
  return j;
}

type PushState = 'loading' | 'unsupported' | 'need-app' | 'denied' | 'off' | 'on';

export function AdminAppScreen() {
  const canLeads = useCan('leads.read');
  const installEvent = useSyncExternalStore(subscribeInstall, () => deferred, () => null);
  const [app, setApp] = useState(false);
  const [ios, setIos] = useState(false);
  const [push, setPush] = useState<PushState>('loading');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);

  const check = useCallback(async () => {
    setApp(standalone()); setIos(isIos());
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { setPush(isIos() && !standalone() ? 'need-app' : 'unsupported'); return; }
    if (Notification.permission === 'denied') { setPush('denied'); return; }
    try {
      const reg = await navigator.serviceWorker.getRegistration(SCOPE);
      const sub = await reg?.pushManager.getSubscription();
      if (!sub) { setPush('off'); return; }
      const r = await api<{ subscribed: boolean }>(`/api/admin/push/?endpoint=${encodeURIComponent(sub.endpoint)}`);
      setPush(r.subscribed ? 'on' : 'off');
    } catch { setPush('off'); }
  }, []);
  useEffect(() => { void check(); }, [check]);

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null; emit();
    if (outcome === 'accepted') setMsg({ text: 'Đã cài. Mở “DANAVA Admin” trên màn hình chính để dùng.', ok: true });
  };

  const enable = async () => {
    setBusy(true); setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { setPush(perm === 'denied' ? 'denied' : 'off'); throw new Error('Bạn chưa cho phép thông báo. Bấm lại và chọn “Cho phép”.'); }
      const reg = await navigator.serviceWorker.register(SW_URL, { scope: SCOPE });
      await navigator.serviceWorker.ready;
      const { publicKey } = await api<{ publicKey: string }>('/api/admin/push/');
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
      await api('/api/admin/push/', { method: 'POST', body: JSON.stringify({ subscription: sub.toJSON(), device: device() }) });
      setPush('on');
      const t = await api<{ sent: number }>('/api/admin/push/test/', { method: 'POST' });
      setMsg({ text: t.sent ? 'Đã bật. Máy này vừa nhận một thông báo thử.' : 'Đã bật thông báo trên máy này.', ok: true });
    } catch (e) { setMsg({ text: (e as Error).message }); }
    setBusy(false);
  };

  const test = async () => {
    setBusy(true); setMsg(null);
    try {
      const t = await api<{ sent: number }>('/api/admin/push/test/', { method: 'POST' });
      setMsg(t.sent ? { text: `Đã gửi thông báo thử tới ${t.sent} thiết bị của bạn.`, ok: true } : { text: 'Chưa gửi được tới thiết bị nào. Tắt rồi bật lại thông báo trên máy này.' });
    } catch (e) { setMsg({ text: (e as Error).message }); }
    setBusy(false);
  };

  const disable = async () => {
    setBusy(true); setMsg(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration(SCOPE);
      const sub = await reg?.pushManager.getSubscription();
      if (sub) { await api('/api/admin/push/', { method: 'DELETE', body: JSON.stringify({ endpoint: sub.endpoint }) }); await sub.unsubscribe(); }
      setPush('off'); setMsg({ text: 'Đã tắt thông báo trên máy này.', ok: true });
    } catch (e) { setMsg({ text: (e as Error).message }); }
    setBusy(false);
  };

  return (
    <div className="aap">
      {msg && <p className={`adm-inline-msg${msg.ok ? '' : ' is-error'}`} role="status">{msg.text}</p>}

      <section className="aap-card">
        <span className="aap-ic" aria-hidden="true"><MonitorSmartphone /></span>
        <div>
          <h2>Cài trang quản trị về máy</h2>
          <p>Ứng dụng <b>DANAVA Admin</b> có biểu tượng riêng trên màn hình chính, mở thẳng vào trang quản trị (không phải website danava.com.vn), chạy toàn màn hình như một app.</p>
          {app ? (
            <p className="aap-ok"><CheckCircle2 aria-hidden="true" /> Bạn đang dùng ứng dụng đã cài.</p>
          ) : installEvent ? (
            <button type="button" className="admin-primary aap-btn" onClick={install}><Download aria-hidden="true" /> Cài về máy</button>
          ) : ios ? (
            <ol className="aap-steps">
              <li>Mở trang này bằng <b>Safari</b> (đang ở /admin/).</li>
              <li>Bấm nút <b>Chia sẻ</b> <Share aria-hidden="true" /> ở thanh dưới.</li>
              <li>Chọn <b>Thêm vào MH chính</b> <SquarePlus aria-hidden="true" />, giữ tên “DANAVA Admin”, bấm <b>Thêm</b>.</li>
              <li>Mở app từ màn hình chính và đăng nhập một lần.</li>
            </ol>
          ) : (
            <ol className="aap-steps">
              <li>Mở trang này bằng <b>Chrome</b> hoặc <b>Edge</b>.</li>
              <li>Bấm menu <b>⋮</b> → <b>Cài đặt ứng dụng</b> / <b>Thêm vào màn hình chính</b> (hoặc biểu tượng cài đặt trên thanh địa chỉ).</li>
              <li>Mở “DANAVA Admin” từ màn hình chính / menu Start.</li>
            </ol>
          )}
        </div>
      </section>

      <section className="aap-card">
        <span className="aap-ic" aria-hidden="true"><KeyRound /></span>
        <div>
          <h2>Giữ đăng nhập</h2>
          <p>Đăng nhập một lần là dùng được 360 ngày; mỗi lần mở admin, hạn tự gia hạn lại đủ 360 ngày nên dùng thường xuyên thì không bị thoát. Phiên chỉ hết khi bạn bấm <b>Đăng xuất</b>, đổi mật khẩu hoặc tài khoản bị khóa. Nhớ để tick ô <b>Ghi nhớ đăng nhập</b> ở màn đăng nhập (bỏ tick thì đóng trình duyệt là phải đăng nhập lại).</p>
          {ios && <p className="aap-note">Trên iPhone/iPad, app cài về màn hình chính có phiên đăng nhập riêng với Safari: đăng nhập một lần ngay trong app.</p>}
        </div>
      </section>

      <section className="aap-card">
        <span className="aap-ic" aria-hidden="true"><BellRing /></span>
        <div>
          <h2>Thông báo khi có khách mới</h2>
          <p>Báo ngay trên máy này khi có khách mới: biểu mẫu tư vấn, đăng ký webinar, khách gửi nhu cầu qua ANNA, hồ sơ ứng tuyển. Bấm thông báo là mở mục Khách hàng mới. Bật trên từng máy bạn muốn nhận (điện thoại, máy tính).</p>
          {!canLeads ? <p className="aap-note">Tài khoản của bạn không có quyền xem khách hàng nên không nhận thông báo này.</p>
            : push === 'loading' ? <p className="aap-note">Đang kiểm tra…</p>
            : push === 'need-app' ? <p className="aap-note">Trên iPhone/iPad, thông báo chỉ bật được trong app đã cài: làm theo bước “Cài trang quản trị về máy” ở trên, mở app rồi quay lại mục này.</p>
            : push === 'unsupported' ? <p className="aap-note">Trình duyệt này chưa hỗ trợ thông báo đẩy. Dùng Chrome, Edge, Firefox hoặc app đã cài trên iPhone (iOS 16.4 trở lên).</p>
            : push === 'denied' ? <p className="aap-note">Máy này đang chặn thông báo của trang. Mở cài đặt trang (biểu tượng ổ khóa cạnh địa chỉ, hoặc Cài đặt → Thông báo trên điện thoại), cho phép thông báo rồi tải lại trang.</p>
            : push === 'on' ? (
              <div className="aap-row">
                <p className="aap-ok"><CheckCircle2 aria-hidden="true" /> Đang bật trên máy này.</p>
                <button type="button" className="admin-secondary" onClick={test} disabled={busy}>Gửi thử</button>
                <button type="button" className="admin-secondary" onClick={disable} disabled={busy}>Tắt trên máy này</button>
              </div>
            ) : (
              <button type="button" className="admin-primary aap-btn" onClick={enable} disabled={busy}><BellRing aria-hidden="true" /> {busy ? 'Đang bật…' : 'Bật thông báo trên máy này'}</button>
            )}
        </div>
      </section>
    </div>
  );
}
