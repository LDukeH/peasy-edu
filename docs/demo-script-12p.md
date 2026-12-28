# Kịch bản Demo Sản phẩm: Peasy Edu (12 Phút — Thuyết trình trực tiếp trên Website)

> **Mục đích:** Bảo vệ đồ án / Báo cáo cuối kỳ  
> **Hình thức:** Live Demo 100% trên trình duyệt (dùng chính giao diện web thay slide)  
> **Tổng thời lượng:** 12 phút (không tính Q&A)

---

## 0. Chuẩn bị trước giờ G (Pre-flight Checklist — 5 phút trước khi lên trình bày)

### 0.1. Khởi chạy hệ thống
- Đảm bảo `fe/.env.local` đặt `NEXT_PUBLIC_API_MOCKING="false"` (chạy dữ liệu thật từ PostgreSQL/Supabase).
- Chạy 2 terminal từ thư mục gốc `peasy-edu/`:
  ```bash
  npm run dev:be   # http://localhost:4000 (Swagger: http://localhost:4000/api/docs)
  npm run dev:fe   # http://localhost:3000
  ```
- Các tài khoản demo chuyên biệt và bộ dữ liệu liên kết (`YC00020`–`YC00023`, `LP00020`, `HP-2612-0020`, `TL-2612-0020`, `KN00020`–`KN00021`) đã được khởi tạo sẵn trong DB.

### 0.2. Mở sẵn 5 cửa sổ/Profile trình duyệt (tránh mất thời gian đăng xuất/đăng nhập)
Mở 4 Chrome/Edge Profile (hoặc 1 cửa sổ thường + 3 cửa sổ ẩn danh/Profile riêng) và ghim sẵn tab để chuyển bằng `Alt + Tab`.  
**Mật khẩu chung cho cả 4 tài khoản demo:** `Demo@2026`

| Cửa sổ | Vai trò | Tài khoản Demo (Mật khẩu: `Demo@2026`) | Hồ sơ / Mã định danh | URL ghim sẵn |
| :--- | :--- | :--- | :--- | :--- |
| **W1** | Khách (Public) | Không cần đăng nhập | — | `http://localhost:3000` |
| **W2** | Phụ huynh | `0909000003` | Nguyễn Thị Minh Thư (`PH00020`) — HV: Nguyễn Gia Bảo (`HV00020`, Lớp 8) | `http://localhost:3000/gia-dinh/yeu-cau` |
| **W3** | Điều phối viên | `dieuphoi.demo` | Lê Thanh Thảo (`NV011`) | `http://localhost:3000/dieu-phoi` |
| **W4** | Gia sư | `0909000004` | Trần Minh Quân (`GS00030` — Đang hoạt động, Toán & Tiếng Anh) | `http://localhost:3000/gia-su` |
| **W5** | Quản lý & Kỹ thuật | `quanly.demo` | Nguyễn Hoàng Minh (`NV010`) | Tab 1: `/admin/tai-chinh/tong-quan`<br>Tab 2: `/admin/accounts`<br>Tab 3: `http://localhost:4000/api/docs` |

> **Mẹo hiển thị:** Zoom trình duyệt `90%` hoặc `100%` (tùy máy chiếu), ẩn thanh bookmark (`Ctrl + Shift + B`), tắt thông báo hệ điều hành.

