# Kế hoạch triển khai: Học sinh / Phụ huynh tự kết nối trực tiếp Gia sư (Lead/Contact)

> **Trạng thái:** Bản kế hoạch thiết kế & chia việc (chờ duyệt trước khi vẽ Figma và triển khai code).  
> **Phạm vi:** Tài liệu thiết kế kiến trúc DB, BE API, FE App Router, Figma và lộ trình commit. Không thay đổi luồng lớp học, điểm danh, học phí hay thù lao hiện có.

---

## 1. Tóm tắt phạm vi & Ràng buộc bảo mật / dữ liệu

### 1.1. Mô hình nghiệp vụ (Lead / Contact — Không tạo lớp)
- **Luồng chính:**
  1. `PHU_HUYNH` hoặc `HOC_VIEN` đã đăng nhập vào cổng `/gia-dinh` duyệt danh sách Gia sư đủ điều kiện và xem hồ sơ cơ bản.
  2. Gửi `LoiMoiKetNoi` (chọn môn, hình thức học `TAI_NHA` / `ONLINE`, khung giờ mong muốn, lời nhắn).
  3. Gia sư (`GIA_SU`) xem lời mời trong tab **"Kết nối trực tiếp"** tại `/gia-su/loi-moi` và chọn **Đồng ý (`DONG_Y`)** hoặc **Từ chối (`TU_CHOI`)** trong vòng **48 giờ**.
  4. Khi Gia sư chọn `DONG_Y`, hệ thống **mở khóa `SĐT / Zalo / Email` cho cả hai bên** và bắt buộc hiển thị **Thông báo miễn trừ trách nhiệm**:
     > *"Thông tin liên hệ được mở khóa để hai bên tự trao đổi. Việc học ngoài hệ thống (học phí, lịch học, chất lượng giảng dạy) do hai bên tự thỏa thuận và tự chịu trách nhiệm; Trung tâm không quản lý và không chịu trách nhiệm."*
- **Ranh giới tuyệt đối (Non-goals MVP):**
  - **KHÔNG** tạo `YeuCau`, `DeXuatGiaSu`, `LopHoc`, `GhiDanh`, `BuoiHoc`, `DiemDanh`, `PhieuHocPhi`, `PhieuThu`, `BangThuLao`.
  - Miễn phí hoàn toàn ở MVP (`phiMoKhoa = 0`, giữ cột để mở rộng thu phí Lead sau này).
  - Không gộp số liệu kết nối trực tiếp vào báo cáo doanh thu, công nợ hay lớp học; chỉ theo dõi bằng **1 KPI card tách riêng** trên `/dieu-phoi`.

### 1.2. Truy cập, phân quyền & Lưu ý kiến trúc `PHU_HUYNH` / `HOC_VIEN`
- **Bắt buộc đăng nhập:** Mọi API và màn hình `/gia-dinh/tim-gia-su`, `/gia-dinh/ket-noi` đều yêu cầu JWT Cookie Auth (`@ApiCookieAuth()`, **không** gắn `@Public()`). Chưa đăng nhập → BE trả `401 Unauthorized`, FE `RoleGuard` redirect `/login`.
- **Ánh xạ vai trò khớp với codebase hiện tại (`be/src/common/enums/tai-khoan.enum.ts` & `be/prisma/seed.ts`):**
  - Trong MVP hiện tại, bảng `VaiTro` có 4 vai trò: `QUAN_LY`, `DIEU_PHOI`, `GIA_SU`, `PHU_HUYNH` (trong đó `PHU_HUYNH` ghi chú: *"Phụ huynh; học viên dùng chung nhóm giao diện này trong MVP"*).
  - Tài khoản Phụ huynh liên kết `TaiKhoan.phuHuynh` (`PhuHuynh.taiKhoanId`); tài khoản Học viên độc lập liên kết `TaiKhoan.hocVien` (`HocVien.taiKhoanId`), cùng sử dụng `VaiTro.PHU_HUYNH` và portal `/gia-dinh` (giống logic `hocVienCuaMinh` trong `be/src/common/auth/ownership.service.ts`).
  - Do đó:
    - BE guard dùng `@Roles(VaiTro.PHU_HUYNH)` (nếu tương lai tách thêm `VaiTro.HOC_VIEN` chỉ cần bổ sung vào `@Roles(...)` và `RoleGuard`).
    - BE service luôn xác định hồ sơ người gửi từ `user.id` (`TaiKhoan` → `phuHuynh ?? hocVien`), lưu rõ `loaiNguoiGui` (`PHU_HUYNH` | `HOC_VIEN`) cùng FK tương ứng.
    - Yêu cầu người gửi phải có tối thiểu 1 kênh liên hệ (`soDienThoai || zalo || email`); nếu tài khoản `HocVien` trống cả 3 trường thì trả `400 Bad Request` yêu cầu cập nhật trước khi gửi lời mời (tránh tình huống mở khóa không có thông tin liên hệ).

### 1.3. Điều kiện hiển thị Gia sư
- Hiển thị Gia sư thỏa đồng thời:
  - `GiaSu.trangThai = DANG_HOAT_DONG`
  - `GiaSu.choPhepTuKetNoi = true` (mặc định `true`, Gia sư tự bật/tắt tại `/gia-su/ho-so`).
- **Không bắt buộc** `HoSoNangLuc.trangThai = DA_XAC_MINH`. BE trả cờ `daXacMinhHoSo: boolean` (`true` khi có ≥ 1 `HoSoNangLuc` trạng thái `DA_XAC_MINH`) và `soHoSoDaXacMinh: number` để FE hiển thị nhãn **"Đã xác minh"** vs **"Chưa xác minh"**.

### 1.4. Ma trận bảo mật dữ liệu (Ẩn vs Công khai đã đăng nhập vs Mở khóa)

> **Nguyên tắc thực thi BE:** Mọi truy vấn trong module `direct-connections` bắt buộc dùng Prisma `select` whitelist tường minh (tuyệt đối không `include` toàn bộ bảng `GiaSu` / `PhuHuynh` / `HocVien`) và DTO riêng biệt, tách hẳn khỏi `TutorDetailDto` nội bộ.

| Nhóm dữ liệu | Danh sách / Chi tiết GS (`/gia-dinh/tim-gia-su`) | Lời mời trạng thái `DA_GUI` / `TU_CHOI` / `HET_HAN` / `DA_HUY` | Lời mời trạng thái `DONG_Y` (Đã mở khóa 2 chiều) |
|---|---|---|---|
| **Thông tin cơ bản Gia sư**<br>(`id`, `ma`, `hoTen`, `gioiTinh`, `anhChanDung`, `trinhDo`, `truongDaoTao`, `chuyenNganh`, `nienKhoa`, `donViCongTac`, `laGiaoVienCongLap`, `hinhThucDay`, `khuVucNhanDay`, `thuLaoMongMuon`, `gioiThieu`, `kinhNghiem`, `monDay[]`, `lichRanh[]`, `daXacMinhHoSo`, `soHoSoDaXacMinh`) | **Hiển thị** | **Hiển thị** (tóm tắt trong card) | **Hiển thị** |
| **Liên hệ Gia sư**<br>(`soDienThoai`, `zalo`, `email`) | **ẨN** (không có trong payload) | **ẨN** (`lienHeGiaSu: null`) | **MỞ KHÓA** cho Người gửi (`lienHeGiaSu: { hoTen, soDienThoai, zalo, email }`) |
| **Thông tin cơ bản Người gửi**<br>(`loaiNguoiGui`, `hoTen`) | N/A | **Hiển thị** cho Gia sư | **Hiển thị** cho Gia sư |
| **Liên hệ Người gửi (`PHU_HUYNH`/`HOC_VIEN`)**<br>(`soDienThoai`, `zalo`, `email`) | N/A | **ẨN** (`lienHeNguoiGui: null`) | **MỞ KHÓA** cho Gia sư (`lienHeNguoiGui: { loaiNguoiGui, hoTen, soDienThoai, zalo, email }`) |
| **Dữ liệu nhạy cảm & nội bộ**<br>(`cccdMaHoa`, `cccdHmac`, `soCccdDaChe`, `anhCccdMatTruoc`, `anhCccdMatSau`, `taiKhoanNganHangMaHoa`, `taiKhoanNganHang`, `diaChi` chi tiết, `ngaySinh`, `hoSoNangLuc[].tep`, `soLopToiDa`, `nguoiDuyetId`, `dongYXuLyDuLieu`) | **TUYỆT ĐỐI ẨN** | **TUYỆT ĐỐI ẨN** | **TUYỆT ĐỐI ẨN** |

