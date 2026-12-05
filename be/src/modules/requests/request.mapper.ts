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
      hocVien: { select: { capHoc: true } },
    },
    orderBy: { hocVienId: 'asc' },
  },
} satisfies Prisma.YeuCauInclude;

export type YeuCauChiTiet = Prisma.YeuCauGetPayload<{
  include: typeof YEU_CAU_CHI_TIET_INCLUDE;
}>;

export function toRequestDto(yc: {
  id: number;
  ma: string;
  nguoiThanhToanId: number;
  monHocId: number;
  nhanVienPhuTrachId: number | null;
  capHoc: string;
  khoiLop: string;
  mucTieu: string;
  hinhThuc: string;
  trangThai: string;
  ngayTiepNhan: Date;
}): RequestDto {
  return {
    id: yc.id,
    ma: yc.ma,
    nguoiThanhToanId: yc.nguoiThanhToanId,
    monHocId: yc.monHocId,
    nhanVienPhuTrachId: yc.nhanVienPhuTrachId,
    capHoc: yc.capHoc as CapHoc,
    khoiLop: yc.khoiLop,
    mucTieu: yc.mucTieu,
    hinhThuc: yc.hinhThuc as HinhThucHoc,
    trangThai: yc.trangThai as TrangThaiYeuCau,
    ngayTiepNhan: yc.ngayTiepNhan,
  };
}

export function toRequestDetailDto(yc: YeuCauChiTiet): RequestDetailDto {
  return {
    ...toRequestDto(yc),
    hocVienIds: yc.hocVien.map((hv) => hv.hocVienId),
    kenhTiepNhan: yc.kenhTiepNhan,
    diaChi: yc.diaChi,
    soBuoiMoiTuan: yc.soBuoiMoiTuan,
    thoiLuongPhut: yc.thoiLuongPhut,
    khungGioMongMuon: (yc.khungGioMongMuon as unknown as KhungGioMongMuonDto[]) ?? [],
    hocLucHienTai: yc.hocLucHienTai,
    tieuChiGiaSu: yc.tieuChiGiaSu,
    lyDoHuy: yc.lyDoHuy,
    nganSachMoiBuoi: yc.nganSachMoiBuoi,
    ngayMuonBatDau: yc.ngayMuonBatDau ? dateSangNgay(yc.ngayMuonBatDau) : null,
  };
}
