import { BadRequestException } from '@nestjs/common';
import {
  DoiTuongTrungLich,
  LoaiCanhBaoLich,
  LoaiTaoLop,
} from '../../common/enums/lop-hoc.enum.js';
import { HinhThucHoc } from '../../common/enums/yeu-cau.enum.js';
import {
  congNgay,
  kiemTraKhungGio,
  ngayGioVietNamSangDate,
  phutTrongNgay,
} from '../../common/ngay-gio.js';
import type {
  ScheduleConflictItemDto,
  TravelBufferWarningDto,
} from './dto/schedule-conflict.dto.js';

export const THOI_LUONG_CHUAN = [60, 90, 120, 150, 180] as const;

export const TRANG_THAI_BUOI_KHONG_CHIEM_LICH = [
  'HUY',
  'NGHI_CO_PHEP',
  'NGHI_KHONG_PHEP',
] as const;

export const TRANG_THAI_LOP_DANG_MO = ['HOC_THU', 'DANG_HOC'] as const;

/**
 * Lớp đã đóng (B2) không còn phân công / lịch cố định hiện hành. Dòng có hieuLucTuNgay sau
 * ngày đóng không đặt được hieuLucDenNgay (CHECK den > tu) nên vẫn null, không dựa vào cột đó.
 */
export const TRANG_THAI_LOP_DA_DONG = ['KET_THUC', 'HUY'] as const;

export function laLopDaDong(trangThai: string): boolean {
  return (TRANG_THAI_LOP_DA_DONG as readonly string[]).includes(trangThai);
}

const PHUT_MOT_NGAY = 24 * 60;

export function chuanHoaDiaDiem(diaDiem: string | null | undefined): string {
  if (!diaDiem) return '';
  return diaDiem.trim().toLowerCase().replace(/\s+/g, ' ');
}

export interface DauVaoTaoLop {
  loaiTao: LoaiTaoLop;
  hocPhiMoiBuoi: number;
  thuLaoMoiBuoi: number;
  soHocVien: number;
  hinhThuc?: HinhThucHoc;
  diaDiem?: string;
  urlHocOnline?: string;
  soBuoiMoiTuan?: number;
  thoiLuongPhut?: number;
  ngayBatDau: string;
  ngayKetThucDuKien?: string;
  buoiHocThu?: { ngay: string; gioBatDau: string; gioKetThuc?: string };
  yeuCau: {
    hinhThuc: HinhThucHoc;
    diaChi: string | null;
    soBuoiMoiTuan: number;
    thoiLuongPhut: number;
  };
}

export interface ThongSoLopHopLe {
  hinhThuc: HinhThucHoc;
  diaDiem: string | null;
  urlHocOnline: string | null;
  soBuoiMoiTuan: number;
  thoiLuongPhut: number;
  buoiHocThu: { batDau: Date; ketThuc: Date } | null;
}

export function kiemTraThongSoTaoLop(input: DauVaoTaoLop): ThongSoLopHopLe {
  if (input.soHocVien < 1) {
    throw new BadRequestException('Yêu cầu gốc phải có ít nhất 1 học viên');
  }

  const tongHocPhi = input.hocPhiMoiBuoi * input.soHocVien;
  if (input.thuLaoMoiBuoi > tongHocPhi) {
    throw new BadRequestException(
      `Thù lao mỗi buổi (${input.thuLaoMoiBuoi}) không được vượt quá tổng học phí mỗi buổi (${tongHocPhi})`,
    );
  }

  const hinhThuc = input.hinhThuc ?? input.yeuCau.hinhThuc;
  const diaDiem =
    hinhThuc === HinhThucHoc.TAI_NHA
      ? (input.diaDiem?.trim() || input.yeuCau.diaChi?.trim() || null)
      : null;
  const urlHocOnline =
    hinhThuc === HinhThucHoc.ONLINE
      ? (input.urlHocOnline?.trim() || null)
      : null;

  if (hinhThuc === HinhThucHoc.TAI_NHA && !diaDiem) {
    throw new BadRequestException(
      'Lớp học tại nhà bắt buộc có địa điểm học (diaDiem)',
    );
  }
  if (hinhThuc === HinhThucHoc.ONLINE && !urlHocOnline) {
    throw new BadRequestException(
      'Lớp học trực tuyến bắt buộc có đường dẫn phòng học (urlHocOnline)',
    );
  }

  const soBuoiMoiTuan = input.soBuoiMoiTuan ?? input.yeuCau.soBuoiMoiTuan;
  const thoiLuongPhut = input.thoiLuongPhut ?? input.yeuCau.thoiLuongPhut;
  if (
    !(THOI_LUONG_CHUAN as readonly number[]).includes(thoiLuongPhut)
  ) {
    throw new BadRequestException(
      `Thời lượng buổi học (${thoiLuongPhut} phút) phải thuộc [60, 90, 120, 150, 180]`,
    );
  }

  if (
    input.ngayKetThucDuKien &&
    input.ngayKetThucDuKien < input.ngayBatDau
  ) {
    throw new BadRequestException(
      'ngayKetThucDuKien không được trước ngayBatDau',
    );
  }

  let buoiHocThu: { batDau: Date; ketThuc: Date } | null = null;
  if (input.loaiTao === LoaiTaoLop.HOC_THU) {
    if (!input.buoiHocThu) {
      throw new BadRequestException(
        'buoiHocThu bắt buộc khi loaiTao = HOC_THU',
      );
    }
    const { ngay, gioBatDau, gioKetThuc } = input.buoiHocThu;
    const phutBd = phutTrongNgay(gioBatDau);
    const phutKt = gioKetThuc
      ? phutTrongNgay(gioKetThuc)
      : phutBd + thoiLuongPhut;

    if (phutKt <= phutBd) {
      throw new BadRequestException(
        'Giờ kết thúc buổi học thử phải sau giờ bắt đầu',
      );
    }
    if (phutKt >= PHUT_MOT_NGAY) {
      throw new BadRequestException(
        'Buổi học thử phải kết thúc trong cùng ngày (trước 24:00)',
      );
    }
    const batDau = ngayGioVietNamSangDate(ngay, gioBatDau);
    const ketThuc = new Date(batDau.getTime() + (phutKt - phutBd) * 60_000);
    buoiHocThu = { batDau, ketThuc };
  }

  return {
    hinhThuc,
    diaDiem,
    urlHocOnline,
    soBuoiMoiTuan,
    thoiLuongPhut,
    buoiHocThu,
  };
}

