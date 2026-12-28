import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PhanHoiDeXuatPhuHuynh } from '../enums/de-xuat.enum.js';
import { VaiTro } from '../enums/tai-khoan.enum.js';
import {
  dateSangNgay,
  dauNgayVietNam,
  homNayTaiVietNam,
  ngaySangDate,
} from '../ngay-gio.js';
import type { AuthUser } from './auth-user.js';

/** Các tài nguyên có quyền "Của mình" theo Bảng 9. */
export type TaiNguyenCuaMinh =
  | 'PHU_HUYNH'
  | 'HOC_VIEN'
  | 'GIA_SU'
  | 'YEU_CAU'
  | 'DE_XUAT'
  | 'LOP_HOC'
  | 'BUOI_HOC'
  | 'PHIEU_HOC_PHI'
  | 'BANG_THU_LAO';

/** Học viên của phụ huynh đang đăng nhập, hoặc chính học viên dùng tài khoản riêng. */
export const hocVienCuaMinh = (
  taiKhoanId: number,
): Prisma.HocVienWhereInput => ({
  OR: [{ taiKhoanId }, { phuHuynh: { taiKhoanId } }],
});

export const nguoiThanhToanCuaMinh = (
  taiKhoanId: number,
): Prisma.NguoiThanhToanWhereInput => ({
  OR: [{ phuHuynh: { taiKhoanId } }, { hocVien: hocVienCuaMinh(taiKhoanId) }],
});

/**
 * Điều kiện Prisma WhereInput cho danh sách buổi học thuộc quyền sở hữu của tài khoản PHU_HUYNH:
 * - Bảo toàn lịch sử (đã có diemDanh qua ghiDanh.hocVien hoặc xacNhan của tài khoản).
 * - Bảo toàn buổi HOC_THU thuộc lớp có ghi danh của tài khoản.
 * - Với buổi thường/học bù: pre-fetch các GhiDanh của tài khoản (thường 1–5 dòng) và lọc theo
 *   khoảng hiệu lực [hieuLucTuNgay, hieuLucDenNgay) giờ Việt Nam để giữ phân trang DB chính xác.
 */
export async function dieuKienBuoiHocCuaPhuHuynh(
  db: Pick<PrismaService, 'ghiDanh'>,
  taiKhoanId: number,
  hocVienId?: number,
): Promise<Prisma.BuoiHocWhereInput> {
  const hocVienFilter: Prisma.HocVienWhereInput = hocVienId
    ? { id: hocVienId, ...hocVienCuaMinh(taiKhoanId) }
    : hocVienCuaMinh(taiKhoanId);

  const ghiDanhRows = await db.ghiDanh.findMany({
    where: { hocVien: hocVienFilter },
    select: {
      lopHocId: true,
      trangThai: true,
      hieuLucTuNgay: true,
      hieuLucDenNgay: true,
    },
  });

  const orConditions: Prisma.BuoiHocWhereInput[] = [
    { diemDanh: { some: { ghiDanh: { hocVien: hocVienFilter } } } },
  ];

  if (!hocVienId) {
    orConditions.push({
      xacNhan: { some: { nguoiThanhToan: nguoiThanhToanCuaMinh(taiKhoanId) } },
    });
  }

  const lopIds = [...new Set(ghiDanhRows.map((gd) => gd.lopHocId))];
  if (lopIds.length > 0) {
    orConditions.push({
      loai: 'HOC_THU',
      lopHocId: { in: lopIds },
    });
  }

  for (const gd of ghiDanhRows) {
    if (gd.trangThai !== 'DANG_HOC' && gd.hieuLucDenNgay === null) {
      continue;
    }
    const tuNgayDate = dauNgayVietNam(dateSangNgay(gd.hieuLucTuNgay));
    orConditions.push({
      lopHocId: gd.lopHocId,
      thoiGianBatDau: {
        gte: tuNgayDate,
        ...(gd.hieuLucDenNgay
          ? { lt: dauNgayVietNam(dateSangNgay(gd.hieuLucDenNgay)) }
          : {}),
      },
    });
  }

  return { OR: orConditions };
}

@Injectable()
export class OwnershipService {
  constructor(private readonly prisma: PrismaService) {}

