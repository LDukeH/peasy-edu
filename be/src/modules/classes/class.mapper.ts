import { ConflictException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  type KetQuaHocThu,
  type LoaiBuoiHoc,
  type LoaiPhanCong,
  type MaLoiTrungLich,
  type TrangThaiBuoiHoc,
  type TrangThaiGhiDanh,
  type TrangThaiLopHoc,
} from '../../common/enums/lop-hoc.enum.js';
import type { CapHoc } from '../../common/enums/mon-hoc.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import type { HinhThucHoc } from '../../common/enums/yeu-cau.enum.js';
import {
  dangHieuLuc,
  homNayTaiVietNam,
  dateSangNgay,
  timeSangChuoi,
} from '../../common/ngay-gio.js';
import type { ClassSessionSummaryDto } from './dto/class-session-summary.dto.js';
import type {
  ClassDetailDto,
  ClassPayerContactDto,
  ClassSummaryDto,
} from './dto/class.dto.js';
import type { FixedScheduleDto } from './dto/fixed-schedule.dto.js';
import type {
  ScheduleConflictErrorDto,
  ScheduleConflictItemDto,
} from './dto/schedule-conflict.dto.js';

import { laLopDaDong } from './quy-tac-lop-hoc.js';

const NGUOI_THANH_TOAN_SELECT = {
  id: true,
  phuHuynh: {
    select: { id: true, ma: true, hoTen: true, soDienThoai: true },
  },
  hocVien: {
    select: { id: true, ma: true, hoTen: true, soDienThoai: true },
  },
} satisfies Prisma.NguoiThanhToanSelect;

function anhXaPhuHuynh(
  ntt:
    | {
        id: number;
        phuHuynh: {
          id: number;
          ma: string;
          hoTen: string;
          soDienThoai: string;
        } | null;
        hocVien: {
          id: number;
          ma: string;
          hoTen: string;
          soDienThoai: string | null;
        } | null;
      }
    | null
    | undefined,
  vaiTro: VaiTro,
): ClassPayerContactDto | null {
  if (!ntt) return null;
  const anSdt = vaiTro === VaiTro.GIA_SU;
  if (ntt.phuHuynh) {
    return {
      id: ntt.phuHuynh.id,
      ma: ntt.phuHuynh.ma,
      hoTen: ntt.phuHuynh.hoTen,
      soDienThoai: anSdt ? null : ntt.phuHuynh.soDienThoai,
    };
  }
  if (ntt.hocVien) {
    return {
      id: ntt.hocVien.id,
      ma: ntt.hocVien.ma,
      hoTen: ntt.hocVien.hoTen,
      soDienThoai: anSdt ? null : (ntt.hocVien.soDienThoai ?? null),
    };
  }
  return null;
}

export const CLASS_SUMMARY_SELECT = () =>
  ({
    id: true,
    ma: true,
    yeuCauId: true,
    yeuCau: {
      select: { ma: true, nguoiThanhToan: { select: NGUOI_THANH_TOAN_SELECT } },
    },
    monHoc: { select: { id: true, ma: true, ten: true } },
    capHoc: true,
    khoiLop: true,
    hinhThuc: true,
    diaDiem: true,
    urlHocOnline: true,
    soBuoiMoiTuan: true,
    thoiLuongPhut: true,
    ngayBatDau: true,
    trangThai: true,
    phanCong: {
      where: { loai: 'CHINH', ...dangHieuLuc() },
      orderBy: [{ hieuLucTuNgay: 'desc' }, { id: 'desc' }],
      take: 1,
      select: {
        thuLaoMoiBuoi: true,
        giaSu: { select: { id: true, ma: true, hoTen: true } },
      },
    },
    ghiDanh: {
      where: { trangThai: 'DANG_HOC' },
      orderBy: [{ id: 'asc' }],
      select: {
        gia: {
          orderBy: [{ hieuLucTuNgay: 'desc' }, { id: 'desc' }],
          take: 1,
          select: { hocPhiMoiBuoi: true },
        },
      },
    },
  }) satisfies Prisma.LopHocSelect;

export type ClassSummaryRow = Prisma.LopHocGetPayload<{
  select: ReturnType<typeof CLASS_SUMMARY_SELECT>;
}>;

