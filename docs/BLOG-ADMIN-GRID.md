# Viết bài và chỉnh lưới trang Blogs

## Người quản trị

1. Mở `/admin/bai-viet/` → **Viết bài mới** (hoặc nút Tạo mới → Bài viết).
2. Nhập tiêu đề, nội dung, ảnh bìa, danh mục và SEO. **Lưu nháp** để viết tiếp; **Xuất bản** để đưa bài lên `/blogs/` và trang chi tiết của bài. Sau khi đăng có liên kết **Xem bài đã đăng**.
3. Trong danh sách bài chọn **Bố cục trang Blogs**. Chọn Tạp chí, Lưới đều hoặc Danh sách; số cột máy tính 2/3/4; khoảng cách; tỉ lệ khung ảnh; tóm tắt/ngày/thời gian đọc và bài tiêu điểm. Điện thoại tự về một cột.
4. Xem trước bằng cùng thành phần thẻ của trang thật. **Lưu nháp** giữ lựa chọn trên máy chủ mà chưa đổi website. **Áp dụng lên Blogs** chỉ xuất bản bố cục, giữ lại bản nháp bài viết và những khu vực khác. Quyền xuất bản giữ nguyên theo tài khoản.
5. Muốn dùng năm danh mục đã thống nhất: Bài viết → **Danh mục**, xem kế hoạch chuyển đổi rồi áp dụng và xuất bản danh mục. Không cần đổi đường dẫn bài cũ.

Đổi tỉ lệ ảnh chỉ thay khung hiển thị, không cắt file gốc. Bài tiêu điểm bị gỡ/ẩn thì website tự chọn một bài khác đang công khai. Khi có xung đột phiên bản, cấu hình mới không bị ghi đè; tải bản mới nhất trước khi lưu tiếp.

## Người triển khai

- CMS dùng tài liệu nội dung trong MySQL/SQLite; cấu hình `SiteData.blogLayout` là tùy chọn. Dữ liệu cũ không phải migrate: thiếu trường vẫn giữ giao diện tạp chí cũ.
- `GET/PUT /api/admin/blog-layout/` dùng quyền nội dung và CSRF đang có. Lưu dựa trên revision; xuất bản dùng `keepDraft` để không đăng các thay đổi khác còn ở bản nháp.
- Lưới chính và kết quả tìm kiếm dùng chung `BlogGrid`. Chữ, liên kết và bài công khai vẫn được render từ server.
- Bản mới cần được build và đưa lên hosting đang phục vụ tên miền. Chỉ dán prompt hoặc sửa source mà chưa triển khai không làm website đang chạy đổi theo.
- AI soạn bài hiện dùng `GEMINI_API_KEY` phía server; tùy chọn `DANAVA_GEMINI_MODEL`. Thêm biến trong cPanel Setup Node.js App rồi restart. Không đưa khóa vào frontend hoặc gửi khóa trong chat. Chưa có khóa vẫn viết và đăng thủ công được.
- Lighthouse/SEOnaut có hướng dẫn riêng ở `docs/KIEM-TRA-BAI-VIET.md`; chúng không phải điều kiện để đăng bài.
- Repo tự build khi push `main`, sau đó cập nhật nhánh `deploy` để cPanel kéo về. Chỉ hợp nhất vào `main` khi bản thay đổi đã được duyệt; không cần tạo database blog hay CMS thứ hai.

## Kiểm tra

```bash
npm run check
npm test
npm run build
npm run test:blog
```

`test:blog` dùng server và SQLite tạm, kiểm tra tạo nháp/đăng bài, xuất hiện ở Blogs/chi tiết/sitemap, cấu hình grid, giữ nháp khác, CSRF, xung đột revision và dữ liệu sau restart. Không gọi AI trả phí hoặc tác động database production.

Có thể chạy `npm run test:blog -- --dev` để kiểm tra cùng luồng trên dev server khi chưa build production. Lệnh này không thay thế bước build production trước khi triển khai.
