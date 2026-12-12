# Bàn giao FE: nhóm màn "Tài chính · Học phí, Thanh toán & Thù lao" (W4-FE2)

Nhánh `feat/w4-fe-billing`. Gọi API thật (các operation `/billing`, `/payments`, `/payrolls` đã chạy, `openapi.json` không đổi) qua hook Orval — cần `npm run gen:api` trước khi chạy/build. Các chức năng **chưa có API** chạy bằng kho demo ở trình duyệt (xem mục "Chức năng demo").

## Vai trò
BE gộp Kế toán + Chủ trung tâm vào `QUAN_LY`. Màn kế toán nằm trong cổng quản trị (`/admin/tai-chinh/*`, `RoleGuard QUAN_LY`).

## Màn hình & route
| Màn | Route | Vai trò | API |
|---|---|---|---|
| Tài chính · Tổng quan | `/admin/tai-chinh/tong-quan` | QUAN_LY | `useBillingFindAll`, `usePaymentsFindAll`, `usePayrollsFindAll` |
| Tài chính · Tính học phí (menu "Học phí") | `/admin/tai-chinh/tinh-hoc-phi` | QUAN_LY | `useBillingCalculate`, đọc hiện trạng kỳ qua `useBillingFindAll` + `usePayrollsFindAll` |
| S06 · Phiếu học phí (danh sách, công nợ) | `/admin/tai-chinh/phieu-hoc-phi[?ky=YYYY-MM&trangThai=...]` | QUAN_LY | `useBillingFindAll` |
| B07 · Ghi nhận thanh toán (modal) | từ danh sách và chi tiết phiếu | QUAN_LY | `usePaymentsCreate` |
| Chi tiết phiếu (điều chỉnh / phát hành / hủy / hủy phiếu thu) | `/admin/tai-chinh/phieu-hoc-phi/[id]` | QUAN_LY | `useBillingFindOne/Adjust/Issue/Cancel`, `usePaymentsCancel` |
| Thù lao gia sư (danh sách + chi tiết, điều chỉnh / chốt / chi trả) | `/admin/tai-chinh/thu-lao[/id]` | QUAN_LY | `usePayrolls*` |
| Báo cáo tài chính | `/admin/tai-chinh/bao-cao` | QUAN_LY | tổng hợp từ `useBillingFindAll`, `usePayrollsFindAll` |
| Công nợ phụ huynh | `/admin/tai-chinh/cong-no` | QUAN_LY | `useBillingFindAll`, `usePaymentsCreate` |
| Gia đình · Học phí (công nợ, lịch sử thanh toán) | `/gia-dinh/hoc-phi` | PHU_HUYNH | `useBillingFindAll`, `usePaymentsFindAll` |
| Gia đình · Chi tiết phiếu học phí | `/gia-dinh/hoc-phi/[id]` | PHU_HUYNH | `useBillingFindOne` |
| Gia sư · Thù lao (danh sách) / Bảng kê thù lao | `/gia-su/thu-lao[/id]` | GIA_SU | `usePayrollsFindAll/FindOne` |
| Gia sư · Nhận thù lao (tài khoản nhận tiền) | `/gia-su/nhan-thu-lao` | GIA_SU | chưa có API (demo) |

`/admin/tai-chinh` chuyển hướng về `/tong-quan`. Menu sidebar: Tổng quan, Phiếu học phí, Học phí, Thù lao gia sư, Báo cáo, Công nợ (quản trị); Học phí (phụ huynh); Thù lao, Nhận thù lao (gia sư).

Component dùng chung hai vai trò theo prop `mode`: `ChiTietPhieuHocPhi` (`ke-toan` | `gia-dinh`), `ThuLaoDanhSach` / `ChiTietBangThuLao` (`ke-toan` | `gia-su`). Mã nằm ở `src/components/tai-chinh/`, nhãn/hàm thuần ở `src/lib/tai-chinh/data.ts`.

