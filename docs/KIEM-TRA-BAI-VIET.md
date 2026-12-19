# Kiểm tra kỹ thuật bài đã đăng: Lighthouse và SEOnaut

Dành cho người cài đặt. Cả hai công cụ chạy **ngoài** hosting cPanel. Không cài thì viết, lưu và đăng bài vẫn bình thường; tab SEO ghi rõ là chưa kiểm tra.

## 1. Lighthouse qua máy kiểm tra

Máy kiểm tra là một máy tính văn phòng hoặc VPS có Node.js ≥ 22.19 và Chrome hoặc Edge.

1. Tạo khóa ngẫu nhiên: `node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"`.
2. cPanel → *Setup Node.js App* → thêm biến `DANAVA_AUDIT_KEY` với khóa đó → **SAVE** → **RESTART**.
3. Trên máy kiểm tra, trong thư mục mã nguồn, chạy:

   ```powershell
   $env:AUDIT_SITE = 'https://danava.com.vn'
   $env:DANAVA_AUDIT_KEY = '<khóa ở bước 1>'
   node scripts/audit-worker.mjs
   ```

   Máy hỏi việc mỗi 30 giây. Thêm `--once` để làm hết việc đang chờ rồi thoát, dùng cho Task Scheduler.
4. Quản trị → Bài viết → mở bài đang công khai → tab **SEO** → **Chạy Lighthouse**. Một bài mất khoảng 1 phút.

| Trạng thái | Nghĩa |
|---|---|
| Đang chờ | Chưa máy nào nhận. Nếu máy kiểm tra không hỏi việc trong 10 phút, trang quản trị báo máy chưa hoạt động |
| Đang chạy | Máy đã nhận việc |
| Hoàn tất | Có báo cáo thật, đúng địa chỉ của bài |
| Lỗi | Kèm lý do. Quá 15 phút không có kết quả cũng thành Lỗi |

Giới hạn an toàn: trình duyệt của người quản trị chỉ gửi mã bài, máy chủ tự ghép địa chỉ. Máy kiểm tra chỉ mở địa chỉ thuộc `AUDIT_SITE`. Bản staging có `SITE_URL` trỏ về website chính thì đặt thêm `DANAVA_AUDIT_ORIGIN=https://<địa chỉ staging>` trên máy chủ staging.

Chạy tay rồi nhập báo cáo, không cần khóa:

```bash
npx lighthouse@13.9.1 https://danava.com.vn/blogs/<bài>/ --output=json --output-path=bao-cao.json --locale=vi --chrome-flags="--headless=new"
```

Sau đó bấm **Nhập báo cáo** trong tab SEO.

Điểm hiệu suất dao động giữa các lần chạy, vì phụ thuộc máy và mạng. So sánh trước và sau thì chạy ít nhất 3 lần trên cùng một máy và lấy số giữa.

## 2. SEOnaut

SEOnaut quét toàn website. Nó là một ứng dụng web riêng, đăng nhập bằng cookie và **không có REST API hay lệnh dòng lệnh**, nên website nhận kết quả bằng tệp CSV do SEOnaut xuất.

Cần một máy có Docker:

```bash
git clone https://github.com/StJudeWasHere/seonaut.git && cd seonaut
git checkout a67387fe63a291be2ba49dd02399f20e453eb8b5
docker compose up -d --build
```

1. Mở `http://localhost:9000`, tạo tài khoản, thêm dự án `https://danava.com.vn`, chạy quét.
2. Vào trang **Export**, tải danh sách vấn đề (cột `URL, Issue Type, Priority`) và danh sách trang (17 cột, bắt đầu bằng `Status Code, URL`).
3. Trong tab SEO của một bài bất kỳ bấm **Nhập báo cáo**, chọn từng tệp. Kết quả tự về đúng các bài có trong tệp.

Mật khẩu cơ sở dữ liệu trong `docker-compose.yml` của SEOnaut là mật khẩu mẫu. Chỉ chạy trong máy nội bộ, không mở cổng 9000 ra Internet.

CSV của SEOnaut không ghi giờ quét, nên trang quản trị ghi "Nhập lúc". Bài không có trong tệp vẫn được coi là chưa kiểm tra.

## 3. Nguồn và giấy phép

| Kho | Phiên bản đã đọc | Cách dùng |
|---|---|---|
| [Lighthouse](https://github.com/GoogleChrome/lighthouse) (Apache 2.0) | 13.9.1, commit `a6af78fa879885587475882d2edf82eee641e5dc` | Chạy bằng `npx` trên máy kiểm tra, không thêm vào `package.json` |
| [SEOnaut](https://github.com/StJudeWasHere/seonaut) (MIT) | commit `a67387fe63a291be2ba49dd02399f20e453eb8b5` | Chạy riêng; website chỉ đọc CSV |
| [Marketing Skills](https://github.com/coreyhaines31/marketingskills) (MIT, Corey Haines) | commit `90606af73c0848bc7d86e011a2e305c83961e0b3` | Viết lại thành hồ sơ và quy tắc nội dung trong `lib/post-voice.ts`, khung bài `lib/post-templates.ts`, danh sách kiểm tra `lib/post-check.ts` |
