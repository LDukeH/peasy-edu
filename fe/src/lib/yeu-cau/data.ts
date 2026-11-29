/**
 * Dữ liệu & nhãn dùng chung cho nhóm màn "Yêu cầu tìm gia sư".
 *
 * Kiểu dữ liệu bám theo `TrangThaiYeuCau` trong openapi.json. Phần fixture bên dưới
 * là dữ liệu minh hoạ lấy từ Figma; khi BE xong logic (W2-C2) thay bằng hook Orval
 * (`useRequestsList`, `useParentsList`, ...) mà không phải đổi UI.
 */

export type TrangThaiYeuCau =
  | "MOI"
  | "DA_TU_VAN"
  | "DANG_TIM_GS"
  | "DA_DE_XUAT"
  | "DANG_HOC_THU"
  | "THANH_CONG"
  | "HUY";

export const TRANG_THAI_YEU_CAU_LABEL: Record<TrangThaiYeuCau, string> = {
  MOI: "Mới",
  DA_TU_VAN: "Đã tư vấn",
  DANG_TIM_GS: "Đang tìm gia sư",
  DA_DE_XUAT: "Đã đề xuất",
  DANG_HOC_THU: "Đang học thử",
  THANH_CONG: "Thành công",
  HUY: "Đã hủy",
};

/** Màu chấm trạng thái trong bảng (theo Figma). */
export const TRANG_THAI_DOT: Record<TrangThaiYeuCau, string> = {
  MOI: "bg-[#52677d]",
  DA_TU_VAN: "bg-[#52677d]",
  DANG_TIM_GS: "bg-[#52677d]",
  DA_DE_XUAT: "bg-[#116f7c]",
  DANG_HOC_THU: "bg-[#52677d]",
  THANH_CONG: "bg-[#116f7c]",
  HUY: "bg-[#c93b3b]",
};

/** 5 bước quy trình hiển thị ở màn Chi tiết yêu cầu. */
export const QUY_TRINH_BUOC = [
  "Tiếp nhận",
  "Đề xuất gia sư",
  "Phụ huynh chọn",
  "Học thử",
  "Mở lớp",
] as const;

export function buocHienTai(status: TrangThaiYeuCau): number {
  switch (status) {
    case "MOI":
    case "DA_TU_VAN":
    case "DANG_TIM_GS":
      return 0;
    case "DA_DE_XUAT":
      return 2;
    case "DANG_HOC_THU":
      return 3;
    case "THANH_CONG":
      return 4;
    default:
      return 0;
  }
}

export interface YeuCauRow {
  ma: string;
  phuHuynh: string;
  phuHuynhMa: string;
  soDienThoai: string;
  email: string;
  hocVien: string;
  mon: string;
  lop: number;
  truong: string;
  khuVuc: string;
  diaChi: string;
  nganSachMin: number;
  nganSachMax: number;
  trangThai: TrangThaiYeuCau;
  phuTrach: string;
  ngayTiepNhan: string;
}

