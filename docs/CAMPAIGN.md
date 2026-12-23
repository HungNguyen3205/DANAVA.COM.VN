# DANAVA CAMPAIGN PLATFORM — Phase 1 (audit & kế hoạch) · Phase 2 + 3 (đã làm, xem cuối tài liệu)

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

---

# Phase 2 + 3 — ĐÃ LÀM (23/12/2026, nhánh `feature/campaign-platform`)

Phase 2 và Phase 3 xong. Cùng đợt đã làm luôn bản đầu của Funnel, KPI Simulator và Business Planner (Phase 6–8, phần lõi).

Đã đổi so với kế hoạch Phase 1 ở trên:
- **Xem trước:** dùng `?ban-nhap=1` + đăng nhập (giống `/lp/`), không dùng mã ký.
- **Trang cảm ơn:** dùng lại trang cảm ơn của webinar.
- **Chân trang:** dùng footer của website.

## Đường dẫn

**Công khai**
- `/campaign/` — danh sách chiến dịch đang chạy.
- `/campaign/<slug>/`:
  - khách chỉ thấy bản đã xuất bản khi chiến dịch đang chạy;
  - chiến dịch tạm dừng → trang báo tạm dừng, không có form, `noindex`;
  - lưu trữ / chưa tới giờ / chưa xuất bản → 404.
- `/campaign/<slug>/?ban-nhap=1` — bản nháp, chỉ người có quyền `content.read`; `noindex`, có dải "Bản xem trước", form không gửi, không gửi analytics.
- Sitemap: chỉ chiến dịch đang chạy, không `noindex`, canonical trỏ về chính nó.

**Admin**
- `/admin/chien-dich/` — danh sách: ảnh, trạng thái, số người đăng ký, có thay đổi chưa xuất bản.
- `/admin/chien-dich/?id=<id>&tab=thiet-ke|cai-dat|phien-ban` — trình sửa một chiến dịch.
- `/admin/tang-truong/?tab=phieu|kpi|ke-hoach` — Phễu chuyển đổi, Mô phỏng KPI, Kế hoạch kinh doanh. Chỉ vai trò có `users.manage` (Super Admin / Quản trị).

## API

`components/site/campaign/contract.ts` là hợp đồng chung. Mọi thao tác ghi cần cùng nguồn + `x-csrf-token` và được ghi nhật ký.

| Phương thức | Đường dẫn | Quyền |
|---|---|---|
| GET | `/api/admin/campaigns/` (lần đầu tự tạo **nháp** FROM OPERATION TO GROWTH) | content.read |
| POST | `/api/admin/campaigns/` — tạo từ mẫu / nhân bản | content.draft |
| GET | `/api/admin/campaigns/<id>/` — chiến dịch + webinar + buổi | content.read |
| PUT | `/api/admin/campaigns/<id>/` — lưu nháp; `base` lệch → 409 | content.draft |
| PATCH | `/api/admin/campaigns/<id>/` — tên, slug, danh mục, người phụ trách, ngày | content.draft; đổi slug đã xuất bản: content.publish |
| DELETE | `/api/admin/campaigns/<id>/` — chỉ khi chưa từng xuất bản | content.publish |
| POST | `/api/admin/campaigns/<id>/actions/` — publish (`at` = hẹn giờ) / pause / resume / archive / unarchive / rollback | content.publish |
| GET | `/api/admin/campaigns/<id>/revisions/` | content.read |
| GET, PUT | `/api/admin/bi/` — kế hoạch và số thực | users.manage |

## Dữ liệu

**Nháp và bản đang chạy tách nhau**
- Bảng `campaigns` có hai cột: `draft` và `published`.
- Sửa nháp không đổi trang đang chạy.
- Mỗi lần xuất bản hoặc khôi phục ghi một dòng vào `campaign_revisions`.

**Đăng ký**
- Không có bảng đăng ký riêng.
- Khối "Form đăng ký webinar" dùng `WebinarForm` thật và ghi vào `webinar_registrations` với `utm.campaign = <slug>`.
- Chiến dịch không gắn webinar → form thu khách thường, nguồn `campaign:<slug>`. Báo cáo Nguồn khách có mục "Form trên trang chiến dịch".

