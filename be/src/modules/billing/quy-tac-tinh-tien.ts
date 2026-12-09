import type {
  BenNghi,
  KetQuaHocThu,
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiDiemDanh,
  TrangThaiPhieuHocPhi,
  TrangThaiXacNhanBuoiHoc,
} from '@prisma/client';
import { cacMaTiepTheo } from '../../common/ma-nghiep-vu.js';
import { congNgay, dauNgayVietNam } from '../../common/ngay-gio.js';

/**
 * Công thức tính tiền thuần (không đụng DB) cho học phí và thù lao (Mục 4.2.17–19, 6.7).
 * Nguồn chuẩn: Bảng 18 (hệ số theo loại buổi) và Phụ lục A – Bảng 32 (tham số).
 * Tỷ lệ 50% lấy từ ThamSoNghiepVu nên truyền vào qua TyLeTinhTien, không viết cứng.
 */

/** Hệ số % tính đủ (buổi đã dạy, học viên có mặt, học thử ĐẠT). */
export const HE_SO_DAY_DU = 100;
/** Hệ số % không tính tiền (vắng có phép, học thử KHÔNG ĐẠT với học phí). */
export const HE_SO_KHONG_TINH = 0;

/** Tỷ lệ % đọc từ ThamSoNghiepVu (Bảng 32). */
export interface TyLeTinhTien {
  /** hoc_vien_vang_khong_phep_phan_tram.hocPhi (mặc định 50). */
  hocPhiVangKhongPhep: number;
  /** hoc_vien_vang_khong_phep_phan_tram.thuLao (mặc định 50). */
  thuLaoVangKhongPhep: number;
  /** hoc_thu_khong_dat_thu_lao_phan_tram (mặc định 50). */
  thuLaoHocThuKhongDat: number;
}

/** Chỉ xác nhận ở hai trạng thái này mới được tính tiền (Mục 6.6 – A3). */
export const XAC_NHAN_DU_DIEU_KIEN: readonly TrangThaiXacNhanBuoiHoc[] = [
  'DA_XAC_NHAN',
  'TU_DONG_XAC_NHAN',
];

/** Phiếu học phí từ trạng thái này trở đi bị khóa: không tính lại, không sửa buổi. */
export const TRANG_THAI_PHIEU_DA_KHOA: readonly TrangThaiPhieuHocPhi[] = [
  'DA_PHAT_HANH',
  'THANH_TOAN_MOT_PHAN',
  'DA_THANH_TOAN',
  'QUA_HAN',
  'DA_HUY',
];

/** Phiếu đang chờ thu tiền (lập phiếu thu được). */
export const TRANG_THAI_PHIEU_THU_DUOC: readonly TrangThaiPhieuHocPhi[] = [
  'DA_PHAT_HANH',
  'THANH_TOAN_MOT_PHAN',
  'QUA_HAN',
];

/** Thông tin buổi cần để xếp loại tính tiền. */
export interface BuoiCanTinh {
  loai: LoaiBuoiHoc;
  trangThai: TrangThaiBuoiHoc;
  benNghi: BenNghi | null;
  ketQuaHocThu: KetQuaHocThu | null;
}

/**
 * Cách tính tiền của một buổi:
 * - DIEM_DANH: buổi DA_DIEN_RA → học phí theo điểm danh từng học viên, cần phụ huynh xác nhận.
 * - HOC_VIEN_NGHI_KHONG_PHEP: NGHI_KHONG_PHEP do học viên → 50% học phí, 50% thù lao.
 * - KHONG_TINH: NGHI_CO_PHEP, NGHI_KHONG_PHEP do gia sư, HUY → 0% cả hai bên, không lập dòng.
 * - CHUA_DU_DIEU_KIEN: chưa diễn ra, chờ gia sư cập nhật, học thử chưa có kết quả,
 *   hoặc NGHI_KHONG_PHEP chưa rõ bên nghỉ → để lần tính sau.
 */
export type CachTinhBuoi =
  'DIEM_DANH' | 'HOC_VIEN_NGHI_KHONG_PHEP' | 'KHONG_TINH' | 'CHUA_DU_DIEU_KIEN';

