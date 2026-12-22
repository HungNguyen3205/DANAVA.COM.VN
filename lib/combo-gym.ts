/**
 * Trang "Combo giải pháp phòng tập" (/combo-phong-tap/) — NGUỒN DUY NHẤT cho bảng giá, bảng so sánh, hệ sinh thái, quy trình, ảnh, logo, chính sách và FAQ của trang.
 * Quản trị → Website → Trang → Combo phòng tập (SiteData.combo, khối 'combo' trong lib/blocks.ts); chưa sửa = dùng mặc định dưới đây.
 * Giá lấy đúng theo đề xuất của DANAVA (12/2026) — không tự đổi giá ở đây; muốn đổi thì sửa trong quản trị.
 * Giá chỉ gồm chữ số (VNĐ). Ô so sánh của từng gói nằm trong gói đó (compare), theo thứ tự dòng compareRows.
 */

export type ComboPlan = {
  id: string; name: string; tagline: string; badge: string; highlight: boolean; visible: boolean;
  price: number; unit: string; services: string[]; gifts: string[]; cta: string; compare: string[];
};

export const COMBO = {
  hero: {
    kicker: 'Combo Marketing + DANAVA Studio cho phòng tập',
    line1: 'Marketing hiệu quả',
    line2: 'Vận hành thông minh',
    lead: 'Giải pháp Marketing và chuyển đổi số toàn diện dành riêng cho phòng Gym, Yoga, Pilates và Wellness.',
    gift: 'Tặng ngay 01 tháng sử dụng đầy đủ tính năng DANAVA Studio và App hội viên theo thương hiệu phòng tập khi đăng ký gói Digital Marketing.',
    image: '/assets/studio/dashboard.webp',
    phone: '/assets/studio/app-01-trang-chu.webp'
  },
  landing: {
    name: 'DANAVA Landing Page',
    price: 500000,
    maintain: 1000000,
    lead: 'Trang giới thiệu phòng tập một trang, gọn và rõ, giúp khách để lại thông tin đăng ký tập thử nhanh hơn.',
    features: [
      'Thiết kế theo nhận diện thương hiệu',
      'Giới thiệu thông tin phòng tập',
      'Giới thiệu dịch vụ và gói tập',
      'Hiển thị hình ảnh và video',
      'Giới thiệu huấn luyện viên',
      'Form đăng ký tư vấn và tập thử',
      'Tích hợp Facebook, Zalo, Hotline',
      'Tích hợp Google Maps',
      'Tối ưu hiển thị trên điện thoại',
      'Cấu trúc chuẩn SEO cơ bản',
      'Hỗ trợ kết nối DANAVA Studio'
    ],
    cta: 'Đăng ký Landing Page chỉ 500K',
    /** Mã mẫu trong kho mẫu landing page (lib/web-templates.ts) hiện dưới gói */
    samples: ['gym-iron-forge', 'gym-her-studio', 'may-yoga', 'pilates-reformer', 'spa-onsen', 'pool-hoc-boi']
  },
  plans: [
    {
      id: 'start', name: 'DANAVA START', tagline: 'Khởi đầu truyền thông chuyên nghiệp', badge: '', highlight: false, visible: true,
      price: 1990000, unit: '/tháng',
      services: [
        '12 bài viết truyền thông/tháng', '12 thiết kế hình ảnh/tháng', 'Lập kế hoạch nội dung hằng tháng', 'Tối ưu thông tin Fanpage',
        'Quản lý nội dung Fanpage', 'Xây dựng nội dung giới thiệu dịch vụ, gói tập, chương trình ưu đãi', 'Báo cáo truyền thông hằng tháng'
      ],
      gifts: ['01 tháng sử dụng đầy đủ tính năng DANAVA Studio', 'App hội viên theo thương hiệu phòng tập', 'Hướng dẫn sử dụng phần mềm'],
      cta: 'Đăng ký gói START',
      compare: ['12', '12', 'Không', 'Có', 'Có', 'Không', 'Không', 'Không', '1 tháng', 'Có', 'Cơ bản']
    },
    {
      id: 'growth', name: 'DANAVA GROWTH', tagline: 'Tăng trưởng thương hiệu và khách hàng', badge: 'Gói đề xuất', highlight: true, visible: true,
      price: 2999000, unit: '/tháng',
      services: [
        '20 bài viết truyền thông/tháng', '20 thiết kế hình ảnh/tháng', '04 video ngắn Reels/TikTok', 'Lập kế hoạch Marketing',
        'Quản lý nội dung Fanpage', 'Xây dựng chương trình ưu đãi', 'Tư vấn và hỗ trợ triển khai quảng cáo', 'Báo cáo hiệu quả Marketing hằng tháng'
      ],
      gifts: ['01 Landing Page phòng tập', '01 tháng sử dụng đầy đủ tính năng DANAVA Studio', 'App hội viên theo thương hiệu phòng tập', 'Hướng dẫn số hóa quy trình vận hành'],
      cta: 'Đăng ký gói GROWTH',
      compare: ['20', '20', '4', 'Có', 'Có', 'Tư vấn', 'Không', 'Có', '1 tháng', 'Có', 'Nâng cao']
    },
    {
      id: 'premium', name: 'DANAVA PREMIUM', tagline: 'Marketing và vận hành toàn diện', badge: '', highlight: false, visible: true,
      price: 5999000, unit: '/tháng',
      services: [
        '30 bài viết truyền thông/tháng', '30 thiết kế hình ảnh/tháng', '08 video ngắn Reels/TikTok', 'Quản lý nội dung đa kênh',
        'Xây dựng chiến dịch Marketing hằng tháng', 'Quản lý và tối ưu quảng cáo', 'Hỗ trợ tối ưu Google Business Profile',
        'Tư vấn xây dựng chương trình bán hàng', 'Tư vấn chăm sóc và gia hạn hội viên', 'Báo cáo Marketing và tư vấn tăng trưởng'
      ],
      gifts: ['01 Landing Page phòng tập', '01 tháng sử dụng đầy đủ tính năng DANAVA Studio', 'App hội viên theo thương hiệu phòng tập', 'Đào tạo và tư vấn quy trình quản lý vận hành'],
      cta: 'Đăng ký gói PREMIUM',
      compare: ['30', '30', '8', 'Có', 'Có', 'Quản lý', 'Có', 'Có', '1 tháng', 'Có', 'Toàn diện']
    }
  ] as ComboPlan[],
  /** Dòng bảng so sánh (dòng "Giá/tháng" tự lấy từ giá gói) */
  compareRows: ['Bài viết', 'Thiết kế', 'Video ngắn', 'Fanpage', 'Kế hoạch Marketing', 'Quảng cáo', 'Google Business', 'Tặng Landing Page', 'Tặng Studio', 'App hội viên', 'Tư vấn vận hành'],
  policy: [
    'Giá Marketing được tính theo tháng.',
    'Phí duy trì Landing Page: 1.000.000 VNĐ/năm.',
    'Chi phí Marketing chưa bao gồm ngân sách quảng cáo.',
    'Chi phí quay chụp trực tiếp được báo giá riêng.',
    'Video ngắn trong combo được dựng từ tư liệu có sẵn do phòng tập cung cấp.',
    'DANAVA Studio và App hội viên được tặng 01 tháng.',
    'Chi phí sử dụng Studio và App sau thời gian tặng được tư vấn theo chính sách hiện hành.',
    'Landing Page tặng trong gói Growth và Premium không bao gồm phí duy trì hằng năm.',
    'Điều kiện kích hoạt và phạm vi quà tặng được xác nhận khi ký hợp đồng.'
  ],
  faqs: [
    { q: 'Giá Marketing đã gồm tiền chạy quảng cáo chưa?', a: 'Chưa. Giá combo là phí dịch vụ DANAVA theo tháng. Ngân sách quảng cáo trả cho Facebook, Google, TikTok do phòng tập quyết định và thanh toán riêng.' },
    { q: 'Video ngắn trong gói được quay ở đâu?', a: 'Video ngắn được dựng từ tư liệu có sẵn do phòng tập cung cấp. Nếu cần ekip quay chụp trực tiếp tại phòng tập, DANAVA báo giá riêng.' },
    { q: 'Hết 01 tháng tặng DANAVA Studio thì sao?', a: 'Dữ liệu hội viên, gói tập vẫn được giữ. Chi phí dùng tiếp Studio và App hội viên được tư vấn theo chính sách hiện hành, phòng tập quyết định có tiếp tục hay không.' },
    { q: 'Landing Page 500K có phí gì thêm không?', a: 'Phí triển khai 500.000 VNĐ. Từ đó phí duy trì 1.000.000 VNĐ/năm. Landing Page tặng trong gói Growth và Premium không gồm phí duy trì hằng năm.' },
    { q: 'Phòng Yoga, Pilates, Spa hay bể bơi có dùng được không?', a: 'Được. DANAVA Studio và các mẫu Landing Page đã có cho Gym, Yoga, Pilates, Spa & Wellness và bể bơi, kể cả hệ thống nhiều chi nhánh.' }
  ],
  final: {
    title: 'Chủ phòng tập chỉ cần tập trung chuyên môn. *Marketing và vận hành đã có DANAVA!*',
    lead: 'Một đối tác – Một hệ sinh thái – Đồng hành cùng phòng tập phát triển bền vững.',
    slogan: 'Cùng bạn phát triển. Xây dựng hệ sinh thái Wellness.'
  },
  studioUrl: 'https://studio.danava.vn',
  /** Logo khách hàng dưới phần đầu trang: mã (slug) logo trong Khách hàng & đối tác, chỉ hiện khách đã có logo */
  logos: ['hariver-gym-fitness', 'glg-yoga-school', 'sadhana-pilates', 'kien-gym', 'hue-pilates-yoga', 'fuji-swimming-club-danang'],
  /** Nhãn nổi trên ảnh phần đầu trang (tối đa 3) */
  chips: ['Check-in QR', 'Báo cáo doanh thu', 'Marketing hằng tháng'],
  eco: [
    { title: 'Digital Marketing', items: ['Xây dựng chiến lược truyền thông', 'Sáng tạo nội dung', 'Thiết kế hình ảnh', 'Sản xuất và dựng video ngắn', 'Quản lý nội dung mạng xã hội', 'Tư vấn và triển khai quảng cáo', 'Phát triển thương hiệu phòng tập'] },
    { title: 'Website & Landing Page', items: ['Trang giới thiệu phòng tập', 'Giới thiệu dịch vụ và gói tập', 'Giới thiệu đội ngũ huấn luyện viên', 'Form đăng ký tập thử', 'Kết nối khách hàng tiềm năng', 'Tối ưu trải nghiệm trên di động', 'Hỗ trợ kết nối DANAVA Studio'] },
    { title: 'DANAVA Studio', items: ['Quản lý khách hàng và hội viên', 'Quản lý gói tập', 'Hợp đồng và phiếu thu', 'Check-in QR Code', 'Lịch tập và huấn luyện viên', 'Đặt lịch lớp tập', 'Gia hạn và bảo lưu', 'Báo cáo doanh thu', 'Quản lý đa chi nhánh', 'App hội viên theo thương hiệu'] }
  ],
  flow: [
    { title: 'Digital Marketing', text: 'Thu hút khách hàng tiềm năng' },
    { title: 'Landing Page', text: 'Tiếp nhận đăng ký tập thử' },
    { title: 'DANAVA Studio', text: 'Quản lý khách hàng và bán gói tập' },
    { title: 'App hội viên', text: 'Đặt lịch, check-in và chăm sóc hội viên' },
    { title: 'Chăm sóc – Gia hạn', text: 'Tăng trưởng doanh thu bền vững' }
  ],
  values: ['Tập trung dữ liệu khách hàng', 'Hỗ trợ tăng tỷ lệ chuyển đổi', 'Giảm thao tác quản lý thủ công', 'Nâng cao trải nghiệm hội viên', 'Tạo cơ hội gia hạn gói tập', 'Hỗ trợ phát triển doanh thu bền vững'],
  shots: [
    { src: '/assets/studio/dashboard.webp', title: 'Dashboard quản lý phòng tập' },
    { src: '/assets/studio/members.webp', title: 'Quản lý hội viên' },
    { src: '/assets/studio/packages.webp', title: 'Quản lý gói tập' },
    { src: '/assets/studio/reports.webp', title: 'Báo cáo doanh thu' },
    { src: '/assets/studio/checkin.webp', title: 'Check-in QR' },
    { src: '/assets/studio/classes.webp', title: 'Lịch tập & lớp học' }
  ],
  app: [
    { src: '/assets/studio/app-01-trang-chu.webp', title: 'Trang chủ theo thương hiệu' },
    { src: '/assets/studio/app-06-chon-goi.webp', title: 'Chọn và mua gói tập' },
    { src: '/assets/studio/app-10-checkin.webp', title: 'Check-in tại quầy' },
    { src: '/assets/studio/app-03-gia-han.webp', title: 'Gia hạn gói tập' }
  ]
};
/** Ô thêm sau lần phát hành đầu — dữ liệu đã lưu trước đó có thể chưa có, khi đọc sẽ lấy mặc định */
export const COMBO_OPTIONAL = ['logos', 'chips', 'eco', 'flow', 'values', 'shots', 'app'] as const;
export type ComboData = typeof COMBO;

