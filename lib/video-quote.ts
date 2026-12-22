/**
 * Báo giá sản xuất video: 3 trang (quay dựng trọn gói, dựng từ phôi có sẵn, video AI cho ngành Yoga)
 * dùng chung components/site/video/VideoQuotePage.tsx. Đây chỉ là chữ mặc định: mọi chữ, giá và ảnh
 * sửa trực tiếp trên trang trong admin (khóa txt.videoq.<trang>.*, txt.videoq.combo.*) và được tự dịch.
 */
export type VideoKind = 'quay' | 'dung' | 'ai';

export type VideoTier = { name: string; price: string };
export type VideoPage = {
  kind: VideoKind;
  path: string;
  /** Tên ngắn trên thẻ chuyển trang */
  short: string;
  kicker: string;
  title: string;
  /** Phần chữ cam trong tiêu đề */
  highlight: string;
  lead: string;
  from: string;
  unit: string;
  /** Ảnh mặc định ('' = dùng hình minh họa vẽ sẵn) */
  image: string;
  imageAlt: string;
  features: string[];
  tiers: VideoTier[];
  /** Chủ đề sản xuất (chỉ trang video AI) */
  topics?: string[];
};

export const VIDEO_PAGES: VideoPage[] = [
  {
    kind: 'quay',
    path: '/bao-gia-quay-video/',
    short: 'Quay & dựng trọn gói',
    kicker: 'Báo giá sản xuất video',
    title: 'Quay và dựng video',
    highlight: 'trọn gói',
    lead: 'DANAVA lo từ ý tưởng, kịch bản đến buổi quay và hậu kỳ. Bạn nhận video hoàn chỉnh mang logo thương hiệu, sẵn sàng đăng.',
    from: '790.000đ',
    unit: '/video',
    image: '/assets/marketing/field-behind-the-scenes.webp',
    imageAlt: 'Ê-kíp DANAVA quay phỏng vấn tại cơ sở khách hàng',
    features: ['Lên ý tưởng, kịch bản.', 'Quay phim trực tiếp.', 'Dựng phim, chỉnh màu, âm thanh.', 'Chèn logo, phụ đề, hiệu ứng.'],
    tiers: [
      { name: '1 video', price: '790.000đ' },
      { name: '4 video', price: '2.690.000đ' },
      { name: '8 video', price: '4.790.000đ' },
      { name: '12 video', price: '6.590.000đ' }
    ]
  },
  {
    kind: 'dung',
    path: '/bao-gia-dung-video/',
    short: 'Dựng từ phôi có sẵn',
    kicker: 'Báo giá dựng video',
    title: 'Dựng video từ',
    highlight: 'phôi có sẵn',
    lead: 'Bạn đã có cảnh quay? Gửi phôi cho DANAVA, đội dựng cắt ghép, chỉnh màu, chèn nhạc và xuất đúng khung hình cho từng nền tảng.',
    from: '250.000đ',
    unit: '/video',
    image: '/assets/marketing/hero-team-session.webp',
    imageAlt: 'Đội dựng DANAVA làm việc cùng khách hàng',
    features: ['Khách hàng cung cấp video gốc.', 'Cắt ghép, chỉnh màu.', 'Chèn nhạc, phụ đề, logo.', 'Tối ưu Facebook Reels, TikTok, Shorts.'],
    tiers: [
      { name: '1 video', price: '250.000đ' },
      { name: '4 video', price: '900.000đ' },
      { name: '8 video', price: '1.600.000đ' },
      { name: '12 video', price: '2.190.000đ' }
    ]
  },
  {
    kind: 'ai',
    path: '/bao-gia-video-ai-yoga/',
    short: 'Video AI cho Yoga',
    kicker: 'Báo giá video AI',
    title: 'Sản xuất video bằng AI',
    highlight: 'dành cho ngành Yoga',
    lead: 'Hình ảnh, chuyển động và giọng đọc tạo bằng AI theo kịch bản riêng cho phòng tập của bạn, không cần tổ chức buổi quay.',
    from: '490.000đ',
    unit: '/video',
    image: '',
    imageAlt: 'Minh họa video AI: người tập yoga ngồi thiền trên núi lúc bình minh',
    features: ['Xây dựng kịch bản sáng tạo.', 'Tạo hình ảnh và chuyển động AI.', 'Giọng đọc AI tiếng Việt hoặc tiếng Anh.', 'Nhạc nền, hiệu ứng, nhận diện thương hiệu.', 'Không cần tổ chức buổi quay.'],
    tiers: [
      { name: '1 video', price: '490.000đ' },
      { name: '4 video', price: '1.690.000đ' },
      { name: '8 video', price: '3.090.000đ' },
      { name: '12 video', price: '4.290.000đ' }
    ],
    topics: ['Triết lý Yoga', 'Lợi ích Yoga', 'Truyền cảm hứng', 'Giới thiệu khóa học', 'Quảng cáo phòng tập', 'Xây dựng thương hiệu cá nhân HLV']
  }
];

