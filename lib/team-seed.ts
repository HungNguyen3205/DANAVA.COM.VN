/**
 * Đội ngũ DANAVA Solutions theo tài liệu "Đội ngũ DANAVA Solutions" (30/11/2026): 14 thành viên, 4 nhóm.
 * Ảnh chân dung (chụp đồng phục, nền trắng) ở /assets/team/<mã>.webp; Phạm Thị Trang dùng ảnh từ danava.vn/about;
 * Ảnh bổ sung sau (Dr. Shivam Mishra, Phí Mạnh Cường) được tự gắn cho người đang trống ảnh: fillSeedPhotos().
 * Mỗi người một trang riêng /doi-ngu/<tên-không-dấu>/. Mã cũ (thanh, trang, nam) → LEGACY_STAFF_IDS + migrateStaffIds().
 */
import type { Person } from './content';

export type TeamGroup = 'lanh-dao' | 'co-van' | 'quan-ly' | 'chuyen-vien';
export type TeamSeed = Omit<Person, 'group'> & { bio: string; dept: 'ky-thuat' | 'truyen-thong' | 'kinh-doanh' | 'van-hanh'; skills: string[]; group: TeamGroup };

/** Đổi giá trị này khi cập nhật đội ngũ mặc định → dữ liệu đã lưu được cập nhật lại đúng một lần. */
export const TEAM_SEED_MARK = 'team-danava-2026-11-30';

/** 3 nhóm trên trang Đội ngũ, theo thứ tự hiển thị (theo anh Thành 30/11/2026): Ban cố vấn → Ban lãnh đạo → quản lý & chuyên viên. */
export const TEAM_GROUPS: { id: TeamGroup; no: string; label: string; title: string }[] = [
  { id: 'co-van', no: 'I', label: 'Ban cố vấn', title: 'Chuyên gia đồng hành' },
  { id: 'lanh-dao', no: 'II', label: 'Ban lãnh đạo', title: 'Những người dẫn dắt DANAVA' },
  { id: 'chuyen-vien', no: 'III', label: 'Đội ngũ quản lý & chuyên viên', title: 'Trực tiếp triển khai cho khách hàng' }
];

/**
 * Nhóm của một người: theo chức danh để quản trị viên chỉ cần ghi đúng chức danh khi thêm người mới.
 * "Cố vấn/Advisor" → cố vấn; C-level, "Giám đốc", Founder → lãnh đạo; "Quản lý/Manager/Trưởng" → quản lý; còn lại → chuyên viên.
 */
export function teamGroupOf(role: string): TeamGroup {
  if (/cố vấn|advisor/i.test(role)) return 'co-van';
  if (/founder|\b(ceo|cto|cfo|cdo|cmo|cso|coo)\b|giám đốc|director/i.test(role)) return 'lanh-dao';
  if (/quản lý|manager|trưởng/i.test(role)) return 'quan-ly';
  return 'chuyen-vien';
}

/** Xếp riêng một số thành viên vào nhóm khác với chức danh (theo yêu cầu ban lãnh đạo). */
const GROUP_OVERRIDES: Record<string, TeamGroup> = { 'tran-danh-nam': 'lanh-dao' };
/**
 * Nhóm hiển thị của một người: xếp riêng (GROUP_OVERRIDES) → theo chức danh;
 * "quản lý" hiển thị chung nhóm III với chuyên viên.
 */
export function groupOf(p: { id: string; role: string; group?: TeamGroup }): TeamGroup {
  // Quản trị viên chọn hàng (admin → Hồ sơ thương hiệu → Đội ngũ) → ưu tiên; không chọn → xếp riêng / theo chức danh
  const g = p.group || GROUP_OVERRIDES[p.id] || teamGroupOf(p.role);
  return g === 'quan-ly' ? 'chuyen-vien' : g;
}

