import { InternalServerErrorException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

type DbThamSo = Pick<Prisma.TransactionClient, 'thamSoNghiepVu'>;

/**
 * Đọc tham số nghiệp vụ (Phụ lục A, Bảng 32) để quy tắc không viết cứng số.
 * Thiếu tham số → 500 nêu rõ mã (chạy db:seed để bổ sung).
 */
export async function docThamSo<M extends string>(
  db: DbThamSo,
  cacMa: readonly M[],
): Promise<Record<M, unknown>> {
  const banGhi = await db.thamSoNghiepVu.findMany({
    where: { ma: { in: [...cacMa] } },
    select: { ma: true, giaTri: true },
  });
  const theoMa = new Map(banGhi.map((ts) => [ts.ma, ts.giaTri]));
  const thieu = cacMa.filter((ma) => !theoMa.has(ma));
  if (thieu.length > 0) {
    throw new InternalServerErrorException(
      `Thiếu tham số nghiệp vụ: ${thieu.join(', ')}`,
    );
  }
  return Object.fromEntries(cacMa.map((ma) => [ma, theoMa.get(ma)])) as Record<
    M,
    unknown
  >;
}

export function soKhongAm(ma: string, giaTri: unknown): number {
  if (typeof giaTri !== 'number' || !Number.isFinite(giaTri) || giaTri < 0) {
    throw new InternalServerErrorException(
      `Tham số nghiệp vụ ${ma} phải là số không âm`,
    );
  }
  return giaTri;
}

export function soNguyenDuong(ma: string, giaTri: unknown): number {
  if (!Number.isInteger(giaTri) || (giaTri as number) < 1) {
    throw new InternalServerErrorException(
      `Tham số nghiệp vụ ${ma} phải là số nguyên dương`,
    );
  }
  return giaTri as number;
}