export interface KhungLichCoDinhInput {
  thu: number;
  gioBatDau: string;
  gioKetThuc: string;
}

export function kiemTraBoLichCoDinh(
  lichHoc: readonly KhungLichCoDinhInput[],
  soBuoiMoiTuan: number,
  thoiLuongPhut: number,
): void {
  if (lichHoc.length !== soBuoiMoiTuan) {
    throw new BadRequestException(
      `Số khung lịch cố định (${lichHoc.length}) phải khớp soBuoiMoiTuan của lớp (${soBuoiMoiTuan})`,
    );
  }
  kiemTraKhungGio(lichHoc);
  for (const khung of lichHoc) {
    const thoiLuong =
      phutTrongNgay(khung.gioKetThuc) - phutTrongNgay(khung.gioBatDau);
    if (thoiLuong !== thoiLuongPhut) {
      throw new BadRequestException(
        `Khung thứ ${khung.thu} (${khung.gioBatDau}–${khung.gioKetThuc}) có thời lượng ${thoiLuong} phút, không khớp thoiLuongPhut của lớp (${thoiLuongPhut} phút)`,
      );
    }
  }
}

export interface LichCoDinhHieuLuc {
  id: number;
  thu: number;
  gioBatDau: string;
  gioKetThuc: string;
  hieuLucTuNgay: string;
}

export interface SlotBuoiDuKien {
  lichHocCoDinhId: number;
  ngay: string;
  thoiGianBatDau: Date;
  thoiGianKetThuc: Date;
}

