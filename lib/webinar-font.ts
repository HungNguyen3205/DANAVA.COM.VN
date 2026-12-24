import { Lora } from 'next/font/google';

/*
 * Điểm nhấn serif nghiêng của trang /webinar/ (dòng thứ hai tiêu đề, trích dẫn). Lora có subset tiếng Việt.
 * next/font tải lúc build và tự phục vụ; chỉ nạp ở trang webinar. Biến CSS --font-wbx-serif.
 */
export const webinarSerif = Lora({
  subsets: ['vietnamese', 'latin'],
  weight: ['400', '500'],
  style: ['italic'],
  display: 'swap',
  variable: '--font-wbx-serif',
  preload: false
});
