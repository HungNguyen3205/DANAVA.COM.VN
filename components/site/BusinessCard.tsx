/**
 * Hồ sơ năng lực mẫu "Danh thiếp": tấm danh thiếp 2 mặt như bản in, lật 3D được (CardFlip.tsx; CSS: app/profile-canvas.css, tiền tố vc-)
 *  - Mặt trước (nền trắng, dải sóng cam/xanh): ảnh trong khung bo góc + logo, nhóm · phòng ban, họ tên, chức danh,
 *    điện thoại / Zalo / email / địa chỉ / website riêng, mã QR lưu liên hệ.
 *  - Mặt sau (nền navy): logo lớn, khẩu hiệu, nhóm · phòng ban.
 *  - Bên dưới: nút Gọi / Zalo / Lưu danh bạ / Website, giới thiệu, chuyên môn.
 * Chữ trên thẻ co giãn theo bề rộng thẻ (đơn vị cqw) nên thẻ giữ đúng tỉ lệ ở mọi màn hình.
 * Không dùng hook → chạy được ở trang công khai (server) lẫn bản xem trước trong admin.
 */
import { Globe, Mail, MapPin, MessageCircle, Phone, Smartphone } from 'lucide-react';
import type { TeamCard } from '@/lib/team-card';
import { cropStyle } from '@/lib/image-crop';
import { telOf } from '@/lib/staff-page';
import { getStaffInitials } from '@/lib/staff';
import BrandQr from './BrandQr';
import SaveContact from './SaveContact';
import CardFlip from './CardFlip';
import CardShare from './CardShare';

