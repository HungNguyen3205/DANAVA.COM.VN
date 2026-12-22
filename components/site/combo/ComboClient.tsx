'use client';
/**
 * Phần chạy trên trình duyệt của trang /combo-phong-tap/:
 *  - ComboTracker: đo sự kiện view_pricing, select_package, click_hotline, click_zalo, studio_demo_click
 *    qua mã GA4 / Meta Pixel đang có (components/TrackingTags.tsx, app/layout.tsx) — không thêm mã theo dõi mới.
 *  - ComboForm: form đăng ký tư vấn gửi qua /api/lead (cùng kênh "Khách hàng" + CRM trong quản trị), nguồn "Landing Page Combo Phòng Tập".
 *    Nút trên từng gói (a[data-combo-plan]) cuộn tới form và chọn sẵn đúng gói; báo thành công chỉ khi máy chủ xác nhận đã lưu.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Mail, MessageCircle, Phone } from 'lucide-react';
import { useSubmitLock } from '../useSubmitLock';

type Win = { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void };
/** Gửi một sự kiện tới GA4 và Meta Pixel nếu trang đã nạp (khách chưa đồng ý cookie → GA4 chạy chế độ ẩn danh, Pixel chưa nạp). */
export function trackEvent(name: string, params: Record<string, string | number> = {}) {
  const w = window as unknown as Win;
  try { w.gtag?.('event', name, params); } catch {}
  try {
    if (name === 'generate_lead') w.fbq?.('track', 'Lead', params);
    else w.fbq?.('trackCustom', name, params);
  } catch {}
}

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'] as const;
const UTM_STORE = 'danava-combo-utm';
/** UTM của lượt vào trang (giữ trong phiên để khách đi xem trang khác rồi quay lại vẫn còn). */
function readUtm(): Record<string, string> {
  const q = new URLSearchParams(window.location.search);
  const now: Record<string, string> = {};
  for (const k of UTM_KEYS) { const v = (q.get(k) || '').trim().slice(0, 100); if (v) now[k] = v; }
  try {
    if (Object.keys(now).length) sessionStorage.setItem(UTM_STORE, JSON.stringify(now));
    else return JSON.parse(sessionStorage.getItem(UTM_STORE) || '{}') as Record<string, string>;
  } catch {}
  return now;
}

export function ComboTracker() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      const plan = a.getAttribute('data-combo-plan');
      if (plan) trackEvent('select_package', { package: plan });
      else if (href.startsWith('tel:')) trackEvent('click_hotline', { location: a.dataset.where || 'page' });
      else if (/zalo\.me/i.test(href)) trackEvent('click_zalo', { location: a.dataset.where || 'page' });
      else if (/studio\.danava\.vn/i.test(href)) trackEvent('studio_demo_click', { location: a.dataset.where || 'page' });
    };
    document.addEventListener('click', onClick);
    // Bảng giá lọt vào màn hình lần đầu → view_pricing (một lần mỗi lượt xem)
    const el = document.getElementById('bang-gia');
    let io: IntersectionObserver | null = null;
    if (el && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(entries => {
        if (entries.some(x => x.isIntersecting)) { trackEvent('view_pricing'); io?.disconnect(); }
      }, { threshold: 0.25 });
      io.observe(el);
    }
    return () => { document.removeEventListener('click', onClick); io?.disconnect(); };
  }, []);
  return null;
}

export type ComboOption = { id: string; label: string };
const TYPES = ['Gym & Fitness', 'Yoga', 'Pilates', 'Spa & Wellness', 'Bể bơi', 'Hệ thống nhiều chi nhánh', 'Khác'];
const SIZES = ['Đang chuẩn bị mở', 'Dưới 100 hội viên', '100 – 300 hội viên', '300 – 1.000 hội viên', 'Trên 1.000 hội viên'];
const NEED_ADVICE = 'tu-van';

