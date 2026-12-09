import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import {
  dieuKienBuoiHocCuaPhuHuynh,
  hocVienCuaMinh,
  nguoiThanhToanCuaMinh,
} from '../../common/auth/ownership.service.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { congNgay, dauNgayVietNam } from '../../common/ngay-gio.js';
import { docThamSo, soNguyenDuong } from '../../common/tham-so-nghiep-vu.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { moc48GioTuDongXacNhan } from '../billing/quy-tac-tinh-tien.js';
import { ClassSchedulesService } from '../classes/class-schedules.service.js';
import type {
  ListSessionsQueryDto,
  SessionDetailDto,
  SessionListResponseDto,
} from './dto/session.dto.js';
import {
  SESSION_DETAIL_SELECT,
  SESSION_SUMMARY_SELECT,
  anhXaChiTietBuoi,
  anhXaTomTatBuoi,
} from './session.mapper.js';

type DbLike = Pick<
  PrismaService,
  'buoiHoc' | 'xacNhanBuoiHoc' | 'thamSoNghiepVu'
>;

@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly classSchedulesService: ClassSchedulesService,
  ) {}

  private async docHanPhuHuynhXacNhanGio(
    db: Pick<PrismaService, 'thamSoNghiepVu'>,
  ): Promise<number> {
    const ts = await docThamSo(db, ['buoi_hoc_han_xu_ly_gio']);
    const raw = ts.buoi_hoc_han_xu_ly_gio;
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      throw new InternalServerErrorException(
        'Tham số nghiệp vụ buoi_hoc_han_xu_ly_gio phải là object có trường phuHuynhXacNhan',
      );
    }
    return soNguyenDuong(
      'buoi_hoc_han_xu_ly_gio.phuHuynhXacNhan',
      (raw as Record<string, unknown>).phuHuynhXacNhan,
    );
  }

  private async chuyenBuoiQuaGioChoXacNhan(
    db: Pick<DbLike, 'buoiHoc'>,
    bayGio: Date,
    buoiHocId?: number,
  ): Promise<number> {
    const kq = await db.buoiHoc.updateMany({
      where: {
        ...(buoiHocId !== undefined ? { id: buoiHocId } : {}),
        trangThai: 'CHUA_DIEN_RA',
        thoiGianKetThuc: { lte: bayGio },
      },
      data: { trangThai: 'CHO_XAC_NHAN' },
    });
    return kq.count;
  }

  private async tuDongXacNhanQuaHan48Gio(
    db: Pick<DbLike, 'xacNhanBuoiHoc' | 'thamSoNghiepVu'>,
    bayGio: Date,
    buoiHocId?: number,
  ): Promise<number> {
    const soGio = await this.docHanPhuHuynhXacNhanGio(db);
    const moc = moc48GioTuDongXacNhan(bayGio, soGio);
    const kq = await db.xacNhanBuoiHoc.updateMany({
      where: {
        ...(buoiHocId !== undefined ? { buoiHocId } : {}),
        trangThai: 'CHUA_XAC_NHAN',
        buoiHoc: {
          trangThai: 'DA_DIEN_RA',
          thoiGianKetThuc: { lte: moc },
        },
      },
      data: { trangThai: 'TU_DONG_XAC_NHAN', thoiDiemPhanHoi: bayGio },
    });
    return kq.count;
  }

  async findAll(
    query: ListSessionsQueryDto,
    user: AuthUser,
  ): Promise<SessionListResponseDto> {
    const bayGio = new Date();
    await this.chuyenBuoiQuaGioChoXacNhan(this.prisma, bayGio);
    await this.tuDongXacNhanQuaHan48Gio(this.prisma, bayGio);

    const conditions: Prisma.BuoiHocWhereInput[] = [];
    const laGiaSu = user.vaiTro === VaiTro.GIA_SU;
    const laPhuHuynh = user.vaiTro === VaiTro.PHU_HUYNH;

    if (laGiaSu) {
      conditions.push({ giaSuThucDay: { taiKhoanId: user.id } });
    } else if (laPhuHuynh) {
      if (query.hocVienId !== undefined) {
        const demHv = await this.prisma.hocVien.count({
          where: { id: query.hocVienId, ...hocVienCuaMinh(user.id) },
        });
        if (demHv === 0) {
          throw new ForbiddenException(
            'Học viên không thuộc quyền sở hữu của tài khoản hiện tại',
          );
        }
      }
      conditions.push(
        await dieuKienBuoiHocCuaPhuHuynh(
          this.prisma,
          user.id,
          query.hocVienId,
        ),
      );
    } else {
      if (query.giaSuId !== undefined) {
        conditions.push({ giaSuThucDayId: query.giaSuId });
      }
      if (query.hocVienId !== undefined) {
        conditions.push({
          OR: [
            { diemDanh: { some: { hocVienId: query.hocVienId } } },
            { lopHoc: { ghiDanh: { some: { hocVienId: query.hocVienId } } } },
          ],
        });
      }
    }

    if (query.lopHocId !== undefined) {
      conditions.push({ lopHocId: query.lopHocId });
    }
    if (query.loai !== undefined) {
      conditions.push({ loai: query.loai });
    }
    if (query.trangThai !== undefined) {
      conditions.push({ trangThai: query.trangThai });
    }
    if (query.tuNgay || query.denNgay) {
      conditions.push({
        thoiGianBatDau: {
          ...(query.tuNgay ? { gte: dauNgayVietNam(query.tuNgay) } : {}),
          ...(query.denNgay
            ? { lt: dauNgayVietNam(congNgay(query.denNgay, 1)) }
            : {}),
        },
      });
    }
    if (query.trangThaiXacNhan !== undefined) {
      conditions.push({
        xacNhan: {
          some: {
            trangThai: query.trangThaiXacNhan,
            ...(laPhuHuynh
              ? { nguoiThanhToan: nguoiThanhToanCuaMinh(user.id) }
              : {}),
          },
        },
      });
    }
    if (query.search) {
      const tuKhoa = query.search.trim();
      if (tuKhoa.length > 0) {
        conditions.push({
          OR: [
            { ma: { contains: tuKhoa, mode: 'insensitive' } },
            { lopHoc: { ma: { contains: tuKhoa, mode: 'insensitive' } } },
            {
              lopHoc: {
                monHoc: { ten: { contains: tuKhoa, mode: 'insensitive' } },
              },
            },
            { giaSuThucDay: { hoTen: { contains: tuKhoa, mode: 'insensitive' } } },
            {
              lopHoc: {
                ghiDanh: {
                  some: {
                    hocVien: {
                      hoTen: { contains: tuKhoa, mode: 'insensitive' },
                      ...(laPhuHuynh ? hocVienCuaMinh(user.id) : {}),
                    },
                  },
                },
              },
            },
          ],
        });
      }
    }

    const where: Prisma.BuoiHocWhereInput =
      conditions.length > 0 ? { AND: conditions } : {};
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const [total, rows] = await Promise.all([
      this.prisma.buoiHoc.count({ where }),
      this.prisma.buoiHoc.findMany({
        where,
        orderBy: [{ thoiGianBatDau: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: SESSION_SUMMARY_SELECT,
      }),
    ]);

    return {
      items: rows.map((row) =>
        anhXaTomTatBuoi(row, {
          vaiTro: user.vaiTro,
          taiKhoanId: user.id,
          hocVienIdLoc: laPhuHuynh ? query.hocVienId : undefined,
        }),
      ),
      total,
      page,
      pageSize,
    };
  }

  async findOne(id: number, user: AuthUser): Promise<SessionDetailDto> {
    const bayGio = new Date();
    await this.chuyenBuoiQuaGioChoXacNhan(this.prisma, bayGio, id);
    await this.tuDongXacNhanQuaHan48Gio(this.prisma, bayGio, id);

    const row = await this.prisma.buoiHoc.findUnique({
      where: { id },
      select: SESSION_DETAIL_SELECT,
    });
    if (!row) {
      throw new NotFoundException('Không tìm thấy buổi học');
    }

    return anhXaChiTietBuoi(row, {
      vaiTro: user.vaiTro,
      taiKhoanId: user.id,
    });
  }
}
