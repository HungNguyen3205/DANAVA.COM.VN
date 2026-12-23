/**
 * SEO mặc định của các trang cố định (không phải bản ghi như bài viết, dự án, dịch vụ).
 * Quản trị → SEO & chuyển hướng → "SEO từng trang" ghi đè từng ô (SiteData.pageSeo); ô để trống = dùng mặc định ở đây.
 * Mỗi trang gọi: export const generateMetadata = seoPage('/duong-dan/')  (lib/seo-page.ts)
 */
export type StaticSeo = {
  path: string;
  /** Tên trang hiển thị trong quản trị */
  name: string;
  title: string;
  description: string;
  /** Ảnh chia sẻ mặc định (OG 1200×630); trống = logo */
  image?: string;
  /** Tiêu đề đã có tên thương hiệu → không thêm " | DANAVA Solutions" */
  absoluteTitle?: boolean;
};

export const STATIC_SEO: StaticSeo[] = [
  {
    path: '/', name: 'Trang chủ', absoluteTitle: true, image: '/assets/profile/set-stage.webp',
    title: 'DANAVA Solutions — Giải pháp công nghệ, website và sự kiện cho doanh nghiệp dịch vụ',
    description: 'Phần mềm quản lý Gym, Yoga, Pilates & Spa DANAVA Studio, thiết kế website, tổ chức sự kiện và du lịch trải nghiệm cho doanh nghiệp dịch vụ. Cùng bạn phát triển.'
  },
  {
    path: '/about/', name: 'Về DANAVA', image: '/assets/legacy/event-group.webp',
    title: 'Về DANAVA: câu chuyện, sứ mệnh và đội ngũ',
    description: 'Câu chuyện, sứ mệnh, nguyên tắc làm việc và đội ngũ DANAVA Solutions: đồng hành cùng doanh nghiệp dịch vụ bằng công nghệ, truyền thông và trải nghiệm.'
  },
  {
    path: '/giai-phap/', name: 'Giải pháp',
    title: 'Giải pháp: phần mềm quản lý, website, sự kiện và du lịch',
    description: 'Phần mềm quản lý phòng tập DANAVA Studio, thiết kế website, sự kiện & truyền thông, du lịch và cộng đồng: chọn đúng giải pháp cho bài toán của doanh nghiệp.'
  },
  {
    path: '/giai-phap/redwell/', name: 'RedWell', image: '/assets/redwell/d-home.webp',
    title: 'RedWell — Liệu pháp ánh sáng đỏ cao cấp',
    description: 'RedWell: liệu pháp ánh sáng đỏ và cận hồng ngoại cho gia đình, phòng tập, phòng khám và khách sạn. Tấm đèn Glow, GlowPro, SmartGlow, PulseMini; xem đầy đủ trên redwelltherapy.com.'
  },
  {
    path: '/giai-phap/tri-an/', name: 'TRI ÂN', image: '/assets/tri-an/d-home.webp',
    title: 'TRI ÂN — Cùng bạn chăm sóc đấng sinh thành',
    description: 'TRI ÂN: nền tảng AI và IoT hỗ trợ cảnh báo sức khỏe cho người cao tuổi. Tri Ân Care, đồng hồ GS206, Tri Ân Store, Tri Ân Complex; website do DANAVA thiết kế và lập trình.'
  },
  {
    path: '/giai-phap/hello-danava/', name: 'Hello DANAVA (bảng giá)', image: '/assets/products/hello-pricing.webp',
    title: 'Hello DANAVA — Bảng giá và báo giá DANAVA Studio',
    description: 'Hello DANAVA: bảng giá 4 gói DANAVA Studio, so sánh tính năng từng module và nhận báo giá cho phòng tập Gym, Yoga, Pilates, bể bơi, Spa.'
  },
  {
    path: '/giai-phap/danava-go/', name: 'DANAVA GO', image: '/assets/products/go-hero.webp',
    title: 'DANAVA GO — Đặt vé xe khách trực tuyến',
    description: 'DANAVA GO: nền tảng đặt vé xe khách trực tuyến cao cấp do DANAVA phát triển. Chọn chuyến, chọn chỗ trực quan, nhận vé điện tử.'
  },
  {
    path: '/giai-phap/danava-work/', name: 'DANAVA Work', image: '/assets/products/work-login.webp',
    title: 'DANAVA Work — Bảng công việc của đội ngũ DANAVA',
    description: 'DANAVA Work: nền tảng quản trị công việc, nơi đội ngũ DANAVA phân bổ và theo dõi công việc của nhóm.'
  },
  {
    path: '/giai-phap/setup-van-hanh-phong-gym/', name: 'Setup & vận hành phòng gym', absoluteTitle: true,
    title: 'Setup và vận hành phòng gym trọn gói | DANAVA Solutions',
    description: 'DANAVA Solutions tư vấn setup phòng gym, triển khai phần mềm quản lý hội viên và truyền thông khai trương. Gọi 0935 91 7677 để trao đổi về phòng tập của bạn.'
  },
  {
    path: '/combo-phong-tap/', name: 'Combo giải pháp phòng tập', absoluteTitle: true, image: '/assets/studio/dashboard.webp',
    title: 'Combo Marketing & Phần mềm quản lý phòng tập | DANAVA Solutions',
    description: 'Giải pháp Digital Marketing phòng tập chỉ từ 1.990.000 VNĐ/tháng, Landing Page 500K. Tặng 1 tháng DANAVA Studio và App hội viên theo thương hiệu phòng tập.'
  },
  {
    path: '/bao-gia-landing-page/', name: 'Bảng giá thiết kế Landing Page', image: '/assets/marketing/hero-team-session.webp',
    title: 'Bảng giá thiết kế Landing Page chỉ từ 1.500.000đ',
    description: 'Thiết kế Landing Page chuẩn UX/UI, responsive mọi thiết bị, tặng hosting năm đầu, bảo hành 1 năm. Gói Basic 1.500.000đ, Medium 2.500.000đ, Premium từ 3.500.000đ.'
  },
  {
    path: '/bao-gia-quay-video/', name: 'Báo giá quay dựng video', image: '/assets/marketing/field-behind-the-scenes.webp',
    title: 'Báo giá quay và dựng video trọn gói từ 790.000đ',
    description: 'Quay và dựng video trọn gói cho doanh nghiệp: lên ý tưởng, kịch bản, quay trực tiếp, dựng, chỉnh màu, chèn logo và phụ đề. Chỉ từ 790.000đ/video, gói 12 video 6.590.000đ.'
  },
  {
    path: '/bao-gia-dung-video/', name: 'Báo giá dựng video', image: '/assets/marketing/hero-team-session.webp',
    title: 'Báo giá dựng video từ phôi có sẵn từ 250.000đ',
    description: 'Gửi cảnh quay có sẵn, DANAVA cắt ghép, chỉnh màu, chèn nhạc, phụ đề, logo và tối ưu cho Facebook Reels, TikTok, Shorts. Chỉ từ 250.000đ/video.'
  },
  {
    path: '/bao-gia-video-ai-yoga/', name: 'Báo giá video AI ngành Yoga',
    title: 'Báo giá sản xuất video AI cho ngành Yoga từ 490.000đ',
    description: 'Video AI cho phòng tập Yoga: kịch bản sáng tạo, hình ảnh và chuyển động AI, giọng đọc tiếng Việt hoặc tiếng Anh, không cần buổi quay. Chỉ từ 490.000đ/video.'
  },
  {
    path: '/thiet-bi-gym/', name: 'Thiết bị phòng gym',
    title: 'Thiết bị phòng gym: máy chạy bộ, giàn tạ, ghế tạ',
    description: 'Danh mục thiết bị phòng gym kèm kích thước thật và giá. Đặt máy vào phòng lab 3D của DANAVA để xem bố cục và tổng chi phí cho phòng tập của bạn.'
  },
  {
    path: '/bao-gia-setup-phong-gym/', name: 'Phòng lab 3D setup phòng gym',
    title: 'Tự thiết kế phòng gym 3D và tính chi phí thiết bị',
    description: 'Nhập diện tích, chọn ô gạch sàn, kéo thả máy chạy bộ, giàn tạ, ghế tạ vào phòng 3D và xem tổng chi phí thiết bị. Gửi bản thiết kế cho DANAVA để nhận báo giá.'
  },
  {
    path: '/dich-vu/', name: 'Dịch vụ',
    title: 'Dịch vụ: truyền thông, landing page, sự kiện và du lịch',
    description: 'Dịch vụ của DANAVA ngoài phần mềm: truyền thông nội dung, thiết kế landing page, tổ chức sự kiện và du lịch trải nghiệm.'
  },
  {
    path: '/du-an/', name: 'Dự án',
    title: 'Dự án và case study',
    description: 'Câu chuyện triển khai thực tế của DANAVA Solutions cùng HARIVER Gym, Huế Pilates & Yoga và các doanh nghiệp dịch vụ.'
  },
  {
    path: '/he-sinh-thai/', name: 'Hệ sinh thái', image: '/assets/presentation/studio-dashboard.webp',
    title: 'Hệ sinh thái DANAVA',
    description: 'Hệ sinh thái DANAVA: phần mềm DANAVA Studio, nền tảng danava.vn, học yoga online, website, sự kiện, đặt vé DANAVA GO và cộng đồng Yoga Club Vietnam.'
  },
  {
    path: '/doi-tac/', name: 'Đối tác', image: '/assets/partners/covers/yoga-club-vietnam.webp',
    title: 'Đối tác đồng hành',
    description: 'Đối tác đồng hành và các địa điểm yoga, pilates, gym, spa trên nền tảng danava.vn: địa chỉ, giờ mở cửa, dịch vụ và tiện ích.'
  },
  {
    path: '/doi-ngu/', name: 'Đội ngũ',
    title: 'Đội ngũ DANAVA',
    description: 'Gặp gỡ đội ngũ chuyên gia công nghệ, truyền thông, kinh doanh và vận hành tại DANAVA Solutions. Minh bạch chuyên môn, liên kết portfolio thực tế và đồng hành trực tiếp.'
  },
  {
    path: '/hinh-anh-video/', name: 'Hình ảnh & Video', image: '/assets/about/office.webp',
    title: 'Hình ảnh & Video DANAVA',
    description: 'Ảnh văn phòng DANAVA tại Đà Nẵng, các sự kiện DANAVA thi công và điều phối, workshop cộng đồng wellness cùng video từ sự kiện.'
  },
  {
    path: '/tuyen-dung/', name: 'Tuyển dụng', image: '/assets/about/office.webp',
    title: 'Tuyển dụng',
    description: 'Cơ hội làm việc tại DANAVA Solutions ở Đà Nẵng: công nghệ, truyền thông, kinh doanh và vận hành. Xem vị trí đang tuyển hoặc gửi hồ sơ mở.'
  },
  {
    path: '/lien-he/', name: 'Liên hệ', image: '/assets/legacy/event-group.webp',
    title: 'Liên hệ tư vấn và báo giá',
    description: 'Trao đổi trực tiếp với DANAVA Solutions qua hotline 0935 91 76 77, email hello@danava.vn hoặc gửi yêu cầu tư vấn số hóa phòng tập và truyền thông trực tuyến.'
  },
  {
    path: '/mau-website/', name: 'Kho mẫu website', image: '/assets/mau/son-tra-residences.webp',
    title: 'Kho mẫu website & landing page theo ngành',
    description: 'Mẫu website và landing page do DANAVA thiết kế cho bất động sản, gym, spa, yoga, sự kiện và phần mềm. Xem demo chạy thật trên máy tính và điện thoại, chọn mẫu để may đo theo thương hiệu.'
  },
  {
    path: '/mau-landing-page/', name: 'Kho mẫu landing page', image: '/assets/mau/bep-lua.webp',
    title: 'Kho mẫu landing page chốt đơn theo ngành',
    description: 'Hơn 30 mẫu landing page DANAVA cho gym, spa, pilates, hồ bơi, trường mầm non, nhà hàng, khoá học, mỹ phẩm, nha khoa: ưu đãi đếm ngược, đánh giá, form ngắn. Xem chạy thật trên máy tính và điện thoại.'
  },
  {
    path: '/bao-gia-web/', name: 'Bảng giá website',
    title: 'Bảng giá thiết kế website: 9, 15 và 30 triệu',
    description: 'Ba gói thiết kế website DANAVA: Khởi đầu 9 triệu, Kinh doanh 15 triệu, Thương hiệu 30 triệu. Phạm vi, bàn giao, phí duy trì từ năm thứ hai và điều kiện công khai rõ ràng.'
  },
  {
    path: '/bao-gia-web/tro-chuyen/', name: 'Báo giá landing page',
    title: 'Báo giá thiết kế landing page',
    description: 'Trò chuyện cùng ANNA để nhận khoảng giá tham khảo thiết kế landing page tại DANAVA; chuyên viên xác nhận báo giá chính thức.'
  },
  {
    path: '/bao-gia-su-kien/', name: 'Báo giá tổ chức sự kiện',
    title: 'Báo giá tổ chức sự kiện trọn gói',
    description: 'Kể về sự kiện của bạn: loại sự kiện, quy mô, hạng mục và ngân sách. Nhận khoảng chi phí tham khảo ngay, chuyên viên DANAVA xác nhận báo giá chính thức.'
  },
  {
    path: '/chinh-sach-dich-vu/', name: 'Chính sách dịch vụ',
    title: 'Chính sách dịch vụ và bảo hành kỹ thuật',
    description: 'Quy chuẩn phạm vi hỗ trợ, cam kết chất lượng SLA 99.9%, chính sách bảo hành phần mềm và website 12 tháng, bàn giao mã nguồn sạch và bảo mật tài nguyên tại DANAVA Solutions.'
  },
  {
    path: '/chinh-sach-rieng-tu/', name: 'Chính sách riêng tư',
    title: 'Chính sách quyền riêng tư và đo lường',
    description: 'Thông tin minh bạch về cơ chế tiếp nhận dữ liệu qua Form liên hệ, hệ thống đo lường nội bộ ẩn danh SHA-256 và chính sách bảo vệ quyền riêng tư tại DANAVA Solutions.'
  }
];

export const staticSeo = (path: string) => STATIC_SEO.find(p => p.path === path);
