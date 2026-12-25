/**
 * Cấu hình menu quản trị (không phải component) — dùng được ở cả server (generateStaticParams) và trình duyệt.
 */
import { can, type Permission, type Role } from '@/lib/permissions';

export type AdminTab = { id: string; label: string; perm?: Permission };
export type AdminItem = { slug: string; label: string; desc: string; perm?: Permission; tabs?: AdminTab[] };

/**
 * Menu quản trị: các nhóm, tối đa hai tầng (nhóm → mục). Chi tiết sâu hơn là tab trong màn hình.
 * Sắp theo việc hay làm: sửa website → nội dung → giải pháp → thương hiệu (đội ngũ, đối tác) → ảnh | khách hàng → báo cáo | hệ thống.
 * Đổi nhóm / tên mục không đổi đường dẫn (slug giữ nguyên).
 * Chỉ đưa vào đây chức năng đã chạy thật. `perm` = quyền cần có để thấy mục (API vẫn kiểm tra lại).
 */
export const adminNav: { group: string; items: AdminItem[] }[] = [
  {
    group: 'Tổng quan',
    items: [
      { slug: 'tong-quan', label: 'Tổng quan', desc: 'Tình hình website, việc cần xử lý và lối tắt.' },
    ],
  },
  {
    group: 'Chỉnh sửa website',
    items: [
      { slug: 'chinh-sua', label: 'Chỉnh sửa website', perm: 'content.read', desc: 'Mở website trong trình biên tập: chọn trang, nhấn giữ nội dung để sửa ngay tại chỗ, lưu nháp và xuất bản.' },
    ],
  },
  {
    group: 'Nội dung website',
    items: [
      { slug: 'trang-website', label: 'Trang website', perm: 'content.read', desc: 'Sơ đồ mọi trang theo cấu trúc menu: đường link, trạng thái, sửa nội dung và đổi đường link từng trang.' },
      { slug: 'menu-dieu-huong', label: 'Menu điều hướng', perm: 'content.read', desc: 'Menu đầu trang (Giải pháp) và các cột liên kết ở chân trang: thêm, bớt, đổi tên, đổi đường dẫn, sắp xếp và ẩn/hiện.',
        tabs: [{ id: 'dau-trang', label: 'Header (Giải pháp)' }, { id: 'chan-trang', label: 'Footer (chân trang)' }] },
      { slug: 'bai-viet', label: 'Bài viết', perm: 'content.read', desc: 'Bài viết mục Blogs: nội dung, ảnh, danh mục, thẻ, tác giả, sản phẩm liên quan, SEO và trạng thái.',
        tabs: [{ id: 'bai-viet', label: 'Bài viết' }, { id: 'danh-muc', label: 'Danh mục' }] },
      { slug: 'binh-luan', label: 'Bình luận', perm: 'content.read', desc: 'Bình luận khách gửi ở cuối bài blog: duyệt rồi mới hiện trên website, ẩn, sửa, trả lời với tên DANAVA và xoá.' },
      { slug: 'du-an', label: 'Dự án & Portfolio', perm: 'content.read', desc: 'Hồ sơ dự án đã triển khai, website và landing page đã làm cho khách hàng.',
        tabs: [{ id: 'du-an', label: 'Dự án' }, { id: 'portfolio', label: 'Portfolio' }] },
      { slug: 'hinh-anh-video', label: 'Hình ảnh & Video', perm: 'content.read', desc: 'Thêm và quản lý video (YouTube, Facebook, TikTok), album ảnh và chữ trên trang /thu-vien/.',
        tabs: [{ id: 'video', label: 'Video' }, { id: 'hinh-anh', label: 'Hình ảnh' }, { id: 'trang', label: 'Tiêu đề & chữ trên trang' }] },
      { slug: 'webinar', label: 'Webinar & Workshop', perm: 'reports.read', desc: 'Webinar và workshop: số liệu, người đăng ký (điểm danh, phụ trách, xuất CSV), lịch buổi, nội dung trang đăng ký và bật/tắt trên website.',
        tabs: [{ id: 'tong-quan', label: 'Tổng quan', perm: 'reports.read' }, { id: 'dang-ky', label: 'Người đăng ký', perm: 'leads.read' }, { id: 'lich', label: 'Lịch buổi' }, { id: 'noi-dung', label: 'Nội dung webinar', perm: 'content.read' }, { id: 'cai-dat', label: 'Cài đặt', perm: 'content.read' }] },
    ],
  },
  {
    group: 'Giải pháp',
    items: [
      { slug: 'san-pham', label: 'Danh sách', perm: 'content.read', desc: 'Mỗi giải pháp có một hồ sơ. Trang chủ, hệ sinh thái, landing page và ANNA dùng lại dữ liệu đã xuất bản từ hồ sơ này.' },
      { slug: 'kho-mau', label: 'Kho mẫu website', perm: 'content.read', desc: 'Mẫu ở trang /mau-website/: tên, link, ngành, ảnh, bảng màu, thứ tự, ẩn/hiện; thêm website thật đã bàn giao. Mẫu landing page nằm ở Landing LadiPage.' },
      { slug: 'danava-news', label: 'DANAVA NEWS', perm: 'content.read', desc: 'Nút loa góc trái website: sự kiện, tin tức, ưu đãi — thêm từ bài Blogs hoặc link bất kỳ.' },
      { slug: 'landing-ladi', label: 'Landing LadiPage', perm: 'content.read', desc: 'Landing tự sinh (link + mật khẩu) và web làm cho khách (tên miền, hosting, nhắc gia hạn, báo giá, hợp đồng, hoá đơn). Chỉ người đăng nhập admin xem được. Tab Kho mẫu landing: mẫu ở trang /mau-landing-page/.',
        tabs: [{ id: 'quan-ly', label: 'Landing & web khách' }, { id: 'kho-mau', label: 'Kho mẫu landing' }] },
      { slug: 'thiet-bi', label: 'Thiết bị phòng gym', perm: 'content.read', desc: 'Giá, kích thước, ảnh và mô hình 3D từng máy. Dùng cho trang thiết bị và phòng lab 3D setup phòng tập.' },
    ],
  },
  {
    group: 'Thương hiệu',
    items: [
      { slug: 'thuong-hieu', label: 'Đội ngũ & nhân sự', perm: 'content.read', desc: 'Thêm, sửa, ẩn/hiện từng người, ảnh (tách nền, độ nhô), hàng hiển thị; hồ sơ nhân sự và số liệu công bố. Thông tin công ty và kênh liên hệ ở Hệ thống → Cài đặt website.',
        tabs: [
          { id: 'nhan-su', label: 'Hồ sơ nhân sự' }, { id: 'doi-ngu', label: 'Đội ngũ trên website' },
          { id: 'so-lieu', label: 'Số liệu công bố' },
        ] },
      { slug: 'ho-so-nang-luc', label: 'Hồ sơ năng lực', perm: 'profile.self', desc: 'Trang hồ sơ riêng của từng thành viên để gửi khách: tự ghép từ 7 khung mẫu, chia khung, căn lề, nhập HTML/CSS, mã QR và lưu PDF.' },
      { slug: 'doi-tac', label: 'Đối tác', perm: 'content.read', desc: 'Khách hàng & đối tác đã hợp tác. Mục đã xác minh hiện ở khối logo trang chủ và được cộng vào con số “thương hiệu đã đồng hành”.' },
      { slug: 'nhan-xet', label: 'Nhận xét khách hàng', perm: 'content.read', desc: 'Lời nhận xét thật của khách hàng đã đồng ý công bố. Hiện trên trang chủ và trang dự án liên quan.' },
    ],
  },
  {
    group: 'Tài nguyên',
    items: [
      { slug: 'thu-vien', label: 'Thư viện ảnh', perm: 'media.read', desc: 'Mọi ảnh trên website, chia nhóm theo khu vực. Ảnh tải lên tự xóa EXIF, thu nhỏ và nén WebP.' },
    ],
  },
  {
    group: 'Khách hàng',
    items: [
      { slug: 'khach-hang-moi', label: 'Khách hàng mới', perm: 'leads.read', desc: 'Khách đang quan tâm, từ lúc mới nhắn tới khi chốt. Khách gửi biểu mẫu trên website tự vào cột Mới; chốt xong mới vào Hồ sơ khách hàng.' },
      { slug: 'crm', label: 'Hồ sơ khách hàng', perm: 'leads.read', desc: 'Khách đang dùng sản phẩm gì, hợp đồng và thời hạn từng sản phẩm. Báo trước khi hết hạn để kịp gia hạn.' },
      { slug: 'khach-hang', label: 'Yêu cầu tư vấn', perm: 'leads.read', desc: 'Yêu cầu gửi từ website: phân công người phụ trách và theo dõi tiến độ.' },
      { slug: 'danh-ba', label: 'Danh bạ', perm: 'leads.read', desc: 'Mỗi khách hàng một dòng, gộp các lần gửi yêu cầu theo số điện thoại hoặc email.' },
      { slug: 'bieu-mau', label: 'Biểu mẫu', perm: 'leads.read', desc: 'Các biểu mẫu trên website và số yêu cầu mỗi biểu mẫu nhận được.' },
    ],
  },
  {
    group: 'DANAVA CAMPAIGN',
    items: [
      { slug: 'chien-dich', label: 'Chiến dịch', perm: 'content.read', desc: 'Trang chiến dịch /campaign/{đường-dẫn}/: dựng bằng khối, theme và SEO riêng, gắn webinar, bản nháp tách bản đang chạy, xuất bản / hẹn giờ / khôi phục phiên bản.' },
      { slug: 'tang-truong', label: 'Tăng trưởng', perm: 'users.manage', desc: 'Phễu chuyển đổi, mô phỏng KPI, kế hoạch kinh doanh và sổ chi phí marketing (giả định lập kế hoạch, so với số liệu thật). Chỉ quản trị viên.',
        tabs: [{ id: 'phieu', label: 'Phễu chuyển đổi' }, { id: 'kpi', label: 'Mô phỏng KPI' }, { id: 'ke-hoach', label: 'Kế hoạch kinh doanh' }, { id: 'chi-phi', label: 'Chi phí marketing' }] },
    ],
  },
  {
    group: 'Trợ lý ANNA',
    items: [
      { slug: 'kho-tri-thuc', label: 'Kho tri thức', perm: 'content.read', desc: 'Kiến thức và tài liệu của DANAVA cho ANNA. ANNA chỉ dùng bài đã duyệt và tài liệu công khai; bài nội bộ không hiện cho khách.',
        tabs: [{ id: 'bai-tra-loi', label: 'Bài trả lời' }, { id: 'cau-hoi', label: 'Câu hỏi chưa có bài' }, { id: 'tai-lieu', label: 'Kho tài liệu' }] },
    ],
  },
  {
    group: 'Báo cáo',
    items: [
      { slug: 'thong-ke', label: 'Truy cập', perm: 'reports.read', desc: 'Lượt truy cập thực tế từ trình duyệt đồng ý đo lường. Không thu thập IP, không tính lượt của quản trị viên.' },
      { slug: 'nguon-truy-cap', label: 'Nguồn truy cập', perm: 'reports.read', desc: 'Khách được giới thiệu tới từ đâu (Facebook, Zalo, Google, link giới thiệu…), vào trang nào đầu tiên và ở lại bao lâu.' },
      { slug: 'nguon-khach', label: 'Nguồn khách', perm: 'leads.read', desc: 'Khách hàng đến từ biểu mẫu, trang và dịch vụ nào.' },
      { slug: 'hieu-qua', label: 'Hiệu quả nội dung', perm: 'reports.read', desc: 'Lượt xem và thời gian đọc của bài viết, trang sản phẩm và landing page.' },
    ],
  },
  {
    group: 'Hệ thống',
    items: [
      { slug: 'cai-dat', label: 'Cài đặt website', perm: 'content.read', desc: 'Thông tin công ty, kênh liên hệ, SEO và mã theo dõi: áp dụng cho toàn bộ website. Bấm Xuất bản để áp dụng.',
        tabs: [
          { id: 'nhan-dien', label: 'Công ty & liên hệ' }, { id: 'mang-xa-hoi', label: 'Kênh liên hệ & mạng xã hội' },
          { id: 'seo', label: 'SEO & chuyển hướng' }, { id: 'theo-doi', label: 'Theo dõi & tích hợp', perm: 'system.manage' },
        ] },
      { slug: 'ung-dung', label: 'Ứng dụng & thông báo', desc: 'Cài trang quản trị về điện thoại / máy tính như một ứng dụng riêng, giữ đăng nhập và nhận thông báo ngay khi có khách mới.' },
      { slug: 'doi-mat-khau', label: 'Đổi mật khẩu', desc: 'Đổi mật khẩu đăng nhập của chính bạn.' },
      { slug: 'tai-khoan', label: 'Tài khoản & quyền', perm: 'users.manage', desc: 'Tài khoản đăng nhập admin và vai trò. Tách biệt với hồ sơ nhân sự hiển thị trên website.' },
      { slug: 'nhat-ky', label: 'Nhật ký & sao lưu', perm: 'content.read', desc: 'Lịch sử xuất bản, khôi phục phiên bản, nhật ký thao tác và sao lưu dữ liệu.',
        tabs: [{ id: 'phien-ban', label: 'Phiên bản' }, { id: 'nhat-ky', label: 'Nhật ký thao tác', perm: 'system.manage' }, { id: 'sao-luu', label: 'Sao lưu & nhập', perm: 'system.manage' }] },
    ],
  },
];

