/**
 * Mock adapter cho màn Khiếu nại & Hỗ trợ (`/admin/khieu-nai`) — theo quyết định OQ-1A.
 * Không gọi `new Date()` khi render (tương thích Next.js Cache Components).
 * Khi BE hoàn thiện endpoint `/api/complaints`, chỉ cần thay các hàm đọc/ghi ở đây bằng Orval hooks.
 */

export type ComplaintSeverity = "CAO" | "VUA" | "THAP";
export type ComplaintStatus = "MOI" | "DANG_XU_LY" | "DA_GIAI_QUYET";
export type ComplaintSlaState = "QUA_HAN" | "SAP_QUA_HAN" | "DUNG_HAN" | "HOAN_TAT";

export interface ComplaintTimelineEntry {
  id: string;
  thoiGian: string;
  nguoiThucHien: string;
  hanhDong: string;
  ghiChu?: string;
}

export interface ComplaintTicket {
  id: string;
  ma: string;
  tieuDe: string;
  danhMuc: "Điểm danh" | "Học phí" | "Chất lượng giảng dạy" | "Lịch học" | "Khác";
  mucDo: ComplaintSeverity;
  trangThai: ComplaintStatus;
  slaTrangThai: ComplaintSlaState;
  slaCountdown: string;
  hanSla: string;
  nguoiGui: string;
  vaiTroNguoiGui: "Phụ huynh" | "Gia sư" | "Học viên";
  soDienThoai: string;
  lopMa?: string;
  monHoc?: string;
  giaSuTen?: string;
  nguoiPhuTrach: string;
  ngayTao: string;
  noiDung: string;
  timeline: ComplaintTimelineEntry[];
}

export const SEVERITY_LABEL: Record<ComplaintSeverity, string> = {
  CAO: "Cao",
  VUA: "Vừa",
  THAP: "Thấp",
};

export const COMPLAINT_STATUS_LABEL: Record<ComplaintStatus, string> = {
  MOI: "Mới tiếp nhận",
  DANG_XU_LY: "Đang xử lý",
  DA_GIAI_QUYET: "Đã giải quyết",
};

export const SLA_LABEL: Record<ComplaintSlaState, string> = {
  QUA_HAN: "Quá hạn SLA",
  SAP_QUA_HAN: "Sắp quá hạn",
  DUNG_HAN: "Trong hạn SLA",
  HOAN_TAT: "Đạt SLA",
};

export const ASSIGNEE_OPTIONS = [
  "Phạm Ngọc Linh",
  "Trần Minh Quân",
  "Nguyễn Thảo Nhi",
  "Lê Hoàng Phúc",
] as const;

