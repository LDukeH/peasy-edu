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
- Đảm bảo DB đã seed dữ liệu mẫu (`npm run db:seed` với `SEED_MAT_KHAU_MAU` trong `be/.env`).

### 0.2. Mở sẵn 5 cửa sổ/Profile trình duyệt (tránh mất thời gian đăng xuất/đăng nhập)
Mở 4 Chrome/Edge Profile (hoặc 1 cửa sổ thường + 3 cửa sổ ẩn danh/Profile riêng) và ghim sẵn tab để chuyển bằng `Alt + Tab`:

| Cửa sổ | Vai trò | Tài khoản mẫu (Seed) | URL ghim sẵn |
| :--- | :--- | :--- | :--- |
| **W1** | Khách (Public) | Không cần đăng nhập | `http://localhost:3000` |
| **W2** | Phụ huynh | `0900000003` (hoặc PH có yêu cầu mẫu) | `http://localhost:3000/gia-dinh/yeu-cau` |
| **W3** | Điều phối viên | `dieuphoi01` | `http://localhost:3000/dieu-phoi` |
| **W4** | Gia sư | `0911000001` (GS đang hoạt động) | `http://localhost:3000/gia-su` |
| **W5** | Quản lý & Kỹ thuật | `quanly01` | Tab 1: `/admin/tai-chinh/tong-quan`<br>Tab 2: `/admin/accounts`<br>Tab 3: `http://localhost:4000/api/docs` |

> **Mẹo hiển thị:** Zoom trình duyệt `90%` hoặc `100%` (tùy máy chiếu), ẩn thanh bookmark (`Ctrl + Shift + B`), tắt thông báo hệ điều hành.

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
  > *"Kính chào quý thầy cô trong Hội đồng. Hôm nay nhóm xin trình bày và demo trực tiếp hệ thống **Peasy Edu** — nền tảng quản lý, kết nối và vận hành trung tâm gia sư 1:1.*
  > *Thực tế hiện nay, các trung tâm gia sư thường gặp 3 nút thắt: quản lý yêu cầu rời rạc qua Zalo/Excel, ghép gia sư cảm tính dễ trùng lịch, và đối soát buổi học – học phí – thù lao cuối tháng tốn nhiều công sức và dễ sai sót.*
  > *Peasy Edu giải quyết trọn vẹn vòng đời này theo quy trình 4 bước khép kín (chỉ vào 4 bước trên trang chủ), phục vụ đồng thời **4 nhóm người dùng**: Phụ huynh, Gia sư, Điều phối viên và Quản lý/Kế toán."*
- **Điểm ăn điểm:** Dùng chính UI trang chủ làm "slide mở đầu" → trực quan, tiết kiệm thời gian, khẳng định sản phẩm hoàn thiện cả mặt Public lẫn vận hành nội bộ.

---

### Phần 2: Luồng Khách & Phụ huynh — Tạo nhu cầu & Tìm gia sư (01:30 – 03:30)
- **Cửa sổ:** **W1** (`/yeu-cau-tim-gia-su`) → chuyển sang **W2** (`/gia-dinh/yeu-cau`, `/gia-dinh/tim-gia-su`)
- **Thao tác trên web:**
  1. Ở **W1**, mở `/yeu-cau-tim-gia-su`. Chỉ nhanh các trường dữ liệu nghiệp vụ: thông tin phụ huynh/học viên, môn học, cấp học, hình thức học (Tại nhà/Online), khu vực, khung lịch rảnh (Availability Picker) và ngân sách. *(Có thể điền nhanh hoặc giải thích form rồi chuyển sang W2 đã có dữ liệu sẵn để tiết kiệm thời gian).*
  2. Chuyển sang **W2** (`/gia-dinh/yeu-cau`): cho Hội đồng thấy danh sách yêu cầu đã gửi và trạng thái xử lý theo thời gian thực.
  3. Click sang `/gia-dinh/tim-gia-su` (và `/gia-dinh/ket-noi`): lọc nhanh theo môn học, bấm xem chi tiết 1 gia sư để giới thiệu tính năng **Kết nối trực tiếp** (với gia sư cho phép tự kết nối).
- **Lời thoại gợi ý:**
  > *"Bắt đầu từ góc nhìn **Phụ huynh**. Phụ huynh có 2 cách tiếp cận: một là gửi **Yêu cầu tìm gia sư** chi tiết về môn học, cấp học, lịch rảnh và mức học phí mong muốn để trung tâm điều phối; hai là chủ động duyệt danh sách gia sư đã xác minh và gửi **lời mời kết nối trực tiếp**.*
  > *Sau khi đăng nhập (chuyển W2), toàn bộ trạng thái yêu cầu, hồ sơ học viên và lịch sử kết nối đều tập trung tại một nơi."*

