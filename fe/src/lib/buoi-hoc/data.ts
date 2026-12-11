/**
 * Dữ liệu, kiểu và hàm nghiệp vụ thuần cho nhóm màn Tuần 4:
 * - Gia sư · Không gian buổi học (điểm danh, ghi nội dung, bài tập & học liệu)
 * - Gia sư · Báo nghỉ và đề nghị học bù (B02)
 * - Gia đình · Lịch và báo nghỉ (B01) + Hộp thoại D01 (Xác nhận buổi đã học) & D02 (Thông tin chưa đúng)
 * - Điều phối · Điểm danh buổi học
 *
 * Tuân thủ Next.js 16 Cache Components: KHÔNG gọi `new Date()` khi khởi tạo seed hoặc khi render;
 * toàn bộ mốc thời gian mẫu là chuỗi tĩnh, chỉ lấy giờ hệ thống trong event handler.
 * Các enum khớp 1-1 với contract BE `W4-C1` (`@/api/generated/model`).
 */
import {
  BenNghi,
  HinhThucHoc,
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiDiemDanh,
  TrangThaiXacNhanBuoiHoc,
} from "@/api/generated/model";

export {
  BenNghi,
  HinhThucHoc,
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiDiemDanh,
  TrangThaiXacNhanBuoiHoc,
};

/* ================================ Hằng số nghiệp vụ ================================ */

/** Ngưỡng báo trước tối thiểu để tính Nghỉ có phép (ThamSoNghiepVu trên BE). */
export const NGUONG_BAO_NGHI_GIA_SU_GIO = 24;
export const NGUONG_BAO_NGHI_GIA_DINH_GIO = 12;
export const HAN_XAC_NHAN_TU_DONG_GIO = 48;
export const DUNG_LUONG_HOC_LIEU_TOI_DA_MB = 10;

export const TRANG_THAI_DIEM_DANH_LABEL: Record<TrangThaiDiemDanh, string> = {
  CO_MAT: "Có mặt",
  VANG_CO_PHEP: "Vắng có phép",
  VANG_KHONG_PHEP: "Vắng không phép",
};

export const TRANG_THAI_BUOI_HOC_LABEL: Record<TrangThaiBuoiHoc, string> = {
  CHUA_DIEN_RA: "Chưa diễn ra",
  CHO_XAC_NHAN: "Chờ xác nhận",
  DA_DIEN_RA: "Đã diễn ra",
  NGHI_CO_PHEP: "Nghỉ có phép",
  NGHI_KHONG_PHEP: "Nghỉ không phép",
  HUY: "Đã hủy",
};

export const BEN_NGHI_LABEL: Record<BenNghi, string> = {
  HOC_VIEN: "Học viên",
  GIA_SU: "Gia sư",
};

export const TRANG_THAI_XAC_NHAN_LABEL: Record<TrangThaiXacNhanBuoiHoc, string> = {
  CHUA_XAC_NHAN: "Chờ xác nhận",
  DA_XAC_NHAN: "Đã xác nhận",
  PHAN_DOI: "Phản hồi sai sót",
  TU_DONG_XAC_NHAN: "Tự xác nhận (48h)",
};

export const vnd = (soTien: number) => `${soTien.toLocaleString("vi-VN")} ₫`;

/* ================================== Kiểu dữ liệu ================================== */

export interface TepHocLieu {
  id: string;
  tenTep: string;
  kichThuocText: string;
  trangThaiText: string;
}

export interface LichSuDoiChieuItem {
  id: string;
  tieuDe: string;
  chiTiet: string;
  loai: "xac_nhan" | "ghi_nhan" | "phan_doi" | "dieu_chinh" | "bao_nghi";
}

export interface DeNghiHocBuItem {
  ngayDeNghi: string; // DD/MM/YYYY hoặc YYYY-MM-DD
  khungGioDeNghi: string; // "18:30–20:00"
  ghiChu?: string;
  trangThaiXuLy: "CHO_DIEU_PHOI" | "DA_XAC_NHAN" | "TU_CHOI";
}

export interface YeuCauBaoNghiItem {
  id: string;
  buoiId: number;
  buoiMa: string;
  lopMa: string;
  monLop: string;
  hocVienTen: string;
  giaSuMa: string;
  giaSuTen: string;
  ngayHocText: string; // "01/12/2026"
  khungGioText: string; // "17:00–18:30"
  benNghi: BenNghi;
  soGioBaoTruoc: number;
  phanLoaiNghi: "NGHI_CO_PHEP" | "NGHI_KHONG_PHEP";
  donGiaBuoi: number;
  hocPhiDuKien: number;
  lyDoNghi: string;
  thoiDiemGuiText: string;
  deNghiHocBu?: DeNghiHocBuItem;
}

