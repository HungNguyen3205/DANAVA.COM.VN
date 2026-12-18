/**
 * Bảng giá thiết kế website 3 gói (/bao-gia-web/) — NGUỒN DUY NHẤT cho thẻ giá, bảng so sánh, phí duy trì,
 * bộ chọn gói trong form và FAQ. Chỉ chứa thông tin công khai hiển thị cho khách.
 */

export type PlanId = 'khoi-dau' | 'kinh-doanh' | 'thuong-hieu';

export type Plan = {
  id: PlanId;
  name: string;
  price: number;
  priceUnit: string;
  priceNote: string;
  audience: string;
  benefit: string;
  badge?: string;
  /** Tóm tắt trên thẻ (10–12 ý), giữ đủ giới hạn */
  highlights: string[];
  /** Danh sách quyền lợi đầy đủ */
  features: string[];
  timeline: string;
  maintenance: number;
  maintenanceNote: string;
  cta: string;
  upgrades: string;
  /** Nhãn ngắn trong bộ chọn gói của form */
  formLabel: string;
};

export const formatVnd = (n: number) => `${n.toLocaleString('vi-VN').replace(/,/g, '.')}đ`;

const TIMELINE_NOTE = 'tính sau khi nhận tạm ứng và đủ tài liệu, theo lịch phản hồi thống nhất';