export const YEU_CAU_ROWS: YeuCauRow[] = [
  { ma: "YC01024", phuHuynh: "Trần Thu Hà", phuHuynhMa: "PH00042", soDienThoai: "090 123 4567", email: "ha.tran@email.com", hocVien: "Lê Hoàng Nam", mon: "Toán", lop: 8, truong: "THCS Đống Đa", khuVuc: "Bình Thạnh", diaChi: "Phường 25, Bình Thạnh, TP.HCM", nganSachMin: 230000, nganSachMax: 300000, trangThai: "DANG_TIM_GS", phuTrach: "Ngọc Linh", ngayTiepNhan: "26/10/2026" },
  { ma: "YC01023", phuHuynh: "Nguyễn Ngọc Mai", phuHuynhMa: "PH00043", soDienThoai: "091 382 6145", email: "mai.nguyen@email.com", hocVien: "Nguyễn Bảo An", mon: "Tiếng Anh", lop: 6, truong: "THCS Phú Nhuận", khuVuc: "Phú Nhuận", diaChi: "Phường 9, Phú Nhuận, TP.HCM", nganSachMin: 220000, nganSachMax: 280000, trangThai: "DANG_HOC_THU", phuTrach: "Hồng Nhung", ngayTiepNhan: "25/10/2026" },
  { ma: "YC01022", phuHuynh: "Võ Thanh Tùng", phuHuynhMa: "PH00044", soDienThoai: "093 754 6120", email: "tung.vo@email.com", hocVien: "Võ Minh Khang", mon: "Vật lý", lop: 10, truong: "THPT Tân Bình", khuVuc: "Tân Bình", diaChi: "Phường 4, Tân Bình, TP.HCM", nganSachMin: 280000, nganSachMax: 350000, trangThai: "DANG_HOC_THU", phuTrach: "Ngọc Linh", ngayTiepNhan: "25/10/2026" },
  { ma: "YC01021", phuHuynh: "Đặng Kim Chi", phuHuynhMa: "PH00045", soDienThoai: "090 621 8834", email: "chi.dang@email.com", hocVien: "Đặng Gia Bảo", mon: "Toán", lop: 5, truong: "TH Gò Vấp", khuVuc: "Gò Vấp", diaChi: "Phường 7, Gò Vấp, TP.HCM", nganSachMin: 180000, nganSachMax: 230000, trangThai: "DA_DE_XUAT", phuTrach: "Hồng Nhung", ngayTiepNhan: "24/10/2026" },
  { ma: "YC01020", phuHuynh: "Phạm Hoài An", phuHuynhMa: "PH00046", soDienThoai: "098 241 6035", email: "an.pham@email.com", hocVien: "Phạm Minh Thư", mon: "Ngữ văn", lop: 9, truong: "THCS Bình Thạnh", khuVuc: "Bình Thạnh", diaChi: "Phường 12, Bình Thạnh, TP.HCM", nganSachMin: 220000, nganSachMax: 280000, trangThai: "MOI", phuTrach: "Ngọc Linh", ngayTiepNhan: "24/10/2026" },
  { ma: "YC01019", phuHuynh: "Lê Hồng Phúc", phuHuynhMa: "PH00047", soDienThoai: "097 631 5428", email: "phuc.le@email.com", hocVien: "Lê Tuấn Kiệt", mon: "Hóa học", lop: 11, truong: "THPT Phú Nhuận", khuVuc: "Phú Nhuận", diaChi: "Phường 2, Phú Nhuận, TP.HCM", nganSachMin: 300000, nganSachMax: 380000, trangThai: "THANH_CONG", phuTrach: "Hồng Nhung", ngayTiepNhan: "20/10/2026" },
  { ma: "YC01018", phuHuynh: "Bùi Ngọc Trâm", phuHuynhMa: "PH00048", soDienThoai: "096 703 1824", email: "tram.bui@email.com", hocVien: "Bùi Khánh Vy", mon: "Tiếng Anh", lop: 7, truong: "THCS Gò Vấp", khuVuc: "Gò Vấp", diaChi: "Phường 5, Gò Vấp, TP.HCM", nganSachMin: 220000, nganSachMax: 300000, trangThai: "THANH_CONG", phuTrach: "Ngọc Linh", ngayTiepNhan: "19/10/2026" },
  { ma: "YC01017", phuHuynh: "Trịnh Bảo Châu", phuHuynhMa: "PH00049", soDienThoai: "094 251 6073", email: "chau.trinh@email.com", hocVien: "Trịnh Minh Quân", mon: "Toán", lop: 9, truong: "THCS Bình Thạnh", khuVuc: "Bình Thạnh", diaChi: "Phường 14, Bình Thạnh, TP.HCM", nganSachMin: 250000, nganSachMax: 320000, trangThai: "THANH_CONG", phuTrach: "Ngọc Linh", ngayTiepNhan: "18/10/2026" },
];

/** Số liệu tab ở Figma (tổng toàn hệ thống, không chỉ 8 dòng đang hiển thị). */
export const YEU_CAU_TAB_COUNTS = {
  ALL: 86,
  MOI: 12,
  DA_DE_XUAT: 7,
  DANG_HOC_THU: 5,
  THANH_CONG: 32,
} as const;

