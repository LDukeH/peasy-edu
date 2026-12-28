# Kế hoạch Nâng cấp & Đồng bộ 100% FE với Figma (`LZg8LmKaYFfRGqSFH8gBg3`)

> **Trạng thái:** Đã chốt phương án (`OQ-1A, OQ-2A, OQ-3A, OQ-4A, OQ-5A`) — Sẵn sàng thực thi theo 4 Phiên (**chưa sửa code trong `fe/` hay `be/`**).
> **Nguồn đối chiếu trực tiếp:**
> - Figma `LZg8LmKaYFfRGqSFH8gBg3` — 4 trang sản phẩm: `01 · Design System & Tokens` (`2661:9133`), `02 · Sản phẩm & Prototype Liên Vai Trò` (`0:1`), `03 · Đặc tả Handoff & Trạng thái` (`2661:9134`), `04 · Kết nối trực tiếp` (`2700:9`).
> - Codebase FE hiện tại trong `fe/src/` (Next.js 16 App Router, React 19, Tailwind v4, TanStack Query v5, Recharts 3, FullCalendar 7, `lucide-react`, custom UI `fe/src/components/ui/*`).
> - Contract BE `openapi.json` (90 endpoints) & RBAC thực tế trong `be/src/modules/*`.

---

## 1. Ma trận Đối chiếu OpenAPI (`openapi.json`) & Phụ thuộc BE

> [!NOTE]
> Toàn bộ 5 điểm mở `OQ-1`–`OQ-5` đã được chốt theo phương án khuyến nghị (`A`) — **100% thực hiện ở `fe/`**, không thay đổi `be/`, `openapi.json` hay Prisma migration.