---

## 2. Thiết kế Database (Prisma)

### 2.1. Kiểm tra hiện trạng cột `zalo` trong `be/prisma/schema.prisma`
- `PhuHuynh` (dòng 230): **đã có** `zalo String?`.
- `HocVien` (dòng 248–272): **chưa có** `zalo` → **cần thêm** `zalo String?`.
- `GiaSu` (dòng 287–332): **chưa có** `zalo` và **chưa có** `choPhepTuKetNoi` → **cần thêm** `zalo String?` và `choPhepTuKetNoi Boolean @default(true)`.

### 2.2. Diff đề xuất cho `be/prisma/schema.prisma`

```diff
 enum TrangThaiBangThuLao {
   NHAP
   DA_CHOT
   DA_CHI_TRA
 }
+
+enum LoaiNguoiGuiKetNoi {
+  PHU_HUYNH
+  HOC_VIEN
+}
+
+enum TrangThaiLoiMoiKetNoi {
+  DA_GUI
+  DONG_Y
+  TU_CHOI
+  HET_HAN
+  DA_HUY
+}
```

```diff
 model TaiKhoan {
   ...
   hocVien       HocVien?
   giaSu         GiaSu?
   nhatKyThayDoi NhatKyThayDoi[]
+  loiMoiKetNoiDaGui LoiMoiKetNoi[]
 
   @@index([vaiTroId])
 }
```

```diff
 model PhuHuynh {
   ...
   hocVien        HocVien[]
   nguoiThanhToan NguoiThanhToan?
+  loiMoiKetNoi   LoiMoiKetNoi[]
 
   @@index([nguoiTaoId])
 }
```

```diff
 model HocVien {
   ...
   soDienThoai           String?
   email                 String?
+  zalo                  String?
   diaChi                String?
   taiKhoanId            Int?     @unique
 
   phuHuynh       PhuHuynh?       @relation(fields: [phuHuynhId], references: [id], onDelete: Restrict)
   taiKhoan       TaiKhoan?       @relation(fields: [taiKhoanId], references: [id], onDelete: Restrict)
   nguoiThanhToan NguoiThanhToan?
   yeuCau         YeuCauHocVien[]
   ghiDanh        GhiDanh[]
+  loiMoiKetNoi   LoiMoiKetNoi[]
 
   @@index([phuHuynhId])
 }
```

```diff
 model GiaSu {
   ...
   soDienThoai           String         @unique
   email                 String         @unique
+  zalo                  String?
   diaChi                String
   ...
   trangThai             TrangThaiGiaSu @default(CHO_DUYET)
+  choPhepTuKetNoi       Boolean        @default(true)
   dongYXuLyDuLieu       Boolean?
   ...
   buoiThucDay BuoiHoc[]
   bangThuLao  BangThuLao[]
+  loiMoiKetNoi LoiMoiKetNoi[]
 
   @@index([nguoiDuyetId])
+  @@index([trangThai, choPhepTuKetNoi])
 }
```

```diff
 model MonHoc {
   ...
   monDay MonDay[]
   yeuCau YeuCau[]
   lopHoc LopHoc[]
+  loiMoiKetNoi LoiMoiKetNoi[]
 }
```

```prisma
model LoiMoiKetNoi {
  id                 Int                   @id @default(autoincrement())
  ma                 String                @unique
  nguoiGuiTaiKhoanId Int
  loaiNguoiGui       LoaiNguoiGuiKetNoi
  phuHuynhId         Int?
  hocVienId          Int?
  giaSuId            Int
  monHocId           Int
  capLop             String                // tối đa 50 ký tự
  hinhThuc           HinhThucHoc
  khungGioMongMuon   String
  loiNhan            String?
  trangThai          TrangThaiLoiMoiKetNoi @default(DA_GUI)
  thoiDiemGui        DateTime              @default(now()) @db.Timestamptz(3)
  hanPhanHoi         DateTime              @db.Timestamptz(3)
  thoiDiemPhanHoi    DateTime?             @db.Timestamptz(3)
  thoiDiemMoKhoa     DateTime?             @db.Timestamptz(3)
  lyDoTuChoi         String?
  phiMoKhoa          Int                   @default(0)

  nguoiGuiTaiKhoan TaiKhoan  @relation(fields: [nguoiGuiTaiKhoanId], references: [id], onDelete: Restrict)
  phuHuynh         PhuHuynh? @relation(fields: [phuHuynhId], references: [id], onDelete: Restrict)
  hocVien          HocVien?  @relation(fields: [hocVienId], references: [id], onDelete: Restrict)
  giaSu            GiaSu     @relation(fields: [giaSuId], references: [id], onDelete: Restrict)
  monHoc           MonHoc    @relation(fields: [monHocId], references: [id], onDelete: Restrict)

  @@index([nguoiGuiTaiKhoanId, trangThai, thoiDiemGui])
  @@index([giaSuId, trangThai, thoiDiemGui])
  @@index([trangThai, hanPhanHoi])
  @@index([trangThai, thoiDiemMoKhoa])
  @@index([phuHuynhId])
  @@index([hocVienId])
  @@index([monHocId])
}
```

### 2.3. Ràng buộc SQL bổ sung trong file migration (PostgreSQL)
Để chống race condition khi 2 request gửi đồng thời và đảm bảo toàn vẹn khóa ngoại người gửi, bổ sung 2 câu lệnh SQL thủ công vào cuối `migration.sql` (sau khi Prisma sinh DDL):

```sql
-- 1. Chống spam cấp DB: tối đa 1 lời mời DA_GUI cho mỗi cặp (nguoiGuiTaiKhoanId, giaSuId)
CREATE UNIQUE INDEX "LoiMoiKetNoi_unique_active_pair_idx"
  ON "LoiMoiKetNoi" ("nguoiGuiTaiKhoanId", "giaSuId")
  WHERE "trangThai" = 'DA_GUI';

-- 2. Toàn vẹn loại người gửi: đúng 1 trong 2 FK (phuHuynhId hoặc hocVienId) khác NULL
ALTER TABLE "LoiMoiKetNoi"
  ADD CONSTRAINT "LoiMoiKetNoi_sender_profile_chk"
  CHECK (
    ("loaiNguoiGui" = 'PHU_HUYNH' AND "phuHuynhId" IS NOT NULL AND "hocVienId" IS NULL)
    OR
    ("loaiNguoiGui" = 'HOC_VIEN' AND "hocVienId" IS NOT NULL AND "phuHuynhId" IS NULL)
  );
```

### 2.4. Lý do thiết kế khóa ngoại & lưu ý Migration
- **Vì sao dùng đồng thời `nguoiGuiTaiKhoanId` + (`phuHuynhId` / `hocVienId`)?**
  - `nguoiGuiTaiKhoanId` (NOT NULL) đại diện cho tài khoản thực hiện gửi, giúp kiểm tra quyền sở hữu (`nguoiGuiTaiKhoanId === user.id`), đánh partial unique index chống trùng cặp và đếm quota tối đa **5 lời mời `DA_GUI`** cực gọn mà không phải `OR` trên 2 cột nullable.
  - `phuHuynhId` / `hocVienId` + `loaiNguoiGui` đảm bảo liên kết chặt tới hồ sơ nghiệp vụ để lấy thông tin liên hệ mở khóa mà không phụ thuộc vào suy luận ngầm.
