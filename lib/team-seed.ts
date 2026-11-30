/**
 * Đội ngũ DANAVA theo trang https://danava.vn/about (ảnh, chức danh, tiểu sử) và sơ đồ tổ chức cập nhật 30/11/2026.
 * Ảnh chân dung tải về /assets/team/. Mỗi người một trang riêng /doi-ngu/<tên-không-dấu>/ (mã giống danava.vn/team/<slug>).
 * Mã cũ (thanh, trang, nam) được đổi sang mã theo tên: LEGACY_STAFF_IDS + migrateStaffIds(); link cũ chuyển hướng (next.config.ts).
 */
import type { Person } from './content';

export type TeamSeed = Person & { bio: string; dept: 'ky-thuat' | 'truyen-thong' | 'kinh-doanh' | 'van-hanh'; skills: string[] };

export const TEAM_SEED_MARK = 'team-danava-vn-2026-11';

export const TEAM_SEED: TeamSeed[] = [
  {
    id: 'le-tan-thanh', name: 'Lê Tấn Thành', role: 'Founder & CEO', visible: true, image: '/assets/team/le-tan-thanh.webp', dept: 'kinh-doanh',
    bio: 'Là nhà sáng lập hệ sinh thái DANAVA, hoạt động trong các lĩnh vực Công nghệ, Marketing, Du lịch, Giáo dục và Wellness. Với định hướng chuyển đổi số cho doanh nghiệp, tập trung xây dựng các giải pháp giúp doanh nghiệp phát triển và kết nối hiệu quả trong nền kinh tế số.',
    skills: ['Chiến lược chuyển đổi số', 'Hệ sinh thái Wellness', 'Phát triển kinh doanh']
  },
  {
    id: 'le-minh-nga', name: 'Lê Minh Nga', role: 'Co-Founder & CDO', visible: true, image: '/assets/team/le-minh-nga.webp', dept: 'kinh-doanh',
    bio: 'Xuất phát từ kinh nghiệm quản trị doanh nghiệp trong lĩnh vực sức khỏe, tôi kết nối tư duy vận hành với chuyển đổi số, giúp nhà quản lý nâng cao năng lực điều hành và phát triển doanh nghiệp bền vững.',
    skills: ['Phát triển đối tác', 'Quản trị doanh nghiệp Wellness', 'Tư vấn vận hành']
  },
  {
    id: 'tran-danh-dai', name: 'Trần Danh Đại', role: 'Co-Founder & CTO', visible: true, image: '/assets/team/tran-danh-dai.webp', dept: 'ky-thuat',
    bio: 'Có nhiều năm kinh nghiệm phát triển phần mềm và chuyển đổi số, có khả năng dẫn dắt dự án từ ý tưởng đến triển khai, luôn gắn công nghệ với hiệu quả kinh doanh thực tế.',
    skills: ['Kiến trúc phần mềm', 'Quản lý dự án công nghệ', 'Chuyển đổi số']
  },
  {
    id: 'pham-thi-trang', name: 'Phạm Thị Trang', role: 'Co-Founder & CFO', visible: true, image: '/assets/team/pham-thi-trang.webp', dept: 'van-hanh',
    bio: 'Hoạch định chiến lược tài chính, quản trị nguồn lực và kiểm soát hiệu quả đầu tư, đồng hành cùng sự phát triển bền vững của doanh nghiệp.',
    skills: ['Chiến lược tài chính', 'Quản trị nguồn lực', 'Hiệu quả đầu tư']
  },
  {
    id: 'tran-van-nam', name: 'Trần Văn Nam', role: 'CMO · Giám đốc Marketing', visible: true, image: '/assets/team/tran-van-nam.webp', dept: 'truyen-thong',
    bio: 'Phụ trách chiến lược marketing và chăm sóc khách hàng của DANAVA: định vị thương hiệu, kế hoạch truyền thông và đo lường hiệu quả cho từng chiến dịch.',
    skills: ['Chiến lược marketing', 'Thương hiệu & truyền thông', 'Chăm sóc khách hàng']
  },
  {
    id: 'tran-danh-nam', name: 'Trần Danh Nam', role: 'Quản lý vận hành', visible: true, image: '/assets/team/tran-danh-nam.webp', dept: 'van-hanh',
    bio: 'Chuyên Video AI & Ứng dụng AI Marketing, tập trung xây dựng nội dung bằng AI và triển khai các giải pháp AI giúp doanh nghiệp tăng hiệu quả truyền thông, marketing và chuyển đổi số.',
    skills: ['Video AI', 'Ứng dụng AI trong marketing', 'Vận hành dự án']
  },
  {
    id: 'phan-trong-dong', name: 'Phan Trọng Đồng', role: 'Cố vấn chuyên môn', visible: true, image: '/assets/team/phan-trong-dong.webp', dept: 'kinh-doanh',
    bio: 'Cố vấn chuyên môn trong Ban cố vấn của DANAVA, đồng hành cùng ban điều hành trong định hướng giải pháp và phát triển dịch vụ.',
    skills: ['Cố vấn chiến lược', 'Định hướng giải pháp']
  },
  {
    id: 'tran-van-phi', name: 'Trần Văn Phi', role: 'Chuyên viên Marketing', visible: true, image: '/assets/team/tran-van-phi.webp', dept: 'truyen-thong',
    bio: 'Chuyên viên Marketing của DANAVA: sản xuất nội dung, vận hành kênh truyền thông và hỗ trợ triển khai chiến dịch cho khách hàng.',
    skills: ['Sản xuất nội dung', 'Vận hành kênh', 'Quảng cáo số']
  },
  {
    id: 'nguyen-nam-hung', name: 'Nguyễn Nam Hùng', role: 'IT · Cộng tác viên', visible: true, image: '/assets/team/nguyen-nam-hung.webp', dept: 'ky-thuat',
    bio: 'Phát triển và vận hành website, hệ thống quản trị nội dung và các công cụ số của DANAVA.',
    skills: ['Phát triển web', 'Hệ thống quản trị', 'Tự động hóa']
  }
];

