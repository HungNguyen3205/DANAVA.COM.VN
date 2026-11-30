/**
 * Cơ sở đang vận hành bằng DANAVA Studio, giới thiệu như "dự án triển khai" trên trang Dự án (components/site/ProjectsPages.tsx).
 * Chỉ nêu việc dùng phần mềm và mảng quản lý — không công bố số hội viên / doanh thu của khách hàng.
 * Chữ sửa được trong trình chỉnh trang (khóa projects.studio.<id>.*), ảnh bìa và logo lấy từ trang cơ sở trên danava.vn.
 */
export type StudioDeployment = { id: string; client: string; title: string; text: string; image: string; logo: string };

export const STUDIO_DEPLOYMENTS: StudioDeployment[] = [
  {
    id: 'kien-gym', client: 'Kiến Gym', title: 'Vận hành chuỗi 3 phòng tập bằng DANAVA Studio',
    text: 'Quản lý hội viên, gói tập và check-in cho 3 cơ sở Âu Cơ, Lê Văn Hiến và Hoà Xuân (Đà Nẵng) trên cùng một nền tảng.',
    image: '/assets/partners/covers/kien-gym-au-co.webp', logo: '/assets/partners/kien-gym.webp'
  },
  {
    id: 'nui-do', client: 'Núi Đỏ Wellness', title: 'Không gian wellness vận hành trên DANAVA Studio',
    text: 'Quản lý khách hàng, gói dịch vụ và lịch hẹn cho không gian chăm sóc sức khoẻ – thư giãn tại Đà Nẵng.',
    image: '/assets/partners/covers/nui-do.webp', logo: '/assets/partners/places/nui-do.webp'
  },
  {
    id: 'oneness-retreat', client: 'Oneness Retreat', title: 'Spa & retreat quản lý khách bằng DANAVA Studio',
    text: 'Quản lý khách, gói trải nghiệm xông – thư giãn và lịch đặt chỗ cho không gian retreat tại Đà Nẵng.',
    image: '/assets/partners/covers/oneness-retreats.webp', logo: '/assets/partners/places/oneness-retreats.webp'
  },
  {
    id: 'bung-healing', client: 'BỤNG Healing', title: 'Lớp Breathwork & khoá đào tạo trên DANAVA Studio',
    text: 'Quản lý học viên, lịch lớp Breathwork & Hara Voice và khoá đào tạo huấn luyện viên tại TP. Hồ Chí Minh.',
    image: '/assets/partners/covers/bung-healing.webp', logo: '/assets/partners/bung-healing.webp'
  }
];
