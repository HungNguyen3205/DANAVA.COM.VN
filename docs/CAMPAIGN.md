# DANAVA CAMPAIGN PLATFORM — Phase 1: Audit & kế hoạch

Ngày audit: 23/12/2026. Tài liệu này là kết quả Phase 1 của "MASTER PROMPT – DANAVA CAMPAIGN PLATFORM & BUSINESS INTELLIGENCE".
Mục đích: ghi rõ cái gì **đã có** để tái sử dụng, cái gì **phải xây mới**, và các quyết định cần chốt trước khi code.

---

## 1. Những gì repo đã có (tái sử dụng, không làm lại)

| Nhu cầu trong prompt | Đã có trong repo | Ghi chú |
|---|---|---|
| Framework, đăng nhập, phân quyền phía server | Next.js 16 App Router, `lib/auth.ts` (`requirePermission`), `lib/permissions.ts` | Vai trò: Super Admin, Quản trị, Biên tập, Cộng tác viên, Kinh doanh, Nhân viên. Quyền: content.*, leads.*, reports.read, media.*, system.manage. |
| Database + migration an toàn | `lib/database.ts` (MySQL trên cPanel, SQLite khi chạy máy), mảng `MIGRATIONS` (đang tới số 18) | Thêm bảng mới bằng migration nối tiếp, không đụng bảng cũ. |
| Trình dựng landing trực quan | `/lp/{slug}/` + `components/admin/LandingEditor.tsx` + `lib/page-blocks.ts` + `components/site/LandingBlocks.tsx` | Đã có: cây khối kéo thả, ẩn/hiện, nhân bản, xoá, thư viện khối, xem trước thật desktop/tablet/mobile, bảng thuộc tính (nội dung + hiển thị), kiểm tra hợp lệ phía server. 11 loại khối: hero, text, features, imageText, image, gallery, product, pricing, faq, cta, form. |
| Draft / Published / lịch sử phiên bản | Bản nháp toàn site + nút Xuất bản; `HISTORY_KEYS` có `landings` (khôi phục phiên bản) | Landing hiện lưu chung trong dữ liệu site → sửa nháp không ảnh hưởng trang đang chạy. |
| Web Builder đa website | `lib/builder/*`, `components/builder/*` (workspace, theme, template, form, lead) | Dùng cho web làm cho khách; không dùng làm Campaign để tránh trộn dữ liệu khách với dữ liệu DANAVA. Tham khảo cách làm theme/template. |
| Webinar Manager | `/webinar/`, `/webinar/[slug]/`, cảm ơn, admin `Khách hàng → Webinar & Workshop` (tổng quan, người đăng ký, lịch buổi, nội dung, cài đặt), email tự động, cron, CSV | Đã có: lịch Thứ Bảy/Chủ nhật 20:30–21:15, suất còn lại từ DB, kiểm tra sức chứa bằng transaction, chống trùng, honeypot, UTM, đẩy vào CRM, sự kiện GA4/Pixel không chứa thông tin cá nhân. **Không làm lại** — Campaign dùng chung bảng buổi + đăng ký. |
| CRM | `Khách hàng mới` (bảng cột), `Hồ sơ khách hàng` (hợp đồng, giá trị, đã thu, hoá đơn), `Yêu cầu tư vấn`, `Danh bạ`, `Nguồn khách` | Bước CRM: Mới → Đã liên hệ → Hẹn demo → Dùng thử → Đã chốt (+ Không thành). Hợp đồng có trạng thái `signed/ended`, giá trị, số đã thu. **Không tạo CRM thứ hai.** |
| Email | Hộp thư Gmail/SMTP dùng chung (`crm-mailbox-db`), log + retry + chống gửi trùng (webinar_messages) | Zalo OA **chưa kết nối** → không làm giả kênh Zalo. |
| Thư viện media | `Tài nguyên → Thư viện ảnh` (tải lên, xoá EXIF, nén WebP, crop `ImageCrop.tsx`, `MediaPicker`) | Dùng lại cho Campaign. |
| Đo lường | `components/site/track.ts` (GA4 + Pixel), thống kê truy cập nội bộ, `Nguồn truy cập` | Đếm lượt xem campaign bằng hệ thống truy cập sẵn có. |
| Ảnh thật | Ảnh diễn giả Lê Tấn Thành (team-seed / media library), ảnh giao diện DANAVA Studio (`/assets/studio/*`), đối tác + nhận xét đã xác minh | Chỉ dùng ảnh và số liệu đã có nguồn. |

## 2. Phải xây mới