const img = (id: string) => `/assets/team/${id}.webp`;
type Row = [id: string, name: string, role: string, dept: TeamSeed['dept'], image: string, skills: string[], bio: string];
const ROWS: Row[] = [
  // I. Ban lãnh đạo
  ['le-tan-thanh', 'Lê Tấn Thành', 'Founder & CEO – Giám đốc điều hành', 'kinh-doanh', img('le-tan-thanh'), ['Quản trị doanh nghiệp', 'Chuyển đổi số', 'Phát triển cộng đồng Wellness'],
    'Nhà sáng lập DANAVA Solutions, có kinh nghiệm trong quản trị doanh nghiệp, chuyển đổi số, truyền thông và phát triển cộng đồng Wellness. Anh trực tiếp hoạch định chiến lược, phát triển hệ sinh thái sản phẩm và mở rộng thị trường.'],
  ['le-minh-nga', 'Lê Minh Nga', 'Co-founder & CDO – Giám đốc Phát triển', 'kinh-doanh', img('le-minh-nga'), ['Phát triển kinh doanh', 'Kết nối đối tác', 'Quản trị quan hệ khách hàng'],
    'Có chuyên môn trong phát triển kinh doanh, kết nối đối tác và quản trị quan hệ khách hàng. Chị phụ trách xây dựng mạng lưới hợp tác chiến lược, mở rộng thị trường và phát triển hệ sinh thái đối tác DANAVA.'],
  ['pham-thi-trang', 'Phạm Thị Trang', 'CFO – Giám đốc Tài chính', 'van-hanh', img('pham-thi-trang'), ['Quản trị tài chính', 'Kế toán', 'Kiểm soát ngân sách'],
    'Có chuyên môn về quản trị tài chính, kế toán và kiểm soát ngân sách. Chị phụ trách hoạch định tài chính, tối ưu nguồn lực và xây dựng nền tảng tài chính bền vững cho doanh nghiệp.'],
  ['tran-danh-dai', 'Trần Danh Đại', 'CTO – Giám đốc Công nghệ', 'ky-thuat', img('tran-danh-dai'), ['Phát triển phần mềm', 'Kiến trúc hệ thống', 'Quản lý đội ngũ kỹ thuật'],
    'Có chuyên môn trong phát triển phần mềm, kiến trúc hệ thống và quản lý đội ngũ kỹ thuật. Anh chịu trách nhiệm định hướng công nghệ, nghiên cứu và phát triển các sản phẩm số của DANAVA Solutions.'],
  ['ho-thi-tra-giang', 'Hồ Thị Trà Giang', 'CSO – Giám đốc Kinh doanh', 'kinh-doanh', img('ho-thi-tra-giang'), ['Quản trị kinh doanh', 'Phát triển thị trường', 'Chiến lược bán hàng'],
    'Có chuyên môn trong quản trị kinh doanh, phát triển thị trường và xây dựng chiến lược bán hàng. Chị phụ trách điều hành đội ngũ kinh doanh, phát triển khách hàng và thúc đẩy tăng trưởng doanh thu cho DANAVA Solutions.'],
  ['tran-van-nam', 'Trần Văn Nam', 'CMO – Giám đốc Marketing', 'truyen-thong', img('tran-van-nam'), ['Chiến lược marketing', 'Xây dựng thương hiệu', 'Truyền thông số'],
    'Có chuyên môn trong chiến lược marketing, xây dựng thương hiệu và truyền thông số. Anh phụ trách hoạch định các chiến dịch marketing, phát triển thương hiệu và tối ưu hiệu quả tiếp cận khách hàng.'],
  // II. Ban cố vấn
  ['phan-trong-dong', 'Phan Trọng Đồng', 'Cố vấn chuyên môn – Professional Advisor', 'kinh-doanh', img('phan-trong-dong'), ['Tư vấn chuyên môn', 'Định hướng chiến lược', 'Cộng đồng Wellness'],
    'Đồng hành cùng DANAVA trong công tác tư vấn chuyên môn, định hướng chiến lược và nâng cao chất lượng các giải pháp phục vụ doanh nghiệp và cộng đồng Wellness.'],
  ['dr-shivam-mishra', 'Dr. Shivam Mishra', 'Cố vấn chuyên môn – Yoga & Wellness Advisor', 'kinh-doanh', img('dr-shivam-mishra'), ['Yoga truyền thống', 'Yoga trị liệu', 'Hệ sinh thái Wellness'],
    'Chuyên gia quốc tế trong lĩnh vực Yoga truyền thống và Yoga trị liệu, có nền tảng nghiên cứu chuyên sâu. Ông đồng hành cùng DANAVA trong định hướng phát triển các sản phẩm, dịch vụ và hệ sinh thái Wellness.'],
  ['tan-vinh-cong-thuan', 'Tân Vĩnh Công Thuần', 'Cố vấn kỹ thuật cấp cao – Senior Technology Advisor', 'ky-thuat', img('tan-vinh-cong-thuan'), ['Chiến lược công nghệ', 'Kiến trúc hệ thống', 'Phát triển phần mềm'],
    'Có chuyên môn về công nghệ, kiến trúc hệ thống và phát triển phần mềm. Anh tham gia tư vấn chiến lược công nghệ, giải pháp kỹ thuật và nâng cao chất lượng các sản phẩm số của DANAVA.'],
  // III. Đội ngũ quản lý
  ['tran-danh-nam', 'Trần Danh Nam', 'Quản lý vận hành – Operations Manager', 'van-hanh', img('tran-danh-nam'), ['Quản lý quy trình', 'Điều phối nhân sự', 'Triển khai dự án'],
    'Có chuyên môn trong quản lý quy trình, điều phối nhân sự và triển khai dự án. Anh phụ trách tổ chức hoạt động, tối ưu hiệu suất vận hành và đảm bảo chất lượng dịch vụ.'],
  ['phi-manh-cuong', 'Phí Mạnh Cường', 'Quản lý kinh doanh – Sales Manager', 'kinh-doanh', img('phi-manh-cuong'), ['Tư vấn giải pháp', 'Phát triển thị trường', 'Chăm sóc khách hàng'],
    'Có chuyên môn trong tư vấn giải pháp, phát triển thị trường và chăm sóc khách hàng. Anh phụ trách triển khai kế hoạch kinh doanh và đồng hành cùng khách hàng trong quá trình chuyển đổi số.'],
  // IV. Đội ngũ chuyên viên
  ['tran-van-phi', 'Trần Văn Phi', 'Chuyên viên Marketing – Marketing Specialist', 'truyen-thong', img('tran-van-phi'), ['Sáng tạo nội dung', 'Digital Marketing', 'Truyền thông đa nền tảng'],
    'Có kinh nghiệm trong lĩnh vực Marketing với thế mạnh về sáng tạo nội dung, Digital Marketing và truyền thông đa nền tảng. Trực tiếp tham gia xây dựng và triển khai các chiến lược, chiến dịch marketing. Phát triển hình ảnh thương hiệu, tối ưu hiệu quả truyền thông và mở rộng khả năng tiếp cận khách hàng. Luôn hướng đến việc kết hợp tư duy sáng tạo với chiến lược tiếp thị nhằm nâng cao giá trị thương hiệu và thúc đẩy hiệu quả kinh doanh.'],
  ['nguyen-nam-hung', 'Nguyễn Nam Hùng', 'Chuyên viên phát triển phần mềm – IT Developer', 'ky-thuat', img('nguyen-nam-hung'), ['Lập trình', 'Phát triển ứng dụng', 'Tích hợp hệ thống'],
    'Có chuyên môn trong lập trình, phát triển ứng dụng và tích hợp hệ thống. Anh tham gia xây dựng, bảo trì và tối ưu các sản phẩm công nghệ thuộc hệ sinh thái DANAVA.'],
  ['doan-thi-ngoc-han', 'Đoàn Thị Ngọc Hân', 'Chuyên viên kiểm thử phần mềm – Software Tester', 'ky-thuat', img('doan-thi-ngoc-han'), ['Kiểm thử chức năng', 'Trải nghiệm người dùng', 'Kiểm soát chất lượng'],
    'Có chuyên môn về kiểm thử chức năng, đánh giá trải nghiệm người dùng và kiểm soát chất lượng phần mềm. Chị phối hợp cùng đội ngũ kỹ thuật để đảm bảo sản phẩm hoạt động ổn định và đáp ứng yêu cầu khách hàng.'],
  ['ngo-tien-ngoc', 'Ngô Tiến Ngọc', 'Chuyên viên Quảng cáo – Advertising Specialist', 'truyen-thong', img('ngo-tien-ngoc'), ['Quảng cáo trực tuyến', 'Tối ưu chiến dịch', 'Nhắm khách hàng mục tiêu'],
    'Phụ trách triển khai, quản lý và tối ưu các chiến dịch quảng cáo trực tuyến, giúp doanh nghiệp tiếp cận đúng khách hàng mục tiêu, nâng cao nhận diện thương hiệu và hiệu quả chuyển đổi.']
];

