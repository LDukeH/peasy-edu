import { BadRequestException } from '@nestjs/common';
import type { TrangThaiPhieuHocPhi } from '@prisma/client';
import {
  BenNghi,
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiXacNhanBuoiHoc,
} from '../../common/enums/lop-hoc.enum.js';
import {
  congNgay,
  dateSangNgay,
  ngayGioVietNamSangDate,
  phutTrongNgay,
} from '../../common/ngay-gio.js';
import {
  TRANG_THAI_PHIEU_DA_KHOA,
  trongHieuLuc,
} from '../billing/quy-tac-tinh-tien.js';

export const LOAI_DOI_TUONG_BUOI_HOC = 'BuoiHoc';

export const HanhDongBuoiHoc = {
  DIEM_DANH_BUOI_HOC: 'DIEM_DANH_BUOI_HOC',
  CAP_NHAT_DIEM_DANH: 'CAP_NHAT_DIEM_DANH',
  PHU_HUYNH_XAC_NHAN: 'PHU_HUYNH_XAC_NHAN',
  PHU_HUYNH_PHAN_DOI: 'PHU_HUYNH_PHAN_DOI',
  BAO_NGHI_BUOI_HOC: 'BAO_NGHI_BUOI_HOC',
  TAO_BUOI_HOC_BU: 'TAO_BUOI_HOC_BU',
  DIEU_CHINH_TRANG_THAI_BUOI_HOC: 'DIEU_CHINH_TRANG_THAI_BUOI_HOC',
  XU_LY_PHAN_DOI_BUOI_HOC: 'XU_LY_PHAN_DOI_BUOI_HOC',
} as const;

export const TRANG_THAI_BANG_THU_LAO_DA_KHOA = [
  'DA_CHOT',
  'DA_CHI_TRA',
] as const;

const PHUT_MOT_NGAY = 24 * 60;

/**
 * Phân loại báo nghỉ theo ngưỡng giờ trong ThamSoNghiepVu:
 * - Học viên: >= hocVienGio (12h) → NGHI_CO_PHEP, ngược lại NGHI_KHONG_PHEP.
 * - Gia sư: >= giaSuGio (24h) → NGHI_CO_PHEP, ngược lại NGHI_KHONG_PHEP.
 */
export function phanLoaiBaoNghi(
  thoiGianBatDau: Date,
  thoiDiemBaoNghi: Date,
  benNghi: BenNghi,
  nguong: { hocVienGio: number; giaSuGio: number },
): TrangThaiBuoiHoc.NGHI_CO_PHEP | TrangThaiBuoiHoc.NGHI_KHONG_PHEP {
  const soGioTruoc =
    (thoiGianBatDau.getTime() - thoiDiemBaoNghi.getTime()) / 3_600_000;
  const nguongGio =
    benNghi === BenNghi.HOC_VIEN ? nguong.hocVienGio : nguong.giaSuGio;
  return soGioTruoc >= nguongGio
    ? TrangThaiBuoiHoc.NGHI_CO_PHEP
    : TrangThaiBuoiHoc.NGHI_KHONG_PHEP;
}

/**
 * Tính [batDau, ketThuc] buổi học bù theo giờ Việt Nam;
 * từ chối 400 nếu gioKetThuc <= gioBatDau hoặc vượt quá 24:00 trong ngày.
 */
export function tinhKhungGioBuoiBu(input: {
  ngay: string;
  gioBatDau: string;
  gioKetThuc?: string;
  thoiLuongPhutLop: number;
}): { batDau: Date; ketThuc: Date } {
  const phutBd = phutTrongNgay(input.gioBatDau);
  const phutKt = input.gioKetThuc
    ? phutTrongNgay(input.gioKetThuc)
    : phutBd + input.thoiLuongPhutLop;

  if (phutKt <= phutBd) {
    throw new BadRequestException(
      'Giờ kết thúc buổi học bù phải sau giờ bắt đầu',
    );
  }
  if (phutKt >= PHUT_MOT_NGAY) {
    throw new BadRequestException(
      'Buổi học bù phải kết thúc trong cùng ngày (trước 24:00)',
    );
  }

  const batDau = ngayGioVietNamSangDate(input.ngay, input.gioBatDau);
  const ketThuc = new Date(batDau.getTime() + (phutKt - phutBd) * 60_000);
  return { batDau, ketThuc };
}

/** Kiểm tra ngày buổi bù có nằm trong hạn day_bu_han_ngay (theo ngày lịch Việt Nam). */
export function kiemTraHanHocBu(
  ngayBuoiGoc: string,
  ngayBuoiBu: string,
  hanNgay: number,
): boolean {
  return ngayBuoiBu <= congNgay(ngayBuoiGoc, hanNgay);
}

/**
 * Trạng thái xác nhận tổng hợp của một buổi học:
 * ưu tiên PHAN_DOI → CHUA_XAC_NHAN → DA_XAC_NHAN → TU_DONG_XAC_NHAN; rỗng → null.
 */
export function tinhTrangThaiXacNhanTongHop(
  ds: readonly TrangThaiXacNhanBuoiHoc[],
): TrangThaiXacNhanBuoiHoc | null {
  if (ds.length === 0) return null;
  if (ds.includes(TrangThaiXacNhanBuoiHoc.PHAN_DOI)) {
    return TrangThaiXacNhanBuoiHoc.PHAN_DOI;
  }
  if (ds.includes(TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN)) {
    return TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN;
  }
  if (ds.includes(TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN)) {
    return TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN;
  }
  return TrangThaiXacNhanBuoiHoc.TU_DONG_XAC_NHAN;
}

export function laPhieuHocPhiDaKhoa(
  trangThai: string | null | undefined,
): boolean {
  return (
    trangThai != null &&
    TRANG_THAI_PHIEU_DA_KHOA.includes(trangThai as TrangThaiPhieuHocPhi)
  );
}

export function laBangThuLaoDaKhoa(
  trangThai: string | null | undefined,
): boolean {
  return (
    trangThai != null &&
    (TRANG_THAI_BANG_THU_LAO_DA_KHOA as readonly string[]).includes(trangThai)
  );
}

/**
 * Lọc danh sách GhiDanh có hiệu lực cho một buổi học:
 * - HOC_THU: mọi ghi danh đang DANG_HOC của lớp (buổi học thử có thể diễn ra trước ngayBatDau).
 * - THUONG / HOC_BU: nằm trong khoảng [hieuLucTuNgay, hieuLucDenNgay), với DA_ROI chỉ nhận khi có hieuLucDenNgay > ngayBuoi.
 */
export function ghiDanhHieuLucChoBuoi<
  T extends {
    trangThai: string;
    hieuLucTuNgay: Date;
    hieuLucDenNgay: Date | null;
  },
>(ds: readonly T[], loaiBuoi: LoaiBuoiHoc, ngayBuoi: string): T[] {
  if (loaiBuoi === LoaiBuoiHoc.HOC_THU) {
    return ds.filter((gd) => gd.trangThai === 'DANG_HOC');
  }
  return ds.filter((gd) => {
    if (gd.trangThai !== 'DANG_HOC' && gd.hieuLucDenNgay === null) {
      return false;
    }
    return trongHieuLuc(
      {
        tuNgay: dateSangNgay(gd.hieuLucTuNgay),
        denNgay: gd.hieuLucDenNgay ? dateSangNgay(gd.hieuLucDenNgay) : null,
      },
      ngayBuoi,
    );
  });
}
