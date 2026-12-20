import type { Prisma } from '@prisma/client';
import type { GioiTinh, HinhThucDay } from '../../common/enums/gia-su.enum.js';
import type { CapHoc } from '../../common/enums/mon-hoc.enum.js';
import type { HinhThucHoc } from '../../common/enums/yeu-cau.enum.js';
import { sapXepLichRanh } from '../tutors/quy-tac-gia-su.js';
import { toLichRanhDto } from '../tutors/tutor.mapper.js';
import { MIEN_TRU_TRACH_NHIEM_KET_NOI } from './direct-connections.constants.js';
import {
  LoaiNguoiGuiKetNoi,
  TrangThaiLoiMoiKetNoi,
} from './dto/direct-connection.enum.js';
import type {
  DirectConnectionSenderItemDto,
  DirectConnectionTutorItemDto,
} from './dto/direct-connection.dto.js';
import type {
  DirectTutorDetailDto,
  DirectTutorSummaryDto,
} from './dto/direct-tutor.dto.js';

/**
 * Whitelist select tường minh cho danh sách Gia sư tự kết nối.
 * TUYỆT ĐỐI KHÔNG chọn soDienThoai, email, zalo, cccd*, taiKhoanNganHang*,
 * diaChi, ngaySinh, hoSoNangLuc[].tep, soLopToiDa, nguoiDuyetId, dongYXuLyDuLieu.
 */
export const DIRECT_TUTOR_SUMMARY_SELECT = {
  id: true,
  ma: true,
  hoTen: true,
  gioiTinh: true,
  anhChanDung: true,
  trinhDo: true,
  truongDaoTao: true,
  chuyenNganh: true,
  hinhThucDay: true,
  khuVucNhanDay: true,
  thuLaoMongMuon: true,
  kinhNghiem: true,
  monDay: {
    where: { monHoc: { dangSuDung: true } },
    select: {
      id: true,
      monHocId: true,
      capLop: true,
      monHoc: { select: { ma: true, ten: true } },
    },
    orderBy: { monHoc: { ma: 'asc' } },
  },
  hoSoNangLuc: {
    where: { trangThai: 'DA_XAC_MINH' },
    select: { id: true },
  },
} satisfies Prisma.GiaSuSelect;

/** Whitelist select tường minh cho chi tiết Gia sư tự kết nối (không có PII hay tệp giấy tờ). */
export const DIRECT_TUTOR_DETAIL_SELECT = {
  ...DIRECT_TUTOR_SUMMARY_SELECT,
  nienKhoa: true,
  donViCongTac: true,
  laGiaoVienCongLap: true,
  gioiThieu: true,
  lichRanh: {
    select: {
      id: true,
      thu: true,
      gioBatDau: true,
      gioKetThuc: true,
    },
  },
} satisfies Prisma.GiaSuSelect;

const LOI_MOI_BASE_SELECT = {
  id: true,
  ma: true,
  trangThai: true,
  capLop: true,
  hinhThuc: true,
  khungGioMongMuon: true,
  loiNhan: true,
  thoiDiemGui: true,
  hanPhanHoi: true,
  thoiDiemPhanHoi: true,
  thoiDiemMoKhoa: true,
  lyDoTuChoi: true,
  phiMoKhoa: true,
  monHoc: {
    select: { id: true, ma: true, ten: true },
  },
} satisfies Prisma.LoiMoiKetNoiSelect;

/**
 * Whitelist select cho phía Người gửi (`GET /sent`, `POST`, `PATCH /cancel`).
 * `soDienThoai`, `zalo`, `email` của Gia sư chỉ được đưa vào DTO khi `trangThai === 'DONG_Y'`.
 */
export const DIRECT_CONNECTION_SENDER_ITEM_SELECT = {
  ...LOI_MOI_BASE_SELECT,
  giaSu: {
    select: {
      id: true,
      ma: true,
      hoTen: true,
      anhChanDung: true,
      trinhDo: true,
      truongDaoTao: true,
      soDienThoai: true,
      zalo: true,
      email: true,
      hoSoNangLuc: {
        where: { trangThai: 'DA_XAC_MINH' },
        select: { id: true },
      },
    },
  },
} satisfies Prisma.LoiMoiKetNoiSelect;

/**
 * Whitelist select cho phía Gia sư (`GET /received`, `PATCH /respond`).
 * `soDienThoai`, `zalo`, `email` của Người gửi chỉ được đưa vào DTO khi `trangThai === 'DONG_Y'`.
 */
export const DIRECT_CONNECTION_TUTOR_ITEM_SELECT = {
  ...LOI_MOI_BASE_SELECT,
  loaiNguoiGui: true,
  phuHuynh: {
    select: {
      hoTen: true,
      soDienThoai: true,
      zalo: true,
      email: true,
    },
  },
  hocVien: {
    select: {
      hoTen: true,
      soDienThoai: true,
      zalo: true,
      email: true,
    },
  },
} satisfies Prisma.LoiMoiKetNoiSelect;

export type DirectTutorSummaryRow = Prisma.GiaSuGetPayload<{
  select: typeof DIRECT_TUTOR_SUMMARY_SELECT;
}>;

export type DirectTutorDetailRow = Prisma.GiaSuGetPayload<{
  select: typeof DIRECT_TUTOR_DETAIL_SELECT;
}>;

export type DirectConnectionSenderItemRow = Prisma.LoiMoiKetNoiGetPayload<{
  select: typeof DIRECT_CONNECTION_SENDER_ITEM_SELECT;
}>;

export type DirectConnectionTutorItemRow = Prisma.LoiMoiKetNoiGetPayload<{
  select: typeof DIRECT_CONNECTION_TUTOR_ITEM_SELECT;
}>;