export const PLANS: Plan[] = [
  {
    id: 'khoi-dau',
    name: 'Khởi đầu',
    price: 9_000_000,
    priceUnit: '/ website',
    priceNote: 'Chi phí thiết kế và triển khai một lần.',
    audience: 'Cá nhân, cửa hàng và doanh nghiệp nhỏ cần website giới thiệu chuyên nghiệp.',
    benefit: 'Có kênh thông tin chính thức, dễ giới thiệu với khách hàng và chủ động cập nhật nội dung.',
    highlights: [
      'Giao diện theo mẫu, điều chỉnh màu sắc, logo, hình ảnh theo thương hiệu',
      'Tối đa 5 mẫu bố cục trang công khai',
      'Trang quản trị cập nhật trang, bài viết, dịch vụ, hình ảnh',
      'Form liên hệ gửi email, nút gọi, Zalo và bản đồ',
      'Website 1 ngôn ngữ',
      'Hỗ trợ nhập 10 nội dung ban đầu do khách cung cấp',
      '1 banner website',
      'SEO kỹ thuật cơ bản, kết nối Google Analytics và Search Console',
      'Hosting dung lượng lưu trữ 3GB trong 12 tháng đầu',
      'Tặng tên miền .com năm đầu (ngân sách tối đa 450.000đ)',
      '2 vòng điều chỉnh giao diện · 1 buổi hướng dẫn tối đa 60 phút',
      'Bảo hành lỗi kỹ thuật 12 tháng kể từ nghiệm thu'
    ],
    features: [
      'Giao diện theo mẫu, điều chỉnh màu sắc, logo và hình ảnh theo thương hiệu.',
      'Xây dựng tối đa 5 mẫu bố cục trang công khai.',
      'Trang quản trị để cập nhật trang, bài viết, dịch vụ và hình ảnh.',
      'Tìm kiếm nội dung theo từ khóa bằng chức năng tiêu chuẩn.',
      'Tích hợp form liên hệ gửi email, nút gọi điện, Zalo và bản đồ.',
      'Website 1 ngôn ngữ.',
      'Hỗ trợ nhập 10 nội dung ban đầu do khách cung cấp.',
      'Thiết kế 1 banner website từ tài nguyên được cung cấp hoặc nguồn có quyền sử dụng.',
      'Cấu hình SEO kỹ thuật cơ bản, tối ưu ảnh và cấu hình tải trang phù hợp.',
      'Kết nối Google Analytics và Search Console bằng tài khoản khách cung cấp hoặc cấp quyền.',
      'Hosting dung lượng lưu trữ 3GB trong 12 tháng đầu.',
      'Tặng tên miền .com thông thường năm đầu, ngân sách tối đa 450.000đ.',
      'Cài đặt HTTPS, chống spam biểu mẫu và cấu hình sao lưu định kỳ.',
      'Hai vòng điều chỉnh giao diện theo phương án đã thống nhất.',
      'Một buổi hướng dẫn quản trị, tối đa 60 phút.',
      'Bảo hành lỗi kỹ thuật do DANAVA triển khai trong 12 tháng kể từ nghiệm thu.'
    ],
    timeline: `7–10 ngày làm việc, ${TIMELINE_NOTE}.`,
    maintenance: 2_500_000,
    maintenanceNote: 'Chưa gồm gia hạn tên miền.',
    cta: 'Chọn gói Khởi đầu',
    upgrades: 'Viết nội dung mới, ngôn ngữ thứ hai, landing page, tài khoản khách hàng, chatbot, chức năng bán hàng/đặt lịch và tích hợp hệ thống.',
    formLabel: 'Khởi đầu – 9 triệu'
  },
  {
    id: 'kinh-doanh',
    name: 'Kinh doanh',
    price: 15_000_000,
    priceUnit: '/ website',
    priceNote: 'Chi phí thiết kế và triển khai một lần.',
    badge: 'Khuyên dùng',
    audience: 'Doanh nghiệp cần giới thiệu dịch vụ thuyết phục và tiếp nhận khách tư vấn.',
    benefit: 'Thể hiện thương hiệu rõ ràng, quản lý yêu cầu tư vấn và đo lường lượt liên hệ.',
    highlights: [
      'Trang chủ thiết kế theo thương hiệu; trang trong dùng bố cục tiêu chuẩn',
      'Tối đa 7 mẫu bố cục trang công khai',
      'Danh sách khách gửi form, cập nhật trạng thái (chức năng tiêu chuẩn, không phải CRM riêng)',
      'Form tư vấn, nút gọi, Zalo và bản đồ · Website 1 ngôn ngữ',
      'Hỗ trợ nhập tổng cộng 20 nội dung, đã gồm nội dung DANAVA biên soạn',
      'Biên soạn 3 bài viết/trang dịch vụ, khoảng 600–800 từ/nội dung',
      '3 banner website',
      'Chatbot theo kịch bản tối đa 15 câu hỏi thường gặp (không phải AI chatbot)',
      'Theo dõi gửi form, nhấn gọi và nhấn Zalo trên Google Analytics',
      'Hosting dung lượng lưu trữ 5GB trong 12 tháng đầu · Tặng tên miền .com năm đầu (tối đa 450.000đ)',
      '2 vòng điều chỉnh giao diện · 1 buổi hướng dẫn tối đa 90 phút',
      'Bảo hành lỗi kỹ thuật 12 tháng kể từ nghiệm thu'
    ],
    features: [
      'Thiết kế trang chủ theo thương hiệu; trang trong sử dụng các bố cục tiêu chuẩn phù hợp.',
      'Xây dựng tối đa 7 mẫu bố cục trang công khai.',
      'Trang quản trị để cập nhật trang, bài viết, dịch vụ và hình ảnh.',
      'Danh sách khách gửi yêu cầu qua form; hỗ trợ cập nhật trạng thái theo chức năng tiêu chuẩn, không phải hệ thống CRM phát triển riêng.',
      'Tìm kiếm nội dung theo từ khóa và danh mục tiêu chuẩn.',
      'Tích hợp form tư vấn, nút gọi điện, Zalo và bản đồ.',
      'Website 1 ngôn ngữ.',
      'Hỗ trợ nhập tổng cộng 20 nội dung ban đầu, đã gồm các nội dung DANAVA biên soạn.',
      'Biên soạn 3 bài viết hoặc nội dung trang dịch vụ, khoảng 600–800 từ/nội dung, dựa trên thông tin khách xác nhận.',
      'Thiết kế 3 banner website từ tài nguyên được cung cấp hoặc nguồn có quyền sử dụng.',
      'Chatbot theo kịch bản có sẵn, tối đa 15 câu hỏi thường gặp, hoạt động trên website. Đây là bộ hỏi đáp/điều hướng theo kịch bản, không phải chatbot AI sinh nội dung.',
      'Cấu hình SEO kỹ thuật, tối ưu ảnh và tối ưu nội dung các trang trọng tâm trong phạm vi bàn giao.',
      'Kết nối Google Analytics và Search Console; thiết lập theo dõi gửi form, nhấn gọi điện và nhấn Zalo.',
      'Hosting dung lượng lưu trữ 5GB trong 12 tháng đầu.',
      'Tặng tên miền .com thông thường năm đầu, ngân sách tối đa 450.000đ.',
      'Cài đặt HTTPS, chống spam biểu mẫu và cấu hình sao lưu định kỳ.',
      'Hai vòng điều chỉnh giao diện theo phương án đã thống nhất.',
      'Một buổi hướng dẫn quản trị và đọc số liệu cơ bản, tối đa 90 phút.',
      'Bảo hành lỗi kỹ thuật do DANAVA triển khai trong 12 tháng kể từ nghiệm thu.'
    ],
    timeline: `12–18 ngày làm việc, ${TIMELINE_NOTE}.`,
    maintenance: 5_000_000,
    maintenanceNote: 'Chưa gồm gia hạn tên miền.',
    cta: 'Chọn gói Kinh doanh',
    upgrades: 'Ngôn ngữ thứ hai, landing page, tài khoản khách hàng, AI chatbot, module bán hàng/đặt lịch và kết nối API ngoài phạm vi.',
    formLabel: 'Kinh doanh – 15 triệu'
  },
  {
    id: 'thuong-hieu',
    name: 'Thương hiệu',
    price: 30_000_000,
    priceUnit: '/ website theo phạm vi tiêu chuẩn',
    priceNote: 'Chi phí thiết kế và triển khai một lần. Yêu cầu ngoài phạm vi được khảo sát và báo giá riêng.',
    audience: 'Doanh nghiệp cần hình ảnh riêng, trang phục vụ chiến dịch marketing và một chức năng kinh doanh bổ sung.',
    benefit: 'Tạo dấu ấn thương hiệu, hỗ trợ chiến dịch và phát triển chức năng phù hợp nhu cầu thực tế.',
    highlights: [
      'Trang chủ và 2 trang trọng tâm thiết kế theo thương hiệu',
      'Tối đa 10 mẫu bố cục trang công khai (đã tính landing page và trang của module)',
      '2 ngôn ngữ: bản thứ hai tối đa 10 nội dung, khách cung cấp bản dịch',
      'Hỗ trợ nhập tổng cộng 40 nội dung (tính cả hai ngôn ngữ và nội dung biên soạn)',
      'Biên soạn 5 bài viết/trang dịch vụ · 5 banner website',
      '1 landing page cùng website, tối đa 6 phần nội dung',
      'Chatbot theo kịch bản tối đa 30 câu hỏi thường gặp (không phải AI chatbot)',
      'Chọn 1 module: bán hàng cơ bản hoặc tiếp nhận yêu cầu đặt lịch',
      '1 kết nối tiêu chuẩn đã chốt trước khi ký (phí dịch vụ bên ngoài tính riêng)',
      'Hosting dung lượng lưu trữ 10GB trong 12 tháng đầu · Tặng tên miền .com/.vn năm đầu (tối đa 800.000đ)',
      '3 vòng điều chỉnh · 2 buổi hướng dẫn · đánh giá số liệu sau 30 ngày',
      'Bảo hành lỗi kỹ thuật 12 tháng kể từ nghiệm thu'
    ],
    features: [
      'Thiết kế trang chủ và 2 trang trọng tâm theo thương hiệu; các trang còn lại sử dụng bố cục tiêu chuẩn phù hợp.',
      'Xây dựng tối đa 10 mẫu bố cục trang công khai. Landing page và các trang công khai của module đã chọn được tính trong tổng này.',
      'Trang quản trị nội dung và quản lý theo module tiêu chuẩn được chọn.',
      'Danh sách khách gửi yêu cầu, trạng thái xử lý và bộ lọc theo chức năng có sẵn.',
      'Tìm kiếm theo từ khóa, danh mục và tối đa 3 trường lọc dữ liệu được thống nhất trước; không bao gồm công cụ tìm kiếm AI hoặc bộ lọc nghiệp vụ phức tạp.',
      'Tích hợp form tư vấn, nút gọi điện, Zalo và bản đồ.',
      'Hỗ trợ 2 ngôn ngữ; bản ngôn ngữ thứ hai áp dụng cho tối đa 10 nội dung, sử dụng bản dịch khách cung cấp.',
      'Hỗ trợ nhập tổng cộng 40 nội dung ban đầu, tính cả hai ngôn ngữ và các nội dung DANAVA biên soạn.',
      'Biên soạn 5 bài viết hoặc nội dung trang dịch vụ bằng ngôn ngữ chính, khoảng 600–800 từ/nội dung, dựa trên thông tin khách xác nhận.',
      'Thiết kế 5 banner website từ tài nguyên được cung cấp hoặc nguồn có quyền sử dụng.',
      'Một landing page cùng website, tối đa 6 phần nội dung, phục vụ giới thiệu dịch vụ hoặc chiến dịch.',
      'Chatbot theo kịch bản có sẵn, tối đa 30 câu hỏi thường gặp, hoạt động trên website. AI sử dụng mô hình sinh nội dung là dịch vụ nâng cấp riêng.',
      'Chọn MỘT module tiêu chuẩn: (A) Bán hàng cơ bản — danh mục sản phẩm, giỏ hàng, gửi đơn, quản lý trạng thái đơn, COD/chuyển khoản thủ công theo chức năng có sẵn; hoặc (B) Tiếp nhận yêu cầu đặt lịch — chọn dịch vụ và thời gian mong muốn, để lại thông tin, quản lý yêu cầu, nhân viên xác nhận thủ công.',
      'Tài khoản khách hàng chỉ bao gồm các chức năng có sẵn của module đã chọn, được xác nhận trong hợp đồng; không bao gồm hệ thống thành viên hoặc phân quyền phát triển riêng.',
      'Bao gồm MỘT kết nối tiêu chuẩn thuộc danh mục DANAVA hỗ trợ, ví dụ một cổng thanh toán được hỗ trợ hoặc chuyển dữ liệu form sang Google Sheets. Tên dịch vụ, luồng dữ liệu và thao tác được chốt trước khi ký; phí dịch vụ bên ngoài do khách thanh toán theo báo giá.',
      'Cấu hình SEO kỹ thuật, tối ưu ảnh, nội dung các trang trọng tâm và một lần rà soát sau khi vận hành.',
      'Kết nối Google Analytics và Search Console; theo dõi gửi form, nhấn gọi và nhấn Zalo; một buổi đánh giá số liệu sau 30 ngày hoạt động.',
      'Hosting dung lượng lưu trữ 10GB trong 12 tháng đầu.',
      'Tặng tên miền .com hoặc .vn thông thường năm đầu, ngân sách tối đa 800.000đ.',
      'Cài đặt HTTPS, chống spam biểu mẫu và cấu hình sao lưu định kỳ.',
      'Ba vòng điều chỉnh giao diện theo phương án đã thống nhất.',
      'Hai buổi hướng dẫn sử dụng và quản trị, mỗi buổi tối đa 60 phút (buổi đánh giá số liệu sau 30 ngày là quyền lợi riêng).',
      'Bảo hành lỗi kỹ thuật do DANAVA triển khai trong 12 tháng kể từ nghiệm thu.'
    ],
    timeline: `20–30 ngày làm việc, ${TIMELINE_NOTE}.`,
    maintenance: 10_000_000,
    maintenanceNote: 'Chưa gồm gia hạn tên miền và các bản quyền/dịch vụ bên ngoài đã thông báo.',
    cta: 'Tư vấn gói Thương hiệu',
    upgrades: 'Ngôn ngữ và nội dung vượt số lượng, AI chatbot, thêm module hoặc kết nối, CRM, booking theo thời gian thực và nghiệp vụ riêng.',
    formLabel: 'Thương hiệu – 30 triệu'
  }
];