export function phanLoaiBuoi(buoi: BuoiCanTinh): CachTinhBuoi {
  switch (buoi.trangThai) {
    case 'DA_DIEN_RA':
      return buoi.loai === 'HOC_THU' && buoi.ketQuaHocThu === null
        ? 'CHUA_DU_DIEU_KIEN'
        : 'DIEM_DANH';
    case 'NGHI_KHONG_PHEP':
      if (buoi.benNghi === 'HOC_VIEN') return 'HOC_VIEN_NGHI_KHONG_PHEP';
      if (buoi.benNghi === 'GIA_SU') return 'KHONG_TINH';
      return 'CHUA_DU_DIEU_KIEN';
    case 'NGHI_CO_PHEP':
    case 'HUY':
      return 'KHONG_TINH';
    default:
      return 'CHUA_DU_DIEU_KIEN';
  }
}

/**
 * Hệ số học phí % của một dòng điểm danh (một học viên trong một buổi) – Bảng 18.
 * null = dòng không vào phiếu (buổi không tính tiền hoặc chưa đủ điều kiện).
 */
export function heSoHocPhi(
  buoi: BuoiCanTinh,
  trangThaiDiemDanh: TrangThaiDiemDanh,
  tyLe: TyLeTinhTien,
): number | null {
  const cachTinh = phanLoaiBuoi(buoi);
  if (cachTinh === 'HOC_VIEN_NGHI_KHONG_PHEP') return tyLe.hocPhiVangKhongPhep;
  if (cachTinh !== 'DIEM_DANH') return null;
  // Học thử KHÔNG ĐẠT: miễn phí cho phụ huynh, vẫn liệt kê để đối chiếu.
  if (buoi.loai === 'HOC_THU' && buoi.ketQuaHocThu === 'KHONG_DAT') {
    return HE_SO_KHONG_TINH;
  }
  switch (trangThaiDiemDanh) {
    case 'CO_MAT':
      return HE_SO_DAY_DU;
    case 'VANG_KHONG_PHEP':
      return tyLe.hocPhiVangKhongPhep;
    default:
      return HE_SO_KHONG_TINH;
  }
}

/**
 * Hệ số thù lao % của cả buổi cho gia sư thực dạy – Bảng 18.
 * - Lớp nhóm có ≥ 1 học viên có mặt: gia sư dạy cả buổi → 100%.
 * - Không ai có mặt, có học viên vắng không phép: gia sư đã đến → 50%.
 * - Mọi học viên vắng có phép: 0%.
 * - Học thử: ĐẠT 100%, KHÔNG ĐẠT 50% (trung tâm chi), không xét điểm danh.
 * 0 = không trả (không lập dòng); null = chưa xác định được (chưa có điểm danh, chưa đủ điều kiện).
 */
export function heSoThuLao(
  buoi: BuoiCanTinh,
  diemDanh: readonly TrangThaiDiemDanh[],
  tyLe: TyLeTinhTien,
): number | null {
  const cachTinh = phanLoaiBuoi(buoi);
  if (cachTinh === 'KHONG_TINH') return HE_SO_KHONG_TINH;
  if (cachTinh === 'HOC_VIEN_NGHI_KHONG_PHEP') return tyLe.thuLaoVangKhongPhep;
  if (cachTinh !== 'DIEM_DANH') return null;
  if (buoi.loai === 'HOC_THU') {
    return buoi.ketQuaHocThu === 'DAT'
      ? HE_SO_DAY_DU
      : tyLe.thuLaoHocThuKhongDat;
  }
  if (diemDanh.length === 0) return null;
  if (diemDanh.includes('CO_MAT')) return HE_SO_DAY_DU;
  if (diemDanh.includes('VANG_KHONG_PHEP')) return tyLe.thuLaoVangKhongPhep;
  return HE_SO_KHONG_TINH;
}

/** Xác nhận của một người thanh toán có đủ điều kiện tính tiền không. */
export function xacNhanDuDieuKien(
  trangThai: TrangThaiXacNhanBuoiHoc | null | undefined,
): boolean {
  return trangThai != null && XAC_NHAN_DU_DIEU_KIEN.includes(trangThai);
}

/**
 * Buổi DA_DIEN_RA được tính thù lao khi mọi người thanh toán đã xác nhận
 * (một phụ huynh đang PHAN_DOI thì buổi đang tranh chấp, lùi sang kỳ sau).
 */
export function buoiDaDuXacNhan(
  xacNhan: readonly TrangThaiXacNhanBuoiHoc[],
): boolean {
  return xacNhan.length > 0 && xacNhan.every((tt) => xacNhanDuDieuKien(tt));
}

/** Tới hạn tự động xác nhận: đã qua giờ kết thúc buổi + số giờ phụ huynh được phản hồi. */
export function moc48GioTuDongXacNhan(bayGio: Date, soGio: number): Date {
  return new Date(bayGio.getTime() - soGio * 60 * 60 * 1000);
}