| # | Nhóm / Màn hình | Trạng thái BE (`openapi.json`) | Đã có trên BE | Thiếu ở BE / Ràng buộc thực tế | Đề xuất phương án |
|---|---|---|---|---|---|
| 1 | **Đăng ký nhu cầu học tập** (`/yeu-cau-tim-gia-su`, `/gia-dinh/yeu-cau/tao`, `/dieu-phoi/yeu-cau/tao`) | **Đủ API thật** | `POST /api/requests/submit`, `POST /api/requests` (`soBuoiMoiTuan`, `thoiLuongPhut`, `khungGioMongMuon`, `ngayMuonBatDau`, `nganSachMoiBuoi`, `hinhThuc`, `diaChi?`) | BE dùng **1 trường số** `nganSachMoiBuoi` (khớp Figma OQ-04, không gửi min/max). | **100% FE:** Dùng preset chips/select mức tham khảo + Currency stepper điền vào `nganSachMoiBuoi`; đưa `Hình thức` lên trước & ẩn hoàn toàn `Khu vực` + `Địa chỉ` khi chọn `ONLINE`. |
| 2 | **Phiếu học phí & PaymentQRBox** (`/gia-dinh/hoc-phi/[id]`, `/admin/tai-chinh/phieu-hoc-phi/[id]`) | **Đủ API chính, thiếu 3 field/API phụ** | `GET /api/billing/invoices/{id}` trả `chiTiet[]` (lớp, học viên, mảng `buoi[]`, `donGiaSnapshot`, `heSoTinhPhi`, `thanhTien`). | 1) `InvoiceClassLineDto.lopHoc` chỉ có `{ id, ma, tenMonHoc }` — **thiếu tên gia sư**.<br>2) Chưa có `POST /api/billing/invoices/{id}/transfer-notice` (PH báo đã chuyển khoản hiện lưu ở `useDemoStore` localStorage).<br>3) Chưa có API cấu hình STK ngân hàng trung tâm (FE hardcode `THONG_TIN_NHAN_TIEN`). | **Đã chốt (OQ-5A):** Dựng card/accordion từng môn + `PaymentQRBox` dùng VietQR Quick Link chuẩn kèm fallback SVG khi offline + nút tải QR + 3 nút copy (`STK`, `Số tiền`, `Nội dung CK`); giữ `useDemoStore` cho thông báo CK & ẩn tên GS khi DTO chưa trả. |
| 3 | **Quản lý lịch học (Xung đột lịch)** (`/dieu-phoi/lich-hoc`, `/dieu-phoi/lich-hoc/trung-lich`) | **Đủ API đọc lịch, thiếu API dời giờ 1 buổi** | `GET /api/sessions` (lọc `tuNgay`, `denNgay`, `giaSuId`, `lopHocId`, `loai`, `trangThai`, `trangThaiXacNhan`, `search`); `POST /api/sessions/{id}/makeup`; `PUT /api/classes/{id}/schedules`. | 1) Không có endpoint riêng trả danh sách cặp xung đột trong tuần (BE chặn 409 lúc tạo).<br>2) `PATCH /api/sessions/{id}/status` chỉ đổi trạng thái, **chưa có `PATCH /api/sessions/{id}` dời giờ buổi đơn lẻ**. | **100% FE:** Tính conflict pairs trực tiếp từ tập `sessions` đã tải (cùng `giaSuThucDay.id` hoặc cùng lớp/học viên giao khoảng `[batDau, ketThuc)`), highlight đỏ **đồng thời cả 2 block** trên FullCalendar + hiện banner xung đột kèm nút `"Điều chỉnh lịch"` mở thẳng `SessionDetailDrawer` / `/dieu-phoi/lich-hoc/trung-lich`. |
| 4 | **Quản lý lớp học** (`/dieu-phoi/lop`) | **Đủ API thật, lưu ý Enum** | `GET /api/classes` (`trangThai`, `monHocId`, `giaSuId`, `search`, `page`, `pageSize`). | `TrangThaiLopHoc` = `HOC_THU`, `DANG_HOC`, `TAM_DUNG`, `KET_THUC`, `HUY` — **KHÔNG có enum `SAP_KHAI_GIANG`**. | **Đã chốt (OQ-4A):** 6 tab: `Tất cả`, `Đang học` (`DANG_HOC` & `ngayBatDau <= homNay`), `Sắp khai giảng` (`DANG_HOC` & `ngayBatDau > homNay`), `Học thử` (`HOC_THU`), `Tạm dừng` (`TAM_DUNG`), `Đã kết thúc / hủy` (`KET_THUC` + `HUY`). |
| 5 | **Xác minh hồ sơ gia sư** (`/dieu-phoi/gia-su/chi-tiet`) | **Đủ API duyệt/từ chối, thiếu 2 phần** | `POST /api/tutors/{id}/review` (`DUYET` \| `TU_CHOI`, `lyDo?`), `POST /api/storage/signed-url`. | 1) BE không lưu trạng thái 5 bước `checklist` xác minh (chỉ client state).<br>2) `KetQuaDuyetGiaSu` **chưa có `YEU_CAU_BO_SUNG`** (hiện chỉ hiện notice client-side). | **100% FE:** Khóa cứng nút `"Phê duyệt hồ sơ"` khi thiếu bước bắt buộc + hiện dòng lý do ngay dưới nút (`Chưa thể phê duyệt: còn thiếu...`) + đánh dấu `*` & `X/5 bắt buộc`; gỡ ô `Kết quả` thừa. Giữ modal `Yêu cầu bổ sung` kèm nhãn rõ chưa lưu server. |
| 6 | **Khiếu nại & Hỗ trợ** (Figma `2431:14267`, `18656`, `18699`) | **CHƯA CÓ BE & CHƯA CÓ ROUTE FE** | Chỉ có `POST /api/sessions/{id}/disputes/{nguoiThanhToanId}/resolve` (phản đối điểm danh). | **0 endpoint** cho ticket khiếu nại / SLA / phân công xử lý / gửi yêu cầu hỗ trợ. | **Đã chốt (OQ-1A):** Tạo route `/admin/khieu-nai` + UI chuẩn Figma chạy qua mock adapter có nhãn rõ `"Dữ liệu mô phỏng — chờ nối API"`. |
| 7 | **Đánh giá về tôi — Cổng gia sư** (Figma `2431:18820`) | **CHƯA CÓ BE & CHƯA CÓ ROUTE FE** | Chưa có. | **0 endpoint** cho đánh giá gia sư (điểm TB, phân bổ 5★→1★, 4 tiêu chí, phản hồi gia sư). | **Đã chốt (OQ-1A):** Tạo route `/gia-su/danh-gia` + thêm vào Sidebar Gia sư, chạy mock adapter có nhãn rõ `"Dữ liệu mô phỏng — chờ nối API"`. |
| 8 | **Báo cáo & Tổng quan** (Trung tâm, Gia sư, Điều phối, Kế toán) | **Có 1 phần API, thiếu nhiều metric & range filter** | `GET /api/reports/dashboard` (`kyThang`, `soThang`), `GET /api/billing/invoices`, `GET /api/payrolls`, `GET /api/sessions`, `GET /api/classes`. | 1) `/api/reports/dashboard` chỉ lọc `kyThang` (YYYY-MM), **chưa hỗ trợ `tuNgay`/`denNgay`**.<br>2) `DashboardDto` **thiếu**: Tỷ lệ hủy lớp + phân loại lý do, Top 5 gia sư nhiều lớp nhất, Buổi quá hạn >24h & vi phạm, Doanh thu theo môn, Phễu yêu cầu.<br>3) `/dieu-phoi/page.tsx` và `/gia-su/page.tsx` đang hardcode nhiều KPI/list chưa nối API. | **Đã chốt (OQ-3A):** Nâng cấp trực tiếp `/admin/tai-chinh/bao-cao` thành **Báo cáo trung tâm** 3 tab (`Tổng quan / Tài chính`, `Vận hành`, `Chất lượng`) + 4 thẻ Leaderboard/Mini-table + `DateRangePicker`; nối tối đa API hiện có (`dashboard`, `invoices`, `payrolls`, `classes`, `sessions`) và fallback có kiểm soát cho các chỉ số chưa có aggregate endpoint. |
| 9 | **Quản lý tài khoản** (`/admin/accounts`) | **Đủ API thật, lưu ý Enum** | `GET/POST/PATCH/DELETE /api/users` hỗ trợ `q`, `vaiTro`, `trangThai`, `page`, `pageSize`. | BE có 4 `VaiTro` (`QUAN_LY`, `DIEU_PHOI`, `GIA_SU`, `PHU_HUYNH`) và 2 `TrangThaiTaiKhoan` (`HOAT_DONG`, `BI_KHOA` — **không có `CHO_KICH_HOAT`**). | **100% FE:** Giữ đúng enum BE, đồng bộ UI sang `TableFilterBar` + `StatusBadge` v2 + H1 `"Quản lý tài khoản"` + xóa subtitle thừa + KPI `Bold`. |
| 10 | **Hồ sơ cá nhân (Phụ huynh & Học viên)** (Figma `2725:9633`, `2725:9866`) | **Đủ API hồ sơ + RBAC đúng, thiếu 3 điểm** | `GET /api/parents/me`, `PATCH /api/parents/{id}`, `GET/POST/PATCH /api/students`, `POST /api/storage/upload-url` (đều cho `VaiTro.PHU_HUYNH` + `@CuaMinh`). | 1) BE **KHÔNG có `VaiTro.HOC_VIEN` riêng** — học viên tự đại diện 18+ dùng `VaiTro.PHU_HUYNH` (`GET /api/parents/me` trả 404 → lấy từ `GET /api/students`).<br>2) **Thiếu `POST /api/auth/change-password`**.<br>3) `ParentDetailDto`/`StudentDetailDto` **chưa có `anhDaiDien`** và `mucTieuHocTap`. | **Đã chốt (OQ-2A):** Tạo `/gia-dinh/ho-so` tự nhận diện PH (200 → `ParentProfileView`) vs HV tự đại diện (404 → `StudentProfileView`) **VÀ** tạo `/gia-dinh/ho-so/hoc-vien` tách biệt đúng 2 màn Figma; nút `Đổi mật khẩu` & `Tải ảnh đại diện` hiển thị trạng thái disabled kèm microcopy rõ lý do. |
| 11 | **Chuông thông báo (`PortalTopbar`)** | **Chưa có API BE** | Chưa có `/api/notifications`. | Không có danh sách/đếm số thông báo chưa đọc từ server. | Nâng cấp UI `PortalTopbar` chuẩn Figma `2719:35` (prop `unreadCount` + popover `N01`), giữ trạng thái rỗng sạch đến khi BE bổ sung `/api/notifications`. |

