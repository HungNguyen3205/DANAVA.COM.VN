# Bàn giao vận hành — danava.com.vn

Tài liệu dành cho chủ website và người tiếp quản kỹ thuật. Mô tả trạng thái đang chạy tại thời điểm bàn giao (18/11/2026), cách cập nhật, sao lưu và xử lý sự cố.

> Tài liệu **không** chứa mật khẩu. Mật khẩu admin và MySQL được giao riêng; giá trị thật chỉ nằm trong biến môi trường của cPanel.

---

## 1. Hệ thống đang chạy

| Thành phần | Hiện trạng |
|---|---|
| Website | Next.js 16.4.6, chạy dạng Node.js app (Passenger) trên cPanel |
| Tên miền | `https://danava.com.vn` → thư mục `~/danava.com.vn` |
| Node.js | 22 (môi trường `~/nodevenv/danava.com.vn/22`) |
| Database | MySQL/MariaDB `khoaluan_danava`, user `khoaluan_danava` |
| Ảnh upload từ admin | `/home/khoaluan/danava-data/media` |
| Mã nguồn | GitHub `HungNguyen3205/DANAVA.COM.VN`, nhánh `main` |
| Bản build chạy trên server | Nhánh `deploy` (do GitHub Actions tự tạo) |
| Trang quản trị | `https://danava.com.vn/admin/` (chỉ cần mật khẩu) |

WordPress cũ đã gỡ hoàn toàn. Website mới không đọc/ghi bất kỳ dữ liệu WordPress nào. Bản sao lưu WordPress cuối cùng là file `khoaluan_danava.sql` (lưu ngoài server).

### Nội dung đã chuyển từ web cũ
- 30 bài blog (mục **Bản tin** `/kien-thuc/`), giữ nguyên đường dẫn bài, ngày đăng, chuyên mục, tiêu đề mục và danh sách.
- 133 ảnh bài viết, tự lưu trong `public/assets/blog/` (WebP). Một ảnh trong bài *“Giá đất nền ở đâu tăng mạnh nhất?”* không còn trên nguồn gốc nên không khôi phục được.
- Các URL cũ của WordPress tự chuyển hướng (301/308) sang URL mới — xem `lib/legacy-redirects.ts`.

---

## 2. Vì sao không build trên server

Server cPanel dùng thư viện hệ thống cũ (glibc < 2.29) nên **không chạy được trình biên dịch của Next.js**. Vì vậy:

```
Đẩy code lên main ──► GitHub Actions: test + build trên Linux ──► nhánh deploy ──► server kéo về và chạy
```

Workflow: `.github/workflows/deploy.yml`. Nếu test lỗi, bản build **không** được đẩy lên — website đang chạy không bị ảnh hưởng.

---

## 3. Cập nhật website

1. Sửa code, chạy kiểm tra trên máy: `npm run check && npm test`.
2. Commit và `git push origin main`.
3. (Không bắt buộc) theo dõi tab **Actions** trên GitHub; `deploy.sh` cũng tự chờ.
4. Trên terminal cPanel:

```bash
cd ~/danava.com.vn && bash deploy.sh
```

`deploy.sh` tự chờ GitHub build xong bản mới nhất (tối đa 10 phút), kéo bản build về, khởi động lại app và kiểm tra các trang chính qua tên miền thật. Nếu có trang lỗi, script in log và lệnh quay lại bản trước. Không muốn chờ: `WAIT=0 bash deploy.sh`.

**Quay lại bản trước** nếu bản mới lỗi: nhánh `deploy` bị ghi đè mỗi lần build nên GitHub chỉ giữ bản mới nhất, nhưng server vẫn nhớ các bản đã từng triển khai:

```bash
cd ~/danava.com.vn && git reflog -10
# chọn mã của bản cũ (ví dụ f8a77a8) rồi:
git reset --hard f8a77a8 && touch tmp/restart.txt
```

---

## 4. Quản lý nội dung (không cần code)

Đăng nhập `https://danava.com.vn/admin/`:
- **Bài viết / Bản tin**: thêm, sửa, ẩn bài. Nội dung bài hỗ trợ:
  - `## Tiêu đề mục` và `### Tiêu đề phụ` (tự tạo mục lục),
  - dòng bắt đầu bằng `- ` thành danh sách,
  - `![mô tả ảnh](/assets/uploads/ten-anh.webp)` để chèn ảnh (các ảnh liền nhau tự xếp thành lưới).