export const CLASS_DETAIL_SELECT = () =>
  ({
    id: true,
    ma: true,
    yeuCauId: true,
    yeuCau: {
      select: { ma: true, nguoiThanhToan: { select: NGUOI_THANH_TOAN_SELECT } },
    },
    monHoc: { select: { id: true, ma: true, ten: true } },
    nhanVienPhuTrach: { select: { id: true, ma: true, hoTen: true } },
    capHoc: true,
    khoiLop: true,
    hinhThuc: true,
    diaDiem: true,
    urlHocOnline: true,
    soBuoiMoiTuan: true,
    thoiLuongPhut: true,
    ngayBatDau: true,
    trangThai: true,
    mucTieu: true,
    soBuoiDuKien: true,
    ngayKetThucDuKien: true,
    lyDoTamDungHoacHuy: true,
    phanCong: {
      where: { loai: 'CHINH', OR: dangHieuLuc().OR },
      orderBy: [{ hieuLucTuNgay: 'asc' }],
      take: 2,
      select: {
        id: true,
        ma: true,
        loai: true,
        hieuLucTuNgay: true,
        hieuLucDenNgay: true,
        thuLaoMoiBuoi: true,
        giaSu: {
          select: { id: true, ma: true, hoTen: true, soDienThoai: true },
        },
      },
    },
    ghiDanh: {
      orderBy: [{ id: 'asc' }],
      select: {
        id: true,
        ma: true,
        nguoiThanhToanId: true,
        hieuLucTuNgay: true,
        hieuLucDenNgay: true,
        trangThai: true,
        hocVien: {
          select: {
            id: true,
            ma: true,
            hoTen: true,
            capHoc: true,
            khoiLop: true,
          },
        },
        gia: {
          orderBy: [{ hieuLucTuNgay: 'desc' }, { id: 'desc' }],
          take: 1,
          select: { hocPhiMoiBuoi: true },
        },
      },
    },
    lichHocCoDinh: {
      where: { hieuLucDenNgay: null },
      orderBy: [{ thu: 'asc' }, { gioBatDau: 'asc' }],
      select: {
        id: true,
        ma: true,
        thu: true,
        gioBatDau: true,
        gioKetThuc: true,
        hieuLucTuNgay: true,
        hieuLucDenNgay: true,
      },
    },
    buoiHoc: {
      where: { loai: 'HOC_THU' },
      orderBy: [{ id: 'desc' }],
      take: 1,
      select: {
        id: true,
        ma: true,
        thoiGianBatDau: true,
        thoiGianKetThuc: true,
        loai: true,
        trangThai: true,
        ketQuaHocThu: true,
      },
    },
  }) satisfies Prisma.LopHocSelect;

export type ClassDetailRow = Prisma.LopHocGetPayload<{
  select: ReturnType<typeof CLASS_DETAIL_SELECT>;
}>;

/** Dựng ConflictException chuẩn 409 ScheduleConflictErrorDto cho S05. */
export function taoLoiTrungLich(
  code: MaLoiTrungLich,
  message: string,
  chiTietTrung: ScheduleConflictItemDto[] = [],
): ConflictException {
  const payload: ScheduleConflictErrorDto = {
    statusCode: 409,
    message,
    error: 'Conflict',
    code,
    chiTietTrung,
  };
  return new ConflictException(payload);
}

export function anhXaLichCoDinh(row: {
  id: number;
  ma: string;
  thu: number;
  gioBatDau: Date;
  gioKetThuc: Date;
  hieuLucTuNgay: Date;
  hieuLucDenNgay: Date | null;
}): FixedScheduleDto {
  return {
    id: row.id,
    ma: row.ma,
    thu: row.thu,
    gioBatDau: timeSangChuoi(row.gioBatDau),
    gioKetThuc: timeSangChuoi(row.gioKetThuc),
    hieuLucTuNgay: dateSangNgay(row.hieuLucTuNgay),
    hieuLucDenNgay: row.hieuLucDenNgay
      ? dateSangNgay(row.hieuLucDenNgay)
      : null,
  };
}

export function anhXaTomTatBuoiHoc(row: {
  id: number;
  ma: string;
  thoiGianBatDau: Date;
  thoiGianKetThuc: Date;
  loai: string;
  trangThai: string;
  ketQuaHocThu: string | null;
}): ClassSessionSummaryDto {
  return {
    id: row.id,
    ma: row.ma,
    thoiGianBatDau: row.thoiGianBatDau.toISOString(),
    thoiGianKetThuc: row.thoiGianKetThuc.toISOString(),
    loai: row.loai as LoaiBuoiHoc,
    trangThai: row.trangThai as TrangThaiBuoiHoc,
    ketQuaHocThu: (row.ketQuaHocThu as KetQuaHocThu | null) ?? null,
  };
}

export function anhXaTomTatLop(
  row: ClassSummaryRow,
  vaiTro: VaiTro,
): ClassSummaryDto {
  const pc = laLopDaDong(row.trangThai) ? null : (row.phanCong[0] ?? null);
  const anHocPhi = vaiTro === VaiTro.GIA_SU;
  const anThuLao = vaiTro === VaiTro.PHU_HUYNH;
  const hocPhiGoc = row.ghiDanh[0]?.gia[0]?.hocPhiMoiBuoi ?? null;
  const thuLaoGoc = pc?.thuLaoMoiBuoi ?? null;

  return {
    id: row.id,
    ma: row.ma,
    yeuCauId: row.yeuCauId,
    maYeuCau: row.yeuCau.ma,
    monHoc: row.monHoc,
    capHoc: row.capHoc as CapHoc,
    khoiLop: row.khoiLop,
    hinhThuc: row.hinhThuc as HinhThucHoc,
    diaDiem: row.diaDiem,
    urlHocOnline: row.urlHocOnline,
    soBuoiMoiTuan: row.soBuoiMoiTuan,
    thoiLuongPhut: row.thoiLuongPhut,
    ngayBatDau: dateSangNgay(row.ngayBatDau),
    trangThai: row.trangThai as TrangThaiLopHoc,
    giaSuHienTai: pc ? pc.giaSu : null,
    phuHuynh: anhXaPhuHuynh(row.yeuCau.nguoiThanhToan, vaiTro),
    soHocVienDangHoc: row.ghiDanh.length,
    hocPhiMoiBuoi: anHocPhi ? null : hocPhiGoc,
    thuLaoMoiBuoi: anThuLao ? null : thuLaoGoc,
  };
}

