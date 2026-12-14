/**
 * Landing giới thiệu website RedWell trên danava.com.vn (/giai-phap/redwell/), trỏ về https://redwelltherapy.com/en.
 *
 * Nội dung trung thực: chỉ dịch / tóm tắt những gì website RedWell đang trình bày (đọc ngày 14/12/2026).
 * KHÔNG ghi DANAVA làm website RedWell, KHÔNG hiện giá (giá có thể đổi — xem trên website RedWell),
 * không chép số liệu, chứng nhận hay đánh giá của khách. Ảnh là ảnh chụp màn hình website RedWell (đã cắt phần giá).
 * Đổi địa chỉ: sửa REDWELL_URL (một chỗ duy nhất).
 */
export const REDWELL_URL = 'https://redwelltherapy.com/en';
export const REDWELL_HOST = 'redwelltherapy.com';
export const redwellLink = (path = '') => REDWELL_URL + path;

const A = '/assets/redwell/';

export const REDWELL = {
  hero: {
    kicker: 'Phục hồi · Làn da · Sống khỏe',
    title: 'Sức khỏe của bạn',
    accent: 'bắt đầu từ đây',
    lead: 'RedWell là thương hiệu công nghệ chăm sóc sức khỏe chuyên về liệu pháp ánh sáng đỏ và cận hồng ngoại, dành cho gia đình, phòng tập, phòng khám và khách sạn.',
    shot: A + 'd-home.webp'
  },
  /** "The Redwell® Method" — bốn trụ cột theo website RedWell */
  method: [
    { id: 'move', name: 'Vận động', en: 'Move', text: 'Tăng sức mạnh, sự linh hoạt và vận động tốt hơn.' },
    { id: 'recover', name: 'Phục hồi', en: 'Recover', text: 'Phục hồi nhanh hơn sau tập luyện và nhịp sống hằng ngày.' },
    { id: 'radiate', name: 'Rạng rỡ', en: 'Radiate', text: 'Hỗ trợ collagen, làn da mịn và vẻ rạng rỡ tự nhiên.' },
    { id: 'sleep', name: 'Giấc ngủ', en: 'Sleep', text: 'Ngủ ngon hơn và thức dậy sảng khoái.' }
  ],
  /** Dòng sản phẩm — mô tả theo trang chủ RedWell, không ghi giá */
  panels: [
    { name: 'Glow', group: 'Gia đình', lead: 'Hỗ trợ tập trung cho các vùng cơ thể chính', fit: 'Lưng, hông, gối và chân' },
    { name: 'GlowPro', group: 'Gia đình', lead: 'Công suất chuyên nghiệp cho phục hồi nghiêm túc', fit: 'Vận động viên, studio và vùng rộng' },
    { name: 'GlowPro Plus', group: 'Chuyên nghiệp', lead: 'Vùng chiếu rộng hơn cho buổi trị liệu chuyên sâu', fit: 'Chuyên viên và phòng trị liệu' },
    { name: 'GlowPro Max', group: 'Chuyên nghiệp', lead: 'Trải nghiệm toàn thân cho không gian cao cấp', fit: 'Resort, phòng gym và phòng phục hồi' }
  ],
  extras: [
    { id: 'smartglow', name: 'SmartGlow', group: 'Làm đẹp', text: 'Ánh sáng đỏ cho mặt và cổ, hỗ trợ collagen, tăng vẻ rạng rỡ và nâng tầm thói quen chăm sóc da mỗi ngày.', tags: 'Mặt + cổ · Rạng rỡ · Mỗi ngày', shot: A + 's-smartglow.webp' },
    { id: 'pulsemini', name: 'PulseMini', group: 'Du lịch', text: 'Ánh sáng đỏ nhỏ gọn, hỗ trợ đúng vùng cần, đi cùng bạn mọi nơi: từ túi tập gym tới hành lý xách tay.', tags: '12 LED · Pin 4 giờ · Hộp đựng', shot: A + 's-pulsemini.webp' }
  ],
  spaces: [
    { id: 'home', name: 'Gia đình', text: 'Tấm đèn đặt tại nhà cho thói quen chăm sóc mỗi ngày.' },
    { id: 'studio', name: 'Studio & phòng tập', text: 'Hỗ trợ phục hồi cho người tập và vận động viên.' },
    { id: 'clinic', name: 'Phòng khám & spa', text: 'Dòng chuyên nghiệp cho chuyên viên và phòng trị liệu.' },
    { id: 'hotel', name: 'Khách sạn & resort', text: 'Trải nghiệm toàn thân cho không gian nghỉ dưỡng cao cấp.' }
  ],
  /** Các trang của website RedWell (đường dẫn tương đối với REDWELL_URL) */
  pages: [
    { label: 'Trang chủ', path: '' },
    { label: 'Về RedWell', path: '/pages/about-us' },
    { label: 'Tiêu chuẩn & chứng nhận', path: '/pages/certifications' },
    { label: 'Liên hệ', path: '/pages/contact-us' }
  ],
  /** Điểm nổi bật của website — điều người xem thấy được trên chính website */
  site: [
    { title: 'Sang trọng, tối giản', text: 'Tông đỏ – đen, tiêu đề chữ lớn, ảnh toàn khung như một tạp chí sức khỏe.' },
    { title: 'Hai ngôn ngữ', text: 'Chuyển nhanh giữa English và Tiếng Việt ngay trên đầu trang.' },
    { title: 'Chọn máy theo không gian', text: 'Bốn tấm đèn chia theo nhóm Gia đình và Chuyên nghiệp, có nút so sánh tất cả.' },
    { title: 'Mua sắm trực tuyến', text: 'Xem chi tiết từng sản phẩm, giá niêm yết và đặt mua ngay trên website.' }
  ],
  shots: [
    { src: A + 's-method.webp', alt: 'Phần "Four ways to feel the difference" trên website RedWell', caption: 'Phương pháp RedWell', w: 1440, h: 860 },
    { src: A + 's-panels.webp', alt: 'Phần "A panel for every space" trên website RedWell', caption: 'Bốn tấm đèn', w: 1440, h: 680 },
    { src: A + 'd-about.webp', alt: 'Trang About trên website RedWell', caption: 'Về RedWell', w: 1440, h: 860 }
  ],
  phones: [
    { src: A + 'm-home.webp', alt: 'Trang chủ RedWell trên điện thoại' },
    { src: A + 'm-method.webp', alt: 'Phương pháp RedWell trên điện thoại' },
    { src: A + 'm-about.webp', alt: 'Trang About RedWell trên điện thoại' }
  ],
  disclaimer: 'Trang giới thiệu website RedWell (redwelltherapy.com). Sản phẩm, thông tin, giá và hình ảnh thuộc Redwell Therapy; Redwell® là nhãn hiệu đã đăng ký của Redwell Therapy. Ảnh chụp màn hình website RedWell ngày 14/12/2026. Thông tin chỉ để tham khảo, không thay thế tư vấn y tế.'
};