export const planById = (id: string) => PLANS.find(p => p.id === id);

/** Ô trong bảng so sánh: true = đã bao gồm; 'up' = nâng cấp theo nhu cầu; chuỗi = giá trị cụ thể */
export type Cell = true | 'up' | string;
export type CompareRow = { label: string; cells: [Cell, Cell, Cell] };
export type CompareGroup = { title: string; rows: CompareRow[] };

export const COMPARE: CompareGroup[] = [
  {
    title: 'Giao diện & trang',
    rows: [
      { label: 'Thiết kế giao diện', cells: ['Theo mẫu, đổi màu, logo, hình ảnh', 'Trang chủ theo thương hiệu', 'Trang chủ + 2 trang trọng tâm theo thương hiệu'] },
      { label: 'Mẫu bố cục trang công khai', cells: ['Tối đa 5', 'Tối đa 7', 'Tối đa 10 (gồm landing page và trang của module)'] },
      { label: 'Landing page cùng website', cells: ['up', 'up', '1 trang, tối đa 6 phần nội dung'] },
      { label: 'Ngôn ngữ', cells: ['1', '1', '2 (bản thứ hai tối đa 10 nội dung, khách cung cấp bản dịch)'] },
      { label: 'Vòng điều chỉnh giao diện', cells: ['2', '2', '3'] }
    ]
  },
  {
    title: 'Quản trị & chức năng',
    rows: [
      { label: 'Trang quản trị trang, bài viết, dịch vụ, hình ảnh', cells: [true, true, true] },
      { label: 'Tìm kiếm', cells: ['Theo từ khóa', 'Từ khóa + danh mục', 'Từ khóa, danh mục + tối đa 3 trường lọc thống nhất trước'] },
      { label: 'Form liên hệ/tư vấn, nút gọi, Zalo, bản đồ', cells: [true, true, true] },
      { label: 'Danh sách khách gửi yêu cầu', cells: ['up', 'Có, cập nhật trạng thái (chức năng tiêu chuẩn)', 'Có, trạng thái xử lý và bộ lọc'] },
      { label: 'Chatbot theo kịch bản (bot FAQ)', cells: ['up', 'Tối đa 15 câu hỏi', 'Tối đa 30 câu hỏi'] },
      { label: 'AI chatbot sinh nội dung', cells: ['up', 'up', 'up'] },
      { label: 'Module kinh doanh', cells: ['up', 'up', '1 module: bán hàng cơ bản hoặc tiếp nhận đặt lịch'] },
      { label: 'Tài khoản khách hàng', cells: ['up', 'up', 'Theo chức năng có sẵn của module đã chọn'] },
      { label: 'Kết nối dịch vụ bên ngoài', cells: ['up', 'up', '1 kết nối tiêu chuẩn chốt trước khi ký'] }
    ]
  },
  {
    title: 'Nội dung & hình ảnh',
    rows: [
      { label: 'Hỗ trợ nhập nội dung ban đầu', cells: ['10 nội dung', '20 nội dung (gồm bài biên soạn)', '40 nội dung (gồm 2 ngôn ngữ và bài biên soạn)'] },
      { label: 'Biên soạn bài viết/trang dịch vụ (600–800 từ)', cells: ['up', '3 nội dung', '5 nội dung'] },
      { label: 'Banner website', cells: ['1', '3', '5'] }
    ]
  },
  {
    title: 'SEO & đo lường',
    rows: [
      { label: 'SEO kỹ thuật, tối ưu ảnh', cells: ['Cơ bản', 'Có + tối ưu nội dung trang trọng tâm', 'Có + tối ưu nội dung + 1 lần rà soát sau vận hành'] },
      { label: 'Google Analytics & Search Console', cells: [true, true, true] },
      { label: 'Theo dõi gửi form, nhấn gọi, nhấn Zalo', cells: ['up', true, true] },
      { label: 'Buổi đánh giá số liệu sau 30 ngày', cells: ['up', 'up', true] }
    ]
  },
  {
    title: 'Hạ tầng & bàn giao',
    rows: [
      { label: 'Hosting (dung lượng lưu trữ, 12 tháng đầu)', cells: ['3GB', '5GB', '10GB'] },
      { label: 'Tặng tên miền năm đầu', cells: ['.com, tối đa 450.000đ', '.com, tối đa 450.000đ', '.com hoặc .vn, tối đa 800.000đ'] },
      { label: 'HTTPS, chống spam biểu mẫu, sao lưu định kỳ', cells: [true, true, true] },
      { label: 'Hướng dẫn quản trị', cells: ['1 buổi, tối đa 60 phút', '1 buổi, tối đa 90 phút (gồm đọc số liệu)', '2 buổi, mỗi buổi tối đa 60 phút'] },
      { label: 'Bảo hành lỗi kỹ thuật', cells: ['12 tháng', '12 tháng', '12 tháng'] },
      { label: 'Thời gian dự kiến', cells: ['7–10 ngày làm việc', '12–18 ngày làm việc', '20–30 ngày làm việc'] }
    ]
  }
];