  /** Tài nguyên không áp dụng cho vai trò này → false (mặc định từ chối). */
  async laCuaMinh(
    user: AuthUser,
    taiNguyen: TaiNguyenCuaMinh,
    id: number,
  ): Promise<boolean> {
    const laGiaSu = user.vaiTro === VaiTro.GIA_SU;
    const laPhuHuynh = user.vaiTro === VaiTro.PHU_HUYNH;
    const taiKhoanId = user.id;
    let soBanGhi = 0;

    switch (taiNguyen) {
      case 'PHU_HUYNH':
        if (laPhuHuynh) {
          soBanGhi = await this.prisma.phuHuynh.count({
            where: { id, taiKhoanId },
          });
        }
        break;
      case 'HOC_VIEN':
        if (laPhuHuynh) {
          soBanGhi = await this.prisma.hocVien.count({
            where: { id, ...hocVienCuaMinh(taiKhoanId) },
          });
        }
        break;
      case 'GIA_SU':
        if (laGiaSu) {
          soBanGhi = await this.prisma.giaSu.count({
            where: { id, taiKhoanId },
          });
        }
        break;
      case 'YEU_CAU':
        if (laPhuHuynh) {
          soBanGhi = await this.prisma.yeuCau.count({
            where: { id, nguoiThanhToan: nguoiThanhToanCuaMinh(taiKhoanId) },
          });
        }
        break;
      case 'DE_XUAT':
        if (laGiaSu) {
          // Gia sư chỉ thấy lời mời sau khi PH chọn hồ sơ của mình (Mục 6.3).
          soBanGhi = await this.prisma.deXuatGiaSu.count({
            where: {
              id,
              giaSu: { taiKhoanId },
              phanHoiPhuHuynh: PhanHoiDeXuatPhuHuynh.CHON,
            },
          });
        } else if (laPhuHuynh) {
          soBanGhi = await this.prisma.deXuatGiaSu.count({
            where: {
              id,
              yeuCau: { nguoiThanhToan: nguoiThanhToanCuaMinh(taiKhoanId) },
            },
          });
        }
        break;
      case 'LOP_HOC':
        if (laGiaSu) {
          const ngayHomNay = ngaySangDate(homNayTaiVietNam());
          soBanGhi = await this.prisma.lopHoc.count({
            where: {
              id,
              OR: [
                {
                  phanCong: {
                    some: {
                      giaSu: { taiKhoanId },
                      OR: [
                        { hieuLucDenNgay: null },
                        { hieuLucDenNgay: { gt: ngayHomNay } },
                      ],
                    },
                  },
                },
                { buoiHoc: { some: { giaSuThucDay: { taiKhoanId } } } },
              ],
            },
          });
        } else if (laPhuHuynh) {
          soBanGhi = await this.prisma.lopHoc.count({
            where: {
              id,
              ghiDanh: { some: { hocVien: hocVienCuaMinh(taiKhoanId) } },
            },
          });
        }
        break;
      case 'BUOI_HOC':
        if (laGiaSu) {
          soBanGhi = await this.prisma.buoiHoc.count({
            where: { id, giaSuThucDay: { taiKhoanId } },
          });
        } else if (laPhuHuynh) {
          const buoi = await this.prisma.buoiHoc.findUnique({
            where: { id },
            select: { id: true, loai: true, thoiGianBatDau: true },
          });
          if (!buoi) {
            return false;
          }
          const ngayBuoiDate = ngaySangDate(
            homNayTaiVietNam(buoi.thoiGianBatDau),
          );
          soBanGhi = await this.prisma.buoiHoc.count({
            where: {
              id,
              OR: [
                {
                  diemDanh: {
                    some: { ghiDanh: { hocVien: hocVienCuaMinh(taiKhoanId) } },
                  },
                },
                {
                  xacNhan: {
                    some: {
                      nguoiThanhToan: nguoiThanhToanCuaMinh(taiKhoanId),
                    },
                  },
                },
                {
                  loai: 'HOC_THU',
                  lopHoc: {
                    ghiDanh: { some: { hocVien: hocVienCuaMinh(taiKhoanId) } },
                  },
                },
                {
                  lopHoc: {
                    ghiDanh: {
                      some: {
                        hocVien: hocVienCuaMinh(taiKhoanId),
                        hieuLucTuNgay: { lte: ngayBuoiDate },
                        OR: [
                          { trangThai: 'DANG_HOC', hieuLucDenNgay: null },
                          { hieuLucDenNgay: { gt: ngayBuoiDate } },
                        ],
                      },
                    },
                  },
                },
              ],
            },
          });
        }
        break;
      case 'PHIEU_HOC_PHI':
        if (laPhuHuynh) {
          // PH chỉ thấy phiếu đã từng phát hành: phiếu NHAP (và phiếu hủy khi còn nháp)
          // chưa có thoiDiemPhatHanh → 403 như phiếu không thuộc mình (contract W4-C2).
          soBanGhi = await this.prisma.phieuHocPhi.count({
            where: {
              id,
              nguoiThanhToan: nguoiThanhToanCuaMinh(taiKhoanId),
              thoiDiemPhatHanh: { not: null },
            },
          });
        }
        break;
      case 'BANG_THU_LAO':
        if (laGiaSu) {
          soBanGhi = await this.prisma.bangThuLao.count({
            where: { id, giaSu: { taiKhoanId } },
          });
        }
        break;
    }
    return soBanGhi > 0;
  }
}
