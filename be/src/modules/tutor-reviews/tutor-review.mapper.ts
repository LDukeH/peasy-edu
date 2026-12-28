import type { Prisma } from '@prisma/client';
import type { TutorReviewDto } from './dto/tutor-review.dto.js';

export const TUTOR_REVIEW_SELECT = {
  id: true,
  ma: true,
  lopHocId: true,
  giaSuId: true,
  nguoiGuiTaiKhoanId: true,
  kyThang: true,
  diemChuyenMon: true,
  diemPhuongPhap: true,
  diemDungGio: true,
  diemThaiDo: true,
  nhanXet: true,
  thoiDiemGui: true,
  phanHoi: true,
  thoiDiemPhanHoi: true,
  lopHoc: {
    select: {
      ma: true,
      monHoc: { select: { ten: true } },
    },
  },
  giaSu: {
    select: { hoTen: true },
  },
} satisfies Prisma.DanhGiaGiaSuSelect;

export type TutorReviewRow = Prisma.DanhGiaGiaSuGetPayload<{
  select: typeof TUTOR_REVIEW_SELECT;
}>;

/** Chuyển bản ghi DB thành TutorReviewDto, tính hanSua = thoiDiemGui + hanSuaNgay ngày. */
export function toTutorReviewDto(
  banGhi: TutorReviewRow,
  hanSuaNgay: number,
): TutorReviewDto {
  const hanSua = new Date(
    banGhi.thoiDiemGui.getTime() + hanSuaNgay * 24 * 60 * 60 * 1000,
  );
  return {
    id: banGhi.id,
    ma: banGhi.ma,
    lopHocId: banGhi.lopHocId,
    maLop: banGhi.lopHoc.ma,
    tenMon: banGhi.lopHoc.monHoc.ten,
    giaSuId: banGhi.giaSuId,
    tenGiaSu: banGhi.giaSu.hoTen,
    kyThang: banGhi.kyThang,
    diemChuyenMon: banGhi.diemChuyenMon,
    diemPhuongPhap: banGhi.diemPhuongPhap,
    diemDungGio: banGhi.diemDungGio,
    diemThaiDo: banGhi.diemThaiDo,
    nhanXet: banGhi.nhanXet,
    thoiDiemGui: banGhi.thoiDiemGui.toISOString(),
    hanSua: hanSua.toISOString(),
    phanHoi: banGhi.phanHoi,
    thoiDiemPhanHoi: banGhi.thoiDiemPhanHoi?.toISOString() ?? null,
  };
}
