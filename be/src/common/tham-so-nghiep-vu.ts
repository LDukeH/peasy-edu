import { InternalServerErrorException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

type DbThamSo = Pick<Prisma.TransactionClient, 'thamSoNghiepVu'>;

const THAM_SO_CACHE_TTL_MS = 60_000;
const thamSoCache = new Map<string, { giaTri: unknown; expiresAt: number }>();

/**
 * Đọc tham số nghiệp vụ (Phụ lục A, Bảng 32) để quy tắc không viết cứng số.
 * Thiếu tham số → 500 nêu rõ mã (chạy db:seed để bổ sung).
 * Cache ngắn 60s ở runtime (tắt khi chạy VITEST) để tránh lặp round-trip DB.
 */
export async function docThamSo<M extends string>(
  db: DbThamSo,
  cacMa: readonly M[],
): Promise<Record<M, unknown>> {
  const useCache = !process.env.VITEST;
  const now = Date.now();
  const theoMa = new Map<string, unknown>();
  const canDoc: M[] = [];

  for (const ma of cacMa) {
    const cached = useCache ? thamSoCache.get(ma) : undefined;
    if (cached && cached.expiresAt > now) {
      theoMa.set(ma, cached.giaTri);
    } else {
      canDoc.push(ma);
    }
  }

  if (canDoc.length > 0) {
    const banGhi = await db.thamSoNghiepVu.findMany({
      where: { ma: { in: canDoc } },
      select: { ma: true, giaTri: true },
    });
    const expiresAt = Date.now() + THAM_SO_CACHE_TTL_MS;
    for (const ts of banGhi) {
      theoMa.set(ts.ma, ts.giaTri);
      if (useCache) {
        thamSoCache.set(ts.ma, { giaTri: ts.giaTri, expiresAt });
      }
    }
  }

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