**Theme**
- Lưu trong tài liệu chiến dịch, áp bằng biến `--cp-*` trong phạm vi `.cp`.
- Không đổi theme website chính.
- Font "display" = Bricolage Grotesque (next/font, có tiếng Việt).

**Khối**
- 17 khối mới trong `lib/page-blocks.ts`: cHero, audience, pains, beforeAfter, showcase, agenda, speakers, benefits, gift, journey, logos, statement, video, spacer, divider, schedule, register.
- Thuộc tính hiển thị mới:
  - nền tối / màu chính / màu nhấn / nhạt / ảnh + lớp phủ;
  - hiệu ứng xuất hiện;
  - ẩn theo máy tính / máy tính bảng / điện thoại;
  - cỡ chữ và khoảng cách riêng cho điện thoại;
  - neo liên kết.
- Mọi trường đều có kiểm tra hợp lệ phía server. Không có trường HTML/JS tự do.

**Hiển thị**
- Trang thật và khung xem trước dùng cùng một component (`LandingBlocks` + `CampaignShell`).
- Thứ tự gọi: `renderCampaignBlock` → `blocks-a.tsx` / `blocks-b.tsx`.

## Trang FROM OPERATION TO GROWTH

Mẫu `webinar` trong `lib/campaign-templates.ts` có 15 khối:
1. Hero: đếm ngược tới buổi gần nhất từ DB.
2. Đối tượng tham gia.
3. Nỗi đau: thẻ navy như trang Digital Marketing; chọn icon / ảnh 3D / liên kết.
4. Trước & sau.
5. Giới thiệu DANAVA Studio: 8 ảnh chụp màn hình thật.
6. Nội dung 45 phút.
7. Diễn giả Lê Tấn Thành.
8. Quyền lợi.
9. Quà 14 ngày trải nghiệm.
10. Hành trình.
11. Khách hàng & đối tác: lấy từ dự án đã xác minh.
12. Lịch webinar: số suất thật.
13. Form đăng ký thật.
14. Câu hỏi thường gặp.
15. Kêu gọi cuối.

Chiến dịch được tạo ở dạng **nháp**, gắn webinar `danava-studio`. Admin bấm Xuất bản thì mới lên web.

Tham khảo trang webinar ColorME (bản desktop + mobile) chỉ để lấy cảm hứng bố cục (hero khung bo tròn, thẻ agenda đánh số, thẻ diễn giả, dải quà tặng nền tối). Thiết kế, màu, font và nội dung là của DANAVA.

## Hướng dẫn chỉnh sửa nhanh

1. Vào **Admin → DANAVA CAMPAIGN → Chiến dịch** và bấm **Mở**.
2. Tab **Thiết kế**:
   - **Trái:** danh sách khối. Kéo để đổi thứ tự; có các nút ↑↓, ẩn/hiện, nhân bản, xoá; **Thêm khối** chia theo nhóm Cơ bản / Chiến dịch / Webinar / Bố cục; Hoàn tác / Làm lại (Ctrl+Z, Ctrl+Shift+Z).
   - **Giữa:** xem trước Máy tính (dựng ở 1280px rồi thu nhỏ cho vừa) / Máy tính bảng / Điện thoại. Bấm vào chữ hoặc ảnh để nhảy tới ô sửa.
   - **Phải:**
     - Nội dung: chữ, ảnh, nút, danh sách.
     - Hiển thị: cỡ chữ, căn lề, nền, hiệu ứng, ẩn theo thiết bị, khoảng cách điện thoại, neo liên kết.
     - Khi không chọn khối nào: **Theme chiến dịch** (màu, font, độ đậm, cỡ tiêu đề, bo góc, độ rộng, khoảng cách, kiểu nút).
3. Tab **Cài đặt & SEO**: tên, đường dẫn, danh mục, người phụ trách, ngày; webinar gắn kèm; nút dính đáy trên điện thoại; tiêu đề / mô tả / ảnh SEO, canonical, noindex.
4. **Lưu nháp** → **Xem trước** (tab mới) → **Xuất bản**: ngay hoặc hẹn giờ.
5. Menu **⋯**: Tạm dừng / Chạy lại / Lưu trữ.
6. Tab **Phiên bản**: chọn **Khôi phục vào nháp**, hoặc **Khôi phục & xuất bản**.