/** Thành tiền một buổi, làm tròn xuống theo từng buổi: Math.floor(đơn giá × hệ số / 100). */
export function thanhTien(donGia: number, heSo: number): number {
  return Math.floor((donGia * heSo) / 100);
}

/** Tổng tiền phiếu = Σ thành tiền lớp ± khoản điều chỉnh (Mục 4.2.17). */
export function tongTienPhieu(
  tongThanhTienLop: number,
  dieuChinh: number | null,
): number {
  return tongThanhTienLop + (dieuChinh ?? 0);
}

/** Thực nhận = tổng thù lao + điều chỉnh − khấu trừ (Mục 4.2.19). */
export function thucNhanThuLao(
  tongThuLao: number,
  dieuChinh: number | null,
  khauTru: number | null,
): number {
  return tongThuLao + (dieuChinh ?? 0) - (khauTru ?? 0);
}

/** Một dòng chi tiết phiếu học phí (một học viên × một buổi). */
export interface DongHocPhi {
  heSo: number;
  donGia: number;
  thanhTien: number;
}

export interface TongHopDongLop {
  soBuoiCoMat: number;
  soBuoiVangKhongPhep: number;
  soBuoiKhongTinhPhi: number;
  /** Đơn giá nếu mọi buổi cùng giá; null nếu trong kỳ đổi giá. */
  donGia: number | null;
  thanhTien: number;
}

/**
 * Gộp các dòng của cùng (lớp, học viên):
 * Thành tiền lớp = (số buổi có mặt × 100% + số buổi vắng không phép × 50%) × đơn giá,
 * cộng theo từng buổi đã làm tròn.
 */
export function tongHopDongLop(dong: readonly DongHocPhi[]): TongHopDongLop {
  const cacDonGia = new Set(dong.map((d) => d.donGia));
  return {
    soBuoiCoMat: dong.filter((d) => d.heSo >= HE_SO_DAY_DU).length,
    soBuoiVangKhongPhep: dong.filter(
      (d) => d.heSo > HE_SO_KHONG_TINH && d.heSo < HE_SO_DAY_DU,
    ).length,
    soBuoiKhongTinhPhi: dong.filter((d) => d.heSo <= HE_SO_KHONG_TINH).length,
    donGia: cacDonGia.size === 1 ? [...cacDonGia][0] : null,
    thanhTien: dong.reduce((tong, d) => tong + d.thanhTien, 0),
  };
}

/** Một dòng chi tiết bảng thù lao (một buổi). */
export interface DongThuLao {
  heSo: number;
  loai: LoaiBuoiHoc;
  ketQuaHocThu: KetQuaHocThu | null;
  thanhTien: number;
}

export interface TongHopThuLao {
  soBuoiDaDay: number;
  soBuoiHvNghiKhongPhep: number;
  soBuoiHocThuKhongDat: number;
  tongThuLao: number;
}

/**
 * Tổng thù lao = Σ(buổi đã dạy × 100%) + Σ(buổi HV nghỉ không phép × 50%)
 *              + Σ(buổi học thử không đạt × 50%) (Mục 4.2.19).
 */
export function tongHopThuLao(dong: readonly DongThuLao[]): TongHopThuLao {
  const laHocThuKhongDat = (d: DongThuLao) =>
    d.loai === 'HOC_THU' && d.ketQuaHocThu === 'KHONG_DAT';
  return {
    soBuoiDaDay: dong.filter((d) => d.heSo >= HE_SO_DAY_DU).length,
    soBuoiHvNghiKhongPhep: dong.filter(
      (d) => d.heSo < HE_SO_DAY_DU && !laHocThuKhongDat(d),
    ).length,
    soBuoiHocThuKhongDat: dong.filter(
      (d) => d.heSo < HE_SO_DAY_DU && laHocThuKhongDat(d),
    ).length,
    tongThuLao: dong.reduce((tong, d) => tong + d.thanhTien, 0),
  };
}

/** Phiếu đã phát hành, chưa thu đủ và đã qua hạn thanh toán (giờ Việt Nam). */
export function laQuaHan(hanThanhToan: string, homNay: string): boolean {
  return homNay > hanThanhToan;
}

/**
 * Trạng thái phiếu học phí đã phát hành sau khi ghi hoặc hủy phiếu thu (sơ đồ B4).
 * Thu đủ → DA_THANH_TOAN; còn nợ và quá hạn → QUA_HAN; thu một phần → THANH_TOAN_MOT_PHAN;
 * chưa thu đồng nào → DA_PHAT_HANH.
 */