export function ComboForm({ options, phone, phoneDisplay, zalo, email }: { options: ComboOption[]; phone: string; phoneDisplay: string; zalo: string; email: string }) {
  const [plan, setPlan] = useState(NEED_ADVICE);
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);
  const utm = useRef<Record<string, string>>({});
  const lock = useSubmitLock();
  const all = [...options, { id: NEED_ADVICE, label: 'Cần tư vấn chọn gói' }];

  useEffect(() => {
    utm.current = readUtm();
    const ok = (id: string | null | undefined) => !!id && all.some(o => o.id === id);
    const fromUrl = new URLSearchParams(window.location.search).get('goi');
    if (ok(fromUrl)) setPlan(fromUrl!);
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[data-combo-plan]');
      const id = a?.getAttribute('data-combo-plan');
      if (!ok(id)) return;
      setPlan(id!);
      // Con trỏ vào ô đầu tiên sau khi cuộn (người dùng bàn phím không phải tab lại từ đầu)
      window.setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 450);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string, max = 300) => String(f.get(k) || '').trim().slice(0, max);
    const name = v('name', 150), tel = v('phone', 25), gym = v('gym', 150), type = v('type', 60), address = v('address', 250), size = v('size', 60), need = v('need', 2000);
    if (name.length < 2) return setError('Vui lòng nhập họ và tên.');
    if (tel.replace(/\D/g, '').length < 9 || tel.replace(/\D/g, '').length > 12) return setError('Vui lòng nhập số điện thoại hợp lệ (9–12 chữ số).');
    const chosen = all.find(o => o.id === plan)!;
    const u = utm.current;
    setState('busy'); setError('');
    try {
      const r = await fetch('/api/lead/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name, phone: tel,
          businessType: [type, gym].filter(Boolean).join(' – ').slice(0, 150),
          service: `Combo phòng tập – ${chosen.label}`,
          message: [
            `Gói quan tâm: ${chosen.label}`,
            gym && `Tên phòng tập: ${gym}`,
            type && `Loại hình: ${type}`,
            address && `Địa chỉ: ${address}`,
            size && `Số lượng hội viên: ${size}`,
            `Nhu cầu: ${need || '(chưa ghi)'}`,
            ...UTM_KEYS.filter(k => u[k]).map(k => `${k}: ${u[k]}`)
          ].filter(Boolean).join('\n'),
          source: 'Landing Page Combo Phòng Tập',
          website_trap: v('website')
        })
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok || !res.ok) throw Error(res.error || 'Chưa gửi được. Bạn thử lại hoặc liên hệ DANAVA qua Zalo, hotline nhé.');
      trackEvent('generate_lead', { package: chosen.id, source: 'combo-phong-tap' });
      setState('done');
    } catch (err) {
      setError((err as Error).message);
      setState('idle');
    }
  }

  if (state === 'done') {
    return (
      <div className="cb-form cb-form--done" role="status">
        <span className="cb-form__ok" aria-hidden="true"><Check /></span>
        <b>Cảm ơn bạn, DANAVA đã nhận đăng ký.</b>
        <p>Chuyên viên sẽ gọi lại qua số điện thoại bạn để lại để tư vấn gói phù hợp với phòng tập.</p>
      </div>
    );
  }

  return (
    <form className="cb-form" onSubmit={lock(submit)} noValidate aria-label="Đăng ký tư vấn combo phòng tập">
      <div className="cb-form__row">
        <label className="cb-field"><span>Họ và tên <i aria-hidden="true">*</i></span><input ref={nameRef} name="name" autoComplete="name" maxLength={150} required /></label>
        <label className="cb-field"><span>Số điện thoại <i aria-hidden="true">*</i></span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={25} required /></label>
      </div>
      <div className="cb-form__row">
        <label className="cb-field"><span>Tên phòng tập</span><input name="gym" autoComplete="organization" maxLength={150} /></label>
        <label className="cb-field"><span>Loại hình phòng tập</span>
          <select name="type" defaultValue=""><option value="">Chọn loại hình</option>{TYPES.map(t => <option key={t}>{t}</option>)}</select>
        </label>
      </div>
      <div className="cb-form__row">
        <label className="cb-field"><span>Địa chỉ</span><input name="address" autoComplete="street-address" maxLength={250} /></label>
        <label className="cb-field"><span>Số lượng hội viên</span>
          <select name="size" defaultValue=""><option value="">Chọn khoảng</option>{SIZES.map(t => <option key={t}>{t}</option>)}</select>
        </label>
      </div>
      <fieldset className="cb-field cb-pick">
        <legend>Gói dịch vụ quan tâm</legend>
        <div className="cb-plans__opts">
          {all.map(o => (
            <label key={o.id} className={`cb-plans__opt${plan === o.id ? ' is-on' : ''}`}>
              <input type="radio" name="plan" value={o.id} checked={plan === o.id} onChange={() => setPlan(o.id)} />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="cb-field"><span>Nhu cầu cần tư vấn</span><textarea name="need" rows={3} maxLength={2000} placeholder="Ví dụ: cần thêm hội viên mới, quản lý gói tập đang dùng Excel, sắp mở chi nhánh…" /></label>
      <div className="cb-trap" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {error && (
        <div className="cb-form__error" role="alert">
          <p>{error}</p>
          <p className="cb-form__alt">
            <a href={`tel:${phone}`} data-where="form-error"><Phone aria-hidden="true" />{phoneDisplay}</a>
            <a href={zalo} target="_blank" rel="noopener" data-where="form-error"><MessageCircle aria-hidden="true" />Zalo</a>
            <a href={`mailto:${email}`}><Mail aria-hidden="true" />{email}</a>
          </p>
        </div>
      )}
      <button className="cb-btn cb-btn--primary cb-form__submit" disabled={state === 'busy'}>{state === 'busy' ? 'Đang gửi…' : 'Gửi đăng ký tư vấn'}</button>
      <p className="cb-form__note">Thông tin được dùng để DANAVA liên hệ tư vấn, theo <a href="/chinh-sach-rieng-tu/">Chính sách quyền riêng tư</a>.</p>
    </form>
  );
}