1. **Campaign** (bảng `campaigns` + `campaign_revisions`): tên, slug, danh mục, người phụ trách, ngày bắt đầu/kết thúc, trạng thái (nháp, đã lên lịch, đang chạy, tạm dừng, lưu trữ), webinar liên kết, theme riêng, SEO riêng. Bản nháp và bản xuất bản tách cột (`draft_json` / `published_json`) → sửa nháp không đổi trang đang chạy quảng cáo. Mỗi lần xuất bản lưu một revision để khôi phục.
2. **Khối campaign mới** (mở rộng `lib/page-blocks.ts`, cùng trình chỉnh sửa): Audience Cards, Pain Points, Before & After, Agenda, Speaker, Benefits/Gift, Growth Journey (công khai), Logo Partners, Testimonials/Case study (chỉ dữ liệu đã xác minh), Schedule (suất từ DB), Registration Form (gắn webinar), Countdown, Video, Spacer/Divider, Footer. Thêm nhóm thuộc tính Responsive (ẩn theo thiết bị), Animation (none/fade/slide/scale + thời lượng, độ trễ; tôn trọng `prefers-reduced-motion`), Advanced (anchor, sự kiện theo dõi, lịch hiển thị). Chỉ thuộc tính có kiểm soát, không HTML/JS tuỳ ý.
3. **Theme theo campaign**: màu chính/phụ/nhấn/nền/chữ, font tiêu đề/nội dung (danh sách font đã nạp), kiểu nút, bo góc, độ rộng khung, khoảng cách section. Áp dụng bằng biến CSS trong phạm vi trang campaign, **không đổi theme website chính**. Lưu theme thành mẫu.
4. **Template Library**: 10 mẫu (Webinar, Workshop, Product Launch, DANAVA Studio, Digital Marketing, Website & Landing Page, Setup Gym, AI & Automation, Event Registration, Lead Generation) — nhân bản thành campaign mới.
5. **Conversion Funnel** (`campaign_funnels`): 6 tầng như prompt, sửa được tên, mô tả, màu, icon, độ rộng, ẩn/hiện, thứ tự, nguồn dữ liệu + ánh xạ trạng thái. Hai chế độ:
   - *Plan*: lấy số từ KPI Simulator.
   - *Actual*: đếm từ dữ liệu thật — lượt xem trang campaign (tầng 1, chỉ lượt xem website; số tiếp cận quảng cáo Facebook không có trong hệ thống → "chưa có dữ liệu"), đăng ký webinar (tầng 2), có mặt (tầng 3), CRM bước Dùng thử (tầng 4), CRM Đã liên hệ/Hẹn demo/báo giá (tầng 5), hợp đồng đã ký (tầng 6). Đếm **người đã từng đi qua** tầng (mỗi người một lần), tách với **số đang ở** tầng đó.
6. **KPI Simulator** (`campaign_kpi_plans`, `campaign_kpi_scenarios`): 7 thanh trượt + ô số đồng bộ hai chiều, tính ngay. Công thức qua **bộ tính toán an toàn** tự viết (chỉ + − × ÷, ngoặc, min/max/round, biến đã khai báo; không `eval`), kiểm tra tham chiếu vòng. Kịch bản thận trọng / cơ sở / tăng trưởng / tuỳ chỉnh; so sánh; xuất CSV (mở bằng Excel) và bản in PDF. Số mặc định phải ra đúng: 160 lead, 112 tham dự, 56 dùng thử, 14 hợp đồng, 140.000.000đ, CPL 62.500đ, ~714.286đ/khách, 8,75%, 14 lần. Luôn ghi "giả định lập kế hoạch", không gọi là doanh thu/lợi nhuận.
7. **Business Planner + Plan vs Actual**: KPI bên trái, Funnel bên phải, bảng kế hoạch – thực tế – chênh lệch – % hoàn thành + biểu đồ xu hướng. Chưa có dữ liệu → trạng thái trống, không bịa số.
8. **Dashboard Campaign**: chiến dịch đang chạy, lượt xem, lead, tham dự, dùng thử, ký hợp đồng, giá trị hợp đồng, đã thu (từ CRM), chi phí marketing (bảng `campaign_costs` nhập tay), tỷ lệ chuyển đổi; lọc theo thời gian, chiến dịch, nhân viên.
9. **Automation bổ sung** (dựa trên email tự động của Webinar): nhắc trước 10 phút, mời dùng thử, chăm sóc ngày 7, nhắc trước khi hết 14 ngày dùng thử (cần ngày bắt đầu dùng thử trong CRM). Chỉ gửi qua kênh đã cấu hình; Zalo OA hiện "chưa kết nối".

## 3. Đường dẫn (đã điều chỉnh theo kiến trúc thực tế)