const host = (u: string) => u.replace(/^https:\/\//, '').replace(/\/$/, '');

/** Dải sóng trang trí mặt trước: góc trên phải + góc dưới trái */
function FrontWaves() {
  return (
    <svg className="vc-waves" viewBox="0 0 1600 1000" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="vcO" x1="0" x2="1"><stop offset="0" stopColor="#ffbf3f" /><stop offset=".55" stopColor="#f2850e" /><stop offset="1" stopColor="#e0650a" /></linearGradient>
        <linearGradient id="vcB" x1="0" x2="1"><stop offset="0" stopColor="#2b4294" /><stop offset="1" stopColor="#13244f" /></linearGradient>
      </defs>
      <path d="M820 0 C1060 70 1290 150 1600 150 L1600 0 Z" fill="url(#vcB)" />
      <path d="M900 0 C1120 60 1330 112 1600 104 L1600 0 Z" fill="#5d8ff0" />
      <path d="M960 0 C1160 52 1360 84 1600 70 L1600 0 Z" fill="url(#vcO)" />
      <path d="M1120 0 C1270 34 1430 46 1600 34 L1600 0 Z" fill="#ffd27a" />
      <path d="M0 860 C260 880 520 930 860 1000 L0 1000 Z" fill="url(#vcB)" />
      <path d="M0 895 C260 910 500 950 760 1000 L0 1000 Z" fill="#5d8ff0" />
      <path d="M0 920 C240 930 470 962 640 1000 L0 1000 Z" fill="url(#vcO)" />
      <path d="M0 958 C160 962 300 980 420 1000 L0 1000 Z" fill="#e0650a" />
    </svg>
  );
}

/** Dải sóng mặt sau: mép phải + góc trên trái, chấm bi nền */
function BackWaves() {
  return (
    <svg className="vc-waves" viewBox="0 0 1600 1000" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="vcO2" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ffbf3f" /><stop offset="1" stopColor="#e0650a" /></linearGradient>
      </defs>
      <path d="M1600 0 L1600 1000 L1290 1000 C1470 760 1440 330 1600 0 Z" fill="#5d8ff0" opacity=".9" />
      <path d="M1600 0 L1600 1000 L1380 1000 C1530 740 1500 320 1600 60 Z" fill="url(#vcO2)" />
      <path d="M1600 120 L1600 1000 L1480 1000 C1570 760 1560 420 1600 120 Z" fill="#e0650a" />
      <path d="M0 0 L520 0 C380 90 180 230 0 420 Z" fill="#5d8ff0" opacity=".85" />
      <path d="M0 0 L420 0 C290 80 140 190 0 330 Z" fill="url(#vcO2)" />
    </svg>
  );
}

export default function BusinessCard({ card, url, first = true }: { card: TeamCard; url: string; first?: boolean }) {
  const tel = telOf(card.phone), H = first ? 'h1' : 'h2', ui = card.ui;
  const zalo = tel ? `https://zalo.me/${tel.replace(/^\+84/, '0')}` : '';
  const kicker = <>{card.group}{card.group && card.dept ? <i aria-hidden="true">·</i> : null}{card.dept}</>;
  return (
    <div className="bc-wrap">
      <div className="vc">
        <CardFlip label={card.name} ui={{ flip: ui.flip, front: ui.front, hint: ui.flipHint }} front={
        <article className="vc-card vc-front" aria-label={card.name}>
          <FrontWaves />
          <span className="vc-front__mark" aria-hidden="true">DANAVA</span>
          <span className="vc-shine" aria-hidden="true" />
          <div className="vc-photo">
            {card.photo
              ? <img className={card.cut ? 'is-cut' : ''} src={card.cut || card.photo} alt={`Ảnh ${card.name}`} style={card.cut ? undefined : cropStyle(card.crop)} />
              : <span className="vc-photo__ph" aria-hidden="true">{getStaffInitials(card.name.replace(/^(dr|mr|ms|mrs)\.?\s+/i, ''))}</span>}
          </div>
          <div className="vc-brand">
            <img src="/assets/danava-logo-trim.png" alt="DANAVA Solutions" width={554} height={135} />
            <small>{ui.tagline}</small>
          </div>
          <div className="vc-id">
            <p className="vc-kicker">{kicker}</p>
            <H className="vc-name">{card.name}</H>
            <p className="vc-role">{card.role}</p>
            <ul className="vc-contact">
              {tel && <li><Phone aria-hidden="true" /><a href={`tel:${tel}`}>{card.phone}</a></li>}
              {tel && <li><MessageCircle aria-hidden="true" /><a href={zalo} target="_blank" rel="noopener noreferrer">Zalo {card.phone}</a></li>}
              {card.email && <li><Mail aria-hidden="true" /><a href={`mailto:${card.email}`}>{card.email}</a></li>}
              <li className="is-wrap"><MapPin aria-hidden="true" /><span>{ui.address.replace(/ (\S+)$/, ' $1')}</span></li>
              {card.website && <li><Globe aria-hidden="true" /><a href={card.website} target="_blank" rel="noopener noreferrer">{host(card.website)}</a></li>}
            </ul>
          </div>
          <p className="vc-slogan"><b aria-hidden="true">“</b>{ui.slogan}<b aria-hidden="true">”</b></p>
          {url && (
            <figure className="vc-qr">
              <span className="vc-qr__spark vc-qr__spark--a" aria-hidden="true" /><span className="vc-qr__spark vc-qr__spark--b" aria-hidden="true" />
              <BrandQr value={url} label={`QR · ${card.name}`} />
              <figcaption><Smartphone aria-hidden="true" />{ui.scan}</figcaption>
            </figure>
          )}
        </article>} back={
        <div className="vc-card vc-back">
          <BackWaves />
          <span className="vc-shine" aria-hidden="true" />
          <div className="vc-back__in">
            <img src="/assets/danava-logo-light.png" alt="" width={554} height={135} />
            <b>{ui.tagline}</b>
            <span>{ui.ecosystem}</span>
            <q>{ui.slogan}</q>
            <small>{kicker}</small>
            <em>danava.com.vn</em>
          </div>
        </div>} />

      {/* Thông tin thêm: cạnh thẻ (máy tính) / dưới thẻ (điện thoại) */}
      <section className="vc-info" aria-label={`${ui.intro} · ${card.name}`}>
        <p className="vc-info__kicker">{ui.intro}</p>
        <div className="vc-btns">
          {tel && <a className="bc__btn bc__btn--main" href={`tel:${tel}`}><Phone aria-hidden="true" />{ui.call}</a>}
          {tel && <a className="bc__btn" href={zalo} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />Zalo</a>}
          <SaveContact card={card} url={url} label={ui.save} />
          {card.website && <a className="bc__btn" href={card.website} target="_blank" rel="noopener noreferrer"><Globe aria-hidden="true" />{ui.website}</a>}
        </div>
        {card.bio && <p className="vc-bio">{card.bio}</p>}
        {card.skills.length > 0 && <ul className="bc__chips">{card.skills.map((s, i) => <li key={i}>{s}</li>)}</ul>}
        {first && url && <CardShare url={url} name={card.name} ui={{ title: ui.share, copy: ui.copy, copied: ui.copied, share: ui.shareBtn, pdf: ui.pdf }} />}
      </section>
      </div>
    </div>
  );
}