export const DELIVERABLES = [
  'Website chạy trên tên miền của bạn, có HTTPS, hiển thị tốt trên điện thoại và máy tính.',
  'Tài khoản quản trị để tự cập nhật trang, bài viết, dịch vụ và hình ảnh.',
  'Dữ liệu và mã nguồn theo phạm vi hợp đồng; quyền sử dụng thư viện, plugin, thành phần dùng chung và chi phí bản quyền được ghi rõ.',
  'Tên miền đăng ký bằng thông tin chính chủ của khách.',
  'Kết nối Google Analytics và Search Console bằng tài khoản của bạn.',
  'Buổi hướng dẫn quản trị theo gói và bảo hành lỗi kỹ thuật 12 tháng kể từ nghiệm thu.'
];

export const MAINTENANCE_INCLUDES = 'Phí hosting và bảo trì cơ bản gồm: hosting đúng cấu hình của gói, HTTPS, sao lưu định kỳ, cập nhật kỹ thuật phù hợp và hỗ trợ vận hành trong phạm vi đã thống nhất. Lịch sao lưu, thời gian lưu bản sao và kênh hỗ trợ được ghi trong hợp đồng.';

export const MAINTENANCE_EXTRA = [
  { label: 'Gia hạn tên miền', value: 'Theo tên miền thực tế, tính riêng' },
  { label: 'Bản quyền và thuê bao ngoài gói', value: 'Theo báo giá đã thông báo' }
];