export function formatMoney(n: number): string {
  return n.toLocaleString("vi-VN") + " ₫";
}

export function formatBudgetRange(min: number, max: number): string {
  return `${min.toLocaleString("vi-VN")}–${max.toLocaleString("vi-VN")} ₫`;
}

/* ---------------------------- Hồ sơ PH & HV ---------------------------- */

export type TrangThaiHoSo = "DANG_HOC" | "TIEM_NANG" | "TAM_NGHI" | "DA_NGHI";

export const TRANG_THAI_HO_SO_LABEL: Record<TrangThaiHoSo, string> = {
  DANG_HOC: "Đang học",
  TIEM_NANG: "Tiềm năng",
  TAM_NGHI: "Tạm nghỉ",
  DA_NGHI: "Đã nghỉ",
};

export const TRANG_THAI_HO_SO_TONE: Record<TrangThaiHoSo, string> = {
  DANG_HOC: "bg-[#ecfdf3] text-[#166534]",
  TIEM_NANG: "bg-[#eaf7fa] text-[#155e75]",
  TAM_NGHI: "bg-[#fff7de] text-[#7a440a]",
  DA_NGHI: "bg-[#eaf0f5] text-[#3d5266]",
};

export interface HoSoPhuHuynhRow {
  ma: string;
  hoTen: string;
  hocVienTen: string;
  soDienThoai: string;
  soHocVien: number;
  soLop: number;
  kenh: string;
  trangThai: TrangThaiHoSo;
}

export const HO_SO_ROWS: HoSoPhuHuynhRow[] = [
  { ma: "PH00042", hoTen: "Trần Thu Hà", hocVienTen: "Lê Hoàng Nam", soDienThoai: "090 123 4567", soHocVien: 1, soLop: 2, kenh: "Giới thiệu", trangThai: "DANG_HOC" },
  { ma: "PH00043", hoTen: "Nguyễn Ngọc Mai", hocVienTen: "Nguyễn Bảo An", soDienThoai: "091 382 6145", soHocVien: 1, soLop: 1, kenh: "Website", trangThai: "DANG_HOC" },
  { ma: "PH00044", hoTen: "Võ Thanh Tùng", hocVienTen: "Võ Minh Khang", soDienThoai: "093 754 6120", soHocVien: 2, soLop: 2, kenh: "Giới thiệu", trangThai: "DANG_HOC" },
  { ma: "PH00045", hoTen: "Đặng Kim Chi", hocVienTen: "Đặng Gia Bảo", soDienThoai: "090 621 8834", soHocVien: 1, soLop: 1, kenh: "Facebook", trangThai: "TAM_NGHI" },
  { ma: "PH00046", hoTen: "Phạm Hoài An", hocVienTen: "Phạm Minh Thư", soDienThoai: "098 241 6035", soHocVien: 1, soLop: 1, kenh: "Website", trangThai: "DANG_HOC" },
  { ma: "PH00047", hoTen: "Lê Hồng Phúc", hocVienTen: "Lê Tuấn Kiệt", soDienThoai: "097 631 5428", soHocVien: 1, soLop: 1, kenh: "Giới thiệu", trangThai: "DANG_HOC" },
  { ma: "PH00048", hoTen: "Bùi Ngọc Trâm", hocVienTen: "Bùi Khánh Vy", soDienThoai: "096 703 1824", soHocVien: 1, soLop: 0, kenh: "Facebook", trangThai: "DA_NGHI" },
  { ma: "PH00049", hoTen: "Trịnh Bảo Châu", hocVienTen: "Trịnh Minh Quân", soDienThoai: "094 251 6073", soHocVien: 1, soLop: 0, kenh: "Website", trangThai: "TIEM_NANG" },
];

export const HO_SO_TAB_COUNTS: Record<"ALL" | TrangThaiHoSo, number> = {
  ALL: 24,
  DANG_HOC: 15,
  TIEM_NANG: 4,
  TAM_NGHI: 3,
  DA_NGHI: 2,
};

