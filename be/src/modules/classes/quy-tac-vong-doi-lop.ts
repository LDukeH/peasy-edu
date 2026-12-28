import { BadRequestException } from '@nestjs/common';
import type {
  BenNghi,
  KetQuaHocThu,
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiDiemDanh,
  TrangThaiGhiDanh,
} from '@prisma/client';
import {
  KetQuaHocThu as KetQuaHocThuDto,
  LoaiBuoiHoc as LoaiBuoiHocDto,
  LoaiDongLop,
  NhomBuoiQuyetToan,
  NhomLyDoTamDung,
  TrangThaiLopHoc,
} from '../../common/enums/lop-hoc.enum.js';
import {
  congNgay,
  dauNgayVietNam,
  homNayTaiVietNam,
} from '../../common/ngay-gio.js';
import {
  type GiaGhiDanhNguon,
  donGiaHocPhiTaiNgay,
} from '../billing/ke-hoach-tinh-tien.js';
import {
  type TyLeTinhTien,
  HE_SO_DAY_DU,
  HE_SO_KHONG_TINH,
  heSoHocPhi,
  thanhTien,
} from '../billing/quy-tac-tinh-tien.js';
import { ghiDanhHieuLucChoBuoi } from '../sessions/quy-tac-buoi-hoc.js';
import type { ClassPauseInfoDto } from './dto/class-lifecycle.dto.js';
import type { TrialParentFeedbackDto } from './dto/trial-feedback.dto.js';

/**
 * Quy tắc thuần cho vòng đời lớp sau học thử (BL-01): tạm dừng, học lại, kết thúc, hủy.
 * Nguồn: sơ đồ B2 (Lớp học), B3 (Buổi học), Mục 6.5, Bảng 21, Bảng 25 dòng 1/4/7/9, Bảng 18.
 */

export const LOAI_DOI_TUONG_LOP_HOC = 'LopHoc';

export const HanhDongVongDoiLop = {
  TAM_DUNG: 'TAM_DUNG_LOP',
  HOC_LAI: 'HOC_LAI_LOP',
  KET_THUC: 'KET_THUC_LOP',
  HUY: 'HUY_LOP',
} as const;

/** Trường nhật ký giữ thông tin đợt tạm dừng (schema không có cột riêng, không cần migration). */
export const TRUONG_NHAT_KY_TAM_DUNG = 'tamDung';
export const TRUONG_NHAT_KY_DONG_LOP = 'dongLop';
export const HANH_DONG_PHAN_HOI_HOC_THU = 'PHAN_HOI_HOC_THU_PHU_HUYNH';
export const TRUONG_NHAT_KY_PHAN_HOI_HOC_THU = 'phanHoiHocThuPhuHuynh';

export const MA_THAM_SO_TAM_DUNG_TOI_DA = 'lop_tam_dung_toi_da_ngay';

const MOT_NGAY_MS = 24 * 60 * 60 * 1000;

/** Số ngày từ tuNgay đến denNgay (YYYY-MM-DD); âm nếu denNgay trước tuNgay. */
export function soNgayGiua(tuNgay: string, denNgay: string): number {
  return Math.round(
    (Date.parse(`${denNgay}T00:00:00.000Z`) -
      Date.parse(`${tuNgay}T00:00:00.000Z`)) /
      MOT_NGAY_MS,
  );
}

/**
 * Khoảng tạm dừng [tuNgay, ngayHocLai): tuNgay không trước hôm nay, dài 1..soNgayToiDa ngày (Bảng 32).
 * Trả số ngày tạm dừng.
 */
export function kiemTraKhoangTamDung(input: {
  tuNgay: string;
  ngayHocLai: string;
  homNay: string;
  soNgayToiDa: number;
}): number {
  if (input.tuNgay < input.homNay) {
    throw new BadRequestException(
      `Ngày bắt đầu tạm dừng (${input.tuNgay}) không được trước hôm nay (${input.homNay})`,
    );
  }
  const soNgay = soNgayGiua(input.tuNgay, input.ngayHocLai);
  if (soNgay < 1) {
    throw new BadRequestException(
      'Ngày dự kiến học lại phải sau ngày bắt đầu tạm dừng',
    );
  }
  if (soNgay > input.soNgayToiDa) {
    throw new BadRequestException(
      `Thời gian tạm dừng ${soNgay} ngày vượt giới hạn ${input.soNgayToiDa} ngày; quá hạn thì cân nhắc hủy lớp`,
    );
  }
  return soNgay;
}