/** Nhân sự mặc định cũ không có trên danava.vn/about: ẩn (không xóa) khi bổ sung đội ngũ mới. */
const RETIRED = ['avinash', 'thong'];

/**
 * Bổ sung đội ngũ đúng một lần (đánh dấu TEAM_SEED_MARK trong `seeded`):
 * người đã có (cùng mã) được cập nhật họ tên/chức danh/ảnh; người mới thêm vào; hai nhân sự mẫu cũ bị ẩn.
 * Sau lần này, danh sách do quản trị viên quyết định hoàn toàn.
 */
export function seedTeam(staff: Person[], seeded: string[] | undefined): Person[] {
  if ((seeded || []).includes(TEAM_SEED_MARK)) return staff;
  const byId = new Map(staff.map(p => [p.id, p]));
  const out: Person[] = TEAM_SEED.map(({ id, name, role, visible, image }) => ({ ...(byId.get(id) || {}), id, name, role, visible, image }));
  for (const p of staff) if (!out.some(x => x.id === p.id)) out.push(RETIRED.includes(p.id) ? { ...p, visible: false } : p);
  return out;
}

export const teamSeedFor = (id: string) => TEAM_SEED.find(x => x.id === id);

/** Mã nhân sự cũ → mã theo tên (đường dẫn /doi-ngu/<mã>/). */
export const LEGACY_STAFF_IDS: Record<string, string> = { thanh: 'le-tan-thanh', trang: 'pham-thi-trang', nam: 'tran-van-nam' };

/** Họ tên → mã đường dẫn không dấu: "Lê Tấn Thành" → "le-tan-thanh". */
export function staffSlug(name: string): string {
  return name.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'thanh-vien';
}

/** Mã chưa dùng: thêm -2, -3… khi trùng tên. */
export function uniqueStaffId(name: string, taken: string[]): string {
  const base = staffSlug(name);
  let id = base;
  for (let i = 2; taken.includes(id); i++) id = `${base}-${i}`;
  return id;
}

type Migratable = { staff: Person[]; posts: { authorId?: string }[]; blocks?: { staff?: { id: string }[] }; texts?: Record<string, string> };
/**
 * Đổi mã nhân sự cũ sang mã theo tên trong dữ liệu đã lưu: danh sách đội ngũ, tác giả bài viết, hồ sơ nhân sự (khối staff)
 * và chữ đã sửa trên trang (rec.staff.<mã>.…). Chỉ đổi khi mã mới chưa có người dùng; chạy lại không đổi gì thêm.
 */
export function migrateStaffIds<T extends Migratable>(data: T): T {
  const ids = new Set(data.staff.map(p => p.id));
  const map = Object.fromEntries(Object.entries(LEGACY_STAFF_IDS).filter(([o, n]) => ids.has(o) && !ids.has(n)));
  if (!Object.keys(map).length) return data;
  const re = (id: string) => map[id] || id;
  const texts = data.texts && Object.fromEntries(Object.entries(data.texts).map(([k, v]) => {
    const m = k.match(/^rec\.staff\.([^.]+)\.(.*)$/);
    return [m && map[m[1]] ? `rec.staff.${map[m[1]]}.${m[2]}` : k, v];
  }));
  return {
    ...data,
    staff: data.staff.map(p => ({ ...p, id: re(p.id) })),
    posts: data.posts.map(p => (p.authorId && map[p.authorId] ? { ...p, authorId: map[p.authorId] } : p)),
    ...(data.blocks?.staff ? { blocks: { ...data.blocks, staff: data.blocks.staff.map(b => ({ ...b, id: re(b.id) })) } } : {}),
    ...(texts ? { texts } : {})
  };
}