---

## 2. Quyết định Đã Chốt (`OQ-1A` – `OQ-5A`)

1. **OQ-1A — Khiếu nại & Hỗ trợ + Đánh giá về tôi (Gia sư):** Tạo đầy đủ route & UI chuẩn Figma (`/admin/khieu-nai`, `/gia-su/danh-gia`) chạy qua mock adapter với nhãn rõ `"Dữ liệu mô phỏng — chờ nối API"`, sẵn sàng đổi sang Orval hook khi BE hoàn thiện.
2. **OQ-2A — Hồ sơ cá nhân (Phụ huynh & Học viên):** Tạo `/gia-dinh/ho-so` (trong `PortalShell portal="family"` + mục `Hồ sơ cá nhân` trong nhóm `TÀI KHOẢN` trên Sidebar + click được Account block ở đáy sidebar). Nếu `GET /api/parents/me` trả 200 → render `ParentProfileView`; nếu 404 (học viên 18+ tự đại diện) → tự động render `StudentProfileView`. Đồng thời tạo route `/gia-dinh/ho-so/hoc-vien` cho đủ 2 màn hình tách biệt như Figma `2725:9633` & `2725:9866`. Nút `Đổi mật khẩu` & `Tải ảnh đại diện` hiển thị trạng thái disabled kèm microcopy rõ lý do.
3. **OQ-3A — Báo cáo trung tâm (`2431:14338`) & `DateRangePicker`:** Nâng cấp trực tiếp `/admin/tai-chinh/bao-cao` thành trang **Báo cáo trung tâm** 3 tab (`Tổng quan / Tài chính`, `Vận hành`, `Chất lượng`) kèm 4 thẻ rút gọn sang Leaderboard / Mini-table + `DateRangePicker`, nối tối đa API hiện có (`dashboard`, `invoices`, `payrolls`, `classes`, `sessions`) và fallback có kiểm soát cho các chỉ số chưa có aggregate endpoint.
4. **OQ-4A — Tab trạng thái trên Quản lý lớp học (`/dieu-phoi/lop`):** 6 tab rõ vòng đời: `Tất cả`, `Đang học` (`DANG_HOC` & `ngayBatDau <= hôm nay`), `Sắp khai giảng` (`DANG_HOC` & `ngayBatDau > hôm nay`), `Học thử` (`HOC_THU`), `Tạm dừng` (`TAM_DUNG`), `Đã kết thúc / hủy` (`KET_THUC` + `HUY`).
5. **OQ-5A — Render mã QR trong `PaymentQRBox`:** Dùng VietQR Quick Link chuẩn (`https://img.vietqr.io/image/{BANK_ID}-{ACCOUNT_NO}-compact2.png?amount=...&addInfo=...&accountName=...`) kèm fallback SVG/khung thông tin khi offline/lỗi ảnh + nút `Tải mã QR` và 3 nút `Sao chép` (`Số tài khoản`, `Số tiền`, `Nội dung CK`), không cài thêm npm dependency.