/** Đường dẫn admin cũ → vị trí mới (giữ bookmark và liên kết cũ). */
export const LEGACY_SECTIONS: Record<string, string> = {
  'trang-chu': 'trang/?page=trang-chu',
  'trinh-chieu': 'trang/?page=trang-chu&tab=trinh-chieu',
  'anh-doanh-nghiep': 'trang/?page=trang-chu&tab=anh',
  'chu-tren-trang': 'trang/',
  've-danava': 'trang/?page=gioi-thieu&tab=noi-dung',
  'he-sinh-thai': 'trang/?page=he-sinh-thai&tab=noi-dung',
  'tuyen-dung': 'trang/?page=tuyen-dung',
  'chinh-sach': 'trang/?page=chinh-sach-rieng-tu',
  'menu-giai-phap': 'menu/',
  'anna': 'giao-dien/?tab=anna',
  'giai-phap': 'san-pham/',
  'nhom-loai': 'san-pham/?nhom=1',
  'bang-gia': 'san-pham/?id=studio&tab=goi-gia',
  'chu-de': 'bai-viet/?tab=danh-muc',
  'trung-bay': 'du-an/?tab=portfolio',
  'bang-chung': 'doi-tac/',
  'nhan-su': 'thuong-hieu/?tab=doi-ngu',
  'ho-so-nhan-su': 'thuong-hieu/?tab=doi-ngu&view=noi-dung',
  'cong-ty': 'cai-dat/?tab=nhan-dien',
  'kenh-lien-he': 'cai-dat/?tab=mang-xa-hoi',
  'seo': 'cai-dat/?tab=seo',
  'tich-hop': 'cai-dat/?tab=theo-doi',
  'so-lieu': 'thuong-hieu/?tab=so-lieu',
};

export const allAdminItems = adminNav.flatMap(g => g.items.map(i => ({ ...i, group: g.group })));

export function sectionInfo(slug: string) {
  const target = LEGACY_SECTIONS[slug]?.split('/')[0] || slug;
  return allAdminItems.find(i => i.slug === target) || allAdminItems[0];
}

/**
 * Mục/tab đang xây dựng: ẩn khỏi menu cho tới khi chạy thật (không hiện nút giả).
 * Tab ghi dạng "mục:tab".
 */
const PENDING = new Set<string>([]);

export const isPending = (slug: string, tab?: string) => PENDING.has(tab ? `${slug}:${tab}` : slug);

/** Tab người dùng được thấy trong một mục. */
export function visibleTabs(item: AdminItem, role: Role | null) {
  return (item.tabs || []).filter(t => !isPending(item.slug, t.id) && (!t.perm || can(role, t.perm)));
}

/** Mục người dùng được thấy theo quyền. */
export function visibleNav(role: Role | null) {
  return adminNav
    .map(g => ({ ...g, items: g.items.filter(i => !isPending(i.slug) && (!i.perm || can(role, i.perm))) }))
    .filter(g => g.items.length > 0);
}

