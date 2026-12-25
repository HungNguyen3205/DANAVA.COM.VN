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

export function Area({ label, value, onChange, rows = 3, hint, max = 2000, placeholder }: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: ReactNode; max?: number; placeholder?: string }) {
  return (
    <label className="ldp-field ldp-field--wide"><span>{label}</span>
      <textarea rows={rows} value={value} maxLength={max} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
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

/**
 * Danh sách khối lặp (tính năng, diễn giả, FAQ, ưu đãi…): mỗi mục gập thành một dòng, bấm để mở sửa; thêm / xoá / lên / xuống.
 * Mục vừa thêm tự mở. `head`: nút nhỏ thêm vào dòng tiêu đề (vd. bật/tắt hiện ưu đãi).
 */
export function Rows<T>({ items, onChange, blank, render, addLabel, max = 30, label, head }: {
  items: T[]; onChange: (v: T[]) => void; blank: () => T; render: (item: T, set: (patch: Partial<T>) => void, i: number) => ReactNode; addLabel: string; max?: number; label: (item: T, i: number) => string;
  head?: (item: T, set: (patch: Partial<T>) => void, i: number) => ReactNode;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const move = (i: number, d: number) => { const n = [...items]; [n[i], n[i + d]] = [n[i + d], n[i]]; onChange(n); if (open === i) setOpen(i + d); else if (open === i + d) setOpen(i); };
  const setAt = (i: number) => (patch: Partial<T>) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <div className="wa-rows ldp-field--wide">
      {items.map((it, i) => {
        const on = open === i;
        return (
          <div className={`wa-row${on ? ' is-open' : ''}`} key={i}>
            <div className="wa-row__head">
              <button type="button" className="wa-row__toggle" aria-expanded={on} onClick={() => setOpen(on ? null : i)}>
                <span className="wa-row__num">{i + 1}</span><b>{label(it, i) || 'Chưa đặt tên'}</b><i className="wa-row__chev" aria-hidden="true" />
              </button>
              <span className="wa-row__acts">
                {head?.(it, setAt(i), i)}
                <button type="button" className="ax-icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Lên trên" title="Lên trên"><ArrowUp size={15} /></button>
                <button type="button" className="ax-icon-btn" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Xuống dưới" title="Xuống dưới"><ArrowDown size={15} /></button>
                <button type="button" className="ax-icon-btn wa-row__del" onClick={() => { onChange(items.filter((_, j) => j !== i)); setOpen(null); }} aria-label="Xoá mục" title="Xoá"><Trash2 size={15} /></button>
              </span>
            </div>
            {on && <div className="ldp-form wa-row__body">{render(it, setAt(i), i)}</div>}
          </div>
        );
      })}
      {items.length < max && <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm wa-rows__add" onClick={() => { onChange([...items, blank()]); setOpen(items.length); }}><Plus size={14} /> {addLabel}</button>}
    </div>
  );
}