## Tăng trưởng (BI)

**Bộ tính công thức** (`lib/bi-formula.ts`)
- Tự viết, không `eval` / `new Function`.
- Chỉ cho số, biến đã khai báo, `+ − × ÷`, ngoặc, `min` / `max` / `round` / `ceil` / `floor`.
- Chia cho 0 → không có kết quả. Phát hiện tham chiếu vòng.

**Số mặc định** đã có test: 160 lead · 112 tham dự · 56 dùng thử · 14 hợp đồng · 140.000.000đ · CPL 62.500đ · ~714.286đ/khách · 8,75% · ROAS 14.

**Kịch bản**
- Thận trọng / Cơ sở / Tăng tốc.
- Thận trọng và Tăng tốc ban đầu **bằng Cơ sở** (chưa có số từ anh/chị, không tự bịa). Sửa tay ở tab Kế hoạch kinh doanh.

**Số thực lấy từ dữ liệu thật**
- Lượt xem trang `/webinar…` và `/campaign…`.
- Đăng ký (đếm số điện thoại khác nhau).
- Có mặt: chỉ khi đã điểm danh.
- Khách đang ở bước Dùng thử trong CRM. CRM chỉ lưu bước hiện tại nên không đếm được "từng dùng thử".
- Hợp đồng đã ký.

Chi phí quảng cáo và gia hạn chưa có trong hệ thống → nhập tay, có nhãn "nhập tay".

## Migration 19 — sao lưu & hoàn tác

**Tạo gì**

Migration chỉ **thêm** bảng, không sửa bảng cũ:
- `campaigns`
- `campaign_revisions` (khoá ngoại tới `campaigns`, xoá theo)
- `campaign_settings`

Migration tự chạy lần đầu app mở database và ghi `schema_migrations(19, 'campaign-platform')`.

**Trước khi lên production — sao lưu MySQL** (thay tên database / user thật):
```bash
mkdir -p ~/backups
mysqldump --single-transaction --quick --routines --triggers --default-character-set=utf8mb4 \
  -u <user> -p <database> > ~/backups/danava-$(date +%F-%H%M)-pre-m19.sql && gzip ~/backups/danava-*-pre-m19.sql
# Khôi phục toàn bộ nếu cần:  gunzip -c <file>.sql.gz | mysql -u <user> -p <database>
```

**Gỡ hẳn phân hệ** (mất toàn bộ chiến dịch):
1. Sao lưu như trên.
2. Deploy bản code KHÔNG có phân hệ. Làm bước này trước, vì code còn phân hệ sẽ tự tạo lại bảng.
3. Chạy:
```sql
DROP TABLE IF EXISTS campaign_revisions;   -- trước, vì có khoá ngoại tới campaigns
DROP TABLE IF EXISTS campaigns;
DROP TABLE IF EXISTS campaign_settings;
DELETE FROM schema_migrations WHERE version = 19;
```

## Staging

Workflow `.github/workflows/deploy-staging.yml`:
- Mỗi lần đẩy nhánh `feature/campaign-platform` → build → nhánh `deploy-staging`.
- Không bao giờ đẩy vào `deploy`.

Muốn có web staging trên cPanel, cần:
- một app / subdomain riêng;
- **database riêng** (nhập từ bản sao lưu) và `DANAVA_DATA_DIR` riêng;
- lệnh cập nhật: `git fetch origin deploy-staging && git reset --hard origin/deploy-staging && touch tmp/restart.txt`.

## Bổ sung 24/12/2026

**Kéo thả trên khung xem trước** (Thiết kế)
- Rê chuột vào một khối trong khung xem trước → viền + thanh công cụ góc phải: ⋮⋮ kéo, ↑, ↓, nhân bản, ẩn/hiện, xoá.
- Giữ ⋮⋮ rồi kéo (chuột hoặc ngón tay); vạch cam "Thả vào đây" là vị trí mới. Kéo sát mép thì tự cuộn, Esc để huỷ.
- Mọi thao tác hoàn tác được (Ctrl+Z / Ctrl+Shift+Z) như ở cây khối bên trái. Điện thoại/máy tính bảng: chạm chọn khối trước.

