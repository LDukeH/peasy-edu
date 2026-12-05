# Bàn giao FE → BE: nhóm màn "Mở lớp · Danh sách lớp · Lịch học · Trùng lịch (S05)"

Nhánh `feat/w3-fe-classes`. Dùng cùng kiểu với `docs/W2-FE3.md`: **một tầng dữ liệu mock duy nhất**
`src/lib/lop/store.ts` (localStorage, khoá `peasyedu.mock.lop.v1`; `resetLopData()` để về dữ liệu mẫu).
Màn chỉ đọc qua hook `use*` và ghi qua hàm hành động; mỗi hàm ghi có comment `→ BE: ...`.
Logic thuần (ngày/giờ, sinh buổi, phát hiện trùng lịch) nằm ở `src/lib/lop/data.ts`.

## Màn hình & route

| Màn | Route | Đọc | Ghi |
|---|---|---|---|
| Quy trình · Lên lịch học thử | `/dieu-phoi/yeu-cau/[ma]/hoc-thu` | `useYeuCau`, `useHocThu` | `luuLichHocThu`, `ghiNhanGiaSuNhanLich`, `ghiNhanKetQuaHocThu`, `ghiNhanHocThuKhongPhuHop` |
| Gia đình · Xác nhận học thử | `/gia-dinh/yeu-cau/[ma]/hoc-thu` | `useYeuCau`, `useHocThu` | `giaDinhXacNhanHocThu`, `giaDinhDeNghiDoiLich` |
| Quy trình · Tạo lớp chính thức | `/dieu-phoi/yeu-cau/[ma]/tao-lop` | `useYeuCau`, `useHocThu`, `useLopTheoYeuCau` | `taoLopChinhThuc` |
| Điều phối · Chọn yêu cầu để tạo lớp (nút "+ Tạo lớp") | `/dieu-phoi/lop/tao` | `useYeuCauList`, `useLopState` | — |
| Điều phối · Danh sách lớp học | `/dieu-phoi/lop` | `useLopList`, `demLopTheoTab` | — |
| Điều phối · Chi tiết lớp học (bảng buổi học + "Sinh buổi 4 tuần") | `/dieu-phoi/lop/[ma]` | `useLop`, `useLopState` | `sinhBuoi4Tuan` |
| S05 · Trùng lịch, không thể lưu | `/dieu-phoi/lich-hoc/trung-lich` | `useTrungLich` | `kiemTraVaLuuDeXuat`, `huyTrungLich` |

Luồng (theo `W3-C1` + `W3-C2`): `DA_DE_XUAT` là bước **Phụ huynh chọn (A02) & Gia sư nhận lời mời (A03)** — thuộc nhánh `feat/w3-fe-matching`,
**không** có CTA sang `/hoc-thu` ở đây. Chỉ khi gia sư `NHAN` thì yêu cầu mới sang `DANG_HOC_THU`; từ đó mới *Lên lịch học thử* → gia đình xác nhận →
ghi nhận kết quả **Đạt** → *Tạo lớp chính thức* (lớp `DANG_HOC`, yêu cầu → `THANH_CONG`, cập nhật `soLop`/`lopHoc` của hồ sơ phụ huynh) → *Chi tiết lớp* → *Sinh buổi 4 tuần*.
Học thử **Không đạt** → yêu cầu quay về `DANG_TIM_GS`. Các màn `/hoc-thu`, `/tao-lop` chỉ mở được khi yêu cầu ở `DANG_HOC_THU` (hoặc đã có học thử/lớp).

## Quy tắc đã cài ở FE (BE cần giữ đúng)

- **Chồng giờ**: hai buổi cùng ngày chồng khi `bắt đầu < kết thúc kia` và ngược lại; áp dụng cho **cùng gia sư HOẶC cùng học viên**,
  bỏ qua buổi `HUY`. Chạm đầu-cuối (19:30 = 19:30) không tính trùng. Khi sinh buổi / kiểm tra ở S05, mỗi buổi của lô được đối chiếu với
  **buổi đã lưu và cả các buổi khác trong cùng lô** (hai buổi tự chồng nhau cũng bị chặn).
