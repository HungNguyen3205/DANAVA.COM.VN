import '../fonts.css';
import '../globals.css';
import './admin-studio.css';
import './admin-login.css';
import './admin-ui.css';
import '../profile-canvas.css';
import './admin-profile.css';
import './admin-staff.css';
import './admin-crm-billing.css';
import './admin-crm-flow.css';
import './admin-settings.css';
import './admin-post.css';
import './admin-leads.css';
import './admin-comments.css';
import type { Metadata, Viewport } from 'next';
import AdminGate from '@/components/AdminGate';
import { AdminAppBoot } from '@/components/admin/AdminApp';

/** Ứng dụng quản trị riêng (cài về máy mở thẳng /admin/, tách khỏi website): file cài đặt public/admin.webmanifest, service worker public/admin-sw.js. */
export const metadata: Metadata = {
  manifest: '/admin.webmanifest',
  applicationName: 'DANAVA Admin',
  appleWebApp: { capable: true, title: 'DANAVA Admin', statusBarStyle: 'default' },
  robots: { index: false, follow: false }
};
export const viewport: Viewport = { themeColor: '#13244f' };

/**
 * CMS: stylesheet admin (website công khai không nạp các file này).
 * AdminGate đặt ở layout để giữ nguyên khi chuyển giữa các mục /admin/…: phiên chỉ kiểm tra và nội dung chỉ tải một lần,
 * không hiện lại màn đăng nhập mỗi lần chuyển trang.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <><AdminGate>{children}</AdminGate><AdminAppBoot /></>;
}