/** Ngày học lại thực tế: không trước hôm nay. */
export function kiemTraNgayHocLai(ngayHocLai: string, homNay: string): void {
  if (ngayHocLai < homNay) {
    throw new BadRequestException(
      `Ngày học lại (${ngayHocLai}) không được trước hôm nay (${homNay})`,
    );
  }
}

/**
 * Ngày học cuối để quyết toán: mặc định = buổi đã chốt gần nhất (gợi ý), không có thì hôm nay.
 * Không được sau max(hôm nay, gợi ý): gợi ý có thể là buổi tương lai đã ghi nghỉ không phép
 * (báo nghỉ muộn vẫn tính 50% – Bảng 25 dòng 1 "buổi tương lai hủy theo quy tắc báo nghỉ").
 */
export function chonNgayHocCuoi(
  ngayHocCuoi: string | undefined,
  goiY: string | null,
  homNay: string,
): string {
  const chon = ngayHocCuoi ?? goiY ?? homNay;
  const toiDa = goiY !== null && goiY > homNay ? goiY : homNay;
  if (chon > toiDa) {
    throw new BadRequestException(
      `Ngày học cuối (${chon}) không được sau ${toiDa}`,
    );
  }
  return chon;
}

/** Sơ đồ B2: DANG_HOC → KET_THUC | HUY; TAM_DUNG → HUY. HOC_THU đi qua kết quả học thử. */
export function loaiDongDuocPhep(trangThai: string): LoaiDongLop[] {
  if (trangThai === TrangThaiLopHoc.DANG_HOC) {
    return [LoaiDongLop.KET_THUC, LoaiDongLop.HUY];
  }
  if (trangThai === TrangThaiLopHoc.TAM_DUNG) return [LoaiDongLop.HUY];
  return [];
}

/**
 * hieuLucDenNgay khi đóng lớp ở ngày học cuối D: khoảng hiệu lực là nửa mở [tu, den),
 * nên den = D + 1 để buổi ngày D vẫn được tính tiền. CHECK den > tu → không đóng được thì trả null.
 */
export function ngayKetThucHieuLuc(
  ngayHocCuoi: string,
  hieuLucTuNgay: string,
): string | null {
  const den = congNgay(ngayHocCuoi, 1);
  return den > hieuLucTuNgay ? den : null;
}

export interface BuoiVongDoi {
  id: number;
  ma: string;
  thoiGianBatDau: Date;
  thoiGianKetThuc: Date;
  loai: LoaiBuoiHoc;
  trangThai: TrangThaiBuoiHoc;
  benNghi: BenNghi | null;
  ketQuaHocThu: KetQuaHocThu | null;
}

function theoGioBatDau<T extends BuoiVongDoi>(a: T, b: T): number {
  return a.thoiGianBatDau.getTime() - b.thoiGianBatDau.getTime();
}

/**
 * Buổi bị hủy khi tạm dừng (B3: CHUA_DIEN_RA → HUY "Lớp tạm dừng"): buổi THUONG/HOC_BU chưa diễn ra,
 * chưa bắt đầu, từ tuNgay trở đi. Hủy cả buổi sau ngày học lại đã sinh sẵn để lớp tạm dừng quá hạn
 * không bị buổi treo CHO_XAC_NHAN; khi học lại, POST /schedules/generate kích hoạt lại buổi THUONG đã hủy.
 */
export function chonBuoiHuyKhiTamDung<T extends BuoiVongDoi>(
  buoi: readonly T[],
  tuNgay: string,
  ngayHocLai: string,
  bayGio: Date,
): { buoi: T; trongThoiGianTamDung: boolean }[] {
  const batDau = dauNgayVietNam(tuNgay).getTime();
  const hocLai = dauNgayVietNam(ngayHocLai).getTime();
  return buoi
    .filter(
      (b) =>
        b.trangThai === 'CHUA_DIEN_RA' &&
        b.loai !== 'HOC_THU' &&
        b.thoiGianBatDau.getTime() >= batDau &&
        b.thoiGianBatDau.getTime() > bayGio.getTime(),
    )
    .sort(theoGioBatDau)
    .map((b) => ({
      buoi: b,
      trongThoiGianTamDung: b.thoiGianBatDau.getTime() < hocLai,
    }));
}

/** Thông tin đợt tạm dừng lưu trong NhatKyThayDoi.giaTriMoi (truong = 'tamDung'). */
export interface GiaTriNhatKyTamDung {
  nhomLyDo: NhomLyDoTamDung;
  tuNgay: string;
  ngayHocLaiDuKien: string;
  soNgayToiDa: number;
}

const NGAY = /^\d{4}-\d{2}-\d{2}$/;

