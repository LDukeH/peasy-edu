import type { Prisma } from '@prisma/client';
import type { ParentDetailDto, ParentDto } from './dto/parent.dto.js';

export const PHU_HUYNH_CHI_TIET_INCLUDE = {
  nguoiThanhToan: { select: { id: true } },
} satisfies Prisma.PhuHuynhInclude;

export type PhuHuynhChiTiet = Prisma.PhuHuynhGetPayload<{
  include: typeof PHU_HUYNH_CHI_TIET_INCLUDE;
}>;

export function toParentDto(ph: {
  id: number;
  ma: string;
  hoTen: string;
  soDienThoai: string;
  email: string | null;
  zalo: string | null;
  diaChi: string | null;
  ngayTao: Date;
}): ParentDto {
  return {
    id: ph.id,
    ma: ph.ma,
    hoTen: ph.hoTen,
    soDienThoai: ph.soDienThoai,
    email: ph.email,
    zalo: ph.zalo,
    diaChi: ph.diaChi,
    ngayTao: ph.ngayTao,
  };
}

export function toParentDetailDto(ph: PhuHuynhChiTiet): ParentDetailDto {
  return {
    ...toParentDto(ph),
    kenhTiepNhan: ph.kenhTiepNhan,
    dongYXuLyDuLieu: ph.dongYXuLyDuLieu,
    thoiDiemGhiNhanDongY: ph.thoiDiemGhiNhanDongY,
    nguoiTaoId: ph.nguoiTaoId,
    taiKhoanId: ph.taiKhoanId,
    nguoiThanhToanId: ph.nguoiThanhToan?.id ?? null,
  };
}
