import type { Prisma } from '@prisma/client';
import {
  PhanHoiDeXuatGiaSu,
  PhanHoiDeXuatPhuHuynh,
} from '../../common/enums/de-xuat.enum.js';
import type { GioiTinh } from '../../common/enums/gia-su.enum.js';
import type { CapHoc } from '../../common/enums/mon-hoc.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import {
  HinhThucHoc,
  type TrangThaiYeuCau,
} from '../../common/enums/yeu-cau.enum.js';
import { dateSangNgay } from '../../common/ngay-gio.js';
import type {
  ProposalBatchDto,
  ProposalDto,
  RequestProposalsDto,
} from './dto/proposal.dto.js';
import type {
  LienHePhuHuynhDto,
  TutorInvitationDto,
} from './dto/tutor-invitation.dto.js';
import { docKhungGio, khuVucKhop } from './quy-tac-ghep.js';

/** Không đọc CCCD, địa chỉ, ngân hàng; SĐT/email chỉ ra DTO khi gia sư đã NHAN. */
export const DE_XUAT_INCLUDE = {
  giaSu: {
    select: {
      id: true,
      ma: true,
      hoTen: true,
      gioiTinh: true,
      anhChanDung: true,
      trinhDo: true,
      truongDaoTao: true,
      chuyenNganh: true,
      kinhNghiem: true,
      gioiThieu: true,
      soDienThoai: true,
      email: true,
    },
  },
} satisfies Prisma.DeXuatGiaSuInclude;

export type DeXuatKemGiaSu = Prisma.DeXuatGiaSuGetPayload<{
  include: typeof DE_XUAT_INCLUDE;
}>;

export const LOI_MOI_SELECT = {
  id: true,
  ma: true,
  dot: true,
  hanPhanHoi: true,
  phanHoiGiaSu: true,
  lyDoGiaSu: true,
  giaSu: { select: { khuVucNhanDay: true } },
  yeuCau: {
    select: {
      ma: true,
      monHocId: true,
      capHoc: true,
      khoiLop: true,
      mucTieu: true,
      hinhThuc: true,
      diaChi: true,
      soBuoiMoiTuan: true,
      thoiLuongPhut: true,
      khungGioMongMuon: true,
      ngayMuonBatDau: true,
      hocLucHienTai: true,
      tieuChiGiaSu: true,
      monHoc: { select: { ten: true } },
      _count: { select: { hocVien: true } },
      nguoiThanhToan: {
        select: {
          phuHuynh: { select: { hoTen: true, soDienThoai: true } },
          hocVien: { select: { hoTen: true, soDienThoai: true } },
        },
      },
    },
  },
} satisfies Prisma.DeXuatGiaSuSelect;

export type LoiMoi = Prisma.DeXuatGiaSuGetPayload<{
  select: typeof LOI_MOI_SELECT;
}>;

function toProposalDto(
  deXuat: DeXuatKemGiaSu,
  anhTheoPath: ReadonlyMap<string, string | null>,
  anNoiBo: boolean,
): ProposalDto {
  const { giaSu } = deXuat;
  const phChon = deXuat.phanHoiPhuHuynh === PhanHoiDeXuatPhuHuynh.CHON;
  const gsNhan = deXuat.phanHoiGiaSu === PhanHoiDeXuatGiaSu.NHAN;
  return {
    id: deXuat.id,
    ma: deXuat.ma,
    yeuCauId: deXuat.yeuCauId,
    dot: deXuat.dot,
    thuTu: deXuat.thuTu,
    diemPhuHop: anNoiBo ? null : deXuat.diemPhuHop.toNumber(),
    giaSu: {
      id: giaSu.id,
      ma: giaSu.ma,
      hoTen: giaSu.hoTen,
      gioiTinh: giaSu.gioiTinh as GioiTinh,
      anhChanDungUrl: anhTheoPath.get(giaSu.anhChanDung) ?? null,
      trinhDo: giaSu.trinhDo,
      truongDaoTao: giaSu.truongDaoTao,
      chuyenNganh: giaSu.chuyenNganh,
      kinhNghiem: giaSu.kinhNghiem,
      gioiThieu: giaSu.gioiThieu,
    },
    phanHoiPhuHuynh: deXuat.phanHoiPhuHuynh as PhanHoiDeXuatPhuHuynh,
    lyDoPhuHuynh: deXuat.lyDoPhuHuynh,
    phanHoiGiaSu: deXuat.phanHoiGiaSu as PhanHoiDeXuatGiaSu,
    lyDoGiaSu: anNoiBo ? null : deXuat.lyDoGiaSu,
    hanPhanHoiGiaSu: phChon ? deXuat.hanPhanHoi : null,
    lienHeGiaSu: gsNhan
      ? { soDienThoai: giaSu.soDienThoai, email: giaSu.email }
      : null,
  };
}