### 0.3. Bản đồ dữ liệu Demo sẵn sàng theo từng phân đoạn
- **`YC00020`** (`DANG_TIM_GS` — Tiếng Anh Lớp 8): Dùng cho **W3** demo thuật toán chấm điểm & gửi đề xuất gia sư.
- **`YC00021`** (`DA_DE_XUAT` — Toán Lớp 8, 3 đề xuất: `GS00030`, `GS00001`, `GS00007`): Dùng cho **W2** so sánh và chọn gia sư.
- **`YC00022`** (`DA_DE_XUAT` — Tiếng Anh Online, PH đã chọn `GS00030`): Dùng cho **W4** nhận lời mời dạy.
- **`LP00020`** (`DANG_HOC` — Toán Lớp 8, GS `GS00030` dạy HV `HV00020`): Có 4 buổi đã xác nhận (`BH00020-01`..`04`), 1 buổi chờ xác nhận (`BH00020-05`), 2 buổi sắp tới (`BH00020-06`, `07`).
- **`HP-2612-0020`** (`DA_PHAT_HANH` — `1.000.000đ`, kỳ `2026-12`) & **`TL-2612-0020`** (`DA_CHOT` — `800.000đ`): Đồng bộ giữa **W5** và **W2**/**W4**.
- **`KN00020`** (`DA_GUI` tới `GS00030`) & **`KN00021`** (`DONG_Y` với `GS00003`): Dùng cho luồng Kết nối trực tiếp.

---

## 1. Timeline tổng quan (12 phút)

| Phần | Thời gian | Thời lượng | Nội dung chính | Cửa sổ |
| :--- | :---: | :---: | :--- | :---: |
| **1. Mở đầu & Bài toán** | 00:00 – 01:30 | 1.5 phút | Giới thiệu Peasy Edu, bài toán & quy trình 4 bước ngay trên Landing Page | W1 |
| **2. Luồng Phụ huynh** | 01:30 – 03:30 | 2.0 phút | Gửi yêu cầu tìm gia sư & kết nối trực tiếp gia sư | W1 → W2 |
| **3. Luồng Điều phối** | 03:30 – 06:00 | 2.5 phút | Duyệt hồ sơ gia sư, ghép cặp chấm điểm phù hợp, xếp lịch học thử & chống trùng lịch | W3 |
| **4. Phối hợp 2 chiều** | 06:00 – 07:30 | 1.5 phút | Phụ huynh chọn gia sư, Gia sư nhận lời mời, điểm danh / báo nghỉ / xác nhận buổi | W2 ↔ W4 ↔ W3 |
| **5. Quản trị & Tài chính** | 07:30 – 09:30 | 2.0 phút | Tính học phí tự động, phiếu học phí + QR, công nợ, bảng thù lao gia sư, báo cáo | W5 → W2 |
| **6. Kiến trúc & Bảo mật** | 09:30 – 11:00 | 1.5 phút | Contract-First (`Swagger → OpenAPI → Orval`), RBAC, Cookie Auth, Audit Log, mã hóa | W5 (Swagger) |
| **7. Tổng kết** | 11:00 – 12:00 | 1.0 phút | Kết quả đạt được, hướng mở rộng & mời Hội đồng đặt câu hỏi | W1 |

---

## 2. Kịch bản chi tiết từng phân đoạn

### Phần 1: Mở đầu & Giới thiệu bài toán (00:00 – 01:30)
- **Cửa sổ:** **W1** (`http://localhost:3000`)
- **Thao tác trên web:**
  1. Dừng ở Hero Section (`Tìm gia sư 1:1 tại nhà ở TP.HCM`).
  2. Cuộn chậm xuống phần **Quy trình 4 bước** (*Chia sẻ nhu cầu → Nhận 3 đề xuất → Chọn & học thử → Đồng hành mỗi buổi*) và khu vực **Gia sư tiêu biểu**.
  3. Click nhanh sang `/dich-vu-hoc-phi` (10 giây) để cho thấy bảng giá minh bạch.
- **Lời thoại gợi ý:**

  **1. Chào & Giới thiệu**
  - Kính chào quý thầy cô trong Hội đồng.
  - Hôm nay nhóm demo trực tiếp **Peasy Edu** — nền tảng quản lý và vận hành **trung tâm gia sư 1:1**.

  **2. 3 nút thắt thực tế**
  - Quản lý yêu cầu rời rạc qua **Zalo / Excel**.
  - Ghép gia sư cảm tính → **dễ trùng lịch**.
  - Đối soát **buổi học – học phí – thù lao** cuối tháng tốn công, dễ sai sót.

  **3. Giải pháp** 👉 *(Chỉ 4 bước trên trang chủ)*
  - Peasy Edu khép kín toàn bộ vòng đời theo **quy trình 4 bước**.
  - Phục vụ đồng thời **4 nhóm người dùng**: **Phụ huynh**, **Gia sư**, **Điều phối viên**, **Quản lý / Kế toán**.

  **4. Lộ trình demo hôm nay** 👉 *(Chốt khung trước khi vào demo)*
  - Nhóm sẽ trình bày xuyên suốt **5 chặng**:
  - **Phụ huynh** tạo nhu cầu → **Điều phối** duyệt & ghép gia sư → **Phối hợp 2 chiều** (chọn gia sư, xác nhận buổi học) → **Tài chính** tự động hóa học phí QR & thù lao → **Kiến trúc & Bảo mật**.
- **Điểm ăn điểm:** Dùng chính UI trang chủ làm "slide mở đầu" → trực quan, tiết kiệm thời gian, khẳng định sản phẩm hoàn thiện cả mặt Public lẫn vận hành nội bộ.

---

### Phần 2: Luồng Khách & Phụ huynh — Tạo nhu cầu & Tìm gia sư (01:30 – 03:30)
- **Cửa sổ:** **W1** (`/yeu-cau-tim-gia-su`) → chuyển sang **W2** (`0909000003` — `/gia-dinh/yeu-cau`, `/gia-dinh/tim-gia-su`, `/gia-dinh/ket-noi`)
- **Thao tác trên web:**
  1. Ở **W1**, mở `/yeu-cau-tim-gia-su`. Chỉ nhanh các trường dữ liệu nghiệp vụ: thông tin phụ huynh/học viên, môn học, cấp học, hình thức học (Tại nhà/Online), khu vực, khung lịch rảnh (Availability Picker) và ngân sách. *(Có thể điền nhanh hoặc giải thích form rồi chuyển sang W2 đã có dữ liệu sẵn để tiết kiệm thời gian).*
  2. Chuyển sang **W2** (`0909000003` — `/gia-dinh/yeu-cau`): cho Hội đồng thấy danh sách yêu cầu của phụ huynh **Nguyễn Thị Minh Thư** (`YC00020` đang tìm gia sư, `YC00021` & `YC00022` đã có đề xuất, `YC00023` đã mở lớp) và trạng thái xử lý theo thời gian thực.
  3. Click sang `/gia-dinh/tim-gia-su` (và `/gia-dinh/ket-noi` đang có lời mời `KN00020`, `KN00021`): lọc nhanh theo môn học, bấm xem chi tiết 1 gia sư để giới thiệu tính năng **Kết nối trực tiếp** (với gia sư cho phép tự kết nối).
- **Lời thoại gợi ý:**

  **1. Hai cách tìm gia sư (W1)**
  - Bắt đầu từ góc nhìn **Phụ huynh**, có **2 cách tiếp cận**:
  - **Cách 1:** Gửi **Yêu cầu tìm gia sư** (môn, cấp, lịch rảnh, học phí) để trung tâm điều phối.
  - **Cách 2:** Chủ động duyệt gia sư đã xác minh và gửi **lời mời kết nối trực tiếp**.

  **2. Theo dõi tập trung (W2)** 👉 *(Chuyển W2)*
  - Sau khi đăng nhập, toàn bộ **trạng thái yêu cầu**, **hồ sơ học viên** và **lịch sử kết nối** đều quản lý tập trung tại một nơi.

---

### Phần 3: Luồng Điều phối viên — Duyệt hồ sơ, Ghép cặp & Xếp lớp (03:30 – 06:00)
- **Cửa sổ:** **W3** (`dieuphoi.demo`)
- **Thao tác trên web:**
  1. Từ Dashboard `/dieu-phoi`, click sang `/dieu-phoi/gia-su`: chỉ trạng thái hồ sơ gia sư (*Chờ duyệt / Đang hoạt động / Bị từ chối*), mở nhanh hồ sơ **Trần Minh Quân (`GS00030`)** để thấy giấy tờ năng lực đã xác minh (Thẻ sinh viên ĐH Bách Khoa, IELTS 7.5), môn dạy và lịch rảnh.
  2. Click sang `/dieu-phoi/yeu-cau`: chọn yêu cầu **`YC00020`** (*Tiếng Anh Lớp 8 — Đang tìm gia sư*) → mở màn hình **Ghép gia sư** (`/dieu-phoi/yeu-cau/YC00020/ghep-gia-su`).
  3. **Nhấn mạnh thuật toán gợi ý:** chỉ danh sách gia sư đã qua **7 tiêu chí bắt buộc** (đang hoạt động, chưa được đề xuất, đúng môn/cấp, khớp hình thức, khớp khu vực nếu học tại nhà, đủ lịch rảnh kèm đệm 30 phút di chuyển, chưa chạm giới hạn lớp) và được chấm **điểm phù hợp (thang 0–100)** theo 3 tiêu chí mềm: **Kinh nghiệm (50%)**, **Thù lao (30%)**, **Còn chỗ nhận lớp (20%)** → chọn tối đa **3 gia sư đề xuất** gửi cho phụ huynh.
  4. Click sang `/dieu-phoi/lop` (mở lớp **`LP00020`**) và `/dieu-phoi/lich-hoc`:
     - Show quy trình từ **Lên lịch học thử → Xác nhận học thử → Tạo lớp chính thức**.
     - Chỉ giao diện **Lịch học (FullCalendar)** và cơ chế **cảnh báo trùng lịch** tự động khi phân công gia sư/học viên.
- **Lời thoại gợi ý:**

  **1. Duyệt hồ sơ gia sư**
  - Đây là trái tim vận hành — phân hệ **Điều phối viên**.
  - Đầu tiên, điều phối **kiểm duyệt hồ sơ năng lực và giấy tờ** trước khi kích hoạt gia sư.

  **2. Lọc & chấm điểm ghép cặp** 👉 *(Mở màn Ghép gia sư `YC00020`)*
  - Thay vì dò thủ công, hệ thống tự lọc theo **7 tiêu chí bắt buộc** (môn, cấp, khu vực, hình thức, lịch rảnh + **đệm 30 phút di chuyển**, giới hạn lớp).
  - Sau đó **chấm điểm phù hợp** theo 3 trọng số: **Kinh nghiệm 50%** · **Thù lao 30%** · **Còn chỗ nhận lớp 20%**.
  - Điều phối chọn **tối đa 3 ứng viên** tốt nhất gửi đề xuất.

  **3. Xếp lớp & chống trùng lịch** 👉 *(Mở `LP00020` & Lịch học)*
  - Chốt gia sư → lên **lịch học thử** → chuyển thành **lớp chính thức** trên bảng lịch trực quan.
  - Tự động **chặn trùng lịch** ở cả tầng nghiệp vụ lẫn ràng buộc cơ sở dữ liệu.
- **Điểm ăn điểm:** Nêu bật **bài toán thuật toán/nghiệp vụ** (`tinhDiemPhuHop` + kiểm tra xung đột lịch) — Hội đồng đồ án rất thích phần này.

---

### Phần 4: Phối hợp 2 chiều (Phụ huynh ↔ Gia sư ↔ Điều phối) (06:00 – 07:30)
- **Cửa sổ:** **W2** (`0909000003`) → **W4** (`0909000004`) → **W3** (`dieuphoi.demo`)
- **Thao tác trên web:**
  1. **W2** (`/gia-dinh/yeu-cau/YC00021/chon-gia-su`): cho thấy giao diện Phụ huynh so sánh trực tiếp 3 gia sư được đề xuất (`GS00030` Trần Minh Quân, `GS00001` Nguyễn Minh Khoa, `GS00007` Bùi Gia Huy) và bấm chọn/phản hồi.
  2. **W4** (`0909000004` — `/gia-su/loi-moi`): Gia sư **Trần Minh Quân** nhận lời mời dạy từ yêu cầu **`YC00022`** (và lời mời kết nối trực tiếp **`KN00020`**), xem chi tiết lớp/mức thù lao và phản hồi nhận lớp.
  3. **W4** (`/gia-su/lich-day`, `/gia-su/buoi-hoc` & `/gia-su/bao-nghi`): chỉ không gian buổi học lớp **`LP00020`** *(lưu ý: nếu 4 màn buổi học vẫn đọc danh sách mẫu theo bản hiện tại, mở trực tiếp chi tiết lớp **`LP00020`** và **Lịch học** bên W3 để hiển thị các buổi thật `BH00020-01`..`07`)*, giải thích luồng điểm danh và báo nghỉ – học bù.
  4. Chuyển nhanh **W2** (`/gia-dinh/bao-nghi`) hoặc **W3** (`/dieu-phoi/diem-danh`): nhấn mạnh cơ chế **xác nhận buổi học 2 bên** (tự động xác nhận sau 48 giờ) — đây là dữ liệu đầu vào duy nhất để tính tiền.
- **Lời thoại gợi ý:**

  **1. Chốt 2 chiều (W2 ↔ W4)**
  - **Phụ huynh (W2):** So sánh trực tiếp **3 gia sư đề xuất** và bấm chọn người phù hợp.
  - **Gia sư (W4):** Nhận **lời mời dạy** ngay trên tài khoản của mình và phản hồi nhận lớp.

  **2. Vận hành & xác nhận buổi học** 👉 *(Mở buổi học / W3)*
  - Mọi buổi học đều có luồng **điểm danh**, **báo nghỉ / học bù** và **xác nhận 2 bên** (tự xác nhận sau **48h**).
  - Chỉ **buổi đã xác nhận hợp lệ** mới được đưa vào tính học phí và thù lao → **tránh tranh chấp cuối tháng**.

---

### Phần 5: Quản trị & Tài chính khép kín (07:30 – 09:30)
- **Cửa sổ:** **W5** (`quanly.demo`) → **W2** (`0909000003` — `/gia-dinh/hoc-phi`)
- **Thao tác trên web:**
  1. **W5** (`/admin/tai-chinh/tong-quan`): show KPI doanh thu, học phí, thù lao, công nợ tổng quan.
  2. Click `/admin/tai-chinh/tinh-hoc-phi`: giải thích cơ chế tổng hợp tự động từ các buổi học đã xác nhận để sinh **Phiếu học phí**.
  3. Click `/admin/tai-chinh/phieu-hoc-phi`: mở chi tiết phiếu **`HP-2612-0020`** (*Nguyễn Thị Minh Thư — 4 buổi Toán Lớp 8 = 1.000.000đ, trạng thái Đã phát hành*, có **mã QR thanh toán** và nút **Ghi nhận thanh toán** sinh Phiếu thu).
  4. Chuyển nhanh **W2** (`/gia-dinh/hoc-phi`): cho thấy Phụ huynh nhìn thấy đúng phiếu **`HP-2612-0020`** & mã QR đó ngay trên cổng gia đình.
  5. Quay lại **W5**: lướt nhanh `/admin/tai-chinh/cong-no`, `/admin/tai-chinh/thu-lao` (bảng thù lao **`TL-2612-0020`** — `800.000đ` của gia sư Trần Minh Quân), `/admin/tai-chinh/bao-cao`.
  6. Chuyển Tab 2 của **W5** (`/admin/accounts`, `/admin/categories`, `/admin/settings`): chỉ quản trị tài khoản nhân viên/người dùng, danh mục môn học và bảng ma trận phân quyền RBAC *(không mở màn Khiếu nại mock nếu chưa có backend)*.
- **Lời thoại gợi ý:**

  **1. Tự động hóa học phí & QR (W5 → W2)**
  - Ở phân hệ **Quản lý & Tài chính**, dữ liệu buổi học chảy thẳng sang kế toán — **không nhập lại**.
  - Hệ thống tự gom buổi đã xác nhận → xuất **Phiếu học phí + mã QR** đồng bộ ngay sang màn hình **Phụ huynh (W2)**.

  **2. Thu chi, công nợ & thù lao**
  - Ghi nhận **phiếu thu**, theo dõi **công nợ** và tự lập **Bảng thù lao Gia sư** (`TL-2612-0020`).

  **3. Quản trị hệ thống** 👉 *(Chuyển Tab 2)*
  - Quản lý tập trung **tài khoản**, **danh mục môn học** và **ma trận phân quyền 4 vai trò**.

---

### Phần 6: Điểm nhấn Kiến trúc & Kỹ thuật (09:30 – 11:00)
- **Cửa sổ:** **W5 — Tab 3** (`http://localhost:4000/api/docs` — Swagger UI)
- **Thao tác trên web:**
  1. Mở Swagger UI, cuộn nhanh danh sách API modules (`auth`, `tutors`, `requests`, `matching`, `classes`, `sessions`, `billing`, `direct-connections`, `reports`).
  2. Vừa chỉ Swagger vừa trình bày 4 điểm kỹ thuật cốt lõi:
     - **Kiến trúc Monorepo & Tech Stack:** Backend **NestJS 12 + Prisma 6 + PostgreSQL (Supabase)**; Frontend **Next.js 16 (App Router) + React 19 + TanStack Query v5 + Tailwind CSS v4**.
     - **Quy trình Contract-First tự động hóa:** `@nestjs/swagger` xuất `openapi.json` → **Orval v8** tự động sinh TypeScript models, React Query hooks và **MSW v3** mock handlers. **GitHub Actions CI** tự kiểm tra lệch contract trước khi merge → đảm bảo BE/FE đồng bộ tuyệt đối và làm việc song song.
     - **Bảo mật & Phân quyền:** Xác thực **JWT lưu trong `httpOnly` Cookie** kèm cơ chế tự động **Refresh Token** qua Next.js Proxy; phân quyền **RBAC 4 vai trò** ở cả API Guard lẫn route FE; **mã hóa dữ liệu nhạy cảm** (như CCCD gia sư bằng mã hóa đối xứng AES-256-GCM + HMAC).
     - **Truy vết & Toàn vẹn dữ liệu:** Ghi nhận **Audit Log (`NhatKyThayDoi`)** cho các thay đổi quan trọng, dùng Prisma Transaction cho các nghiệp vụ tài chính/xếp lớp, và kiểm thử tự động với **Vitest** ở Backend.
- **Lời thoại gợi ý:**

  **1. Contract-First trên Monorepo** 👉 *(Chỉ Swagger UI)*
  - Mọi thay đổi API từ **NestJS Swagger** tự xuất ra `openapi.json`.
  - **Orval** tự sinh toàn bộ **TypeScript types** và **React Query hooks** cho Next.js.
  - Kết hợp **CI kiểm tra tự động** → gần như **triệt tiêu lỗi lệch API** giữa FE và BE.

  **2. Bảo mật & truy vết**
  - Xác thực **`httpOnly` Cookie JWT** chống XSS + tự động refresh token.
  - Phân quyền **RBAC 4 vai trò** chặt chẽ ở cả API lẫn giao diện.
  - **Mã hóa CCCD / ngân hàng** (AES-256-GCM + HMAC) và ghi **Audit Log** (`NhatKyThayDoi`).

---

### Phần 7: Tổng kết & Mở màn Q&A (11:00 – 12:00)
- **Cửa sổ:** **W1** (`http://localhost:3000`)
- **Lời thoại gợi ý:**

  **1. Tổng kết kết quả**
  - Tóm lại, **Peasy Edu** đã khép kín trọn vẹn nghiệp vụ **trung tâm gia sư 1:1**:
  - Tiếp nhận nhu cầu → duyệt & ghép gia sư chấm điểm → xếp lớp chống trùng lịch → theo dõi buổi học → tự động hóa học phí & thù lao.

  **2. Hướng mở rộng**
  - Tích hợp **cổng thanh toán webhook** đối soát tự động.
  - **Thông báo đẩy Zalo OA / Email** theo thời gian thực.
  - Phát triển **ứng dụng di động** cho Gia sư và Phụ huynh.

  **3. Kết thúc**
  - Phần trình bày của nhóm xin kết thúc tại đây. Rất mong nhận được nhận xét và câu hỏi từ quý thầy cô!

---

## 3. Phụ lục: Phương án dự phòng & Q&A thường gặp

### 3.1. Phương án dự phòng (Plan B) nếu sự cố kỹ thuật
- **Mạng trường chậm / không kết nối được Supabase:**
  - Chuyển `NEXT_PUBLIC_API_MOCKING="true"` trong `fe/.env.local`, restart `npm run dev:fe` để chạy tiếp bằng **MSW Mock** (và nhấn mạnh luôn đây là lợi ích của kiến trúc Contract-First + MSW!).
- **Lỡ thao tác làm thay đổi dữ liệu mẫu trước buổi bảo vệ:**
  - Có sẵn nhiều bản ghi seed dự phòng trong DB; chuẩn bị sẵn 1 video quay màn hình dự phòng trong `review-videos/` nếu máy chiếu/server gặp sự cố ngoài ý muốn.

### 3.2. Câu hỏi Hội đồng hay hỏi & Gợi ý trả lời nhanh
1. **Hỏi: Thuật toán ghép gia sư (`tinhDiemPhuHop`) hoạt động thế nào?**
   - *Đáp:* Gồm 2 bước: (1) lọc qua **7 tiêu chí bắt buộc** (hồ sơ Đang hoạt động & tài khoản mở, chưa có trong đề xuất của yêu cầu, đúng môn/cấp, khớp hình thức, khớp khu vực nếu học tại nhà, đủ lịch rảnh kèm đệm di chuyển 30 phút, số lớp đang dạy nhỏ hơn giới hạn tối đa); (2) chấm điểm phù hợp (thang 0–100) theo **3 tiêu chí mềm**: **Kinh nghiệm (50%)**, **Thù lao (30%)**, **Còn chỗ nhận lớp (20%)**, rồi xếp hạng để Điều phối chọn tối đa 3 đề xuất.
2. **Hỏi: Làm sao tránh trùng lịch khi nhiều điều phối cùng xếp lớp?**
   - *Đáp:* Chặn ở 2 lớp: (1) trong ứng dụng, mọi thao tác tạo buổi đều khóa dòng (`SELECT ... FOR UPDATE`) theo thứ tự cố định trong Prisma Transaction và kiểm tra trùng lịch cả Gia sư lẫn Học viên (`409 LICH_TRUNG`); (2) ở tầng cơ sở dữ liệu PostgreSQL, có ràng buộc `EXCLUDE` (`buoihoc_giasu_no_overlap`) chặn tuyệt đối hai buổi chồng giờ của cùng gia sư ngay cả khi ghi đồng thời (`409 LICH_TRUNG_DB`).
3. **Hỏi: Tại sao dùng `httpOnly` Cookie thay vì lưu JWT trong `localStorage`?**
   - *Đáp:* Ngăn chặn đánh cắp token qua tấn công XSS; FE đi qua Next.js rewrites (`/api/*` → BE) kết hợp cơ chế auto-refresh token trong Axios interceptor khi gặp `401` (`access_token` 30 phút, `refresh_token` 7 ngày).
4. **Hỏi: Dữ liệu nhạy cảm của gia sư (CCCD, tài khoản ngân hàng) được bảo vệ ra sao?**
   - *Đáp:* Số CCCD và tài khoản ngân hàng được mã hóa đối xứng **AES-256-GCM** trước khi lưu DB, kèm mã băm **HMAC-SHA256** để kiểm tra trùng CCCD mà không cần giải mã; giấy tờ năng lực lưu trong bucket riêng tư (Supabase Storage) và chỉ xem qua đường dẫn có hạn 5 phút.
5. **Hỏi: Học phí và thù lao xử lý thế nào khi có buổi báo nghỉ/học bù?**
   - *Đáp:* Mỗi buổi học (`BuoiHoc`) có trạng thái riêng và bảng xác nhận (`XacNhanBuoiHoc`, tự xác nhận sau 48h). Hệ số tính tiền đọc từ bảng tham số: Có mặt `100%`; Học viên báo nghỉ muộn (`<12h`) hoặc vắng không phép tính `50%` học phí và `50%` thù lao; Nghỉ có phép (HV báo trước `≥12h`, GS báo trước `≥24h`) hoặc Gia sư nghỉ không phép tính `0%` và được tạo buổi bù trong `14 ngày`. Phiếu học phí (`PhieuHocPhi`) và bảng thù lao (`BangThuLao`) chỉ gom các buổi đã xác nhận hợp lệ và khóa không cho sửa sau khi phát hành/chốt.

---

## 4. Kịch bản rút gọn 5 phút (Video không thuyết minh — Silent Demo)

Dùng khi quay video nhúng link vào báo cáo (`V.6 Thông tin dự án`) mà **không thu âm giọng nói**:
- **Thời lượng mục tiêu:** `4:30 – 5:30` (bỏ Swagger & Tổng kết; dùng title card `2.5s` đầu mỗi phần + thanh phụ đề chữ to ở đáy màn hình).
- **Quy tắc dữ liệu sạch:** chỉ mở đúng bộ dữ liệu `YC00020–YC00023`, `LP00020`, `HP-2612-0020`, `TL-2612-0020`, `KN00020–KN00021`, `GS00030` (`PH00020` Nguyễn Thị Minh Thư). **Không** mở các yêu cầu test rác (`YC00016`, `pdcheck`, `Review 2/3`), **không** mở trang Khiếu nại mock, và **đợi tải xong dữ liệu** trước khi dừng khung hình.

| Cảnh | Thời lượng | Vai trò / URL | Thao tác hiển thị trên màn hình | Chú thích (Subtitle bar) |
| :--- | :---: | :--- | :--- | :--- |
| **1. Trang chủ & Dịch vụ** | `0:35` | Khách (`/`, `/dich-vu-hoc-phi`) | Dừng Hero `3s` → cuộn chậm Quy trình 4 bước & Gia sư tiêu biểu → mở `/dich-vu-hoc-phi` `6s` | `1. Cổng công khai — Quy trình 4 bước & bảng giá minh bạch` |
| **2. Phụ huynh — Yêu cầu & Kết nối** | `0:55` | PH `0909000003` (`/gia-dinh/yeu-cau`, `/gia-dinh/ket-noi`) | Show danh sách `YC00020–YC00023` → mở chi tiết `YC00021` → chuyển `/gia-dinh/ket-noi` thấy `KN00020`, `KN00021` (đã mở thông tin liên hệ) | `2. Phụ huynh — Theo dõi yêu cầu & kết nối trực tiếp gia sư` |
| **3. Điều phối — Duyệt & Ghép gia sư** | `1:15` | ĐP `dieuphoi.demo` (`/dieu-phoi/gia-su`, `/dieu-phoi/yeu-cau/YC00020/ghep-gia-su`) | Mở nhanh hồ sơ `GS00030` (đã xác minh) → vào Ghép gia sư `YC00020` → cuộn thấy bảng điểm phù hợp (50/30/20) → chọn 3 gia sư so sánh | `3. Điều phối — Duyệt hồ sơ & chấm điểm ghép gia sư tự động` |
| **4. Lớp học & Lịch tuần** | `0:50` | ĐP `dieuphoi.demo` (`/dieu-phoi/lop/LP00020`, `/dieu-phoi/lich-hoc`) | Mở chi tiết lớp `LP00020` (lịch cố định, danh sách buổi học thật) → mở `/dieu-phoi/lich-hoc` (FullCalendar tuần) | `4. Quản lý lớp & Lịch học — Kiểm soát lịch tuần & chống trùng lịch` |
| **5. Phối hợp 2 chiều** | `0:50` | PH `0909000003` → GS `0909000004` | PH mở `/gia-dinh/yeu-cau/YC00021/chon-gia-su` (so sánh 3 gia sư) → GS mở `/gia-su/loi-moi` (thấy `YC00022` & `KN00020`) và `/gia-su/thu-lao` (`TL-2612-0020`) | `5. Phối hợp 2 chiều — Phụ huynh chọn gia sư, Gia sư nhận lời mời & xem thù lao` |
| **6. Tài chính đồng bộ 2 phía** | `0:55` | QL `quanly.demo` → PH `0909000003` | QL mở `/admin/tai-chinh/tong-quan` → chi tiết `HP-2612-0020` (1.000.000đ + QR) → `TL-2612-0020` (800.000đ) → chuyển PH `/gia-dinh/hoc-phi` thấy đúng `HP-2612-0020` & QR | `6. Quản lý & Tài chính — Học phí, mã QR & bảng thù lao đồng bộ theo buổi học` |