---

## 3. Lộ trình Thực thi 4 Phiên (Tối ưu Thinking & Kiểm soát Rủi ro)

```mermaid
flowchart LR
  P1["Phiên 1: Global DS & Shared UI\n(Thinking: Medium-High)"] --> P2["Phiên 2: P0 Phức tạp\n(Thinking: High)"]
  P2 --> P3["Phiên 3: P0 Vừa & Báo cáo\n(Thinking: High)"]
  P3 --> P4["Phiên 4: Sweep, Microcopy & Mobile\n(Thinking: Medium)"]
```

### Tóm tắt 4 Phiên

| Phiên | Trọng tâm | Mức Thinking khuyến nghị | Đầu ra kiểm chứng |
|---|---|---|---|
| **Phiên 1** | Global Typography (`JetBrains Mono`, font weights), Money tokens, `StatusBadge` v2 (6 tones), `Button` v2, `PortalTopbar`, `Sidebar` (Hồ sơ cá nhân + Accordion Chủ TT + sync Tự kết nối), Shared components (`TableFilterBar`, `DateRangePicker`, `TablePagination`, `DataTable` v2, `PaymentQRBox`, Edge States `Skeleton`/`EmptyState`/`ErrorState`) | **Medium–High** (kiến trúc shared UI, đảm bảo backward-compatible với toàn app) | `tsc --noEmit` + `eslint` các file `ui/`, `common/`, `layout/` |
| **Phiên 2** | 4 nhóm P0 phức tạp nhất: (1) Đăng ký nhu cầu học tập (3 entrypoints), (2) Phiếu học phí + `PaymentQRBox` + card/accordion theo môn, (3) Quản lý lịch học (highlight cặp trùng + banner CTA + S05 timeline), (4) Hồ sơ cá nhân Phụ huynh & Học viên (2 màn mới) | **High** (nhiều form state, RBAC PH/HV, FullCalendar overlap, VietQR) | `tsc --noEmit` + `eslint` + kiểm thử trực quan 1440px & 390px |
| **Phiên 3** | 5 nhóm P0 vừa & Dashboard: (5) Quản lý lớp học, (6) Xác minh gia sư, (7) Quản lý tài khoản, (8) 4 màn Báo cáo & Tổng quan (Trung tâm, Gia sư, Điều phối, Kế toán), (9–10) Khiếu nại & Hỗ trợ (`/admin/khieu-nai`) + Đánh giá về tôi (`/gia-su/danh-gia`) | **High** (Recharts axis padding, multi-query KPI, SLA queue layout, rating breakdown) | `tsc --noEmit` + `eslint` + kiểm thử trực quan 1440px & 390px |
| **Phiên 4** | Toàn bộ FE Sweep: dọn redundant microcopy, thay 100% mũi tên/emoji Unicode (~33 file) sang `lucide-react`, chuẩn hóa H1 + Topbar + Filter/Pagination ở mọi màn bảng còn lại (Điểm danh, Hồ sơ PH/HV, Yêu cầu, Công nợ, Thù lao, Danh mục, Cài đặt, Kết nối trực tiếp), responsive `390px` Table-to-Card & Mobile Filter Drawer | **Medium** (sweep hệ thống, không đụng logic lõi) | `tsc --noEmit` + `eslint` toàn bộ file chạm + bàn giao lệnh `npm run build` cho user |

---

## 4. Chi tiết Thay đổi Theo Từng Phiên & Từng Màn Hình

---

### Phiên 1 — Global Design System, Shared UI & Portal Shell
**Mức thinking:** `Medium–High` | **Phụ thuộc BE:** Không có.

#### 1.1. Typography, Money Tokens & CSS Variables
- **[MODIFY]** `fe/src/app/layout.tsx`
  - Thêm `JetBrains_Mono` từ `next/font/google` (`weight: ["500", "600"]`, `variable: "--font-jetbrains-mono"`), gắn vào `<html>`.
  - Bổ sung `weight: ["600", "700"]` cho `Be_Vietnam_Pro` và đảm bảo `Inter` đủ `400, 500, 600, 700`.
- **[MODIFY]** `fe/src/app/globals.css`
  - Thêm `--font-mono: var(--font-jetbrains-mono), ui-monospace, monospace;` vào `@theme inline`.
  - Bổ sung semantic tokens chuẩn Figma `2671:16`:
    - Money semantic colors: `--color-money-primary: #116f7c`, `--color-money-ink: #172b4d`, `--color-money-paid: #166534`, `--color-money-overdue: #9f2424`, `--color-money-pending: #7a440a`.
