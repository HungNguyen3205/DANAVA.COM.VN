/** Trang /doi-ngu/<mã>/ khi thành viên đã soạn và bật hiển thị hồ sơ năng lực (lib/staff-page.ts). */
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { StaffPage } from '@/lib/staff-page';
import type { TeamCard } from '@/lib/team-card';
import BusinessCard from './BusinessCard';
import ProfileCanvas from './ProfileCanvas';
import ProfileShare from './ProfileShare';

/** card: mẫu danh thiếp (mặc định); page: trang nhiều khung tự thiết kế */
export default function MemberProfile({ page, card, name, url }: { page?: StaffPage | null; card?: TeamCard; name: string; url: string }) {
  return (
    <main id="main" className="nl-page">
      <div className="s-container">
        <nav className="nl-page__bar" aria-label="Điều hướng hồ sơ">
          <Link href="/doi-ngu/" className="nl-page__back"><ArrowLeft aria-hidden="true" />{card?.ui.back || 'Đội ngũ DANAVA'}</Link>
          {/* Danh thiếp có mục chia sẻ riêng trong khung giới thiệu */}
          {!card && <ProfileShare url={url} name={name} />}
        </nav>
        {card ? <BusinessCard card={card} url={url} /> : page ? <ProfileCanvas page={page} name={name} url={url} /> : null}
        <p className="nl-page__foot">{card?.ui.foot || 'Hồ sơ năng lực'} · <b>DANAVA Solutions</b> · {card?.ui.address || '08 Đặng Vũ Hỷ, An Hải, Đà Nẵng'} · danava.com.vn</p>
      </div>
    </main>
  );
}
