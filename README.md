<div align="center">

<img src="public/assets/danava-logo-trim.png" alt="DANAVA Solutions" width="320" />

### Cùng bạn phát triển

*Công nghệ tạo khả năng, con người tạo giá trị.*

Website chính thức của **DANAVA Solutions** — phần mềm quản lý DANAVA Studio, website, truyền thông, sự kiện<br/>và hệ sinh thái Wellness — kèm hệ quản trị nội dung tự xây dựng.

[**danava.com.vn**](https://danava.com.vn) · [Quản trị](https://danava.com.vn/admin/) · [Sổ tay kỹ thuật](docs/HANDBOOK.md) · [Triển khai](DEPLOY.md)

![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Node](https://img.shields.io/badge/Node-%E2%89%A522.5-5fa04e?logo=nodedotjs&logoColor=white)
![MySQL / SQLite](https://img.shields.io/badge/MySQL%20%2F%20SQLite-CMS-f2850e)
![i18n](https://img.shields.io/badge/VI%20%C2%B7%20EN%20%C2%B7%20JA-%C4%91a%20ng%C3%B4n%20ng%E1%BB%AF-2b4294)

</div>

---

## ✨ Điểm nổi bật

| | |
|---|---|
| 🏋️ **DANAVA Studio** | Trang sản phẩm phần mềm quản lý gym · yoga · pilates · spa · bể bơi, dải logo **100+ phòng tập** đang vận hành, gói & báo giá. |
| 👥 **Đội ngũ & danh thiếp số** | Trang Đội ngũ theo nhóm (cố vấn · lãnh đạo · chuyên viên), mỗi người một **danh thiếp 2 mặt lật 3D** với mã QR thương hiệu, lưu danh bạ (vCard), chia sẻ Facebook / Lưu PDF. |
| ✏️ **Tự quản trị toàn bộ** | Sửa chữ trực tiếp trên trang (live editor), nháp → xuất bản, lịch sử phiên bản, thư viện ảnh (tự nén WebP, xóa EXIF), phân quyền theo vai trò. Nhân viên tự sửa danh thiếp của mình. |
| 🌏 **Đa ngôn ngữ** | Tiếng Việt · English (`/en/`) · 日本語 (`/ja/`). Câu tiếng Việt đổi thì tự quay về tiếng Việt cho tới khi dịch lại — không bao giờ hiện bản dịch sai nghĩa. |
| 📈 **Đo lường riêng tư** | Lượt truy cập, **nguồn khách** (Facebook, Zalo, Google, link giới thiệu `?utm_source=`), trang vào đầu tiên, thời gian ở lại — chỉ khi khách đồng ý, không lưu IP. |
| 🤖 **Trợ lý ANNA** | Tư vấn khách theo nội dung website, chuyển sang đội DANAVA khi cần xác nhận. |
| 🔎 **SEO** | Metadata theo ngôn ngữ, sitemap, JSON-LD (Organization, Person, Breadcrumb), chuyển hướng 301 tự động khi đổi đường dẫn. |

## 🧭 Các trang chính

```
/                    Trang chủ                /doi-ngu/            Đội ngũ (+ /doi-ngu/<tên>/ danh thiếp)
/giai-phap/…         Giải pháp & DANAVA Studio /du-an/              Dự án & case study
/dich-vu/…           Dịch vụ (website, sự kiện…) /he-sinh-thai/       Hệ sinh thái DANAVA
/blogs/              Bài viết                 /lien-he/            Liên hệ & nhận tư vấn
/admin/              Quản trị (đăng nhập)     /en/… · /ja/…        Bản tiếng Anh / tiếng Nhật
```

## 🛠 Công nghệ

- **Next.js 16** (App Router, Turbopack) · **React 19** · **TypeScript** — giao diện máy chủ + client component.
- **CMS tự xây dựng**: nội dung là một tài liệu JSON có kiểm tra cấu trúc, lưu **MySQL** (production) hoặc **SQLite** (máy cá nhân).
- **sharp** xử lý ảnh · **qrcode-generator** mã QR · **lucide-react** biểu tượng · **three** cho mô hình 3D.
- Kiểm thử bằng `node --test` (không cần framework ngoài).

## 🚀 Chạy trên máy

```bash
npm ci
npm run dev:next       # http://localhost:3000 — SQLite tự tạo ở .data/
npm run admin:password # đặt mật khẩu quản trị lần đầu
```

| Lệnh | Việc |
|---|---|
| `npm run dev:next` | Chạy phát triển (tự tải lại khi sửa code) |
| `npm test` | Kiểm thử (≈250 bài) |
| `npm run check` | Kiểm tra kiểu TypeScript |
| `npm run build` | Build production (standalone) |
| `npm run local:prod` | Chạy thử bản production trên máy |
| `npm run assets:catalog` | Cập nhật danh mục ảnh sau khi thêm / đổi ảnh |

## 📦 Triển khai

```
push main ─▶ GitHub Actions (test + build) ─▶ nhánh deploy ─▶ cPanel tự kéo về & khởi động lại (cron 2 phút)
```

Server không build Next.js (glibc cũ) — chỉ chạy bản đã build. Cài đặt một lần và cách theo dõi: xem [**DEPLOY.md**](DEPLOY.md).

## 🗂 Cấu trúc thư mục

```
app/(site)/      Trang công khai + CSS theo khu vực
app/admin/       Giao diện quản trị            app/api/        API (nội dung, admin, đo lường…)
components/      site/ (trang) · admin/ (quản trị)
lib/             Dữ liệu, CMS, i18n (lib/i18n-seed/*.json), đo lường, đội ngũ, SEO
public/assets/   Ảnh (đội ngũ: assets/team, ảnh tách nền: assets/team/cut)
scripts/         Build, tách nền ảnh đội ngũ, dịch, kiểm tra
tests/           Kiểm thử                       docs/           Tài liệu bàn giao & sổ tay kỹ thuật
```

## 📚 Tài liệu

- [Sổ tay kỹ thuật](docs/HANDBOOK.md) — kiến trúc, hệ màu thương hiệu, nguyên tắc nội dung, CMS & database.
- [Triển khai](DEPLOY.md) — cPanel, tự triển khai, quay lại bản trước.
- [Bàn giao](docs/BAN-GIAO.md) · [Checklist CMS](docs/CHECKLIST-CMS-SAU-TRIEN-KHAI.md)

---

<div align="center">

**DANAVA Solutions** · 08 Đặng Vũ Hỷ, An Hải, Đà Nẵng · [danava.com.vn](https://danava.com.vn)

</div>
