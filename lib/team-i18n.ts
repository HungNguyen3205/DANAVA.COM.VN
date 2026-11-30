/**
 * Chữ của từng thành viên Đội ngũ khi xem /en/, /ja/ (lib/site-text.ts → txt, bản dịch trong lib/i18n-seed/*.json).
 * Khóa theo mã người: staff.<mã>.role / .bio / .skill.<n>; phòng ban dùng chung khóa tab (team.tabs.<phòng ban>),
 * nhóm: team.groups.<nhóm>.label. Bản dịch chỉ dùng khi câu tiếng Việt còn khớp → sửa chữ trong admin thì hiện lại tiếng Việt.
 * CHỈ dùng để hiển thị: chia nhóm (teamGroupOf) vẫn đọc chức danh tiếng Việt gốc.
 */
import type { Person, SiteData } from './content';
import { txt } from './site-text.ts';
import { TEAM_GROUPS, type TeamGroup } from './team-seed.ts';

type Data = Pick<SiteData, 'texts' | 'localeView'> | null | undefined;

export const staffRole = (data: Data, p: Pick<Person, 'id' | 'role'>) => txt(data, `staff.${p.id}.role`, p.role);
export const staffBio = (data: Data, id: string, bio: string) => txt(data, `staff.${id}.bio`, bio);
export const staffSkills = (data: Data, id: string, skills: string[]) => skills.map((s, i) => txt(data, `staff.${id}.skill.${i}`, s));
export const staffDept = (data: Data, deptId: string, name: string) => deptId ? txt(data, `team.tabs.${deptId}`, name) : name;
export const groupLabel = (data: Data, id: TeamGroup | string, label: string) => txt(data, `team.groups.${id}.label`, label);
export const groupLabelOf = (data: Data, id: TeamGroup) => groupLabel(data, id, TEAM_GROUPS.find(g => g.id === id)?.label || '');
/** "CFO – Giám đốc Tài chính" → "CFO" (thẻ thu gọn) */
export const shortRole = (role: string) => role.split(/\s+[–-]\s+/)[0];
