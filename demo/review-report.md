# Báo cáo Automated Browser Review — Peasy Edu

- **Thời điểm chạy**: 2026-12-28 (lần chạy 2 — sau khi bổ sung dữ liệu DB)
- **Môi trường kiểm thử**: FE `http://localhost:3000` (Next.js 16) + BE `http://127.0.0.1:4000` (NestJS 12, API thật, `NEXT_PUBLIC_API_MOCKING="false"`)
- **Trình duyệt & Độ phân giải**: Chromium (Playwright) — `1920x1080`, zoom `100%`
- **Video thành phẩm**: `demo/peasy-edu-demo.mp4` (`11:36` / `696.43s`, H.264, 1080p, 30fps, `22.51 MB` — đã cắt bỏ đoạn redirect `/admin` → `/admin/settings`)
- **Tổng số route đã duyệt**: **60 lượt điều hướng** trên 5 phân cảnh (Công khai, Phụ huynh, Điều phối, Gia sư, Quản lý & Tài chính)

---

## 1. Tổng hợp kết quả kiểm thử tự động

| Hạng mục kiểm tra | Kết quả |
|---|---|
| Uncaught JS Exceptions (`pageerror`) | **0** |
| Console Errors (`console.error`) | **0** |
| HTTP 5xx (Server Errors) | **0** |
| HTTP 4xx (Client/API Errors) | **0** |
| Trang trắng / Lỗi render / Loading treo | **0** |
| Tràn ngang (`scrollWidth > innerWidth` ở 1920x1080) | **0** (tất cả 60 route có `overflow = 0px`) |

| Mức độ | Số lượng |
|---|---:|
| **Critical** | **0** |
| **Major** | **0** |
| **Minor** | **1** |

---

## 2. Danh sách ghi nhận theo mức độ

### Critical (0)
Không phát hiện lỗi nghiêm trọng (crash, trang trắng, HTTP 5xx, uncaught exception).

### Major (0)
Không phát hiện lỗi chức năng/API 4xx, `console.error`, loading treo hay vỡ layout nghiêm trọng.

### Minor (1)

| # | Route | Vai trò / Tài khoản | Status API / Console | Mô tả ngắn | Minh chứng |
|---|---|---|---|---|---|
| 1 | `/admin` | Quản lý (`quanly01`) | `200 OK` / `0 error` | Truy cập `/admin` tự chuyển hướng sang `/admin/settings` (sau đăng nhập `quanly01` vào `/admin/accounts`), chưa có trang tổng quan riêng tại `/admin` (dashboard KPI tài chính nằm tại `/admin/tai-chinh/tong-quan`). | *(Quan sát điều hướng — không có lỗi runtime)* |

---

## 3. Phạm vi route đã duyệt (60 lượt — đầy đủ dữ liệu)

- **Cảnh 1 — Công khai**: `/`, `/dich-vu-hoc-phi`, `/ho-so-gia-su` (kèm thao tác lọc `Toán`), `/yeu-cau-tim-gia-su`, `/ung-tuyen-gia-su`.
- **Cảnh 2 — Phụ huynh (`0900000003`)**: `/login`, `/gia-dinh/tim-gia-su`, `/gia-dinh/yeu-cau/tao`, `/gia-dinh/yeu-cau`, `/gia-dinh/yeu-cau/YC00030`, `/gia-dinh/yeu-cau/YC00030/chon-gia-su`, `/gia-dinh/yeu-cau/YC00030/hoc-thu`, `/gia-dinh/ket-noi`, `/gia-dinh/bao-nghi`, `/gia-dinh/hoc-phi`, `/gia-dinh/hoc-phi/6`, `/gia-dinh/danh-gia`, `/gia-dinh/ho-so`.
- **Cảnh 3 — Điều phối (`dieuphoi01`)**: `/login`, `/dieu-phoi`, `/dieu-phoi/yeu-cau`, `/dieu-phoi/yeu-cau/YC00016`, `/dieu-phoi/yeu-cau/YC00016/ghep-gia-su`, `/dieu-phoi/yeu-cau/YC00016/hoc-thu`, `/dieu-phoi/yeu-cau/YC00016/tao-lop`, `/dieu-phoi/lop`, `/dieu-phoi/lop/LP00032`, `/dieu-phoi/lop/LP00032/doi-gia-su`, `/dieu-phoi/lich-hoc`, `/dieu-phoi/lich-hoc/trung-lich`, `/dieu-phoi/diem-danh`, `/dieu-phoi/gia-su`, `/dieu-phoi/gia-su/chi-tiet?id=22`, `/dieu-phoi/ho-so`.
- **Cảnh 4 — Gia sư (`0911000001`)**: `/login`, `/gia-su`, `/gia-su/loi-moi`, `/gia-su/loi-moi/chi-tiet?id=13`, `/gia-su/lich-day`, `/gia-su/buoi-hoc`, `/gia-su/bao-nghi`, `/gia-su/thu-lao`, `/gia-su/thu-lao/6`, `/gia-su/nhan-thu-lao`, `/gia-su/danh-gia`, `/gia-su/ho-so`.
- **Cảnh 5 — Quản lý & Tài chính (`quanly01`)**: `/login`, `/admin` (→ `/admin/settings`), `/admin/tai-chinh/tong-quan`, `/admin/tai-chinh/tinh-hoc-phi`, `/admin/tai-chinh/phieu-hoc-phi`, `/admin/tai-chinh/phieu-hoc-phi/6`, `/admin/tai-chinh/cong-no`, `/admin/tai-chinh/thu-lao`, `/admin/tai-chinh/thu-lao/6`, `/admin/tai-chinh/bao-cao`, `/admin/khieu-nai`, `/admin/accounts`, `/admin/categories`, `/admin/settings`.

---

## 4. Mục lục mốc thời gian (Chapters — dán trực tiếp YouTube / Drive)

```text
00:00 - Cảnh 1: Trang công khai & Giới thiệu
01:07 - Cảnh 2: Vai trò Phụ huynh (0900000003)
03:54 - Cảnh 3: Vai trò Điều phối (dieuphoi01)
06:50 - Cảnh 4: Vai trò Gia sư (0911000001)
09:10 - Cảnh 5: Vai trò Quản lý & Tài chính (quanly01)
```