export const ADDONS = [
  'Viết nội dung và SEO định kỳ',
  'Chăm sóc, cập nhật nội dung website',
  'Thiết kế thêm landing page',
  'Bổ sung ngôn ngữ và dịch thuật',
  'AI chatbot (có hạn mức và chi phí sử dụng riêng)',
  'CRM, booking theo thời gian thực hoặc kết nối hệ thống theo nghiệp vụ riêng',
  'Quảng cáo và phát triển nội dung marketing'
];

export const PROCESS = [
  { title: 'Tư vấn và chốt nhu cầu', text: 'Xác định mục tiêu, cấu trúc, chức năng và tài liệu cần có.' },
  { title: 'Thống nhất báo giá và hợp đồng', text: 'Chốt phạm vi, thời gian, chi phí và các mốc thanh toán.' },
  { title: 'Thiết kế và phát triển', text: 'Duyệt phương án, triển khai nội dung và tính năng đã thống nhất.' },
  { title: 'Kiểm tra và nghiệm thu', text: 'Kiểm tra hiển thị, liên hệ và các chức năng trong phạm vi bàn giao.' },
  { title: 'Bàn giao và hướng dẫn', text: 'Cấp tài khoản, hướng dẫn sử dụng, chuyển sang giai đoạn bảo hành.' }
];