**Tổng quan chiến dịch** (Chiến dịch → Tổng quan, `?xem=tong-quan`)
- Số thật theo 7/30/90 ngày hoặc toàn bộ: lượt xem `/campaign/<slug>/`, đăng ký (số điện thoại khác nhau, chỉ đếm trên máy chủ), tham dự (đã điểm danh), lead `campaign:<slug>`, tiến độ CRM.
- Tỷ lệ chỉ tính khi mẫu số > 0; thiếu dữ liệu hiện "chưa có dữ liệu". API `GET /api/admin/campaigns/dashboard/?range=7|30|90|all`.

**Sổ chi phí marketing** (Tăng trưởng → Chi phí marketing)
- Ghi từng khoản: ngày (hoặc tháng), kênh (Facebook Ads, Google Ads, Zalo, TikTok, In ấn/Sự kiện, Khác), chiến dịch (tuỳ chọn), số tiền, ghi chú. Có nhật ký thao tác; sửa trùng người khác → báo tải lại.
- Lưu trong `campaign_settings`, mỗi tháng một dòng `bi.costs.YYYY-MM` (không migration; tối đa 200 khoản/tháng).
- Chi phí QC thực tế của tháng = tổng sổ (nhãn "sổ chi phí"); tháng chưa có khoản nào thì dùng ô "nhập tay" ở Kế hoạch kinh doanh.
- CPL, chi phí/tham dự, /dùng thử, CPA, ROAS chỉ tính từ số thật; thiếu số hoặc mẫu số = 0 → "—".

**Xuất CSV / PDF** (Mô phỏng KPI, Kế hoạch kinh doanh)
- Xuất CSV: `danava-kpi-NGÀY.csv` / `danava-ke-hoach-NGÀY.csv`, mở thẳng bằng Excel (đúng dấu), số để nguyên.
- Xuất PDF: mở hộp thoại In → "Lưu dưới dạng PDF"; bảng rộng tự in khổ ngang.
- Mỗi số ghi rõ nguồn "thực tế (hệ thống)", "thực tế (sổ chi phí)" hoặc "nhập tay"; ô trống = chưa có dữ liệu.

**Thư viện mẫu đủ 10 loại**
- Webinar, Workshop, Product Launch, DANAVA Studio, Digital Marketing, Website & Landing Page, Setup Gym, AI & Automation, Event Registration, Lead Generation (+ "Webinar cùng diễn giả", "Trang trống").
- Workshop dùng form đăng ký webinar (tạo buổi loại Workshop rồi gắn). Các mẫu khác dùng biểu mẫu tư vấn → Khách hàng mới, nguồn `campaign:<slug>`.
- Nội dung lấy từ hồ sơ dịch vụ trên website; ngày, giờ, địa điểm, diễn giả, ưu đãi để dạng "[Điền …]", phải sửa trước khi xuất bản. Không có giá, %, số khách, đánh giá sao (test chặn).

**Email tự động bổ sung** (Webinar & Workshop → Cài đặt → Email tự động)
- **Nhắc trước 10 phút**: gửi trong 20 phút cuối trước giờ bắt đầu (cron 10 phút luôn bắt được), kèm link Meet nếu đã nhập; chỉ người đăng ký trước hơn 30 phút.
- **Hỏi thăm sau 7 ngày**: người Đã tham dự, kèm link Liên hệ tư vấn, không ưu đãi; bỏ qua người đã thành khách trong CRM.
- Từng loại thư bật/tắt riêng (cột "Bật"); hai loại mới mặc định TẮT; công tắc chung tắt thì không gửi gì. Lưu ở `webinar_settings` khoá `mail-kinds`, không migration.

## Còn lại

- Nhắc trước khi hết hạn dùng thử: CRM chưa lưu ngày kết thúc dùng thử (chỉ có lúc chuyển sang bước "Dùng thử"). Cần thêm trường ngày hết hạn trên hồ sơ khách, hoặc chốt số ngày dùng thử cố định.
- Bản dịch EN/JA cho nội dung chiến dịch.
