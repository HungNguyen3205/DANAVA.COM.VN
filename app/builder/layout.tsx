import type { Metadata } from 'next';
import '../fonts.css';
import './builder.css';
import '../bw-site.css';

/**
 * DANAVA Web Builder: ứng dụng nội bộ tạo website cho khách. Không lập chỉ mục, không gắn đo lường của website DANAVA
 * (app/layout.tsx bỏ qua nhờ cờ x-danava-surface do proxy.ts đặt).
 */
export const metadata: Metadata = {
  title: { default: 'DANAVA Web Builder', template: '%s · DANAVA Web Builder' },
  robots: { index: false, follow: false }
};

export default function BuilderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
