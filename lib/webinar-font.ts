import { Playfair_Display, Roboto } from 'next/font/google';

/*
 * Điểm nhấn serif nghiêng tương phản cao (trang /thu-vien/). Playfair Display có subset tiếng Việt.
 * next/font tải lúc build và tự phục vụ; chỉ nạp ở trang dùng nó. Biến CSS --font-wbx-serif.
 */
export const webinarSerif = Playfair_Display({
  subsets: ['vietnamese', 'latin'],
  weight: ['400', '500'],
  style: ['italic'],
  display: 'swap',
  variable: '--font-wbx-serif',
  preload: false
});

/* Font toàn trang /webinar/: Roboto (biến thiên độ đậm 100–900, có nghiêng), subset tiếng Việt. Biến CSS --font-wbx-sans. */
export const webinarSans = Roboto({
  subsets: ['vietnamese', 'latin'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-wbx-sans'
});
