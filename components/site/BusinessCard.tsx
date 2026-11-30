/**
 * Hồ sơ năng lực mẫu "Danh thiếp": một tấm thẻ gọn — ảnh, họ tên, chức danh, giới thiệu, chuyên môn,
 * gọi / Zalo / email / website riêng, mã QR và nút lưu danh bạ. CSS: app/profile-canvas.css (tiền tố bc-).
 * Không dùng hook → chạy được ở trang công khai (server) lẫn bản xem trước trong admin.
 */
import { Globe, Mail, MessageCircle, Phone } from 'lucide-react';
import type { TeamCard } from '@/lib/team-card';
import { cropStyle } from '@/lib/image-crop';
import { telOf } from '@/lib/staff-page';
import { getStaffInitials } from '@/lib/staff';
import { QrSvg } from './ProfileCanvas';
import SaveContact from './SaveContact';

const host = (u: string) => u.replace(/^https:\/\//, '').replace(/\/$/, '');

export default function BusinessCard({ card, url, first = true }: { card: TeamCard; url: string; first?: boolean }) {
  const tel = telOf(card.phone), H = first ? 'h1' : 'h2';
  return (
    <div className="bc-wrap">
    <article className="bc" aria-label={`Danh thiếp ${card.name}`}>
      <div className="bc__side">
        <img className="bc__logo" src="/assets/danava-logo-trim.png" alt="DANAVA Solutions" width={554} height={135} />
        <span className="bc__ring" aria-hidden="true" />
        {card.photo
          ? <img className={`bc__photo${card.cut ? ' is-cut' : ''}`} src={card.cut || card.photo} alt={`Ảnh ${card.name}`} style={card.cut ? undefined : cropStyle(card.crop)} />
          : <span className="bc__ph" aria-hidden="true">{getStaffInitials(card.name.replace(/^(dr|mr|ms|mrs)\.?\s+/i, ''))}</span>}
      </div>

      <div className="bc__main">
        <p className="bc__kicker">{card.group}{card.group && card.dept ? <i aria-hidden="true">·</i> : null}{card.dept}</p>
        <H className="bc__name">{card.name}</H>
        <p className="bc__role">{card.role}</p>
        <p className="bc__bio">{card.bio}</p>
        {card.skills.length > 0 && <ul className="bc__chips">{card.skills.map((s, i) => <li key={i}>{s}</li>)}</ul>}

        <ul className="bc__contact">
          {tel && <li><Phone aria-hidden="true" /><a href={`tel:${tel}`}>{card.phone}</a></li>}
          {tel && <li><MessageCircle aria-hidden="true" /><a href={`https://zalo.me/${tel.replace(/^\+84/, '0')}`} target="_blank" rel="noopener noreferrer">Zalo {card.phone}</a></li>}
          {card.email && <li className="is-wide"><Mail aria-hidden="true" /><a href={`mailto:${card.email}`}>{card.email}</a></li>}
          {card.website && <li className="is-wide"><Globe aria-hidden="true" /><a href={card.website} target="_blank" rel="noopener noreferrer">{host(card.website)}</a></li>}
        </ul>

        <div className="bc__btns">
          {tel && <a className="bc__btn bc__btn--main" href={`tel:${tel}`}><Phone aria-hidden="true" />Gọi ngay</a>}
          <SaveContact card={card} url={url} />
          {card.website && <a className="bc__btn" href={card.website} target="_blank" rel="noopener noreferrer"><Globe aria-hidden="true" />Website riêng</a>}
        </div>
      </div>

      {url && (
        <figure className="bc__qr">
          <QrSvg value={url} label={`Mã QR mở danh thiếp của ${card.name}`} />
          <figcaption>Quét để lưu</figcaption>
        </figure>
      )}
    </article>
    </div>
  );
}