/** Mẫu cấu trúc đầy đủ (mọi danh sách có một phần tử) để kiểm tra dữ liệu lưu (lib/blocks.ts). */
export const COMBO_SAMPLE: ComboData = {
  ...COMBO,
  landing: { ...COMBO.landing, features: [''], samples: [''] },
  plans: [{ ...COMBO.plans[0], services: [''], gifts: [''], compare: [''] }],
  compareRows: [''], policy: [''], faqs: [{ q: '', a: '' }],
  logos: [''], chips: [''], eco: [{ title: '', items: [''] }], flow: [{ title: '', text: '' }], values: [''],
  shots: [{ src: '', title: '' }], app: [{ src: '', title: '' }]
};

export const COMBO_MAX_PLANS = 6;

/** Lựa chọn trong form đăng ký (giá trị gửi về CRM luôn là tiếng Việt; chữ hiển thị có bản dịch, khóa combo.form.types.N / sizes.N) */
export const COMBO_FORM_TYPES = ['Gym & Fitness', 'Yoga', 'Pilates', 'Spa & Wellness', 'Bể bơi', 'Hệ thống nhiều chi nhánh', 'Khác'];
export const COMBO_FORM_SIZES = ['Đang chuẩn bị mở', 'Dưới 100 hội viên', '100 – 300 hội viên', '300 – 1.000 hội viên', 'Trên 1.000 hội viên'];
/** Chữ của form (khóa combo.form.<khóa>): mặc định tiếng Việt, sửa tại chỗ, có bản dịch EN/JA */
export const COMBO_FORM_TEXT = {
  name: 'Họ và tên', phone: 'Số điện thoại', gym: 'Tên phòng tập', type: 'Loại hình phòng tập', 'type-pick': 'Chọn loại hình',
  address: 'Địa chỉ', size: 'Số lượng hội viên', 'size-pick': 'Chọn khoảng', plan: 'Gói dịch vụ quan tâm', advice: 'Cần tư vấn chọn gói',
  need: 'Nhu cầu cần tư vấn', 'need-hint': 'Ví dụ: cần thêm hội viên mới, quản lý gói tập đang dùng Excel, sắp mở chi nhánh…',
  'err-name': 'Vui lòng nhập họ và tên.', 'err-phone': 'Vui lòng nhập số điện thoại hợp lệ (9–12 chữ số).',
  'err-send': 'Chưa gửi được. Bạn thử lại hoặc liên hệ DANAVA qua Zalo, hotline nhé.',
  'ok-title': 'Cảm ơn bạn, DANAVA đã nhận đăng ký.', 'ok-text': 'Chuyên viên sẽ gọi lại qua số điện thoại bạn để lại để tư vấn gói phù hợp với phòng tập.',
  busy: 'Đang gửi…', submit: 'Gửi đăng ký tư vấn', note: 'Thông tin được dùng để DANAVA liên hệ tư vấn, theo', privacy: 'Chính sách quyền riêng tư',
  aria: 'Đăng ký tư vấn combo phòng tập'
};
export type ComboFormKey = keyof typeof COMBO_FORM_TEXT;
/** Chữ form đang hiển thị (v) + thuộc tính vùng chỉnh (a) */
export type ComboFormText = Record<ComboFormKey, { v: string; a: Record<string, string> }> & { types: string[]; sizes: string[] };
const IMAGE = /^\/assets\/[a-zA-Z0-9/_.-]+\.(webp|png|jpe?g)$/;
const okPrice = (n: number) => Number.isInteger(n) && n >= 0 && n <= 1_000_000_000;