- **Ảnh**: upload trong admin, lưu ở `danava-data/media`, dùng qua đường dẫn `/assets/uploads/...`.
- **Khách hàng liên hệ**: danh sách form liên hệ, phân công và ghi chú.
- **Thống kê**: lượt xem, nguồn truy cập (không lưu IP).
- **Ảnh doanh nghiệp**: lưới ảnh trên trang chủ (tải ảnh, đổi thứ tự, chú thích).
- **Kênh liên hệ & MXH**: Hotline, Zalo, Messenger, mạng xã hội ở chân trang (trống = ẩn; Zalo và Messenger có thể tự lấy theo Hotline/Fanpage).
- **Tuyển dụng**: vị trí đang tuyển (tự ẩn sau hạn nộp) và chữ trên trang `/tuyen-dung/`. Hồ sơ ứng viên nằm chung mục Khách hàng: tìm "Ứng tuyển".
- **Trợ lý ANNA**: lời chào, câu gợi ý, nguồn dữ liệu, trạng thái kết nối AI.
- **Bảng giá & báo giá**: một nguồn giá cho trang Hello DANAVA, Báo giá nhanh và ANNA. Giá không tự đồng bộ từ hello.danava.vn.

Nội dung chỉnh trong admin được lưu vào MySQL (bảng `content`) và **không** bị ghi đè khi cập nhật code.

---

## 5. Biến môi trường (cPanel → Setup Node.js App)

| Biến | Giá trị / ý nghĩa |
|---|---|
| `SITE_URL` | `https://danava.com.vn` |
| `DANAVA_DATA_DIR` | `/home/khoaluan/danava-data` — nơi lưu ảnh upload |
| `DANAVA_DB_HOST` | `localhost` |
| `DANAVA_DB_NAME` | `khoaluan_danava` |
| `DANAVA_DB_USER` | `khoaluan_danava` |
| `DANAVA_DB_PASSWORD` | mật khẩu MySQL (giao riêng) |
| `DANAVA_ADMIN_PASSWORD_HASH` | mã băm mật khẩu admin (không phải mật khẩu) |
| `ANTHROPIC_API_KEY` | khóa API cho trợ lý ANNA (giao riêng; chỉ ở máy chủ). Thiếu thì ANNA báo chưa sẵn sàng |
| `DANAVA_AI_MODEL` | tùy chọn, mặc định `claude-opus-5-5`. Đổi model phải hỏi thử lại vì chỉ nhận model hỗ trợ `effort` |
| `DANAVA_AI_DAILY_LIMIT` | tùy chọn, số câu hỏi ANNA tối đa mỗi ngày cho cả website, mặc định 500 |
| `DANAVA_SMTP_HOST` | máy chủ gửi email của hộp thư tên miền, ví dụ `mail.danava.com.vn` (cPanel → *Email Accounts* → *Connect Devices* → *Outgoing Server*) |
| `DANAVA_SMTP_PORT` | `465` (SSL). Dùng `587` nếu hosting yêu cầu STARTTLS |
| `DANAVA_SMTP_USER` | địa chỉ hộp thư gửi, ví dụ `cskh@danava.com.vn` |
| `DANAVA_SMTP_PASS` | mật khẩu hộp thư gửi (giao riêng; chỉ ở máy chủ) |
| `DANAVA_SMTP_FROM` | tùy chọn, tên hiển thị, ví dụ `DANAVA Solutions <cskh@danava.com.vn>` |
| `DANAVA_SMTP_REPLY_TO` | tùy chọn, khách bấm *Trả lời* thì thư về địa chỉ này |
| `DANAVA_REMIND_BCC` | tùy chọn, gửi kèm bản sao ẩn email nhắc gia hạn cho nhân viên theo dõi |
| `DANAVA_CRON_SECRET` | khoá ngẫu nhiên ≥ 24 ký tự cho cron nhắc gia hạn và đăng bài hẹn giờ (xem bên dưới) |
| `DANAVA_AUDIT_KEY` | tùy chọn, khoá ngẫu nhiên ≥ 24 ký tự cho máy chạy Lighthouse (xem [KIEM-TRA-BAI-VIET.md](KIEM-TRA-BAI-VIET.md)) |
| `DANAVA_MAIL_KEY` | khoá ngẫu nhiên ≥ 16 ký tự để mã hoá mật khẩu ứng dụng của các hộp thư Gmail lưu trong CRM. Đặt một lần, **không đổi** (đổi khoá thì phải nhập lại mật khẩu ứng dụng của từng hộp thư) |

Sau khi sửa biến: bấm **SAVE** rồi **RESTART**.

**Nhắc gia hạn qua email (CRM)**: tạo hộp thư tên miền trong cPanel → *Email Accounts* (ví dụ `cskh@danava.com.vn`), điền các biến `DANAVA_SMTP_*` ở trên rồi RESTART. Vào Quản trị → Khách hàng → Hồ sơ khách hàng → **Nhắc gia hạn** → *Gửi thử* tới email của bạn để kiểm tra. Hệ thống gửi cho khách trước ngày hết hạn 30, 7 và 1 ngày, mỗi mốc một lần.