export function trangThaiPhieuDaPhatHanh(thamSo: {
  tongTien: number;
  daThanhToan: number;
  hanThanhToan: string;
  homNay: string;
}): TrangThaiPhieuHocPhi {
  if (thamSo.daThanhToan >= thamSo.tongTien) return 'DA_THANH_TOAN';
  if (laQuaHan(thamSo.hanThanhToan, thamSo.homNay)) return 'QUA_HAN';
  return thamSo.daThanhToan > 0 ? 'THANH_TOAN_MOT_PHAN' : 'DA_PHAT_HANH';
}

/** Kỳ YYYY-MM sau thời điểm hiện tại theo giờ Việt Nam. */
export function laKyTuongLai(kyThang: string, homNay: string): boolean {
  return kyThang > homNay.slice(0, 7);
}

/** Kỳ kế tiếp: '2026-12' → '2027-01'. */
export function kyKeTiep(kyThang: string): string {
  const [nam, thang] = kyThang.split('-').map(Number);
  return thang === 12
    ? `${nam + 1}-01`
    : `${nam}-${String(thang + 1).padStart(2, '0')}`;
}

/** [00:00 ngày 1 của kỳ, 00:00 ngày 1 kỳ sau) theo giờ Việt Nam, đổi ra UTC. */
export function khoangThoiGianKy(kyThang: string): {
  batDau: Date;
  ketThuc: Date;
} {
  return {
    batDau: dauNgayVietNam(`${kyThang}-01`),
    ketThuc: dauNgayVietNam(`${kyKeTiep(kyThang)}-01`),
  };
}

/** Hạn thanh toán mặc định: ngày N (tai_chinh_lich_theo_thang.hanThanhToan) của tháng sau kỳ. */
export function hanThanhToanMacDinh(kyThang: string, ngay: number): string {
  return `${kyKeTiep(kyThang)}-${String(ngay).padStart(2, '0')}`;
}

/** Khoảng [00:00 tuNgay, 00:00 ngày sau denNgay) giờ Việt Nam để lọc cột Timestamptz. */
export function khoangNgayVietNam(
  tuNgay?: string,
  denNgay?: string,
): { gte?: Date; lt?: Date } | undefined {
  if (!tuNgay && !denNgay) return undefined;
  return {
    ...(tuNgay ? { gte: dauNgayVietNam(tuNgay) } : {}),
    ...(denNgay ? { lt: dauNgayVietNam(congNgay(denNgay, 1)) } : {}),
  };
}

export type LoaiMaKy = 'HP' | 'TL';

/** Tiền tố mã theo kỳ: ('HP', '2026-11') → 'HP-2611-'. */
export function tienToMaKy(loai: LoaiMaKy, kyThang: string): string {
  return `${loai}-${kyThang.slice(2, 4)}${kyThang.slice(5, 7)}-`;
}

/** Sinh soLuong mã HP-YYMM-xxxx / TL-YYMM-xxxx kế tiếp trong kỳ. */
export function cacMaTheoKy(
  loai: LoaiMaKy,
  kyThang: string,
  maHienCo: readonly string[],
  soLuong: number,
): string[] {
  const tienTo = tienToMaKy(loai, kyThang);
  return cacMaTiepTheo(
    tienTo,
    4,
    maHienCo.filter((ma) => ma.startsWith(tienTo)),
    soLuong,
  );
}

/** Đơn giá có hiệu lực tại ngày buổi học: mức có hieuLucTuNgay gần nhất ≤ ngày. */
export function chonGiaTheoNgay<T extends { hieuLucTuNgay: string }>(
  cacMuc: readonly T[],
  ngay: string,
): T | null {
  let chon: T | null = null;
  for (const muc of cacMuc) {
    if (muc.hieuLucTuNgay > ngay) continue;
    if (chon === null || muc.hieuLucTuNgay >= chon.hieuLucTuNgay) chon = muc;
  }
  return chon;
}

/** Khoảng hiệu lực [tuNgay, denNgay) chứa ngày (denNgay null = còn hiệu lực). */
export function trongHieuLuc(
  hieuLuc: { tuNgay: string; denNgay: string | null },
  ngay: string,
): boolean {
  return (
    hieuLuc.tuNgay <= ngay &&
    (hieuLuc.denNgay === null || ngay < hieuLuc.denNgay)
  );
}
