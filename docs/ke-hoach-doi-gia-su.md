# Kế hoạch đổi gia sư chính cho lớp đang học

## Bàn giao Frontend

- Mở **Điều phối → Lớp học → chọn mã lớp → Đổi gia sư**. Route là `/dieu-phoi/lop/[ma]/doi-gia-su`. Chỉ điều phối viên có thể đổi. Màn chi tiết hiển thị phân công sắp tới khi lớp đã có ngày bàn giao.
- Bản mẫu dùng `npm run dev:fe` từ thư mục gốc với `NEXT_PUBLIC_API_MOCKING="true"` trong `fe/.env.local`. Mở trực tiếp `/dieu-phoi/lop/LP00815/doi-gia-su?demo=doi-gia-su` để MSW trả tài khoản điều phối mẫu. Bản mẫu dùng ngày 30/11/2026 và lưu riêng trên trình duyệt. Sau khi xác nhận, mở lại đường dẫn này để đặt lại riêng lượt đổi của lớp mẫu.
- Khi dùng API thật, đặt `NEXT_PUBLIC_API_MOCKING="false"`, cấu hình `BACKEND_URL`, khởi động lại Frontend và đăng nhập tài khoản điều phối. Chạy `npm run gen:api` từ thư mục gốc sau khi cập nhật OpenAPI. Client Orval được sinh tự động và không lưu trong Git.
- Chọn ứng viên chỉ để xem lịch. Nút **Ghi nhận lựa chọn của phụ huynh** mới lưu lựa chọn. Nhập mức thù lao đã thỏa thuận để xem kết quả kiểm tra. Khi nhận lỗi 409, dùng **Thử lại** để tải dữ liệu mới, kiểm tra trước khi xác nhận lại.
- Màn chi tiết lớp và lịch học dùng chung `GET /api/sessions`. Chi tiết lớp lọc theo `lopHocId`, hiển thị tối đa 500 buổi và tên gia sư thực dạy từng buổi. Sau khi xác nhận, ứng dụng tải lại dữ liệu lớp và lịch. Khi tải lại trang, API chi tiết lớp cung cấp `phanCongSapToi` nếu chưa đến ngày bàn giao. Kiểm tra xung đột dùng API preview riêng.
- **Đổi lịch cố định** hiện hiển thị hướng dẫn do chưa có màn điều chỉnh lịch. Chức năng này không thay đổi giờ học.

## Bàn giao Backend đã triển khai

Hợp đồng API nằm ở `openapi.json`. Cả bốn endpoint yêu cầu phiên đăng nhập của `DIEU_PHOI`. Dùng ID số của lớp, không truyền mã LP. Các giá trị bên dưới chỉ là ví dụ.

1. Gọi `GET /api/classes/815/tutor-change/candidates?ngayCuoi=2026-12-30`. Lấy `phanCongCuId`, `phuHuynh`, `ungVien` và `luaChon`. Cờ `khopLich` phản ánh lịch tuần. Các buổi lẻ được kiểm tra ở bước xem trước. Nếu đã có thay đổi chờ hiệu lực, API trả 409. Xem `phanCongSapToi` trên API chi tiết lớp.
2. Sau khi trao đổi với gia đình, gọi `POST /api/classes/815/tutor-change/selection`. Mỗi lần ghi nhận tạo một bản ghi mới. Chỉ lựa chọn gần nhất của phân công cũ, đúng gia sư và ngày cuối, được dùng để xác nhận.

   ```json
   {"phanCongCuId":10,"giaSuMoiId":21,"phuHuynhId":3,"ngayCuoi":"2026-12-30"}
   ```

3. Gọi `POST /api/classes/815/tutor-change/preview` với mức thù lao đã thỏa thuận. Mức tối thiểu là 1.000 đồng, tối đa bằng tổng học phí mỗi buổi tại ngày chuyển giao. Có thể xem trước khi phụ huynh chọn. Hiển thị `buoiHoc[].xungDot`, `canhBao` và `lyDoChan`. Đổi ngày, gia sư, lựa chọn hay thù lao thì xem trước lại.

   ```json
   {"phanCongCuId":10,"giaSuMoiId":21,"ngayCuoi":"2026-12-30","thuLaoMoiBuoi":180000}
   ```

4. Chỉ khi `coTheXacNhan` là true, gọi `POST /api/classes/815/tutor-change/confirm` với toàn bộ dữ liệu đầu vào của preview, bổ sung `luaChonId` từ `luaChon.id`, `phienBan` từ phản hồi preview và `lyDo` dài tối đa 1.000 ký tự. Nếu trả 409 thì tải lại thông tin lớp và kiểm tra lại. Khi thành công, dùng `ngayHieuLuc` và `soBuoiDaChuyen` để thông báo kết quả.

Phiên bản đầu chỉ cho ghi nhận khi tất cả học viên đang ghi danh tại ngày chuyển giao có cùng một phụ huynh. Chưa có bước gia sư nhận lời riêng. Ngày cuối tính theo giờ Việt Nam. Ngày hiệu lực là ngày kế tiếp. Nếu chưa sinh buổi, vẫn có thể đổi khi đủ các điều kiện còn lại.

Khi triển khai, áp dụng migration `20261224090000_lua_chon_doi_gia_su` bằng quy trình Prisma của dự án và tạo lại Prisma Client. Từ thư mục `be`, chạy `npm run prisma:generate`, `npm test` và `npm run openapi:export` để kiểm tra trước khi bàn giao.

## Quy tắc bàn giao

Ngày kết thúc phân công trong cơ sở dữ liệu là mốc loại trừ. Nếu ngày dạy cuối là 30/11, phân công cũ kết thúc và phân công mới bắt đầu tại mốc 01/12. Màn chi tiết xác định gia sư theo ngày hiện tại ở Việt Nam. Khi sinh lịch, hệ thống xác định gia sư theo ngày của từng buổi. Lớp vẫn ở trạng thái đang học và giữ nguyên lịch cố định.

## Danh sách kiểm thử nghiệm thu

- LP00815 theo ảnh, dùng dữ liệu kiểm thử với đồng hồ cố định. Ngày cuối của Lê Thảo Vy là 30/11/2026. Trần Quốc Bảo nhận lớp từ 01/12. Buổi 02/12 và 07/12 giữ giờ 17:00–18:30. Buổi 30/11 vẫn thuộc người cũ. Kiểm tra cả trước và sau ngày hiệu lực.
- Một buổi trùng trong nhiều buổi → trả đúng dòng lỗi, không ghi bất kỳ thay đổi nào. Hai buổi tiếp giáp được phép. Buổi hủy không chặn. Cảnh báo di chuyển không tự chặn.
- Chặn sai vai trò, sai trạng thái lớp, chọn lại gia sư cũ, thiếu lý do, thiếu thù lao, sai phụ huynh, lịch vừa thay đổi hoặc hai điều phối viên xác nhận đồng thời.
- Kiểm tra lớp chưa sinh buổi, buổi dạy thay, học bù, đã học, đã điểm danh và dữ liệu thù lao cũ. Mô phỏng lỗi giữa transaction để xác nhận rollback.
- Kiểm tra tải lại trang, quay lại chi tiết, sinh thêm 4 tuần qua mốc đổi và xác minh dữ liệu thật trên cả danh sách lẫn lịch.
