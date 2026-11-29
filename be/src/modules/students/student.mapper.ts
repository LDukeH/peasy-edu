import type { Prisma } from '@prisma/client';
import type { GioiTinh } from '../../common/enums/gia-su.enum.js';
import type { CapHoc } from '../../common/enums/mon-hoc.enum.js';
import { dateSangNgay } from '../../common/ngay-gio.js';
import type { StudentDetailDto, StudentDto } from './dto/student.dto.js';

export const HOC_VIEN_CHI_TIET_INCLUDE = {
  nguoiThanhToan: { select: { id: true } },
} satisfies Prisma.HocVienInclude;

export type HocVienChiTiet = Prisma.HocVienGetPayload<{
  include: typeof HOC_VIEN_CHI_TIET_INCLUDE;
}>;

export function toStudentDto(hv: {
  id: number;
  ma: string;
  hoTen: string;
  ngaySinh: Date;
  gioiTinh: string | null;
  capHoc: string;
  khoiLop: string;
  phuHuynhId: number | null;
  quanHeVoiNguoiDaiDien: string;
  truong: string | null;
}): StudentDto {
  return {
    id: hv.id,
    ma: hv.ma,
    hoTen: hv.hoTen,
    ngaySinh: dateSangNgay(hv.ngaySinh),
    gioiTinh: (hv.gioiTinh as GioiTinh | null) ?? null,
    capHoc: hv.capHoc as CapHoc,
    khoiLop: hv.khoiLop,
    phuHuynhId: hv.phuHuynhId,
    quanHeVoiNguoiDaiDien: hv.quanHeVoiNguoiDaiDien,
    truong: hv.truong,
  };
}

export function toStudentDetailDto(hv: HocVienChiTiet): StudentDetailDto {
  return {
    ...toStudentDto(hv),
    hocLuc: hv.hocLuc,
    soDienThoai: hv.soDienThoai,
    email: hv.email,
    diaChi: hv.diaChi,
    taiKhoanId: hv.taiKhoanId,
    nguoiThanhToanId: hv.nguoiThanhToan?.id ?? null,
  };
}
