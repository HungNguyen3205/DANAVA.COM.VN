/**
 * Phòng tập / studio đang dùng phần mềm DANAVA Studio (danh sách cơ sở trên hệ thống quản trị Studio, 30/11/2026).
 * Áp MỘT lần vào dữ liệu đã lưu (lib/content-defaults.ts → normalizeContent, dấu STUDIO_USERS_SEED):
 *  - Khách hàng / đối tác / địa điểm đã có trong danh sách → bật cờ studio (hiện ở "Đang vận hành tại" trang DANAVA Studio).
 *  - Cơ sở chưa có → thêm mới. Có logo thì hiện; chưa có logo thì ẨN (quản trị viên tải logo rồi bật "Hiện trên website").
 * Chỉ dùng tên cơ sở — không đưa tên chủ phòng, số điện thoại lên website. Sau lần áp, quản trị viên sửa / tắt tự do.
 */
import type { Client } from './content';

export const STUDIO_USERS_SEED = 'studio-users-2026-11-30';

/** Đã có trong danh sách khách hàng (theo mã) → bật cờ studio */
const EXISTING_IDS = [
  'hariver', 'hue-pilates',
  'danava-place-52-fit', 'danava-place-aura-yoga', 'danava-place-dc-fitness', 'danava-place-elite-premium-pilates', 'danava-place-feeling-yoga',
  'danava-place-hoc-vien-dao-tao-hlv-yoga-sy', 'danava-place-huong-sen-yoga-academy', 'danava-place-kien-gym-au-co', 'danava-place-kien-gym-le-van-hien',
  'danava-place-la-pilates', 'danava-place-masa-one-hyrox-club', 'danava-place-muberry-whale', 'danava-place-nui-do', 'danava-place-oneness-retreats',
  'danava-place-origin-yoga', 'danava-place-raja-yoga', 'danava-place-square-fitness', 'danava-place-tigi-yoga-cai-lay', 'danava-place-yoga-an-nhien',
  'danava-partner-1', 'danava-partner-3', 'danava-partner-4', 'danava-partner-6', 'danava-partner-7', 'danava-partner-11', 'danava-partner-12',
  'danava-partner-13', 'danava-partner-14', 'danava-partner-15', 'danava-partner-16'
];

const NOTE = 'Đang dùng DANAVA Studio (danh sách cơ sở trên hệ thống Studio, 30/11/2026).';
const add = (id: string, name: string, city = '', logo = ''): Client => ({
  id: `studio-${id}`, name, logo, url: '', projectId: '', role: 'Khách hàng DANAVA Studio', relation: 'client', onHome: false, studio: true, city,
  // Có logo → hiện; chưa có logo → ẩn, chờ tải logo
  permission: !!logo, published: !!logo, note: logo ? NOTE : `${NOTE} Chưa có logo — tải logo rồi bật "Hiện trên website".`
});

/** Cơ sở chưa có trong danh sách → thêm mới */
const NEW_CLIENTS: Client[] = [
  add('kien-gym-hoa-xuan', 'Kiến Gym Hoà Xuân', 'Đà Nẵng', '/assets/partners/kien-gym.webp'),
  add('cindy-yoga', 'CINDY YOGA', 'Lâm Đồng'),
  add('elite-fitness-center', 'Elite Fitness Center', 'Quảng Ngãi'),
  add('lien-doan-yoga-da-nang', 'Liên Đoàn Yoga Thành Phố Đà Nẵng', 'Đà Nẵng'),
  add('raja-yoga-ban-me', 'Raja Yoga Ban Mê'),
  add('annie-pilates', 'Annie Pilates'),
  add('blugym', 'Blugym'),
  add('charming-pilates', 'Charming Pilates', 'Hà Nội'),
  add('charming-studio', 'Charming Studio', 'Hà Nội'),
  add('dip-yoga', 'DIP Yoga & Wellness Center'),
  add('dinh-gym', 'Định Gym', 'Hà Tĩnh'),
  add('light-fitness', 'Light Fitness'),
  add('mountain-gym', 'Mountain Gym'),
  add('mova-wellness', 'MOVA Wellness & Recovery', 'Hồ Chí Minh'),
  add('nhus-yoga', 'Nhu’s Yoga'),
  add('phin-flow', 'Phin Flow Yoga Pilates'),
  add('phong-boi', 'Phòng Bơi'),
  add('pxfit', 'PXFIT'),
  add('yoga-for-you', 'Yoga For You Center', 'Đà Nẵng')
];

/** Áp một lần: bật cờ studio cho cơ sở đã có + thêm cơ sở mới (bỏ qua nếu đã có cùng tên). */
export function applyStudioUsers(clients: Client[], seeded: string[] | undefined): Client[] {
  if (!clients.length || (seeded || []).includes(STUDIO_USERS_SEED)) return clients;
  const out = clients.map(c => (EXISTING_IDS.includes(c.id) && c.studio === undefined ? { ...c, studio: true } : c));
  const names = new Set(out.map(c => c.name.trim().toLowerCase()));
  return [...out, ...NEW_CLIENTS.filter(x => !out.some(c => c.id === x.id) && !names.has(x.name.toLowerCase())).map(x => structuredClone(x))];
}
