import { legacyRedirects } from './lib/legacy-redirects';
import { LEGACY_STAFF_IDS } from './lib/team-seed';
import type { NextConfig } from 'next';

const isVercel = !!process.env.VERCEL;
const noindex = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];

const config: NextConfig = {
  ...(isVercel ? {} : { output: 'standalone' }),
  trailingSlash: true,
  // Hosting cPanel không bảo đảm chạy được sharp (glibc cũ) nên không dùng tối ưu ảnh động của Next.js.
  // Ảnh trong public/ đã được nén WebP sẵn; khung ảnh khai báo kích thước/tỉ lệ để tránh dịch chuyển bố cục.
  images: { unoptimized: true },
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/admin/:path*', headers: noindex },
      // Service worker ứng dụng quản trị: luôn lấy bản mới (components/admin/AdminApp.tsx)
      { source: '/admin-sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
      { source: '/admin.webmanifest', headers: [{ key: 'Content-Type', value: 'application/manifest+json' }] },
      { source: '/api/:path*', headers: noindex },
      { source: '/blogs/doc/:path*', headers: noindex },
      { source: '/xem-truoc-landing/:path*', headers: noindex },
      { source: '/xem-truoc-bai/:path*', headers: noindex }
    ];
  },
  async redirects() {
    // Trình duyệt luôn hỏi /favicon.ico; icon thật nằm ở app/icon.png.
    return [
      // Một tên miền duy nhất: www → danava.com.vn (cookie đăng nhập admin gắn theo tên miền, hai tên miền = phải đăng nhập lại; SEO trùng trang)
      { source: '/:path*', has: [{ type: 'host', value: 'www.danava.com.vn' }], destination: 'https://danava.com.vn/:path*', permanent: true },
      ...legacyRedirects,
      // Đường dẫn cũ /kien-thuc/ chuyển sang /blogs/ (giữ thứ hạng tìm kiếm)
      { source: '/kien-thuc', destination: '/blogs/', permanent: true },
      { source: '/kien-thuc/:path*', destination: '/blogs/:path*', permanent: true },
      { source: '/favicon.ico', destination: '/icon.png', permanent: true },
      // Trang giới thiệu đổi đường dẫn /ve-danava/ → /about/ (12/2026)
      { source: '/ve-danava', destination: '/about/', permanent: true },
      { source: '/ve-danava/:path*', destination: '/about/', permanent: true },
      // Thư viện ảnh & video đổi đường dẫn /hinh-anh-video/ → /thu-vien/ (12/2026)
      { source: '/hinh-anh-video', destination: '/thu-vien/', permanent: true },
      { source: '/hinh-anh-video/:path*', destination: '/thu-vien/', permanent: true },
      // Hồ sơ đội ngũ: mã cũ → đường dẫn theo tên (lib/team-seed.ts LEGACY_STAFF_IDS)
      ...Object.entries(LEGACY_STAFF_IDS).map(([from, to]) => ({ source: `/doi-ngu/${from}/`, destination: `/doi-ngu/${to}/`, permanent: true })),
      { source: '/kien-thuc/chu-de/digital-marketing/', destination: '/blogs/', permanent: true },
      // Bài digital marketing đã gỡ (lib/content-defaults.ts REMOVED_POST_IDS)
      ...['digital-marketing', 'tat-tan-tat-kien-thuc-chuyen-mon-ve-marketing-thoi-dai-moi', 'doi-tac-do-luong-di-dong-chon-appsflyer-adjust-kochava-hay-branch',
        'top-10-website-tai-anh-chat-luong-cao-mien-phi', 'digital-marketing-la-gi-tim-hieu-tat-ca-cac-hinh-thuc'].map(slug => ({ source: `/kien-thuc/${slug}/`, destination: '/blogs/', permanent: true }))
    ];
  }
};

export default config;