Public:
- `/campaign/` — danh sách chiến dịch đang chạy (chỉ khi có).
- `/campaign/[slug]/` — trang campaign (bản đã xuất bản).
- `/campaign/[slug]/cam-on/` — trang cảm ơn (giữ thống nhất tiếng Việt như `/webinar/.../cam-on/`).
- `/webinar/`, `/webinar/[slug]/` — **giữ nguyên**, không tạo trùng. Campaign có khối Đăng ký gắn vào một webinar → dùng chung buổi, suất, đăng ký, email.
- Xem trước bản nháp: `/campaign/[slug]/?preview=<mã ký>` — cần đăng nhập admin hoặc mã ký có hạn, `noindex`.

Admin (theo kiểu `?tab=` đang dùng trong admin, không tách nhiều trang rời):
- Nhóm menu mới **DANAVA CAMPAIGN**: Tổng quan · Chiến dịch (danh sách → mở trình dựng / đăng ký / funnel / KPI / số liệu của từng chiến dịch) · Mẫu chiến dịch · Funnel · KPI & Business Planner · Plan vs Actual · Cài đặt.
- *Webinar & Workshop*, *Khách hàng mới* (CRM), *Email tự động* giữ chỗ cũ, có lối tắt từ nhóm Campaign — không nhân đôi màn hình.

## 4. Phân quyền (map vào vai trò đang có)

| Prompt | Vai trò hiện có | Quyền |
|---|---|---|
| Super Admin | Super Admin / Quản trị | Toàn quyền |
| Marketing Manager | Biên tập (+ reports.read) | Tạo, sửa, xuất bản campaign; KPI; số liệu |
| Content Editor | Cộng tác viên | Sửa nội dung, lưu nháp, xem trước; không xuất bản |
| Sales | Kinh doanh | Xem/cập nhật lead; xem funnel thực tế |
| Analyst | Nhân viên có reports.read | Xem báo cáo, KPI |

Funnel nội bộ và KPI Simulator mặc định **chỉ admin**. Máy tính công khai (nếu bật) là cấu hình riêng, chỉ dùng giả định đã duyệt, không gửi dữ liệu nội bộ ra trình duyệt khách.

## 5. Thứ tự triển khai đề xuất

| Phase | Nội dung | Kết quả kiểm tra được |
|---|---|---|
| 2 | Bảng `campaigns` + revision, API admin, renderer `/campaign/[slug]/`, theme theo campaign, preview có bảo vệ | Tạo campaign trống, xuất bản, xem trên web |
| 3 | Khối campaign mới + trang **From Operation to Growth** (dựng bằng khối, không hardcode) gắn webinar DANAVA Studio | Trang đẹp desktop/mobile, đăng ký thật vào webinar |
| 4 | Trình dựng: thêm Responsive/Animation/Advanced, theme editor, undo/redo, template library | Sửa toàn bộ nội dung, màu, font, layout không cần code |
| 5 | Webinar: tích hợp form cấu hình được (trường bắt buộc/tuỳ chọn/ẩn), nguồn campaign trên đăng ký | Đăng ký ghi đúng campaign + UTM |
| 6 | Funnel + Funnel Editor (Actual mode từ dữ liệu thật) | 6 tầng, sửa từng tầng |
| 7 | KPI Simulator + bộ công thức an toàn + kịch bản | Số mặc định đúng như prompt (có test) |
| 8 | Business Planner, Plan vs Actual, xuất CSV/PDF | KPI ↔ Funnel đồng bộ tức thì |
| 9 | Dashboard, chi phí marketing, automation bổ sung, sự kiện tracking | Số liệu thật, log gửi |
| 10 | SEO (meta, OG, canonical, sitemap, Event schema), test e2e, tài liệu go-live | Build/test sạch, hướng dẫn rollback |

Mỗi phase: `tsc`, `npm test`, `npm run build`, chụp màn hình desktop + mobile, commit + push lên `main` (GitHub Actions build nhánh deploy; cập nhật cPanel do anh/chị chạy lệnh).

## 6. Giới hạn đã biết (nói trước, không làm giả)

- **Số tiếp cận quảng cáo** (Facebook Ads reach, CTR, chi phí ads) không có trong hệ thống: nhập tay theo kỳ, hoặc để "chưa có dữ liệu".
- **Zalo OA** chưa kết nối: kênh Zalo hiện trạng thái chưa cấu hình, không gửi.
- **Doanh thu thực thu** lấy từ "đã thu" trong hợp đồng CRM; lợi nhuận chỉ tính khi đã nhập chi phí.
- **Video testimonial / case study** chỉ hiện khi có dữ liệu đã xác minh trong *Nhận xét khách hàng* / *Dự án*.
- **"Trợ lý AI" trong tính năng DANAVA Studio**: ANNA hiện là trợ lý website, chưa xác nhận là tính năng trong Studio → chưa đưa vào.
- **Kéo thả từ thư viện vào trang**: dùng nút thêm + kéo đổi thứ tự trong cây khối (như trình dựng hiện có); kéo trực tiếp trên khung xem trước làm ở Phase 4 nếu còn cần.