- **Cảnh báo di chuyển** (không chặn): cùng gia sư, khác địa điểm, cách nhau < 30 phút, bỏ qua buổi trực tuyến.
- **Sinh buổi 4 tuần**: 28 ngày kể từ *ngày sau buổi cuối* (hoặc ngày bắt đầu lớp nếu chưa có buổi), theo `lichDinhKy`;
  nếu **bất kỳ** buổi nào trùng thì **không lưu buổi nào** (all-or-nothing), mở S05. Ở S05 sửa buổi bị chặn rồi "Kiểm tra & Lưu lại"
  sẽ kiểm tra lại cả lô; hết trùng mới lưu.
- **Gợi ý khung trống**: đặt ngay sau buổi đã có (hoặc ngay trước nếu đề xuất bắt đầu sớm hơn), giữ nguyên thời lượng.
- **Thứ trong tuần**: chuẩn ISO của BE (`FixedScheduleInputDto.thu`): `1` = Thứ Hai … `7` = Chủ nhật.
- **Thời lượng**: `[60, 90, 120, 150, 180]` phút.
- Mỗi yêu cầu chỉ tạo **một** lớp; chỉ tạo khi học thử `Đạt`. Thù lao gia sư ≤ học phí gia đình. Tiền là số nguyên ₫.
- Đổi ngày/giờ/địa điểm buổi học thử → xoá xác nhận của gia đình để xác nhận lại.

## Đối chiếu contract BE `W3-C2` (đã có trên `main`, xem `openapi.json`)

FE hiện vẫn dùng mock `lib/lop/store.ts`; mỗi hàm ghi có comment `→ BE:` trỏ đúng endpoint dưới đây.

| Việc ở FE | Endpoint | Ghi chú |
|---|---|---|
| Lên lịch học thử (`luuLichHocThu`) | `POST /api/classes { loaiTao: "HOC_THU", buoiHocThu }` | Yêu cầu phải ở `DANG_HOC_THU`; tạo lớp `HOC_THU` + 1 buổi `HOC_THU`; trùng lịch S05 → `409`; có `canhBao` đệm di chuyển < 30 phút |
| Gia sư nhận lời mời | `POST /api/proposals/:id/tutor-response` (`W3-C1`) | `NHAN` → yêu cầu `DANG_HOC_THU` |
| Kết quả học thử | `POST /api/classes/:id/trial-result` | `ketQua: DAT \| KHONG_DAT`. `DAT` (+`ngayBatDauChinhThuc?`) → lớp `DANG_HOC`, yêu cầu `THANH_CONG`; `KHONG_DAT` (+`lyDo` 1–500) → lớp `HUY`, yêu cầu `DANG_TIM_GS`; `409` nếu lớp không còn `HOC_THU` |
| Tạo lớp chính thức (`taoLopChinhThuc`) | `POST /api/classes { loaiTao: "CHINH_THUC" }` | Mở thẳng `DANG_HOC`, yêu cầu → `THANH_CONG`; `409` nếu yêu cầu đã có lớp đang mở |
| Danh sách / chi tiết lớp | `GET /api/classes`, `GET /api/classes/:id` | Lọc + phân trang; thay `LOP_TAB_COUNTS` bằng `total` |
| Xem / đặt lịch cố định | `GET` / `PUT /api/classes/:id/schedules` | Thay toàn bộ bộ lịch |
| Sinh buổi 4 tuần | `POST /api/classes/:id/schedules/generate { soTuan }` | Lớp phải `DANG_HOC`; idempotent; trùng lịch → `409 ScheduleConflictErrorDto` (`LICH_TRUNG` / `LICH_TRUNG_DB` / `TRANG_THAI_KHONG_HOP_LE`) thay cho `trungLich` |

