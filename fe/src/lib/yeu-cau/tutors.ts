/**
 * Gia sư ứng viên + công thức xếp hạng cho màn "Ghép gia sư theo tiêu chí".
 * Dữ liệu là MOCK; khi BE xong thay `DANH_SACH_GIA_SU` bằng hook Orval (`useTutorsFindAll`)
 * và giữ nguyên `tongDiem` / `lichTrungKhop` / `duDieuKien` (hoặc chuyển sang BE tính).
 */

export interface GiaSuUngVien {
  id: string;
  /** Mã hiển thị chuẩn BE (vd. GS00018). */
  maSo?: string;
  ten: string;
  gioiTinh?: "NAM" | "NU";
  bangCap: string;
  truongDaoTao?: string;
  chuyenNganh?: string;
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
  /** Thông tin dùng cho màn A02 So sánh gia sư (mock). */
  theManh?: string;
  phuHopMucTieu?: string;
  lyDoDeXuat?: string;
  lichHocThuDeXuat?: string;
  gioiThieu?: string;
  /** Chỉ hiển thị sau khi gia sư xác nhận NHAN. */
  soDienThoai?: string;
  email?: string;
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
  {
    id: "GS-001",
    maSo: "GS00018",
    ten: "Nguyễn Minh Anh",
    gioiTinh: "NU",
    bangCap: "Cử nhân Sư phạm Toán",
    truongDaoTao: "ĐH Sư phạm TP.HCM",
    chuyenNganh: "Sư phạm Toán",
    kinhNghiemNam: 4,
    mon: ["Toán", "Vật lý"],
    khuVuc: ["Bình Thạnh", "Phú Nhuận", "Gò Vấp"],
    hocPhi90: 250000,
    diemDanhGia: 4.9,
    soDanhGia: 32,
    lichRanh: [T3, T5, T7],
    hinhThuc: ["TAI_NHA", "ONLINE"],
    soLopDangDay: 3,
    coBangCap: true,
    khongTrungLich: true,
    theManh: "Củng cố nền tảng, kiên nhẫn",
    phuHopMucTieu: "Rất phù hợp",
    lyDoDeXuat: "Củng cố đại số từng bước, giúp Nam bớt nhầm dấu",
    lichHocThuDeXuat: "29/10 · 18:30",
    gioiThieu: "Tôi chia nhỏ bài toán, giúp học viên hiểu bản chất và tự giải thích cách làm. Mỗi buổi có mục tiêu rõ ràng và bài tập vừa sức.",
    soDienThoai: "090 234 5678",
    email: "minhanh.nguyen@email.com",
    diem: { danhGia: 98, kinhNghiem: 85, khuVuc: 100, thuLao: 80, conTrong: 70 },
  },
  {
    id: "GS-002",
    maSo: "GS00019",
    ten: "Trần Quốc Bảo",
    gioiTinh: "NAM",
    bangCap: "Cử nhân Toán học",
    truongDaoTao: "ĐH Khoa học Tự nhiên",
    chuyenNganh: "Toán học",
    kinhNghiemNam: 5,
    mon: ["Toán", "Hóa học"],
    khuVuc: ["Bình Thạnh", "Tân Bình"],
    hocPhi90: 280000,
    diemDanhGia: 4.8,
    soDanhGia: 27,
    lichRanh: [T3, T5],
    hinhThuc: ["TAI_NHA"],
    soLopDangDay: 2,
    coBangCap: true,
    khongTrungLich: true,
    truongDangDay: "THCS Đống Đa",
    theManh: "Bài tập nâng cao, tư duy",
    phuHopMucTieu: "Phù hợp",
    lyDoDeXuat: "Rèn tư duy logic và bài tập nâng cao",
    lichHocThuDeXuat: "30/10 · 18:30",
    gioiThieu: "Tập trung luyện kỹ năng phân tích đề, xây dựng phản xạ giải nhanh và tự kiểm tra lỗi sai.",
    soDienThoai: "091 456 7890",
    email: "quocbao.tran@email.com",
    diem: { danhGia: 96, kinhNghiem: 95, khuVuc: 80, thuLao: 60, conTrong: 80 },
  },
  {
    id: "GS-003",
    maSo: "GS00020",
    ten: "Lê Thảo Vy",
    gioiTinh: "NU",
    bangCap: "Cử nhân Sư phạm Toán",
    truongDaoTao: "ĐH Sư phạm TP.HCM",
    chuyenNganh: "Sư phạm Toán",
    kinhNghiemNam: 3,
    mon: ["Toán", "Tiếng Anh"],
    khuVuc: ["Bình Thạnh", "Gò Vấp"],
    hocPhi90: 230000,
    diemDanhGia: 4.8,
    soDanhGia: 19,
    lichRanh: [T3, T5],
    hinhThuc: ["TAI_NHA", "ONLINE"],
    soLopDangDay: 2,
    coBangCap: true,
    khongTrungLich: true,
    theManh: "Tạo hứng thú, ví dụ thực tế",
    phuHopMucTieu: "Phù hợp",
    lyDoDeXuat: "Ví dụ thực tế, tạo hứng thú học tập",
    lichHocThuDeXuat: "31/10 · 18:30",
    gioiThieu: "Giảng giải nhẹ nhàng, lồng ghép ví dụ trực quan giúp học viên yêu thích môn Toán hơn.",
    soDienThoai: "093 882 1945",
    email: "thaovy.le@email.com",
    diem: { danhGia: 96, kinhNghiem: 65, khuVuc: 90, thuLao: 85, conTrong: 90 },
  },
  { id: "GS-004", maSo: "GS00021", ten: "Phạm Khánh Linh", gioiTinh: "NU", bangCap: "Cử nhân Ngôn ngữ Anh", truongDaoTao: "ĐH KHXH&NV TP.HCM", chuyenNganh: "Ngôn ngữ Anh", kinhNghiemNam: 6, mon: ["Tiếng Anh", "Toán"], khuVuc: ["Bình Thạnh", "Phú Nhuận"], hocPhi90: 260000, diemDanhGia: 4.7, soDanhGia: 41, lichRanh: [T3], hinhThuc: ["TAI_NHA", "ONLINE"], soLopDangDay: 3, coBangCap: true, khongTrungLich: true, soDienThoai: "090 778 2311", email: "khanhlinh.pham@email.com", diem: { danhGia: 94, kinhNghiem: 90, khuVuc: 85, thuLao: 70, conTrong: 60 } },
  { id: "GS-005", maSo: "GS00022", ten: "Hoàng Anh Tuấn", gioiTinh: "NAM", bangCap: "Thạc sĩ Toán ứng dụng", truongDaoTao: "ĐH Bách khoa TP.HCM", chuyenNganh: "Toán ứng dụng", kinhNghiemNam: 7, mon: ["Toán", "Vật lý"], khuVuc: ["Bình Thạnh", "Quận 1"], hocPhi90: 300000, diemDanhGia: 4.9, soDanhGia: 58, lichRanh: [T3, T5], hinhThuc: ["TAI_NHA"], soLopDangDay: 4, coBangCap: true, khongTrungLich: true, soDienThoai: "098 331 0045", email: "anhtuan.hoang@email.com", diem: { danhGia: 99, kinhNghiem: 90, khuVuc: 70, thuLao: 40, conTrong: 50 } },
  { id: "GS-006", maSo: "GS00023", ten: "Đỗ Mai Phương", gioiTinh: "NU", bangCap: "Cử nhân Sư phạm Hóa", truongDaoTao: "ĐH Sư phạm TP.HCM", chuyenNganh: "Sư phạm Hóa học", kinhNghiemNam: 2, mon: ["Toán", "Hóa học", "Sinh học"], khuVuc: ["Bình Thạnh"], hocPhi90: 220000, diemDanhGia: 4.6, soDanhGia: 12, lichRanh: [T5], hinhThuc: ["TAI_NHA"], soLopDangDay: 1, coBangCap: true, khongTrungLich: true, soDienThoai: "097 229 4412", email: "maiphuong.do@email.com", diem: { danhGia: 90, kinhNghiem: 55, khuVuc: 100, thuLao: 90, conTrong: 95 } },
  { id: "GS-007", maSo: "GS00024", ten: "Vũ Gia Hân", gioiTinh: "NU", bangCap: "Cử nhân Sư phạm Toán", truongDaoTao: "ĐH Sài Gòn", chuyenNganh: "Sư phạm Toán", kinhNghiemNam: 2, mon: ["Toán", "Tiếng Anh"], khuVuc: ["Bình Thạnh", "Phú Nhuận"], hocPhi90: 200000, diemDanhGia: 4.5, soDanhGia: 6, lichRanh: [T3, T5], hinhThuc: ["TAI_NHA", "ONLINE"], soLopDangDay: 0, coBangCap: true, khongTrungLich: true, soDienThoai: "096 551 7820", email: "giahan.vu@email.com", diem: { danhGia: 85, kinhNghiem: 30, khuVuc: 90, thuLao: 100, conTrong: 100 } },
  { id: "GS-008", maSo: "GS00025", ten: "Ngô Thanh Bình", gioiTinh: "NAM", bangCap: "Cử nhân Sư phạm Lý", truongDaoTao: "ĐH Sư phạm TP.HCM", chuyenNganh: "Sư phạm Vật lý", kinhNghiemNam: 3, mon: ["Toán", "Vật lý"], khuVuc: ["Bình Thạnh", "Gò Vấp"], hocPhi90: 240000, diemDanhGia: 4.7, soDanhGia: 22, lichRanh: [T3, T5, T7], hinhThuc: ["TAI_NHA"], soLopDangDay: 4, coBangCap: true, khongTrungLich: true, soDienThoai: "094 991 3302", email: "thanhbinh.ngo@email.com", diem: { danhGia: 92, kinhNghiem: 70, khuVuc: 85, thuLao: 80, conTrong: 40 } },
  { id: "GS-009", maSo: "GS00026", ten: "Lý Minh Châu", gioiTinh: "NU", bangCap: "Cử nhân Ngữ văn", truongDaoTao: "ĐH KHXH&NV TP.HCM", chuyenNganh: "Ngữ văn", kinhNghiemNam: 5, mon: ["Ngữ văn", "Tiếng Anh"], khuVuc: ["Tân Bình", "Gò Vấp"], hocPhi90: 230000, diemDanhGia: 4.8, soDanhGia: 30, lichRanh: [T3, T5], hinhThuc: ["TAI_NHA", "ONLINE"], soLopDangDay: 2, coBangCap: true, khongTrungLich: true, soDienThoai: "092 881 7721", email: "minhchau.ly@email.com", diem: { danhGia: 96, kinhNghiem: 85, khuVuc: 60, thuLao: 85, conTrong: 80 } },
  { id: "GS-010", maSo: "GS00027", ten: "Bùi Hữu Phúc", gioiTinh: "NAM", bangCap: "Cử nhân Toán học", truongDaoTao: "ĐH Khoa học Tự nhiên", chuyenNganh: "Toán – Tin", kinhNghiemNam: 4, mon: ["Toán"], khuVuc: ["Quận 7", "Thủ Đức"], hocPhi90: 250000, diemDanhGia: 4.6, soDanhGia: 15, lichRanh: [T3, T5], hinhThuc: ["TAI_NHA", "ONLINE"], soLopDangDay: 1, coBangCap: true, khongTrungLich: true, soDienThoai: "090 112 9876", email: "huuphuc.bui@email.com", diem: { danhGia: 90, kinhNghiem: 80, khuVuc: 40, thuLao: 85, conTrong: 90 } },
];

export const MON_GHEP = ["Toán", "Vật lý", "Hóa học", "Sinh học", "Ngữ văn", "Tiếng Anh"];
export const QUAN_GHEP = ["Bình Thạnh", "Phú Nhuận", "Gò Vấp", "Tân Bình", "Quận 1", "Quận 7", "Thủ Đức"];
