/**
 * Dữ liệu danh thiếp của một thành viên (components/site/BusinessCard.tsx): lấy từ Đội ngũ (họ tên, chức danh, ảnh,
 * liên hệ công khai) + hồ sơ nhân sự (tiểu sử, chuyên môn, phòng ban) + nhóm theo chức danh. Dùng ở máy chủ và trình duyệt.
 * Chữ đã theo ngôn ngữ đang xem (lib/team-i18n.ts + ui: chữ cố định trên thẻ, khóa txt.card.*).
 */
import type { Person, SiteData } from './content';
import { personPhoto } from './media.ts';
import { staffDetailFor } from './blocks.ts';
import { CONTACT } from './company.ts';
import { personCutout, groupOf } from './team-seed.ts';
import { txt } from './site-text.ts';
import { groupLabelOf, staffBio, staffDept, staffRole, staffSkills } from './team-i18n.ts';

/** Chữ cố định trên danh thiếp (tiếng Việt mặc định, sửa / dịch theo khóa txt.card.<tên>) */
export const CARD_UI = {
  tagline: 'Cùng bạn phát triển',
  ecosystem: 'Hệ sinh thái Chuyển đổi số & Wellness',
  slogan: 'Công nghệ tạo khả năng, con người tạo giá trị.',
  scan: 'Quét để lưu liên hệ',
  address: CONTACT.address,
  intro: 'Giới thiệu',
  call: 'Gọi ngay',
  save: 'Lưu danh bạ',
  website: 'Website riêng',
  flip: 'Lật thẻ',
  front: 'Xem mặt trước',
  flipHint: '· chạm vào thẻ để lật',
  share: 'Chia sẻ danh thiếp',
  copy: 'Sao chép',
  copied: 'Đã chép',
  shareBtn: 'Chia sẻ',
  pdf: 'Lưu PDF',
  back: 'Đội ngũ DANAVA',
  foot: 'Hồ sơ năng lực'
};
export type CardUi = typeof CARD_UI;

export type TeamCard = {
  id: string; name: string; role: string; group: string; dept: string; bio: string; skills: string[];
  photo: string; cut: string; crop: string; phone: string; email: string; website: string; ownContact: boolean;
  ui: CardUi;
};

export function cardUi(data: Pick<SiteData, 'texts' | 'localeView'> | null | undefined): CardUi {
  return Object.fromEntries(Object.entries(CARD_UI).map(([k, v]) => [k, txt(data, `card.${k}`, v)])) as CardUi;
}

export function teamCard(data: SiteData, person: Person, website = ''): TeamCard {
  const d = staffDetailFor(data, person), photo = personPhoto(person);
  return {
    id: person.id, name: person.name, role: staffRole(data, person),
    group: groupLabelOf(data, groupOf(person)), dept: staffDept(data, d.departmentId, d.departmentName),
    bio: staffBio(data, person.id, d.bio), skills: staffSkills(data, person.id, d.expertise.slice(0, 4)),
    photo, cut: personCutout(photo, person) || '', crop: person.crop || '',
    phone: person.phone || CONTACT.phone, email: person.email || CONTACT.email, website, ownContact: !!(person.phone || person.email),
    ui: cardUi(data)
  };
}
