'use client';
/**
 * Form liên hệ trên website khách. Chỉ gửi được ở bản công khai (/s/<địa chỉ>/): gửi tới /api/site-form/,
 * chỉ báo thành công khi máy chủ đã lưu. Trong trình sửa / bản xem trước: không gửi và nói rõ lý do.
 */
import { useState, type FormEvent } from 'react';
import type { Mode } from './BwSite';

export function BwForm({ slug, page, mode, askEmail, askMessage, button, success }: { slug: string; page: string; mode: Mode; askEmail: boolean; askMessage: boolean; button: string; success: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');
  const live = mode === 'public';
  const uid = `bwf-${page || 'home'}`;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!live) { setError(mode === 'preview' ? 'Đây là bản xem trước: form chỉ gửi được trên trang đã xuất bản.' : ''); return; }
    if (state === 'busy') return;
    const f = new FormData(e.currentTarget);
    const name = String(f.get('name') || '').trim(), phone = String(f.get('phone') || '').trim();
    if (name.length < 2) return setError('Vui lòng nhập họ và tên.');
    if (phone.replace(/\D/g, '').length < 9) return setError('Vui lòng nhập số điện thoại hợp lệ.');
    setState('busy'); setError('');
    try {
      const r = await fetch('/api/site-form/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site: slug, page, name, phone, email: String(f.get('email') || ''), message: String(f.get('message') || ''), website: String(f.get('website') || '') })
      });
      const v = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(v.error || 'Chưa gửi được. Bạn thử lại nhé.');
      setState('done');
    } catch (err) {
      setError(err instanceof TypeError ? 'Không kết nối được. Kiểm tra mạng rồi thử lại.' : (err as Error).message);
      setState('idle');
    }
  }

  if (state === 'done') return <div className="bw-form bw-form--done" role="status"><strong>✓</strong><p>{success}</p></div>;
  const off = mode === 'edit' || mode === 'thumb';
  return (
    <form className="bw-form" onSubmit={submit} noValidate>
      <label htmlFor={`${uid}-n`}>Họ và tên</label>
      <input id={`${uid}-n`} name="name" autoComplete="name" maxLength={150} required disabled={off} />
      <label htmlFor={`${uid}-p`}>Số điện thoại</label>
      <input id={`${uid}-p`} name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} required disabled={off} />
      {askEmail && <><label htmlFor={`${uid}-e`}>Email</label><input id={`${uid}-e`} name="email" type="email" autoComplete="email" maxLength={200} disabled={off} /></>}
      {askMessage && <><label htmlFor={`${uid}-m`}>Nội dung cần tư vấn</label><textarea id={`${uid}-m`} name="message" rows={3} maxLength={3000} disabled={off} /></>}
      <div className="bw-trap" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
      {error && <p className="bw-form__error" role="alert">{error}</p>}
      <button className="bw-btn" type="submit" disabled={off || state === 'busy'}>{state === 'busy' ? 'Đang gửi…' : button}</button>
      {mode === 'preview' && !error && <p className="bw-form__hint">Bản xem trước: form chỉ gửi được sau khi xuất bản.</p>}
    </form>
  );
}