**Nhiều hộp thư Gmail (mỗi đơn vị / nhà xe một hộp thư)**: đặt biến `DANAVA_MAIL_KEY` rồi RESTART. Quản trị viên vào **Nhắc gia hạn → Hộp thư gửi → Thêm hộp thư**: nhập tên đơn vị, địa chỉ Gmail, hotline và *Mật khẩu ứng dụng* (Gmail → bật Xác minh 2 bước → https://myaccount.google.com/apppasswords → 16 chữ cái). Trong hồ sơ từng khách, chọn *Gửi email nhắc gia hạn từ* hộp thư của đơn vị: email sẽ ký tên, hotline và email liên hệ của đơn vị đó. Khách chưa chọn → gửi từ hộp thư đánh dấu *Mặc định*, không có thì dùng hộp thư cPanel (`DANAVA_SMTP_*`). Gmail miễn phí nhưng giới hạn khoảng 500 email/ngày mỗi hộp thư; nếu hosting chặn cổng 465 thì *Gửi thử* sẽ báo không kết nối được.
Để gửi đúng giờ mỗi sáng, thêm cPanel → *Cron Jobs*, thời gian `0 8 * * *` (8 giờ sáng theo giờ máy chủ), lệnh:

```bash
curl -s -H "x-cron-key: <DANAVA_CRON_SECRET>" https://danava.com.vn/api/cron/crm-remind/ >/dev/null 2>&1
```

Chưa cài cron thì hệ thống vẫn tự gửi vào lần đầu có người mở trang quản trị sau 8 giờ sáng mỗi ngày.

**Đăng bài hẹn giờ**: cùng khoá `DANAVA_CRON_SECRET`, thêm một Cron Job nữa, thời gian `*/5 * * * *`:

```bash
curl -s -H "x-cron-key: <DANAVA_CRON_SECRET>" https://danava.com.vn/api/cron/publish-posts/ >/dev/null 2>&1
```

Nút **Hẹn giờ** trong trình soạn bài chỉ hiện khi cron này đã gọi tới trong 20 phút gần nhất. Giờ hẹn luôn là giờ Việt Nam. Hướng dẫn viết bài: [BLOG-2026-12.md](BLOG-2026-12.md).

**Webinar — email tự động**: dùng chung hộp thư gửi với Nhắc gia hạn (hộp thư Gmail *Mặc định* trong CRM, không có thì `DANAVA_SMTP_*`). Bật ở Quản trị → Khách hàng → Webinar & Workshop → **Cài đặt** → *Tự động gửi email*, bấm *Gửi thử* để kiểm tra. Hệ thống gửi: xác nhận ngay khi đăng ký, nhắc trước 24 giờ, nhắc trước 1 giờ (kèm link Google Meet nếu đã nhập ở tab Lịch buổi), cảm ơn người *Đã tham dự* và gửi video cho người *Không tham dự*; mỗi loại một lần, lỗi thì thử lại tối đa 3 lần. Để nhắc đúng giờ, thêm Cron Job `*/10 * * * *`:

```bash
curl -s -H "x-cron-key: <DANAVA_CRON_SECRET>" https://danava.com.vn/api/cron/webinar-mail/ >/dev/null 2>&1
```

Chưa cài cron thì tiến trình web vẫn tự kiểm tra mỗi 5 phút khi đang chạy. Zalo OA / ZNS **chưa kết nối**. Hướng dẫn bật và vận hành webinar: [WEBINAR.md](WEBINAR.md).

**Đổi mật khẩu admin**: trên máy có mã nguồn, chạy `npm run admin:password`, gõ mật khẩu mới (≥ 12 ký tự), bấm Enter rồi bấm `Ctrl+D` (Windows: `Ctrl+Z` rồi Enter). Chép chuỗi in ra vào `DANAVA_ADMIN_PASSWORD_HASH`, rồi RESTART.

**Đổi mật khẩu MySQL**: cPanel → *MySQL Databases* → *Current Users* → `khoaluan_danava` → *Change Password*; sau đó cập nhật `DANAVA_DB_PASSWORD` và RESTART.

---

## 6. Database

Website tự tạo các bảng khi chạy lần đầu (CRM khách hàng nằm ở bảng `crm_customers`, hộp thư gửi ở bảng `crm_mailboxes`), và tự nhập nội dung mặc định nếu bảng `content` trống:

| Bảng | Nội dung |
|---|---|
| `content` | Toàn bộ nội dung web (bài viết, dự án, dịch vụ, đội ngũ…) dạng JSON, có số revision |
| `leads` | Form liên hệ của khách hàng |
| `sessions`, `attempts` | Phiên đăng nhập admin, giới hạn số lần đăng nhập sai |
| `visits` | Thống kê truy cập (tự xóa sau 90 ngày) |
| `post_work`, `post_versions`, `post_schedule`, `post_audits` | Bản tự lưu, phiên bản, lịch đăng và kết quả kiểm tra của từng bài viết |

Chạy trên máy cá nhân không cần MySQL: bỏ trống `DANAVA_DB_HOST` thì web dùng SQLite trong thư mục `.data/`.

---

## 7. Sao lưu

Cần sao lưu định kỳ **hai** thứ:
1. **Database `khoaluan_danava`** — cPanel → *Backup* → *Download a MySQL Database Backup*, hoặc phpMyAdmin → *Export*.
2. **Thư mục `/home/khoaluan/danava-data`** — ảnh upload từ admin (cPanel → *File Manager* → nén và tải về).

Mã nguồn đã nằm trên GitHub nên không cần sao lưu riêng.

---

## 8. Xử lý sự cố

Xem log lỗi của website:

```bash
tail -50 ~/danava.com.vn/stderr.log
```

| Triệu chứng / lỗi trong log | Nguyên nhân | Cách xử lý |
|---|---|---|
| Trang báo lỗi 500, log có `ER_DBACCESS_DENIED_ERROR` (1044) | User MySQL chưa được gán quyền vào database, hoặc database đã bị xóa | cPanel → *MySQL Databases* → *Add User To Database* → ALL PRIVILEGES; rồi RESTART |
| Log có `ER_ACCESS_DENIED_ERROR` (1045) | Sai mật khẩu MySQL | Sửa `DANAVA_DB_PASSWORD`, RESTART |
| Không đăng nhập được admin, báo *chưa cấu hình* | Thiếu `DANAVA_ADMIN_PASSWORD_HASH` | Thêm biến (mục 5), RESTART |
| Đăng nhập sai quá 10 lần | Bị khóa 15 phút | Chờ 15 phút |
| Web không đổi sau khi cập nhật | Chưa khởi động lại | `touch ~/danava.com.vn/tmp/restart.txt` hoặc bấm RESTART |
| GitHub Actions báo ✖ | Test hoặc build lỗi; bản cũ vẫn chạy | Mở tab Actions xem bước lỗi, sửa rồi push lại |
| `git fetch origin deploy` báo *couldn't find remote ref* | Chưa có bản build thành công nào | Kiểm tra GitHub Actions |

### Điểm cần lưu ý
- **Khối CMS mới không được thêm vào `blocks`**: bản build cũ từ chối khóa lạ và lỗi 500 khi quay lại bản trước. Các bản `755cd6b`..`4700737` cũng từ chối khóa lạ trong `extras`, nên khối mới dùng trường cấp cao nhất riêng (như `careers`) khi còn có thể quay lại các bản đó.
- **ANNA** có giới hạn theo khách (8 câu/phút, 80 câu/ngày) và theo website. Giới hạn theo khách cần proxy chuyển đúng `X-Forwarded-For`. Nếu chữ không hiện dần mà ra một lượt, kiểm tra proxy có đang giữ bộ đệm phản hồi `/api/anna/`.
- Log `[anna] blocked an answer…` nghĩa là AI đưa ra con số không có trong dữ liệu và đã bị chặn trước khi tới khách.
- **Upload ảnh trong admin chưa được kiểm thử trên server.** Thư viện xử lý ảnh (`sharp`) có thể không chạy trên hệ điều hành cũ của hosting. Nếu upload báo *Không thể xử lý ảnh*, kiểm tra `stderr.log`; toàn bộ phần còn lại của web không bị ảnh hưởng.
- Không chạy `npm install` / `npm run build` trên server — sẽ lỗi do glibc (xem mục 2).
- Không xóa phần `# DO NOT REMOVE. CLOUDLINUX PASSENGER CONFIGURATION` trong `~/danava.com.vn/.htaccess`.

---

## 9. Phát triển trên máy cá nhân

```bash
npm install
npm run dev        # http://localhost:3000, dữ liệu SQLite trong .data/
npm run check      # kiểm tra kiểu TypeScript
npm test           # 62 bài test
```

Các file chính:
- `lib/database.ts` — lớp lưu trữ MySQL/SQLite.
- `lib/legacy-catalog.ts` — 30 bài blog nhập từ WordPress.
- `components/site/ArticleView.tsx` — hiển thị bài viết.
- `scripts/sync-blog.mjs` — đồng bộ lại bài blog từ code vào database (chỉ cập nhật bài chưa bị sửa trong admin).