- **Vì sao `khungGioMongMuon` dùng `String` (khác `Json` ở `YeuCau`)?**
  - Đây là luồng Lead/Contact tự trao đổi (không sinh lịch học tự động), nên chuỗi mô tả ngắn (tối đa 300 ký tự, vd. `"Tối Thứ 2, Thứ 4, Thứ 6 (18:30–20:00)"`) tối ưu UX nhập liệu và đọc nhanh cho gia sư.
- **Quy tắc Migration CI (1 BE owner/tuần):**
  - Toàn bộ thay đổi schema gộp vào **1 migration duy nhất** ở mốc commit **C1** trên branch `feat/direct-connect`, do 1 BE owner chịu trách nhiệm tạo và chạy.
  - Không chạy `npm run db:migrate` khi chưa được phân công/phê duyệt.

---

## 3. Thiết kế Backend API (NestJS + Swagger)

Tạo module mới: `be/src/modules/direct-connections/` (Swagger tag: `DirectConnections`, prefix: `/api/direct-connections`) tách biệt khỏi `matching` (đề xuất của Trung tâm) và `tutors` (quản trị nội bộ).  
Sinh mã nghiệp vụ theo chuẩn `be/src/common/ma-nghiep-vu.ts`: tiền tố `KN`, độ rộng 5 (`KN00001`), bọc `thuLaiKhiTrungMa`.  
Mọi chuyển trạng thái (`TAO`, `DONG_Y`, `TU_CHOI`, `DA_HUY`, đổi `choPhepTuKetNoi`) đều ghi `NhatKyThayDoi`.

### 3.1. Bảng tổng hợp Endpoints

| # | Method & Path | Guard / Roles | Mô tả nghiệp vụ |
|---|---|---|---|
| 1 | `GET /api/direct-connections/tutors` | JWT Cookie + `@Roles(PHU_HUYNH)` | Danh sách GS có `trangThai = DANG_HOAT_DONG` & `choPhepTuKetNoi = true`. Hỗ trợ lọc + phân trang. Không trả PII. |
| 2 | `GET /api/direct-connections/tutors/:id` | JWT Cookie + `@Roles(PHU_HUYNH)` | Chi tiết cơ bản GS (kèm `monDay`, `lichRanh`, cờ `daXacMinhHoSo`, `loiMoiDangChoId`). Không trả PII. |
| 3 | `POST /api/direct-connections` | JWT Cookie + `@Roles(PHU_HUYNH)` | Gửi `LoiMoiKetNoi` mới (`hanPhanHoi = now + 48h`, `phiMoKhoa = 0`). Chạy lazy-expire ngoài transaction, sau đó khóa `pg_advisory_xact_lock` + check chống spam trong `$transaction`. |
| 4 | `GET /api/direct-connections/sent` | JWT Cookie + `@Roles(PHU_HUYNH)` | Danh sách lời mời đã gửi của tài khoản hiện tại. Lazy-expire trước khi đọc. Chỉ mở khóa `lienHeGiaSu` khi `DONG_Y`. |
| 5 | `PATCH /api/direct-connections/:id/cancel` | JWT Cookie + `@Roles(PHU_HUYNH)` + Ownership (`nguoiGuiTaiKhoanId === user.id`) | Hủy lời mời (`DA_GUI` → `DA_HUY`) bằng `updateMany` có điều kiện (`id`, `trangThai = 'DA_GUI'`, `hanPhanHoi > now`), `count !== 1` → `409`; giải phóng ngay quota 5 lời mời. |
| 6 | `GET /api/direct-connections/received` | JWT Cookie + `@Roles(GIA_SU)` | Danh sách lời mời kết nối trực tiếp gửi tới Gia sư đang đăng nhập. Lazy-expire trước khi đọc. Chỉ mở khóa `lienHeNguoiGui` khi `DONG_Y`. |
| 7 | `PATCH /api/direct-connections/:id/respond` | JWT Cookie + `@Roles(GIA_SU)` + Ownership (`giaSu.taiKhoanId === user.id`) | Gia sư phản hồi `DONG_Y` (set `thoiDiemMoKhoa = now`, trả ngay `lienHeNguoiGui`) hoặc `TU_CHOI` (`lyDoTuChoi?`) bằng `updateMany` có điều kiện (`id`, `trangThai = 'DA_GUI'`, `hanPhanHoi > now`), `count !== 1` → `409`. |
| 8 | `GET /api/tutors/me` *(cập nhật)* | JWT Cookie + `@Roles(GIA_SU)` | Bổ sung `choPhepTuKetNoi: boolean` và `zalo: string \| null` vào `TutorDetailDto`. |
| 9 | `PATCH /api/tutors/:id` *(cập nhật)* | JWT Cookie + `@Roles(DIEU_PHOI, GIA_SU)` + `@CuaMinh('GIA_SU')` | Bổ sung `choPhepTuKetNoi?: boolean` và `zalo?: string \| null` vào `UpdateTutorDto`. Ghi nhật ký khi đổi `choPhepTuKetNoi`. |
| 10 | `GET /api/reports/dashboard` *(cập nhật)* | JWT Cookie + `@Roles(QUAN_LY, DIEU_PHOI)` | Lazy-expire `LoiMoiKetNoi` quá 48h + bổ sung nhánh tách riêng `nghiepVu.ketNoiTrucTiep` (không đụng `taiChinh`). |

### 3.2. Chi tiết Request / Response DTO

#### 1) `GET /api/direct-connections/tutors`
- **Query (`ListDirectTutorsQueryDto`):**
  - `monHocId?: number` (int, min 1)
  - `capLop?: string` (vd. `"Lớp 8"`, `"THPT"`)
  - `hinhThucDay?: HinhThucDay` (`TAI_NHA` | `ONLINE` | `CA_HAI` — nếu lọc `TAI_NHA` thì match GS có `hinhThucDay IN [TAI_NHA, CA_HAI]`; tương tự cho `ONLINE`)
  - `khuVuc?: string` (match `khuVucNhanDay` chứa chuỗi)
  - `daXacMinh?: boolean` (`true`: chỉ GS có ≥ 1 `HoSoNangLuc.trangThai = DA_XAC_MINH`)
  - `thuLaoToiDa?: number` (int, ≥ 0)
  - `tuKhoa?: string` (tìm không phân biệt hoa thường trên `hoTen`, `truongDaoTao`, `chuyenNganh`)
  - `page?: number` (mặc định `1`), `pageSize?: number` (mặc định `12`, tối đa `50`)
- **Response (`DirectTutorListResponseDto`):**
  ```ts
  {
    items: DirectTutorSummaryDto[]; // KHÔNG có soDienThoai, email, zalo, cccd*, taiKhoanNganHang*, diaChi
    total: number;
    page: number;
    pageSize: number;
  }
  ```
  Trong đó `DirectTutorSummaryDto`:
  `id`, `ma`, `hoTen`, `gioiTinh`, `anhChanDung`, `trinhDo`, `truongDaoTao`, `chuyenNganh`, `hinhThucDay`, `khuVucNhanDay`, `thuLaoMongMuon`, `kinhNghiem`, `monDay: MonDayDto[]`, `daXacMinhHoSo: boolean`, `soHoSoDaXacMinh: number`, `trangThaiLoiMoiHienTai: TrangThaiLoiMoiKetNoi | null`.