- **[NEW]** `fe/src/components/ui/money-text.tsx`
  - Component hiển thị tiền tệ thống nhất toàn app (`formatVND`, `tabular-nums`, semantic tones `primary | ink | paid | overdue | pending | muted`, cỡ `lg | md | table`, căn phải trong bảng).

#### 1.2. Hợp nhất `StatusBadge`, `Button` v2, `PageHeader`
- **[MODIFY]** `fe/src/components/ui/badge.tsx`
  - Nâng cấp `StatusBadge` thành **1 component hợp nhất chuẩn Figma `2672:51`**: `h-[26px] rounded-full px-2.5 py-1 text-xs font-semibold leading-[18px]`, chấm `6px`, nền tinted + viền nhẹ cho **6 semantic tones**:
    - `success` (`#ecfdf3` / `#166534` / dot `#166534`)
    - `warning` (`#fff7de` / `#7a440a` / dot `#b2730d`)
    - `danger` (`#fdeeee` / `#9f2424` / dot `#c93b3b`)
    - `info` (`#eaf7fa` / `#155e75` / dot `#0891b2`)
    - `trial` / `purple` (`#eef2ff` / `#4338ca` / dot `#4338ca`)
    - `neutral` (`#eaf0f5` / `#33465c` / dot `#52677d`)
  - Giữ backward-compatibility cho `StatusBadge`, `RequestStatusBadge`, `ProfileStatusBadge`, `Badge`.
- **[MODIFY]** `fe/src/components/ui/button.tsx`
  - Đồng bộ `Button` v2 (`2672:26`): `Size=md` (`40px`), `Size=sm` (`32px`), `Size=lg` (`44px`), `Size=icon` (`40px`), `rounded-[8px]`; chuẩn hóa đầy đủ `hover`, `active`, `focus-visible`, `disabled`, `isLoading` (spinner `Loader2` từ `lucide-react`).
- **[MODIFY]** `fe/src/components/ui/page-header.tsx`
  - Chuẩn hóa H1 cố định `font-display text-2xl font-bold leading-8 tracking-tight text-[#172b4d]` (`24px Bold`), Primary CTA bên phải H1, `description` optional (chỉ dùng cho ràng buộc thật).

#### 1.3. `PortalTopbar` & `Sidebar`
- **[MODIFY]** `fe/src/components/layout/app-header.tsx`
  - Đồng bộ `PortalTopbar` (`2719:35`): cập nhật `buildBreadcrumbs` cho route mới, nâng cấp chuông thông báo (badge số chưa đọc optional + popover `N01`), xóa mọi caption lặp góc phải.
- **[MODIFY]** `fe/src/components/layout/app-sidebar.tsx`
  - **Phụ huynh & Học viên:** Thêm nhóm `TÀI KHOẢN` với mục **`Hồ sơ cá nhân`** (`/gia-dinh/ho-so`, icon `User`); Account block đáy sidebar bấm được để mở hồ sơ; giữ đồng bộ nhóm `TỰ KẾT NỐI GIA SƯ`.
  - **Gia sư:** Bổ sung mục **`Đánh giá về tôi`** (`/gia-su/danh-gia`, icon `Star`).
  - **Chủ trung tâm / Quản lý:** Chuyển 3 nhóm nav sang **Accordion/Collapsible groups** (tự mở nhóm chứa route đang active, `aria-expanded`, `ChevronDown`), thêm mục **`Khiếu nại & hỗ trợ`** (`/admin/khieu-nai`).

#### 1.4. Bộ Component Dùng Chung Mới / Nâng Cấp
- **[NEW]** `fe/src/components/common/table-filter-bar.tsx` (`TableFilterBar` + Mobile Filter Drawer `2741:10699`)
- **[NEW]** `fe/src/components/common/date-range-picker.tsx` (`DateRangePicker` `2719:95`: `Ngày | Tháng | Quý | Tùy chọn` + `Từ ngày – Đến ngày`, dùng `useHomNay()` tránh lỗi hydration/Cache Components)
- **[NEW]** `fe/src/components/common/table-pagination.tsx` (`TablePagination`: `Hiển thị 1–10 / tổng`, chọn `10/20/50`, ẩn khi `totalPages <= 1`)
- **[MODIFY]** `fe/src/components/common/data-table.tsx` (tích hợp `TablePagination`, `ErrorState`, `EmptyState` `no-filter-match`, `th` `13px SemiBold`, `td` chính `14px Medium`, `rowClassName`)
- **[NEW]** `fe/src/components/common/payment-qr-box.tsx` (`PaymentQRBox`: VietQR + tải QR + 3 nút copy STK/Số tiền/Nội dung CK dùng `font-mono`)
- **[NEW]** `fe/src/components/common/error-state.tsx` (`ErrorState` `2720:117`: `retry` + `inline`)
- **[MODIFY]** `fe/src/components/common/empty-state.tsx` & `loading-skeleton.tsx` (bổ sung `variant="no-filter-match"` và `variant="kpi"`)

