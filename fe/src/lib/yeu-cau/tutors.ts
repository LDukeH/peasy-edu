/**
 * Gia sư ứng viên + công thức xếp hạng cho màn "Ghép gia sư theo tiêu chí".
 * Dữ liệu là MOCK; khi BE xong thay `DANH_SACH_GIA_SU` bằng hook Orval (`useTutorsFindAll`)
 * và giữ nguyên `tongDiem` / `lichTrungKhop` / `duDieuKien` (hoặc chuyển sang BE tính).
 */

export interface GiaSuUngVien {
  id: string;
  ten: string;
  bangCap: string;
  kinhNghiemNam: number;
  mon: string[];
  khuVuc: string[];
  /** Học phí / 90 phút (₫). */
  hocPhi90: number;
  diemDanhGia: number;
  soDanhGia: number;
  lichRanh: string[];
  hinhThuc: Array<"TAI_NHA" | "ONLINE">;
  soLopDangDay: number;
  coBangCap: boolean;
  khongTrungLich: boolean;
  /** Trường đang dạy chính khoá (dùng cho cảnh báo Thông tư 29/2024). */
  truongDangDay?: string;
  /** Điểm thành phần đã chuẩn hoá về thang 100. */
  diem: { danhGia: number; kinhNghiem: number; khuVuc: number; thuLao: number; conTrong: number };
}

export const TRONG_SO = [
  { key: "danhGia", label: "Đánh giá đã xác nhận", short: "Đánh giá", w: 30 },
  { key: "kinhNghiem", label: "Kinh nghiệm", short: "Kinh nghiệm", w: 25 },
  { key: "khuVuc", label: "Độ gần khu vực", short: "Khu vực", w: 20 },
  { key: "thuLao", label: "Độ khớp mức thù lao", short: "Mức thù lao", w: 15 },
  { key: "conTrong", label: "Mức độ còn trống lớp", short: "Còn trống", w: 10 },
] as const;

/** Điểm tổng = Σ (điểm tiêu chí × trọng số), làm tròn số nguyên. */
export function tongDiem(g: GiaSuUngVien): number {
  return Math.round(TRONG_SO.reduce((sum, t) => sum + (g.diem[t.key] * t.w) / 100, 0));
}

export function lichTrungKhop(yeuCau: string[], g: GiaSuUngVien) {
  const tong = yeuCau.length;
  const khop = yeuCau.filter((k) => g.lichRanh.includes(k)).length;
  return { khop, tong, phanTram: tong === 0 ? 0 : Math.round((khop / tong) * 100) };
}

export interface YeuCauGhep {
  mon: string;
  quan: string;
  nganSachMax: number;
  hinhThuc: string;
  khungGio: string[];
  truong: string;
}

export interface BoLoc {
  mon: string;
  /** "" = mọi khu vực (mặc định cho yêu cầu trực tuyến, không ràng buộc quận). */
  quan: string;
  bangCap: boolean;
  kinhNghiem: boolean;
  khongTrungLich: boolean;
  hinhThuc: boolean;
  soLop: boolean;
}

export function duDieuKien(g: GiaSuUngVien, req: YeuCauGhep, f: BoLoc): boolean {
  if (!g.mon.includes(f.mon)) return false;
  if (f.quan !== "" && !g.khuVuc.includes(f.quan)) return false;
  if (req.khungGio.length > 0 && lichTrungKhop(req.khungGio, g).khop < 1) return false;
  if (req.nganSachMax > 0 && g.hocPhi90 > req.nganSachMax) return false;
  if (f.bangCap && !g.coBangCap) return false;
  if (f.kinhNghiem && g.kinhNghiemNam < 2) return false;
  if (f.khongTrungLich && !g.khongTrungLich) return false;
  if (f.hinhThuc && !g.hinhThuc.includes(req.hinhThuc as "TAI_NHA" | "ONLINE")) return false;
  if (f.soLop && g.soLopDangDay >= 5) return false;
  return true;
}

/** Cảnh báo Thông tư 29/2024: giáo viên đang dạy chính khoá tại trường của học viên. */
export function canhBaoTT29(g: GiaSuUngVien, truongHocVien: string): string | null {
  if (g.truongDangDay && truongHocVien && g.truongDangDay.trim().toLowerCase() === truongHocVien.trim().toLowerCase()) {
    return `Cảnh báo TT 29/2024: gia sư là giáo viên đang dạy tại ${g.truongDangDay}, trường của học viên. Cần xác minh không dạy chính khóa.`;
  }
  return null;
}

const T3 = "Thứ 3 18:30–20:00";
const T5 = "Thứ 5 18:30–20:00";
const T7 = "Thứ 7 08:00–11:30";