#### 2) `GET /api/direct-connections/tutors/:id`
- **Response (`DirectTutorDetailDto extends DirectTutorSummaryDto`):**
  Bổ sung: `nienKhoa`, `donViCongTac`, `laGiaoVienCongLap`, `gioiThieu`, `lichRanh: LichRanhDto[]`, `loiMoiDangChoId: number | null`.  
  *(Tuyệt đối không trả `hoSoNangLuc[].tep`, `cccd*`, `taiKhoanNganHang*`, `soDienThoai`, `email`, `zalo`, `diaChi`, `ngaySinh`.)*

#### 3) `POST /api/direct-connections`
- **Request (`CreateDirectConnectionDto`):**
  ```ts
  {
    giaSuId: number;          // @IsInt @Min(1)
    monHocId: number;         // @IsInt @Min(1)
    capLop: string;           // @IsString @IsNotEmpty @MaxLength(50)
    hinhThuc: HinhThucHoc;    // @IsEnum(HinhThucHoc) — TAI_NHA | ONLINE
    khungGioMongMuon: string; // @IsString @IsNotEmpty @MaxLength(300)
    loiNhan?: string;         // @IsOptional @IsString @MaxLength(1000)
  }
  ```
- **Response (`201 Created` — `DirectConnectionSenderItemDto`):** xem mục (4) với `lienHeGiaSu: null`, `mienTruTrachNhiem: null`.

#### 4) `GET /api/direct-connections/sent`
- **Query (`ListDirectConnectionsQueryDto`):** `trangThai?: TrangThaiLoiMoiKetNoi`, `page?: number`, `pageSize?: number`.
- **Response (`DirectConnectionSenderListDto`):**
  ```ts
  {
    soDangCho: number;   // số lời mời DA_GUI hiện tại (0..5)
    gioiHanDangCho: 5;
    items: DirectConnectionSenderItemDto[];
    total: number;
    page: number;
    pageSize: number;
  }
  ```
  Mỗi `DirectConnectionSenderItemDto` gồm:
  `id`, `ma`, `trangThai`, `capLop`, `hinhThuc`, `khungGioMongMuon`, `loiNhan`, `thoiDiemGui`, `hanPhanHoi`, `thoiDiemPhanHoi`, `thoiDiemMoKhoa`, `lyDoTuChoi`, `phiMoKhoa`, `monHoc: { id, ma, ten }`, `giaSu: { id, ma, hoTen, anhChanDung, trinhDo, truongDaoTao, daXacMinhHoSo }`, `lienHeGiaSu: UnlockedContactDto | null` *(chỉ non-null khi `trangThai === 'DONG_Y'`)*, `mienTruTrachNhiem: string | null` *(chỉ non-null khi `trangThai === 'DONG_Y'`)*.

#### 5) `GET /api/direct-connections/received` & `PATCH /api/direct-connections/:id/respond`
- **Respond Request (`RespondDirectConnectionDto`):**
  ```ts
  {
    hanhDong: 'DONG_Y' | 'TU_CHOI';
    lyDoTuChoi?: string; // tùy chọn khi TU_CHOI, @MaxLength(500)
  }
  ```
- **Response item (`DirectConnectionTutorItemDto`):**
  `id`, `ma`, `trangThai`, `capLop`, `hinhThuc`, `khungGioMongMuon`, `loiNhan`, `thoiDiemGui`, `hanPhanHoi`, `thoiDiemPhanHoi`, `thoiDiemMoKhoa`, `lyDoTuChoi`, `phiMoKhoa`, `monHoc: { id, ma, ten }`, `nguoiGui: { loaiNguoiGui: LoaiNguoiGuiKetNoi, hoTen: string }`, `lienHeNguoiGui: UnlockedSenderContactDto | null` *(chỉ non-null khi `trangThai === 'DONG_Y'`: `{ loaiNguoiGui, hoTen, soDienThoai, zalo, email }`)*, `mienTruTrachNhiem: string | null` *(chỉ non-null khi `trangThai === 'DONG_Y'`)*.

#### 6) Cập nhật `GET /api/reports/dashboard` (`be/src/modules/reports/dto/dashboard.dto.ts`)
- Thêm DTO con trong `DashboardOperationsDto` (`nghiepVu`):
  ```ts
  export class DashboardDirectConnectionsDto {
    @ApiProperty({ type: 'integer', description: 'Số lượt kết nối trực tiếp đã mở khóa (DONG_Y) trong kỳ kyThang theo giờ Việt Nam' })
    daMoKhoaTrongKy: number;

    @ApiProperty({ type: 'integer', description: 'Tổng số lượt kết nối trực tiếp đã mở khóa lũy kế' })
    tongDaMoKhoa: number;

    @ApiProperty({ type: 'integer', description: 'Số lời mời kết nối trực tiếp đang ở trạng thái DA_GUI (chưa quá hạn 48h)' })
    dangChoPhanHoi: number;
  }
  ```
- `DashboardOperationsDto` thêm trường `ketNoiTrucTiep: DashboardDirectConnectionsDto`.
- `ReportsService.dongBoTrangThaiTruocKhiDem(bayGio, homNay)` chạy thêm `prisma.loiMoiKetNoi.updateMany({ where: { trangThai: 'DA_GUI', hanPhanHoi: { lte: bayGio } }, data: { trangThai: 'HET_HAN' } })`.
- `DashboardFinanceDto` (`taiChinh`) **giữ nguyên 100%**, không trộn doanh thu hay phiếu học phí.

### 3.3. Cơ chế Lazy-Expire 48h, Anti-Spam & Chuyển trạng thái nguyên tử
- **Helper dùng chung `capNhatLoiMoiKetNoiHetHan(db, filter, bayGio)`:**
  - Chạy `updateMany({ where: { ...filter, trangThai: 'DA_GUI', hanPhanHoi: { lte: bayGio } }, data: { trangThai: 'HET_HAN' } })` trước mọi thao tác đọc (`tutors`, `sent`, `received`, `dashboard`) và **NGOÀI, TRƯỚC `prisma.$transaction`** (commit riêng) ở các thao tác ghi (`create`, `cancel`, `respond`).
  - **Bắt buộc chạy ngoài `$transaction`:** nếu gộp vào trong transaction rồi throw `409 Conflict` (vượt quota, trùng cặp, quá hạn 48h), transaction rollback sẽ hủy mất bước chuyển `HET_HAN`.
  - Không cần cron job ở MVP, tận dụng index `@@index([trangThai, hanPhanHoi])`.
- **Chống spam trong `POST /api/direct-connections`:**
  1. **Ngoài & trước transaction:** gọi `capNhatLoiMoiKetNoiHetHan` cho `nguoiGuiTaiKhoanId` (commit riêng).
  2. **Đầu `prisma.$transaction`:** gọi `SELECT pg_advisory_xact_lock(nguoiGuiTaiKhoanId)` để khóa tuần tự các request gửi song song từ cùng một tài khoản, đảm bảo kiểm tra quota 5 không bị race condition.
  3. Kiểm tra trùng cặp `(nguoiGuiTaiKhoanId, giaSuId)` với `trangThai = 'DA_GUI'` → nếu có, throw `409 Conflict` (kết hợp bắt `P2002` từ partial unique index).
  4. Đếm `count({ where: { nguoiGuiTaiKhoanId, trangThai: 'DA_GUI' } })` → nếu `>= 5`, throw `409 Conflict`.
- **Chuyển trạng thái nguyên tử cho `PATCH /:id/cancel` và `PATCH /:id/respond`:**
  1. **Ngoài & trước transaction:** chạy lazy-expire (`capNhatLoiMoiKetNoiHetHan`) cho bản ghi `id` (commit riêng) và kiểm tra quyền sở hữu (`nguoiGuiTaiKhoanId === user.id` với `cancel`; `giaSu.taiKhoanId === user.id` với `respond`, sai → `403`, không tồn tại → `404`).
  2. Thực hiện cập nhật bằng `updateMany` có điều kiện:
     ```ts
     where: { id, trangThai: 'DA_GUI', hanPhanHoi: { gt: bayGio } }
     ```
  3. Nếu `result.count !== 1` → trả `409 Conflict` (chống race condition khi 2 bên thao tác cùng lúc hoặc đúng thời điểm quá hạn 48h). Nếu `count === 1` → ghi `NhatKyThayDoi` và trả bản ghi mới nhất.

