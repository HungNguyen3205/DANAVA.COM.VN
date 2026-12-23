/*
 * Báo giá thiết kế Landing Page (/bao-gia-landing-page/).
 * Giá và nội dung gói theo bảng giá DANAVA gửi ngày 23/12/2026 (Basic 1.500.000đ, Medium 2.500.000đ, Premium từ 3.500.000đ).
 * Mọi chữ / giá sửa trực tiếp trên trang trong admin (khóa txt.lpq.*) và đi qua luồng tự dịch.
 */
export type LandingPlan = {
  id: 'basic' | 'medium' | 'premium';
  name: string;
  /** Có "Từ" trước giá (gói theo yêu cầu) */
  from: boolean;
  price: string;
  desc: string;
  featured: boolean;
  items: string[];
};

const BASE = ['Tặng hosting năm đầu', 'Băng thông không giới hạn', 'Giao diện chuẩn UX/UI', 'Thiết kế responsive trên các thiết bị', 'Bảo hành miễn phí 1 năm'];
const ADS = 'Hỗ trợ setup 1 chiến dịch Google Ads';

export const LANDING_PLANS: LandingPlan[] = [
  { id: 'basic', name: 'Basic', from: false, price: '1.500.000đ', desc: 'Thiết kế Landing Page cơ bản theo mẫu có sẵn', featured: false, items: [...BASE] },
  { id: 'medium', name: 'Medium', from: false, price: '2.500.000đ', desc: 'Thiết kế Landing Page nâng cao theo mẫu có sẵn', featured: true, items: [...BASE, ADS] },
  { id: 'premium', name: 'Premium', from: true, price: '3.500.000đ', desc: 'Thiết kế Landing Page theo yêu cầu', featured: false, items: [...BASE, ADS] }
];

export const LANDING_STEPS = [
  { title: 'Trao đổi nhu cầu', text: 'Mục tiêu chiến dịch, sản phẩm và khách hàng bạn muốn tiếp cận.' },
  { title: 'Chọn mẫu hoặc phác thảo', text: 'Chọn từ kho mẫu có sẵn, hoặc DANAVA phác thảo bố cục riêng cho gói Premium.' },
  { title: 'Thiết kế và chỉnh sửa', text: 'Dựng trang hoàn chỉnh, hiển thị tốt trên điện thoại và máy tính, chỉnh theo góp ý.' },
  { title: 'Bàn giao và chạy', text: 'Gắn tên miền, hosting năm đầu và form nhận khách, sẵn sàng chạy quảng cáo.' }
];
