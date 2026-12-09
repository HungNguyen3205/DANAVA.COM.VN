import '../bw-site.css';

/**
 * Website khách xuất bản từ DANAVA Web Builder — môi trường thử nghiệm trên cùng host: /s/<địa chỉ>/…
 * Tương đương dự kiến <địa chỉ>.sites.danava.com.vn; khi có tên miền riêng, chỉ cần trỏ host về cùng bộ vẽ (base = '').
 * Không có header/footer, đo lường hay dữ liệu có cấu trúc của DANAVA (app/layout.tsx bỏ qua nhờ cờ do proxy.ts đặt).
 */
export default function SitesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