---

### Phần 3: Luồng Điều phối viên — Duyệt hồ sơ, Ghép cặp & Xếp lớp (03:30 – 06:00)
- **Cửa sổ:** **W3** (`dieuphoi01`)
- **Thao tác trên web:**
  1. Từ Dashboard `/dieu-phoi`, click sang `/dieu-phoi/gia-su`: chỉ trạng thái hồ sơ gia sư (*Chờ duyệt / Đang hoạt động / Bị từ chối*), mở nhanh 1 hồ sơ để thấy giấy tờ năng lực (thẻ sinh viên/bằng cấp), môn dạy và lịch rảnh.
  2. Click sang `/dieu-phoi/yeu-cau`: chọn 1 yêu cầu đang xử lý → mở màn hình **Ghép gia sư**.
  3. **Nhấn mạnh thuật toán gợi ý:** chỉ danh sách gia sư được hệ thống tự động chấm **điểm phù hợp** (dựa trên môn học, cấp học, khu vực, hình thức dạy, độ khớp lịch rảnh và mức thù lao) → chọn tối đa **3 gia sư đề xuất** gửi cho phụ huynh.
  4. Click sang `/dieu-phoi/lop` và `/dieu-phoi/lich-hoc`:
     - Show quy trình từ **Lên lịch học thử → Xác nhận học thử → Tạo lớp chính thức**.
     - Chỉ giao diện **Lịch học (FullCalendar)** và cơ chế **cảnh báo trùng lịch** tự động khi phân công gia sư/học viên.
- **Lời thoại gợi ý:**
  > *"Đây là trái tim vận hành của hệ thống — phân hệ **Điều phối viên**.*
  > *Đầu tiên, điều phối kiểm duyệt hồ sơ năng lực và giấy tờ của gia sư trước khi kích hoạt.*
  > *Khi nhận yêu cầu từ phụ huynh, thay vì dò thủ công, hệ thống tự động lọc và **tính điểm phù hợp** giữa yêu cầu và lịch rảnh, môn dạy, khu vực, thù lao của gia sư. Điều phối chọn tối đa 3 ứng viên tốt nhất gửi đề xuất.*
  > *Sau khi chốt gia sư, điều phối lên lịch học thử rồi chuyển thành lớp chính thức trên bảng lịch trực quan, có cơ chế **kiểm tra trùng lịch** ngay ở tầng nghiệp vụ."*
- **Điểm ăn điểm:** Nêu bật **bài toán thuật toán/nghiệp vụ** (`tinhDiemPhuHop` + kiểm tra xung đột lịch) — Hội đồng đồ án rất thích phần này.

---

### Phần 4: Phối hợp 2 chiều (Phụ huynh ↔ Gia sư ↔ Điều phối) (06:00 – 07:30)
- **Cửa sổ:** **W2** → **W4** → **W3**
- **Thao tác trên web:**
  1. **W2** (`/gia-dinh/chon-gia-su`): cho thấy giao diện Phụ huynh so sánh tối đa 3 gia sư được đề xuất và bấm chọn/phản hồi.
  2. **W4** (`0911000001` — `/gia-su/loi-moi`): Gia sư nhận lời mời dạy, xem chi tiết lớp/mức thù lao và phản hồi nhận lớp.
  3. **W4** (`/gia-su/buoi-hoc` & `/gia-su/bao-nghi`): chỉ không gian buổi học, ghi nhận giảng dạy/báo nghỉ – học bù.
  4. Chuyển nhanh **W2** (`/gia-dinh/bao-nghi`) hoặc **W3** (`/dieu-phoi/diem-danh`): nhấn mạnh cơ chế **xác nhận buổi học 2 bên & điểm danh** — đây là dữ liệu đầu vào duy nhất để tính tiền.
- **Lời thoại gợi ý:**
  > *"Khi điều phối gửi đề xuất, **Phụ huynh** xem so sánh trực tiếp 3 gia sư và chọn người phù hợp; song song đó **Gia sư** nhận lời mời lớp trên tài khoản của mình.*
  > *Trong quá trình học, mọi buổi học đều có luồng **điểm danh, báo nghỉ/học bù và xác nhận buổi học**. Điểm quan trọng là hệ thống chỉ đưa những buổi đã được xác nhận hợp lệ vào kỳ tính học phí và thù lao, tránh tranh chấp cuối tháng."*

