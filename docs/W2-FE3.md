# Bàn giao FE → BE: nhóm màn "Yêu cầu tìm gia sư" & "Hồ sơ phụ huynh/học viên"

FE đã chạy trọn luồng bằng **một tầng dữ liệu mock duy nhất**: `src/lib/yeu-cau/store.ts`
(lưu localStorage, khoá `peasyedu.mock.v1`; xoá khoá để về dữ liệu mẫu).
**Mọi màn chỉ đọc qua hook `use*` và ghi qua hàm hành động trong file này**, nên khi nối BE chỉ cần
thay thân các hook/hàm đó bằng hook Orval (`src/api/generated/peasyApi.ts`) — UI giữ nguyên.
Mỗi hàm ghi trong store có comment `→ BE: ...` chỉ đúng endpoint tương ứng.

## Màn hình & route

| Màn | Route | Dữ liệu đọc | Hành động ghi |
|---|---|---|---|
| Public · Yêu cầu tìm gia sư | `/yeu-cau-tim-gia-su` | — | `taoYeuCau` (khách, tự gắn/tạo hồ sơ theo SĐT) |
| Gia đình · Tạo yêu cầu | `/gia-dinh/yeu-cau/tao` | `useNextYeuCauMa` | `taoYeuCau` |
| Gia đình · Danh sách / Đã gửi yêu cầu (A01) | `/gia-dinh/yeu-cau`, `/gia-dinh/yeu-cau/[ma]` | `useYeuCauList`, `useYeuCau` | — |
| Điều phối · Yêu cầu | `/dieu-phoi/yeu-cau` | `useYeuCauList`, `demYeuCauTheoTab` | — |
| Điều phối · Tạo yêu cầu thay phụ huynh | `/dieu-phoi/yeu-cau/tao` | `useHoSoList` | `taoYeuCau` (+ `taoHoSo` nếu PH mới) |
| Quy trình · Chi tiết yêu cầu | `/dieu-phoi/yeu-cau/[ma]` | `useYeuCau` | `xacNhanNhuCau`, `doiPhuTrach`, `luuGhiChu`, `chuyenTrangThai`, `huyYeuCau` |
| Quy trình · Ghép gia sư theo tiêu chí | `/dieu-phoi/yeu-cau/[ma]/ghep-gia-su` | `DANH_SACH_GIA_SU` (tutors.ts) | `luuDeXuatNhap`, `guiDeXuat`, `ghiNhanKhongTimDuoc` |
| Điều phối · Hồ sơ phụ huynh và học viên | `/dieu-phoi/ho-so` | `useHoSoList`, `demHoSoTheoTab`, `timHoSoTheoSdt` | `taoHoSo` (modal "Tạo hồ sơ") |
| Điều phối · Chi tiết học viên | `/dieu-phoi/ho-so/[ma]` | `useHoSo` | `capNhatHoSo` (sửa HV, sửa PH, đồng ý dữ liệu) |

## Ánh xạ hành động → endpoint (hook Orval đã có)

| Hành động FE | Hook Orval |
|---|---|
| `taoYeuCau` (gia đình / khách) | `useRequestsSubmit` (`POST /requests/submit`) |
| `taoYeuCau` (điều phối) | `useRequestsCreate` (`POST /requests`) |
| `taoHoSo` | `useParentsCreate` + `useStudentsCreate`; **BE trả 409 khi trùng SĐT** (FE đang chặn trước bằng `timHoSoTheoSdt`) |
| `capNhatHoSo` | `useParentsUpdate`, `useStudentsUpdate` |
| `doiPhuTrach`, `luuGhiChu` | `useRequestsUpdate` |
| `xacNhanNhuCau`, `chuyenTrangThai`, `huyYeuCau`, `guiDeXuat` (phần đổi trạng thái) | `useRequestsUpdateStatus` |
| `useYeuCauList` / `useYeuCau` / `useHoSoList` / `useHoSo` | `useRequestsFindAll`, `useRequestsFindOne`, `useParentsFindAll`, `useParentsFindOne` |

Trạng thái yêu cầu khớp enum `TrangThaiYeuCau`: `MOI → (DA_TU_VAN) → DANG_TIM_GS → DA_DE_XUAT → DANG_HOC_THU → THANH_CONG`, nhánh `HUY`.
Luồng FE: Xác nhận nhu cầu → `DANG_TIM_GS`; gửi đề xuất → `DA_DE_XUAT`; phụ huynh chọn → `DANG_HOC_THU`; học thử OK → `THANH_CONG`.

## Phần BE cần bổ sung (chưa có endpoint trong OpenAPI hiện tại)

1. **Đề xuất gia sư cho yêu cầu**: lưu/ghi đè danh sách ≤ 3 gia sư + lời nhắn (nháp và đã gửi). FE: `luuDeXuatNhap`, `guiDeXuat`.
2. **Xếp hạng gia sư**: FE đang tính ở `src/lib/yeu-cau/tutors.ts` (trọng số 30/25/20/15/10, điều kiện bắt buộc, cảnh báo TT 29/2024).
   Nên chuyển sang BE (`GET /requests/:id/tutor-matches`) để số liệu "N gia sư → M hồ sơ đủ điều kiện" là thật.
3. **Lịch sử yêu cầu / lịch sử hồ sơ** (audit log): FE đang giữ `lichSuThem` và `lichSu` phía client.
4. **Đổi người phụ trách + lý do**, **ghi chú nội bộ**, **lý do hủy**, **hạn đề xuất**: cần trường tương ứng.
5. **Đồng ý xử lý dữ liệu cá nhân** (có/không, thời điểm, người đồng ý) cho học viên.
6. **Danh sách lớp của học viên** (`LP…`, môn, gia sư, lịch, trạng thái) và **số lớp** để tính trạng thái hồ sơ (FE ghi chú trạng thái học viên tự tính từ lớp).
7. **Mã người dùng**: `TAI_KHOAN_GIA_DINH` và `DIEU_PHOI_HIEN_TAI` trong store là mock; thay bằng session (`useParentsFindMe`, user hiện tại).
8. **Số liệu tab/KPI**: `demYeuCauTheoTab` / `demHoSoTheoTab` hiện = số Figma ± chênh lệch dữ liệu mock; thay bằng `total` từ API phân trang. KPI ở trang yêu cầu và badge "12" ở sidebar vẫn là số tĩnh.
9. **Mã `YCxxxxx` / `PHxxxxx` / `HVxxxxx`** do BE cấp; FE chỉ hiển thị mã dự kiến ở form.

## Lưu ý kỹ thuật

- Dự án bật Cache Components: các route `[ma]` khai báo `generateStaticParams` + `<Suspense>`; **không gọi `new Date()` trong lúc render** của Client Component (chỉ trong event handler). Thời điểm gửi lưu sẵn dạng chuỗi hiển thị.
- `useStoreReady()` tránh nhấp nháy "không tìm thấy" trong lúc hydrate; khi chuyển sang hook Orval có thể thay bằng `isLoading`.
- Phân trang trang 2–3 của danh sách chỉ có dữ liệu thật khi mock đủ dòng; khi có API sẽ đúng.
