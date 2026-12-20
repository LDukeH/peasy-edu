import type { Prisma } from '@prisma/client';

export const MIEN_TRU_TRACH_NHIEM_KET_NOI =
  'Thông tin liên hệ được mở khóa để hai bên tự trao đổi. Việc học ngoài hệ thống (học phí, lịch học, chất lượng giảng dạy) do hai bên tự thỏa thuận và tự chịu trách nhiệm; Trung tâm không quản lý và không chịu trách nhiệm.';

export const GIOI_HAN_LOI_MOI_DANG_CHO = 5;
export const HAN_PHAN_HOI_KET_NOI_GIO = 48;
export const HAN_PHAN_HOI_KET_NOI_MS = HAN_PHAN_HOI_KET_NOI_GIO * 60 * 60 * 1000;

export const LOAI_DOI_TUONG_LOI_MOI_KET_NOI = 'LoiMoiKetNoi';

export const HanhDongKetNoiTrucTiep = {
  TAO: 'TAO',
  DONG_Y: 'DONG_Y',
  TU_CHOI: 'TU_CHOI',
  DA_HUY: 'DA_HUY',
} as const;

export interface LoiMoiKetNoiDbClient {
  loiMoiKetNoi: {
    updateMany: (
      args: Prisma.LoiMoiKetNoiUpdateManyArgs,
    ) => Promise<{ count: number }>;
  };
}

/**
 * Lazy-expire lời mời kết nối trực tiếp quá hạn 48 giờ (`DA_GUI` → `HET_HAN`).
 * BẮT BUỘC gọi trước khi đọc và NGOÀI, TRƯỚC `$transaction` ở các thao tác ghi
 * để lỗi 409 trong transaction không rollback bước chuyển `HET_HAN`.
 */
export async function capNhatLoiMoiKetNoiHetHan(
  db: LoiMoiKetNoiDbClient,
  filter: Prisma.LoiMoiKetNoiWhereInput = {},
  bayGio: Date = new Date(),
): Promise<number> {
  const { count } = await db.loiMoiKetNoi.updateMany({
    where: {
      ...filter,
      trangThai: 'DA_GUI',
      hanPhanHoi: { lte: bayGio },
    },
    data: { trangThai: 'HET_HAN' },
  });
  return count;
}