export const MOCK_COMPLAINT_TICKETS: ComplaintTicket[] = [
  {
    id: "kn-1",
    ma: "KN00142",
    tieuDe: "Phản đối xác nhận buổi học BH000214 — gia sư đến trễ 25 phút",
    danhMuc: "Điểm danh",
    mucDo: "CAO",
    trangThai: "MOI",
    slaTrangThai: "QUA_HAN",
    slaCountdown: "Quá hạn 2g 15p",
    hanSla: "24/11/2026 · 14:00",
    nguoiGui: "Trần Thu Hà",
    vaiTroNguoiGui: "Phụ huynh",
    soDienThoai: "090 123 4567",
    lopMa: "LP00824",
    monHoc: "Toán 8",
    giaSuTen: "Nguyễn Minh Anh",
    nguoiPhuTrach: "Phạm Ngọc Linh",
    ngayTao: "24/11/2026 · 08:30",
    noiDung:
      "Buổi học tối 23/11 gia sư đến trễ 25 phút do kẹt xe nhưng hệ thống vẫn ghi đủ 90 phút và tính đủ 100% học phí. Gia đình đề nghị điều chỉnh bù 25 phút vào buổi kế tiếp.",
    timeline: [
      {
        id: "tl-1",
        thoiGian: "24/11/2026 · 08:30",
        nguoiThucHien: "Trần Thu Hà (Phụ huynh)",
        hanhDong: "Gửi khiếu nại từ mục Xác nhận buổi học",
      },
      {
        id: "tl-2",
        thoiGian: "24/11/2026 · 08:45",
        nguoiThucHien: "Hệ thống",
        hanhDong: "Tự động phân công cho Phạm Ngọc Linh (SLA 4 giờ)",
      },
    ],
  },
  {
    id: "kn-2",
    ma: "KN00141",
    tieuDe: "Sai lệch số buổi trên phiếu học phí tháng 11 (PH-202611-008)",
    danhMuc: "Học phí",
    mucDo: "CAO",
    trangThai: "DANG_XU_LY",
    slaTrangThai: "SAP_QUA_HAN",
    slaCountdown: "Còn 1g 40p",
    hanSla: "24/11/2026 · 18:00",
    nguoiGui: "Võ Thanh Tùng",
    vaiTroNguoiGui: "Phụ huynh",
    soDienThoai: "091 882 3412",
    lopMa: "LP00814",
    monHoc: "Vật lý 10",
    giaSuTen: "Đỗ Thành Long",
    nguoiPhuTrach: "Trần Minh Quân",
    ngayTao: "24/11/2026 · 10:15",
    noiDung:
      "Buổi ngày 14/11 gia đình đã báo nghỉ có phép trước 24 giờ qua Zalo điều phối nhưng vẫn bị tính vào tổng 8 buổi của phiếu học phí tháng 11.",
    timeline: [
      {
        id: "tl-3",
        thoiGian: "24/11/2026 · 10:15",
        nguoiThucHien: "Võ Thanh Tùng (Phụ huynh)",
        hanhDong: "Tạo yêu cầu đối soát phiếu học phí",
      },
      {
        id: "tl-4",
        thoiGian: "24/11/2026 · 11:05",
        nguoiThucHien: "Trần Minh Quân",
        hanhDong: "Tiếp nhận và đang đối chiếu log báo nghỉ với kế toán",
        ghiChu: "Đã xác nhận tin nhắn báo nghỉ ngày 13/11 lúc 14:20.",
      },
    ],
  },
  {
    id: "kn-3",
    ma: "KN00140",
    tieuDe: "Đề nghị đổi gia sư môn Ngữ văn 9 do lịch thi giữa kỳ thay đổi",
    danhMuc: "Lịch học",
    mucDo: "VUA",
    trangThai: "DANG_XU_LY",
    slaTrangThai: "SAP_QUA_HAN",
    slaCountdown: "Còn 3g 10p",
    hanSla: "24/11/2026 · 19:30",
    nguoiGui: "Phạm Hoài An",
    vaiTroNguoiGui: "Phụ huynh",
    soDienThoai: "098 445 7710",
    lopMa: "LP00813",
    monHoc: "Ngữ văn 9",
    giaSuTen: "Nguyễn Hải Yến",
    nguoiPhuTrach: "Nguyễn Thảo Nhi",
    ngayTao: "23/11/2026 · 19:30",
    noiDung:
      "Cháu đổi lịch học thêm trên trường vào tối Thứ 3 và Thứ 6 nên không khớp lịch gia sư hiện tại. Nhờ trung tâm hỗ trợ sắp xếp khung Thứ 4 và Chủ nhật hoặc đề xuất gia sư mới.",
    timeline: [
      {
        id: "tl-5",
        thoiGian: "23/11/2026 · 19:30",
        nguoiThucHien: "Phạm Hoài An (Phụ huynh)",
        hanhDong: "Gửi yêu cầu hỗ trợ đổi lịch / đổi gia sư",
      },
      {
        id: "tl-6",
        thoiGian: "24/11/2026 · 09:10",
        nguoiThucHien: "Nguyễn Thảo Nhi",
        hanhDong: "Đã liên hệ gia sư Hải Yến kiểm tra lịch trống cuối tuần",
      },
    ],
  },
  {
    id: "kn-4",
    ma: "KN00139",
    tieuDe: "Gia sư phản ánh thiếu giáo trình ôn luyện IELTS theo yêu cầu ban đầu",
    danhMuc: "Chất lượng giảng dạy",
    mucDo: "VUA",
    trangThai: "MOI",
    slaTrangThai: "DUNG_HAN",
    slaCountdown: "Còn 14g 20p",
    hanSla: "25/11/2026 · 10:00",
    nguoiGui: "Phạm Khánh Linh",
    vaiTroNguoiGui: "Gia sư",
    soDienThoai: "093 771 2208",
    lopMa: "LP00812",
    monHoc: "Tiếng Anh 7",
    giaSuTen: "Phạm Khánh Linh",
    nguoiPhuTrach: "Phạm Ngọc Linh",
    ngayTao: "24/11/2026 · 13:10",
    noiDung:
      "Phụ huynh yêu cầu chuyển sang luyện IELTS nền tảng nhưng hồ sơ yêu cầu ban đầu ghi ôn bám sát SGK lớp 7. Nhờ điều phối thống nhất lại lộ trình với gia đình.",
    timeline: [
      {
        id: "tl-7",
        thoiGian: "24/11/2026 · 13:10",
        nguoiThucHien: "Phạm Khánh Linh (Gia sư)",
        hanhDong: "Gửi yêu cầu hỗ trợ học thuật",
      },
    ],
  },
  {
    id: "kn-5",
    ma: "KN00138",
    tieuDe: "Chưa nhận được email xác nhận chuyển khoản học phí kỳ 10",
    danhMuc: "Học phí",
    mucDo: "THAP",
    trangThai: "DANG_XU_LY",
    slaTrangThai: "DUNG_HAN",
    slaCountdown: "Còn 20g 00p",
    hanSla: "25/11/2026 · 15:00",
    nguoiGui: "Nguyễn Ngọc Mai",
    vaiTroNguoiGui: "Phụ huynh",
    soDienThoai: "097 221 9044",
    lopMa: "LP00815",
    monHoc: "Toán 6",
    giaSuTen: "Lê Thảo Vy",
    nguoiPhuTrach: "Lê Hoàng Phúc",
    ngayTao: "24/11/2026 · 14:40",
    noiDung:
      "Gia đình đã chuyển khoản học phí lúc 11:00 hôm nay theo mã VietQR trên phiếu nhưng trạng thái vẫn hiển thị Chờ thanh toán.",
    timeline: [
      {
        id: "tl-8",
        thoiGian: "24/11/2026 · 14:40",
        nguoiThucHien: "Nguyễn Ngọc Mai (Phụ huynh)",
        hanhDong: "Gửi phiếu hỗ trợ xác nhận thanh toán",
      },
      {
        id: "tl-9",
        thoiGian: "24/11/2026 · 15:00",
        nguoiThucHien: "Lê Hoàng Phúc",
        hanhDong: "Chuyển kế toán đối chiếu sao kê ngân hàng cuối ngày",
      },
    ],
  },
  {
    id: "kn-6",
    ma: "KN00135",
    tieuDe: "Yêu cầu bổ sung bài tập nâng cao cho học viên chuẩn bị thi học sinh giỏi",
    danhMuc: "Chất lượng giảng dạy",
    mucDo: "THAP",
    trangThai: "DA_GIAI_QUYET",
    slaTrangThai: "HOAN_TAT",
    slaCountdown: "Hoàn tất sớm 5g",
    hanSla: "22/11/2026 · 17:00",
    nguoiGui: "Trịnh Bảo Châu",
    vaiTroNguoiGui: "Phụ huynh",
    soDienThoai: "090 554 1189",
    lopMa: "LP00811",
    monHoc: "Toán 9",
    giaSuTen: "Trần Quốc Bảo",
    nguoiPhuTrach: "Phạm Ngọc Linh",
    ngayTao: "21/11/2026 · 16:00",
    noiDung:
      "Gia đình muốn tăng tỷ trọng chuyên đề hình học phẳng trong 4 tuần tới để chuẩn bị kỳ thi cấp quận.",
    timeline: [
      {
        id: "tl-10",
        thoiGian: "21/11/2026 · 16:00",
        nguoiThucHien: "Trịnh Bảo Châu (Phụ huynh)",
        hanhDong: "Gửi góp ý học thuật",
      },
      {
        id: "tl-11",
        thoiGian: "22/11/2026 · 11:45",
        nguoiThucHien: "Phạm Ngọc Linh",
        hanhDong: "Đã thống nhất lộ trình 8 chuyên đề hình học với gia sư Trần Quốc Bảo",
        ghiChu: "Phụ huynh xác nhận hài lòng và đóng yêu cầu.",
      },
    ],
  },
];
