import { Playfair_Display } from 'next/font/google';

/*
 * Điểm nhấn serif nghiêng tương phản cao của trang /webinar/ (dòng thứ hai tiêu đề, chữ nhấn trong tiêu đề mục).
 * Playfair Display có subset tiếng Việt. next/font tải lúc build và tự phục vụ; chỉ nạp ở trang webinar. Biến CSS --font-wbx-serif.
 */
export const webinarSerif = Playfair_Display({
  subsets: ['vietnamese', 'latin'],
  weight: ['400', '500'],
  style: ['italic'],
  display: 'swap',
  variable: '--font-wbx-serif',
  preload: false
});