### 3.4. Bảng mã lỗi nghiệp vụ (HTTP Status & Thông báo chuẩn `ErrorResponseDto`)

| Tình huống | HTTP Status | Thông báo (`message`) đề xuất |
|---|---|---|
| Chưa đăng nhập / token hết hạn | `401 Unauthorized` | `Phiên đăng nhập không hợp lệ hoặc đã hết hạn` |
| Sai vai trò (vd. `DIEU_PHOI` gọi gửi kết nối, hoặc `PHU_HUYNH` gọi `/received`) | `403 Forbidden` | `Bạn không có quyền thực hiện thao tác này` |
| Tài khoản `PHU_HUYNH` chưa liên kết hồ sơ `PhuHuynh` hoặc `HocVien` | `403 Forbidden` | `Tài khoản chưa liên kết hồ sơ phụ huynh hoặc học viên` |
| Người gửi hủy / Gia sư phản hồi lời mời không thuộc sở hữu mình | `403 Forbidden` | `Bạn không có quyền thao tác với lời mời kết nối này` |
| Người gửi không có bất kỳ kênh liên hệ nào (`soDienThoai`, `zalo`, `email` đều rỗng) | `400 Bad Request` | `Vui lòng cập nhật ít nhất một kênh liên hệ (SĐT, Zalo hoặc Email) trước khi gửi lời mời` |
| Môn học không tồn tại, đã ngừng sử dụng, hoặc gia sư không dạy môn đó | `400 Bad Request` | `Gia sư hiện không nhận dạy môn học đã chọn` |
| Hình thức học (`TAI_NHA`/`ONLINE`) không tương thích với `hinhThucDay` của gia sư | `400 Bad Request` | `Hình thức học không phù hợp với hình thức nhận dạy của gia sư` |
| Gia sư không tồn tại, không `DANG_HOAT_DONG`, hoặc đã tắt `choPhepTuKetNoi` | `404 Not Found` (GET) / `409 Conflict` (POST) | `Gia sư hiện không nhận lời mời kết nối trực tiếp` |
| Đã có 1 lời mời `DA_GUI` giữa tài khoản này và gia sư này | `409 Conflict` | `Bạn đã gửi lời mời đang chờ phản hồi cho gia sư này` |
| Tài khoản đã đạt tối đa 5 lời mời `DA_GUI` cùng lúc | `409 Conflict` | `Bạn chỉ được giữ tối đa 5 lời mời kết nối đang chờ phản hồi cùng lúc` |
| Lời mời đã quá hạn 48 giờ khi bấm Hủy hoặc Đồng ý/Từ chối | `409 Conflict` | `Lời mời kết nối đã hết hạn sau 48 giờ` |
| Lời mời không còn ở trạng thái `DA_GUI` (đã hủy / đã đồng ý / đã từ chối) | `409 Conflict` | `Lời mời kết nối đã được xử lý trước đó` |

---

## 4. Thiết kế Frontend (Next.js App Router)

### 4.1. Thay đổi Layout & Điều hướng
- **`fe/src/app/(family)/layout.tsx`:**
  - Giữ `RoleGuard allowedRoles={[VaiTro.PHU_HUYNH]}` (hiện đã bao gồm cả tài khoản `HocVien` dùng chung role MVP; khi chưa đăng nhập tự redirect `/login`).
  - *(Nếu sau này BE tách thêm `VaiTro.HOC_VIEN`, chỉ cần thêm vào `allowedRoles`.)*
- **`fe/src/components/layout/app-sidebar.tsx` (`PORTAL_NAV.family`):**
  - Thêm nhóm điều hướng tách rõ quy trình tự kết nối khỏi quy trình qua Trung tâm:
    - Nhóm `GIA ĐÌNH`: giữ nguyên 4 mục hiện tại (`Yêu cầu tìm gia sư`, `Chọn gia sư`, `Lịch & báo nghỉ`, `Học phí`).
    - Nhóm `TỰ KẾT NỐI GIA SƯ`:
      - `Tìm gia sư` → `/gia-dinh/tim-gia-su` (`Search`)
      - `Kết nối trực tiếp` → `/gia-dinh/ket-noi` (`Link2`)

### 4.2. Danh sách Route & Component mới / cập nhật

| Route | Loại | Files dự kiến | Chức năng chính |
|---|---|---|---|
| `/gia-dinh/tim-gia-su` | **Mới** | `fe/src/app/(family)/gia-dinh/tim-gia-su/page.tsx`<br>`fe/src/components/ket-noi/tim-gia-su-view.tsx`<br>`fe/src/components/ket-noi/direct-tutor-card.tsx`<br>`fe/src/components/ket-noi/direct-tutor-detail-modal.tsx`<br>`fe/src/components/ket-noi/send-connection-modal.tsx` | Danh sách GS đủ điều kiện (`DANG_HOAT_DONG` + `choPhepTuKetNoi = true`), thanh lọc (môn học, cấp lớp, hình thức dạy, khu vực, xác minh hồ sơ, mức phí tối đa, từ khóa), badge **"Đã xác minh"** / **"Chưa xác minh"**, modal xem chi tiết cơ bản (có hộp khóa liên hệ), modal gửi `LoiMoiKetNoi` (gồm chọn môn, `capLop` tối đa 50 ký tự, hình thức, khung giờ mong muốn, lời nhắn). |
| `/gia-dinh/ket-noi` | **Mới** | `fe/src/app/(family)/gia-dinh/ket-noi/page.tsx`<br>`fe/src/components/ket-noi/ket-noi-da-gui-view.tsx`<br>`fe/src/components/ket-noi/unlocked-contact-box.tsx` | Theo dõi lời mời đã gửi + chỉ báo quota `X/5 đang chờ`, lọc theo tab trạng thái, đếm ngược hạn 48h, nút **Hủy lời mời** (modal xác nhận) khi `DA_GUI`, hiển thị **`UnlockedContactBox` + Banner miễn trừ trách nhiệm** khi `DONG_Y`. |
| `/gia-su/loi-moi` | **Sửa** | `fe/src/components/gia-su/loi-moi-list-view.tsx`<br>`fe/src/components/gia-su/loi-moi-truc-tiep-tab.tsx` | Bổ sung thanh chuyển 2 nguồn ở cấp cao nhất: **"Từ Trung tâm"** (giữ nguyên logic hiện có) và **"Kết nối trực tiếp"** (hỗ trợ `?nguon=truc-tiep`). Trong tab Kết nối trực tiếp: filter con theo trạng thái, card hiển thị môn học, `capLop`, hình thức, khung giờ mong muốn, lời nhắn (ẩn liên hệ HS/PH khi `DA_GUI`), nút **Đồng ý & Mở khóa** / **Từ chối** (modal nhập lý do tùy chọn), hiển thị **`UnlockedContactBox` + Banner miễn trừ trách nhiệm** khi `DONG_Y`. |
| `/gia-su/ho-so` | **Sửa** | `fe/src/app/gia-su/ho-so/page.tsx` | Thêm trường input `Zalo` (tùy chọn) trong card *Thông tin cá nhân* và **Toggle switch `choPhepTuKetNoi`** (*"Cho phép phụ huynh/học viên tự kết nối trực tiếp"*) trong card phải *Trạng thái hồ sơ*, lưu chung qua `PATCH /api/tutors/:id`. |
| `/dieu-phoi` | **Sửa** | `fe/src/app/(dashboard)/dieu-phoi/page.tsx` | Kết nối `useReportsGetDashboard()` (giữ fallback khi bật mock mode) và bổ sung **1 KPI card tách riêng** *"Lượt kết nối trực tiếp"* (có nhãn phụ *"Ngoài hệ thống lớp học"*, hiển thị số mở khóa trong kỳ + tổng lũy kế & đang chờ phản hồi; không gộp vào doanh thu/lớp học). |

