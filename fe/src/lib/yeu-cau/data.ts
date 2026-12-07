/**
 * Dữ liệu & nhãn dùng chung cho nhóm màn "Yêu cầu tìm gia sư" và "Phụ huynh & học viên".
 * Đồng bộ 1:1 với contract W2-C2 (TrangThaiYeuCau, CapHoc, HinhThucHoc, KhungGioMongMuonDto, nganSachMoiBuoi).
 */
import type { KhungGioSlot } from "@/components/common/availability-picker";
import { formatAvailabilitySummary } from "@/components/common/availability-picker";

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

/** Trạng thái cho phép sửa nhu cầu / nhận hoặc bàn giao phụ trách / hủy trực tiếp theo W2-C2 */
export const TRANG_THAI_CHO_PHEP_TAC_DONG: readonly TrangThaiYeuCau[] = [
  "MOI",
  "DA_TU_VAN",
  "DANG_TIM_GS",
] as const;

export function choPhepTacDongYeuCau(status: TrangThaiYeuCau): boolean {
  return TRANG_THAI_CHO_PHEP_TAC_DONG.includes(status);
}

/** Màu chấm trạng thái (7 trạng thái phân biệt rõ ràng). */
export const TRANG_THAI_DOT: Record<TrangThaiYeuCau, string> = {
  MOI: "bg-[#0891b2]",
  DA_TU_VAN: "bg-[#52677d]",
  DANG_TIM_GS: "bg-[#b2730d]",
  DA_DE_XUAT: "bg-[#116f7c]",
  DANG_HOC_THU: "bg-[#4338ca]",
  THANH_CONG: "bg-[#166534]",
  HUY: "bg-[#c93b3b]",
};

/** 5 bước quy trình hiển thị ở màn Chi tiết yêu cầu. */
export const QUY_TRINH_BUOC = [
  "Tiếp nhận & tư vấn",
  "Tìm gia sư",
  "Đã đề xuất",
  "Học thử",
  "Mở lớp",
] as const;