Enum FE đã khớp BE: `TrangThaiLopHoc = HOC_THU | DANG_HOC | TAM_DUNG | KET_THUC | HUY` (tab "Chờ bắt đầu" đổi thành **"Học thử"**; tab "Đã kết thúc / hủy" gồm `KET_THUC` + `HUY`),
`KetQuaHocThu = DAT | KHONG_DAT`, buổi hủy = `HUY`.

Còn lệch, cần xử lý khi nối API: `TrangThaiBuoi` ở FE vẫn là `DA_HOC | SAP_TOI | HUY`, BE là `CHUA_DIEN_RA | CHO_XAC_NHAN | DA_DIEN_RA | NGHI_CO_PHEP | NGHI_KHONG_PHEP | HUY`.
`trial-result` `DAT` đã đưa lớp sang `DANG_HOC` và yêu cầu sang `THANH_CONG`, nên cần chốt với BE xem bước "Tạo lớp chính thức" riêng (`CHINH_THUC`) còn giữ không.
KPI/tab ở danh sách (`198 / 8 / 6 / 42`, "32 lớp mới trong tháng"…) là số Figma ± chênh lệch mock; phân trang dùng số dòng thật.

## Lưu ý merge với `feat/w3-fe-matching` (W3-FE1)

Hai nhánh cùng sửa `dashboard-header.tsx` (`ROUTE_CRUMBS`) và `da-gui-yeu-cau.tsx` (CTA). Khi merge cần giữ **cả hai** bên: các crumb `/hoc-thu`, `/tao-lop`, `/lop`, `/lich-hoc` của nhánh này cùng các crumb của matching; CTA của `DA_DE_XUAT` (chọn gia sư) bên matching và CTA `hocThu` (xác nhận lịch học thử) bên này.
Cũng cùng sửa `chi-tiet-yeu-cau.tsx`, `store.ts`, `tutors.ts`, các sidebar: ở `DA_DE_XUAT` giữ luồng A02/A03 của matching; hai nút mock `chuyenTrangThai` được thay bằng link sang `/hoc-thu` (chỉ ở `DANG_HOC_THU`).

## Chưa làm (thuộc task khác, nút đang disabled kèm tooltip "sắp có")

"Xem chi tiết lớp nhóm", "Thỏa thuận & phiếu giao lớp", các tab Lịch học / Báo cáo buổi học / Học liệu / Học phí,
và "Điều chỉnh lịch định kỳ / Tạm dừng / Đổi gia sư / Kết thúc-Hủy lớp".

## Cách xem nhanh

- S05: `/dieu-phoi/lop/LP00824` → **Sinh buổi 4 tuần** (buổi 08/12 trùng `LP00031` của cùng gia sư; ở S05 thử đổi buổi này trùng giờ buổi kế bên trong lô để thấy chặn trùng nội bộ). Hoặc mở `/dieu-phoi/lich-hoc/trung-lich` → "Xem dữ liệu minh hoạ" (đúng số liệu Figma).
- Luồng đầy đủ: `/dieu-phoi/yeu-cau/YC01023` (đang học thử) → Lên lịch học thử → ghi nhận kết quả Đạt → Tạo lớp.
- Cache Components: các route `[ma]` có `generateStaticParams` + `<Suspense>`; không gọi `new Date()` khi render (chỉ trong event handler).

## Công cụ để thử mọi tính năng

- **Đặt lại dữ liệu mẫu**: nút ở đầu `/dieu-phoi/lop` (xoá mọi thay đổi demo của lớp, buổi, học thử, yêu cầu, hồ sơ).
- **Chế độ demo màn gia đình**: `/gia-dinh/yeu-cau/[ma]/hoc-thu` mở được cho mọi yêu cầu (hiện thông báo "Chế độ demo" nếu không phải phụ huynh đang đăng nhập) để thử trọn luồng trên một trình duyệt. Khi nối BE phải chỉ trả yêu cầu của chính phụ huynh.
- **Yêu cầu mẫu để thử**: `YC01021` (đã đề xuất, đang chờ gia sư nhận lời mời nên chưa mở được học thử), `YC01022`/`YC01023` (đang học thử), `YC01024` (đã có lớp LP00824, màn gia đình đã xác nhận).