### 4.3. Orval Hooks & Query Invalidation
> **Bắt buộc:** Không chỉnh sửa tay `fe/src/api/generated/*`; mọi hook được sinh tự động bằng `npm run contract:sync` sau khi BE xuất `openapi.json`.

- **Hooks mới dự kiến:**
  - `useDirectConnectionsListTutors` (`GET /api/direct-connections/tutors`)
  - `useDirectConnectionsGetTutorDetail` (`GET /api/direct-connections/tutors/:id`)
  - `useDirectConnectionsCreate` (`POST /api/direct-connections`) → invalidate `ListTutors`, `GetTutorDetail`, `ListSent`
  - `useDirectConnectionsListSent` (`GET /api/direct-connections/sent`)
  - `useDirectConnectionsCancel` (`PATCH /api/direct-connections/:id/cancel`) → invalidate `ListSent`, `ListTutors`
  - `useDirectConnectionsListReceived` (`GET /api/direct-connections/received`)
  - `useDirectConnectionsRespond` (`PATCH /api/direct-connections/:id/respond`) → invalidate `ListReceived`
- **Hooks sẵn có tái sử dụng:**
  - `useSubjectsFindAll` (dropdown môn học trong bộ lọc)
  - `useTutorsFindMe`, `useTutorsUpdate` (toggle `choPhepTuKetNoi` và `zalo` tại `/gia-su/ho-so`)
  - `useReportsGetDashboard` (KPI card tại `/dieu-phoi`)

### 4.4. Ma trận trạng thái UI bắt buộc trên từng màn hình

| Trạng thái | `/gia-dinh/tim-gia-su` | `/gia-dinh/ket-noi` | `/gia-su/loi-moi` (Tab Kết nối trực tiếp) | `/gia-su/ho-so` | `/dieu-phoi` |
|---|---|---|---|---|---|
| **`loading`** | Skeleton grid 6 thẻ GS | Skeleton 3 thẻ lời mời | Skeleton 3 thẻ lời mời | Trạng thái tải nút lưu (`isLoading`) | Skeleton KPI card |
| **`empty`** | *"Không tìm thấy gia sư phù hợp"* + nút *"Xóa bộ lọc"* | *"Chưa gửi lời mời kết nối nào"* + CTA *"Tìm gia sư ngay"* | *"Chưa có lời mời kết nối trực tiếp"* + gợi ý kiểm tra công tắc tại `/gia-su/ho-so` | — | Hiển thị `0` + chú thích `"Chưa có lượt mở khóa trong kỳ"` |
| **`error`** | `Notice tone="error"` + nút *"Thử lại"* | `Notice tone="error"` + thông báo lỗi hủy inline | `Notice tone="error"` + thông báo lỗi phản hồi (vd. quá hạn 48h) | `Notice tone="error"` khi lưu lỗi | `Notice tone="error"` nhẹ (không làm sập dashboard) |
| **`locked`** | Trong Modal chi tiết GS: hộp nền `#f5f8fa` viền `#dce4eb` + icon `Lock`: *"SĐT, Zalo và Email sẽ mở khóa sau khi gia sư đồng ý"* | Card `DA_GUI`: hộp khóa liên hệ + đồng hồ hạn 48h + nút *"Hủy lời mời"* | Card `DA_GUI`: chỉ hiện `Loại người gửi` + `Họ tên`, hộp khóa liên hệ + hạn 48h + 2 nút *Đồng ý* / *Từ chối* | Khi `choPhepTuKetNoi = false`: badge xám *"Đang ẩn khỏi mục Tìm gia sư"* | — |
| **`unlocked + disclaimer`** | Badge *"Đã kết nối"* trên card GS + link *"Xem liên hệ"* sang `/gia-dinh/ket-noi` | Card `DONG_Y`: `UnlockedContactBox` (SĐT / Zalo / Email + nút Copy) **kèm** `DisclaimerCallout` nền `#fff7de` viền `#b2730d` chữ `#7a440a` không thể đóng | Card `DONG_Y`: `UnlockedContactBox` (SĐT / Zalo / Email HS/PH + nút Copy) **kèm** `DisclaimerCallout` giống hệt phía gia đình | Khi `choPhepTuKetNoi = true`: chấm xanh `#116f7c` *"Đang mở nhận kết nối trực tiếp"* | KPI card tách riêng viền nhấn `#116f7c` / badge *"Ngoài lớp học"* |

---

## 5. Kế hoạch thiết kế Figma (Page mới trong `SE100---Gia-sư`)