---

### Phần 5: Quản trị & Tài chính khép kín (07:30 – 09:30)
- **Cửa sổ:** **W5** (`quanly01`) → **W2** (`/gia-dinh/hoc-phi`)
- **Thao tác trên web:**
  1. **W5** (`/admin/tai-chinh/tong-quan`): show KPI doanh thu, học phí, thù lao, công nợ tổng quan.
  2. Click `/admin/tai-chinh/tinh-hoc-phi`: giải thích cơ chế tổng hợp tự động từ các buổi học đã xác nhận để sinh **Phiếu học phí**.
  3. Click `/admin/tai-chinh/phieu-hoc-phi`: mở chi tiết 1 phiếu học phí (có **mã QR thanh toán** và nút **Ghi nhận thanh toán** sinh Phiếu thu).
  4. Chuyển nhanh **W2** (`/gia-dinh/hoc-phi`): cho thấy Phụ huynh nhìn thấy đúng phiếu học phí & QR đó ngay trên cổng gia đình.
  5. Quay lại **W5**: lướt nhanh `/admin/tai-chinh/cong-no`, `/admin/tai-chinh/thu-lao` (bảng thù lao gia sư), `/admin/tai-chinh/bao-cao`.
  6. Chuyển Tab 2 của **W5** (`/admin/accounts`, `/admin/categories`, `/admin/settings`): chỉ quản trị tài khoản/phân quyền, danh mục môn học và tham số nghiệp vụ.
- **Lời thoại gợi ý:**
  > *"Ở phân hệ **Quản lý & Tài chính**, dữ liệu buổi học chảy thẳng sang kế toán mà không cần nhập lại.*
  > *Hệ thống tự động gom các buổi đã xác nhận để tính học phí, xuất **Phiếu học phí kèm mã QR** đồng bộ sang màn hình Phụ huynh, đồng thời ghi nhận phiếu thu, theo dõi công nợ và lập **Bảng thù lao cho Gia sư**.*
  > *Ngoài ra, Quản lý có thể cấu hình tham số nghiệp vụ, danh mục môn học, phân quyền tài khoản và xử lý khiếu nại tập trung."*

---

### Phần 6: Điểm nhấn Kiến trúc & Kỹ thuật (09:30 – 11:00)
- **Cửa sổ:** **W5 — Tab 3** (`http://localhost:4000/api/docs` — Swagger UI)
- **Thao tác trên web:**
  1. Mở Swagger UI, cuộn nhanh danh sách API modules (`auth`, `tutors`, `requests`, `matching`, `classes`, `sessions`, `billing`, `direct-connections`, `reports`).
  2. Vừa chỉ Swagger vừa trình bày 4 điểm kỹ thuật cốt lõi:
     - **Kiến trúc Monorepo & Tech Stack:** Backend **NestJS 12 + Prisma 6 + PostgreSQL (Supabase)**; Frontend **Next.js 16 (App Router) + React 19 + TanStack Query v5 + Tailwind CSS v4**.
     - **Quy trình Contract-First tự động hóa:** `@nestjs/swagger` xuất `openapi.json` → **Orval v8** tự động sinh TypeScript models, React Query hooks và **MSW v3** mock handlers. **GitHub Actions CI** tự kiểm tra lệch contract trước khi merge → đảm bảo BE/FE đồng bộ tuyệt đối và làm việc song song.
     - **Bảo mật & Phân quyền:** Xác thực **JWT lưu trong `httpOnly` Cookie** kèm cơ chế tự động **Refresh Token** qua Next.js Proxy; phân quyền **RBAC 4 vai trò** ở cả API Guard lẫn route FE; **mã hóa dữ liệu nhạy cảm** (như CCCD gia sư bằng mã hóa đối xứng + HMAC).
     - **Truy vết & Toàn vẹn dữ liệu:** Ghi nhận **Audit Log (`NhatKyThayDoi`)** cho các thay đổi quan trọng, dùng Prisma Transaction cho các nghiệp vụ tài chính/xếp lớp, và kiểm thử tự động với **Vitest** ở Backend.
- **Lời thoại gợi ý:**
  > *"Về mặt kỹ thuật, nhóm áp dụng kiến trúc **Contract-First** trên Monorepo. Mọi thay đổi API từ NestJS Swagger được xuất ra `openapi.json`, từ đó Orval tự sinh toàn bộ TypeScript types và React Query hooks cho Next.js — kết hợp CI kiểm tra tự động nên gần như triệt tiêu lỗi lệch API giữa FE và BE.*
  > *Về bảo mật, hệ thống dùng `httpOnly` Cookie JWT chống XSS, phân quyền RBAC 4 vai trò chặt chẽ, mã hóa thông tin CCCD và lưu nhật ký thay đổi (`NhatKyThayDoi`) cho các thao tác nghiệp vụ."*