export const DANH_SACH_GIA_SU: GiaSuUngVien[] = [
  { id: "GS-001", ten: "Nguyễn Minh Anh", bangCap: "Cử nhân Sư phạm Toán", kinhNghiemNam: 4, mon: ["Toán", "Vật lý"], khuVuc: ["Bình Thạnh", "Phú Nhuận", "Gò Vấp"], hocPhi90: 250000, diemDanhGia: 4.9, soDanhGia: 32, lichRanh: [T3, T5, T7], hinhThuc: ["TAI_NHA", "ONLINE"], soLopDangDay: 3, coBangCap: true, khongTrungLich: true, diem: { danhGia: 98, kinhNghiem: 85, khuVuc: 100, thuLao: 80, conTrong: 70 } },
  { id: "GS-002", ten: "Trần Quốc Bảo", bangCap: "Cử nhân Toán học", kinhNghiemNam: 5, mon: ["Toán", "Hóa học"], khuVuc: ["Bình Thạnh", "Tân Bình"], hocPhi90: 280000, diemDanhGia: 4.8, soDanhGia: 27, lichRanh: [T3, T5], hinhThuc: ["TAI_NHA"], soLopDangDay: 2, coBangCap: true, khongTrungLich: true, truongDangDay: "THCS Đống Đa", diem: { danhGia: 96, kinhNghiem: 95, khuVuc: 80, thuLao: 60, conTrong: 80 } },
  { id: "GS-003", ten: "Lê Thảo Vy", bangCap: "Cử nhân Sư phạm Toán", kinhNghiemNam: 3, mon: ["Toán", "Tiếng Anh"], khuVuc: ["Bình Thạnh", "Gò Vấp"], hocPhi90: 230000, diemDanhGia: 4.8, soDanhGia: 19, lichRanh: [T3, T5], hinhThuc: ["TAI_NHA", "ONLINE"], soLopDangDay: 2, coBangCap: true, khongTrungLich: true, diem: { danhGia: 96, kinhNghiem: 65, khuVuc: 90, thuLao: 85, conTrong: 90 } },
  { id: "GS-004", ten: "Phạm Khánh Linh", bangCap: "Cử nhân Ngôn ngữ Anh", kinhNghiemNam: 6, mon: ["Tiếng Anh", "Toán"], khuVuc: ["Bình Thạnh", "Phú Nhuận"], hocPhi90: 260000, diemDanhGia: 4.7, soDanhGia: 41, lichRanh: [T3], hinhThuc: ["TAI_NHA", "ONLINE"], soLopDangDay: 3, coBangCap: true, khongTrungLich: true, diem: { danhGia: 94, kinhNghiem: 90, khuVuc: 85, thuLao: 70, conTrong: 60 } },
  { id: "GS-005", ten: "Hoàng Anh Tuấn", bangCap: "Thạc sĩ Toán ứng dụng", kinhNghiemNam: 7, mon: ["Toán", "Vật lý"], khuVuc: ["Bình Thạnh", "Quận 1"], hocPhi90: 300000, diemDanhGia: 4.9, soDanhGia: 58, lichRanh: [T3, T5], hinhThuc: ["TAI_NHA"], soLopDangDay: 4, coBangCap: true, khongTrungLich: true, diem: { danhGia: 99, kinhNghiem: 90, khuVuc: 70, thuLao: 40, conTrong: 50 } },
  { id: "GS-006", ten: "Đỗ Mai Phương", bangCap: "Cử nhân Sư phạm Hóa", kinhNghiemNam: 2, mon: ["Toán", "Hóa học", "Sinh học"], khuVuc: ["Bình Thạnh"], hocPhi90: 220000, diemDanhGia: 4.6, soDanhGia: 12, lichRanh: [T5], hinhThuc: ["TAI_NHA"], soLopDangDay: 1, coBangCap: true, khongTrungLich: true, diem: { danhGia: 90, kinhNghiem: 55, khuVuc: 100, thuLao: 90, conTrong: 95 } },
  { id: "GS-007", ten: "Vũ Gia Hân", bangCap: "Cử nhân Sư phạm Toán", kinhNghiemNam: 2, mon: ["Toán", "Tiếng Anh"], khuVuc: ["Bình Thạnh", "Phú Nhuận"], hocPhi90: 200000, diemDanhGia: 4.5, soDanhGia: 6, lichRanh: [T3, T5], hinhThuc: ["TAI_NHA", "ONLINE"], soLopDangDay: 0, coBangCap: true, khongTrungLich: true, diem: { danhGia: 85, kinhNghiem: 30, khuVuc: 90, thuLao: 100, conTrong: 100 } },
  { id: "GS-008", ten: "Ngô Thanh Bình", bangCap: "Cử nhân Sư phạm Lý", kinhNghiemNam: 3, mon: ["Toán", "Vật lý"], khuVuc: ["Bình Thạnh", "Gò Vấp"], hocPhi90: 240000, diemDanhGia: 4.7, soDanhGia: 22, lichRanh: [T3, T5, T7], hinhThuc: ["TAI_NHA"], soLopDangDay: 4, coBangCap: true, khongTrungLich: true, diem: { danhGia: 92, kinhNghiem: 70, khuVuc: 85, thuLao: 80, conTrong: 40 } },
  { id: "GS-009", ten: "Lý Minh Châu", bangCap: "Cử nhân Ngữ văn", kinhNghiemNam: 5, mon: ["Ngữ văn", "Tiếng Anh"], khuVuc: ["Tân Bình", "Gò Vấp"], hocPhi90: 230000, diemDanhGia: 4.8, soDanhGia: 30, lichRanh: [T3, T5], hinhThuc: ["TAI_NHA", "ONLINE"], soLopDangDay: 2, coBangCap: true, khongTrungLich: true, diem: { danhGia: 96, kinhNghiem: 85, khuVuc: 60, thuLao: 85, conTrong: 80 } },
  { id: "GS-010", ten: "Bùi Hữu Phúc", bangCap: "Cử nhân Toán học", kinhNghiemNam: 4, mon: ["Toán"], khuVuc: ["Quận 7", "Thủ Đức"], hocPhi90: 250000, diemDanhGia: 4.6, soDanhGia: 15, lichRanh: [T3, T5], hinhThuc: ["TAI_NHA", "ONLINE"], soLopDangDay: 1, coBangCap: true, khongTrungLich: true, diem: { danhGia: 90, kinhNghiem: 80, khuVuc: 40, thuLao: 85, conTrong: 90 } },
];

export const MON_GHEP = ["Toán", "Vật lý", "Hóa học", "Sinh học", "Ngữ văn", "Tiếng Anh"];
export const QUAN_GHEP = ["Bình Thạnh", "Phú Nhuận", "Gò Vấp", "Tân Bình", "Quận 1", "Quận 7", "Thủ Đức"];