export function anhXaChiTietLop(
  row: ClassDetailRow,
  vaiTro: VaiTro,
): ClassDetailDto {
  const daDong = laLopDaDong(row.trangThai);
  const phanCong = daDong ? [] : row.phanCong;
  const ngay = homNayTaiVietNam();
  const pc = phanCong.find(
    (p) =>
      dateSangNgay(p.hieuLucTuNgay) <= ngay &&
      (!p.hieuLucDenNgay || ngay < dateSangNgay(p.hieuLucDenNgay)),
  );
  const sapToi = phanCong.find((p) => dateSangNgay(p.hieuLucTuNgay) > ngay);
  const buoiThu = row.buoiHoc[0] ?? null;
  const anHocPhi = vaiTro === VaiTro.GIA_SU;
  const anThuLao = vaiTro === VaiTro.PHU_HUYNH;

  return {
    id: row.id,
    ma: row.ma,
    yeuCauId: row.yeuCauId,
    maYeuCau: row.yeuCau.ma,
    monHoc: row.monHoc,
    nhanVienPhuTrach: row.nhanVienPhuTrach,
    phuHuynh: anhXaPhuHuynh(row.yeuCau.nguoiThanhToan, vaiTro),
    capHoc: row.capHoc as CapHoc,
    khoiLop: row.khoiLop,
    hinhThuc: row.hinhThuc as HinhThucHoc,
    diaDiem: row.diaDiem,
    urlHocOnline: row.urlHocOnline,
    soBuoiMoiTuan: row.soBuoiMoiTuan,
    thoiLuongPhut: row.thoiLuongPhut,
    ngayBatDau: dateSangNgay(row.ngayBatDau),
    trangThai: row.trangThai as TrangThaiLopHoc,
    mucTieu: row.mucTieu,
    soBuoiDuKien: row.soBuoiDuKien,
    ngayKetThucDuKien: row.ngayKetThucDuKien
      ? dateSangNgay(row.ngayKetThucDuKien)
      : null,
    lyDoTamDungHoacHuy: row.lyDoTamDungHoacHuy,
    phanCongSapToi:
      sapToi && (vaiTro === VaiTro.DIEU_PHOI || vaiTro === VaiTro.QUAN_LY)
        ? {
            ...sapToi,
            loai: sapToi.loai as LoaiPhanCong,
            hieuLucTuNgay: dateSangNgay(sapToi.hieuLucTuNgay),
            hieuLucDenNgay: sapToi.hieuLucDenNgay
              ? dateSangNgay(sapToi.hieuLucDenNgay)
              : null,
          }
        : null,
    phanCongHienTai: pc
      ? {
          id: pc.id,
          ma: pc.ma,
          giaSu: pc.giaSu,
          loai: pc.loai as LoaiPhanCong,
          hieuLucTuNgay: dateSangNgay(pc.hieuLucTuNgay),
          hieuLucDenNgay: pc.hieuLucDenNgay
            ? dateSangNgay(pc.hieuLucDenNgay)
            : null,
          thuLaoMoiBuoi: anThuLao ? null : pc.thuLaoMoiBuoi,
        }
      : null,
    ghiDanh: row.ghiDanh.map((gd) => ({
      id: gd.id,
      ma: gd.ma,
      hocVien: {
        id: gd.hocVien.id,
        ma: gd.hocVien.ma,
        hoTen: gd.hocVien.hoTen,
        capHoc: gd.hocVien.capHoc as CapHoc,
        khoiLop: gd.hocVien.khoiLop,
      },
      nguoiThanhToanId: gd.nguoiThanhToanId,
      hieuLucTuNgay: dateSangNgay(gd.hieuLucTuNgay),
      hieuLucDenNgay: gd.hieuLucDenNgay
        ? dateSangNgay(gd.hieuLucDenNgay)
        : null,
      trangThai: gd.trangThai as TrangThaiGhiDanh,
      hocPhiMoiBuoi: anHocPhi ? null : (gd.gia[0]?.hocPhiMoiBuoi ?? null),
    })),
    lichCoDinhHienTai: daDong ? [] : row.lichHocCoDinh.map(anhXaLichCoDinh),
    buoiHocThu: buoiThu ? anhXaTomTatBuoiHoc(buoiThu) : null,
    tamDung: null,
    phanHoiHocThuPhuHuynh: null,
  };
}
