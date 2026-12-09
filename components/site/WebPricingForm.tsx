'use client';
/**
 * Form tư vấn cuối trang bảng giá website (/bao-gia-web/): gửi qua /api/lead (cùng kênh "Khách hàng" trong quản trị),
 * nguồn `bang-gia-web`. Nút trên từng thẻ giá (a[data-plan]) cuộn tới form và chọn sẵn đúng gói.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { PLANS, planById } from '@/lib/web-pricing';
import { useSubmitLock } from './useSubmitLock';

const NEED_ADVICE = 'tu-van';

export function WebPricingForm({ cta }: { cta: string }) {
  const [plan, setPlan] = useState<string>(NEED_ADVICE);
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);
  const lock = useSubmitLock();

  useEffect(() => {
    const pick = (id: string | null | undefined) => { if (id && (id === NEED_ADVICE || planById(id))) setPlan(id); };
    // Mở trang bằng ?goi=kinh-doanh → chọn sẵn
    pick(new URLSearchParams(window.location.search).get('goi'));
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[data-plan]');
      if (!a) return;
      pick(a.getAttribute('data-plan'));
      // Đưa con trỏ vào ô đầu tiên sau khi cuộn (người dùng bàn phím không phải tab lại từ đầu)
      window.setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 350);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get('name') || '').trim();
    const phone = String(f.get('phone') || '').trim();
    const company = String(f.get('company') || '').trim();
    const need = String(f.get('message') || '').trim();
    if (name.length < 2) return setError('Vui lòng nhập họ và tên.');
    if (phone.replace(/\D/g, '').length < 9) return setError('Vui lòng nhập số điện thoại hợp lệ.');
    if (need.length < 3) return setError('Vui lòng mô tả ngắn nhu cầu website của bạn.');
    const p = planById(plan);
    const planLabel = p ? `Gói ${p.formLabel}` : 'Cần tư vấn chọn gói';
    setState('busy'); setError('');
    try {
      const r = await fetch('/api/lead/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name, phone,
          businessType: company,
          service: `Thiết kế website – ${planLabel}`,
          message: [`Gói quan tâm: ${planLabel}`, company && `Doanh nghiệp: ${company}`, `Nhu cầu: ${need}`].filter(Boolean).join('\n'),
          source: 'bang-gia-web',
          website_trap: String(f.get('website') || '')
        })
      });
      const v = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(v.error || 'Chưa gửi được. Bạn thử lại hoặc gọi hotline nhé.');
      setState('done');
    } catch (err) {
      setError((err as Error).message);
      setState('idle');
    }
  }

  if (state === 'done') {
    return (
      <div className="bgw-form bgw-form--done" role="status">
        <span className="bgw-form__ok" aria-hidden="true"><Check /></span>
        <b>Cảm ơn bạn, DANAVA đã nhận yêu cầu.</b>
        <p>Chuyên viên sẽ liên hệ lại qua số điện thoại bạn cung cấp để trao đổi nhu cầu và phạm vi phù hợp.</p>
      </div>
    );
  }

  return (
    <form className="bgw-form" onSubmit={lock(submit)} noValidate aria-label="Nhận tư vấn website">
      <div className="bgw-form__row">
        <label className="bgw-field"><span>Họ và tên <i aria-hidden="true">*</i></span><input ref={nameRef} name="name" autoComplete="name" maxLength={150} required /></label>
        <label className="bgw-field"><span>Số điện thoại <i aria-hidden="true">*</i></span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={25} required /></label>
      </div>
      <label className="bgw-field"><span>Tên doanh nghiệp (không bắt buộc)</span><input name="company" autoComplete="organization" maxLength={150} /></label>
      <fieldset className="bgw-field bgw-plans">
        <legend>Gói quan tâm</legend>
        <div className="bgw-plans__opts">
          {PLANS.map(p => (
            <label key={p.id} className={`bgw-plans__opt${plan === p.id ? ' is-on' : ''}`}>
              <input type="radio" name="plan" value={p.id} checked={plan === p.id} onChange={() => setPlan(p.id)} />
              {p.formLabel}
            </label>
          ))}
          <label className={`bgw-plans__opt${plan === NEED_ADVICE ? ' is-on' : ''}`}>
            <input type="radio" name="plan" value={NEED_ADVICE} checked={plan === NEED_ADVICE} onChange={() => setPlan(NEED_ADVICE)} />
            Cần tư vấn
          </label>
        </div>
      </fieldset>
      <label className="bgw-field"><span>Nhu cầu website <i aria-hidden="true">*</i></span><textarea name="message" rows={4} maxLength={2000} required placeholder="Lĩnh vực hoạt động, mục tiêu website, chức năng cần có…" /></label>
      <div className="bgw-trap" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {error && <p className="bgw-form__error" role="alert">{error}</p>}
      <button className="s-btn s-btn--primary s-btn--lg bgw-form__submit" disabled={state === 'busy'}>{state === 'busy' ? 'Đang gửi…' : cta}</button>
    </form>
  );
}
