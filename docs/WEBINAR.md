# DANAVA WEBINAR & WORKSHOP — hướng dẫn vận hành và bật chính thức

Phân hệ **đã bật** từ bản cập nhật 23/12/2026 (email tự động vẫn tắt). Muốn tạm ẩn: tab *Cài đặt* → tắt **Bật phân hệ Webinar**. Khi tắt, khách không thấy menu, trang `/webinar/` trả 404 và trang không có trong sitemap; người đăng nhập quản trị vẫn xem trước được.

## 1. Trước khi bật (làm một lần)

1. **Cập nhật cPanel** (Terminal):
   ```bash
   cd ~/danava.com.vn && git fetch origin deploy && git reset --hard origin/deploy && touch tmp/restart.txt
   ```
   Database tự chạy migration 16–18 (chỉ thêm bảng / cột `webinar_*`, không sửa dữ liệu cũ).
2. **Kiểm tra nội dung**: vào Quản trị → Khách hàng → **Webinar & Workshop** → tab *Nội dung webinar* → *Sửa* webinar DANAVA Studio. Đọc lại tiêu đề, diễn giả, lịch định kỳ, câu hỏi thường gặp. Chỉ giữ những tính năng đã có trên sản phẩm.
3. **Lịch buổi**: tab *Lịch buổi*. Kiểm tra các buổi sắp tới, sức chứa và nhập **link Google Meet** cho từng buổi (link này chỉ gửi trong email nhắc, không hiện trên website).
4. **Email tự động** (tùy chọn nhưng nên làm):
   - Cần một hộp thư gửi: hộp thư Gmail *Mặc định* trong Hồ sơ khách hàng → Nhắc gia hạn → Hộp thư gửi, hoặc các biến `DANAVA_SMTP_*` (xem [BAN-GIAO.md](BAN-GIAO.md)).
   - Tab *Cài đặt* → *Gửi thử* tới email của bạn, kiểm tra cả thư mục Spam.
   - Bật **Tự động gửi email cho người đăng ký**.
   - Thêm Cron Job `*/10 * * * *`:
     ```bash
     curl -s -H "x-cron-key: <DANAVA_CRON_SECRET>" https://danava.com.vn/api/cron/webinar-mail/ >/dev/null 2>&1
     ```
5. **GA4**: sau khi bật và có lượt đăng ký đầu tiên, vào GA4 → *Admin* → *Events*, đánh dấu `webinar_register` là **Key event** (chuyển đổi).

## 2. Bật

Tab *Cài đặt* → bật **Bật phân hệ Webinar**. Muốn trang chủ bật popup mời đăng ký thì bật thêm **Popup webinar trên trang chủ** (hiện sau ~4 giây hoặc khi cuộn 30% trang; khách đóng thì 3 ngày sau mới hiện lại, đã bấm đăng ký thì không hiện lại cho buổi đó). Website cập nhật trong khoảng 15 giây.

Sau khi bật, tự kiểm tra:
- [ ] Mục *Webinar & Workshop* trong menu *Về chúng tôi → Hoạt động* (máy tính và điện thoại), trỏ về trang /webinar/.
- [ ] `/webinar/` là trang hồ sơ Lê Tấn Thành (giới thiệu, lĩnh vực, dự án, hoạt động) kèm form đăng ký webinar chính ở `#dang-ky`. Webinar chính = webinar *nổi bật* còn mở đăng ký (không có thì webinar còn mở bất kỳ); các webinar khác hiện ở cuối trang, lọc được theo nhóm và chủ đề.
- [ ] `/webinar/danava-studio/` (trang của webinar chính) tự chuyển về `/webinar/#dang-ky`. Đăng ký bằng số điện thoại của bạn, nhận mã `WB-…`, trang cảm ơn hiện đúng buổi.
- [ ] Người vừa đăng ký có trong tab *Người đăng ký* và trong *Khách hàng mới* (CRM).
- [ ] Nếu đã bật email: nhật ký của người đăng ký có dòng "Đã gửi email xác nhận đăng ký".
- [ ] Google Search Console → *Sitemaps* → gửi lại `https://danava.com.vn/sitemap.xml`. Rich Results Test (mục Event) chỉ áp dụng cho trang chi tiết của các webinar *không phải* webinar chính.

## 3. Vận hành mỗi buổi

| Khi nào | Việc | Ở đâu |
|---|---|---|
| Trước buổi 1–2 ngày | Nhập link Google Meet, gọi / nhắn Zalo xác nhận, chuyển trạng thái *Đã xác nhận* | *Lịch buổi*, *Người đăng ký* |
| Buổi đủ suất | Tăng sức chứa hoặc chuyển người *Danh sách chờ* sang buổi sau (hệ thống kiểm tra còn suất) | *Lịch buổi*, chi tiết người đăng ký |
| Sau buổi | Điểm danh *Đã tham dự* / *Không tham dự*. Trạng thái điểm danh được ghi vào nhật ký chăm sóc của khách trong CRM | *Người đăng ký* → dạng *Theo trạng thái* |
| Sau buổi | Dán link video xem lại và tài liệu. Email cảm ơn và email gửi người vắng mặt tự gửi sau buổi 30 phút (nếu đã bật email) | *Nội dung webinar* → *Sau buổi* |
| Hằng tuần | Xem tỷ lệ tham dự, chuyển đổi, doanh thu, nguồn (UTM); xuất CSV khi cần | *Tổng quan*, *Người đăng ký* → *Xuất CSV* |

Muốn huỷ một buổi: đổi trạng thái buổi sang *Đã huỷ*. Buổi biến khỏi form, người đã đăng ký vẫn được giữ để bạn liên hệ dời buổi; hệ thống không gửi nhắc lịch cho buổi đã huỷ.

## 4. Đo lường (GA4 / Meta Pixel đang có)

`webinar_view`, `webinar_cta_click` (kèm vị trí nút), `webinar_form_start`, `webinar_session_select`, `webinar_register` (+ `generate_lead` / Pixel *Lead*), `webinar_register_error` (kèm lý do: hết suất, trùng…), `webinar_add_calendar` (google / ics). Không sự kiện nào chứa tên, số điện thoại hay email. Link đăng ký nên gắn UTM, ví dụ `https://danava.com.vn/webinar/?utm_source=facebook&utm_campaign=webinar-t1#dang-ky`. Nguồn và chiến dịch hiện ở tab *Tổng quan* và trong CSV.

## 5. Chưa có / cần quyết định

- **Zalo OA / ZNS**: chưa kết nối. Cần tài khoản Zalo OA đã xác thực và mẫu tin được Zalo duyệt.
- Phân quyền: *Biên tập* sửa nội dung, *Kinh doanh* xem / cập nhật người đăng ký và lịch buổi, *Xuất bản* bật / tắt phân hệ và xoá webinar.
