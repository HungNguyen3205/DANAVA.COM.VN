/**
 * Danh sách icon cho thẻ "nỗi đau" (components/site/PainCards.tsx).
 * Để ở lib (không phụ thuộc React / lucide) để lib/page-blocks.ts dùng làm lựa chọn khi kiểm tra hợp lệ.
 */
export const PAIN_ICON_LABELS = {
  excel: 'Bảng tính / Excel',
  renew: 'Gia hạn / hết hạn',
  schedule: 'Lịch lớp',
  checkin: 'Điểm danh / check-in',
  revenue: 'Doanh thu',
  debt: 'Công nợ / hoá đơn',
  staff: 'Nhân viên',
  members: 'Hội viên / khách hàng',
  time: 'Thời gian / có mặt liên tục',
  branches: 'Chi nhánh / nhân rộng',
  network: 'Đồng bộ / kết nối',
  report: 'Báo cáo',
  growth: 'Tăng trưởng',
  care: 'Chăm sóc / giữ chân',
  alert: 'Cảnh báo chung'
} as const;

export type PainIconKey = keyof typeof PAIN_ICON_LABELS;

/** '' = tự chọn icon theo chữ của vấn đề */
export const PAIN_ICON_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Tự chọn theo nội dung' },
  ...Object.entries(PAIN_ICON_LABELS).map(([value, label]) => ({ value, label }))
];
