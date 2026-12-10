/**
 * Landing TRI ÂN trên danava.com.vn (/giai-phap/tri-an/), trỏ về website TRI ÂN chạy ở tên miền con của danava.com.vn.
 * Website TRI ÂN do DANAVA thiết kế và lập trình (mã nguồn: dự án TriAnCare/website, gói cài đặt cPanel).
 *
 * Nội dung trung thực: chỉ giới thiệu những gì website TRI ÂN đang trình bày, không chép số liệu thống kê hay kế hoạch kinh doanh;
 * sản phẩm, số liệu và hình ảnh sản phẩm thuộc TRI ÂN và đối tác (ghi rõ ở DISCLAIMER).
 * Đổi tên miền con: sửa TRI_AN_URL (một chỗ duy nhất).
 */
export const TRI_AN_URL = 'https://triancare.danava.com.vn';
export const triAnLink = (path = '/') => TRI_AN_URL + path;

const A = '/assets/tri-an/';

export const TRI_AN = {
  hero: {
    kicker: 'TRI ÂN · Chăm sóc người cao tuổi',
    title: 'Cùng bạn chăm sóc',
    accent: 'đấng sinh thành',
    lead: 'TRI ÂN là nền tảng tích hợp AI và IoT, hỗ trợ cảnh báo sức khỏe và nâng cao tinh thần cho người cao tuổi, giúp con cháu theo dõi sức khỏe của cha mẹ từ xa.',
    desktop: A + 'd-home.webp',
    mobile: A + 'm-home.webp'
  },
  question: 'Bạn có bao giờ lo lắng về sức khỏe và tinh thần của cha mẹ khi không thể ở bên họ mỗi ngày?',
  /** Hệ sinh thái bốn lớp, mỗi lớp trỏ tới trang tương ứng trên website TRI ÂN */
  ecosystem: [
    { id: 'care', name: 'Tri Ân Care', text: 'Hồ sơ y tế cá nhân hóa, đồng bộ chỉ số từ thiết bị, cảnh báo SOS 3 cấp độ, kết nối gia đình và trợ lý ảo AI.', path: '/tri-an-care/' },
    { id: 'gs206', name: 'Đồng hồ GS206', text: 'Đồng hồ thông minh 4G đo huyết áp bằng túi khí, dành cho người cao tuổi; người thân cùng theo dõi qua ứng dụng.', path: '/dong-ho-gs206/' },
    { id: 'store', name: 'Tri Ân Store', text: 'Mua sắm sản phẩm hỗ trợ chăm sóc sức khỏe người cao tuổi, tích điểm và nhận voucher.', path: '/tri-an-store/' },
    { id: 'complex', name: 'Tri Ân Complex', text: 'Định hướng khu phức hợp chăm sóc người cao tuổi: chăm sóc sức khỏe, vật lý trị liệu, nghỉ dưỡng và dịch vụ đi kèm.', path: '/tri-an-complex/' }
  ],
  care: {
    title: 'Tri Ân Care: an tâm và kịp thời',
    points: [
      { title: 'Hồ sơ y tế cá nhân hóa', text: 'Thông tin cá nhân, bệnh lý và thói quen hằng ngày ở một nơi.' },
      { title: 'Đồng bộ chỉ số từ thiết bị', text: 'Huyết áp, nhịp tim, SpO2… từ thiết bị đeo về ứng dụng.' },
      { title: 'Gia đình và cộng đồng', text: 'Nhóm gia đình, hội người cao tuổi cùng thế hệ, bác sĩ gia đình.' },
      { title: 'Trợ lý ảo AI', text: 'Tâm sự, sẻ chia và thấu hiểu người cao tuổi.' }
    ],
    sos: [
      { level: 'Cấp 1', when: 'Chỉ số thay đổi nhẹ', who: 'Báo cho gia đình' },
      { level: 'Cấp 2', when: 'Chỉ số đáng lo ngại', who: 'Báo cho hàng xóm' },
      { level: 'Cấp 3', when: 'Tình trạng nguy hiểm', who: 'Báo cho bệnh viện' }
    ],
    shot: A + 's-care-sos.webp'
  },
  watch: {
    title: 'GS206: một chiếc đồng hồ, ba lớp an tâm',
    points: ['Gọi 4G độc lập: lắp Nano SIM là nghe gọi được, không cần mang điện thoại.', 'Đo huyết áp bằng túi khí ôm cổ tay.', 'Con cháu xem chỉ số của cha mẹ qua ứng dụng, dù ở xa.'],
    note: 'Theo tài liệu thiết bị, GS206 không phải thiết bị y tế; các chỉ số chỉ mang tính tham khảo, không dùng để chẩn đoán hay điều trị.',
    shot: A + 's-gs-family.webp'
  },
  /** 9 trang của website TRI ÂN */
  pages: [
    { label: 'Trang chủ', path: '/' },
    { label: 'Giới thiệu', path: '/gioi-thieu/' },
    { label: 'Tri Ân Care', path: '/tri-an-care/' },
    { label: 'Đồng hồ GS206', path: '/dong-ho-gs206/' },
    { label: 'Tri Ân Store', path: '/tri-an-store/' },
    { label: 'Tri Ân Complex', path: '/tri-an-complex/' },
    { label: 'Mô hình kinh doanh', path: '/mo-hinh-kinh-doanh/' },
    { label: 'Nhà đầu tư', path: '/nha-dau-tu/' },
    { label: 'Liên hệ', path: '/lien-he/' }
  ],
  shots: [
    { src: A + 'd-gioi-thieu.webp', alt: 'Trang Giới thiệu website TRI ÂN', caption: 'Giới thiệu' },
    { src: A + 'd-tri-an-care.webp', alt: 'Trang Tri Ân Care', caption: 'Tri Ân Care' },
    { src: A + 's-care-family.webp', alt: 'Khu kết nối gia đình và cộng đồng', caption: 'Gia đình & cộng đồng' },
    { src: A + 'd-dong-ho-gs206.webp', alt: 'Trang đồng hồ GS206', caption: 'Đồng hồ GS206' }
  ],
  phones: [
    { src: A + 'm-home.webp', alt: 'Trang chủ TRI ÂN trên điện thoại' },
    { src: A + 'm-tri-an-care.webp', alt: 'Trang Tri Ân Care trên điện thoại' },
    { src: A + 'm-dong-ho-gs206.webp', alt: 'Trang GS206 trên điện thoại' }
  ],
  /** Phần DANAVA thực hiện */
  built: [
    { title: 'Từ tài liệu đến 9 trang web', text: 'Pitch deck 26 trang và tài liệu GS206 12 trang được sắp thành 9 trang, mỗi trang trả lời một câu hỏi của người đọc.' },
    { title: 'Kể chuyện từ nỗi lo', text: 'Mở bằng câu hỏi của người con ở xa, rồi tới giải pháp, hệ sinh thái và lộ trình.' },
    { title: 'Ấm áp, dễ đọc', text: 'Màu hồng – đỏ từ logo ngôi sao trái tim, chữ Be Vietnam Pro, ưu tiên điện thoại.' },
    { title: 'Nhẹ, dễ vận hành', text: 'PHP thuần, không cần database; sửa hotline, menu, chân trang ở một file cấu hình.' }
  ],
  disclaimer: 'DANAVA thiết kế và lập trình website TRI ÂN. Ứng dụng Tri Ân Care, đồng hồ GS206, Tri Ân Store, Tri Ân Complex cùng thông tin, số liệu và hình ảnh sản phẩm thuộc TRI ÂN và đối tác. DANAVA không cung cấp dịch vụ y tế.'
};