export function toRequestProposalsDto(
  yeuCau: { id: number; ma: string; trangThai: string },
  deXuat: readonly DeXuatKemGiaSu[],
  anhTheoPath: ReadonlyMap<string, string | null>,
  vaiTro?: VaiTro,
): RequestProposalsDto {
  const anNoiBo = vaiTro === VaiTro.PHU_HUYNH;
  const daSap = [...deXuat].sort((a, b) => b.dot - a.dot || a.thuTu - b.thuTu);
  const dotDeXuat: ProposalBatchDto[] = [];
  for (const dx of daSap) {
    let dot = dotDeXuat.at(-1);
    if (dot?.dot !== dx.dot) {
      dot = { dot: dx.dot, thoiDiemGui: dx.thoiDiemGui, deXuat: [] };
      dotDeXuat.push(dot);
    }
    dot.deXuat.push(toProposalDto(dx, anhTheoPath, anNoiBo));
  }
  return {
    yeuCauId: yeuCau.id,
    maYeuCau: yeuCau.ma,
    trangThaiYeuCau: yeuCau.trangThai as TrangThaiYeuCau,
    dotDeXuat,
  };
}

function toLienHePhuHuynh(yeuCau: LoiMoi['yeuCau']): LienHePhuHuynhDto {
  const { phuHuynh, hocVien } = yeuCau.nguoiThanhToan;
  return {
    hoTen: phuHuynh?.hoTen ?? hocVien?.hoTen ?? '',
    soDienThoai: phuHuynh?.soDienThoai ?? hocVien?.soDienThoai ?? null,
    diaChiHoc: yeuCau.hinhThuc === HinhThucHoc.TAI_NHA ? yeuCau.diaChi : null,
  };
}

export function toTutorInvitationDto(loiMoi: LoiMoi): TutorInvitationDto {
  const { yeuCau } = loiMoi;
  const taiNha = yeuCau.hinhThuc === HinhThucHoc.TAI_NHA;
  return {
    id: loiMoi.id,
    ma: loiMoi.ma,
    dot: loiMoi.dot,
    hanPhanHoi: loiMoi.hanPhanHoi,
    phanHoiGiaSu: loiMoi.phanHoiGiaSu as PhanHoiDeXuatGiaSu,
    lyDoGiaSu: loiMoi.lyDoGiaSu,
    yeuCau: {
      ma: yeuCau.ma,
      monHocId: yeuCau.monHocId,
      tenMonHoc: yeuCau.monHoc.ten,
      capHoc: yeuCau.capHoc as CapHoc,
      khoiLop: yeuCau.khoiLop,
      mucTieu: yeuCau.mucTieu,
      hinhThuc: yeuCau.hinhThuc as HinhThucHoc,
      khuVucHoc: taiNha
        ? khuVucKhop(yeuCau.diaChi, loiMoi.giaSu.khuVucNhanDay)
        : null,
      soBuoiMoiTuan: yeuCau.soBuoiMoiTuan,
      thoiLuongPhut: yeuCau.thoiLuongPhut,
      khungGioMongMuon: docKhungGio(yeuCau.khungGioMongMuon),
      ngayMuonBatDau: yeuCau.ngayMuonBatDau
        ? dateSangNgay(yeuCau.ngayMuonBatDau)
        : null,
      hocLucHienTai: yeuCau.hocLucHienTai,
      tieuChiGiaSu: yeuCau.tieuChiGiaSu,
      soHocVien: yeuCau._count.hocVien,
    },
    lienHePhuHuynh:
      loiMoi.phanHoiGiaSu === PhanHoiDeXuatGiaSu.NHAN
        ? toLienHePhuHuynh(yeuCau)
        : null,
  };
}
