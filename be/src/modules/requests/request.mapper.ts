import type { Prisma } from '@prisma/client';
import type { CapHoc } from '../../common/enums/mon-hoc.enum.js';
import type {
  HinhThucHoc,
  TrangThaiYeuCau,
} from '../../common/enums/yeu-cau.enum.js';
import { dateSangNgay } from '../../common/ngay-gio.js';
import type { KhungGioMongMuonDto } from './dto/khung-gio-mong-muon.dto.js';
import type { RequestDetailDto, RequestDto } from './dto/request.dto.js';

export const YEU_CAU_CHI_TIET_INCLUDE = {
  hocVien: {
    select: {
      hocVienId: true,
      hocVien: { select: { capHoc: true, hoTen: true } },
    },
    orderBy: { hocVienId: 'asc' },
  },
  nguoiThanhToan: {
    select: {
      phuHuynh: { select: { hoTen: true, soDienThoai: true } },
      hocVien: { select: { hoTen: true, soDienThoai: true } },
    },
  },
  nhanVienPhuTrach: {
    select: { hoTen: true },
  },
} satisfies Prisma.YeuCauInclude;

export type YeuCauChiTiet = Prisma.YeuCauGetPayload<{
  include: typeof YEU_CAU_CHI_TIET_INCLUDE;
}>;

export function toRequestDto(yc: YeuCauChiTiet): RequestDto {
  const ph = yc.nguoiThanhToan?.phuHuynh;
  const hvDaiDien = yc.nguoiThanhToan?.hocVien;
  return {
    id: yc.id,
    ma: yc.ma,
    nguoiThanhToanId: yc.nguoiThanhToanId,
    nguoiThanhToanTen: ph?.hoTen ?? hvDaiDien?.hoTen ?? null,
    nguoiThanhToanSdt: ph?.soDienThoai ?? hvDaiDien?.soDienThoai ?? null,
    hocVienIds: yc.hocVien.map((hv) => hv.hocVienId),
    hocVienTenList: yc.hocVien.map((hv) => hv.hocVien.hoTen),
    monHocId: yc.monHocId,
    nhanVienPhuTrachId: yc.nhanVienPhuTrachId,
    nhanVienPhuTrachTen: yc.nhanVienPhuTrach?.hoTen ?? null,
    capHoc: yc.capHoc as CapHoc,
    khoiLop: yc.khoiLop,
    mucTieu: yc.mucTieu,
    hinhThuc: yc.hinhThuc as HinhThucHoc,
    diaChi: yc.diaChi,
    soBuoiMoiTuan: yc.soBuoiMoiTuan,
    thoiLuongPhut: yc.thoiLuongPhut,
    khungGioMongMuon:
      (yc.khungGioMongMuon as unknown as KhungGioMongMuonDto[]) ?? [],
    nganSachMoiBuoi: yc.nganSachMoiBuoi,
    ngayMuonBatDau: yc.ngayMuonBatDau ? dateSangNgay(yc.ngayMuonBatDau) : null,
    trangThai: yc.trangThai as TrangThaiYeuCau,
    ngayTiepNhan: yc.ngayTiepNhan,
  };
}

export function toRequestDetailDto(yc: YeuCauChiTiet): RequestDetailDto {
  return {
    ...toRequestDto(yc),
    kenhTiepNhan: yc.kenhTiepNhan,
    hocLucHienTai: yc.hocLucHienTai,
    tieuChiGiaSu: yc.tieuChiGiaSu,
    lyDoHuy: yc.lyDoHuy,
  };
}