/** Điều kiện phạm vi — hiển thị đầy đủ, không rút bớt giới hạn */
export const TERMS: { title: string; text: string }[] = [
  { title: 'Mẫu bố cục trang', text: 'Là một kiểu trình bày được thiết kế, ví dụ trang chủ, trang danh sách hoặc trang chi tiết. Bạn có thể tự tạo thêm bài viết, dịch vụ, sản phẩm theo mẫu đã bàn giao trong giới hạn hệ thống và dung lượng. Số mẫu bố cục không đồng nghĩa với số bài viết hay số URL.' },
  { title: 'Nội dung ban đầu', text: 'Mỗi bài viết, sản phẩm hoặc dịch vụ là một nội dung. Bản dịch sang ngôn ngữ khác được tính là một nội dung riêng. Các nội dung DANAVA biên soạn nằm trong tổng số lượng hỗ trợ nhập của từng gói.' },
  { title: 'Biên soạn nội dung', text: 'Khoảng 600–800 từ/nội dung, bằng ngôn ngữ chính, dựa trên thông tin khách xác nhận, gồm một vòng góp ý tổng hợp. Dịch thuật, nghiên cứu chuyên sâu và nội dung vượt số lượng được báo giá riêng.' },
  { title: 'Banner và tài nguyên', text: 'Banner sử dụng hình ảnh khách cung cấp hoặc nguồn có quyền sử dụng. Chụp ảnh, quay phim, thiết kế logo và mua ảnh/tài nguyên cao cấp được báo giá riêng.' },
  { title: 'Ngôn ngữ', text: 'Khách cung cấp bản dịch. Việc hỗ trợ đa ngôn ngữ không bao gồm dịch thuật không giới hạn. Các ngôn ngữ dùng chung hệ thống bố cục đã thống nhất.' },
  { title: 'Tên miền', text: 'Quà tặng áp dụng trong ngân sách của từng gói, cho tên miền còn trống và không thuộc loại cao cấp. Khách thanh toán phần vượt ngân sách nếu chọn tên miền có phí cao hơn. Tên miền đăng ký bằng thông tin chính chủ của khách.' },
  { title: 'Hosting', text: '3GB, 5GB và 10GB là dung lượng lưu trữ hosting, không phải thông số RAM, CPU hoặc cam kết máy chủ riêng. Cấu hình tài nguyên, giới hạn dịch vụ và nhu cầu nâng cấp được xác nhận trong báo giá.' },
  { title: 'Số vòng điều chỉnh', text: 'Một vòng là một danh sách góp ý tổng hợp theo phương án đã duyệt. Thay đổi cấu trúc lớn hoặc thêm yêu cầu được báo giá trước khi thực hiện. Sửa lỗi không đúng với thỏa thuận thuộc trách nhiệm bảo hành, không tính vào số vòng góp ý.' },
  { title: 'Bảo hành', text: 'Sửa lỗi kỹ thuật do DANAVA triển khai trong phạm vi đã nghiệm thu, trong 12 tháng. Phát triển tính năng mới, nhập thêm nội dung và thay đổi yêu cầu là dịch vụ riêng.' },
  { title: 'Tiến độ', text: 'Tính từ khi nhận tạm ứng và đủ tài liệu, theo lịch phản hồi thống nhất. Tiến độ được điều chỉnh khi khách chậm cung cấp/duyệt tài liệu hoặc thay đổi phạm vi.' },
  { title: 'Kết nối bên ngoài', text: 'Chỉ bao gồm dịch vụ và luồng xử lý đã chốt trong hợp đồng. Phí giao dịch, API, SMS, email gửi hàng loạt, tài khoản dịch vụ và bản quyền thuê bao được thông báo riêng. Tự động hóa nghiệp vụ riêng cần khảo sát thêm.' },
  { title: 'SEO', text: 'Gói thiết kế bao gồm các đầu việc SEO kỹ thuật và nội dung được mô tả. SEO từ khóa dài hạn, quảng cáo, backlink và sản xuất nội dung định kỳ là dịch vụ riêng. DANAVA không cam kết thứ hạng Google, doanh thu hoặc số khách hàng khi không có thỏa thuận riêng.' },
  { title: 'Thanh toán', text: '50% khi ký hợp đồng; 40% khi hoàn thiện bản chạy thử theo phạm vi thống nhất; 10% khi nghiệm thu và bàn giao. Các điều khoản thực tế được thể hiện trong hợp đồng.' },
  { title: 'Thuế và chi phí khác', text: 'Thuế và phí bên thứ ba được thể hiện trong báo giá chi tiết.' },
  { title: 'Bàn giao', text: 'Bàn giao tài khoản quản trị, dữ liệu và mã nguồn theo phạm vi hợp đồng. Quyền sử dụng thư viện, plugin, thành phần dùng chung và chi phí bản quyền được ghi rõ; tài nguyên của bên thứ ba thuộc điều khoản của bên cung cấp.' }
];

