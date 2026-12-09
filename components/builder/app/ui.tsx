'use client';
/** Thành phần giao diện dùng chung của Web Builder: hộp thoại, menu, thông báo nhanh, ảnh thu nhỏ website, minh họa trạng thái trống. */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertTriangle, X, MoreHorizontal } from 'lucide-react';
import { PageView } from '../site/BwSite';
import type { SiteDoc } from '@/lib/builder/schema';

/* ---------- Thông báo nhanh ---------- */
type ToastItem = { id: number; text: string; kind: 'ok' | 'error' };
export function toast(text: string, kind: 'ok' | 'error' = 'ok') {
  window.dispatchEvent(new CustomEvent('bw-toast', { detail: { text, kind } }));
}
export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    let n = 0;
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail as { text: string; kind: 'ok' | 'error' };
      const id = ++n;
      setItems(x => [...x.slice(-2), { id, ...d }]);
      setTimeout(() => setItems(x => x.filter(i => i.id !== id)), d.kind === 'error' ? 7000 : 3500);
    };
    window.addEventListener('bw-toast', on);
    return () => window.removeEventListener('bw-toast', on);
  }, []);
  return (
    <div className="bd-toasts" aria-live="polite">
      {items.map(t => (
        <div key={t.id} className={`bd-toast bd-toast--${t.kind}`} role={t.kind === 'error' ? 'alert' : 'status'}>
          {t.kind === 'ok' ? <CheckCircle2 aria-hidden="true" /> : <AlertTriangle aria-hidden="true" />}<span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Hộp thoại ---------- */
export function Dialog({ title, onClose, children, wide, footer }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean | 'full'; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    el?.querySelector<HTMLElement>('[autofocus], input, select, textarea, button:not(.bd-dialog__x)')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
      if (e.key === 'Tab' && el) {
        const f = [...el.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex="0"]')];
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener('keydown', key);
    document.body.classList.add('bd-lock');
    return () => { document.removeEventListener('keydown', key); document.body.classList.remove('bd-lock'); prev?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="bd-modal" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} className={`bd-dialog ${wide === 'full' ? 'bd-dialog--full' : wide ? 'bd-dialog--wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="bd-dialog__head"><h2>{title}</h2><button className="bd-icon-btn bd-dialog__x" onClick={onClose} aria-label="Đóng"><X aria-hidden="true" /></button></header>
        <div className="bd-dialog__body">{children}</div>
        {footer && <footer className="bd-dialog__foot">{footer}</footer>}
      </div>
    </div>
  );
}

export function Confirm({ title, text, confirm, danger, onConfirm, onClose, busy }: { title: string; text: ReactNode; confirm: string; danger?: boolean; onConfirm: () => void; onClose: () => void; busy?: boolean }) {
  return (
    <Dialog title={title} onClose={onClose} footer={<>
      <button className="bd-btn" onClick={onClose}>Hủy</button>
      <button className={`bd-btn ${danger ? 'bd-btn--danger' : 'bd-btn--primary'}`} onClick={onConfirm} disabled={busy}>{confirm}</button>
    </>}>
      <div className="bd-confirm">{text}</div>
    </Dialog>
  );
}

/* ---------- Menu thao tác ---------- */
export type MenuItem = { label: string; icon?: ReactNode; onClick: () => void; danger?: boolean; disabled?: boolean } | 'sep';
export function Menu({ items, label = 'Thêm thao tác' }: { items: MenuItem[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); box.current?.querySelector<HTMLElement>('.bd-menu__btn')?.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const f = [...(box.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') || [])];
        const i = f.indexOf(document.activeElement as HTMLElement);
        f[(i + (e.key === 'ArrowDown' ? 1 : -1) + f.length) % f.length]?.focus();
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', key);
    box.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', key); };
  }, [open]);
  return (
    <div className="bd-menu" ref={box}>
      <button className="bd-icon-btn bd-menu__btn" aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen(o => !o)}><MoreHorizontal aria-hidden="true" /></button>
      {open && (
        <div className="bd-menu__list" role="menu">
          {items.map((it, i) => it === 'sep'
            ? <hr key={i} />
            : <button key={i} role="menuitem" className={it.danger ? 'is-danger' : ''} disabled={it.disabled} onClick={() => { setOpen(false); it.onClick(); }}>{it.icon}{it.label}</button>)}
        </div>
      )}
    </div>
  );
}

/* ---------- Ảnh thu nhỏ: chính trang web vẽ ở khổ 1280px rồi thu nhỏ ---------- */
export function Thumb({ doc, width = 1280, className = '' }: { doc: SiteDoc; width?: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / width);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  const page = doc.pages[0];
  return (
    <div ref={box} className={`bd-thumb ${className}`} aria-hidden="true" inert>
      {page && scale > 0 && (
        <div className="bd-thumb__in" style={{ width, transform: `scale(${scale})` }}>
          <PageView ctx={{ doc, page, base: '', mode: 'thumb', slug: '' }} />
        </div>
      )}
    </div>
  );
}

/* ---------- Minh họa trạng thái trống ---------- */
export function EmptyArt({ kind = 'sites' }: { kind?: 'sites' | 'search' | 'leads' | 'media' }) {
  return (
    <svg className="bd-art" viewBox="0 0 240 150" aria-hidden="true">
      <defs>
        <linearGradient id={`bda-${kind}`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#eaeefb" /><stop offset="1" stopColor="#fff1d2" /></linearGradient>
      </defs>
      <ellipse cx="120" cy="136" rx="96" ry="8" fill="#eef1f8" />
      <rect x="34" y="20" width="172" height="108" rx="14" fill={`url(#bda-${kind})`} stroke="#c9d4f5" strokeWidth="2" />
      <rect x="34" y="20" width="172" height="20" rx="10" fill="#fff" stroke="#c9d4f5" strokeWidth="2" />
      <circle cx="48" cy="30" r="3" fill="#f2850e" /><circle cx="58" cy="30" r="3" fill="#f5ae1b" /><circle cx="68" cy="30" r="3" fill="#53a5db" />
      {kind === 'search' ? (
        <g fill="none" stroke="#2b4294" strokeWidth="5" strokeLinecap="round"><circle cx="114" cy="80" r="20" /><path d="M129 95l16 16" /></g>
      ) : kind === 'leads' ? (
        <g><rect x="66" y="54" width="108" height="14" rx="7" fill="#fff" /><rect x="66" y="76" width="108" height="14" rx="7" fill="#fff" /><rect x="96" y="98" width="48" height="16" rx="8" fill="#2b4294" /></g>
      ) : kind === 'media' ? (
        <g><path d="M70 108l26-30 20 22 14-14 32 22z" fill="#2b4294" opacity=".85" /><circle cx="150" cy="66" r="10" fill="#f5ae1b" /></g>
      ) : (
        <g><rect x="54" y="52" width="70" height="10" rx="5" fill="#2b4294" /><rect x="54" y="70" width="52" height="7" rx="3.5" fill="#9fb0e0" /><rect x="54" y="88" width="34" height="14" rx="7" fill="#f2850e" /><rect x="138" y="52" width="52" height="54" rx="10" fill="#fff" /><path d="M146 96l12-14 9 10 6-6 9 10z" fill="#53a5db" /></g>
      )}
    </svg>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="bd-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