## Quy tắc BE đã phản ánh ở FE
- Tính tháng bấm lại được; hiển thị `soBuoiChuaDuDieuKien > 0` như cảnh báo trước khi phát hành; `409` (điều chỉnh làm tổng âm) hiện nguyên message BE.
- Phiếu thu: `soTien ≤ conNo`, ngày không ở tương lai và không trước ngày phát hành, `CHUYEN_KHOAN` bắt buộc `maGiaoDich`. Nút ghi nhận chỉ ở `DA_PHAT_HANH | THANH_TOAN_MOT_PHAN | QUA_HAN`.
- Hủy phiếu chỉ `NHAP | DA_PHAT_HANH` và chưa có phiếu thu `HOP_LE`. Phiếu 0đ không phát hành được.
- Bảng thù lao: `NHAP` → điều chỉnh/khấu trừ → chốt (thực nhận > 0) → chi trả (`maGiaoDich` bắt buộc). Gia sư thấy cả bảng `NHAP`.
- Phụ huynh nhận `403` cho phiếu `NHAP`/không thuộc mình/ID không tồn tại; gia sư tương tự với bảng → hiện "Không tìm thấy". Chi tiết nháp có thể `404` sau khi tính lại → cũng về trạng thái "không tìm thấy" kèm link về danh sách.
- Sau mọi thao tác ghi gọi `invalidateTaiChinh` (khoá Orval là `[url, params]` nên phải so khớp theo chuỗi url).
- Cache Components: không gọi `new Date()` khi render; ngày hôm nay lấy qua `useHomNay()` (`useSyncExternalStore`, server snapshot `""`).

## Chức năng demo (chưa có API)
Các phần dưới đây lưu ở `localStorage` (khoá `peasy-tai-chinh-demo`, qua `src/lib/tai-chinh/demo-store.ts`), chỉ để minh hoạ giao diện; cần API thật mới dùng được:
- Phụ huynh gửi thông báo đã chuyển khoản → hiện ở Tổng quan (mục "Chuyển khoản chờ đối chiếu") để kế toán đối chiếu.
- Nhắc nợ / xoá nợ ở trang Công nợ.
- Chốt kỳ học phí ở trang Tính học phí.
- Gia sư gửi phản hồi sai lệch thù lao (S08) và kế toán đối soát (S09).
- Tài khoản nhận thù lao của gia sư (`/gia-su/nhan-thu-lao`).
- Xuất CSV (`src/lib/tai-chinh/export.ts`) chạy hoàn toàn ở FE.

`THONG_TIN_NHAN_TIEN` (`src/lib/tai-chinh/data.ts`) đang là **số tài khoản mẫu lấy từ Figma**, cần thay bằng thông tin thật của trung tâm trước khi dùng.

## Chạy thử không cần BE (MSW mock)
Đặt `NEXT_PUBLIC_API_MOCKING="true"` (chỉ hiệu lực khi `NODE_ENV=development`).
- `src/mocks/tai-chinh-handlers.ts`: handler cố định cho đăng nhập, `/billing`, `/payments`, `/payrolls` (dữ liệu mẫu theo Figma, giữ trong bộ nhớ nên tải lại trang là về mặc định). Mặc định đăng nhập là Kế toán (`QUAN_LY`).
- Các module khác vẫn dùng dữ liệu faker của Orval, đã cố định `faker.seed` nên không đổi giữa các lần chạy.
- Đổi vai trò khi test: đăng nhập bằng số điện thoại mẫu + `Matkhau123` (xem `src/mocks/seed.ts`), ví dụ `0908000103` (Kế toán), `0901234567` (Phụ huynh), `0908000104` (Gia sư), `0908000102` (Điều phối). Vai trò được lưu ở `localStorage` khoá `peasy.mock.role`.
- `AppProviders` chờ MSW khởi động xong mới render ở chế độ mock.
- Console có dòng `[MOCK] Handler tài chính v2 đang chạy…` khi mock hoạt động.

## Còn thiếu / cần chốt
- Chưa có API gia sư gửi phản hồi sai lệch (S08 → S09), chưa có API nhắc nợ / xoá nợ / thông báo chuyển khoản của phụ huynh: đang là demo (mục trên). Cần chốt với BE.
- Chưa có màn cho `DIEU_PHOI` (chỉ xem).
- Đã đối chiếu Figma (`SE100 - Gia sư`) cho các màn kế toán, phụ huynh, gia sư; chưa đối chiếu màn mobile "Xem phiếu học phí"; cột "Hạn xử lý" ở Tổng quan chưa làm.
- Chưa có dữ liệu seed tài chính ở BE (xem `pr-notes.md`).
- Cấu trúc dữ liệu trả về của mock chưa được đối chiếu từng trường với BE thật; khi tắt mock cần kiểm tra lại các trang.