/** Dựng thông tin tạm dừng từ bản ghi nhật ký mới nhất; dữ liệu hỏng → null (không làm vỡ màn chi tiết). */
export function docThongTinTamDung(
  giaTriMoi: unknown,
  lyDo: string | null,
  homNay: string,
): ClassPauseInfoDto | null {
  if (typeof giaTriMoi !== 'object' || giaTriMoi === null) return null;
  const g = giaTriMoi as Partial<Record<keyof GiaTriNhatKyTamDung, unknown>>;
  if (
    !Object.values(NhomLyDoTamDung).includes(g.nhomLyDo as NhomLyDoTamDung) ||
    typeof g.tuNgay !== 'string' ||
    !NGAY.test(g.tuNgay) ||
    typeof g.ngayHocLaiDuKien !== 'string' ||
    !NGAY.test(g.ngayHocLaiDuKien) ||
    !Number.isInteger(g.soNgayToiDa)
  ) {
    return null;
  }
  const soNgayDaTamDung = Math.max(0, soNgayGiua(g.tuNgay, homNay));
  return {
    nhomLyDo: g.nhomLyDo as NhomLyDoTamDung,
    lyDo,
    tuNgay: g.tuNgay,
    ngayHocLaiDuKien: g.ngayHocLaiDuKien,
    soNgayDuKien: soNgayGiua(g.tuNgay, g.ngayHocLaiDuKien),
    soNgayDaTamDung,
    quaHanHocLai: homNay > g.ngayHocLaiDuKien,
    quaHanToiDa: soNgayDaTamDung > (g.soNgayToiDa as number),
  };
}

/** Thông tin phản hồi học thử của phụ huynh lưu trong NhatKyThayDoi.giaTriMoi. */
export interface GiaTriNhatKyPhanHoiHocThu {
  ketQua: KetQuaHocThuDto;
  ghiChu: string | null;
}

/** Dựng phản hồi học thử của phụ huynh từ bản ghi nhật ký mới nhất; dữ liệu hỏng → null. */
export function docPhanHoiHocThuPhuHuynh(
  giaTriMoi: unknown,
  lyDo: string | null,
  thoiDiem: Date,
): TrialParentFeedbackDto | null {
  if (typeof giaTriMoi !== 'object' || giaTriMoi === null) return null;
  const g = giaTriMoi as Partial<
    Record<keyof GiaTriNhatKyPhanHoiHocThu, unknown>
  >;
  if (
    !Object.values(KetQuaHocThuDto).includes(g.ketQua as KetQuaHocThuDto)
  ) {
    return null;
  }
  const ghiChu =
    typeof g.ghiChu === 'string' && g.ghiChu.trim().length > 0
      ? g.ghiChu.trim()
      : null;
  return {
    ketQua: g.ketQua as KetQuaHocThuDto,
    lyDo: lyDo && lyDo.trim().length > 0 ? lyDo.trim() : null,
    ghiChu,
    thoiDiem: thoiDiem.toISOString(),
  };
}

// ───────────────────────────── Quyết toán khi đóng lớp ─────────────────────────────

export interface DiemDanhQuyetToan {
  ghiDanhId: number;
  trangThai: TrangThaiDiemDanh;
  /** Dòng đã nằm trong phiếu học phí đã phát hành/khóa (không tính lại). */
  daVaoPhieuKhoa: boolean;
}

export interface BuoiQuyetToan extends BuoiVongDoi {
  diemDanh: readonly DiemDanhQuyetToan[];
}

export interface GhiDanhQuyetToan {
  id: number;
  trangThai: TrangThaiGhiDanh;
  hieuLucTuNgay: Date;
  hieuLucDenNgay: Date | null;
  gia: readonly GiaGhiDanhNguon[];
}

export interface NhomQuyetToan {
  nhom: NhomBuoiQuyetToan;
  soBuoi: number;
  heSoHocPhi: number;
  hocPhi: number;
}

export interface KetQuaQuyetToan<T extends BuoiQuyetToan> {
  nhomBuoi: NhomQuyetToan[];
  tongHocPhi: number;
  soBuoiDaVaoPhieu: number;
  buoiChuaChot: T[];
  buoiSeHuy: T[];
  coTheDong: boolean;
  lyDoKhongTheDong: string | null;
}

const THU_TU_NHOM: readonly NhomBuoiQuyetToan[] = [
  NhomBuoiQuyetToan.DA_DIEN_RA,
  NhomBuoiQuyetToan.HOC_THU_DAT,
  NhomBuoiQuyetToan.HOC_THU_KHONG_DAT,
  NhomBuoiQuyetToan.HOC_VIEN_NGHI_KHONG_PHEP,
  NhomBuoiQuyetToan.GIA_SU_NGHI_KHONG_PHEP,
  NhomBuoiQuyetToan.NGHI_CO_PHEP,
];