/** Thứ ISO (1 = Thứ Hai … 7 = Chủ nhật) từ chuỗi ngày 'YYYY-MM-DD'. */
function thuIsoCuaNgay(ngay: string): number {
  const day = new Date(`${ngay}T00:00:00.000Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

export function sinhSlotBuoiHoc(
  lichHieuLuc: readonly LichCoDinhHieuLuc[],
  tuNgay: string,
  soTuan: number,
): { denNgay: string; slots: SlotBuoiDuKien[] } {
  const tongNgay = soTuan * 7;
  const denNgay = congNgay(tuNgay, tongNgay - 1);
  const slots: SlotBuoiDuKien[] = [];

  for (let offset = 0; offset < tongNgay; offset += 1) {
    const ngay = congNgay(tuNgay, offset);
    const thu = thuIsoCuaNgay(ngay);
    for (const lich of lichHieuLuc) {
      if (lich.thu !== thu) continue;
      if (ngay < lich.hieuLucTuNgay) continue;
      slots.push({
        lichHocCoDinhId: lich.id,
        ngay,
        thoiGianBatDau: ngayGioVietNamSangDate(ngay, lich.gioBatDau),
        thoiGianKetThuc: ngayGioVietNamSangDate(ngay, lich.gioKetThuc),
      });
    }
  }

  slots.sort(
    (a, b) => a.thoiGianBatDau.getTime() - b.thoiGianBatDau.getTime(),
  );
  return { denNgay, slots };
}

export interface BuoiHienCoGiaSu {
  id: number;
  ma: string;
  lopHocId: number;
  maLopHoc: string;
  hinhThuc: HinhThucHoc;
  diaDiem: string | null;
  thoiGianBatDau: Date;
  thoiGianKetThuc: Date;
}

export interface BuoiHienCoHocVien {
  hocVienId: number;
  id: number;
  ma: string;
  lopHocId: number;
  maLopHoc: string;
  thoiGianBatDau: Date;
  thoiGianKetThuc: Date;
}

export interface KhoangDeXuat {
  thoiGianBatDau: Date;
  thoiGianKetThuc: Date;
}

export function kiemTraTrungLichVaDem(params: {
  slots: readonly KhoangDeXuat[];
  buoiGiaSu: readonly BuoiHienCoGiaSu[];
  buoiHocVien: readonly BuoiHienCoHocVien[];
  giaSu: { id: number; hoTen: string };
  hocVienMap: ReadonlyMap<number, { id: number; hoTen: string }>;
  hinhThucLop: HinhThucHoc;
  diaDiemLop: string | null;
  demPhut: number;
}): {
  xungDot: ScheduleConflictItemDto[];
  canhBao: TravelBufferWarningDto[];
} {
  const xungDot: ScheduleConflictItemDto[] = [];
  const canhBao: TravelBufferWarningDto[] = [];
  const diaDiemMoiChuan = chuanHoaDiaDiem(params.diaDiemLop);

  for (const slot of params.slots) {
    const sStart = slot.thoiGianBatDau.getTime();
    const sEnd = slot.thoiGianKetThuc.getTime();

    for (const b of params.buoiGiaSu) {
      const bStart = b.thoiGianBatDau.getTime();
      const bEnd = b.thoiGianKetThuc.getTime();

      // Trùng cứng: [sStart, sEnd) giao [bStart, bEnd)
      if (sStart < bEnd && bStart < sEnd) {
        xungDot.push({
          doiTuong: DoiTuongTrungLich.GIA_SU,
          doiTuongId: params.giaSu.id,
          tenDoiTuong: params.giaSu.hoTen,
          buoiHocId: b.id,
          maBuoiHoc: b.ma,
          lopHocId: b.lopHocId,
          maLopHoc: b.maLopHoc,
          thoiGianDeXuatBatDau: slot.thoiGianBatDau.toISOString(),
          thoiGianDeXuatKetThuc: slot.thoiGianKetThuc.toISOString(),
          thoiGianTrungBatDau: b.thoiGianBatDau.toISOString(),
          thoiGianTrungKetThuc: b.thoiGianKetThuc.toISOString(),
        });
        continue;
      }

      // Cảnh báo đệm di chuyển mềm: cả 2 TAI_NHA, khác địa điểm, 0 <= gap < demPhut
      if (
        params.demPhut > 0 &&
        params.hinhThucLop === HinhThucHoc.TAI_NHA &&
        b.hinhThuc === HinhThucHoc.TAI_NHA &&
        params.diaDiemLop &&
        b.diaDiem &&
        diaDiemMoiChuan !== chuanHoaDiaDiem(b.diaDiem)
      ) {
        const gapMs = sStart >= bEnd ? sStart - bEnd : bStart - sEnd;
        const gapPhut = Math.floor(gapMs / 60_000);
        if (gapPhut >= 0 && gapPhut < params.demPhut) {
          canhBao.push({
            loai: LoaiCanhBaoLich.DEM_DI_CHUYEN_NGAN,
            giaSuId: params.giaSu.id,
            buoiMoiBatDau: slot.thoiGianBatDau.toISOString(),
            buoiMoiKetThuc: slot.thoiGianKetThuc.toISOString(),
            diaDiemMoi: params.diaDiemLop,
            buoiLienKeId: b.id,
            maBuoiLienKe: b.ma,
            maLopLienKe: b.maLopHoc,
            buoiLienKeBatDau: b.thoiGianBatDau.toISOString(),
            buoiLienKeKetThuc: b.thoiGianKetThuc.toISOString(),
            diaDiemLienKe: b.diaDiem,
            khoangCachPhut: gapPhut,
          });
        }
      }
    }

    for (const b of params.buoiHocVien) {
      const bStart = b.thoiGianBatDau.getTime();
      const bEnd = b.thoiGianKetThuc.getTime();
      if (sStart < bEnd && bStart < sEnd) {
        const hv = params.hocVienMap.get(b.hocVienId);
        xungDot.push({
          doiTuong: DoiTuongTrungLich.HOC_VIEN,
          doiTuongId: b.hocVienId,
          tenDoiTuong: hv?.hoTen ?? '',
          buoiHocId: b.id,
          maBuoiHoc: b.ma,
          lopHocId: b.lopHocId,
          maLopHoc: b.maLopHoc,
          thoiGianDeXuatBatDau: slot.thoiGianBatDau.toISOString(),
          thoiGianDeXuatKetThuc: slot.thoiGianKetThuc.toISOString(),
          thoiGianTrungBatDau: b.thoiGianBatDau.toISOString(),
          thoiGianTrungKetThuc: b.thoiGianKetThuc.toISOString(),
        });
      }
    }
  }

  return { xungDot, canhBao };
}