export const FAQS: { q: string; a: string }[] = [
  { q: 'Gói nào phù hợp với doanh nghiệp của tôi?', a: 'Gói Khởi đầu (9 triệu) phù hợp khi bạn cần website giới thiệu cơ bản theo mẫu. Gói Kinh doanh (15 triệu) dành cho doanh nghiệp cần giới thiệu dịch vụ thuyết phục, tiếp nhận và đo lường lượt liên hệ. Gói Thương hiệu (30 triệu) dành cho doanh nghiệp cần hình ảnh riêng, landing page chiến dịch và một chức năng bán hàng hoặc đặt lịch. Nếu chưa chắc, hãy để lại thông tin để DANAVA tư vấn.' },
  { q: 'Giá thiết kế đã bao gồm tên miền và hosting chưa?', a: 'Đã bao gồm hosting trong 12 tháng đầu (dung lượng lưu trữ 3GB / 5GB / 10GB theo gói) và tặng tên miền năm đầu trong ngân sách của gói: .com tối đa 450.000đ với gói Khởi đầu và Kinh doanh; .com hoặc .vn tối đa 800.000đ với gói Thương hiệu. Tên miền có phí cao hơn, bạn thanh toán phần chênh lệch.' },
  { q: 'Từ năm thứ hai cần thanh toán những khoản nào?', a: 'Phí hosting và bảo trì cơ bản mỗi năm: 2.500.000đ (Khởi đầu), 5.000.000đ (Kinh doanh), 10.000.000đ (Thương hiệu). Phí gia hạn tên miền tính riêng theo tên miền thực tế; các bản quyền, thuê bao ngoài gói theo báo giá đã thông báo.' },
  { q: 'Tôi có tự cập nhật bài viết, dịch vụ và hình ảnh được không?', a: 'Có. Cả ba gói đều có trang quản trị để cập nhật trang, bài viết, dịch vụ và hình ảnh. DANAVA hướng dẫn sử dụng trong buổi bàn giao theo gói.' },
  { q: 'Số mẫu bố cục trang khác gì số bài viết hoặc sản phẩm?', a: 'Mẫu bố cục là một kiểu trình bày (ví dụ trang chủ, trang danh sách, trang chi tiết). Bạn có thể tạo thêm nhiều bài viết, dịch vụ, sản phẩm dùng chung mẫu đã bàn giao, trong giới hạn hệ thống và dung lượng. Vì vậy số mẫu bố cục không phải số bài viết hay số URL.' },
  { q: 'Khách cần chuẩn bị những tài liệu và hình ảnh gì?', a: 'Logo, thông tin doanh nghiệp và liên hệ, nội dung giới thiệu dịch vụ/sản phẩm, hình ảnh thuộc quyền sử dụng của bạn, tài khoản hoặc quyền truy cập Google Analytics và Search Console, và bản dịch nếu làm website hai ngôn ngữ. DANAVA sẽ gửi danh sách cụ thể sau buổi chốt nhu cầu.' },
  { q: 'Website hai ngôn ngữ có bao gồm dịch thuật không?', a: 'Không. Gói Thương hiệu hỗ trợ ngôn ngữ thứ hai cho tối đa 10 nội dung, sử dụng bản dịch bạn cung cấp. Dịch thuật được báo giá riêng.' },
  { q: 'Chatbot theo kịch bản khác gì AI chatbot?', a: 'Chatbot theo kịch bản trả lời theo bộ câu hỏi thường gặp đã soạn sẵn (tối đa 15 câu với gói Kinh doanh, 30 câu với gói Thương hiệu) và điều hướng khách tới đúng trang hoặc kênh liên hệ. AI chatbot dùng mô hình sinh nội dung, có hạn mức và chi phí sử dụng riêng, là dịch vụ nâng cấp báo giá riêng.' },
  { q: 'Gói 30 triệu bao gồm những chức năng bán hàng hoặc đặt lịch nào?', a: 'Bạn chọn MỘT module tiêu chuẩn. Bán hàng cơ bản: danh mục sản phẩm, giỏ hàng, gửi đơn, quản lý trạng thái đơn, COD/chuyển khoản thủ công. Tiếp nhận yêu cầu đặt lịch: khách chọn dịch vụ và thời gian mong muốn, để lại thông tin; nhân viên quản lý và xác nhận thủ công. Gói kèm một kết nối tiêu chuẩn được chốt trước khi ký. Quản lý tồn kho, booking theo thời gian thực, CRM hoặc nghiệp vụ riêng được khảo sát và báo giá riêng.' },
  { q: 'Tôi có được bàn giao mã nguồn và dữ liệu không?', a: 'Có. DANAVA bàn giao tài khoản quản trị, dữ liệu và mã nguồn theo phạm vi hợp đồng. Quyền sử dụng thư viện, plugin, thành phần dùng chung và chi phí bản quyền được ghi rõ; tài nguyên của bên thứ ba tuân theo điều khoản của bên cung cấp.' },
  { q: 'Thời gian triển khai và số vòng điều chỉnh được tính như thế nào?', a: 'Dự kiến 7–10 / 12–18 / 20–30 ngày làm việc theo gói, tính từ khi nhận tạm ứng và đủ tài liệu, theo lịch phản hồi thống nhất. Mỗi vòng điều chỉnh là một danh sách góp ý tổng hợp theo phương án đã duyệt: 2 vòng với gói Khởi đầu và Kinh doanh, 3 vòng với gói Thương hiệu.' },
  { q: 'Website có được bảo hành và có được bảo đảm lên Top Google không?', a: 'Cả ba gói được bảo hành lỗi kỹ thuật do DANAVA triển khai trong 12 tháng kể từ nghiệm thu. Gói thiết kế bao gồm các đầu việc SEO kỹ thuật và nội dung đã mô tả; DANAVA không cam kết thứ hạng Google, doanh thu hay số khách hàng. SEO từ khóa dài hạn và quảng cáo là dịch vụ riêng.' }
];