> **Trạng thái Figma:** Đã hoàn thành 9/9 Frame trên Page mới **`04 · Kết nối trực tiếp (Lead/Contact)`** ([Mở Page Figma](https://www.figma.com/design/LZg8LmKaYFfRGqSFH8gBg3/SE100---Gia-s%C6%B0?node-id=2700-9) · `node-id: 2700:9`), gắn biến từ collection `Theme · Navy Turquoise Blue-gray` và `PeasyEdu` Text/Effect Styles.

### 5.1. Nguyên tắc tổ chức & Token tái sử dụng
- **Vị trí:** Tạo **1 Page mới** trong file Figma `SE100---Gia-sư` đặt tên: **`04 · Kết nối trực tiếp (Lead/Contact)`** (`node-id: 2700:9`). Không chỉnh sửa hay làm xáo trộn các page cũ.
- **Design Tokens đồng bộ 1:1 với `fe/src/app/globals.css`:**
  - Nền canvas: `#f5f8fa`, Surface card: `#ffffff`, Viền: `#dce4eb`, Sidebar: `#075568`, Sidebar active: `#77c5cf` (22%) viền `#8fd9e3` (35%).
  - Brand primary: `#116f7c` (hover `#0e5f6a`, soft `#ddf2f4`), Ink: `#172b4d`, Body: `#33465c`, Muted: `#52677d`.
  - Semantic badges:
    - `Đã xác minh` / `DONG_Y`: nền `#ecfdf3`, chữ `#166534`.
    - `Chưa xác minh` / `HET_HAN` / `DA_HUY`: nền `#eef2f6`, chữ `#52677d`.
    - `DA_GUI` (Chờ phản hồi) & **Banner miễn trừ trách nhiệm**: nền `#fff7de`, chữ `#7a440a`, điểm nhấn/viền `#b2730d`.
    - `TU_CHOI`: nền `#fdeeee`, chữ `#9f2424`.
  - Font: `Be Vietnam Pro` / `Plus Jakarta Sans` (Heading styles sẵn có) & `Inter` (UI/Body), bo góc `8px` (`Radius/Md`) và `12px` (`Radius/Lg`).
- **Components tái sử dụng từ thư viện hiện có:** `PortalShell` (`family`, `tutor`, `coordinator`), `Button` (`default`, `secondary`, `outline`, `destructive`), `Badge`, `Field`, `Modal`, `Notice`, `KPI Card`.
- **Components mới đặc tả riêng cho tính năng (trong Frame `00`, `2700:10`):** `DirectTutorCard` (3 biến thể), `VerificationBadge` (2 trạng thái), `ConnectionStatusBadge` (5 trạng thái), `LockedContactBox`, `UnlockedContactBox` (có nút copy cho SĐT/Zalo/Email), `DisclaimerCallout`, `DirectConnectToggle` (ON/OFF).

### 5.2. Danh sách đầy đủ các Frame đã vẽ (Đối chiếu FE Prompt 3)

| # | Tên Frame | Kích thước | Node ID & Link Figma | Thành phần & Trạng thái thể hiện |
|---|---|---|---|---|
| 1 | `00 — Components & States (Direct Connect)` | `1440 × 1032` | [`2700:10`](https://www.figma.com/design/LZg8LmKaYFfRGqSFH8gBg3/SE100---Gia-s%C6%B0?node-id=2700-10) | Tập hợp đủ 5 `ConnectionStatusBadge`, 2 `VerificationBadge` (*Đã xác minh* / *Chưa xác minh*), 3 biến thể `DirectTutorCard` (bình thường / đã gửi `DA_GUI` / chưa xác minh), `LockedContactBox`, `UnlockedContactBox + DisclaimerCallout`, `DirectConnectToggle` (ON/OFF), mẫu Empty State & Error Notice (409). |
| 2 | `01 — /gia-dinh/tim-gia-su — Danh sách gia sư` | `1440 × 1024` | [`2702:9`](https://www.figma.com/design/LZg8LmKaYFfRGqSFH8gBg3/SE100---Gia-s%C6%B0?node-id=2702-9) | `PortalShell (family)` với nhóm nav *TỰ KẾT NỐI GIA SƯ* active *"Tìm gia sư"*; thanh lọc (Môn, Cấp lớp, Hình thức, Khu vực, Xác minh, Mức phí, Từ khóa); lưới 6 thẻ GS thể hiện cả badge *Đã xác minh* & *Chưa xác minh* và 1 thẻ đã có lời mời `DA_GUI`; không lộ SĐT/Email/Zalo; phân trang. |
| 3 | `02 — /gia-dinh/tim-gia-su — Chi tiết GS (Locked)` | `1440 × 900` | [`2702:254`](https://www.figma.com/design/LZg8LmKaYFfRGqSFH8gBg3/SE100---Gia-s%C6%B0?node-id=2702-254) | Modal/Drawer chi tiết GS trên nền trang tìm kiếm: học vấn, giới thiệu, kinh nghiệm, môn dạy, bảng lịch rảnh hàng tuần, khối **`LockedContactBox`** (che hoàn toàn SĐT/Zalo/Email), nút chính *"Gửi lời mời kết nối"*. |
| 4 | `03 — /gia-dinh/tim-gia-su — Modal gửi lời mời` | `1440 × 900` | [`2703:156`](https://www.figma.com/design/LZg8LmKaYFfRGqSFH8gBg3/SE100---Gia-s%C6%B0?node-id=2703-156) | Modal form: chọn Môn học, nhập/chọn Cấp lớp (`capLop`, tối đa 50 ký tự), chọn Hình thức (`Tại nhà` / `Online`), nhập Khung giờ mong muốn, Lời nhắn, ghi chú miễn phí & hạn phản hồi 48h, chỉ báo quota (`2/5 đang chờ`) + khung minh họa phụ bên cạnh cho trạng thái lỗi vượt quota `5/5` (HTTP 409). |
| 5 | `04 — /gia-dinh/ket-noi — Lời mời đã gửi` | `1440 × 1120` | [`2703:259`](https://www.figma.com/design/LZg8LmKaYFfRGqSFH8gBg3/SE100---Gia-s%C6%B0?node-id=2703-259) | `PortalShell (family)` active *"Kết nối trực tiếp"*; header quota `2/5 đang chờ`; tabs trạng thái; thể hiện cùng lúc 4 trạng thái: (a) Card `DONG_Y` có **`UnlockedContactBox` + `DisclaimerCallout`**, (b) Card `DA_GUI` có `LockedContactBox` + hạn 48h + nút *"Hủy lời mời"*, (c) Card `TU_CHOI` & `HET_HAN`. |
| 6 | `05 — /gia-su/loi-moi — Tab Kết nối trực tiếp` | `1440 × 1080` | [`2704:206`](https://www.figma.com/design/LZg8LmKaYFfRGqSFH8gBg3/SE100---Gia-s%C6%B0?node-id=2704-206) | `PortalShell (tutor)` active *"Lời mời nhận lớp"*; thanh tab cấp 1 (`Từ Trung tâm` \| `Kết nối trực tiếp` active + badge số chờ); filter trạng thái con; (a) Card `DA_GUI` hiển thị môn học, cấp lớp (`capLop`), hình thức, khung giờ, lời nhắn, ẩn liên hệ người gửi + hạn 48h + 2 nút *"Đồng ý & Mở khóa liên hệ"* / *"Từ chối"*, (b) Card `DONG_Y` hiện **`UnlockedContactBox` (HS/PH) + `DisclaimerCallout`**. |
| 7 | `06 — /gia-su/ho-so — Toggle Tự kết nối & Zalo` | `1440 × 960` | [`2704:351`](https://www.figma.com/design/LZg8LmKaYFfRGqSFH8gBg3/SE100---Gia-s%C6%B0?node-id=2704-351) | `PortalShell (tutor)` active *"Hồ sơ của tôi"*; bổ sung trường `Zalo` trong card *Thông tin cá nhân* và công tắc **`Cho phép học sinh tự kết nối`** (ON + chú thích trạng thái OFF) trong card phải *Trạng thái hồ sơ*. |
| 8 | `07 — /dieu-phoi — KPI Lượt kết nối trực tiếp` | `1440 × 900` | [`2705:252`](https://www.figma.com/design/LZg8LmKaYFfRGqSFH8gBg3/SE100---Gia-s%C6%B0?node-id=2705-252) | `PortalShell (coordinator)` active *"Tổng quan"*; khu vực KPI có **1 card tách riêng** *"Lượt kết nối trực tiếp"* gắn nhãn *"Ngoài hệ thống lớp học"* (hiển thị số mở khóa kỳ này + phụ chú lũy kế & đang chờ), tách biệt rõ với 4 KPI vận hành lớp học hiện có. |
| 9 | `08 — Mobile Responsive (390px Key Flows)` | `1440 × 958` | [`2705:365`](https://www.figma.com/design/LZg8LmKaYFfRGqSFH8gBg3/SE100---Gia-s%C6%B0?node-id=2705-365) | Bố trí 3 màn hình `390px` cạnh nhau: (1) `/gia-dinh/tim-gia-su`, (2) `/gia-dinh/ket-noi` (Unlocked + Disclaimer), (3) `/gia-su/loi-moi` (Tab Kết nối trực tiếp). |

---

## 6. Lộ trình Commit, Thứ tự thực hiện & Checklist QA E2E

### 6.1. Lộ trình 4 mốc commit trên 1 branch `feat/direct-connect`

| Mốc commit | Phạm vi thay đổi | Điều kiện Verify bắt buộc |
|---|---|---|
| **C1**<br>*(DB Schema & Seed — 1 BE owner)* | - `be/prisma/schema.prisma`: thêm enum `LoaiNguoiGuiKetNoi`, `TrangThaiLoiMoiKetNoi`, model `LoiMoiKetNoi` (gồm `capLop`), cột `GiaSu.choPhepTuKetNoi`, `GiaSu.zalo`, `HocVien.zalo`, indexes.<br>- 1 file migration duy nhất kèm partial unique index `LoiMoiKetNoi_unique_active_pair_idx` & CHECK constraint.<br>- `be/prisma/seed.ts`: seed dữ liệu mẫu ở đủ 5 trạng thái. | - `npx prisma validate` (trong `be/`)<br>- BE owner chạy & kiểm tra migration trên DB dev/staging<br>- Chạy `prisma migrate dev` lần 2, **không được sinh migration mới**<br>- `npm run test:be` pass |
| **C2**<br>*(BE API + Contract Sync)* | - Module mới `be/src/modules/direct-connections/*` (controller, service, mapper whitelist `select`, DTOs, `*.spec.ts`).<br>- Cập nhật `be/src/modules/tutors/*` (`choPhepTuKetNoi`, `zalo` + unit test).<br>- Cập nhật `be/src/modules/reports/*` (lazy-expire + `nghiepVu.ketNoiTrucTiep` + unit test).<br>- Cập nhật `openapi.json` & `fe/src/api/generated/*` qua `npm run contract:sync` (giữ nguyên `.setTitle('Peasy Edu API')`). | - `vitest run` cho `direct-connections`, `tutors`, `reports`<br>- `npm run lint --workspace=be`<br>- `npm run contract:sync` sạch diff, CI OpenAPI drift pass |
| **C3**<br>*(FE Portal Gia đình)* | - Cập nhật `fe/src/components/layout/app-sidebar.tsx`.<br>- Tạo `fe/src/components/ket-noi/*` (bao gồm `UnlockedContactBox` + `DisclaimerCallout`).<br>- Tạo `/gia-dinh/tim-gia-su` và `/gia-dinh/ket-noi`.<br>- Bổ sung mock handlers/fallback cho chế độ MSW nếu đang dùng. | - `tsc --noEmit` (trong `fe/`)<br>- `eslint` trên các file mới/sửa<br>- Đối chiếu UI với Figma Frame `01`–`04` & `08` |
| **C4**<br>*(FE Portal Gia sư & Dashboard Điều phối)* | - Cập nhật `/gia-su/loi-moi` thêm tab **"Kết nối trực tiếp"** (tái sử dụng `UnlockedContactBox` + `DisclaimerCallout`).<br>- Cập nhật `/gia-su/ho-so` thêm toggle `choPhepTuKetNoi` & input `zalo`.<br>- Cập nhật `/dieu-phoi` nối `useReportsGetDashboard()` + thêm KPI card tách riêng *"Lượt kết nối trực tiếp"*. | - `tsc --noEmit` (trong `fe/`)<br>- `eslint` trên các file mới/sửa<br>- Đối chiếu UI với Figma Frame `05`–`07` |

### 6.2. Checklist QA E2E trước khi release

#### A. Bảo mật & Phân quyền
- [ ] Chưa đăng nhập truy cập `/gia-dinh/tim-gia-su` hoặc `/gia-dinh/ket-noi` → redirect `/login`; gọi trực tiếp API trả `401`.
- [ ] Tài khoản `GIA_SU` / `DIEU_PHOI` / `QUAN_LY` gọi `GET /api/direct-connections/tutors` hoặc `POST /api/direct-connections` → `403`.
- [ ] Tài khoản `PHU_HUYNH` (hồ sơ Phụ huynh) và tài khoản `HocVien` (liên kết `HocVien.taiKhoanId`) đều tìm được GS và gửi lời mời thành công.
- [ ] Kiểm tra tab Network (JSON response) của `GET /tutors`, `GET /tutors/:id`, `GET /sent` (trạng thái `DA_GUI`), `GET /received` (trạng thái `DA_GUI`): **tuyệt đối không có** `soDienThoai`, `email`, `zalo`, `cccd*`, `taiKhoanNganHang*`, `hoSoNangLuc[].tep`.
- [ ] Kiểm tra IDOR: Người gửi A không hủy được lời mời của B (`403`); Gia sư X không đồng ý/từ chối được lời mời gửi cho Y (`403`).

#### B. Điều kiện hiển thị & Xác minh Gia sư
- [ ] Gia sư có `trangThai != DANG_HOAT_DONG` (`CHO_DUYET`, `TAM_NGUNG`, `NGUNG_HOP_TAC`, `BI_TU_CHOI`) không xuất hiện trong `/gia-dinh/tim-gia-su`; gọi trực tiếp `GET /api/direct-connections/tutors/:id` trả `404`, `POST /api/direct-connections` trả `409`.
- [ ] Gia sư vào `/gia-su/ho-so` tắt `choPhepTuKetNoi = false` → biến mất ngay khỏi `/gia-dinh/tim-gia-su` (`GET` trả `404`, `POST` trả `409`); bật lại `true` → xuất hiện lại.
- [ ] Gia sư chưa có `HoSoNangLuc = DA_XAC_MINH` vẫn hiển thị bình thường với nhãn **"Chưa xác minh"**; gia sư có ≥ 1 giấy tờ `DA_XAC_MINH` hiện nhãn **"Đã xác minh"**.

#### C. Chống spam, Hủy & Hết hạn 48h
- [ ] Gửi lời mời lần 2 cho cùng 1 GS khi lời mời trước đang `DA_GUI` → bị chặn `409` (UI disable nút + BE chặn kể cả gọi API trực tiếp / gửi song song).
- [ ] Gửi đủ 5 lời mời `DA_GUI` tới 5 GS khác nhau; lời mời thứ 6 → bị chặn `409`, UI báo rõ giới hạn `5/5`.
- [ ] Người gửi hủy 1 lời mời `DA_GUI` → chuyển `DA_HUY`, quota giảm còn `4/5`, gửi được lời mời mới.
- [ ] Lời mời có `hanPhanHoi <= now` → khi mở `/gia-dinh/ket-noi`, `/gia-su/loi-moi`, hoặc bấm Đồng ý/Hủy đều tự động chuyển `HET_HAN` (lazy-expire), không cho mở khóa liên hệ và tự động giải phóng quota.

#### D. Mở khóa 2 chiều, Miễn trừ trách nhiệm & Cô lập nghiệp vụ
- [ ] Gia sư bấm **Đồng ý** trên tab *"Kết nối trực tiếp"* tại `/gia-su/loi-moi` → lập tức thấy `SĐT / Zalo / Email` của HS/PH + **dòng miễn trừ trách nhiệm**.
- [ ] Người gửi tải lại `/gia-dinh/ket-noi` → thấy trạng thái `Đã đồng ý`, hiển thị `SĐT / Zalo / Email` của Gia sư + **dòng miễn trừ trách nhiệm**.
- [ ] Gia sư bấm **Từ chối** → không mở khóa liên hệ cho bên nào; `lyDoTuChoi` là tùy chọn (bỏ trống vẫn từ chối thành công và không hiện khối lý do trống; nếu có nhập thì hiển thị rõ ở `/gia-dinh/ket-noi`).
- [ ] Kiểm tra DB sau khi `DONG_Y`: **0** bản ghi mới trong `YeuCau`, `DeXuatGiaSu`, `LopHoc`, `BuoiHoc`, `PhieuHocPhi`, `BangThuLao`.
- [ ] Mở `/dieu-phoi`: KPI card **"Lượt kết nối trực tiếp"** tăng đúng `+1`, tách riêng khỏi các KPI lớp học/yêu cầu và không làm đổi số liệu `taiChinh` của `QUAN_LY`.

---

## 7. Giới hạn đã biết (MVP)

- **Quota tính theo tài khoản (`nguoiGuiTaiKhoanId`):** giới hạn 1 lời mời `DA_GUI`/cặp và tối đa 5 lời mời `DA_GUI` áp dụng trên từng tài khoản; nếu Học viên và Phụ huynh dùng 2 tài khoản riêng thì vẫn có thể cùng gửi lời mời tới 1 Gia sư.
- **Không có thông báo ngoài app:** MVP chưa tích hợp SMS, Email, Zalo OA hay Push Notification; hai bên theo dõi lời mời và trạng thái mở khóa khi đăng nhập vào `/gia-dinh/ket-noi` và `/gia-su/loi-moi`.
- **Văn bản tự do của Gia sư có thể chứa liên hệ:** các trường mô tả tự do (`gioiThieu`, `kinhNghiem`) chưa có bộ lọc che SĐT/Zalo/Email tự động ở MVP; cần dựa vào quy trình duyệt hồ sơ hoặc bổ sung bộ lọc sau MVP.