---

### Phiên 2 — P0 Phức tạp (4 Luồng Nghiệp vụ Trọng tâm)
**Mức thinking:** `High` | **Phụ thuộc:** Phiên 1 (`OQ-2A`, `OQ-5A`).

#### 2.1. Đăng ký nhu cầu học tập (`2431:9639`, `2431:10020`, `2431:11790`, `2677:9221`)
- **[MODIFY]** `fe/src/app/yeu-cau-tim-gia-su/page.tsx`
- **[MODIFY]** `fe/src/components/yeu-cau/yeu-cau-form.tsx`
- **[MODIFY]** `fe/src/components/common/availability-picker.tsx`
- **Thay đổi:** Đưa Radio `Hình thức học` (`Tại nhà` / `Trực tuyến`) lên trước; chọn `Trực tuyến` **ẩn hoàn toàn** `Khu vực` & `Địa chỉ` (và clear validation); đổi `Khu vực` sang Select Quận/Huyện; chuẩn hóa Select/Stepper `Số buổi/tuần`, Segmented `Thời lượng (60/90/120 phút)`, `DateField`, Preset chips + Currency stepper cho `nganSachMoiBuoi`; dọn eyebrow lặp, card marketing ở mode Điều phối, notice lặp & mũi tên Unicode.
- **BE/OpenAPI:** Đủ API (`POST /api/requests/submit`, `POST /api/requests`).

#### 2.2. Phiếu học phí & Thanh toán thủ công (`2431:10349`, `2431:17437`, `2431:13540`, `2431:18574`)
- **[MODIFY]** `fe/src/components/tai-chinh/chi-tiet-phieu-hoc-phi.tsx`
- **[MODIFY]** `fe/src/components/tai-chinh/gia-dinh-hoc-phi.tsx`
- **[MODIFY]** `fe/src/components/tai-chinh/phieu-hoc-phi-danh-sach.tsx`
- **[MODIFY]** `fe/src/components/tai-chinh/phieu-xem-nhanh.tsx`
- **[MODIFY]** `fe/src/components/tai-chinh/ui.tsx`
- **Thay đổi:** Tách card/accordion đồng nhất theo từng môn/lớp + nút `Xem chi tiết từng buổi (N buổi)`; tách rõ `Ngày phát hành` – `Hạn thanh toán` (không dùng `/`); khối `Tổng thanh toán` `28px Bold #116f7c` nền `#eef8f9`; tích hợp `PaymentQRBox` + gộp lưu ý thanh toán + đổi CTA thành `"Xác nhận đã chuyển khoản"` / Disabled `"Đã gửi thông báo (dd/mm · HH:mm)"`; bảng danh sách dùng `TableFilterBar` + `DataTable` + `StatusBadge` v2 + `MoneyText`.
- **BE/OpenAPI:** Đủ API phiếu & chi tiết buổi; thiếu tên gia sư trên `InvoiceClassLineDto` & endpoint `transfer-notice` (giữ `useDemoStore` & VietQR Quick Link theo `OQ-5A`).

#### 2.3. Quản lý lịch học — Xung đột lịch (`2431:12248`, `2431:16651`)
- **[MODIFY]** `fe/src/components/dieu-phoi/lich-hoc/calendar-utils.ts`
- **[MODIFY]** `fe/src/components/dieu-phoi/lich-hoc/fullcalendar-board.tsx`
- **[MODIFY]** `fe/src/components/dieu-phoi/lich-hoc/fullcalendar-peasy.css`
- **[MODIFY]** `fe/src/components/dieu-phoi/lich-hoc/lich-hoc-toolbar.tsx`
- **[MODIFY]** `fe/src/components/dieu-phoi/lich-hoc/lich-hoc-view.tsx`
- **[MODIFY]** `fe/src/components/lop/trung-lich.tsx`
- **Thay đổi:** Hàm `detectSessionConflicts(sessions)` phát hiện cặp buổi trùng; highlight đỏ **đồng thời cả 2 block** side-by-side (`slotEventOverlap={false}`, viền `2px #c93b3b`, nền `#fdeeee`, tag `Trùng lịch`); banner xung đột gắn nút **`Điều chỉnh lịch`**; xóa nút giả `"Kiểm tra trường hợp trùng lịch"`, thêm H1 `"Quản lý lịch học"`, rút gọn footer `"Múi giờ: GMT+7"`; S05 `DongThoiGian` tô đỏ cả 2 thanh + nút chọn gợi ý 1-click.
- **BE/OpenAPI:** Đủ `GET /api/sessions`; chưa có `PATCH /api/sessions/:id` dời giờ đơn lẻ.