/** Câu báo lỗi cho quản trị viên ('' = hợp lệ); cấu trúc đã được kiểm tra ở lib/blocks.ts. */
export function comboError(v: ComboData): string {
  if (!Array.isArray(v.plans) || v.plans.length > COMBO_MAX_PLANS) return `Combo phòng tập: tối đa ${COMBO_MAX_PLANS} gói.`;
  const ids = new Set<string>();
  for (const [i, p] of v.plans.entries()) {
    if (!p.name.trim()) return `Combo phòng tập, gói ${i + 1}: cần có tên gói.`;
    if (!/^[a-z0-9-]{1,30}$/.test(p.id) || ids.has(p.id)) return `Combo phòng tập, gói "${p.name}": mã gói chỉ gồm chữ thường, số, gạch ngang và không trùng.`;
    ids.add(p.id);
    if (!okPrice(p.price)) return `Combo phòng tập, gói "${p.name}": giá phải là số nguyên VNĐ (vd. 1990000).`;
    if (p.compare.length > 40 || p.services.length > 30 || p.gifts.length > 20) return `Combo phòng tập, gói "${p.name}": quá nhiều dòng.`;
  }
  if (!okPrice(v.landing.price) || !okPrice(v.landing.maintain)) return 'Combo phòng tập, Landing Page: giá phải là số nguyên VNĐ.';
  for (const src of [v.hero.image, v.hero.phone]) if (src && (!IMAGE.test(src) || src.includes('..'))) return 'Combo phòng tập: ảnh phần đầu trang phải tải lên Thư viện (đường dẫn /assets/…).';
  for (const x of [...(v.shots || []), ...(v.app || [])]) if (!IMAGE.test(x.src) || x.src.includes('..')) return 'Combo phòng tập: ảnh DANAVA Studio / App phải tải lên Thư viện (đường dẫn /assets/…).';
  if ((v.shots?.length ?? 0) > 12 || (v.app?.length ?? 0) > 8 || (v.eco?.length ?? 0) > 6 || (v.flow?.length ?? 0) > 8 || (v.values?.length ?? 0) > 12 || (v.logos?.length ?? 0) > 24 || (v.chips?.length ?? 0) > 3) return 'Combo phòng tập: quá nhiều mục (ảnh tối đa 12, app 8, thẻ hệ sinh thái 6, bước 8, giá trị 12, logo 24, nhãn nổi 3).';
  if (v.eco?.some(g => g.items.length > 20)) return 'Combo phòng tập: mỗi thẻ hệ sinh thái tối đa 20 dòng.';
  if (v.studioUrl && !/^https:\/\/[^\s"'<>]{1,200}$/.test(v.studioUrl)) return 'Combo phòng tập: link DANAVA Studio phải bắt đầu bằng https://';
  if (v.compareRows.length > 40 || v.faqs.length > 20 || v.policy.length > 30) return 'Combo phòng tập: bảng so sánh, câu hỏi hoặc chính sách quá dài.';
  return '';
}

/** Gói đang hiển thị, theo thứ tự quản trị viên sắp xếp. */
export const visiblePlans = (v: ComboData) => v.plans.filter(p => p.visible);
/** 1990000 → "1.990.000" */
export const vnd = (n: number) => n.toLocaleString('vi-VN').replace(/,/g, '.');
/** 1990000 → "1.990K" (bảng so sánh) */
export const vndK = (n: number) => (n % 1000 === 0 && n >= 1000 ? `${vnd(n / 1000)}K` : vnd(n));