/** Chuẩn hoá SĐT về chuỗi chữ số để so khớp trùng. */
export function normalizePhone(v: string): string {
  return v.replace(/\D/g, "");
}

/** SĐT hợp lệ theo contract W2-C2 (CreateParentDto/CreateStudentDto/SubmitSelfProfileDto): /^0\d{9}$/. */
export function isValidPhone(v: string): boolean {
  return /^0\d{9}$/.test(normalizePhone(v));
}
export const PHONE_ERROR = "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.";

/** Các số trang cần hiển thị: đủ trang nếu ≤ 7, ngược lại 5 trang quanh trang hiện tại. */
export function cuaSoTrang(pageCount: number, current: number): number[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const start = Math.min(Math.max(current - 2, 1), pageCount - 4);
  return Array.from({ length: 5 }, (_, i) => start + i);
}

/* ------------------------ Tạo yêu cầu (helper dùng chung) ------------------------ */

/** Gộp các khung giờ cùng giờ học: ["Thứ 3 18:30–20:00", "Thứ 5 18:30–20:00"] → "Thứ 3, 5 · 18:30–20:00". */
export function gopKhungGio(items: string[]): string {
  const groups = new Map<string, number[]>();
  for (const it of items) {
    const m = it.match(/^Thứ\s*(\d)\s+(.+)$/);
    if (!m) continue;
    groups.set(m[2], [...(groups.get(m[2]) ?? []), Number(m[1])]);
  }
  return Array.from(groups, ([time, days]) => `Thứ ${days.sort((a, b) => a - b).join(", ")} · ${time}`).join("; ");
}

/* ------------------------------ Chi tiết yêu cầu ------------------------------ */

/** Tên đầy đủ của điều phối viên (bảng đang lưu tên rút gọn). */
const DIEU_PHOI_VIEN_FULL_NAME: Record<string, string> = {
  "Ngọc Linh": "Phạm Ngọc Linh",
};
export function tenDieuPhoiVien(short: string): string {
  return DIEU_PHOI_VIEN_FULL_NAME[short] ?? short;
}

/** Gợi ý "Bước tiếp theo" theo bước hiện tại của quy trình (0–4). */
export const BUOC_TIEP_THEO = [
  "Lọc gia sư phù hợp và gửi tối đa 3 hồ sơ để gia đình lựa chọn.",
  "Theo dõi phản hồi của phụ huynh về bộ đề xuất.",
  "Chờ phụ huynh chọn gia sư; nhắc lại nếu quá 24 giờ chưa phản hồi.",
  "Xác nhận kết quả buổi học thử và hỏi ý kiến phụ huynh về việc mở lớp.",
  "Hoàn tất thủ tục mở lớp chính thức.",
] as const;

export interface YeuCauChiTiet {
  lichMongMuon: string;
  mucTieuNgan: string;
  mucHienTai: string;
  moTa: Array<{ tieuDe?: string; noiDung: string }>;
  buoiHoc: string;
  ngayBatDau: string;
  hinhThuc: string;
  kenhTiepNhan: string;
  hinhThucLop: string;
  hanDeXuat: string;
  ghiChu: string;
  lichSu: Array<{ title: string; note: string }>;
}

