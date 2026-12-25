/**
 * Chữ cố định của trang /webinar/ (tiêu đề mục, nút, nhãn, form đăng ký…): sửa được trong admin → Chỉnh sửa website → Webinar
 * (chỉnh trực tiếp, lưu ở SiteData.texts['webinar.<khóa>']) và dịch EN/JA như mọi chữ txt.* khác (lib/i18n-seed, Dịch tự động).
 * Nội dung của chính chương trình (tiêu đề, mô tả, lịch, diễn giả, FAQ…) vẫn sửa ở Quản trị → Webinar & Workshop.
 * Giá trị: [chữ mặc định tiếng Việt, tên vùng hiển thị trong trình chỉnh]. *chữ* = phần nhấn mạnh; xuống dòng = ngắt dòng trong tiêu đề.
 * {n}, {left}, {total}… là chỗ điền số, bản dịch phải giữ nguyên.
 */
import type { SiteData } from './content';
import { txt } from './site-text';

export const WEBINAR_TEXT = {
  'hero.register': ['Đăng ký tham gia', 'Nút đăng ký (đầu trang)'],
  'hero.explore': ['Khám phá nội dung', 'Nút xem nội dung'],
  'hero.default-title': ['Webinar DANAVA Solutions', 'Tiêu đề khi chưa có webinar'],
  'share.label': ['Chia sẻ', 'Chia sẻ: nhãn'],
  'share.copy': ['Sao chép link', 'Chia sẻ: nút sao chép'],
  'share.copied': ['Đã chép link', 'Chia sẻ: đã sao chép'],
  'share.more': ['Chia sẻ qua…', 'Chia sẻ: nút chia sẻ của điện thoại (Zalo, Messenger…)'],
  'logos.title': ['Đồng hành với *hơn 100* thương hiệu', 'Dòng chữ cạnh dải logo'],

  'next.month': ['Tháng {month} · {year}', 'Tháng · năm của buổi gần nhất'],
  'next.no-date': ['Lịch sẽ được cập nhật', 'Khi chưa có lịch'],
  'next.time': ['Thời gian', 'Nhãn: thời gian'],
  'next.vn-time': ['(giờ VN)', 'Ghi chú giờ Việt Nam'],
  'next.format': ['Hình thức', 'Nhãn: hình thức'],
  'next.topic': ['Chủ đề', 'Nhãn: chủ đề'],
  'next.duration': ['Thời lượng', 'Nhãn: thời lượng'],
  'next.minutes': ['{n} phút', 'Thời lượng (phút)'],
  'next.tbd': ['Sẽ được cập nhật', 'Thông tin chưa có'],
  'next.starts-in': ['Buổi gần nhất bắt đầu sau', 'Tiêu đề đếm ngược'],
  'next.schedule': ['Lịch chương trình', 'Tiêu đề khi chưa có lịch'],
  'next.schedule-tbd': ['Lịch webinar sẽ được cập nhật', 'Thông báo chưa có lịch'],
  'next.seats': ['Còn {left}/{total} suất', 'Số suất còn lại'],
  'next.full': ['Đủ suất · nhận danh sách chờ', 'Khi hết suất'],
  'next.hold': ['Giữ chỗ', 'Nút giữ chỗ'],
  'count.days': ['ngày', 'Đếm ngược: ngày'],
  'count.hours': ['giờ', 'Đếm ngược: giờ'],
  'count.minutes': ['phút', 'Đếm ngược: phút'],
  'count.seconds': ['giây', 'Đếm ngược: giây'],
  'count.live': ['Buổi webinar đang diễn ra', 'Đếm ngược: đang diễn ra'],
  'count.ended': ['Buổi này đã kết thúc. Chọn buổi tiếp theo trong form đăng ký.', 'Đếm ngược: đã kết thúc'],

  'overview.kicker': ['Tổng quan', 'Tổng quan: dòng chữ nhỏ'],
  'overview.title': ['Hiểu đúng bài toán.\n*Chọn đúng cách làm.*', 'Tổng quan: tiêu đề'],
  'overview.lead': ['Công nghệ chỉ tạo ra giá trị khi được đặt đúng vào nhu cầu thực tế. Webinar DANAVA kết nối góc nhìn chiến lược với cách triển khai cụ thể, giúp doanh nghiệp xây dựng hướng đi phù hợp với nguồn lực của mình.', 'Tổng quan: đoạn dẫn'],
  'overview.focus-1': ['Nhìn rõ bài toán của doanh nghiệp.', 'Tổng quan: ý 1'],
  'overview.focus-2': ['Tiếp cận giải pháp có thể ứng dụng.', 'Tổng quan: ý 2'],
  'overview.focus-3': ['Xây dựng bước triển khai tiếp theo.', 'Tổng quan: ý 3'],
  'overview.audience': ['Phù hợp với', 'Tổng quan: nhãn đối tượng'],

  'values.kicker': ['Giá trị nhận được', 'Giá trị: dòng chữ nhỏ'],
  'values.title': ['Kiến thức thực tiễn.\n*Ứng dụng vào công việc.*', 'Giá trị: tiêu đề'],

  'agenda.kicker': ['Nội dung chương trình', 'Nội dung: dòng chữ nhỏ'],
  'agenda.title': ['Từng phần,\n*rõ mục tiêu.*', 'Nội dung: tiêu đề'],
  'agenda.total': ['Tổng thời lượng {n} phút', 'Nội dung: tổng thời lượng'],
  'agenda.range': ['{from}–{to} phút', 'Nội dung: mốc phút'],
  'agenda.empty': ['Nội dung chương trình sẽ được cập nhật.', 'Nội dung: khi chưa có'],

  'team.kicker': ['Đội ngũ', 'Đội ngũ: dòng chữ nhỏ'],
  'team.title': ['Gặp gỡ *người đồng hành.*', 'Đội ngũ: tiêu đề'],
  'team.badge': ['Diễn giả chính', 'Đội ngũ: nhãn diễn giả'],
  'team.profile': ['Xem hồ sơ', 'Đội ngũ: liên kết hồ sơ'],
  'team.soon': ['Sắp giới thiệu', 'Đội ngũ: ô sắp giới thiệu'],
  'team.guest': ['Người hỗ trợ', 'Đội ngũ: tên ô người hỗ trợ'],
  'team.guest-note': ['Đội ngũ DANAVA · giới thiệu trong buổi webinar', 'Đội ngũ: mô tả người hỗ trợ'],
  'team.empty': ['Thông tin diễn giả sẽ được cập nhật.', 'Đội ngũ: khi chưa có'],

  'video.kicker': ['Video', 'Video: dòng chữ nhỏ'],
  'video.title': ['Giới thiệu về *DANAVA Studio*', 'Video: tiêu đề'],
  'video.play': ['Xem video', 'Video: nút xem'],
  'video.close': ['Đóng', 'Video: nút đóng'],
  'video.prev': ['Video trước', 'Video: nút trước'],
  'video.next': ['Video sau', 'Video: nút sau'],
  'video.open-on': ['Mở trên', 'Video: mở trên nền tảng'],
  'video.more': ['Xem thêm video', 'Video: xem thêm'],

  'reg.kicker': ['Đăng ký', 'Đăng ký: dòng chữ nhỏ'],
  'reg.title': ['Sẵn sàng cho *bước tiến tiếp theo?*', 'Đăng ký: tiêu đề'],
  'reg.lead': ['Để lại thông tin để DANAVA cập nhật lịch chương trình và hướng dẫn tham gia.', 'Đăng ký: đoạn dẫn'],
  'reg.step-1': ['Chọn buổi', 'Đăng ký: bước 1'],
  'reg.step-2': ['Điền 3 thông tin', 'Đăng ký: bước 2'],
  'reg.step-3': ['Nhận email hướng dẫn', 'Đăng ký: bước 3'],
  'reg.program': ['Chương trình', 'Đăng ký: nhãn chương trình'],
  'reg.free': ['Miễn phí', 'Đăng ký: nhãn miễn phí'],
  'reg.cost': ['Chi phí', 'Đăng ký: nhãn chi phí'],
  'reg.submit': ['Gửi đăng ký ↗', 'Đăng ký: nút gửi'],
  'reg.empty': ['Lịch webinar sẽ được cập nhật. Bạn có thể để lại liên hệ để DANAVA báo khi có lịch mới.', 'Đăng ký: khi chưa có webinar'],

  'form.pick': ['Chọn buổi webinar', 'Form: chọn buổi'],
  'form.no-session': ['Chưa có buổi đang mở. Vui lòng quay lại sau hoặc liên hệ hotline DANAVA.', 'Form: chưa có buổi'],
  'form.month-short': ['Th{month}', 'Form: tháng viết tắt'],
  'form.closed': ['Đóng', 'Form: buổi đã đóng'],
  'form.waitlist': ['Danh sách chờ', 'Form: buổi hết suất'],
  'form.left': ['Còn {n} suất', 'Form: số suất còn'],
  'form.more-sessions': ['Xem thêm {n} buổi khác', 'Form: xem thêm buổi'],
  'form.you': ['Thông tin của bạn', 'Form: bước thông tin'],
  'form.name': ['Họ và tên', 'Form: họ tên'],
  'form.phone': ['Số điện thoại / Zalo', 'Form: số điện thoại'],
  'form.email': ['Email', 'Form: email'],
  'form.extra': ['Thêm doanh nghiệp, câu hỏi…', 'Form: phần thêm'],
  'form.optional': ['(không bắt buộc)', 'Form: không bắt buộc'],
  'form.company': ['Doanh nghiệp / đơn vị', 'Form: doanh nghiệp'],
  'form.interest': ['Nội dung quan tâm', 'Form: nội dung quan tâm'],
  'form.interest-pick': ['— Chọn nội dung —', 'Form: chọn nội dung'],
  'form.question': ['Câu hỏi muốn gửi trước', 'Form: câu hỏi'],
  'form.question-hint': ['Tình huống bạn muốn được trao đổi trong buổi webinar', 'Form: gợi ý câu hỏi'],
  'form.consent-a': ['Đồng ý', 'Form: đồng ý (trước liên kết)'],
  'form.consent-link': ['chính sách bảo mật', 'Form: liên kết chính sách'],
  'form.consent-b': ['để DANAVA xác nhận và gửi hướng dẫn tham gia.', 'Form: đồng ý (sau liên kết)'],
  'form.marketing': ['Nhận thông tin các webinar tiếp theo của DANAVA (không bắt buộc).', 'Form: nhận tin'],
  'form.err-name': ['Nhập họ và tên', 'Form lỗi: họ tên'],
  'form.err-phone': ['Số điện thoại / Zalo 10 số', 'Form lỗi: số điện thoại'],
  'form.err-email-need': ['Nhập email để nhận hướng dẫn tham gia', 'Form lỗi: thiếu email'],
  'form.err-email': ['Email chưa đúng', 'Form lỗi: email sai'],
  'form.err-session': ['Chọn một buổi còn mở', 'Form lỗi: chưa chọn buổi'],
  'form.err-consent': ['Cần đồng ý để DANAVA xác nhận đăng ký', 'Form lỗi: chưa đồng ý'],
  'form.err-send': ['Chưa gửi được. Vui lòng thử lại.', 'Form lỗi: gửi không được'],
  'form.err-net': ['Mất kết nối. Kiểm tra mạng rồi bấm gửi lại.', 'Form lỗi: mất mạng'],
  'form.updated': ['Danh sách buổi đã được cập nhật.', 'Form: danh sách buổi đã cập nhật'],
  'form.sending': ['Đang gửi…', 'Form: đang gửi'],
  'form.join-waitlist': ['Đăng ký danh sách chờ', 'Form: nút danh sách chờ'],
  'form.safe': ['Không cần tạo tài khoản · thông tin chỉ dùng cho chương trình webinar', 'Form: dòng an tâm'],

  'others.kicker': ['Chương trình khác', 'Chương trình khác: dòng chữ nhỏ'],
  'others.title': ['Các buổi *webinar khác.*', 'Chương trình khác: tiêu đề'],

  'faq.kicker': ['Câu hỏi thường gặp', 'Hỏi đáp: dòng chữ nhỏ'],
  'faq.title': ['Bạn còn *băn khoăn?*', 'Hỏi đáp: tiêu đề'],

  'contact.kicker': ['Liên hệ', 'Liên hệ: dòng chữ nhỏ'],
  'contact.title': ['Kết nối *cùng DANAVA.*', 'Liên hệ: tiêu đề'],
  'contact.lead': ['Cần đổi lịch, hỏi thêm về chương trình hoặc muốn trao đổi riêng, hãy liên hệ đội ngũ DANAVA.', 'Liên hệ: đoạn dẫn'],
  'contact.hotline': ['Hotline', 'Liên hệ: nhãn hotline'],
  'contact.email': ['Email', 'Liên hệ: nhãn email'],
  'contact.zalo': ['Zalo', 'Liên hệ: nhãn Zalo'],
  'contact.zalo-text': ['Nhắn Zalo DANAVA', 'Liên hệ: chữ Zalo'],
  'contact.address': ['Địa chỉ', 'Liên hệ: nhãn địa chỉ'],
  'contact.form': ['Biểu mẫu', 'Liên hệ: nhãn biểu mẫu'],
  'contact.form-text': ['Gửi yêu cầu tư vấn', 'Liên hệ: chữ biểu mẫu'],

  'final.title': ['Cùng bạn *phát triển.*', 'Kêu gọi cuối trang: tiêu đề'],
  'final.lead': ['Kết nối kiến thức, công nghệ và hành động cùng DANAVA Solutions.', 'Kêu gọi cuối trang: đoạn dẫn'],
  'final.register': ['Đăng ký tham gia', 'Kêu gọi cuối trang: nút'],
  'float.title': ['Đặt chỗ ngay', 'Nút nổi: chữ chính'],
  'float.next': ['{weekday} {day}/{month} · còn {left} suất', 'Nút nổi: buổi gần nhất'],
  'float.waitlist': ['{weekday} {day}/{month} · nhận danh sách chờ', 'Nút nổi: buổi gần nhất đã đủ suất'],
  'float.none': ['Để lại thông tin, nhận lịch mới', 'Nút nổi: khi chưa có lịch'],
  'final.anna-kicker': ['Hỏi ANNA · Trợ lý AI DANAVA', 'Kêu gọi cuối trang: nhãn ANNA'],
  'final.anna-lead': ['Còn băn khoăn về chương trình? Hỏi ANNA để được giải đáp ngay, hoặc đăng ký giữ chỗ.', 'Kêu gọi cuối trang: câu dẫn khi có ANNA'],
  'final.anna-placeholder': ['Bạn muốn hỏi gì về webinar?', 'Kêu gọi cuối trang: gợi ý ô hỏi ANNA'],
  'final.anna-input': ['Câu hỏi cho ANNA', 'Kêu gọi cuối trang: nhãn ô hỏi ANNA'],
  'final.anna-ask': ['Hỏi ANNA', 'Kêu gọi cuối trang: nút hỏi ANNA'],
  'final.anna-chip-1': ['Webinar này phù hợp với ai?', 'Kêu gọi cuối trang: câu hỏi gợi ý 1'],
  'final.anna-chip-2': ['Tham gia webinar có mất phí không?', 'Kêu gọi cuối trang: câu hỏi gợi ý 2'],
  'final.anna-chip-3': ['Tôi muốn được tư vấn riêng cho doanh nghiệp', 'Kêu gọi cuối trang: câu hỏi gợi ý 3'],

  'weekday.0': ['Chủ nhật', 'Thứ: Chủ nhật'],
  'weekday.1': ['Thứ Hai', 'Thứ: Thứ Hai'],
  'weekday.2': ['Thứ Ba', 'Thứ: Thứ Ba'],
  'weekday.3': ['Thứ Tư', 'Thứ: Thứ Tư'],
  'weekday.4': ['Thứ Năm', 'Thứ: Thứ Năm'],
  'weekday.5': ['Thứ Sáu', 'Thứ: Thứ Sáu'],
  'weekday.6': ['Thứ Bảy', 'Thứ: Thứ Bảy']
} as const satisfies Record<string, readonly [string, string]>;

export type WebinarTextKey = keyof typeof WEBINAR_TEXT;

/** Chữ đang hiển thị của một khóa (bản sửa trong admin → bản dịch theo ngôn ngữ → mặc định). */
export function webinarText(data: Pick<SiteData, 'texts' | 'localeView'> | null | undefined, key: WebinarTextKey): string {
  return txt(data, `webinar.${key}`, WEBINAR_TEXT[key][0]);
}

/** Điền {tên} trong chữ: fill('Còn {left}/{total} suất', { left: 3, total: 20 }) */
export function fill(s: string, vars: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Chữ của form đăng ký (component chạy trên trình duyệt nhận sẵn từ máy chủ). */
export type WebinarFormText = Record<Extract<WebinarTextKey, `form.${string}` | `weekday.${string}`>, string>;
export function webinarFormText(data: Pick<SiteData, 'texts' | 'localeView'>): WebinarFormText {
  const out = {} as Record<string, string>;
  for (const k of Object.keys(WEBINAR_TEXT) as WebinarTextKey[]) if (k.startsWith('form.') || k.startsWith('weekday.')) out[k] = webinarText(data, k);
  return out as WebinarFormText;
}
