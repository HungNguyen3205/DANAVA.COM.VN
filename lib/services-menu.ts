/**
 * Menu chính → "Dịch vụ" (mega menu kiểu danh mục bên trái + mục bên phải, components/Shell.tsx; điện thoại: MobileMenu.tsx).
 * Mỗi nhóm = một loại báo giá; mỗi mục: tên, nhãn nổi bật (badge), mô tả ngắn, đường dẫn.
 * Chữ hiển thị sửa được trong trình biên tập (khóa nav.svc.<nhóm>.<mục>.label|desc).
 * soon: chưa có trang riêng → hiện nhãn SOON_LABEL ("Coming soon"), không bấm được (menu máy tính, điện thoại, thẻ dịch vụ trang chủ). Có trang rồi thì bỏ soon và sửa href.
 */
/** icon = tên icon lucide (components/site/MobileMenu.tsx); short = tên ngắn cho ô lưới trên điện thoại */
/** Nhãn mục chưa có trang (máy tính, điện thoại, trang chủ, cây trang admin dùng chung) */
export const SOON_LABEL = 'Coming soon';
export type ServiceMenuItem = { id: string; label: string; short?: string; icon?: 'quote' | 'web' | 'portfolio' | 'event' | 'party' | 'travel' | 'cube' | 'gym' | 'dumbbell' | 'app' | 'video' | 'ads' | 'social' | 'package' | 'idea' | 'rocket' | 'megaphone'; badge?: string; soon?: boolean; desc: string; href: string };
export type ServiceMenuGroup = { id: string; label: string; icon: 'marketing' | 'website' | 'landing' | 'event' | 'gym'; items: ServiceMenuItem[] };

export const SERVICE_MENU: ServiceMenuGroup[] = [
  {
    id: 'marketing', label: 'Digital Marketing', icon: 'marketing',
    items: [
      { id: 'video', label: 'Sản xuất video – Video AI', short: 'Video – Video AI', icon: 'video', badge: 'Mới', desc: 'Quay dựng trọn gói, dựng từ phôi và Video AI', href: '/bao-gia-quay-video/' },
      { id: 'ads', label: 'Quảng cáo trực tuyến', short: 'Quảng cáo', icon: 'ads', soon: true, desc: 'Facebook Ads, Google Ads, TikTok Ads', href: '/giai-phap/digital-marketing/#mk-pillars-title' },
      { id: 'social', label: 'Quản trị mạng xã hội', short: 'Mạng xã hội', icon: 'social', soon: true, desc: 'Sáng tạo nội dung và xây dựng thương hiệu', href: '/giai-phap/digital-marketing/#mk-pillars-title' },
      { id: 'package', label: 'Gói Digital Marketing', short: 'Gói Marketing', icon: 'package', desc: 'Marketing tổng thể cho doanh nghiệp', href: '/giai-phap/digital-marketing/' }
    ]
  },
  {
    id: 'website', label: 'Thiết kế Website', icon: 'website',
    items: [
      { id: 'pricing', label: 'Bảng giá thiết kế Website', short: 'Bảng giá web', icon: 'quote', desc: 'Ba gói rõ phạm vi và chi phí, tối ưu ngân sách', href: '/bao-gia-web/' },
      { id: 'portfolio', label: 'Kho mẫu Website', short: 'Mẫu website', icon: 'portfolio', desc: 'Website theo ngành, kèm giao diện quản trị', href: '/mau-website/' }
    ]
  },
  {
    id: 'landing', label: 'Thiết kế Landing Page', icon: 'landing',
    items: [
      { id: 'pricing', label: 'Bảng giá thiết kế Landing Page', short: 'Bảng giá landing', icon: 'quote', badge: 'Mới', desc: 'Basic, Medium, Premium chỉ từ 1.500.000đ', href: '/bao-gia-landing-page/' },
      { id: 'portfolio', label: 'Kho mẫu Landing Page', short: 'Mẫu landing', icon: 'web', desc: 'Hơn 30 mẫu Gym, Spa, Pilates, mầm non… chạy thật', href: '/mau-landing-page/' }
    ]
  },
  {
    id: 'event', label: 'Tổ chức sự kiện', icon: 'event',
    items: [
      { id: 'service', label: 'Dịch vụ tổ chức sự kiện', short: 'Tổ chức sự kiện', icon: 'party', desc: 'Kịch bản, sân khấu, thiết bị và điều phối trọn gói', href: '/giai-phap/su-kien-truyen-thong/' },
      { id: 'media', label: 'Truyền thông sự kiện', short: 'Truyền thông', icon: 'megaphone', soon: true, desc: 'Truyền thông trước, trong và sau sự kiện, video recap', href: '/giai-phap/su-kien-truyen-thong/#hang-muc' }
    ]
  },
  {
    id: 'gym', label: 'Setup phòng Gym', icon: 'gym',
    items: [
      { id: 'combo', label: 'Combo giải pháp phòng tập', short: 'Combo phòng tập', icon: 'package', badge: 'Mới', desc: 'Marketing, Landing Page và DANAVA Studio trong một gói', href: '/combo-phong-tap/' },
      { id: 'model', label: 'Tư vấn mô hình kinh doanh', short: 'Mô hình kinh doanh', icon: 'idea', soon: true, desc: 'Định vị, gói tập, dòng tiền và kế hoạch mở phòng', href: '/giai-phap/setup-van-hanh-phong-gym/#gy-pillars' },
      { id: 'space', label: 'Thiết kế không gian phòng tập', short: 'Thiết kế không gian', icon: 'cube', desc: 'Dựng phòng 3D, bố trí khu tập theo diện tích', href: '/bao-gia-setup-phong-gym/' },
      { id: 'equipment', label: 'Cung cấp, lắp đặt thiết bị', short: 'Thiết bị gym', icon: 'dumbbell', desc: 'Máy chạy bộ, giàn tạ… kèm giá và lắp đặt tận nơi', href: '/thiet-bi-gym/' },
      { id: 'operate', label: 'Giải pháp quản lý và vận hành', short: 'Quản lý vận hành', icon: 'app', desc: 'Phần mềm DANAVA Studio, quy trình và nhân sự', href: '/giai-phap/danava-studio/' },
      { id: 'launch', label: 'Marketing khai trương phòng tập', short: 'Marketing khai trương', icon: 'rocket', soon: true, desc: 'Chiến dịch ra mắt, thu hút hội viên đầu tiên', href: '/giai-phap/setup-van-hanh-phong-gym/#gy-journey' }
    ]
  }
];