/** Dữ liệu chi tiết minh hoạ cho YC01024 (khớp Figma). BE xong thì thay bằng hook Orval. */
const CHI_TIET_YC01024: YeuCauChiTiet = {
  lichMongMuon: "Thứ 3, 5 · 18:30–20:00",
  mucTieuNgan: "Củng cố đại số · điểm 8+",
  mucHienTai: "Điểm Toán gần nhất: 6,5 / 10",
  moTa: [
    { noiDung: "Nam hiểu bài trên lớp nhưng còn nhầm dấu và thiếu tự tin khi giải phương trình. Gia đình cần gia sư kiên nhẫn, hướng dẫn từng bước và giao bài tập vừa sức." },
    { tieuDe: "Mục tiêu đến cuối học kỳ I", noiDung: "Đạt từ 8 điểm; tự giải được bài đại số cơ bản." },
    { tieuDe: "Yêu cầu với gia sư", noiDung: "Có bằng chuyên ngành Toán; kinh nghiệm THCS từ 2 năm." },
  ],
  buoiHoc: "2 buổi / tuần · 90 phút / buổi",
  ngayBatDau: "03/11/2026",
  hinhThuc: "Gia sư 1:1 tại nhà học viên",
  kenhTiepNhan: "Hotline · Điều phối nhập thay phụ huynh",
  hinhThucLop: "1 kèm 1",
  hanDeXuat: "27/10/2026 · 17:00",
  ghiChu: "Đã gọi phụ huynh xác nhận lịch. Ưu tiên gia sư có phương pháp củng cố nền tảng. Ngân sách tối đa 300.000 ₫ / buổi.",
  lichSu: [
    { title: "Xác nhận nhu cầu", note: "Ngọc Linh đã liên hệ phụ huynh · 26/10 · 14:20" },
    { title: "Phân công điều phối", note: "Phạm Ngọc Linh · 26/10 · 09:30" },
    { title: "Yêu cầu được gửi", note: "Trần Thu Hà · Cổng gia đình · 26/10 · 09:10" },
  ],
};

/** Chi tiết của một yêu cầu: YC01024 dùng dữ liệu Figma, các yêu cầu khác suy ra từ dòng trong bảng. */
function chiTietMacDinh(row: YeuCauRow): YeuCauChiTiet {
  if (row.ma === "YC01024") return CHI_TIET_YC01024;
  const ngay = row.ngayTiepNhan.slice(0, 5);
  const lichSu: YeuCauChiTiet["lichSu"] = [];
  if (row.trangThai !== "MOI") {
    lichSu.push({ title: "Xác nhận nhu cầu", note: `${row.phuTrach} đã liên hệ phụ huynh · ${ngay}` });
    lichSu.push({ title: "Phân công điều phối", note: `${tenDieuPhoiVien(row.phuTrach)} · ${ngay}` });
  }
  lichSu.push({ title: "Yêu cầu được gửi", note: `${row.phuHuynh} · Cổng gia đình · ${ngay}` });
  return {
    lichMongMuon: "Chưa cập nhật",
    mucTieuNgan: "Chưa cập nhật",
    mucHienTai: "Chưa cập nhật",
    moTa: [{ noiDung: `Yêu cầu tìm gia sư ${row.mon} lớp ${row.lop} cho ${row.hocVien}. Điều phối viên sẽ cập nhật mô tả chi tiết sau khi liên hệ phụ huynh.` }],
    buoiHoc: "Chưa cập nhật",
    ngayBatDau: "Chưa cập nhật",
    hinhThuc: "Gia sư 1:1 tại nhà học viên",
    kenhTiepNhan: "Cổng gia đình",
    hinhThucLop: "1 kèm 1",
    hanDeXuat: "Chưa cập nhật",
    ghiChu: "",
    lichSu,
  };
}

/** Nguồn dữ liệu cho màn chi tiết: dòng bảng + phần bổ sung do điều phối/gia đình nhập (xem store.ts). */
export interface YeuCauChiTietNguon extends YeuCauRow {
  detail?: Partial<YeuCauChiTiet>;
  lichSuThem?: Array<{ title: string; note: string }>;
  ghiChu?: string;
  kenhTiepNhan?: string;
}

/** Chi tiết của một yêu cầu: giá trị mặc định + phần `detail` đã lưu, lịch sử mới nằm trên cùng. */
export function layChiTietYeuCau(row: YeuCauChiTietNguon): YeuCauChiTiet {
  const base = chiTietMacDinh(row);
  const d = row.detail ?? {};
  return {
    ...base,
    ...d,
    kenhTiepNhan: row.kenhTiepNhan ?? d.kenhTiepNhan ?? base.kenhTiepNhan,
    ghiChu: row.ghiChu ?? d.ghiChu ?? base.ghiChu,
    lichSu: [...(row.lichSuThem ?? []), ...(d.lichSu ?? base.lichSu)],
  };
}