export interface BuoiHocMockRecord {
  id: number;
  ma: string; // "BH000207"
  soBuoi: number; // 7
  lopId: number;
  lopMa: string; // "LP00824"
  monHoc: string; // "Toán"
  monLop: string; // "Toán 8"
  hocVienId: number;
  hocVienMa: string;
  hocVienTen: string; // "Lê Hoàng Nam"
  hocVienTenNgan: string; // "Hoàng Nam"
  nguoiThanhToanId: number;
  phuHuynhMa: string;
  phuHuynhTen: string; // "Trần Thu Hà"
  giaSuId: number;
  giaSuMa: string; // "GS00018"
  giaSuTen: string; // "Nguyễn Minh Anh"
  giaSuTenNgan: string; // "Minh Anh"
  hinhThuc: HinhThucHoc;
  ngayIso: string; // "2026-11-24"
  ngayText: string; // "24/11/2026"
  gioBatDau: string; // "18:30"
  gioKetThuc: string; // "20:00"
  thoiLuongPhut: number; // 90
  thoiGianThucTeText: string; // "18:30–20:00 · 90 phút"
  donGiaHocPhi: number; // 250000
  thuLaoGiaSu: number; // 200000
  kyHocPhiText: string; // "tháng 11 (lập nháp 01/12/2026)"
  loai: LoaiBuoiHoc;
  trangThaiBuoi: TrangThaiBuoiHoc;
  diemDanh: TrangThaiDiemDanh | null;
  ghiChuDiemDanh: string;

  /* Báo cáo buổi học (Không gian buổi học của Gia sư) */
  mucTieuBuoiHoc: string;
  noiDungDaDay: string;
  tienBoHocVien: string;
  keHoachBuoiTiep: string;
  baiTapDuocGiao: string;
  hanHoanThanhBaiTap: string;
  hocLieu: TepHocLieu[];
  trangThaiBaoCao: "CHUA_LUU" | "NHAP" | "DA_GUI";
  luuNhapLucText: string | null;
  baoCaoGuiLucText: string | null;

  /* Bối cảnh lớp học (cột phải Không gian buổi học) */
  mucTieuHocKy: string;
  buoiTruocTomTat: string;
  buoiTiepTheoText: string;

  /* Nghỉ / Dời lịch */
  benNghi: BenNghi | null;
  lyDoNghi: string | null;
  thoiDiemBaoNghiText: string | null;
  ghiChuDoiLichText: string | null;
  /** Số giờ tính từ thời điểm mở màn B01/B02 (01/12/2026, 09:30) tới giờ bắt đầu buổi sắp tới. */
  soGioBaoTruocMau?: number;

  /* Xác nhận phía Gia đình (D01 / D02) & khóa tài chính */
  trangThaiXacNhan: TrangThaiXacNhanBuoiHoc | null;
  thoiDiemXacNhanText: string | null;
  noiDungPhanDoi: string | null;
  lyDoDieuChinhDieuPhoi: string | null;
  daKhoaTaiChinh: boolean;
}

export interface BuoiHocStoreState {
  buoiHoc: BuoiHocMockRecord[];
  yeuCauBaoNghi: YeuCauBaoNghiItem[];
  lichSuDoiChieu: LichSuDoiChieuItem[];
}

/* ================================ Hàm tính phí / phân loại ================================ */

/**
 * Quy tắc tính phí khi Gia đình báo nghỉ (B01):
 * - Báo trước >= 12 giờ: Nghỉ có phép, học phí = 0 ₫.
 * - Báo dưới 12 giờ: Nghỉ không phép, tính 50% đơn giá buổi học.
 */
export function tinhKetQuaBaoNghiGiaDinh(soGioBaoTruoc: number, donGiaBuoi: number): {
  phanLoai: "NGHI_CO_PHEP" | "NGHI_KHONG_PHEP";
  heSoPhanTram: 0 | 50;
  hocPhiDuKien: number;
} {
  if (soGioBaoTruoc >= NGUONG_BAO_NGHI_GIA_DINH_GIO) {
    return { phanLoai: "NGHI_CO_PHEP", heSoPhanTram: 0, hocPhiDuKien: 0 };
  }
  return {
    phanLoai: "NGHI_KHONG_PHEP",
    heSoPhanTram: 50,
    hocPhiDuKien: Math.round(donGiaBuoi * 0.5),
  };
}

/**
 * Quy tắc khi Gia sư báo nghỉ (B02):
 * - Báo trước >= 24 giờ: Nghỉ có phép.
 * - Báo dưới 24 giờ: Nghỉ không phép (học phí 0 ₫, thù lao 0 ₫, ghi 1 vi phạm).
 */
export function tinhKetQuaBaoNghiGiaSu(soGioBaoTruoc: number): {
  phanLoai: "NGHI_CO_PHEP" | "NGHI_KHONG_PHEP";
  ghiViPham: boolean;
} {
  if (soGioBaoTruoc >= NGUONG_BAO_NGHI_GIA_SU_GIO) {
    return { phanLoai: "NGHI_CO_PHEP", ghiViPham: false };
  }
  return { phanLoai: "NGHI_KHONG_PHEP", ghiViPham: true };
}

/** Hệ số tính học phí theo trạng thái điểm danh học viên. */
export function heSoHocPhiTheoDiemDanh(diemDanh: TrangThaiDiemDanh | null): 0 | 50 | 100 {
  if (diemDanh === TrangThaiDiemDanh.CO_MAT) return 100;
  if (diemDanh === TrangThaiDiemDanh.VANG_KHONG_PHEP) return 50;
  return 0;
}

export function formatGioBaoTruoc(soGio: number): string {
  return Number.isInteger(soGio)
    ? `${soGio} giờ`
    : `${soGio.toString().replace(".", ",")} giờ`;
}

/* ================================== Dữ liệu mẫu (khớp Figma) ================================== */

