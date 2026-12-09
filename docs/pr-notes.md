# 📋 Ghi chú & Nhắc nhở phối hợp từ các Pull Request

Tài liệu tập trung các **lưu ý giao cắt giữa các thành viên** được trích từ mô tả và review của từng Pull Request, sắp xếp theo **Tuần → Bên (`FE` / `BE` / `NỀN`) → Mã Task đích** để mỗi thành viên khi bắt đầu task của mình có thể mở đúng mục cần đọc.

> **Cách dùng:**
> - Khi mở hoặc review PR có điểm ảnh hưởng đến task khác, thêm dòng `- [ ] ...` vào đúng **Tuần & Mã Task đích** kèm nguồn `(từ PR #<số>)`.
> - Khi đã xác nhận hoặc xử lý xong, đổi `- [ ]` thành `- [x]` và ghi chú PR/commit đã xử lý.

### Mục lục nhanh
- [Tuần 1 (16–22/11)](#-tuần-1-162211)
- [Tuần 2 (23–29/11)](#-tuần-2-232911) — [FE](#-fe) · [BE](#️-be) · [Hạ tầng / Nền](#-hạ-tầng--nền)
- [Tuần 3 (30/11–06/12)](#-tuần-3-30110612) — [FE](#-fe-1) · [BE](#️-be-1) · [Hạ tầng / Nền](#-hạ-tầng--nền-1)
- [Tuần 4 (07/12–13/12)](#-tuần-4-07121312) — [FE](#-fe-2) · [BE](#️-be-2) · [Hạ tầng / Nền](#-hạ-tầng--nền-2)
- [Quy ước chung & Backlog](#-quy-ước-chung--backlog-cả-nhóm)
- [Nguồn PR đã tổng hợp](#-nguồn-pr-đã-tổng-hợp)

---

## 📅 Tuần 1 (16–22/11)

*(Chưa có ghi chú tồn đọng từ các PR Tuần 1.)*

---

## 📅 Tuần 2 (23–29/11)

### 🎨 FE

#### `W2-FE1` — Ứng tuyển & Duyệt Hồ sơ Gia sư *(Nam)*
- [ ] **Form ứng tuyển (`POST /api/tutors/apply`)** *(từ PR #10)*:
  - Thêm ô `matKhau` (8–72 ký tự) để BE tạo luôn tài khoản ứng viên (`tenDangNhap = soDienThoai`, không tự đăng nhập).
  - Tách mục "Trường / chuyên ngành" thành 3 trường bắt buộc riêng biệt: `truongDaoTao`, `chuyenNganh`, `nienKhoa` (khớp Prisma schema).
  - Chọn môn dạy từ danh mục `/api/subjects` kèm mảng cấp học (`capHoc`).
  - Lịch rảnh nhập theo `thu` (`1` = Thứ Hai … `7` = Chủ nhật) + giờ `HH:mm` (`gioBatDau`, `gioKetThuc`).
  - Mỗi giấy tờ năng lực (`hoSoNangLuc`) cần đủ 5 trường bắt buộc: `loai`, `ten`, `noiCap`, `ngayCap`, `tep` (`ngayHetHan` tùy chọn).
- [ ] **Upload tệp khi ứng tuyển** *(từ PR #10)*: Ảnh CCCD (2 mặt), ảnh chân dung và giấy tờ phải tải lên qua API upload (`W2-NỀN`) trước rồi gửi đường dẫn vào form.
  - Cập nhật từ `W2-NỀN` (`feat/w2-nen-storage`): chạy lại `npm run gen:api`. Dùng luồng Presigned Upload URL: gọi `POST /api/storage/upload-url` (`mucDich`, `loaiTep`, `kichThuoc` ≤ 15 MB; ảnh nhận `image/jpeg|png|webp`, `GIAY_TO_NANG_LUC` nhận thêm `application/pdf`) → `PUT` tệp trực tiếp lên `uploadUrl` với header `Content-Type` → gửi `path` vào `POST /api/tutors/apply`.
  - Xem ảnh CCCD / giấy tờ: gọi `POST /api/storage/signed-url` (`{ path }`) lấy `url` tạm 5 phút; nếu trả `404` (ảnh giả của dữ liệu seed) thì hiển thị placeholder.
- [ ] **Chạy lại `gen:api` và xử lý lỗi mới của `POST /api/tutors/apply`** *(từ PR #15)*:
  - Ngày (`ngaySinh`, `ngayCap`, `ngayHetHan`) chỉ nhận `YYYY-MM-DD`; chọn `ONLINE` thì được gửi `khuVucNhanDay: []`.
  - `400` mới: "Cần thẻ sinh viên còn hạn hoặc bằng tốt nghiệp", "Giáo viên cần khai báo đơn vị công tác (TT 29/2024)", "Giáo viên cần nộp bằng/chứng chỉ sư phạm hoặc xác nhận nơi công tác", "Lịch rảnh bị chồng giờ: …", "Ngày cấp giấy tờ không được sau hôm nay".
  - `409` khi trùng CCCD / SĐT / email; `429` khi cùng SĐT gửi quá 5 lần trong 10 phút.
- [ ] **Màn duyệt hồ sơ (NV điều phối)** *(từ PR #15)*: `GET /api/tutors?trangThai=CHO_DUYET` trả hồ sơ mới nộp trước. `POST /api/tutors/:id/review` trả `409` nếu hồ sơ không còn `CHO_DUYET` (NV khác vừa xử lý) → tải lại danh sách. Từ chối bắt buộc `lyDo`; lý do hiện ở `lyDoTuChoi` của chi tiết hồ sơ.

#### `W2-FE2` — Không gian Gia sư: Hồ sơ & Lịch rảnh *(Nam)*
- [ ] **Đổi hình thức dạy sang `ONLINE` (`PATCH /api/tutors/:id`)** *(review PR #10)*: Không gửi `khuVucNhanDay: []` vì DTO hiện có `@ArrayMinSize(1)` sẽ trả `400` (nên bỏ qua trường này khi đổi sang `ONLINE`, trừ khi BE mở lại rule).
  - Cập nhật từ PR #15: BE đã cho phép `khuVucNhanDay: []` (bỏ `minItems`); `TAI_NHA`/`CA_HAI` mà hết khu vực sau cập nhật vẫn trả `400`. Chạy lại `gen:api` sau khi PR merge.
- [ ] **Quyền tự sửa, `null` và tài khoản ngân hàng** *(từ PR #15)*:
  - Gia sư `BI_TU_CHOI` / `NGUNG_HOP_TAC` tự sửa hồ sơ, môn dạy hoặc lịch rảnh → `409` (nên ẩn nút sửa); `CHO_DUYET` / `DANG_HOAT_DONG` / `TAM_NGUNG` sửa được.
  - `PATCH /api/tutors/:id`: gửi `null` vào trường bắt buộc → `400`; trường tùy chọn (`donViCongTac`, `laGiaoVienCongLap`, `thuLaoMongMuon`, `gioiThieu`, `kinhNghiem`) gửi `null` để xóa.
  - `taiKhoanNganHang` luôn trả số đã che (`******6789`); muốn đổi thì gửi đủ `nganHang`, `soTaiKhoan`, `chuTaiKhoan`.
  - `PUT /subjects`, `PUT /availability` thay toàn bộ danh sách; lịch rảnh trả về đã sắp theo `thu` rồi `gioBatDau`.

#### `W2-FE` — Tích hợp Hồ sơ PH–HV & Yêu cầu tìm gia sư *(FE phụ trách luồng PH/YC)*
- [ ] **Chạy lại `npm run gen:api` và xử lý phản hồi mới từ `W2-BE2`** *(từ nhánh `feat/w2-be-parents-students-requests`)*:
  - `openapi.json` đã gỡ `501 Not Implemented` trên 15 operation của `Parents`, `Students`, `Requests` (không đổi cấu trúc DTO).
  - `POST /api/requests/submit`: áp dụng rate limit **2 lớp** (`5 lần / 10 phút` theo SĐT đúng nhánh `loaiDangKy` **và** `20 lần / 10 phút` theo IP) → xử lý `429`. `monHocId` không tồn tại trả `400` (còn ở `POST /api/requests` và `PATCH /api/requests/:id` trả `404`).
  - **TT 29/2024:** Chặn `400` khi cấp học yêu cầu **hoặc bất kỳ học viên nào trong yêu cầu** là `TIEU_HOC` mà chọn môn ngoài nhóm `NANG_KHIEU_KY_NANG` (hoặc không có `TIEU_HOC` trong `capHocApDung`), kể cả khi `PATCH /api/students/:id` đổi `capHoc` sang `TIEU_HOC` lúc HV đang có yêu cầu mở môn văn hóa.
  - `PATCH /api/parents/:id`: đổi SĐT tự đồng bộ `tenDangNhap` (trùng → `409`); gửi `diaChi: null` khi còn yêu cầu `TAI_NHA` đang mở → `400`.
  - `PATCH /api/students/:id`: HV tự đại diện có `taiKhoanId` không được gửi `soDienThoai: null` (`400`); đổi SĐT ở API này **không** đổi `tenDangNhap` (giữ nguyên contract).
  - `PATCH /api/requests/:id` và `PATCH /api/requests/:id/status`: có optimistic locking — nếu trạng thái/nhu cầu vừa bị thay đổi đồng thời sẽ trả `409` → cần tải lại dữ liệu.

---

### ⚙️ BE

#### `W2-C2` — Contract: Phụ huynh, Học viên & Yêu cầu *(Tuấn)*
- [x] **Tái sử dụng Enum `GioiTinh`** *(từ PR #10)*: Import `GioiTinh` (`NAM`, `NU`) từ `be/src/common/enums/gia-su.enum.ts` cho Học viên để tránh sinh 2 schema trùng tên trong `openapi.json`.

- [x] **Contract W2-C2**: 15 operation trên 9 path `/api/parents`, `/api/students`, `/api/requests`; controller hiện chỉ ném `501 Not Implemented`, không có service/business logic/Prisma mới.
- [x] **BE logic — Hai luồng tạo YC** *(xử lý ở `feat/w2-be-parents-students-requests`)*: Public `POST /requests/submit` nhận `{ dangKy, nhuCau }`; discriminator `dangKy.loaiDangKy` là `PHU_HUYNH` hoặc `BAN_THAN`. Tạo nguyên tử tài khoản/hồ sơ/YC MOI, không tự đăng nhập. SĐT trùng tài khoản hoặc hồ sơ PH trả 409, không tự ghép dữ liệu. Private `POST /requests` dùng `nguoiThanhToanId`, 1–4 `hocVienIds` và `nhuCau`; mọi HV cùng một người thanh toán. BAN_THAN từ đủ 18 tuổi, tài khoản quyền PHU_HUYNH gắn HV, chỉ học cho bản thân, không tạo hồ sơ PH giả.
- [x] **BE logic — Quyền sở hữu & metadata** *(xử lý ở `feat/w2-be-parents-students-requests`)*: QUAN_LY chỉ xem, DIEU_PHOI thao tác, PH chỉ dữ liệu mình/con; list/create kiểm tra theo tài khoản qua `hocVienCuaMinh`/`nguoiThanhToanCuaMinh`, không tin ID body/query. PH chỉ hủy YC, không chuyển tiến; PH gửi kênh/NV phụ trách trong create trả 403. Guard hiện có trả 403 cho PH cả khi ID không tồn tại; NV/QL có thể nhận 404. Thời điểm, mã, tài khoản do server quản lý. Không expose ghi chú PH nội bộ qua response chung.
- [x] **BE logic — Tiếp nhận công khai** *(xử lý ở `feat/w2-be-parents-students-requests`)*: Kênh WEBSITE, tự gán DIEU_PHOI đang hoạt động có id nhỏ nhất; không có người nhận trả 409, không tạo dở dữ liệu. PH consent ghi thời điểm ở hồ sơ; BAN_THAN ghi sự kiện đồng ý vào NhatKyThayDoi hiện có. Đã triển khai kiểm tra tuổi/đồng thuận, payer XOR, quan hệ HV, môn đang sử dụng/đúng cấp/TT 29 (kiểm tra cả cấp học HV lẫn nhu cầu), địa chỉ tại nhà, khung giờ không chồng nhau và rate-limit 429 (`RequestSubmitThrottlerGuard`).
- [x] **BE logic & FE — Trạng thái** *(xử lý ở `feat/w2-be-parents-students-requests`)*: Read/filter đủ 7 giá trị Prisma; update chỉ nhận DA_TU_VAN/DANG_TIM_GS/HUY. Điều phối chuyển MOI → DA_TU_VAN → DANG_TIM_GS; PH sở hữu/điều phối hủy từ ba trạng thái đầu, bắt buộc lý do. Nhảy bước/quay ngược/lặp cùng trạng thái/mở lại HUY hoặc nguồn giai đoạn sau trả 409 (kèm optimistic locking chống race condition và ghi `NhatKyThayDoi`). Đích sai hoặc lý do sai trả 400; PH chuyển tiến trả 403. Sửa nhu cầu chỉ ở ba trạng thái đầu.
- [x] **FE — Payload PATCH & nullable**: `PATCH /requests/:id` nhận `{ nhuCau?: { ...trường cần sửa }, nhanVienPhuTrachId? }`. Không gửi nhu cầu ở root. Trường bắt buộc không nhận null khi PATCH; trường nullable được phép xóa bằng null. Backend kiểm tra địa chỉ trên dữ liệu sau merge. Date input chỉ YYYY-MM-DD, từ chối timestamp và ngày lịch không tồn tại.
- [x] **Swagger & Orval**: Đã chạy `openapi:export` và `contract:sync`, sinh được hooks/models/MSW cho 15 operation; union đăng ký giữ literal riêng từng nhánh. Không dùng enumName kế thừa từ base cho literal subtype vì có thể ghi đè schema dùng chung. `fe/src/api/generated/` đang Git-ignore: đầu ra local được xác minh, không commit/force-add và không sửa tay.
- [x] **Review validation**: Chặn phần tử mảng lồng thay vì object, chọn subtype an toàn trước ValidationPipe, dùng allowlist PickType cho public profiles, đóng schema hai nhánh để không nhận dữ liệu trộn. Optional không nullable từ chối null; mật khẩu phải có nội dung; lý do hủy đếm ký tự Unicode; giới tính response NAM/NU/null đã kiểm bằng Ajv và Orval.
- [x] **Kiểm chứng contract**: 279 tests BE pass (179 DTO cases mới); 15 operation/9 path, 291 refs hợp lệ, một schema GioiTinh dùng chung, các paths/schemas cũ giữ nguyên về nội dung. HTTP 400/401/403/404/409/429 dùng ErrorResponseDto hiện có; 429 của submit là contract cho task logic sau, không thêm guard giới hạn tần suất trong W2-C2.

#### `W2-BE2` — Logic Hồ sơ PH-HV & Yêu cầu tìm gia sư (6.1) *(Tuấn)*
- [x] **Đổi SĐT của học viên tự đại diện (`BAN_THAN`)** *(review PR #19)*: `PATCH /api/students/:id` với HV có tài khoản (`taiKhoanId !== null`) đổi `soDienThoai` thì **đồng bộ luôn `TaiKhoan.tenDangNhap`** trong cùng transaction, nhất quán với `PATCH /api/parents/:id`. SĐT mới trùng tên đăng nhập của tài khoản khác hoặc SĐT hồ sơ PH → `409`; gửi `soDienThoai: null` → `400`.
  - FE/CSKH: sau khi đổi SĐT, HV đăng nhập bằng **SĐT mới**; HV do PH đại diện (không có tài khoản) đổi SĐT chỉ sửa liên hệ, không ảnh hưởng đăng nhập.
- [x] **Chống race cross-field khi sửa nhu cầu** *(review PR #19)*: `PATCH /api/requests/:id` khóa thêm `monHocId` + `capHoc` (cùng `hinhThuc` + `diaChi`) khi cập nhật; dữ liệu/trạng thái vừa bị người khác đổi → `409` "Dữ liệu hoặc trạng thái yêu cầu vừa thay đổi, vui lòng tải lại và thử lại" → FE tải lại chi tiết rồi cho sửa tiếp.
- [x] **Rate-limit theo IP không tin `X-Forwarded-For` do client gửi** *(review PR #19)*: `RequestSubmitThrottlerGuard` dùng `req.ip` theo `trust proxy`; số hop cấu hình qua `TRUST_PROXY_HOPS` (mặc định `1`). Xem mục `W2-NỀN` bên dưới để đặt giá trị trên Render.
- [x] **Gom helper `chuanHoaEmail`** *(review PR #19)*: chuyển về `be/src/common/chuan-hoa.ts`, dùng chung cho parents/students/requests.


#### `W2-BE1` — Logic Hồ sơ Gia sư, Môn dạy, Lịch rảnh & Duyệt *(Đức)*
- [x] **Khóa mã hóa CCCD & STK ngân hàng** *(từ PR #10)*: Schema lưu `cccdMaHoa`, `cccdHmac`, `taiKhoanNganHangMaHoa` → bổ sung biến môi trường khóa mã hóa vào `be/.env.example` và báo Duy cấu hình trên Render.
  - Xử lý ở PR #15: `DATA_ENCRYPTION_KEY` (AES-256-GCM) và `DATA_HMAC_KEY` (HMAC-SHA256 cho `cccdHmac`), mỗi khóa base64 32 byte, hai khóa khác nhau. DB dùng chung → cả nhóm và Render (nếu cùng DB) dùng **cùng một cặp khóa**.
- [x] **Nguồn lưu `lyDoTuChoi`** *(review PR #10)*: `TutorDetailDto` có `lyDoTuChoi: string | null`, nhưng bảng `GiaSu` trong `be/prisma/schema.prisma` chưa có cột này → chốt đọc từ `NhatKyThayDoi` hay thêm cột `lyDoTuChoi String?` ở migration Tuần 2.
  - Chốt 23/11: đọc `lyDo` của bản ghi `NhatKyThayDoi` mới nhất (`loaiDoiTuong = 'GiaSu'`, `hanhDong = 'TU_CHOI'`), không thêm cột/migration.
- [x] **Mapping tên trường & sinh mã nội bộ** *(review PR #10)*:
  - Map `MonDayInputDto.capHoc` ↔ cột `MonDay.capLop` trong Prisma.
  - `ngayUngTuyen` map từ `GiaSu.thoiDiemGhiNhanDongY` → nhớ điền khi seed ~15 gia sư và fallback sort `id desc` nếu `null`.
  - Các bảng `MonDay`, `LichRanh`, `HoSoNangLuc` đều có cột `ma String @unique` (không xuất ra DTO) → tự sinh mã duy nhất khi insert DB.
  - Xử lý ở PR #15: mã con sinh từ mã GS (`GS00016-MH01`, `GS00016-LR1-1800-2100`, `GS00016-HS01`); danh sách sort `thoiDiemGhiNhanDongY desc nulls last, id desc`; seed điền đủ ngày nộp.
- [x] **Chốt trạng thái được phép sửa ở `PATCH /api/tutors/:id`** *(review PR #10)*: Xác định rõ gia sư ở trạng thái `NGUNG_HOP_TAC` / `BI_TU_CHOI` / `CHO_DUYET` có được sửa hồ sơ không.
  - Chốt 23/11: `GIA_SU` tự sửa khi `CHO_DUYET` / `DANG_HOAT_DONG` / `TAM_NGUNG`; `BI_TU_CHOI`, `NGUNG_HOP_TAC` → `409`; `DIEU_PHOI` sửa mọi trạng thái. Áp dụng cả `PUT /subjects` và `PUT /availability`.
- [x] **Edge case `khuVucNhanDay: []` khi đổi sang `ONLINE`** *(review PR #10)*: `UpdateTutorDto` kế thừa `@ArrayMinSize(1)` từ `ApplyTutorDto` nên gửi `khuVucNhanDay: []` khi đổi sang `ONLINE` sẽ bị `400` → điều chỉnh điều kiện `@ValidateIf` nếu muốn cho phép xóa mảng, hoặc thống nhất với FE không gửi trường này.
  - Xử lý ở PR #15: cả Apply và Update nhận `[]`; server kiểm tra `TAI_NHA`/`CA_HAI` còn ≥ 1 khu vực trên dữ liệu sau khi gộp.
- [x] **Siết validate `format: 'date'`** *(review PR #10)*: `@IsISO8601({ strict: true })` cho `ngaySinh`, `ngayCap`, `ngayHetHan` đang nhận cả chuỗi có giờ (`2000-08-15T10:00:00Z`) → cân nhắc thêm `@Matches(/^\d{4}-\d{2}-\d{2}$/)` để khớp chặt chuẩn `date`.
  - Xử lý ở PR #15: thêm `@Matches` + `pattern` trong OpenAPI → FE chạy lại `gen:api`.

---

### 🧱 Hạ tầng / Nền

#### `W2-NỀN` — Upload file (Supabase Storage) & Môi trường *(Duy)*
- [x] **Luồng upload tệp cho ứng tuyển** *(từ PR #10)*:
  - Hỗ trợ khách chưa đăng nhập tải ảnh CCCD, chân dung, giấy tờ khi ứng tuyển và trả về đường dẫn lưu Storage.
  - Cấp **Signed URL** khi xem ảnh CCCD / giấy tờ năng lực.
  - Xử lý ở nhánh `feat/w2-nen-storage`: `POST /api/storage/upload-url` (công khai, giới hạn 15 MB, rate limit 20 lần/10 phút) và `POST /api/storage/signed-url` (`QUAN_LY`/`DIEU_PHOI` xem tất cả, `GIA_SU` chỉ xem tệp của mình, path seed không có trên Storage trả `404`). Cấu hình qua `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_STORAGE_BUCKET`.
- [x] **Lưu ý `JsonOnlyMiddleware`** *(review PR #10)*: `AppModule` đang áp dụng `JsonOnlyMiddleware` cho mọi route (`{*duongDan}`). Nếu `/storage/upload` dùng `multipart/form-data`, cần exclude route này (hoặc dùng luồng xin Presigned Upload URL bằng JSON).
  - Xử lý ở nhánh `feat/w2-nen-storage`: dùng luồng Presigned Upload URL bằng JSON nên giữ nguyên `JsonOnlyMiddleware` cho toàn bộ API.
- [ ] **Biến môi trường mã hóa trên Render** *(từ PR #10)*: Thêm khóa mã hóa cho CCCD/STK của `W2-BE1` lên Staging & Production sau khi Đức chốt tên biến trong `be/.env.example`.
- [ ] **Cặp khóa mã hóa dùng chung và chạy seed gia sư** *(từ PR #15)*:
  - Tên biến: `DATA_ENCRYPTION_KEY`, `DATA_HMAC_KEY` (mỗi khóa base64 32 byte, hai khóa khác nhau; lệnh tạo ghi trong `be/.env.example`).
  - DB Supabase dùng chung → tạo **một cặp**, gửi riêng cho cả nhóm (không commit) và đặt cùng cặp đó trên Render nếu Render trỏ cùng DB. Dữ liệu mã hóa bằng khóa khác sẽ không giải mã được; thiếu khóa thì đăng nhập vẫn chạy, API hồ sơ gia sư trả `500`.
  - Có khóa rồi mới chạy `npm run db:seed` (cần cả `SEED_MAT_KHAU_MAU`) → 15 gia sư mẫu, SĐT `0911000001`–`0911000015`. Ảnh seed (`seed/gia-su/GSxxxxx/*.jpg`) chỉ là đường dẫn giả, chưa có tệp trên Storage.
- [ ] **Lưu ý `NguoiThanhToan` cho dữ liệu seed/cũ của Phụ huynh** *(từ `W2-BE2`)*: `UsersService.create` đã tạo kèm `NguoiThanhToan` cho mọi tài khoản `PHU_HUYNH` mới; riêng bản ghi seed `PH00001` (`0900000003`) trong `be/prisma/seed.ts` và các PH cũ tạo trước PR này nếu chưa có `NguoiThanhToan` sẽ trả `nguoiThanhToanId: null` ở `GET /api/parents/me` và cần bổ sung `NguoiThanhToan` trước khi tạo yêu cầu.
- [ ] **Đặt `TRUST_PROXY_HOPS` trên Render** *(từ PR #19)*: Express lấy `req.ip` từ X-Forwarded-For theo số hop proxy tin cậy. Production FE gọi qua Vercel rewrites → Render nên đặt `TRUST_PROXY_HOPS=2` (để trống = `1` thì `req.ip` là IP máy chủ Vercel, mọi khách chung một hạn mức 20 lần/10 phút của `POST /api/requests/submit`). Không đặt cao hơn số hop thật vì client sẽ giả được IP.
  - Kiểm chứng sau khi deploy: log tạm `req.ip` / `req.ips` của một request thật để xác nhận đúng IP client.
  - `StorageUploadThrottlerGuard` (PR #16) vẫn lấy phần tử đầu của X-Forwarded-For → nên chuyển sang `req.ip` cùng lúc đặt biến này.

---

## 📅 Tuần 3 (30/11–06/12)

### 🎨 FE

#### `W3-FE1` — Ghép gia sư, Đề xuất & Lời mời *(Nam)*
- [ ] **API ghép gia sư đã chạy thật** *(từ PR #21 và PR #23)*: 7 endpoint hết trả `501`; `W3-BE1` không đổi `openapi.json` nên chỉ cần `gen:api` từ contract PR #21. Thay mock ở `fe/src/lib/yeu-cau/tutors.ts` (kể cả `tongDiem`, `duDieuKien`): BE tự lọc, tự tính điểm.
- [ ] **Khung giờ của yêu cầu quyết định có gợi ý hay không** *(từ PR #23)*:
  - Gia sư khớp khi số **ngày khác nhau** dạy được ≥ `soBuoiMoiTuan` (hai khung cùng ngày tính 1 buổi). PH khai ít ngày hơn `soBuoiMoiTuan` → luôn 0 gợi ý, nên form YC cần cảnh báo.
  - Cả khung phải nằm trọn trong lịch rảnh (khung `08:00–11:30` cho buổi 90 phút thì gia sư phải rảnh cả 3,5 giờ); khung ngắn hơn `thoiLuongPhut` bị bỏ qua → nên cho nhập khung đúng bằng thời lượng buổi.
  - `diaChi` khi `TAI_NHA`: ngăn bằng dấu phẩy, ví dụ `12 Nguyễn Văn Đậu, Phường Bình Thạnh, TP.HCM` (hoặc có tiền tố Phường/Xã/Quận…). Viết liền không dấu phẩy, không tiền tố thì không khớp khu vực.
- [ ] **`diemPhuHop` (0–100) chỉ để xếp hạng** *(từ PR #23)*: 50% kinh nghiệm (50 + 10 × số lớp đã dạy cùng môn, cùng cấp; tối đa 100) + 30% thù lao (100, trừ 2 điểm mỗi 1% vượt ngân sách; chưa khai = 50) + 20% còn trống lớp. YC không có ngân sách thì bỏ phần thù lao. Gia sư mới đúng ngân sách = 75.
- [ ] **Trạng thái cập nhật "lười"** *(từ PR #23)*: lời mời quá 24 giờ chỉ thành `QUA_HAN` (và YC về `DANG_TIM_GS`) khi có người gọi API đề xuất/lời mời của YC đó; `GET /requests` có thể còn hiện `DA_DE_XUAT` tới lúc đó. Màn chi tiết YC nên gọi `GET /requests/:id/proposals` rồi dùng `trangThaiYeuCau` trong kết quả.
- [ ] **Xử lý lỗi và ảnh** *(từ PR #23)*:
  - `409` khi người khác vừa thao tác (gửi đợt, chọn hồ sơ, nhận lời mời) → tải lại dữ liệu, hiện `message` của BE. Gia sư chưa khai tài khoản nhận thù lao mà `NHAN` → `409`, dẫn tới màn hồ sơ.
  - `anhChanDungUrl` hết hạn sau 5 phút và có thể `null` (ảnh seed, Storage lỗi) → hiện ảnh thay thế, không lưu URL.
  - `lyDo` bắt buộc khi `TU_CHOI`, không được gửi khi `CHON`/`NHAN` (`400`). Không có `loiNhan` và nháp đề xuất phía server.
- [ ] **Tài khoản mẫu sau khi chạy `db:seed`** *(từ PR #23)*: PH/HV `0912000001`–`0912000005` (chưa gửi đợt · 3 hồ sơ chờ PH · chờ gia sư trả lời · gia sư đã nhận · gia sư từ chối), gia sư `09110000xx`; mật khẩu `SEED_MAT_KHAU_MAU`.

### ⚙️ BE

#### `W3-C2` — Contract: Lớp học, Lịch cố định & Sinh buổi *(BE2)*
- [x] **Quy ước `thu` theo chuẩn ISO** *(từ PR #10)*: Thống nhất dùng `1` = Thứ Hai … `6` = Thứ Bảy, `7` = Chủ nhật cho `LichHocCoDinh` để đồng bộ với `LichRanh` (`W2-C1`).
- [x] **Contract W3-C2** *(nhánh `contract/w3-classes-schedules`)*: 7 operation trên 5 path (`/api/classes`, `/api/classes/{id}`, `/api/classes/{id}/trial-result`, `/api/classes/{id}/schedules`, `/api/classes/{id}/schedules/generate`); controller hiện chỉ ném `501 Not Implemented`, không có service/business logic/Prisma mới. `PATCH /classes/:id` và `PATCH /classes/:id/status` đẩy sang Tuần 4.
- [x] **BE logic (`W3-BE2`) — Tạo lớp & kết quả học thử** *(xử lý ở `feat/w3-be-classes-schedules`)*: `POST /api/classes` gộp `loaiTao: HOC_THU | CHINH_THUC` (cả 2 đều đòi hỏi `YeuCau` đang ở `DANG_HOC_THU` sau khi gia sư `NHAN` ở `W3-C1`); nhận 1 mức `hocPhiMoiBuoi` chung cho mọi học viên trong `YeuCau` (bất biến `thuLaoMoiBuoi <= hocPhiMoiBuoi * soHocVien`). Nếu bỏ trống `thoiLuongPhut` mà `YeuCau.thoiLuongPhut` nằm ngoài `[60, 90, 120, 150, 180]` thì trả `400` rõ ràng; nếu `YeuCau.nhanVienPhuTrachId === null` thì tự gán theo `NhanVien` của tài khoản `DIEU_PHOI` đang gọi và gán ngược lên `YeuCau`. `CHINH_THUC` cấm `buoiHocThu`, mở thẳng `DANG_HOC` và chuyển `YeuCau → THANH_CONG`. `POST /api/classes/:id/trial-result` bắt buộc buổi học thử ở trạng thái `DA_DIEN_RA` (nếu chưa thì trả `409`), xử lý `DAT` (100% HP/100% TL, lớp → `DANG_HOC`, YC → `THANH_CONG`) và `KHONG_DAT` (0% HP/50% TL, lớp → `HUY`, YC → `DANG_TIM_GS`).
- [x] **BE logic (`W3-BE2`) — Bẫy `@@unique([lopHocId, thoiGianBatDau])` khi đổi lịch qua lại** *(xử lý ở `feat/w3-be-classes-schedules`)*: Chọn phương án 0 migration — trong `POST /classes/:id/schedules/generate`, slot trùng bản ghi `BuoiHoc` đang `HUY` (`loai = THUONG`, chưa có điểm danh/xác nhận/chi tiết bảng thù lao) sẽ được kiểm tra S05 rồi `UPDATE` tái kích hoạt về `CHUA_DIEN_RA` (đếm vào `soBuoiTaoMoi` + `buoiMoi[]`). Đổi lịch cùng/lùi ngày (`hieuLucTuNgay <= old.hieuLucTuNgay`): xóa bộ cũ nếu chưa sinh buổi nào, trả `400` nếu đã phát sinh buổi học. Mã lịch cố định dùng dạng `${maLop}-LC01..`.
- [x] **FE & BE (`W3-BE2`) — Ẩn giá chéo theo vai trò & S05** *(xử lý ở `feat/w3-be-classes-schedules`)*: Trên `GET /api/classes` và `GET /api/classes/:id`, `hocPhiMoiBuoi` trả `null` cho `GIA_SU` và `thuLaoMoiBuoi` trả `null` cho `PHU_HUYNH` (scope vai trò ghép `AND` chống bypass). Lỗi trùng lịch S05 (`POST /classes`, `POST /classes/:id/schedules/generate`) trả `409` theo `ScheduleConflictErrorDto` (kế thừa `ErrorResponseDto`, thêm `code` + `chiTietTrung[]`, rollback toàn bộ, bắt `23P01` ngoài `$transaction` → `LICH_TRUNG_DB`); cảnh báo đệm di chuyển `< lich_dem_di_chuyen_phut` giữa 2 buổi `TAI_NHA` khác địa điểm trả trong `canhBao[]` ở `200`/`201`.
- [x] **Tuấn xác nhận: gia sư `NHAN` → YC chuyển `DANG_HOC_THU` ngay** *(từ PR #21, điểm 2)*: contract W3-C2 (PR #24) đã chốt `POST /classes` đòi YC ở `DANG_HOC_THU` sau khi gia sư `NHAN`. Đề nghị `/classes` (lớp thử) kiểm YC ở `DANG_HOC_THU`, có đề xuất `CHON` + `NHAN` và gia sư của `PhanCong` đúng là gia sư đó.
- [x] **Tạo `LopHoc` và `PhanCong` CHINH trong cùng giao dịch** *(xử lý ở `feat/w3-be-classes-schedules`)*: gia sư đã `NHAN` mà YC chưa có lớp nào phân công gia sư đó thì đang "giữ chỗ" (tính 1 lớp và chiếm mọi khung của YC). Có `PhanCong` là hết giữ chỗ, lịch thật lấy từ `LichHocCoDinh` / `BuoiHoc`.
- [x] **Dữ liệu lớp mà việc ghép đang đọc** *(xử lý ở `feat/w3-be-classes-schedules`)*:
  - Đã hủy mọi buổi tương lai `CHUA_DIEN_RA` sang `HUY` khi `KHONG_DAT` hoặc đổi lịch cố định; khi `KHONG_DAT` chuyển `GhiDanh → DA_ROI` và chỉ đóng `hieuLucDenNgay` khi `homNay > hieuLucTuNgay` (tránh vi phạm `CHECK`).
- [x] **Khóa khi xếp lịch cho gia sư** *(xử lý ở `feat/w3-be-classes-schedules`)*: giữ đúng thứ tự khóa `YeuCau → GiaSu → HocVien[] (id ASC)` ở `POST /classes`, `YeuCau → LopHoc` ở `trial-result`, và `LopHoc → GiaSu → HocVien[]` ở `generate` để tránh deadlock.
- [x] **Dùng lại được** *(xử lý ở `feat/w3-be-classes-schedules`)*: dùng `docThamSo`/`soKhongAm` (`common/tham-so-nghiep-vu.ts`) đọc `lich_dem_di_chuyen_phut`; kéo `congNgay` + `dauNgayVietNam` lên `common/ngay-gio.ts` dùng chung với `matching`.
- [ ] **Lưu ý cho Tuần 4 (`sessions` & FE)** *(từ `feat/w3-be-classes-schedules`)*: `POST /api/classes/:id/trial-result` bắt buộc buổi học thử đã ở trạng thái `DA_DIEN_RA` (nếu còn `CHUA_DIEN_RA` sẽ trả `409`) — luồng chuyển buổi sang `DA_DIEN_RA` (điểm danh / xác nhận) sẽ triển khai ở Tuần 4.

### 🧱 Hạ tầng / Nền

- [ ] **Chạy `db:seed` lên DB chung** *(từ PR #23)*: seed thêm 5 yêu cầu + đợt đề xuất mẫu (SĐT `0912000001`–`0912000005`), chạy lại không tạo trùng. Cần có gia sư mẫu (xem mục cặp khóa ở Tuần 2) và `SEED_MAT_KHAU_MAU`. Lời mời mẫu có hạn 24 giờ kể từ lúc seed nên chạy sát buổi demo/thử.

---

## 📅 Tuần 4

### ⚙️ BE

#### `W4-BE1` — Logic Buổi học, Điểm danh, Xác nhận & Báo nghỉ *(từ `contract/w4-sessions` — `W4-C1`)*
- [x] **Contract `W4-C1`** *(nhánh `contract/w4-sessions`)*: 8 operation trên `/api/sessions*` (`findAll`, `findOne`, `recordAttendance`, `confirm`, `reportLeave`, `createMakeup`, `updateStatus`, `resolveDispute`); controller hiện chỉ ném `501 Not Implemented`, tái sử dụng `ScheduleConflictErrorDto`, `TravelBufferWarningDto` và `lop-hoc.enum.ts`.
- [ ] **Lọc ghi danh còn hiệu lực trên `OwnershipService` (`DA_ROI` BOLA)**: `OwnershipService.laCuaMinh(..., 'BUOI_HOC', id)` hiện chỉ kiểm `lopHoc.ghiDanh.some(...)` chưa lọc `trangThai = DANG_HOC` / khoảng ngày hiệu lực — `W4-BE1` cần bổ sung để phụ huynh của học viên đã rời lớp không truy cập được buổi tương lai.
- [ ] **Ràng buộc `onDelete: Restrict` & phiếu/bảng `NHAP` khi rời `DA_DIEN_RA`**: Khi `PATCH /sessions/:id/status` chuyển buổi từ `DA_DIEN_RA` sang trạng thái khác lúc chưa khóa tài chính, cần xử lý dọn `ChiTietPhieuHocPhi` / `ChiTietBangThuLao` của phiếu/bảng đang `NHAP` (nếu có) trước khi cập nhật/xóa `DiemDanh` và `XacNhanBuoiHoc` trong cùng transaction.
- [ ] **Khóa tài chính & ẩn giá chéo**: `daKhoaHocPhi` (cấp từng `nguoiThanhToanId` trên `SessionConfirmationItemDto`) = `true` khi gắn `PhieuHocPhi` khác `NHAP` (`DA_PHAT_HANH | THANH_TOAN_MOT_PHAN | DA_THANH_TOAN | QUA_HAN | DA_HUY`); `daKhoaTaiChinh` (cấp buổi trên `SessionDetailDto`) = `true` khi gắn `BangThuLao` (`DA_CHOT | DA_CHI_TRA`) hoặc có bất kỳ `daKhoaHocPhi = true`. Ẩn chéo: `GIA_SU` nhận `donGiaSnapshot = null`, `heSoTinhPhi = null`; `PHU_HUYNH` nhận `thuLaoSnapshot = null`, `kyThuLao = null` và chỉ thấy `diemDanh`/`xacNhan`/số đếm của tài khoản mình.
- [ ] **Học bù (`POST /sessions/:id/makeup`)**: Chỉ cho buổi `THUONG` ở `NGHI_CO_PHEP` hoặc `NGHI_KHONG_PHEP` do `GIA_SU` nghỉ (không bù `HOC_THU`); chốt mốc 14 ngày `day_bu_han_ngay` theo `Asia/Ho_Chi_Minh`, chặn khung giờ vượt `24:00` khi tự cộng `thoiLuongPhut`, và lấy `giaSuThucDayId` + `phanCongThucDayId` từ `PhanCong(CHINH)` hiệu lực tại `ngay`.
## 📅 Tuần 4 (07/12–13/12)

### 🎨 FE

#### `W4-FE2` — Màn Học phí, Phiếu thu & Thù lao *(FE)*
- [ ] **API tài chính đã chạy thật, `openapi.json` không đổi so với contract PR #29** *(từ PR #31)*: chỉ cần `gen:api` từ contract; 14 operation `/billing`, `/payments`, `/payrolls` hết trả `501`.
- [ ] **Nút "Tính học phí & thù lao tháng" bấm lại được** *(từ PR #31)*:
  - Mỗi lần bấm tính lại toàn bộ phiếu/bảng `NHAP` của kỳ (giữ `dieuChinh`, `khauTru`); phiếu `DA_PHAT_HANH`… và bảng `DA_CHOT`… không bị đụng (đếm ở `soPhieuDaKhoa` / `soBangDaKhoa`). Kỳ ở tương lai → `400`.
  - `soBuoiChuaDuDieuKien > 0` nghĩa là còn buổi đã kết thúc nhưng chưa tính được (chưa điểm danh, chưa xác nhận, `PHAN_DOI`, thiếu giá/phân công) → nên hiện cảnh báo trước khi phát hành.
  - Không lập phiếu 0đ. Phiếu `NHAP` không còn dòng nào (và không có điều chỉnh) bị xóa khi tính lại → màn chi tiết có thể gặp `404`, khi đó quay về danh sách.
- [ ] **Phát hành, hủy, quá hạn** *(từ PR #31)*: hạn mặc định ngày 10 tháng sau (tham số `tai_chinh_lich_theo_thang.hanThanhToan`); gửi hạn trước hôm nay → `400`, phiếu tổng 0đ → `409`. Hủy chỉ được phiếu `NHAP`/`DA_PHAT_HANH` chưa có phiếu thu `HOP_LE` (sau hủy `conNo = 0`). `QUA_HAN` được cập nhật mỗi lần gọi `GET /billing/invoices[...]` (không có cron).
- [ ] **Phiếu thu và chi trả** *(từ PR #31)*: `soTien ≤ conNo` (vượt → `409`); `ngayThanhToan` không ở tương lai và không trước ngày phát hành (`400`). Hủy phiếu thu → phiếu học phí tự tính lại `daThanhToan`, `conNo`, trạng thái (trả trong `phieuHocPhi`). Bảng thù lao: `NHAP` → chốt → chi trả (`maGiaoDich` bắt buộc); gia sư thấy cả bảng `NHAP` của mình.

### ⚙️ BE

#### `W4-BE1` — Buổi học, Điểm danh & Báo nghỉ *(Tuấn)*
- [ ] **Phải có `XacNhanBuoiHoc` thì mới tạo được `DiemDanh` và mới được tính tiền** *(từ PR #31)*: `DiemDanh` có khóa ngoại tới `XacNhanBuoiHoc(buoiHocId, nguoiThanhToanId)`. Khi gia sư cập nhật `DA_DIEN_RA`, nên tạo `CHUA_XAC_NHAN` cho từng người thanh toán của lớp. Với buổi `DA_DIEN_RA`, học phí của mỗi người thanh toán chỉ tính khi xác nhận của **chính người đó** là `DA_XAC_NHAN`/`TU_DONG_XAC_NHAN`; thù lao của buổi chỉ tính khi **mọi** xác nhận của buổi đạt điều kiện. Buổi không có dòng xác nhận nào bị coi là chưa đủ điều kiện.
- [ ] **Mốc tự xác nhận 48 giờ tính từ `thoiGianKetThuc` của buổi** *(từ PR #31)*: bảng xác nhận không có cột thời điểm tạo. Lúc tính tiền, billing đổi `CHUA_XAC_NHAN` → `TU_DONG_XAC_NHAN` cho buổi đã kết thúc quá 48 giờ (tham số `buoi_hoc_han_xu_ly_gio.phuHuynhXacNhan`). Đề nghị API PH xác nhận/phản đối dùng cùng mốc này và trả `409` sau mốc.
- [ ] **Billing tự tạo điểm danh cho buổi HV nghỉ không phép** *(từ PR #31)*: buổi `NGHI_KHONG_PHEP` + `benNghi = HOC_VIEN` chưa có điểm danh thì billing tạo `XacNhanBuoiHoc` (`TU_DONG_XAC_NHAN`) + `DiemDanh` (`VANG_KHONG_PHEP`, ghi chú "Tự tạo khi tính học phí…") cho các ghi danh còn hiệu lực → HV 50% học phí, GS 50% thù lao. Báo nghỉ không cần tự tạo điểm danh; nếu sau đó buổi được sửa thành `DA_DIEN_RA` thì điểm danh phải **cập nhật** bản ghi đã có (`@@unique([buoiHocId, hocVienId])`), không `create`.
- [ ] **Sửa buổi đã vào phiếu/bảng** *(từ PR #31)*: buổi có `DiemDanh.chiTietPhieuHocPhi` hoặc `BuoiHoc.chiTietBangThuLao` thuộc phiếu đã phát hành / bảng đã chốt thì tiền đã khóa → nên chặn `409` (sửa sai bằng điều chỉnh kỳ sau). Nếu chỉ thuộc phiếu/bảng `NHAP` thì sửa thoải mái, bấm "Tính" lại là đúng; riêng xóa `DiemDanh` thì phải xóa dòng chi tiết trước (khóa ngoại `Restrict`).

#### `W3-BE2` — Lớp học & kết quả học thử *(Tuấn)*
- [ ] **`BuoiHoc.thuLaoSnapshot` bị billing ghi đè bằng đơn giá** *(từ PR #31)*: `trial-result` đang ghi tiền sau hệ số (`Math.round(thuLaoMoiBuoi * 0.5)` khi `KHONG_DAT`), còn billing coi snapshot là **đơn giá** (A1) và tự nhân hệ số, làm tròn xuống từng buổi, tỷ lệ đọc từ `hoc_thu_khong_dat_thu_lao_phan_tram`. Khi tính tháng, billing ghi lại `thuLaoSnapshot = thuLaoMoiBuoi`, `kyThuLao = kỳ` cho buổi được tính → không cần sửa gấp, chỉ đừng đọc `thuLaoSnapshot` như số tiền.

### 🧱 Hạ tầng / Nền

- [ ] **Dashboard tài chính (`W4-NỀN`, Duy)** *(từ PR #31)*: trạng thái `QUA_HAN` được cập nhật "lười". Trước khi tổng hợp công nợ nên gọi `capNhatPhieuQuaHan(prisma, homNayTaiVietNam())` trong `billing/tai-chinh.common.ts` để số quá hạn không bị trễ. Tổng tiền nên bỏ phiếu `DA_HUY`.
- [ ] **Không có migration** *(từ PR #31)*: dùng đúng schema hiện có, merge không cần `db:deploy`. Chưa seed dữ liệu tài chính mẫu.

---

## 🌐 Quy ước chung & Backlog *(Cả nhóm)*

- [ ] **Phân quyền hồ sơ gia sư (Bảng 9)** *(từ PR #10)*: `QUAN_LY` chỉ xem; sửa và duyệt/từ chối chỉ `DIEU_PHOI` (và `GIA_SU` tự sửa hồ sơ của mình).
- [ ] **Backlog — Nộp lại hồ sơ sau khi bị từ chối** *(từ PR #10)*: Chuyển `BI_TU_CHOI → CHO_DUYET` chưa có API trong MVP, để vào backlog.
- [ ] **Backlog — Đồng ý xử lý DLCN khi đăng ký qua `/api/auth/register`** *(từ `W2-BE2`)*: Tài khoản PH tạo từ `/api/auth/register` hiện có `dongYXuLyDuLieu = null`; `W2-BE2` tạm chỉ chặn `400` khi `dongYXuLyDuLieu === false` để không kẹt luồng tạo HV/YC. Cần bổ sung bước xác nhận đồng ý DLCN ở `/auth/register` hoặc API cập nhật riêng sau MVP.
- [ ] **Backlog — Hủy yêu cầu ở `DA_DE_XUAT` / `DANG_HOC_THU`** *(từ PR #23)*: sơ đồ B1 cho phép nhưng `PATCH /requests/:id/status` hiện chỉ hủy được ở `MOI`, `DA_TU_VAN`, `DANG_TIM_GS`. Nếu mở thêm thì phải đóng lời mời đang chờ gia sư trong cùng giao dịch.

---

## 🔗 Nguồn PR đã tổng hợp

| PR | Mã task | Nhánh | Tác giả | Ngày tạo |
| :---: | :---: | :--- | :--- | :---: |
| [#10](https://github.com/LDukeH/peasy-edu/pull/10) | `W2-C1` | `contract/w2-tutors` | Đức (`broccoli2609`) | 2026-11-22 |
| [#15](https://github.com/LDukeH/peasy-edu/pull/15) | `W2-BE1` | `feat/w2-be-tutors` | Đức (`broccoli2609`) | 2026-11-26 |
| [#19](https://github.com/LDukeH/peasy-edu/pull/19) | `W2-BE2` | `feat/w2-be-parents-students-requests` | Tuấn (`kdr1416`) | 2026-11-29 |
| [#21](https://github.com/LDukeH/peasy-edu/pull/21) | `W3-C1` | `contract/w3-matching` | Đức (`broccoli2609`) | 2026-11-30 |
| [#23](https://github.com/LDukeH/peasy-edu/pull/23) | `W3-BE1` | `feat/w3-be-matching` | Đức (`broccoli2609`) | 2026-12-01 |
| [#31](https://github.com/LDukeH/peasy-edu/pull/31) | `W4-BE2` | `feat/w4-be-billing-payroll` | Đức (`broccoli2609`) | 2026-12-09 |

---

## 📝 Mẫu thêm ghi chú mới

Khi có PR mới cần nhắc các task khác, chỉ cần thêm dòng vào đúng **Tuần → Bên → Mã Task đích** ở trên theo dạng:

```markdown
#### `<MÃ-TASK>` — <Tên task> *(<Người nhận>)*
- [ ] **<Chủ đề ngắn>** *(từ PR #<số>)*: <Nội dung cần xác nhận hoặc lưu ý kỹ thuật>.
```

Và thêm 1 dòng vào bảng [Nguồn PR đã tổng hợp](#-nguồn-pr-đã-tổng-hợp).