export const TEAM_SEED: TeamSeed[] = ROWS.map(([id, name, role, dept, image, skills, bio]) => ({ id, name, role, visible: true, image, dept, skills, bio, group: teamGroupOf(role) }));

/** Nhân sự mặc định cũ không có trên danava.vn/about: ẩn (không xóa) khi bổ sung đội ngũ mới. */
const RETIRED = ['avinash', 'thong'];

/**
 * Cập nhật đội ngũ đúng một lần cho mỗi giá trị TEAM_SEED_MARK (đánh dấu trong `seeded`):
 * người đã có (cùng mã) được cập nhật họ tên/chức danh/ảnh và xếp theo thứ tự tài liệu; người mới thêm vào;
 * hai nhân sự mẫu cũ bị ẩn; người quản trị viên tự thêm được giữ ở cuối. Sau lần này danh sách do quản trị viên quyết định.
 */
/** Thành viên bổ sung sau đợt đội ngũ đầu tiên: thêm một lần vào dữ liệu đã lưu (xóa sau đó thì không thêm lại). */
export const TEAM_ADD_MARK = 'team-add-ngo-tien-ngoc-2026-11-30';
const ADDED_MEMBERS = ['ngo-tien-ngoc'];
function addMembers(staff: Person[], seeded: string[] | undefined): Person[] {
  if ((seeded || []).includes(TEAM_ADD_MARK)) return staff;
  const add = TEAM_SEED.filter(x => ADDED_MEMBERS.includes(x.id) && !staff.some(p => p.id === x.id))
    .map(({ id, name, role, visible, image }) => ({ id, name, role, visible, image }));
  return add.length ? [...staff, ...add] : staff;
}