export function buocHienTai(status: TrangThaiYeuCau): number {
  switch (status) {
    case "MOI":
    case "DA_TU_VAN":
      return 0;
    case "DANG_TIM_GS":
      return 1;
    case "DA_DE_XUAT":
      return 2;
    case "DANG_HOC_THU":
      return 3;
    case "THANH_CONG":
      return 4;
    case "HUY":
      return -1;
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
  /** Ngân sách dự kiến / buổi (1 trường không bắt buộc theo OQ-04 & RequestNeedsDto) */
  nganSachMoiBuoi: number | null;
  /** Giữ tương thích với bộ lọc gia sư (tutors.ts) */
  nganSachMin: number;
  nganSachMax: number;
  trangThai: TrangThaiYeuCau;
  /** Rỗng "" nghĩa là chưa có điều phối viên phụ trách (nhanVienPhuTrachId == null) */
  phuTrach: string;
  ngayTiepNhan: string;
  /** ISO YYYY-MM-DD để tính độ khẩn cấp */
  ngayTiepNhanIso?: string;
  ngayMuonBatDauIso?: string;
  hinhThucHoc?: "TAI_NHA" | "ONLINE";
}

/** Danh sách dữ liệu mẫu tuân thủ TT 29/2024 (Lớp 5 dùng môn năng khiếu/kỹ năng) và đủ các trạng thái */
export const YEU_CAU_ROWS: YeuCauRow[] = [
  {
    ma: "YC01024",
    phuHuynh: "Trần Thu Hà",
    phuHuynhMa: "PH00042",
    soDienThoai: "090 123 4567",
    email: "ha.tran@email.com",
    hocVien: "Lê Hoàng Nam",
    mon: "Toán",
    lop: 8,
    truong: "THCS Đống Đa",
    khuVuc: "Bình Thạnh",
    diaChi: "Phường 25, Bình Thạnh, TP.HCM",
    nganSachMoiBuoi: 280000,
    nganSachMin: 280000,
    nganSachMax: 280000,
    trangThai: "DANG_TIM_GS",
    phuTrach: "Ngọc Linh",
    ngayTiepNhan: "26/10/2026",
    ngayTiepNhanIso: "2026-10-26",
    ngayMuonBatDauIso: "2026-11-03",
    hinhThucHoc: "TAI_NHA",
  },
  {
    ma: "YC01025",
    phuHuynh: "Phạm Hoài An",
    phuHuynhMa: "PH00046",
    soDienThoai: "098 241 6035",
    email: "an.pham@email.com",
    hocVien: "Phạm Minh Thư",
    mon: "Ngữ văn",
    lop: 9,
    truong: "THCS Bình Thạnh",
    khuVuc: "Bình Thạnh",
    diaChi: "Phường 12, Bình Thạnh, TP.HCM",
    nganSachMoiBuoi: 250000,
    nganSachMin: 250000,
    nganSachMax: 250000,
    trangThai: "MOI",
    phuTrach: "",
    ngayTiepNhan: "27/10/2026",
    ngayTiepNhanIso: "2026-10-27",
    ngayMuonBatDauIso: "2026-11-02",
    hinhThucHoc: "TAI_NHA",
  },
  {
    ma: "YC01023",
    phuHuynh: "Nguyễn Ngọc Mai",
    phuHuynhMa: "PH00043",
    soDienThoai: "091 382 6145",
    email: "mai.nguyen@email.com",
    hocVien: "Nguyễn Bảo An",
    mon: "Tiếng Anh",
    lop: 6,
    truong: "THCS Phú Nhuận",
    khuVuc: "Phú Nhuận",
    diaChi: "Phường 9, Phú Nhuận, TP.HCM",
    nganSachMoiBuoi: 250000,
    nganSachMin: 250000,
    nganSachMax: 250000,
    trangThai: "DANG_HOC_THU",
    phuTrach: "Hồng Nhung",
    ngayTiepNhan: "25/10/2026",
    ngayTiepNhanIso: "2026-10-25",
    ngayMuonBatDauIso: "2026-11-05",
    hinhThucHoc: "TAI_NHA",
  },
  {
    ma: "YC01022",
    phuHuynh: "Võ Thanh Tùng",
    phuHuynhMa: "PH00044",
    soDienThoai: "093 754 6120",
    email: "tung.vo@email.com",
    hocVien: "Võ Minh Khang",
    mon: "Vật lý",
    lop: 10,
    truong: "THPT Tân Bình",
    khuVuc: "Trực tuyến",
    diaChi: "",
    nganSachMoiBuoi: 300000,
    nganSachMin: 300000,
    nganSachMax: 300000,
    trangThai: "DA_TU_VAN",
    phuTrach: "Ngọc Linh",
    ngayTiepNhan: "25/10/2026",
    ngayTiepNhanIso: "2026-10-25",
    ngayMuonBatDauIso: "2026-11-06",
    hinhThucHoc: "ONLINE",
  },
  {
    ma: "YC01021",
    phuHuynh: "Đặng Kim Chi",
    phuHuynhMa: "PH00045",
    soDienThoai: "090 621 8834",
    email: "chi.dang@email.com",
    hocVien: "Đặng Gia Bảo",
    mon: "Cờ vua & Tư duy",
    lop: 5,
    truong: "TH Gò Vấp",
    khuVuc: "Gò Vấp",
    diaChi: "Phường 7, Gò Vấp, TP.HCM",
    nganSachMoiBuoi: 220000,
    nganSachMin: 220000,
    nganSachMax: 220000,
    trangThai: "DA_DE_XUAT",
    phuTrach: "Hồng Nhung",
    ngayTiepNhan: "24/10/2026",
    ngayTiepNhanIso: "2026-10-24",
    ngayMuonBatDauIso: "2026-11-10",
    hinhThucHoc: "TAI_NHA",
  },
  {
    ma: "YC01019",
    phuHuynh: "Lê Hồng Phúc",
    phuHuynhMa: "PH00047",
    soDienThoai: "097 631 5428",
    email: "phuc.le@email.com",
    hocVien: "Lê Tuấn Kiệt",
    mon: "Hóa học",
    lop: 11,
    truong: "THPT Phú Nhuận",
    khuVuc: "Phú Nhuận",
    diaChi: "Phường 2, Phú Nhuận, TP.HCM",
    nganSachMoiBuoi: 320000,
    nganSachMin: 320000,
    nganSachMax: 320000,
    trangThai: "THANH_CONG",
    phuTrach: "Hồng Nhung",
    ngayTiepNhan: "20/10/2026",
    ngayTiepNhanIso: "2026-10-20",
    hinhThucHoc: "TAI_NHA",
  },
  {
    ma: "YC01018",
    phuHuynh: "Bùi Ngọc Trâm",
    phuHuynhMa: "PH00048",
    soDienThoai: "096 703 1824",
    email: "tram.bui@email.com",
    hocVien: "Bùi Khánh Vy",
    mon: "Tiếng Anh",
    lop: 7,
    truong: "THCS Gò Vấp",
    khuVuc: "Gò Vấp",
    diaChi: "Phường 5, Gò Vấp, TP.HCM",
    nganSachMoiBuoi: 260000,
    nganSachMin: 260000,
    nganSachMax: 260000,
    trangThai: "THANH_CONG",
    phuTrach: "Ngọc Linh",
    ngayTiepNhan: "19/10/2026",
    ngayTiepNhanIso: "2026-10-19",
    hinhThucHoc: "TAI_NHA",
  },
  {
    ma: "YC01017",
    phuHuynh: "Trịnh Bảo Châu",
    phuHuynhMa: "PH00049",
    soDienThoai: "094 251 6073",
    email: "chau.trinh@email.com",
    hocVien: "Trịnh Minh Quân",
    mon: "Toán",
    lop: 9,
    truong: "THCS Bình Thạnh",
    khuVuc: "Bình Thạnh",
    diaChi: "Phường 14, Bình Thạnh, TP.HCM",
    nganSachMoiBuoi: null,
    nganSachMin: 0,
    nganSachMax: 0,
    trangThai: "HUY",
    phuTrach: "Ngọc Linh",
    ngayTiepNhan: "18/10/2026",
    ngayTiepNhanIso: "2026-10-18",
    hinhThucHoc: "TAI_NHA",
  },
];

export function formatMoney(n: number | null | undefined): string {
  if (n === null || n === undefined || n <= 0) return "Chưa đặt ngân sách";
  return `${n.toLocaleString("vi-VN")} ₫`;
}

export function formatBudgetPerSession(n: number | null | undefined): string {
  if (n === null || n === undefined || n <= 0) return "Thỏa thuận";
  return `${n.toLocaleString("vi-VN")} ₫ / buổi`;
}

/** @deprecated Kept for backwards compatibility; formats single budget cleanly */
export function formatBudgetRange(min: number, max: number): string {
  const target = max || min;
  if (!target || target <= 0) return "Thỏa thuận";
  if (min && max && min !== max) {
    return `${min.toLocaleString("vi-VN")}–${max.toLocaleString("vi-VN")} ₫`;
  }
  return `${target.toLocaleString("vi-VN")} ₫`;
}

function formatLocalDateIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Tính nhãn khẩn cấp dựa trên SLA tiếp nhận hoặc ngày bắt đầu gần (OQ-06) */
export function tinhNhanKhanCap(row: YeuCauRow): string | null {
  if (!choPhepTacDongYeuCau(row.trangThai)) return null;
  if (!row.phuTrach) return "Chưa phân công";
  if (row.trangThai === "MOI") return "Cần tư vấn (24h)";
  const today = new Date();
  const latestUrgentDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + 7,
  );
  const startDate = row.ngayMuonBatDauIso;
  if (
    startDate &&
    startDate >= formatLocalDateIso(today) &&
    startDate <= formatLocalDateIso(latestUrgentDate)
  ) {
    return "Sắp đến ngày học";
  }
  return null;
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
  DA_NGHI: "bg-[#eaf0f5] text-[#33465c]",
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

export function normalizePhone(v: string): string {
  return v.replace(/\D/g, "");
}

export function isValidPhone(v: string): boolean {
  return /^0\d{9}$/.test(normalizePhone(v));
}
export const PHONE_ERROR = "Số điện thoại gồm 10 chữ số, bắt đầu bằng số 0";

export function cuaSoTrang(pageCount: number, current: number): number[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const start = Math.min(Math.max(current - 2, 1), pageCount - 4);
  return Array.from({ length: 5 }, (_, i) => start + i);
}

export function gopKhungGio(items: string[]): string {
  const groups = new Map<string, string[]>();
  for (const it of items) {
    const m = it.match(/^(Thứ\s*\d|Chủ\s*nhật)\s+(.+)$/i);
    if (!m) continue;
    const dayLabel = m[1]!;
    const timeRange = m[2]!;
    groups.set(timeRange, [...(groups.get(timeRange) ?? []), dayLabel]);
  }
  if (groups.size === 0) return items.join("; ");
  return Array.from(groups, ([time, days]) => {
    const nums = days.map((d) => d.match(/\d/)?.[0]).filter(Boolean);
    const label =
      nums.length === days.length && days.length > 1
        ? `Thứ ${nums.join(", ")}`
        : days.join(", ");
    return `${label} (${time})`;
  }).join("; ");
}

export function formatKhungGioFromSlotsOrStrings(
  slots?: KhungGioSlot[],
  legacy?: string[],
): string {
  if (slots && slots.length > 0) return formatAvailabilitySummary(slots);
  if (legacy && legacy.length > 0) return gopKhungGio(legacy);
  return "Chưa cập nhật";
}

/* ------------------------------ Chi tiết yêu cầu ------------------------------ */

const DIEU_PHOI_VIEN_FULL_NAME: Record<string, string> = {
  "Ngọc Linh": "Phạm Ngọc Linh",
  "Hồng Nhung": "Nguyễn Hồng Nhung",
};

export function tenDieuPhoiVien(short: string): string {
  if (!short) return "Chưa phân công";
  return DIEU_PHOI_VIEN_FULL_NAME[short] ?? short;
}

export const BUOC_TIEP_THEO_THEO_TRANG_THAI: Record<TrangThaiYeuCau, string> = {
  MOI: "Liên hệ phụ huynh trong 24 giờ làm việc để tư vấn và kiểm tra thông tin nhu cầu",
  DA_TU_VAN: "Xác nhận chốt nhu cầu học tập để chuyển yêu cầu sang hàng đợi tìm gia sư",
  DANG_TIM_GS: "Lọc gia sư phù hợp theo tiêu chí và gửi tối đa 3 hồ sơ để gia đình lựa chọn",
  DA_DE_XUAT: "Theo dõi phản hồi của phụ huynh đối với danh sách gia sư đã đề xuất",
  DANG_HOC_THU: "Theo dõi kết quả buổi học thử và xác nhận quyết định mở lớp của gia đình",
  THANH_CONG: "Yêu cầu đã hoàn tất và chuyển sang lớp học chính thức",
  HUY: "Yêu cầu đã đóng — không thực hiện thêm thao tác điều phối",
};

export interface YeuCauChiTiet {
  lichMongMuon: string;
  mucTieu: string;
  mucHienTai: string;
  tieuChiGiaSu: string;
  soBuoiMoiTuan: number;
  thoiLuongPhut: number;
  ngayBatDau: string;
  hinhThucLabel: string;
  kenhTiepNhan: string;
  hanDeXuat: string;
  lichSu: Array<{ title: string; note: string }>;
}

const CHI_TIET_YC01024: YeuCauChiTiet = {
  lichMongMuon: "Thứ 3, 5 (18:30–20:00)",
  mucTieu:
    "Nam hiểu bài trên lớp nhưng còn nhầm dấu và thiếu tự tin khi giải phương trình. Củng cố đại số, đạt từ 8 điểm cuối học kỳ I.",
  mucHienTai: "Điểm Toán gần nhất: 6,5 / 10",
  tieuChiGiaSu: "Chuyên ngành Toán hoặc Sư phạm Toán, kiên nhẫn, có kinh nghiệm dạy THCS từ 2 năm",
  soBuoiMoiTuan: 2,
  thoiLuongPhut: 90,
  ngayBatDau: "03/11/2026",
  hinhThucLabel: "Tại nhà",
  kenhTiepNhan: "Hotline (Điều phối tạo hộ phụ huynh)",
  hanDeXuat: "27/10/2026 17:00",
  lichSu: [
    { title: "Xác nhận nhu cầu", note: "Phạm Ngọc Linh — 26/10/2026 14:20" },
    { title: "Đã tư vấn phụ huynh", note: "Phạm Ngọc Linh — 26/10/2026 10:15" },
    { title: "Phân công phụ trách", note: "Phạm Ngọc Linh — 26/10/2026 09:30" },
    { title: "Tiếp nhận yêu cầu", note: "Trần Thu Hà qua Hotline — 26/10/2026 09:10" },
  ],
};

function chiTietMacDinh(row: YeuCauRow): YeuCauChiTiet {
  if (row.ma === "YC01024") return CHI_TIET_YC01024;
  const lichSu: YeuCauChiTiet["lichSu"] = [];
  if (
    row.trangThai === "DANG_TIM_GS" ||
    row.trangThai === "DA_DE_XUAT" ||
    row.trangThai === "DANG_HOC_THU" ||
    row.trangThai === "THANH_CONG"
  ) {
    lichSu.push({
      title: "Xác nhận nhu cầu",
      note: `${tenDieuPhoiVien(row.phuTrach)} — ${row.ngayTiepNhan}`,
    });
  }
  if (row.trangThai !== "MOI" && row.phuTrach) {
    lichSu.push({
      title: "Phân công phụ trách",
      note: `${tenDieuPhoiVien(row.phuTrach)} — ${row.ngayTiepNhan}`,
    });
  }
  lichSu.push({
    title: "Tiếp nhận yêu cầu",
    note: `${row.phuHuynh} — ${row.ngayTiepNhan}`,
  });
  return {
    lichMongMuon: "Thứ 2, 4 (18:30–20:00)",
    mucTieu: `Bổ trợ kiến thức môn ${row.mon} lớp ${row.lop} theo tiến độ trên trường cho ${row.hocVien}.`,
    mucHienTai: "Chưa cập nhật",
    tieuChiGiaSu: "Chưa có yêu cầu riêng",
    soBuoiMoiTuan: 2,
    thoiLuongPhut: 90,
    ngayBatDau: row.ngayMuonBatDauIso
      ? row.ngayMuonBatDauIso.split("-").reverse().join("/")
      : "Chưa cập nhật",
    hinhThucLabel: row.hinhThucHoc === "ONLINE" ? "Trực tuyến" : "Tại nhà",
    kenhTiepNhan: "Cổng gia đình",
    hanDeXuat: row.phuTrach ? "Trong 24 giờ làm việc" : "Chờ nhận phụ trách",
    lichSu,
  };
}

export interface YeuCauChiTietNguon extends YeuCauRow {
  detail?: Partial<YeuCauChiTiet>;
  lichSuThem?: Array<{ title: string; note: string }>;
  kenhTiepNhan?: string;
}

export function layChiTietYeuCau(row: YeuCauChiTietNguon): YeuCauChiTiet {
  const base = chiTietMacDinh(row);
  const d = row.detail ?? {};
  return {
    ...base,
    ...d,
    kenhTiepNhan: row.kenhTiepNhan ?? d.kenhTiepNhan ?? base.kenhTiepNhan,
    lichSu: [...(row.lichSuThem ?? []), ...(d.lichSu ?? base.lichSu)],
  };
}
