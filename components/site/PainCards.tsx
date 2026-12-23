/**
 * Thẻ "vấn đề / nỗi đau" kiểu thẻ navy của trang Digital Marketing (MarketingPage → .mk-problem):
 * icon cam, tiêu đề lớn, mô tả, liên kết cam, phần minh hoạ dưới đáy trên bệ phát sáng.
 * Minh hoạ: ảnh do admin chọn (ví dụ hình 3D) hoặc — khi chưa có ảnh — ô kính nổi chứa icon lớn dựng bằng CSS (không dùng ảnh giả).
 * Dùng chung: trang webinar (components/site/webinar/WebinarLanding.tsx) và khối "Nỗi đau khách hàng" của trang chiến dịch.
 */
import Link from 'next/link';
import {
  ArrowUpRight, BarChart3, Building2, CalendarClock, CalendarDays, CircleAlert, Clock, FileSpreadsheet, HeartHandshake, LineChart,
  Network, QrCode, Receipt, UserCog, Users, Wallet, type LucideIcon
} from 'lucide-react';
import { PAIN_ICON_LABELS, PAIN_ICON_OPTIONS, type PainIconKey } from '@/lib/pain-icons';
import '@/app/(site)/site-pains.css';

const ICONS: Record<PainIconKey, LucideIcon> = {
  excel: FileSpreadsheet, renew: CalendarClock, schedule: CalendarDays, checkin: QrCode, revenue: Wallet, debt: Receipt, staff: UserCog,
  members: Users, time: Clock, branches: Building2, network: Network, report: BarChart3, growth: LineChart, care: HeartHandshake, alert: CircleAlert
};
export const PAIN_ICONS: Record<string, { label: string; Icon: LucideIcon }> = Object.fromEntries(
  (Object.keys(PAIN_ICON_LABELS) as PainIconKey[]).map(k => [k, { label: PAIN_ICON_LABELS[k], Icon: ICONS[k] }])
);
export { PAIN_ICON_OPTIONS };

/** Chưa chọn icon → đoán theo chữ của vấn đề */
const GUESS: [RegExp, string][] = [
  [/excel|sổ sách|bảng tính/i, 'excel'], [/gia hạn|hết hạn/i, 'renew'], [/lịch|lớp|huấn luyện viên/i, 'schedule'], [/điểm danh|check-?in/i, 'checkin'],
  [/công nợ|hoá đơn|hóa đơn/i, 'debt'], [/doanh thu|tiền/i, 'revenue'], [/nhân viên|nhân sự/i, 'staff'], [/có mặt|thời gian/i, 'time'],
  [/chi nhánh|nhân rộng|mở rộng/i, 'branches'], [/đồng bộ/i, 'network'], [/chăm sóc|giữ chân/i, 'care'], [/hội viên|khách/i, 'members'], [/báo cáo/i, 'report']
];
export const painIcon = (key: string, title: string) => PAIN_ICONS[key] || PAIN_ICONS[GUESS.find(([re]) => re.test(title))?.[1] || 'alert'];

export type PainCard = { title: string; text?: string; icon?: string; image?: string; linkLabel?: string; linkHref?: string };

function CardLink({ label, href }: { label: string; href: string }) {
  if (!label || !href) return null;
  const inner = <><span>{label}</span><ArrowUpRight aria-hidden="true" /></>;
  if (href.startsWith('http')) return <a href={href} target="_blank" rel="noopener">{inner}</a>;
  if (href.startsWith('#')) return <a href={href}>{inner}</a>;
  return <Link href={href}>{inner}</Link>;
}

export function PainCards({ items, field }: { items: PainCard[]; field?: string }) {
  return (
    <ul className="pc-grid" data-field={field}>
      {items.map((it, i) => {
        const { Icon } = painIcon(it.icon || '', it.title);
        return (
          <li key={i} className={`pc-card${it.text ? '' : ' pc-card--short'}`}>
            <div className="pc-copy">
              <Icon className="pc-icon" aria-hidden="true" />
              <h3>{it.title}</h3>
              {it.text && <p>{it.text}</p>}
              <CardLink label={it.linkLabel || ''} href={it.linkHref || ''} />
            </div>
            <div className="pc-art" aria-hidden="true">
              <div className="pc-scene">
                {it.image ? <img src={it.image} alt="" loading="lazy" /> : (
                  <>
                    <i className="pc-glass" />
                    <span className="pc-tile"><Icon /></span>
                    <i className="pc-chip pc-chip--a" /><i className="pc-chip pc-chip--b" /><i className="pc-chip pc-chip--c" />
                  </>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