export function seedTeam(staff: Person[], seeded: string[] | undefined): Person[] {
  if ((seeded || []).includes(TEAM_SEED_MARK)) return fillSeedPhotos(addMembers(staff, seeded));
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

/**
 * Cùng lần cập nhật đội ngũ (TEAM_SEED_MARK chưa có): bỏ phần "Hồ sơ nhân sự" đã lưu (khối staff) của các thành viên
 * trong tài liệu để phòng ban, chuyên môn, tiểu sử mới hiện ra. Người ngoài danh sách giữ nguyên.
 */
export function resetSeedStaffBlocks<T extends { seeded?: string[]; blocks?: { staff?: { id: string }[] } }>(data: T): T {
  if ((data.seeded || []).includes(TEAM_SEED_MARK) || !data.blocks?.staff) return data;
  return { ...data, blocks: { ...data.blocks, staff: data.blocks.staff.filter(b => !teamSeedFor(b.id)) } };
}

/** Người trong tài liệu đội ngũ đang không có ảnh mà mã nguồn đã có ảnh (bổ sung sau) → gắn ảnh đó. Ảnh đã chọn giữ nguyên. */
/**
 * Chức danh đã đổi theo yêu cầu của thành viên: chỉ đổi khi dữ liệu đã lưu còn đúng chức danh cũ
 * (quản trị viên đã tự sửa khác thì giữ nguyên). Chạy lại không đổi gì thêm.
 */
const ROLE_RENAMES: Record<string, { from: string[]; to: string }> = {
  'le-minh-nga': { from: ['CDO – Giám đốc Phát triển đối tác', 'CDO – Giám đốc Phát triển'], to: 'Co-founder & CDO – Giám đốc Phát triển' }
};
const renamed = (p: Person) => (ROLE_RENAMES[p.id]?.from.includes(p.role) ? ROLE_RENAMES[p.id].to : null);
export function renameSeedRoles<T extends { staff: Person[] }>(data: T): T {
  if (!data.staff.some(renamed)) return data;
  return { ...data, staff: data.staff.map(p => { const r = renamed(p); return r ? { ...p, role: r } : p; }) };
}

export function fillSeedPhotos(staff: Person[]): Person[] {
  return staff.map(p => (!p.image && teamSeedFor(p.id)?.image ? { ...p, image: teamSeedFor(p.id)!.image } : p));
}

/**
 * Ảnh đã tách nền (scripts/team-cutouts.mjs → /assets/team/cut/<mã>.webp) cho dải ảnh "người nổi lên khỏi thẻ".
 * Chỉ dùng khi thành viên vẫn dùng ảnh gốc /assets/team/<mã>.webp; ảnh tải lên sau (chưa tách nền) → null.
 */
const TEAM_CUTOUTS = new Set(['doan-thi-ngoc-han', 'dr-shivam-mishra', 'ho-thi-tra-giang', 'le-minh-nga', 'le-tan-thanh', 'nguyen-nam-hung', 'pham-thi-trang',
  'ngo-tien-ngoc', 'phan-trong-dong', 'phi-manh-cuong', 'tan-vinh-cong-thuan', 'tran-danh-dai', 'tran-danh-nam', 'tran-van-nam', 'tran-van-phi']);
export function cutoutOf(photo: string): string | null {
  const m = /^\/assets\/team\/([a-z0-9-]+)\.webp$/.exec(photo || '');
  return m && TEAM_CUTOUTS.has(m[1]) ? `/assets/team/cut/${m[1]}.webp` : null;
}
/** Ảnh tách nền của một thành viên: bản cắt sẵn của ảnh gốc, hoặc chính ảnh tải lên khi admin đánh dấu "Ảnh tách nền". */
export function personCutout(photo: string, person: { cutout?: boolean }): string | null {
  return cutoutOf(photo) || (person.cutout && photo ? photo : null);
}
/** Độ nhô của người trong thẻ dải ảnh (biến CSS --ts-lift, app/(site)/site-team.css); trống = mặc định của trang. */
export function liftStyle(person: { lift?: number }): import('react').CSSProperties | undefined {
  return person.lift === undefined ? undefined : ({ '--ts-lift': person.lift } as import('react').CSSProperties);
}