/** Ngày (giờ Việt Nam) của buổi DA_DIEN_RA / NGHI_KHONG_PHEP gần nhất, null nếu chưa có. */
export function ngayHocCuoiGoiY(buoi: readonly BuoiVongDoi[]): string | null {
  let moiNhat: Date | null = null;
  for (const b of buoi) {
    if (b.trangThai !== 'DA_DIEN_RA' && b.trangThai !== 'NGHI_KHONG_PHEP') {
      continue;
    }
    if (moiNhat === null || b.thoiGianBatDau > moiNhat) {
      moiNhat = b.thoiGianBatDau;
    }
  }
  return moiNhat ? homNayTaiVietNam(moiNhat) : null;
}

/** Nhóm tiền của buổi đã chốt; null = chưa đủ điều kiện (học thử chưa có kết quả, chưa rõ bên nghỉ). */
function nhomCuaBuoiDaChot(b: BuoiVongDoi): NhomBuoiQuyetToan | null {
  if (b.trangThai === 'NGHI_CO_PHEP') return NhomBuoiQuyetToan.NGHI_CO_PHEP;
  if (b.trangThai === 'NGHI_KHONG_PHEP') {
    if (b.benNghi === 'HOC_VIEN') {
      return NhomBuoiQuyetToan.HOC_VIEN_NGHI_KHONG_PHEP;
    }
    if (b.benNghi === 'GIA_SU') return NhomBuoiQuyetToan.GIA_SU_NGHI_KHONG_PHEP;
    return null;
  }
  if (b.loai === 'HOC_THU') {
    if (b.ketQuaHocThu === 'DAT') return NhomBuoiQuyetToan.HOC_THU_DAT;
    if (b.ketQuaHocThu === 'KHONG_DAT') {
      return NhomBuoiQuyetToan.HOC_THU_KHONG_DAT;
    }
    return null;
  }
  return NhomBuoiQuyetToan.DA_DIEN_RA;
}

function heSoDanhNghia(nhom: NhomBuoiQuyetToan, tyLe: TyLeTinhTien): number {
  switch (nhom) {
    case NhomBuoiQuyetToan.DA_DIEN_RA:
    case NhomBuoiQuyetToan.HOC_THU_DAT:
      return HE_SO_DAY_DU;
    case NhomBuoiQuyetToan.HOC_VIEN_NGHI_KHONG_PHEP:
      return tyLe.hocPhiVangKhongPhep;
    default:
      return HE_SO_KHONG_TINH;
  }
}

function danhSachMa(buoi: readonly BuoiVongDoi[]): string {
  const ma = buoi.slice(0, 5).map((b) => b.ma);
  return buoi.length > 5 ? `${ma.join(', ')}, …` : ma.join(', ');
}

/**
 * Bảng "Quyết toán đến buổi cuối" và điều kiện đóng lớp (Bảng 25 dòng 1, 9):
 * - Buổi bắt đầu trước hết ngày học cuối đã chốt → vào nhóm tiền (Bảng 18), học phí tạm tính theo
 *   điểm danh chưa vào phiếu đã phát hành; HV nghỉ không phép chưa có điểm danh thì tính mọi ghi danh hiệu lực.
 * - Buổi CHUA_DIEN_RA chưa bắt đầu sau ngày học cuối → chuyển HUY.
 * - Chặn đóng lớp khi còn buổi chưa chốt (CHO_XAC_NHAN, CHUA_DIEN_RA đã bắt đầu hoặc rơi vào đến hết ngày
 *   học cuối, học thử chưa có kết quả, nghỉ không phép chưa rõ bên) hoặc buổi đã tính tiền sau ngày học cuối.
 */
