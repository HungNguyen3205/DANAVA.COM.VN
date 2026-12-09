'use client';
/** Khung ứng dụng: thanh trên (logo, không gian làm việc, tìm kiếm, tài khoản) + menu chính. Điện thoại: menu thành thanh dưới. */
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import { LayoutGrid, LayoutTemplate, Image as ImageIcon, Inbox, Settings, Search, LogOut, ChevronDown, ExternalLink } from 'lucide-react';
import { useBuilder } from './BuilderGate';

const NAV = [
  { href: '/builder/', label: 'Website của tôi', icon: LayoutGrid },
  { href: '/builder/mau/', label: 'Kho mẫu', icon: LayoutTemplate },
  { href: '/builder/anh/', label: 'Thư viện ảnh', icon: ImageIcon },
  { href: '/builder/khach/', label: 'Khách liên hệ', icon: Inbox },
  { href: '/builder/cai-dat/', label: 'Cài đặt', icon: Settings }
];
const ROLE_LABEL: Record<string, string> = { manager: 'Quản lý', editor: 'Biên tập', viewer: 'Chỉ xem' };

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { user, workspaces, ws, setWs, logout } = useBuilder();
  const [userOpen, setUserOpen] = useState(false);
  const active = (href: string) => (href === '/builder/' ? path === '/builder/' || path === '/builder' : path.startsWith(href));

  function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get('q') || '').trim();
    router.push(q ? `/builder/?q=${encodeURIComponent(q)}` : '/builder/');
  }

  return (
    <div className="bd-app">
      <a className="bd-skip" href="#bd-main">Đến nội dung chính</a>
      <header className="bd-top">
        <Link href="/builder/" className="bd-top__brand" aria-label="DANAVA Web Builder — Website của tôi">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/danava-logo.png" alt="" width={72} height={36} />
          <span>Web Builder</span>
        </Link>
        <label className="bd-top__ws">
          <span className="bd-sr">Không gian làm việc</span>
          <select value={ws?.id || ''} onChange={e => setWs(e.target.value)} disabled={workspaces.length < 2} title="Không gian làm việc">
            {workspaces.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          {workspaces.length > 1 && <ChevronDown aria-hidden="true" />}
        </label>
        <form className="bd-top__search" role="search" onSubmit={search}>
          <Search aria-hidden="true" />
          <input name="q" type="search" placeholder="Tìm website theo tên hoặc địa chỉ" aria-label="Tìm website" key={path} />
        </form>
        <div className="bd-user">
          <button className="bd-user__btn" aria-expanded={userOpen} aria-haspopup="menu" onClick={() => setUserOpen(o => !o)}>
            <span className="bd-avatar" aria-hidden="true">{user.name.trim().charAt(0).toUpperCase() || 'D'}</span>
            <span className="bd-user__name">{user.name}<small>{ws ? ROLE_LABEL[ws.role] : ''}</small></span>
            <ChevronDown aria-hidden="true" />
          </button>
          {userOpen && (
            <div className="bd-menu__list bd-user__menu" role="menu" onMouseLeave={() => setUserOpen(false)}>
              <Link role="menuitem" href="/admin/" onClick={() => setUserOpen(false)}><ExternalLink aria-hidden="true" /> Trang quản trị DANAVA</Link>
              <button role="menuitem" onClick={logout}><LogOut aria-hidden="true" /> Đăng xuất</button>
            </div>
          )}
        </div>
      </header>
      <nav className="bd-nav" aria-label="Menu chính">
        {NAV.map(n => (
          <Link key={n.href} href={n.href} className={active(n.href) ? 'is-on' : ''} aria-current={active(n.href) ? 'page' : undefined}>
            <n.icon aria-hidden="true" /><span>{n.label}</span>
          </Link>
        ))}
        <p className="bd-nav__foot">Bản dùng nội bộ · môi trường thử nghiệm</p>
      </nav>
      <main className="bd-main" id="bd-main" tabIndex={-1}>{children}</main>
    </div>
  );
}