export type VideoPlan = { id: string; tag: string; name: string; price: string; unit: string; items: string[]; featured?: boolean };

/** Combo sản xuất nội dung hằng tháng (hiện ở cuối cả 3 trang) */
export const VIDEO_COMBO: VideoPlan[] = [
  { id: 'basic', tag: 'Gói tiết kiệm', name: 'Content Basic', price: '1.990.000đ', unit: '/tháng', items: ['6 video dựng từ phôi có sẵn.', '2 video sáng tạo bằng AI.', 'Tư vấn chủ đề và định hướng nội dung.'] },
  { id: 'pro', tag: 'Gói đề xuất', name: 'Content Pro', price: '3.990.000đ', unit: '/tháng', items: ['4 video quay dựng trọn gói.', '4 video dựng từ phôi có sẵn.', '2 video sáng tạo bằng AI.', 'Lập kế hoạch nội dung hàng tháng.'], featured: true },
  { id: 'premium', tag: '', name: 'Content Premium', price: '6.990.000đ', unit: '/tháng', items: ['8 video quay dựng trọn gói.', '8 video dựng từ phôi có sẵn.', '4 video sáng tạo bằng AI.', 'Xây dựng kế hoạch truyền thông thương hiệu.'] }
];

export const videoPage = (kind: VideoKind) => VIDEO_PAGES.find(p => p.kind === kind)!;

/** "2.690.000đ" → 2690000; không đọc được → NaN */
export function parseVnd(text: string): number {
  const digits = text.replace(/[^\d]/g, '');
  return digits ? Number(digits) : NaN;
}
/** "4 video" → 4; không đọc được → NaN */
export function parseCount(text: string): number {
  const m = text.match(/\d+/);
  return m ? Number(m[0]) : NaN;
}
export const vnd = (n: number) => `${Math.round(n).toLocaleString('vi-VN').replace(/,/g, '.')}đ`;

/**
 * Bậc giá theo số lượng: giá mỗi video và mức tiết kiệm so với mua lẻ (bậc 1 video).
 * Tính từ chữ đang hiển thị nên admin sửa giá thì con số tự đúng; chữ không đọc được thì bỏ qua.
 */
export function tierMath(tiers: VideoTier[]) {
  const base = tiers.map(t => parseVnd(t.price) / parseCount(t.name)).find(n => Number.isFinite(n) && n > 0);
  const rows = tiers.map(t => {
    const total = parseVnd(t.price), count = parseCount(t.name);
    const each = total / count;
    const ok = Number.isFinite(each) && each > 0 && base !== undefined;
    const save = ok ? Math.round((1 - each / base!) * 100) : 0;
    return { ...t, count, each: ok ? each : NaN, save: save > 0 ? save : 0 };
  });
  const best = rows.reduce((b, r, i) => (r.save > (rows[b]?.save ?? 0) ? i : b), -1);
  return { rows, best };
}