export function seedBuoiHocState(): BuoiHocStoreState {
  const buoiHoc: BuoiHocMockRecord[] = [
    // 1. LP00824 · Buổi 7 (24/11/2026) — xuất hiện ở cả Không gian buổi học Gia sư, D01/D02 Gia đình & Điểm danh Điều phối
    {
      id: 207,
      ma: "BH000207",
      soBuoi: 7,
      lopId: 824,
      lopMa: "LP00824",
      monHoc: "Toán",
      monLop: "Toán 8",
      hocVienId: 42,
      hocVienMa: "HV00042",
      hocVienTen: "Lê Hoàng Nam",
      hocVienTenNgan: "Hoàng Nam",
      nguoiThanhToanId: 42,
      phuHuynhMa: "PH00042",
      phuHuynhTen: "Trần Thu Hà",
      giaSuId: 18,
      giaSuMa: "GS00018",
      giaSuTen: "Nguyễn Minh Anh",
      giaSuTenNgan: "Minh Anh",
      hinhThuc: HinhThucHoc.TAI_NHA,
      ngayIso: "2026-11-24",
      ngayText: "24/11/2026",
      gioBatDau: "18:30",
      gioKetThuc: "20:00",
      thoiLuongPhut: 90,
      thoiGianThucTeText: "18:30–20:00 · 90 phút",
      donGiaHocPhi: 250000,
      thuLaoGiaSu: 200000,
      kyHocPhiText: "tháng 11 (lập nháp 01/12/2026)",
      loai: LoaiBuoiHoc.THUONG,
      trangThaiBuoi: TrangThaiBuoiHoc.DA_DIEN_RA,
      diemDanh: TrangThaiDiemDanh.CO_MAT,
      ghiChuDiemDanh: "Tham gia đầy đủ, hoàn thành luyện tập.",
      mucTieuBuoiHoc: "",
      noiDungDaDay:
        "Nhóm hạng tử để phân tích đa thức thành nhân tử. Ôn đặt nhân tử chung và hằng đẳng thức.",
      tienBoHocVien:
        "Nam hoàn thành 8/10 bài độc lập, tăng từ 6/10 ở buổi trước. Cần chú ý đổi dấu khi đưa nhân tử âm ra ngoài ngoặc.",
      keHoachBuoiTiep: "Luyện bài tổng hợp và kiểm tra ngắn 15 phút.",
      baiTapDuocGiao: "Bài 1–6 · Phiếu luyện tập số 7",
      hanHoanThanhBaiTap: "26/11/2026 · 18:00",
      hocLieu: [
        {
          id: "hl-1",
          tenTep: "Bài tập phân tích đa thức.pdf",
          kichThuocText: "420 KB",
          trangThaiText: "Đã tải lên",
        },
      ],
      trangThaiBaoCao: "NHAP",
      luuNhapLucText: "20:05",
      baoCaoGuiLucText: "24/11/2026 · 20:10",
      mucTieuHocKy: "Củng cố đại số · Điểm 8+",
      buoiTruocTomTat: "Đặt nhân tử chung · 6/10 bài tự làm",
      buoiTiepTheoText: "26/11 · 18:30–20:00",
      benNghi: null,
      lyDoNghi: null,
      thoiDiemBaoNghiText: null,
      ghiChuDoiLichText: null,
      trangThaiXacNhan: TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN,
      thoiDiemXacNhanText: "24/11/2026 · 20:18",
      noiDungPhanDoi: null,
      lyDoDieuChinhDieuPhoi: null,
      daKhoaTaiChinh: false,
    },

    // 2. LP00815 · Bảo An (24/11/2026) — Điều phối · Điểm danh
    {
      id: 206,
      ma: "BH000206",
      soBuoi: 6,
      lopId: 815,
      lopMa: "LP00815",
      monHoc: "Tiếng Anh",
      monLop: "Tiếng Anh 7",
      hocVienId: 15,
      hocVienMa: "HV00015",
      hocVienTen: "Phạm Bảo An",
      hocVienTenNgan: "Bảo An",
      nguoiThanhToanId: 15,
      phuHuynhMa: "PH00015",
      phuHuynhTen: "Phạm Thu Thủy",
      giaSuId: 14,
      giaSuMa: "GS00014",
      giaSuTen: "Lê Thảo Vy",
      giaSuTenNgan: "Thảo Vy",
      hinhThuc: HinhThucHoc.ONLINE,
      ngayIso: "2026-11-24",
      ngayText: "24/11/2026",
      gioBatDau: "17:00",
      gioKetThuc: "18:30",
      thoiLuongPhut: 90,
      thoiGianThucTeText: "17:00–18:30 · 90 phút",
      donGiaHocPhi: 220000,
      thuLaoGiaSu: 175000,
      kyHocPhiText: "tháng 11 (lập nháp 01/12/2026)",
      loai: LoaiBuoiHoc.THUONG,
      trangThaiBuoi: TrangThaiBuoiHoc.DA_DIEN_RA,
      diemDanh: TrangThaiDiemDanh.CO_MAT,
      ghiChuDiemDanh: "Học viên phát âm tiến bộ, tương tác tốt.",
      mucTieuBuoiHoc: "Hoàn thành kỹ năng nghe Unit 4",
      noiDungDaDay: "Luyện nghe hội thoại Unit 4 và mở rộng từ vựng chủ đề trường học.",
      tienBoHocVien: "Bảo An nghe bắt ý chính đạt 8/10 câu.",
      keHoachBuoiTiep: "Ôn ngữ pháp thì hiện tại hoàn thành.",
      baiTapDuocGiao: "Worksheet Unit 4 Listening",
      hanHoanThanhBaiTap: "27/11/2026 · 17:00",
      hocLieu: [],
      trangThaiBaoCao: "DA_GUI",
      luuNhapLucText: null,
      baoCaoGuiLucText: "24/11/2026 · 18:42",
      mucTieuHocKy: "Đạt 8.0+ Tiếng Anh học kỳ I",
      buoiTruocTomTat: "Ngữ pháp Unit 3 · 8/10 câu đúng",
      buoiTiepTheoText: "27/11 · 17:00–18:30",
      benNghi: null,
      lyDoNghi: null,
      thoiDiemBaoNghiText: null,
      ghiChuDoiLichText: null,
      trangThaiXacNhan: TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN,
      thoiDiemXacNhanText: "24/11/2026 · 19:15",
      noiDungPhanDoi: null,
      lyDoDieuChinhDieuPhoi: null,
      daKhoaTaiChinh: false,
    },

    // 3. LP00811 · Minh Quân (24/11/2026) — Đang chờ xác nhận (mặc định hiển thị ở khung phải Điều phối · Điểm danh)
    {
      id: 205,
      ma: "BH000205",
      soBuoi: 5,
      lopId: 811,
      lopMa: "LP00811",
      monHoc: "Toán",
      monLop: "Toán 9",
      hocVienId: 11,
      hocVienMa: "HV00011",
      hocVienTen: "Trịnh Minh Quân",
      hocVienTenNgan: "Minh Quân",
      nguoiThanhToanId: 11,
      phuHuynhMa: "PH00011",
      phuHuynhTen: "Trịnh Quốc Hưng",
      giaSuId: 13,
      giaSuMa: "GS00013",
      giaSuTen: "Trần Quốc Bảo",
      giaSuTenNgan: "Quốc Bảo",
      hinhThuc: HinhThucHoc.TAI_NHA,
      ngayIso: "2026-11-24",
      ngayText: "24/11/2026",
      gioBatDau: "19:30",
      gioKetThuc: "21:00",
      thoiLuongPhut: 90,
      thoiGianThucTeText: "19:30–21:00 · 90 phút",
      donGiaHocPhi: 260000,
      thuLaoGiaSu: 210000,
      kyHocPhiText: "tháng 11 (lập nháp 01/12/2026)",
      loai: LoaiBuoiHoc.THUONG,
      trangThaiBuoi: TrangThaiBuoiHoc.CHO_XAC_NHAN,
      diemDanh: TrangThaiDiemDanh.CO_MAT,
      ghiChuDiemDanh: "Hoàn thành chuyên đề hệ thức lượng trong tam giác vuông.",
      mucTieuBuoiHoc: "Vận dụng hệ thức lượng giải bài toán thực tế",
      noiDungDaDay: "Ôn tập hệ thức lượng trong tam giác vuông và giải 5 bài toán tổng hợp.",
      tienBoHocVien: "Minh Quân trình bày chặt chẽ, tốc độ giải nhanh hơn.",
      keHoachBuoiTiep: "Chuyên đề tỉ số lượng giác của góc nhọn.",
      baiTapDuocGiao: "Bài 1–4 Đề cương ôn thi HK1",
      hanHoanThanhBaiTap: "26/11/2026 · 19:00",
      hocLieu: [],
      trangThaiBaoCao: "DA_GUI",
      luuNhapLucText: null,
      baoCaoGuiLucText: "24/11/2026 · 21:05",
      mucTieuHocKy: "Ôn thi vào lớp 10 chuyên Toán",
      buoiTruocTomTat: "Căn bậc hai · 9/10 bài đúng",
      buoiTiepTheoText: "26/11 · 19:30–21:00",
      benNghi: null,
      lyDoNghi: null,
      thoiDiemBaoNghiText: null,
      ghiChuDoiLichText: null,
      trangThaiXacNhan: TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
      thoiDiemXacNhanText: null,
      noiDungPhanDoi: null,
      lyDoDieuChinhDieuPhoi: "Đã đối chiếu thời gian học với gia sư.",
      daKhoaTaiChinh: false,
    },

    // 4. LP00813 · Minh Thư (24/11/2026) — Chưa diễn ra / Dời sang 26/11
    {
      id: 204,
      ma: "BH000204",
      soBuoi: 4,
      lopId: 813,
      lopMa: "LP00813",
      monHoc: "Hóa học",
      monLop: "Hóa 10",
      hocVienId: 13,
      hocVienMa: "HV00013",
      hocVienTen: "Võ Minh Thư",
      hocVienTenNgan: "Minh Thư",
      nguoiThanhToanId: 13,
      phuHuynhMa: "PH00013",
      phuHuynhTen: "Võ Thành Nam",
      giaSuId: 15,
      giaSuMa: "GS00015",
      giaSuTen: "Đặng Hải Yến",
      giaSuTenNgan: "Hải Yến",
      hinhThuc: HinhThucHoc.ONLINE,
      ngayIso: "2026-11-24",
      ngayText: "24/11/2026",
      gioBatDau: "17:30",
      gioKetThuc: "19:00",
      thoiLuongPhut: 90,
      thoiGianThucTeText: "17:30–19:00 · 90 phút",
      donGiaHocPhi: 240000,
      thuLaoGiaSu: 190000,
      kyHocPhiText: "tháng 11 (lập nháp 01/12/2026)",
      loai: LoaiBuoiHoc.THUONG,
      trangThaiBuoi: TrangThaiBuoiHoc.CHUA_DIEN_RA,
      diemDanh: null,
      ghiChuDiemDanh: "",
      mucTieuBuoiHoc: "",
      noiDungDaDay: "",
      tienBoHocVien: "",
      keHoachBuoiTiep: "",
      baiTapDuocGiao: "",
      hanHoanThanhBaiTap: "",
      hocLieu: [],
      trangThaiBaoCao: "CHUA_LUU",
      luuNhapLucText: null,
      baoCaoGuiLucText: null,
      mucTieuHocKy: "Nắm chắc liên kết hóa học lớp 10",
      buoiTruocTomTat: "Bảng tuần hoàn các nguyên tố",
      buoiTiepTheoText: "26/11 · 17:30–19:00",
      benNghi: null,
      lyDoNghi: null,
      thoiDiemBaoNghiText: null,
      ghiChuDoiLichText: "Dời sang 26/11",
      trangThaiXacNhan: null,
      thoiDiemXacNhanText: null,
      noiDungPhanDoi: null,
      lyDoDieuChinhDieuPhoi: null,
      daKhoaTaiChinh: false,
    },

    // 5. LP00809 · Tuấn Anh (24/11/2026) — Vắng có phép · Học viên nghỉ
    {
      id: 203,
      ma: "BH000203",
      soBuoi: 3,
      lopId: 809,
      lopMa: "LP00809",
      monHoc: "Vật lý",
      monLop: "Lý 9",
      hocVienId: 9,
      hocVienMa: "HV00009",
      hocVienTen: "Nguyễn Tuấn Anh",
      hocVienTenNgan: "Tuấn Anh",
      nguoiThanhToanId: 9,
      phuHuynhMa: "PH00009",
      phuHuynhTen: "Nguyễn Hoàng Hải",
      giaSuId: 16,
      giaSuMa: "GS00016",
      giaSuTen: "Hoàng Gia Huy",
      giaSuTenNgan: "Gia Huy",
      hinhThuc: HinhThucHoc.TAI_NHA,
      ngayIso: "2026-11-24",
      ngayText: "24/11/2026",
      gioBatDau: "18:00",
      gioKetThuc: "19:30",
      thoiLuongPhut: 90,
      thoiGianThucTeText: "18:00–19:30 · 90 phút",
      donGiaHocPhi: 230000,
      thuLaoGiaSu: 185000,
      kyHocPhiText: "tháng 11 (lập nháp 01/12/2026)",
      loai: LoaiBuoiHoc.THUONG,
      trangThaiBuoi: TrangThaiBuoiHoc.NGHI_CO_PHEP,
      diemDanh: TrangThaiDiemDanh.VANG_CO_PHEP,
      ghiChuDiemDanh: "Học viên báo ốm trước hơn 12 giờ.",
      mucTieuBuoiHoc: "",
      noiDungDaDay: "",
      tienBoHocVien: "",
      keHoachBuoiTiep: "",
      baiTapDuocGiao: "",
      hanHoanThanhBaiTap: "",
      hocLieu: [],
      trangThaiBaoCao: "CHUA_LUU",
      luuNhapLucText: null,
      baoCaoGuiLucText: null,
      mucTieuHocKy: "Nắm chắc định luật Ôm & công suất điện",
      buoiTruocTomTat: "Đoạn mạch nối tiếp & song song",
      buoiTiepTheoText: "28/11 · 18:00–19:30",
      benNghi: BenNghi.HOC_VIEN,
      lyDoNghi: "bị ốm",
      thoiDiemBaoNghiText: "17:30 ngày 23/11/2026",
      ghiChuDoiLichText: null,
      trangThaiXacNhan: null,
      thoiDiemXacNhanText: null,
      noiDungPhanDoi: null,
      lyDoDieuChinhDieuPhoi: null,
      daKhoaTaiChinh: false,
    },

    // 6. LP00808 · Khánh An (24/11/2026) — Vắng không phép · Gia sư nghỉ
    {
      id: 202,
      ma: "BH000202",
      soBuoi: 5,
      lopId: 808,
      lopMa: "LP00808",
      monHoc: "Tiếng Anh",
      monLop: "Tiếng Anh 8",
      hocVienId: 8,
      hocVienMa: "HV00008",
      hocVienTen: "Đỗ Khánh An",
      hocVienTenNgan: "Khánh An",
      nguoiThanhToanId: 8,
      phuHuynhMa: "PH00008",
      phuHuynhTen: "Đỗ Minh Khôi",
      giaSuId: 17,
      giaSuMa: "GS00017",
      giaSuTen: "Phạm Khánh Linh",
      giaSuTenNgan: "Khánh Linh",
      hinhThuc: HinhThucHoc.TAI_NHA,
      ngayIso: "2026-11-24",
      ngayText: "24/11/2026",
      gioBatDau: "19:30",
      gioKetThuc: "21:00",
      thoiLuongPhut: 90,
      thoiGianThucTeText: "19:30–21:00 · 90 phút",
      donGiaHocPhi: 250000,
      thuLaoGiaSu: 200000,
      kyHocPhiText: "tháng 11 (lập nháp 01/12/2026)",
      loai: LoaiBuoiHoc.THUONG,
      trangThaiBuoi: TrangThaiBuoiHoc.NGHI_KHONG_PHEP,
      diemDanh: TrangThaiDiemDanh.VANG_KHONG_PHEP,
      ghiChuDiemDanh: "Gia sư báo nghỉ sát giờ (< 24h), không tính học phí gia đình.",
      mucTieuBuoiHoc: "",
      noiDungDaDay: "",
      tienBoHocVien: "",
      keHoachBuoiTiep: "",
      baiTapDuocGiao: "",
      hanHoanThanhBaiTap: "",
      hocLieu: [],
      trangThaiBaoCao: "CHUA_LUU",
      luuNhapLucText: null,
      baoCaoGuiLucText: null,
      mucTieuHocKy: "Cải thiện kỹ năng viết đoạn văn Tiếng Anh",
      buoiTruocTomTat: "Câu điều kiện loại 1 & 2",
      buoiTiepTheoText: "27/11 · 19:30–21:00",
      benNghi: BenNghi.GIA_SU,
      lyDoNghi: "việc đột xuất",
      thoiDiemBaoNghiText: "18:45 ngày 24/11/2026",
      ghiChuDoiLichText: null,
      trangThaiXacNhan: null,
      thoiDiemXacNhanText: null,
      noiDungPhanDoi: null,
      lyDoDieuChinhDieuPhoi: null,
      daKhoaTaiChinh: false,
    },

    // 7. LP00824 · Buổi 8 (26/11/2026) — Buổi đã dạy đang CHỜ GIA ĐÌNH XÁC NHẬN (để mở D01/D02 thuận tiện bên cạnh Buổi 7)
    {
      id: 208,
      ma: "BH000208",
      soBuoi: 8,
      lopId: 824,
      lopMa: "LP00824",
      monHoc: "Toán",
      monLop: "Toán 8",
      hocVienId: 42,
      hocVienMa: "HV00042",
      hocVienTen: "Lê Hoàng Nam",
      hocVienTenNgan: "Hoàng Nam",
      nguoiThanhToanId: 42,
      phuHuynhMa: "PH00042",
      phuHuynhTen: "Trần Thu Hà",
      giaSuId: 18,
      giaSuMa: "GS00018",
      giaSuTen: "Nguyễn Minh Anh",
      giaSuTenNgan: "Minh Anh",
      hinhThuc: HinhThucHoc.TAI_NHA,
      ngayIso: "2026-11-26",
      ngayText: "26/11/2026",
      gioBatDau: "18:30",
      gioKetThuc: "20:00",
      thoiLuongPhut: 90,
      thoiGianThucTeText: "18:30–20:00 · 90 phút",
      donGiaHocPhi: 250000,
      thuLaoGiaSu: 200000,
      kyHocPhiText: "tháng 11 (lập nháp 01/12/2026)",
      loai: LoaiBuoiHoc.THUONG,
      trangThaiBuoi: TrangThaiBuoiHoc.DA_DIEN_RA,
      diemDanh: TrangThaiDiemDanh.CO_MAT,
      ghiChuDiemDanh: "Nam làm tốt bài tổng hợp phân tích đa thức.",
      mucTieuBuoiHoc: "Phối hợp nhiều phương pháp phân tích đa thức thành nhân tử",
      noiDungDaDay:
        "Phối hợp đặt nhân tử chung, dùng hằng đẳng thức và nhóm hạng tử. Kiểm tra ngắn 15 phút cuối giờ.",
      tienBoHocVien:
        "Nam đạt 8,5/10 bài kiểm tra ngắn, đã khắc phục lỗi đổi dấu ngoặc.",
      keHoachBuoiTiep: "Chuyển sang chương Phân thức đại số.",
      baiTapDuocGiao: "Bài 1–5 · Chuyên đề tổng hợp chương I",
      hanHoanThanhBaiTap: "01/12/2026 · 18:00",
      hocLieu: [],
      trangThaiBaoCao: "DA_GUI",
      luuNhapLucText: null,
      baoCaoGuiLucText: "26/11/2026 · 20:12",
      mucTieuHocKy: "Củng cố đại số · Điểm 8+",
      buoiTruocTomTat: "Nhóm hạng tử · 8/10 bài độc lập",
      buoiTiepTheoText: "01/12 · 18:30–20:00",
      benNghi: null,
      lyDoNghi: null,
      thoiDiemBaoNghiText: null,
      ghiChuDoiLichText: null,
      trangThaiXacNhan: TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
      thoiDiemXacNhanText: null,
      noiDungPhanDoi: null,
      lyDoDieuChinhDieuPhoi: null,
      daKhoaTaiChinh: false,
    },

    // 8. Buổi sắp tới B01 (Gia đình · Lịch của Nam · LP00824): 01/12/2026 · 18:30–20:00 (Báo trước 9 giờ < 12h)
    {
      id: 211,
      ma: "BH000211",
      soBuoi: 9,
      lopId: 824,
      lopMa: "LP00824",
      monHoc: "Toán",
      monLop: "Toán 8",
      hocVienId: 42,
      hocVienMa: "HV00042",
      hocVienTen: "Lê Hoàng Nam",
      hocVienTenNgan: "Hoàng Nam",
      nguoiThanhToanId: 42,
      phuHuynhMa: "PH00042",
      phuHuynhTen: "Trần Thu Hà",
      giaSuId: 18,
      giaSuMa: "GS00018",
      giaSuTen: "Nguyễn Minh Anh",
      giaSuTenNgan: "Minh Anh",
      hinhThuc: HinhThucHoc.TAI_NHA,
      ngayIso: "2026-12-01",
      ngayText: "01/12/2026",
      gioBatDau: "18:30",
      gioKetThuc: "20:00",
      thoiLuongPhut: 90,
      thoiGianThucTeText: "18:30–20:00 · 90 phút",
      donGiaHocPhi: 250000,
      thuLaoGiaSu: 200000,
      kyHocPhiText: "tháng 12 (lập nháp 01/01/2027)",
      loai: LoaiBuoiHoc.THUONG,
      trangThaiBuoi: TrangThaiBuoiHoc.CHUA_DIEN_RA,
      diemDanh: null,
      ghiChuDiemDanh: "",
      mucTieuBuoiHoc: "",
      noiDungDaDay: "",
      tienBoHocVien: "",
      keHoachBuoiTiep: "",
      baiTapDuocGiao: "",
      hanHoanThanhBaiTap: "",
      hocLieu: [],
      trangThaiBaoCao: "CHUA_LUU",
      luuNhapLucText: null,
      baoCaoGuiLucText: null,
      mucTieuHocKy: "Củng cố đại số · Điểm 8+",
      buoiTruocTomTat: "Tổng hợp phân tích đa thức · 8,5/10",
      buoiTiepTheoText: "03/12 · 18:30–20:00",
      benNghi: null,
      lyDoNghi: null,
      thoiDiemBaoNghiText: null,
      ghiChuDoiLichText: null,
      soGioBaoTruocMau: 9,
      trangThaiXacNhan: null,
      thoiDiemXacNhanText: null,
      noiDungPhanDoi: null,
      lyDoDieuChinhDieuPhoi: null,
      daKhoaTaiChinh: false,
    },

    // 9. Buổi sắp tới B01 (Gia đình · Lịch của Nam · LP00824): 03/12/2026 · 18:30–20:00 (Báo trước 57 giờ >= 12h)
    {
      id: 212,
      ma: "BH000212",
      soBuoi: 10,
      lopId: 824,
      lopMa: "LP00824",
      monHoc: "Toán",
      monLop: "Toán 8",
      hocVienId: 42,
      hocVienMa: "HV00042",
      hocVienTen: "Lê Hoàng Nam",
      hocVienTenNgan: "Hoàng Nam",
      nguoiThanhToanId: 42,
      phuHuynhMa: "PH00042",
      phuHuynhTen: "Trần Thu Hà",
      giaSuId: 18,
      giaSuMa: "GS00018",
      giaSuTen: "Nguyễn Minh Anh",
      giaSuTenNgan: "Minh Anh",
      hinhThuc: HinhThucHoc.TAI_NHA,
      ngayIso: "2026-12-03",
      ngayText: "03/12/2026",
      gioBatDau: "18:30",
      gioKetThuc: "20:00",
      thoiLuongPhut: 90,
      thoiGianThucTeText: "18:30–20:00 · 90 phút",
      donGiaHocPhi: 250000,
      thuLaoGiaSu: 200000,
      kyHocPhiText: "tháng 12 (lập nháp 01/01/2027)",
      loai: LoaiBuoiHoc.THUONG,
      trangThaiBuoi: TrangThaiBuoiHoc.CHUA_DIEN_RA,
      diemDanh: null,
      ghiChuDiemDanh: "",
      mucTieuBuoiHoc: "",
      noiDungDaDay: "",
      tienBoHocVien: "",
      keHoachBuoiTiep: "",
      baiTapDuocGiao: "",
      hanHoanThanhBaiTap: "",
      hocLieu: [],
      trangThaiBaoCao: "CHUA_LUU",
      luuNhapLucText: null,
      baoCaoGuiLucText: null,
      mucTieuHocKy: "Củng cố đại số · Điểm 8+",
      buoiTruocTomTat: "Phân thức đại số cơ bản",
      buoiTiepTheoText: "08/12 · 18:30–20:00",
      benNghi: null,
      lyDoNghi: null,
      thoiDiemBaoNghiText: null,
      ghiChuDoiLichText: null,
      soGioBaoTruocMau: 57,
      trangThaiXacNhan: null,
      thoiDiemXacNhanText: null,
      noiDungPhanDoi: null,
      lyDoDieuChinhDieuPhoi: null,
      daKhoaTaiChinh: false,
    },

    // 10. Buổi sắp tới B02 (Gia sư · Nguyễn Minh Anh): LP00758 · 01/12/2026 · 17:00–18:30 (Báo trước 7,5 giờ < 24h)
    {
      id: 213,
      ma: "BH000213",
      soBuoi: 9,
      lopId: 758,
      lopMa: "LP00758",
      monHoc: "Toán",
      monLop: "Toán",
      hocVienId: 58,
      hocVienMa: "HV00058",
      hocVienTen: "Nguyễn Tuấn Anh",
      hocVienTenNgan: "Tuấn Anh",
      nguoiThanhToanId: 58,
      phuHuynhMa: "PH00058",
      phuHuynhTen: "Nguyễn Quốc Tuấn",
      giaSuId: 18,
      giaSuMa: "GS00018",
      giaSuTen: "Nguyễn Minh Anh",
      giaSuTenNgan: "Minh Anh",
      hinhThuc: HinhThucHoc.TAI_NHA,
      ngayIso: "2026-12-01",
      ngayText: "01/12/2026",
      gioBatDau: "17:00",
      gioKetThuc: "18:30",
      thoiLuongPhut: 90,
      thoiGianThucTeText: "17:00–18:30 · 90 phút",
      donGiaHocPhi: 240000,
      thuLaoGiaSu: 200000,
      kyHocPhiText: "tháng 12 (lập nháp 01/01/2027)",
      loai: LoaiBuoiHoc.THUONG,
      trangThaiBuoi: TrangThaiBuoiHoc.CHUA_DIEN_RA,
      diemDanh: null,
      ghiChuDiemDanh: "",
      mucTieuBuoiHoc: "",
      noiDungDaDay: "",
      tienBoHocVien: "",
      keHoachBuoiTiep: "",
      baiTapDuocGiao: "",
      hanHoanThanhBaiTap: "",
      hocLieu: [],
      trangThaiBaoCao: "CHUA_LUU",
      luuNhapLucText: null,
      baoCaoGuiLucText: null,
      mucTieuHocKy: "Đạt 8+ Toán cuối kỳ I",
      buoiTruocTomTat: "Hàm số bậc nhất · 8/10 bài tập",
      buoiTiepTheoText: "04/12 · 17:00–18:30",
      benNghi: null,
      lyDoNghi: null,
      thoiDiemBaoNghiText: null,
      ghiChuDoiLichText: null,
      soGioBaoTruocMau: 7.5,
      trangThaiXacNhan: null,
      thoiDiemXacNhanText: null,
      noiDungPhanDoi: null,
      lyDoDieuChinhDieuPhoi: null,
      daKhoaTaiChinh: false,
    },

    // 11. Buổi sắp tới B02 (Gia sư · Nguyễn Minh Anh): LP00792 · 02/12/2026 · 17:00–18:30 (Báo trước 31,5 giờ >= 24h)
    {
      id: 214,
      ma: "BH000214",
      soBuoi: 11,
      lopId: 792,
      lopMa: "LP00792",
      monHoc: "Toán",
      monLop: "Toán",
      hocVienId: 92,
      hocVienMa: "HV00092",
      hocVienTen: "Đặng Gia Bảo",
      hocVienTenNgan: "Gia Bảo",
      nguoiThanhToanId: 92,
      phuHuynhMa: "PH00092",
      phuHuynhTen: "Đặng Hữu Phước",
      giaSuId: 18,
      giaSuMa: "GS00018",
      giaSuTen: "Nguyễn Minh Anh",
      giaSuTenNgan: "Minh Anh",
      hinhThuc: HinhThucHoc.TAI_NHA,
      ngayIso: "2026-12-02",
      ngayText: "02/12/2026",
      gioBatDau: "17:00",
      gioKetThuc: "18:30",
      thoiLuongPhut: 90,
      thoiGianThucTeText: "17:00–18:30 · 90 phút",
      donGiaHocPhi: 240000,
      thuLaoGiaSu: 200000,
      kyHocPhiText: "tháng 12 (lập nháp 01/01/2027)",
      loai: LoaiBuoiHoc.THUONG,
      trangThaiBuoi: TrangThaiBuoiHoc.CHUA_DIEN_RA,
      diemDanh: null,
      ghiChuDiemDanh: "",
      mucTieuBuoiHoc: "",
      noiDungDaDay: "",
      tienBoHocVien: "",
      keHoachBuoiTiep: "",
      baiTapDuocGiao: "",
      hanHoanThanhBaiTap: "",
      hocLieu: [],
      trangThaiBaoCao: "CHUA_LUU",
      luuNhapLucText: null,
      baoCaoGuiLucText: null,
      mucTieuHocKy: "Nắm vững phân số & số thập phân",
      buoiTruocTomTat: "Ôn tập phân số · 9/10 câu đúng",
      buoiTiepTheoText: "05/12 · 17:00–18:30",
      benNghi: null,
      lyDoNghi: null,
      thoiDiemBaoNghiText: null,
      ghiChuDoiLichText: null,
      soGioBaoTruocMau: 31.5,
      trangThaiXacNhan: null,
      thoiDiemXacNhanText: null,
      noiDungPhanDoi: null,
      lyDoDieuChinhDieuPhoi: null,
      daKhoaTaiChinh: false,
    },
  ];

  const lichSuDoiChieu: LichSuDoiChieuItem[] = [
    {
      id: "ls-1",
      tieuDe: "Gia đình xác nhận buổi 7",
      chiTiet: "Trần Thu Hà · LP00824 · 20:18",
      loai: "xac_nhan",
    },
    {
      id: "ls-2",
      tieuDe: "Gia sư ghi nhận có mặt",
      chiTiet: "Nguyễn Minh Anh · 20:03",
      loai: "ghi_nhan",
    },
  ];

  return {
    buoiHoc,
    yeuCauBaoNghi: [],
    lichSuDoiChieu,
  };
}
