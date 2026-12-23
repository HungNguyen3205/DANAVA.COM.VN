'use client';
/** Ô nhập gọn cho trình sửa webinar: chữ, đoạn, danh sách mỗi dòng một ý, ảnh thư viện, danh sách khối lặp. */
import { useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2, Upload, X } from 'lucide-react';
import { LibraryButton, uploadMedia } from '../../MediaPicker';

export function Text({ label, value, onChange, wide, hint, max = 300, placeholder, type = 'text' }: {
  label: string; value: string; onChange: (v: string) => void; wide?: boolean; hint?: ReactNode; max?: number; placeholder?: string; type?: string;
}) {
  return (
    <label className={`ldp-field${wide ? ' ldp-field--wide' : ''}`}><span>{label}</span>
      <input type={type} value={value} maxLength={max} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Area({ label, value, onChange, rows = 3, hint, max = 2000 }: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: ReactNode; max?: number }) {
  return (
    <label className="ldp-field ldp-field--wide"><span>{label}</span>
      <textarea rows={rows} value={value} maxLength={max} onChange={e => onChange(e.target.value)} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

/** Mảng chuỗi ↔ ô nhiều dòng (mỗi dòng một ý). Giữ dòng trống khi đang gõ; máy chủ bỏ dòng trống khi lưu. */
export function Lines({ label, value, onChange, rows = 4, hint }: { label: string; value: string[]; onChange: (v: string[]) => void; rows?: number; hint?: string }) {
  return (
    <label className="ldp-field ldp-field--wide"><span>{label}</span>
      <textarea rows={rows} value={value.join('\n')} onChange={e => onChange(e.target.value.split('\n').slice(0, 40))} />
      <small>{hint || 'Mỗi dòng một ý.'}</small>
    </label>
  );
}

export function ImageField({ label, value, onChange, wide }: { label: string; value: string; onChange: (v: string) => void; wide?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true); setErr('');
    try { onChange(await uploadMedia(file)); } catch (e) { setErr(e instanceof Error ? e.message : 'Lỗi tải ảnh'); }
    setBusy(false);
    if (input.current) input.current.value = '';
  };
  return (
    <div className={`ldp-field wa-img${wide ? ' ldp-field--wide' : ''}`}>
      <span>{label}</span>
      <div className="wa-img__row">
        {value ? <img src={value} alt="" /> : <i aria-hidden="true"><ImagePlus size={18} /></i>}
        <div className="wa-img__acts">
          <LibraryButton value={value} onPick={onChange} className="ax-btn ax-btn--secondary ax-btn--sm">Thư viện</LibraryButton>
          <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" disabled={busy} onClick={() => input.current?.click()}><Upload size={13} /> {busy ? 'Đang tải…' : 'Tải lên'}</button>
          {value && <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" onClick={() => onChange('')} aria-label={`Gỡ ${label}`}><X size={13} /></button>}
        </div>
      </div>
      <input ref={input} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e => upload(e.target.files?.[0])} />
      {err && <small className="wa-err">{err}</small>}
    </div>
  );
}

/** Danh sách khối lặp (tính năng, diễn giả, FAQ…): thêm, xoá, lên/xuống. */
export function Rows<T>({ items, onChange, blank, render, addLabel, max = 30, label }: {
  items: T[]; onChange: (v: T[]) => void; blank: () => T; render: (item: T, set: (patch: Partial<T>) => void, i: number) => ReactNode; addLabel: string; max?: number; label: (item: T, i: number) => string;
}) {
  const move = (i: number, d: number) => { const n = [...items]; [n[i], n[i + d]] = [n[i + d], n[i]]; onChange(n); };
  return (
    <div className="wa-rows ldp-field--wide">
      {items.map((it, i) => (
        <div className="wa-row" key={i}>
          <div className="wa-row__head">
            <b>{i + 1}. {label(it, i) || 'Chưa đặt tên'}</b>
            <span>
              <button type="button" className="ax-icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Lên trên"><ArrowUp size={15} /></button>
              <button type="button" className="ax-icon-btn" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Xuống dưới"><ArrowDown size={15} /></button>
              <button type="button" className="ax-icon-btn" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Xoá mục"><Trash2 size={15} /></button>
            </span>
          </div>
          <div className="ldp-form">{render(it, patch => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x))), i)}</div>
        </div>
      ))}
      {items.length < max && <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm wa-rows__add" onClick={() => onChange([...items, blank()])}><Plus size={14} /> {addLabel}</button>}
    </div>
  );
}
