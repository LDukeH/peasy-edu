import type { Prisma } from '@prisma/client';

export interface MucNhatKy {
  truong: string;
  giaTriCu: unknown;
  giaTriMoi: unknown;
}

export interface ThamSoNhatKy {
  taiKhoanId: number | null;
  hanhDong: string;
  loaiDoiTuong: string;
  maBanGhi: string;
  truong: string;
  giaTriCu?: unknown;
  giaTriMoi?: unknown;
  lyDo?: string | null;
}

function giongNhau(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Tạo bản ghi NhatKyThayDoi; bỏ trống (undefined) thay vì null cho cột Json nullable. */
export function taoBanGhiNhatKy(
  thamSo: ThamSoNhatKy,
): Prisma.NhatKyThayDoiCreateManyInput {
  const json = (giaTri: unknown) =>
    giaTri === null || giaTri === undefined
      ? undefined
      : (giaTri as Prisma.InputJsonValue);
  return {
    taiKhoanId: thamSo.taiKhoanId,
    hanhDong: thamSo.hanhDong,
    loaiDoiTuong: thamSo.loaiDoiTuong,
    maBanGhi: thamSo.maBanGhi,
    truong: thamSo.truong,
    giaTriCu: json(thamSo.giaTriCu),
    giaTriMoi: json(thamSo.giaTriMoi),
    lyDo: thamSo.lyDo ?? null,
  };
}

/** Lọc các trường thực sự có thay đổi giữa dữ liệu cũ và dữ liệu cập nhật. */
export function timTruongThayDoi(
  cu: Record<string, unknown>,
  moi: Record<string, unknown>,
  danhSachTruong: readonly string[],
): MucNhatKy[] {
  const thayDoi: MucNhatKy[] = [];
  for (const truong of danhSachTruong) {
    if (moi[truong] === undefined) continue;
    if (giongNhau(cu[truong], moi[truong])) continue;
    thayDoi.push({
      truong,
      giaTriCu: cu[truong] ?? null,
      giaTriMoi: moi[truong] ?? null,
    });
  }
  return thayDoi;
}
