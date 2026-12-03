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

Luồng: `DA_DE_XUAT` → *Lên lịch học thử* (→ `DANG_HOC_THU`) → gia đình xác nhận → ghi nhận kết quả **Đạt** →
*Tạo lớp chính thức* (→ `THANH_CONG`, cập nhật `soLop`/`lopHoc` của hồ sơ phụ huynh) → *Chi tiết lớp* → *Sinh buổi 4 tuần*.
Học thử không phù hợp → yêu cầu quay về `DANG_TIM_GS`.

## Quy tắc đã cài ở FE (BE cần giữ đúng)

- **Chồng giờ**: hai buổi cùng ngày chồng khi `bắt đầu < kết thúc kia` và ngược lại; áp dụng cho **cùng gia sư HOẶC cùng học viên**,
  bỏ qua buổi `DA_HUY`. Chạm đầu-cuối (19:30 = 19:30) không tính trùng.
- **Cảnh báo di chuyển** (không chặn): cùng gia sư, khác địa điểm, cách nhau < 30 phút, bỏ qua buổi trực tuyến.
- **Sinh buổi 4 tuần**: 28 ngày kể từ *ngày sau buổi cuối* (hoặc ngày bắt đầu lớp nếu chưa có buổi), theo `lichDinhKy`;
  nếu **bất kỳ** buổi nào trùng thì **không lưu buổi nào** (all-or-nothing), mở S05. Ở S05 sửa buổi bị chặn rồi "Kiểm tra & Lưu lại"
  sẽ kiểm tra lại cả lô; hết trùng mới lưu.
- **Gợi ý khung trống**: đặt ngay sau buổi đã có (hoặc ngay trước nếu đề xuất bắt đầu sớm hơn), giữ nguyên thời lượng.
- Mỗi yêu cầu chỉ tạo **một** lớp; chỉ tạo khi học thử `Đạt`. Thù lao gia sư ≤ học phí gia đình. Tiền là số nguyên ₫.
- Đổi ngày/giờ/địa điểm buổi học thử → xoá xác nhận của gia đình để xác nhận lại.

## Endpoint BE cần bổ sung (chưa có trong OpenAPI hiện tại)

1. **Buổi học thử**: `POST/PATCH /requests/:id/trial-session`, phản hồi của gia sư và gia đình, kết quả (đạt/chưa đạt + nhận xét), đề nghị đổi lịch.
2. **Lớp học**: `GET /classes` (lọc trạng thái/môn/gia sư/từ khoá + phân trang + số đếm tab), `GET /classes/:id`, `POST /classes` (BE cấp mã `LPxxxxx`,
   đổi yêu cầu → `THANH_CONG`, tăng số lớp hồ sơ; trả `409` nếu yêu cầu đã có lớp).
3. **Buổi học**: `GET /classes/:id/sessions`, `POST /classes/:id/sessions/generate { soTuan: 4 }`, `PATCH /classes/:id/sessions/:sid`.
   Khi trùng lịch trả `409` kèm bản ghi đang chồng (mã lớp, ngày, giờ, vai trò gia sư/học viên) để thay `trungLich` ở FE.
4. Trạng thái lớp: `DANG_HOC | CHO_BAT_DAU | TAM_DUNG | KET_THUC`. Figma có hai tab "Đang học" (198 và 8): FE đặt tab thứ hai là **"Chờ bắt đầu"** — cần chốt lại với thiết kế.
5. KPI/tab ở danh sách (`198 / 8 / 6 / 42`, "32 lớp mới trong tháng"…) hiện là số Figma ± chênh lệch mock; thay bằng `total` của API.

## Chưa làm (thuộc task khác, nút đang disabled kèm tooltip "sắp có")

"Xem chi tiết lớp nhóm", "Thỏa thuận & phiếu giao lớp", các tab Lịch học / Báo cáo buổi học / Học liệu / Học phí,
và "Điều chỉnh lịch định kỳ / Tạm dừng / Đổi gia sư / Kết thúc-Hủy lớp".

## Cách xem nhanh

- S05: `/dieu-phoi/lop/LP00824` → **Sinh buổi 4 tuần** (buổi 08/12 trùng `LP00031` của cùng gia sư). Hoặc mở `/dieu-phoi/lich-hoc/trung-lich` → "Xem dữ liệu minh hoạ" (đúng số liệu Figma).
- Luồng đầy đủ: `/dieu-phoi/yeu-cau/YC01023` (đang học thử) → Lên lịch học thử → ghi nhận kết quả Đạt → Tạo lớp.
- Cache Components: các route `[ma]` có `generateStaticParams` + `<Suspense>`; không gọi `new Date()` khi render (chỉ trong event handler).

## Công cụ để thử mọi tính năng

- **Đặt lại dữ liệu mẫu**: nút ở đầu `/dieu-phoi/lop` (xoá mọi thay đổi demo của lớp, buổi, học thử, yêu cầu, hồ sơ).
- **Chế độ demo màn gia đình**: `/gia-dinh/yeu-cau/[ma]/hoc-thu` mở được cho mọi yêu cầu (hiện thông báo "Chế độ demo" nếu không phải phụ huynh đang đăng nhập) để thử trọn luồng trên một trình duyệt. Khi nối BE phải chỉ trả yêu cầu của chính phụ huynh.
- **Yêu cầu mẫu để thử**: `YC01021` (đã đề xuất, chưa học thử), `YC01022`/`YC01023` (đang học thử), `YC01024` (đã có lớp LP00824, màn gia đình đã xác nhận).
- **Test tự động**: `fe/e2e-harness` (28 kịch bản, xem README trong thư mục).
