'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

/**
 * Header riêng của trang /webinar/: logo trái, capsule điều hướng phải, nút "Đăng ký tham gia ↗".
 * Nằm trên hero (trong suốt), cuộn xuống chuyển sang nền kính mờ. Liên kết là neo trong trang — các section có scroll-margin-top = chiều cao header.
 * Điện thoại: nút mở menu (aria-expanded, aria-controls), Esc hoặc bấm liên kết để đóng.
 */
const LINKS = [
  { href: '#tong-quan', label: 'Tổng quan' },
  { href: '#noi-dung', label: 'Nội dung' },
  { href: '#dien-gia', label: 'Diễn giả' },
  { href: '#lien-he', label: 'Liên hệ' }
];

export function EventHeader() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);

  return (
    <header className={`wbx-head${solid || open ? ' is-solid' : ''}${open ? ' is-open' : ''}`}>
      <div className="wbx-wrap wbx-head__bar">
        <Link className="wbx-logo" href="/" aria-label="DANAVA Solutions — Trang chủ">
          <img className="wbx-logo__light" src="/assets/danava-logo-light.png" alt="DANAVA Solutions" width={554} height={135} />
        </Link>
        <nav className="wbx-nav" aria-label="Điều hướng trang webinar">
          <ul className="wbx-capsule">
            {LINKS.map(l => <li key={l.href}><a href={l.href}>{l.label}</a></li>)}
          </ul>
          <a className="wbx-btn wbx-btn--accent wbx-head__cta" href="#dang-ky">Đăng ký tham gia <span aria-hidden="true">↗</span></a>
        </nav>
        <button ref={btn} type="button" className="wbx-burger" aria-expanded={open} aria-controls="wbx-mnav" aria-label={open ? 'Đóng menu' : 'Mở menu'} onClick={() => setOpen(v => !v)}>
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
      <nav id="wbx-mnav" className="wbx-mnav" aria-label="Điều hướng trang webinar (điện thoại)" hidden={!open}>
        <ul>
          {LINKS.map(l => <li key={l.href}><a href={l.href} onClick={() => setOpen(false)}>{l.label}</a></li>)}
        </ul>
        <a className="wbx-btn wbx-btn--accent" href="#dang-ky" onClick={() => setOpen(false)}>Đăng ký tham gia <span aria-hidden="true">↗</span></a>
      </nav>
    </header>
  );
}