#### 2.4. Hồ sơ cá nhân — Phụ huynh & Học viên (`2725:9633`, `2725:9866`, `2741:10763`)
- **[NEW]** `fe/src/components/ho-so/ho-so-phu-huynh-view.tsx`
- **[NEW]** `fe/src/components/ho-so/ho-so-hoc-vien-view.tsx`
- **[NEW]** `fe/src/app/(family)/gia-dinh/ho-so/page.tsx`
- **[NEW]** `fe/src/app/(family)/gia-dinh/ho-so/hoc-vien/page.tsx`
- **Thay đổi:** 2 màn hình 2 cột (1440px) / 1 cột (390px): PH có Card thông tin PH + Card danh sách học viên (xem/sửa/thêm con) + Card Bảo mật & PDPL bất biến; HV có Card thông tin học tập & cá nhân + Card Liên kết gia đình (chỉ đọc) & Bảo mật. Nút `Đổi mật khẩu` & `Tải ảnh đại diện` để disabled kèm microcopy rõ lý do.
- **BE/OpenAPI:** Đủ `GET /api/parents/me`, `PATCH /api/parents/{id}`, `GET/POST/PATCH /api/students` (`OQ-2A`).

---

### Phiên 3 — P0 Vừa, Quản lý Vận hành & Báo cáo/Tổng quan
**Mức thinking:** `High` | **Phụ thuộc:** Phiên 1 (`OQ-1A`, `OQ-3A`, `OQ-4A`).

#### 3.1. Quản lý lớp học (`2431:11917`, `2741:10636`)
- **[MODIFY]** `fe/src/components/lop/danh-sach-lop.tsx`
- **[MODIFY]** `fe/src/lib/lop/data.ts`
- **Thay đổi:** `PageHeader` H1 `"Quản lý lớp học"`, xóa nút lớp nhóm disabled & thanh cuộn giả `"↔ Cuộn ngang..."`, tách 6 tab (`Tất cả`, `Đang học`, `Sắp khai giảng`, `Học thử`, `Tạm dừng`, `Đã kết thúc / hủy`), KPI `Bold`, bảng `TableFilterBar` + `DataTable` + `StatusBadge` v2 + `MoneyText` + `renderMobileCard`.

#### 3.2. Xác minh hồ sơ gia sư (`2431:10740`)
- **[MODIFY]** `fe/src/components/dieu-phoi/tutor-detail-view.tsx`
- **[MODIFY]** `fe/src/app/(dashboard)/dieu-phoi/gia-su/page.tsx`
- **Thay đổi:** Đánh dấu `*` 5 bước bắt buộc + tiến độ `X/5 bắt buộc`; **disable nút `"Phê duyệt hồ sơ"`** (icon `Lock`) khi còn bước thiếu + **dòng lý do chặn ngay dưới nút**; bỏ dropdown `Kết quả` thừa; 3 nút full-width chuẩn; bỏ ký tự `✓`/`✕`/`●`/`→`.

#### 3.3. Quản lý tài khoản (`2431:17942`)
- **[MODIFY]** `fe/src/app/admin/accounts/page.tsx`
- **[MODIFY]** `fe/src/components/admin/account-dialogs.tsx`
- **Thay đổi:** H1 `"Quản lý tài khoản"` (xóa subtitle thừa), KPI `Bold`, `TableFilterBar` + `DataTable` + `StatusBadge` v2 + `font-mono` cho mã TK, giữ đúng enum BE (4 `VaiTro`, 2 `TrangThaiTaiKhoan`), footer dialog căn phải.

#### 3.4. Báo cáo & Tổng quan — 4 Vai trò (`2431:14338`, `12986`, `13329`, `10518`, `2705:252`, `13961`, `14050`)
- **[MODIFY]** `fe/src/components/tai-chinh/bao-cao.tsx`
- **[MODIFY]** `fe/src/components/tai-chinh/tong-quan.tsx`
- **[MODIFY]** `fe/src/app/(dashboard)/dieu-phoi/page.tsx`
- **[MODIFY]** `fe/src/app/gia-su/page.tsx`
- **[MODIFY]** `fe/src/components/tai-chinh/thu-lao-danh-sach.tsx`
- **Thay đổi:** Gắn `DateRangePicker` chuẩn cho cả 5 màn hình; sửa cắt nhãn trục Y biểu đồ Recharts (`top: 18`); tái cấu trúc 4 thẻ thống kê Báo cáo trung tâm sang Leaderboard & Mini-table gọn sạch; nối KPI thật `/dieu-phoi` từ `GET /api/reports/dashboard` và `/gia-su` từ `GET /api/sessions` + `GET /api/payrolls`; chuẩn hóa `Bold` KPI + màu tiền tệ.

#### 3.5. Khiếu nại & Hỗ trợ + Đánh giá về tôi (`OQ-1A`)
- **[NEW]** `fe/src/components/khieu-nai/xu-ly-khieu-nai-view.tsx`, `fe/src/app/admin/khieu-nai/page.tsx`, `fe/src/lib/khieu-nai/mock-data.ts`
  - Hàng đợi 2 tầng không vỡ cột, badge mức độ `Cao`/`Vừa`/`Thấp`, highlight SLA trực tiếp trên dòng (viền trái cam/đỏ + nền tint + countdown), lọc SLA + phân trang, panel chi tiết & timeline, nhãn `"Dữ liệu mô phỏng — chờ nối API"`.
