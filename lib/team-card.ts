/**
 * Dữ liệu danh thiếp của một thành viên (components/site/BusinessCard.tsx): lấy từ Đội ngũ (họ tên, chức danh, ảnh,
 * liên hệ công khai) + hồ sơ nhân sự (tiểu sử, chuyên môn, phòng ban) + nhóm theo chức danh. Dùng ở máy chủ và trình duyệt.
 */
import type { Person, SiteData } from './content';
import { personPhoto } from './media.ts';
import { staffDetailFor } from './blocks.ts';
import { CONTACT } from './company.ts';
import { TEAM_GROUPS, cutoutOf, teamGroupOf } from './team-seed.ts';

export type TeamCard = {
  id: string; name: string; role: string; group: string; dept: string; bio: string; skills: string[];
  photo: string; cut: string; crop: string; phone: string; email: string; website: string; ownContact: boolean;
};

export function teamCard(data: SiteData, person: Person, website = ''): TeamCard {
  const d = staffDetailFor(data, person), photo = personPhoto(person);
  return {
    id: person.id, name: person.name, role: person.role,
    group: TEAM_GROUPS.find(g => g.id === teamGroupOf(person.role))?.label || '', dept: d.departmentName,
    bio: d.bio, skills: d.expertise.slice(0, 4), photo, cut: cutoutOf(photo) || '', crop: person.crop || '',
    phone: person.phone || CONTACT.phone, email: person.email || CONTACT.email, website, ownContact: !!(person.phone || person.email)
  };
}