export function tinhQuyetToanDongLop<T extends BuoiQuyetToan>(input: {
  trangThaiLop: string;
  buoi: readonly T[];
  ghiDanh: readonly GhiDanhQuyetToan[];
  tyLe: TyLeTinhTien;
  ngayHocCuoi: string;
  bayGio: Date;
}): KetQuaQuyetToan<T> {
  const moc = dauNgayVietNam(congNgay(input.ngayHocCuoi, 1)).getTime();
  const bayGio = input.bayGio.getTime();
  const giaTheoGhiDanh = new Map(input.ghiDanh.map((gd) => [gd.id, gd.gia]));
  const tong = new Map<NhomBuoiQuyetToan, { soBuoi: number; hocPhi: number }>(
    THU_TU_NHOM.map((n) => [n, { soBuoi: 0, hocPhi: 0 }]),
  );

  const chuaCapNhat: T[] = [];
  const sauNgayCuoi: T[] = [];
  const seHuy: T[] = [];
  let soBuoiDaVaoPhieu = 0;

  for (const b of [...input.buoi].sort(theoGioBatDau)) {
    const batDau = b.thoiGianBatDau.getTime();
    const truocMoc = batDau < moc;

    if (b.trangThai === 'HUY') continue;
    if (b.trangThai === 'CHUA_DIEN_RA') {
      if (!truocMoc && batDau > bayGio) seHuy.push(b);
      else chuaCapNhat.push(b);
      continue;
    }
    if (b.trangThai === 'CHO_XAC_NHAN') {
      chuaCapNhat.push(b);
      continue;
    }
    if (!truocMoc) {
      // Nghỉ có phép sau ngày học cuối không phát sinh tiền → bỏ qua.
      if (b.trangThai !== 'NGHI_CO_PHEP') sauNgayCuoi.push(b);
      continue;
    }

    const nhom = nhomCuaBuoiDaChot(b);
    if (nhom === null) {
      chuaCapNhat.push(b);
      continue;
    }

    let dong = b.diemDanh;
    if (dong.length > 0 && dong.every((d) => d.daVaoPhieuKhoa)) {
      soBuoiDaVaoPhieu += 1;
      continue;
    }
    const ngay = homNayTaiVietNam(b.thoiGianBatDau);
    if (
      dong.length === 0 &&
      nhom === NhomBuoiQuyetToan.HOC_VIEN_NGHI_KHONG_PHEP
    ) {
      // Billing tự tạo điểm danh VANG_KHONG_PHEP lúc tính tháng; ở đây ước tính trước theo ghi danh hiệu lực.
      dong = ghiDanhHieuLucChoBuoi(
        input.ghiDanh,
        b.loai as LoaiBuoiHocDto,
        ngay,
      ).map((gd) => ({
        ghiDanhId: gd.id,
        trangThai: 'VANG_KHONG_PHEP' as const,
        daVaoPhieuKhoa: false,
      }));
    }

    let hocPhi = 0;
    for (const d of dong) {
      if (d.daVaoPhieuKhoa) continue;
      const heSo = heSoHocPhi(b, d.trangThai, input.tyLe);
      const donGia = donGiaHocPhiTaiNgay(giaTheoGhiDanh.get(d.ghiDanhId), ngay);
      if (heSo !== null && donGia !== null) hocPhi += thanhTien(donGia, heSo);
    }
    const muc = tong.get(nhom)!;
    muc.soBuoi += 1;
    muc.hocPhi += hocPhi;
  }

  const nhomBuoi = THU_TU_NHOM.map((nhom) => ({
    nhom,
    soBuoi: tong.get(nhom)!.soBuoi,
    heSoHocPhi: heSoDanhNghia(nhom, input.tyLe),
    hocPhi: tong.get(nhom)!.hocPhi,
  }));

  const lyDo: string[] = [];
  if (loaiDongDuocPhep(input.trangThaiLop).length === 0) {
    lyDo.push(
      `Lớp ở trạng thái ${input.trangThaiLop} không kết thúc/hủy được (học thử dùng ghi nhận kết quả học thử)`,
    );
  }
  if (chuaCapNhat.length > 0) {
    lyDo.push(
      `Còn ${chuaCapNhat.length} buổi chưa chốt trạng thái (${danhSachMa(chuaCapNhat)}): gia sư cập nhật, báo nghỉ hoặc điều phối xử lý trước khi đóng lớp`,
    );
  }
  if (sauNgayCuoi.length > 0) {
    lyDo.push(
      `Có ${sauNgayCuoi.length} buổi đã diễn ra/nghỉ không phép sau ngày học cuối ${input.ngayHocCuoi} (${danhSachMa(sauNgayCuoi)}): chọn ngày học cuối muộn hơn`,
    );
  }

  return {
    nhomBuoi,
    tongHocPhi: nhomBuoi.reduce((s, n) => s + n.hocPhi, 0),
    soBuoiDaVaoPhieu,
    buoiChuaChot: [...chuaCapNhat, ...sauNgayCuoi].sort(theoGioBatDau),
    buoiSeHuy: seHuy,
    coTheDong: lyDo.length === 0,
    lyDoKhongTheDong: lyDo.length > 0 ? lyDo.join('. ') : null,
  };
}