- **[NEW]** `fe/src/components/gia-su/danh-gia-ve-toi-view.tsx`, `fe/src/app/gia-su/danh-gia/page.tsx`, `fe/src/lib/danh-gia/mock-data.ts`
  - Tổng quan điểm TB (`36px Bold`), tổng lượt, phân bổ `5★ → 1★`, thống kê 4 tiêu chí progress bar, `TableFilterBar` (Thời gian, Lớp, Số sao, Sắp xếp) + `TablePagination` + modal phản hồi, nhãn `"Dữ liệu mô phỏng — chờ nối API"`.

---

### Phiên 4 — Sweep Redundant Microcopy, Unicode Icons, Toàn bộ Bảng & Mobile 390px Polish
**Mức thinking:** `Medium` | **Phụ thuộc:** Phiên 1–3.

#### 4.1. Dọn 100% Ký tự Unicode (`→`, `←`, `↗`, `✓`, `✕`, `⚠`, `↔`) trong UI (~33 file)
- Thay toàn bộ trong Public (`page.tsx`, `dich-vu-hoc-phi`, `ho-so-gia-su`, `ung-tuyen-gia-su`), Yêu cầu & Lớp (`chon-gia-su`, `da-gui-yeu-cau`, `ghep-gia-su`, `chi-tiet-yeu-cau`, `chi-tiet-lop`, `gia-dinh-xac-nhan-hoc-thu`, `len-lich-hoc-thu`, `tao-lop-chinh-thuc`), Gia sư & Gia đình (`khong-gian-buoi-hoc`, `loi-moi-*`, `lich-va-bao-nghi`, `xac-nhan-buoi-dialogs`), Kết nối trực tiếp (`ket-noi/*`), Tài chính (`tai-chinh/*`) bằng `lucide-react` hoặc bỏ hẳn mũi tên trang trí.

#### 4.2. Dọn Redundant Microcopy & Rò rỉ Spec Toàn App
- Xóa `description` lặp tiêu đề trên `PageHeader` ở toàn bộ portal (chỉ giữ ràng buộc nghiệp vụ thật).
- Xóa nút thừa `"Xem yêu cầu YC..."` trên `chi-tiet-yeu-cau.tsx`, đảm bảo nút `"Hủy yêu cầu"` đúng RBAC.
- Chuẩn hóa footer tất cả `Modal` căn phải `[Hủy] [Primary/Destructive]`.

#### 4.3. Đồng bộ H1, Bảng dữ liệu & Mobile `390px`
- Quét & đồng bộ các bảng còn lại: `diem-danh-buoi-hoc`, `ho-so`, `yeu-cau`, `admin/categories`, `admin/settings`, `cong-no`, `tinh-hoc-phi`, `thu-lao`, `tim-gia-su`.
- Đảm bảo mọi `DataTable` có `renderMobileCard`, Mobile Filter Drawer (`2741:10699`), không tràn ngang ở `390px`.

---

## 5. Kế hoạch Kiểm chứng (Verification Plan)

### Kiểm tra Tự động (Sau mỗi Phiên trên file chạm)
```powershell
cd fe
.\node_modules\.bin\eslint <touched-files>
.\node_modules\.bin\tsc --noEmit
```
- Script kiểm tra hồi quy: `0` `<h1 className="sr-only">`, `0` thanh cuộn giả `"Cuộn ngang"`, `0` mũi tên/emoji Unicode trong nút/link JSX.

### Bàn giao Lệnh Nặng cho Người dùng Sau Phiên 4
```powershell
npm run lint --workspace=fe
npm run build --workspace=fe
```

### Kiểm tra Thủ công & Trực quan (1440px & 390px)
1. **Phiên 1:** Kiểm tra font (`Be Vietnam Pro` / `Inter` / `JetBrains Mono`), `StatusBadge` 6 tones, Accordion Sidebar Quản lý, link `Hồ sơ cá nhân` trên Sidebar PH/HV.
2. **Phiên 2:** Test toggle `Tại nhà` ↔ `Trực tuyến` trên form nhu cầu; mở/đóng accordion từng môn + Copy STK/Số tiền/Nội dung CK + QR trên phiếu học phí; kiểm tra highlight đỏ cả 2 buổi trùng + banner CTA trên lịch học; test sửa thông tin & thêm con trên Hồ sơ cá nhân PH/HV.
3. **Phiên 3:** Kiểm tra 6 tab Quản lý lớp học (`Đang học` vs `Sắp khai giảng`); test disable/enable nút `Phê duyệt hồ sơ` khi bỏ/tick checklist; test `DateRangePicker` + trục Y biểu đồ + 4 thẻ Leaderboard/Mini-table trên Báo cáo; test hàng đợi SLA khiếu nại & thống kê đánh giá `5★ → 1★`.
4. **Phiên 4:** Kiểm tra viewport `390px` (Mobile Drawer, Mobile Filter Drawer, Table-to-Card, Hồ sơ cá nhân), không tràn ngang và không còn subtitle/Unicode thừa.