---

### Phần 7: Tổng kết & Mở màn Q&A (11:00 – 12:00)
- **Cửa sổ:** **W1** (`http://localhost:3000`)
- **Lời thoại gợi ý:**
  > *"Tóm lại, Peasy Edu đã hoàn thiện trọn vẹn quy trình nghiệp vụ khép kín của một trung tâm gia sư 1:1 — từ tiếp nhận nhu cầu, duyệt & ghép gia sư có chấm điểm, xếp lớp chống trùng lịch, theo dõi buổi học đến tự động hóa học phí và thù lao.*
  > *Trong giai đoạn tiếp theo, hệ thống có thể mở rộng thêm cổng thanh toán đối soát webhook tự động, thông báo đẩy Zalo OA/Email theo thời gian thực và ứng dụng di động cho gia sư/phụ huynh.*
  > *Phần trình bày của nhóm xin kết thúc tại đây. Rất mong nhận được nhận xét và câu hỏi từ quý thầy cô trong Hội đồng!"*

---

## 3. Phụ lục: Phương án dự phòng & Q&A thường gặp

### 3.1. Phương án dự phòng (Plan B) nếu sự cố kỹ thuật
- **Mạng trường chậm / không kết nối được Supabase:**
  - Chuyển `NEXT_PUBLIC_API_MOCKING="true"` trong `fe/.env.local`, restart `npm run dev:fe` để chạy tiếp bằng **MSW Mock** (và nhấn mạnh luôn đây là lợi ích của kiến trúc Contract-First + MSW!).
- **Lỡ thao tác làm thay đổi dữ liệu mẫu trước buổi bảo vệ:**
  - Đã có sẵn dữ liệu seed nhiều bản ghi; chuẩn bị sẵn 1 video quay màn hình dự phòng trong `review-videos/` nếu máy chiếu/server gặp sự cố ngoài ý muốn.

### 3.2. Câu hỏi Hội đồng hay hỏi & Gợi ý trả lời nhanh
1. **Hỏi: Thuật toán ghép gia sư (`tinhDiemPhuHop`) hoạt động thế nào?**
   - *Đáp:* Chấm điểm dựa trên tập tiêu chí cứng (môn học, cấp học, trạng thái gia sư đang hoạt động) và tiêu chí mềm có trọng số (độ trùng khớp khung lịch rảnh, khu vực dạy, hình thức học, mức thù lao so với ngân sách phụ huynh), sau đó xếp hạng để Điều phối chọn tối đa 3 đề xuất.
2. **Hỏi: Làm sao tránh trùng lịch khi nhiều điều phối cùng xếp lớp?**
   - *Đáp:* Kiểm tra xung đột khung giờ trực tiếp trên DB theo cả phía Gia sư lẫn Học viên khi tạo lịch học thử/lịch cố định, bọc trong Prisma Transaction để đảm bảo tính nhất quán dữ liệu.
3. **Hỏi: Tại sao dùng `httpOnly` Cookie thay vì lưu JWT trong `localStorage`?**
   - *Đáp:* Ngăn chặn đánh cắp token qua tấn công XSS; FE đi qua Next.js rewrites (`/api/*` → BE) kết hợp cơ chế auto-refresh token trong Axios interceptor khi gặp `401`.
4. **Hỏi: Dữ liệu nhạy cảm của gia sư (CCCD, tài khoản ngân hàng) được bảo vệ ra sao?**
   - *Đáp:* CCCD được mã hóa trước khi lưu DB và dùng HMAC hash để kiểm tra trùng lặp mà không cần giải mã toàn bảng; chỉ vai trò có thẩm quyền mới được truy cập.
5. **Hỏi: Học phí và thù lao xử lý thế nào khi có buổi báo nghỉ/học bù?**
   - *Đáp:* Mỗi buổi học (`BuoiHoc`) có trạng thái riêng và bảng xác nhận (`XacNhanBuoiHoc`). Kỳ tính học phí (`PhieuHocPhi`) và bảng thù lao (`BangThuLao`) chỉ tổng hợp những buổi đã hoàn thành/xác nhận hợp lệ theo đơn giá ghi danh (`GiaGhiDanh`).
