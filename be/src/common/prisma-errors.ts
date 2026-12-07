import { Prisma } from '@prisma/client';

export function maLoiPrisma(error: unknown): string | undefined {
  return error instanceof Prisma.PrismaClientKnownRequestError
    ? error.code
    : undefined;
}

/** Tên các trường gây lỗi trùng P2002 (Prisma trả mảng trường hoặc tên index). */
export function truongBiTrung(error: unknown): string[] {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return [];
  const target = error.meta?.target;
  if (Array.isArray(target)) return target.map(String);
  return typeof target === 'string' ? target.split('_').slice(1, -1) : [];
}

function coMa23P01(obj: unknown): boolean {
  if (typeof obj !== 'object' || obj === null) return false;
  const rec = obj as Record<string, unknown>;
  return rec.code === '23P01' || rec.originalCode === '23P01';
}

/** Nhận diện lỗi PostgreSQL 23P01 (exclusion_violation) từ EXCLUDE constraint. */
export function laLoiTrungLichDb23P01(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2010' && coMa23P01(error.meta)) return true;
  }
  if (
    error instanceof Prisma.PrismaClientUnknownRequestError &&
    /\b23P01\b/.test(error.message)
  ) {
    return true;
  }
  if (coMa23P01(error)) return true;
  if (typeof error === 'object' && error !== null && 'cause' in error) {
    return coMa23P01((error as { cause?: unknown }).cause);
  }
  return false;
}