export function toDirectTutorSummaryDto(
  row: DirectTutorSummaryRow,
  trangThaiLoiMoiHienTai: TrangThaiLoiMoiKetNoi | null,
): DirectTutorSummaryDto {
  const soHoSoDaXacMinh = row.hoSoNangLuc.length;
  return {
    id: row.id,
    ma: row.ma,
    hoTen: row.hoTen,
    gioiTinh: row.gioiTinh as GioiTinh,
    anhChanDung: row.anhChanDung,
    trinhDo: row.trinhDo,
    truongDaoTao: row.truongDaoTao,
    chuyenNganh: row.chuyenNganh,
    hinhThucDay: row.hinhThucDay as HinhThucDay,
    khuVucNhanDay: row.khuVucNhanDay,
    thuLaoMongMuon: row.thuLaoMongMuon,
    kinhNghiem: row.kinhNghiem,
    monDay: row.monDay.map((md) => ({
      id: md.id,
      monHocId: md.monHocId,
      maMon: md.monHoc.ma,
      tenMon: md.monHoc.ten,
      capHoc: md.capLop as CapHoc[],
    })),
    daXacMinhHoSo: soHoSoDaXacMinh > 0,
    soHoSoDaXacMinh,
    trangThaiLoiMoiHienTai,
  };
}

export function toDirectTutorDetailDto(
  row: DirectTutorDetailRow,
  trangThaiLoiMoiHienTai: TrangThaiLoiMoiKetNoi | null,
  loiMoiDangChoId: number | null,
): DirectTutorDetailDto {
  return Object.assign(toDirectTutorSummaryDto(row, trangThaiLoiMoiHienTai), {
    nienKhoa: row.nienKhoa,
    donViCongTac: row.donViCongTac,
    laGiaoVienCongLap: row.laGiaoVienCongLap,
    gioiThieu: row.gioiThieu,
    lichRanh: sapXepLichRanh(row.lichRanh.map(toLichRanhDto)),
    loiMoiDangChoId,
  });
}

export function toDirectConnectionSenderItemDto(
  row: DirectConnectionSenderItemRow,
): DirectConnectionSenderItemDto {
  const daMoKhoa = row.trangThai === TrangThaiLoiMoiKetNoi.DONG_Y;
  return {
    id: row.id,
    ma: row.ma,
    trangThai: row.trangThai as TrangThaiLoiMoiKetNoi,
    capLop: row.capLop,
    hinhThuc: row.hinhThuc as HinhThucHoc,
    khungGioMongMuon: row.khungGioMongMuon,
    loiNhan: row.loiNhan,
    thoiDiemGui: row.thoiDiemGui,
    hanPhanHoi: row.hanPhanHoi,
    thoiDiemPhanHoi: row.thoiDiemPhanHoi,
    thoiDiemMoKhoa: row.thoiDiemMoKhoa,
    lyDoTuChoi: row.lyDoTuChoi,
    phiMoKhoa: row.phiMoKhoa,
    monHoc: {
      id: row.monHoc.id,
      ma: row.monHoc.ma,
      ten: row.monHoc.ten,
    },
    giaSu: {
      id: row.giaSu.id,
      ma: row.giaSu.ma,
      hoTen: row.giaSu.hoTen,
      anhChanDung: row.giaSu.anhChanDung,
      trinhDo: row.giaSu.trinhDo,
      truongDaoTao: row.giaSu.truongDaoTao,
      daXacMinhHoSo: row.giaSu.hoSoNangLuc.length > 0,
    },
    lienHeGiaSu: daMoKhoa
      ? {
          hoTen: row.giaSu.hoTen,
          soDienThoai: row.giaSu.soDienThoai,
          zalo: row.giaSu.zalo,
          email: row.giaSu.email,
        }
      : null,
    mienTruTrachNhiem: daMoKhoa ? MIEN_TRU_TRACH_NHIEM_KET_NOI : null,
  };
}

export function toDirectConnectionTutorItemDto(
  row: DirectConnectionTutorItemRow,
): DirectConnectionTutorItemDto {
  const daMoKhoa = row.trangThai === TrangThaiLoiMoiKetNoi.DONG_Y;
  const loaiNguoiGui = row.loaiNguoiGui as LoaiNguoiGuiKetNoi;
  const hoSo =
    loaiNguoiGui === LoaiNguoiGuiKetNoi.PHU_HUYNH ? row.phuHuynh : row.hocVien;
  const hoTen = hoSo?.hoTen ?? '';

  return {
    id: row.id,
    ma: row.ma,
    trangThai: row.trangThai as TrangThaiLoiMoiKetNoi,
    capLop: row.capLop,
    hinhThuc: row.hinhThuc as HinhThucHoc,
    khungGioMongMuon: row.khungGioMongMuon,
    loiNhan: row.loiNhan,
    thoiDiemGui: row.thoiDiemGui,
    hanPhanHoi: row.hanPhanHoi,
    thoiDiemPhanHoi: row.thoiDiemPhanHoi,
    thoiDiemMoKhoa: row.thoiDiemMoKhoa,
    lyDoTuChoi: row.lyDoTuChoi,
    phiMoKhoa: row.phiMoKhoa,
    monHoc: {
      id: row.monHoc.id,
      ma: row.monHoc.ma,
      ten: row.monHoc.ten,
    },
    nguoiGui: {
      loaiNguoiGui,
      hoTen,
    },
    lienHeNguoiGui: daMoKhoa
      ? {
          loaiNguoiGui,
          hoTen,
          soDienThoai: hoSo?.soDienThoai ?? null,
          zalo: hoSo?.zalo ?? null,
          email: hoSo?.email ?? null,
        }
      : null,
    mienTruTrachNhiem: daMoKhoa ? MIEN_TRU_TRACH_NHIEM_KET_NOI : null,
  };
}
