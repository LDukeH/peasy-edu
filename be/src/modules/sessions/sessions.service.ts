import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import {
  dieuKienBuoiHocCuaPhuHuynh,
  hocVienCuaMinh,
  nguoiThanhToanCuaMinh,
} from '../../common/auth/ownership.service.js';
import {
  BenNghi,
  HuongXuLyPhanDoi,
  LoaiBuoiHoc,
  MaLoiTrungLich,
  PhanHoiXacNhanPhuHuynh,
  TrangThaiBuoiHocDieuChinh,
} from '../../common/enums/lop-hoc.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import type { HinhThucHoc } from '../../common/enums/yeu-cau.enum.js';
import { maTiepTheo, thuLaiKhiTrungMa } from '../../common/ma-nghiep-vu.js';
import {
  congNgay,
  dateSangNgay,
  dauNgayVietNam,
  homNayTaiVietNam,
} from '../../common/ngay-gio.js';
import { taoBanGhiNhatKy } from '../../common/nhat-ky.js';
import {
  laLoiTrungLichDb23P01,
  maLoiPrisma,
  truongBiTrung,
} from '../../common/prisma-errors.js';
import { docThamSo, soNguyenDuong } from '../../common/tham-so-nghiep-vu.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  moc48GioTuDongXacNhan,
  thucNhanThuLao,
  tongHopThuLao,
  tongTienPhieu,
  trongHieuLuc,
} from '../billing/quy-tac-tinh-tien.js';
import { ClassSchedulesService } from '../classes/class-schedules.service.js';
import { taoLoiTrungLich } from '../classes/class.mapper.js';
import type { ConfirmSessionDto } from './dto/confirm-session.dto.js';
import type {
  CreateMakeupSessionDto,
  CreateMakeupSessionResponseDto,
} from './dto/create-makeup-session.dto.js';
import type { RecordAttendanceDto } from './dto/record-attendance.dto.js';
import type { ReportLeaveDto } from './dto/report-leave.dto.js';
import type { ResolveDisputeDto } from './dto/resolve-dispute.dto.js';
import type {
  ListSessionsQueryDto,
  SessionDetailDto,
  SessionListResponseDto,
} from './dto/session.dto.js';
import type { UpdateSessionStatusDto } from './dto/update-session-status.dto.js';
import {
  HanhDongBuoiHoc,
  LOAI_DOI_TUONG_BUOI_HOC,
  ghiDanhHieuLucChoBuoi,
  kiemTraHanHocBu,
  laBangThuLaoDaKhoa,
  laPhieuHocPhiDaKhoa,
  phanLoaiBaoNghi,
  tinhKhungGioBuoiBu,
} from './quy-tac-buoi-hoc.js';
import {
  SESSION_DETAIL_SELECT,
  SESSION_SUMMARY_SELECT,
  anhXaChiTietBuoi,
  anhXaTomTatBuoi,
} from './session.mapper.js';

type Tx = Prisma.TransactionClient;

type DbLike = Pick<
  PrismaService,
  'buoiHoc' | 'xacNhanBuoiHoc' | 'thamSoNghiepVu'
>;

interface KhoaTaiChinhOptions {
  khoaLopHoc?: boolean;
  khoaBangThuLao?: boolean;
  khoaLichKhiHoiSinh?: boolean;
  nguoiThanhToanIds?: readonly number[];
}

function taiKhoanSoHuuNguoiThanhToan(
  ntt: {
    phuHuynh: { taiKhoanId: number | null } | null;
    hocVien: {
      taiKhoanId: number | null;
      phuHuynh: { taiKhoanId: number | null } | null;
    } | null;
  },
  taiKhoanId: number,
): boolean {
  if (ntt.phuHuynh?.taiKhoanId === taiKhoanId) return true;
  if (ntt.hocVien) {
    return (
      ntt.hocVien.taiKhoanId === taiKhoanId ||
      ntt.hocVien.phuHuynh?.taiKhoanId === taiKhoanId
    );
  }
  return false;
}

@Injectable()
export class SessionsService {
  private static readonly LAZY_SYNC_TTL_MS = 60_000;
  private lastLazySyncAt = 0;
  private lazySyncInFlight: Promise<void> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly classSchedulesService: ClassSchedulesService,
  ) {}

  private async dongBoBuoiQuaHan(bayGio: Date): Promise<void> {
    const useThrottle = !process.env.VITEST;
    if (useThrottle) {
      if (Date.now() - this.lastLazySyncAt < SessionsService.LAZY_SYNC_TTL_MS) {
        return;
      }
      if (this.lazySyncInFlight) {
        return this.lazySyncInFlight;
      }
    }

    const task = Promise.all([
      this.chuyenBuoiQuaGioChoXacNhan(this.prisma, bayGio),
      this.tuDongXacNhanQuaHan48Gio(this.prisma, bayGio),
    ])
      .then(() => {
        if (useThrottle) {
          this.lastLazySyncAt = Date.now();
        }
      })
      .finally(() => {
        this.lazySyncInFlight = null;
      });

    if (useThrottle) {
      this.lazySyncInFlight = task;
    }
    return task;
  }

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

  /**
   * Canonical Lock Ordering: PhieuHocPhi (id ASC) → BangThuLao (id ASC) → LopHoc → BuoiHoc.
   * Trả về tập ID đã khóa để gọi kiểm tra TOCTOU sau khi đọc lại buổi học.
   */
  private async khoaTaiChinhVaBuoi(
    tx: Tx,
    buoiHocId: number,
    options?: KhoaTaiChinhOptions,
  ): Promise<{
    lopHocId: number;
    phieuHocPhiIdsDaKhoa: Set<number>;
    bangThuLaoIdDaKhoa: number | null;
  }> {
    const info = await tx.buoiHoc.findUnique({
      where: { id: buoiHocId },
      select: {
        id: true,
        lopHocId: true,
        loai: true,
        trangThai: true,
        giaSuThucDayId: true,
        thoiGianBatDau: true,
        lopHoc: {
          select: {
            ghiDanh: {
              select: {
                hocVienId: true,
                trangThai: true,
                hieuLucTuNgay: true,
                hieuLucDenNgay: true,
              },
            },
          },
        },
        chiTietBangThuLao: { select: { bangThuLaoId: true } },
        diemDanh: {
          ...(options?.nguoiThanhToanIds
            ? {
                where: {
                  nguoiThanhToanId: { in: [...options.nguoiThanhToanIds] },
                },
              }
            : {}),
          select: {
            chiTietPhieuHocPhi: { select: { phieuHocPhiId: true } },
          },
        },
      },
    });
    if (!info) {
      throw new NotFoundException('Không tìm thấy buổi học');
    }

    const phieuIds = [
      ...new Set(
        info.diemDanh
          .map((d) => d.chiTietPhieuHocPhi?.phieuHocPhiId)
          .filter((id): id is number => id != null),
      ),
    ].sort((a, b) => a - b);

    if (phieuIds.length > 0) {
      await tx.$queryRaw`SELECT id FROM "PhieuHocPhi" WHERE id IN (${Prisma.join(phieuIds)}) ORDER BY id FOR UPDATE`;
    }

    const bangThuLaoId =
      options?.khoaBangThuLao === false
        ? null
        : (info.chiTietBangThuLao?.bangThuLaoId ?? null);
    if (bangThuLaoId !== null) {
      await tx.$queryRaw`SELECT id FROM "BangThuLao" WHERE id = ${bangThuLaoId} FOR UPDATE`;
    }

    if (options?.khoaLopHoc !== false) {
      await tx.$queryRaw`SELECT id FROM "LopHoc" WHERE id = ${info.lopHocId} FOR UPDATE`;
    }

    if (
      options?.khoaLichKhiHoiSinh &&
      (info.trangThai === 'HUY' ||
        info.trangThai === 'NGHI_CO_PHEP' ||
        info.trangThai === 'NGHI_KHONG_PHEP') &&
      info.giaSuThucDayId != null &&
      info.thoiGianBatDau != null &&
      info.loai != null
    ) {
      await tx.$queryRaw`SELECT id FROM "GiaSu" WHERE id = ${info.giaSuThucDayId} FOR UPDATE`;
      const ghiDanhHieuLuc = ghiDanhHieuLucChoBuoi(
        info.lopHoc?.ghiDanh ?? [],
        info.loai as LoaiBuoiHoc,
        homNayTaiVietNam(info.thoiGianBatDau),
      );
      const hocVienIds = [
        ...new Set(ghiDanhHieuLuc.map((gd) => gd.hocVienId)),
      ].sort((a, b) => a - b);
      if (hocVienIds.length > 0) {
        await tx.$queryRaw`SELECT id FROM "HocVien" WHERE id IN (${Prisma.join(hocVienIds)}) ORDER BY id FOR UPDATE`;
      }
    }

    await tx.$queryRaw`SELECT id FROM "BuoiHoc" WHERE id = ${buoiHocId} FOR UPDATE`;

    return {
      lopHocId: info.lopHocId,
      phieuHocPhiIdsDaKhoa: new Set(phieuIds),
      bangThuLaoIdDaKhoa: bangThuLaoId,
    };
  }

  private kiemTraToctouTaiChinh(
    daKhoa: {
      phieuHocPhiIdsDaKhoa: Set<number>;
      bangThuLaoIdDaKhoa: number | null;
    },
    thucTe: {
      phieuHocPhiIds: readonly number[];
      bangThuLaoId: number | null;
    },
  ): void {
    for (const pid of thucTe.phieuHocPhiIds) {
      if (!daKhoa.phieuHocPhiIdsDaKhoa.has(pid)) {
        throw new ConflictException(
          'Dữ liệu tài chính của buổi học vừa thay đổi, vui lòng thử lại',
        );
      }
    }
    if (
      thucTe.bangThuLaoId !== null &&
      thucTe.bangThuLaoId !== daKhoa.bangThuLaoIdDaKhoa
    ) {
      throw new ConflictException(
        'Dữ liệu tài chính của buổi học vừa thay đổi, vui lòng thử lại',
      );
    }
  }

  /**
   * Gỡ ChiTietPhieuHocPhi / ChiTietBangThuLao thuộc phiếu/bảng NHAP của buổi học,
   * reset snapshot và tính lại tổng tiền bản NHAP ngay trong cùng transaction.
   */
  private async goChiTietBanNhapVaTinhLai(
    tx: Tx,
    buoiHocId: number,
    chiDiemDanhIds?: readonly number[],
  ): Promise<void> {
    const chiTietPhieuNhap = await tx.chiTietPhieuHocPhi.findMany({
      where: {
        phieuHocPhi: { trangThai: 'NHAP' },
        ...(chiDiemDanhIds !== undefined
          ? { diemDanhId: { in: [...chiDiemDanhIds] } }
          : { diemDanh: { buoiHocId } }),
      },
      select: { id: true, phieuHocPhiId: true, diemDanhId: true },
    });

    if (chiTietPhieuNhap.length > 0) {
      const diemDanhIdsReset = chiTietPhieuNhap.map((c) => c.diemDanhId);
      const chiTietIdsXoa = chiTietPhieuNhap.map((c) => c.id);
      const phieuIdsAnhHuong = [
        ...new Set(chiTietPhieuNhap.map((c) => c.phieuHocPhiId)),
      ];

      await tx.diemDanh.updateMany({
        where: { id: { in: diemDanhIdsReset } },
        data: { donGiaSnapshot: null, heSoTinhPhi: null },
      });
      await tx.chiTietPhieuHocPhi.deleteMany({
        where: { id: { in: chiTietIdsXoa } },
      });

      for (const phieuId of phieuIdsAnhHuong) {
        const phieu = await tx.phieuHocPhi.findUnique({
          where: { id: phieuId },
          select: {
            id: true,
            ma: true,
            dieuChinh: true,
            daThanhToan: true,
            chiTiet: { select: { thanhTien: true } },
          },
        });
        if (!phieu) continue;

        const tongThanhTien = phieu.chiTiet.reduce(
          (sum, ct) => sum + ct.thanhTien,
          0,
        );
        const tongTien = tongTienPhieu(tongThanhTien, phieu.dieuChinh);
        if (tongTien < 0) {
          throw new ConflictException(
            `Không thể cập nhật buổi học vì làm tổng tiền phiếu học phí nháp ${phieu.ma} bị âm; vui lòng sửa điều chỉnh trên phiếu nháp trước`,
          );
        }
        if (phieu.chiTiet.length === 0 && (phieu.dieuChinh ?? 0) === 0) {
          await tx.phieuHocPhi.delete({ where: { id: phieu.id } });
        } else {
          await tx.phieuHocPhi.update({
            where: { id: phieu.id },
            data: { tongTien, conNo: tongTien - phieu.daThanhToan },
          });
        }
      }
    }

    const chiTietBangNhap = await tx.chiTietBangThuLao.findUnique({
      where: { buoiHocId },
      select: {
        id: true,
        bangThuLaoId: true,
        bangThuLao: { select: { trangThai: true } },
      },
    });

    if (chiTietBangNhap && chiTietBangNhap.bangThuLao.trangThai === 'NHAP') {
      await tx.buoiHoc.update({
        where: { id: buoiHocId },
        data: { thuLaoSnapshot: null, kyThuLao: null },
      });
      await tx.chiTietBangThuLao.delete({
        where: { id: chiTietBangNhap.id },
      });

      const bang = await tx.bangThuLao.findUnique({
        where: { id: chiTietBangNhap.bangThuLaoId },
        select: {
          id: true,
          ma: true,
          dieuChinh: true,
          khauTru: true,
          chiTiet: {
            select: {
              heSoThuLao: true,
              thanhTien: true,
              buoiHoc: { select: { loai: true, ketQuaHocThu: true } },
            },
          },
        },
      });
      if (bang) {
        const tongHop = tongHopThuLao(
          bang.chiTiet.map((ct) => ({
            heSo: ct.heSoThuLao,
            loai: ct.buoiHoc.loai,
            ketQuaHocThu: ct.buoiHoc.ketQuaHocThu,
            thanhTien: ct.thanhTien,
          })),
        );
        const thucNhan = thucNhanThuLao(
          tongHop.tongThuLao,
          bang.dieuChinh,
          bang.khauTru,
        );
        if (thucNhan < 0) {
          throw new ConflictException(
            `Không thể cập nhật buổi học vì làm thực nhận bảng thù lao nháp ${bang.ma} bị âm; vui lòng sửa điều chỉnh/khấu trừ trên bảng nháp trước`,
          );
        }
        if (
          bang.chiTiet.length === 0 &&
          (bang.dieuChinh ?? 0) === 0 &&
          (bang.khauTru ?? 0) === 0
        ) {
          await tx.bangThuLao.delete({ where: { id: bang.id } });
        } else {
          await tx.bangThuLao.update({
            where: { id: bang.id },
            data: {
              soBuoiDaDay: tongHop.soBuoiDaDay,
              soBuoiHvNghiKhongPhep: tongHop.soBuoiHvNghiKhongPhep,
              tongThuLao: tongHop.tongThuLao,
              thucNhan,
            },
          });
        }
      }
    }
  }

  private async layChiTietTrongTx(
    tx: Tx,
    buoiHocId: number,
    user: AuthUser,
  ): Promise<SessionDetailDto> {
    const row = await tx.buoiHoc.findUnique({
      where: { id: buoiHocId },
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

  async findAll(
    query: ListSessionsQueryDto,
    user: AuthUser,
  ): Promise<SessionListResponseDto> {
    const bayGio = new Date();
    await this.dongBoBuoiQuaHan(bayGio);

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

  async recordAttendance(
    id: number,
    dto: RecordAttendanceDto,
    user: AuthUser,
  ): Promise<SessionDetailDto> {
    const bayGio = new Date();
    if (user.vaiTro === VaiTro.GIA_SU) {
      await this.tuDongXacNhanQuaHan48Gio(this.prisma, bayGio, id);
    }

    return this.prisma.$transaction(async (tx) => {
      const daKhoa = await this.khoaTaiChinhVaBuoi(tx, id);

      const buoi = await tx.buoiHoc.findUnique({
        where: { id },
        select: {
          id: true,
          ma: true,
          lopHocId: true,
          loai: true,
          trangThai: true,
          thoiGianBatDau: true,
          thoiGianKetThuc: true,
          ketQuaHocThu: true,
          lopHoc: {
            select: {
              id: true,
              trangThai: true,
              ghiDanh: {
                select: {
                  id: true,
                  hocVienId: true,
                  nguoiThanhToanId: true,
                  trangThai: true,
                  hieuLucTuNgay: true,
                  hieuLucDenNgay: true,
                },
              },
            },
          },
          chiTietBangThuLao: {
            select: {
              bangThuLaoId: true,
              bangThuLao: { select: { trangThai: true } },
            },
          },
          diemDanh: {
            select: {
              id: true,
              hocVienId: true,
              nguoiThanhToanId: true,
              chiTietPhieuHocPhi: {
                select: {
                  phieuHocPhiId: true,
                  phieuHocPhi: { select: { trangThai: true } },
                },
              },
            },
          },
          xacNhan: { select: { id: true, trangThai: true } },
        },
      });
      if (!buoi) {
        throw new NotFoundException('Không tìm thấy buổi học');
      }

      this.kiemTraToctouTaiChinh(daKhoa, {
        phieuHocPhiIds: buoi.diemDanh
          .map((d) => d.chiTietPhieuHocPhi?.phieuHocPhiId)
          .filter((pid): pid is number => pid != null),
        bangThuLaoId: buoi.chiTietBangThuLao?.bangThuLaoId ?? null,
      });

      if (
        buoi.lopHoc.trangThai === 'KET_THUC' ||
        buoi.lopHoc.trangThai === 'HUY'
      ) {
        throw new ConflictException(
          `Không thể điểm danh khi lớp đang ở trạng thái ${buoi.lopHoc.trangThai}`,
        );
      }
      if (buoi.ketQuaHocThu !== null) {
        throw new ConflictException(
          'Buổi học thử đã có kết quả, không thể cập nhật điểm danh',
        );
      }

      const daKhoaTaiChinh =
        laBangThuLaoDaKhoa(buoi.chiTietBangThuLao?.bangThuLao.trangThai) ||
        buoi.diemDanh.some((dd) =>
          laPhieuHocPhiDaKhoa(dd.chiTietPhieuHocPhi?.phieuHocPhi.trangThai),
        );
      if (daKhoaTaiChinh) {
        throw new ConflictException(
          'Buổi học đã khóa tài chính, không thể cập nhật điểm danh',
        );
      }

      if (
        buoi.trangThai !== 'CHUA_DIEN_RA' &&
        buoi.trangThai !== 'CHO_XAC_NHAN' &&
        buoi.trangThai !== 'DA_DIEN_RA'
      ) {
        throw new ConflictException(
          `Không thể điểm danh buổi đang ở trạng thái ${buoi.trangThai}`,
        );
      }

      const laCapNhatLai = buoi.trangThai === 'DA_DIEN_RA';
      if (!laCapNhatLai && bayGio < buoi.thoiGianBatDau) {
        throw new ConflictException(
          'Chưa đến giờ bắt đầu buổi học nên chưa thể điểm danh',
        );
      }
      if (
        laCapNhatLai &&
        user.vaiTro === VaiTro.GIA_SU &&
        buoi.xacNhan.some((xn) => xn.trangThai !== 'CHUA_XAC_NHAN')
      ) {
        throw new ConflictException(
          'Gia sư chỉ được sửa lại điểm danh khi mọi phụ huynh chưa phản hồi',
        );
      }

      const ngayBuoi = homNayTaiVietNam(buoi.thoiGianBatDau);
      const ghiDanhHieuLuc = ghiDanhHieuLucChoBuoi(
        buoi.lopHoc.ghiDanh,
        buoi.loai as LoaiBuoiHoc,
        ngayBuoi,
      );
      const ghiDanhTheoHocVien = new Map(
        ghiDanhHieuLuc.map((gd) => [gd.hocVienId, gd]),
      );

      if (dto.diemDanh.length !== ghiDanhTheoHocVien.size) {
        throw new BadRequestException(
          'Danh sách điểm danh phải khớp đúng 1-1 với học viên đang ghi danh hiệu lực của buổi học',
        );
      }
      for (const entry of dto.diemDanh) {
        if (!ghiDanhTheoHocVien.has(entry.hocVienId)) {
          throw new BadRequestException(
            `Học viên ID ${entry.hocVienId} không nằm trong danh sách ghi danh hiệu lực của buổi học`,
          );
        }
      }

      await this.goChiTietBanNhapVaTinhLai(tx, id);

      if (laCapNhatLai) {
        const hvIdsMoi = new Set(dto.diemDanh.map((d) => d.hocVienId));
        const diemDanhThuaIds = buoi.diemDanh
          .filter((dd) => !hvIdsMoi.has(dd.hocVienId))
          .map((dd) => dd.id);
        if (diemDanhThuaIds.length > 0) {
          await tx.diemDanh.deleteMany({
            where: { id: { in: diemDanhThuaIds } },
          });
        }
      }

      await tx.buoiHoc.update({
        where: { id },
        data: {
          trangThai: 'DA_DIEN_RA',
          noiDungDaDay: dto.noiDungDaDay,
          baiTap: dto.baiTap ?? null,
          nhanXet: dto.nhanXet ?? null,
        },
      });

      const nttIds = [
        ...new Set(ghiDanhHieuLuc.map((gd) => gd.nguoiThanhToanId)),
      ];
      for (const nguoiThanhToanId of nttIds) {
        await tx.xacNhanBuoiHoc.upsert({
          where: {
            buoiHocId_nguoiThanhToanId: { buoiHocId: id, nguoiThanhToanId },
          },
          create: {
            buoiHocId: id,
            nguoiThanhToanId,
            trangThai: 'CHUA_XAC_NHAN',
          },
          update: {},
        });
      }

      for (const entry of dto.diemDanh) {
        const gd = ghiDanhTheoHocVien.get(entry.hocVienId)!;
        await tx.diemDanh.upsert({
          where: {
            buoiHocId_hocVienId: { buoiHocId: id, hocVienId: entry.hocVienId },
          },
          create: {
            buoiHocId: id,
            lopHocId: buoi.lopHocId,
            ghiDanhId: gd.id,
            hocVienId: entry.hocVienId,
            nguoiThanhToanId: gd.nguoiThanhToanId,
            trangThai: entry.trangThai,
            ghiChu: entry.ghiChu ?? null,
          },
          update: {
            ghiDanhId: gd.id,
            nguoiThanhToanId: gd.nguoiThanhToanId,
            trangThai: entry.trangThai,
            ghiChu: entry.ghiChu ?? null,
          },
        });
      }

      if (laCapNhatLai) {
        await tx.xacNhanBuoiHoc.deleteMany({
          where: { buoiHocId: id, nguoiThanhToanId: { notIn: nttIds } },
        });
      }

      await tx.nhatKyThayDoi.create({
        data: taoBanGhiNhatKy({
          taiKhoanId: user.id,
          hanhDong: laCapNhatLai
            ? HanhDongBuoiHoc.CAP_NHAT_DIEM_DANH
            : HanhDongBuoiHoc.DIEM_DANH_BUOI_HOC,
          loaiDoiTuong: LOAI_DOI_TUONG_BUOI_HOC,
          maBanGhi: buoi.ma,
          truong: 'diemDanh',
          giaTriCu: { trangThai: buoi.trangThai },
          giaTriMoi: {
            trangThai: 'DA_DIEN_RA',
            soHocVien: dto.diemDanh.length,
          },
        }),
      });

      return this.layChiTietTrongTx(tx, id, user);
    });
  }

  async confirm(
    id: number,
    dto: ConfirmSessionDto,
    user: AuthUser,
  ): Promise<SessionDetailDto> {
    if (
      user.vaiTro === VaiTro.PHU_HUYNH &&
      dto.nguoiThanhToanId !== undefined
    ) {
      throw new BadRequestException(
        'Phụ huynh không được truyền nguoiThanhToanId',
      );
    }

    const bayGio = new Date();
    // Commit chuyển đổi quá hạn 48h trước $transaction để không bị rollback khi ném 409.
    await this.tuDongXacNhanQuaHan48Gio(this.prisma, bayGio, id);

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "BuoiHoc" WHERE id = ${id} FOR UPDATE`;

      const buoi = await tx.buoiHoc.findUnique({
        where: { id },
        select: {
          id: true,
          ma: true,
          trangThai: true,
          diemDanh: {
            select: {
              nguoiThanhToanId: true,
              chiTietPhieuHocPhi: {
                select: { phieuHocPhi: { select: { trangThai: true } } },
              },
            },
          },
        },
      });
      if (!buoi) {
        throw new NotFoundException('Không tìm thấy buổi học');
      }
      if (buoi.trangThai !== 'DA_DIEN_RA') {
        throw new ConflictException(
          'Chỉ có thể xác nhận hoặc phản đối buổi học đã diễn ra',
        );
      }

      const xacNhanChoXuLy = await tx.xacNhanBuoiHoc.findMany({
        where: {
          buoiHocId: id,
          trangThai: 'CHUA_XAC_NHAN',
          ...(user.vaiTro === VaiTro.PHU_HUYNH
            ? { nguoiThanhToan: nguoiThanhToanCuaMinh(user.id) }
            : dto.nguoiThanhToanId !== undefined
              ? { nguoiThanhToanId: dto.nguoiThanhToanId }
              : {}),
        },
        select: { id: true, nguoiThanhToanId: true },
      });

      if (xacNhanChoXuLy.length === 0) {
        throw new ConflictException(
          'Không còn bản ghi xác nhận nào ở trạng thái chờ phản hồi (có thể đã xác nhận, phản đối hoặc tự động xác nhận quá 48 giờ)',
        );
      }

      const targetNttIds = new Set(
        xacNhanChoXuLy.map((xn) => xn.nguoiThanhToanId),
      );
      const daKhoaHocPhi = buoi.diemDanh.some(
        (dd) =>
          targetNttIds.has(dd.nguoiThanhToanId) &&
          laPhieuHocPhiDaKhoa(dd.chiTietPhieuHocPhi?.phieuHocPhi.trangThai),
      );
      if (daKhoaHocPhi) {
        throw new ConflictException(
          'Học phí của buổi học đã bị khóa, không thể xác nhận hoặc phản đối',
        );
      }

      const targetIds = xacNhanChoXuLy.map((xn) => xn.id);
      const laPhanDoi = dto.hanhDong === PhanHoiXacNhanPhuHuynh.PHAN_DOI;
      const capNhat = await tx.xacNhanBuoiHoc.updateMany({
        where: { id: { in: targetIds }, trangThai: 'CHUA_XAC_NHAN' },
        data: {
          trangThai: dto.hanhDong,
          thoiDiemPhanHoi: bayGio,
          noiDungPhanDoi: laPhanDoi ? (dto.noiDungPhanDoi ?? null) : null,
        },
      });
      if (capNhat.count !== targetIds.length) {
        throw new ConflictException(
          'Trạng thái xác nhận vừa thay đổi đồng thời, vui lòng tải lại',
        );
      }

      await tx.nhatKyThayDoi.create({
        data: taoBanGhiNhatKy({
          taiKhoanId: user.id,
          hanhDong: laPhanDoi
            ? HanhDongBuoiHoc.PHU_HUYNH_PHAN_DOI
            : HanhDongBuoiHoc.PHU_HUYNH_XAC_NHAN,
          loaiDoiTuong: LOAI_DOI_TUONG_BUOI_HOC,
          maBanGhi: buoi.ma,
          truong: 'xacNhan',
          giaTriCu: { trangThai: 'CHUA_XAC_NHAN' },
          giaTriMoi: { trangThai: dto.hanhDong },
          lyDo: laPhanDoi ? dto.noiDungPhanDoi : undefined,
        }),
      });

      return this.layChiTietTrongTx(tx, id, user);
    });
  }

  async reportLeave(
    id: number,
    dto: ReportLeaveDto,
    user: AuthUser,
  ): Promise<SessionDetailDto> {
    let benNghi: BenNghi;
    if (user.vaiTro === VaiTro.DIEU_PHOI) {
      if (!dto.benNghi) {
        throw new BadRequestException(
          'Nhân viên điều phối báo nghỉ hộ bắt buộc phải truyền benNghi',
        );
      }
      benNghi = dto.benNghi;
    } else {
      if (dto.benNghi !== undefined) {
        throw new BadRequestException(
          'Gia sư và phụ huynh không được truyền trường benNghi khi tự báo nghỉ',
        );
      }
      benNghi =
        user.vaiTro === VaiTro.GIA_SU ? BenNghi.GIA_SU : BenNghi.HOC_VIEN;
    }

    const bayGio = new Date();

    return this.prisma.$transaction(async (tx) => {
      const info = await tx.buoiHoc.findUnique({
        where: { id },
        select: { id: true, lopHocId: true },
      });
      if (!info) {
        throw new NotFoundException('Không tìm thấy buổi học');
      }

      await tx.$queryRaw`SELECT id FROM "LopHoc" WHERE id = ${info.lopHocId} FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM "BuoiHoc" WHERE id = ${id} FOR UPDATE`;

      const buoi = await tx.buoiHoc.findUnique({
        where: { id },
        select: {
          id: true,
          ma: true,
          loai: true,
          trangThai: true,
          thoiGianBatDau: true,
          ketQuaHocThu: true,
          lopHoc: {
            select: {
              trangThai: true,
              ghiDanh: {
                select: {
                  id: true,
                  nguoiThanhToanId: true,
                  trangThai: true,
                  hieuLucTuNgay: true,
                  hieuLucDenNgay: true,
                  nguoiThanhToan: {
                    select: {
                      id: true,
                      phuHuynh: { select: { taiKhoanId: true } },
                      hocVien: {
                        select: {
                          taiKhoanId: true,
                          phuHuynh: { select: { taiKhoanId: true } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });
      if (!buoi) {
        throw new NotFoundException('Không tìm thấy buổi học');
      }

      if (
        buoi.lopHoc.trangThai === 'KET_THUC' ||
        buoi.lopHoc.trangThai === 'HUY'
      ) {
        throw new ConflictException(
          `Không thể báo nghỉ khi lớp ở trạng thái ${buoi.lopHoc.trangThai}`,
        );
      }
      if (buoi.ketQuaHocThu !== null) {
        throw new ConflictException('Buổi học thử đã có kết quả');
      }
      if (buoi.trangThai !== 'CHUA_DIEN_RA' || bayGio >= buoi.thoiGianBatDau) {
        throw new ConflictException(
          'Chỉ có thể báo nghỉ cho buổi học đang CHUA_DIEN_RA và chưa tới giờ bắt đầu',
        );
      }

      if (user.vaiTro === VaiTro.PHU_HUYNH) {
        const ngayBuoi = homNayTaiVietNam(buoi.thoiGianBatDau);
        const ghiDanhHieuLuc = ghiDanhHieuLucChoBuoi(
          buoi.lopHoc.ghiDanh,
          buoi.loai as LoaiBuoiHoc,
          ngayBuoi,
        );
        const cacNttIds = new Set(
          ghiDanhHieuLuc.map((gd) => gd.nguoiThanhToanId),
        );
        if (
          ghiDanhHieuLuc.length === 0 ||
          cacNttIds.size !== 1 ||
          !taiKhoanSoHuuNguoiThanhToan(
            ghiDanhHieuLuc[0].nguoiThanhToan,
            user.id,
          )
        ) {
          throw new ConflictException(
            'Phụ huynh không thể tự báo nghỉ cả buổi cho lớp nhóm có nhiều người thanh toán; vui lòng liên hệ điều phối hoặc gia sư điểm danh vắng cá nhân',
          );
        }
      }

      const ts = await docThamSo(tx, [
        'hoc_vien_bao_nghi_truoc_gio',
        'gia_su_bao_nghi_truoc_gio',
      ]);
      const trangThaiMoi = phanLoaiBaoNghi(
        buoi.thoiGianBatDau,
        bayGio,
        benNghi,
        {
          hocVienGio: soNguyenDuong(
            'hoc_vien_bao_nghi_truoc_gio',
            ts.hoc_vien_bao_nghi_truoc_gio,
          ),
          giaSuGio: soNguyenDuong(
            'gia_su_bao_nghi_truoc_gio',
            ts.gia_su_bao_nghi_truoc_gio,
          ),
        },
      );

      await tx.buoiHoc.update({
        where: { id },
        data: {
          trangThai: trangThaiMoi,
          benNghi,
          lyDoNghi: dto.lyDoNghi,
          thoiDiemBaoNghi: bayGio,
        },
      });

      await tx.nhatKyThayDoi.create({
        data: taoBanGhiNhatKy({
          taiKhoanId: user.id,
          hanhDong: HanhDongBuoiHoc.BAO_NGHI_BUOI_HOC,
          loaiDoiTuong: LOAI_DOI_TUONG_BUOI_HOC,
          maBanGhi: buoi.ma,
          truong: 'trangThai',
          giaTriCu: { trangThai: buoi.trangThai },
          giaTriMoi: { trangThai: trangThaiMoi, benNghi },
          lyDo: dto.lyDoNghi,
        }),
      });

      return this.layChiTietTrongTx(tx, id, user);
    });
  }

  async createMakeup(
    id: number,
    dto: CreateMakeupSessionDto,
    user: AuthUser,
  ): Promise<CreateMakeupSessionResponseDto> {
    const bayGio = new Date();
    try {
      return await thuLaiKhiTrungMa(() =>
        this.prisma.$transaction(async (tx) => {
          const info = await tx.buoiHoc.findUnique({
            where: { id },
            select: { id: true, lopHocId: true },
          });
          if (!info) {
            throw new NotFoundException('Không tìm thấy buổi học gốc');
          }

          await tx.$queryRaw`SELECT id FROM "LopHoc" WHERE id = ${info.lopHocId} FOR UPDATE`;

          const buoiGoc = await tx.buoiHoc.findUnique({
            where: { id },
            select: {
              id: true,
              ma: true,
              lopHocId: true,
              loai: true,
              trangThai: true,
              benNghi: true,
              thoiGianBatDau: true,
              thoiGianKetThuc: true,
              cacBuoiHocBu: { select: { id: true, trangThai: true } },
              lopHoc: {
                select: {
                  id: true,
                  trangThai: true,
                  hinhThuc: true,
                  diaDiem: true,
                  thoiLuongPhut: true,
                  phanCong: {
                    where: { loai: 'CHINH' },
                    select: {
                      id: true,
                      giaSuId: true,
                      hieuLucTuNgay: true,
                      hieuLucDenNgay: true,
                      giaSu: { select: { id: true, hoTen: true } },
                    },
                  },
                  ghiDanh: {
                    where: { trangThai: 'DANG_HOC' },
                    select: {
                      id: true,
                      hocVienId: true,
                      trangThai: true,
                      hieuLucTuNgay: true,
                      hieuLucDenNgay: true,
                      hocVien: { select: { id: true, hoTen: true } },
                    },
                  },
                },
              },
            },
          });
          if (!buoiGoc) {
            throw new NotFoundException('Không tìm thấy buổi học gốc');
          }

          const { batDau, ketThuc } = tinhKhungGioBuoiBu({
            ngay: dto.ngay,
            gioBatDau: dto.gioBatDau,
            gioKetThuc: dto.gioKetThuc,
            thoiLuongPhutLop: buoiGoc.lopHoc.thoiLuongPhut,
          });

          if (batDau < bayGio) {
            throw new BadRequestException(
              'Thời gian buổi học bù không được ở quá khứ',
            );
          }
          if (batDau < buoiGoc.thoiGianKetThuc) {
            throw new BadRequestException(
              'Thời gian bắt đầu buổi học bù phải sau thời điểm kết thúc buổi học gốc',
            );
          }

          if (buoiGoc.lopHoc.trangThai !== 'DANG_HOC') {
            throw taoLoiTrungLich(
              MaLoiTrungLich.TRANG_THAI_KHONG_HOP_LE,
              `Chỉ được tạo buổi học bù khi lớp đang ở trạng thái DANG_HOC (hiện tại: ${buoiGoc.lopHoc.trangThai})`,
            );
          }
          if (buoiGoc.loai !== 'THUONG') {
            throw taoLoiTrungLich(
              MaLoiTrungLich.TRANG_THAI_KHONG_HOP_LE,
              'Chỉ được tạo buổi học bù cho buổi học loại THUONG',
            );
          }
          const duDieuKienNghi =
            buoiGoc.trangThai === 'NGHI_CO_PHEP' ||
            (buoiGoc.trangThai === 'NGHI_KHONG_PHEP' &&
              buoiGoc.benNghi === 'GIA_SU');
          if (!duDieuKienNghi) {
            throw taoLoiTrungLich(
              MaLoiTrungLich.TRANG_THAI_KHONG_HOP_LE,
              'Buổi gốc chỉ được học bù khi NGHI_CO_PHEP hoặc NGHI_KHONG_PHEP do GIA_SU nghỉ',
            );
          }
          if (buoiGoc.cacBuoiHocBu.some((b) => b.trangThai !== 'HUY')) {
            throw taoLoiTrungLich(
              MaLoiTrungLich.TRANG_THAI_KHONG_HOP_LE,
              'Buổi gốc đã có buổi học bù đang mở',
            );
          }

          const ts = await docThamSo(tx, ['day_bu_han_ngay']);
          const hanNgay = soNguyenDuong('day_bu_han_ngay', ts.day_bu_han_ngay);
          const ngayBuoiGoc = homNayTaiVietNam(buoiGoc.thoiGianBatDau);
          if (!kiemTraHanHocBu(ngayBuoiGoc, dto.ngay, hanNgay)) {
            throw taoLoiTrungLich(
              MaLoiTrungLich.TRANG_THAI_KHONG_HOP_LE,
              `Buổi học bù phải nằm trong hạn ${hanNgay} ngày kể từ ngày buổi gốc (${ngayBuoiGoc})`,
            );
          }

          const phanCong = buoiGoc.lopHoc.phanCong.find((pc) =>
            trongHieuLuc(
              {
                tuNgay: dateSangNgay(pc.hieuLucTuNgay),
                denNgay: pc.hieuLucDenNgay
                  ? dateSangNgay(pc.hieuLucDenNgay)
                  : null,
              },
              dto.ngay,
            ),
          );
          if (!phanCong) {
            throw taoLoiTrungLich(
              MaLoiTrungLich.TRANG_THAI_KHONG_HOP_LE,
              `Không tìm thấy phân công chính hiệu lực tại ngày ${dto.ngay}`,
            );
          }

          const ghiDanhHieuLuc = ghiDanhHieuLucChoBuoi(
            buoiGoc.lopHoc.ghiDanh,
            LoaiBuoiHoc.HOC_BU,
            dto.ngay,
          );
          const hocVien = ghiDanhHieuLuc.map((gd) => gd.hocVien);

          await tx.$queryRaw`SELECT id FROM "GiaSu" WHERE id = ${phanCong.giaSuId} FOR UPDATE`;
          const hocVienIds = [...new Set(hocVien.map((hv) => hv.id))].sort(
            (a, b) => a - b,
          );
          if (hocVienIds.length > 0) {
            await tx.$queryRaw`SELECT id FROM "HocVien" WHERE id IN (${Prisma.join(hocVienIds)}) ORDER BY id FOR UPDATE`;
          }

          const canhBao =
            await this.classSchedulesService.kiemTraTrungLichTrongTx(tx, {
              slots: [{ thoiGianBatDau: batDau, thoiGianKetThuc: ketThuc }],
              giaSu: phanCong.giaSu,
              hocVien,
              hinhThucLop: buoiGoc.lopHoc.hinhThuc as HinhThucHoc,
              diaDiemLop: buoiGoc.lopHoc.diaDiem,
            });

          const maHienCo = (
            await tx.buoiHoc.findMany({ select: { ma: true } })
          ).map((r) => r.ma);
          const maMoi = maTiepTheo('BH', 6, maHienCo);

          const buoiMoi = await tx.buoiHoc.create({
            data: {
              ma: maMoi,
              lopHocId: buoiGoc.lopHocId,
              giaSuThucDayId: phanCong.giaSuId,
              phanCongThucDayId: phanCong.id,
              thoiGianBatDau: batDau,
              thoiGianKetThuc: ketThuc,
              loai: 'HOC_BU',
              trangThai: 'CHUA_DIEN_RA',
              buoiGocId: buoiGoc.id,
            },
            select: { id: true },
          });

          await tx.nhatKyThayDoi.create({
            data: taoBanGhiNhatKy({
              taiKhoanId: user.id,
              hanhDong: HanhDongBuoiHoc.TAO_BUOI_HOC_BU,
              loaiDoiTuong: LOAI_DOI_TUONG_BUOI_HOC,
              maBanGhi: maMoi,
              truong: 'buoiHoc',
              giaTriMoi: {
                buoiGocId: buoiGoc.id,
                maBuoiGoc: buoiGoc.ma,
                thoiGianBatDau: batDau.toISOString(),
                thoiGianKetThuc: ketThuc.toISOString(),
              },
            }),
          });

          const buoiHoc = await this.layChiTietTrongTx(tx, buoiMoi.id, user);
          return { buoiHoc, canhBao };
        }),
      );
    } catch (error) {
      if (laLoiTrungLichDb23P01(error)) {
        throw taoLoiTrungLich(
          MaLoiTrungLich.LICH_TRUNG_DB,
          'Lịch buổi học bù bị trùng với buổi học khác của gia sư (ràng buộc DB)',
        );
      }
      if (
        maLoiPrisma(error) === 'P2002' &&
        truongBiTrung(error).includes('thoiGianBatDau')
      ) {
        throw taoLoiTrungLich(
          MaLoiTrungLich.LICH_TRUNG_DB,
          'Lớp học đã có buổi học trùng thời điểm bắt đầu này',
        );
      }
      throw error;
    }
  }

  async updateStatus(
    id: number,
    dto: UpdateSessionStatusDto,
    user: AuthUser,
  ): Promise<SessionDetailDto> {
    const bayGio = new Date();
    try {
      return await this.prisma.$transaction(async (tx) => {
        const daKhoa = await this.khoaTaiChinhVaBuoi(tx, id, {
          khoaLichKhiHoiSinh:
            dto.trangThai === TrangThaiBuoiHocDieuChinh.CHUA_DIEN_RA,
        });

        const buoi = await tx.buoiHoc.findUnique({
          where: { id },
          select: {
            id: true,
            ma: true,
            lopHocId: true,
            giaSuThucDayId: true,
            loai: true,
            trangThai: true,
            thoiGianBatDau: true,
            thoiGianKetThuc: true,
            ketQuaHocThu: true,
            giaSuThucDay: { select: { id: true, hoTen: true } },
            buoiGoc: {
              select: {
                id: true,
                trangThai: true,
                benNghi: true,
                cacBuoiHocBu: { select: { id: true, trangThai: true } },
              },
            },
            cacBuoiHocBu: { select: { id: true, trangThai: true } },
            lopHoc: {
              select: {
                id: true,
                trangThai: true,
                hinhThuc: true,
                diaDiem: true,
                ghiDanh: {
                  select: {
                    id: true,
                    hocVienId: true,
                    trangThai: true,
                    hieuLucTuNgay: true,
                    hieuLucDenNgay: true,
                    hocVien: { select: { id: true, hoTen: true } },
                  },
                },
              },
            },
            chiTietBangThuLao: {
              select: {
                bangThuLaoId: true,
                bangThuLao: { select: { trangThai: true } },
              },
            },
            diemDanh: {
              select: {
                id: true,
                chiTietPhieuHocPhi: {
                  select: {
                    phieuHocPhiId: true,
                    phieuHocPhi: { select: { trangThai: true } },
                  },
                },
              },
            },
          },
        });
        if (!buoi) {
          throw new NotFoundException('Không tìm thấy buổi học');
        }

        this.kiemTraToctouTaiChinh(daKhoa, {
          phieuHocPhiIds: buoi.diemDanh
            .map((d) => d.chiTietPhieuHocPhi?.phieuHocPhiId)
            .filter((pid): pid is number => pid != null),
          bangThuLaoId: buoi.chiTietBangThuLao?.bangThuLaoId ?? null,
        });

        const daKhoaTaiChinh =
          laBangThuLaoDaKhoa(buoi.chiTietBangThuLao?.bangThuLao.trangThai) ||
          buoi.diemDanh.some((dd) =>
            laPhieuHocPhiDaKhoa(dd.chiTietPhieuHocPhi?.phieuHocPhi.trangThai),
          );
        if (daKhoaTaiChinh) {
          throw new ConflictException(
            'Buổi học đã khóa tài chính, không thể điều chỉnh trạng thái',
          );
        }
        if (buoi.ketQuaHocThu !== null) {
          throw new ConflictException(
            'Buổi học thử đã có kết quả, không thể điều chỉnh trạng thái',
          );
        }
        if (
          buoi.trangThai === dto.trangThai ||
          (buoi.trangThai === 'CHO_XAC_NHAN' &&
            dto.trangThai === TrangThaiBuoiHocDieuChinh.CHUA_DIEN_RA)
        ) {
          throw new ConflictException(
            `Buổi học đã đang ở trạng thái ${buoi.trangThai}`,
          );
        }
        if (buoi.cacBuoiHocBu.some((b) => b.trangThai !== 'HUY')) {
          throw new ConflictException(
            'Buổi học đã có buổi học bù đang mở, vui lòng hủy buổi học bù trước',
          );
        }

        const laHoiSinhTuKhongChiemLich =
          dto.trangThai === TrangThaiBuoiHocDieuChinh.CHUA_DIEN_RA &&
          (buoi.trangThai === 'HUY' ||
            buoi.trangThai === 'NGHI_CO_PHEP' ||
            buoi.trangThai === 'NGHI_KHONG_PHEP');

        if (laHoiSinhTuKhongChiemLich) {
          if (
            buoi.lopHoc.trangThai === 'KET_THUC' ||
            buoi.lopHoc.trangThai === 'HUY'
          ) {
            throw new ConflictException(
              `Không thể khôi phục buổi học khi lớp ở trạng thái ${buoi.lopHoc.trangThai}`,
            );
          }

          if (buoi.loai === 'HOC_BU') {
            const buoiGocHopLe =
              buoi.buoiGoc !== null &&
              (buoi.buoiGoc.trangThai === 'NGHI_CO_PHEP' ||
                (buoi.buoiGoc.trangThai === 'NGHI_KHONG_PHEP' &&
                  buoi.buoiGoc.benNghi === 'GIA_SU'));
            const coBuoiBuKhacDangMo =
              buoi.buoiGoc?.cacBuoiHocBu.some(
                (b) => b.id !== id && b.trangThai !== 'HUY',
              ) ?? false;
            if (!buoiGocHopLe || coBuoiBuKhacDangMo) {
              throw new ConflictException(
                'Không thể khôi phục buổi học bù vì buổi gốc không còn đủ điều kiện hoặc đã có buổi học bù khác đang mở',
              );
            }
          }

          const ngayBuoi = homNayTaiVietNam(buoi.thoiGianBatDau);
          const ghiDanhHieuLuc = ghiDanhHieuLucChoBuoi(
            buoi.lopHoc.ghiDanh,
            buoi.loai as LoaiBuoiHoc,
            ngayBuoi,
          );
          const hocVien = ghiDanhHieuLuc.map((gd) => gd.hocVien);

          try {
            await this.classSchedulesService.kiemTraTrungLichTrongTx(tx, {
              slots: [
                {
                  thoiGianBatDau: buoi.thoiGianBatDau,
                  thoiGianKetThuc: buoi.thoiGianKetThuc,
                },
              ],
              giaSu: buoi.giaSuThucDay,
              hocVien,
              hinhThucLop: buoi.lopHoc.hinhThuc as HinhThucHoc,
              diaDiemLop: buoi.lopHoc.diaDiem,
              excludeBuoiIds: [id],
            });
          } catch (err) {
            if (err instanceof ConflictException) {
              const resp = err.getResponse();
              const msg =
                typeof resp === 'object' &&
                resp !== null &&
                'message' in resp &&
                typeof (resp as { message: unknown }).message === 'string'
                  ? (resp as { message: string }).message
                  : 'Không thể khôi phục buổi học vì bị trùng lịch';
              throw new ConflictException(msg);
            }
            throw err;
          }
        }

        await this.goChiTietBanNhapVaTinhLai(tx, id);
        await tx.diemDanh.deleteMany({ where: { buoiHocId: id } });
        await tx.xacNhanBuoiHoc.deleteMany({ where: { buoiHocId: id } });

        const trangThaiLuu =
          dto.trangThai === TrangThaiBuoiHocDieuChinh.CHUA_DIEN_RA &&
          buoi.thoiGianKetThuc <= bayGio
            ? 'CHO_XAC_NHAN'
            : dto.trangThai;
        const laNghi =
          dto.trangThai === TrangThaiBuoiHocDieuChinh.NGHI_CO_PHEP ||
          dto.trangThai === TrangThaiBuoiHocDieuChinh.NGHI_KHONG_PHEP;

        await tx.buoiHoc.update({
          where: { id },
          data: {
            trangThai: trangThaiLuu,
            noiDungDaDay: null,
            baiTap: null,
            nhanXet: null,
            thuLaoSnapshot: null,
            kyThuLao: null,
            benNghi: laNghi ? (dto.benNghi ?? null) : null,
            lyDoNghi: laNghi ? dto.lyDo : null,
            thoiDiemBaoNghi: laNghi ? bayGio : null,
          },
        });

        await tx.nhatKyThayDoi.create({
          data: taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongBuoiHoc.DIEU_CHINH_TRANG_THAI_BUOI_HOC,
            loaiDoiTuong: LOAI_DOI_TUONG_BUOI_HOC,
            maBanGhi: buoi.ma,
            truong: 'trangThai',
            giaTriCu: { trangThai: buoi.trangThai },
            giaTriMoi: {
              trangThai: trangThaiLuu,
              benNghi: laNghi ? dto.benNghi : null,
            },
            lyDo: dto.lyDo,
          }),
        });

        return this.layChiTietTrongTx(tx, id, user);
      });
    } catch (error) {
      if (laLoiTrungLichDb23P01(error)) {
        throw new ConflictException(
          'Không thể khôi phục buổi học vì trùng lịch với buổi khác của gia sư',
        );
      }
      throw error;
    }
  }

  async resolveDispute(
    id: number,
    nguoiThanhToanId: number,
    dto: ResolveDisputeDto,
    user: AuthUser,
  ): Promise<SessionDetailDto> {
    const bayGio = new Date();

    return this.prisma.$transaction(async (tx) => {
      const nhanVien = await tx.nhanVien.findUnique({
        where: { taiKhoanId: user.id },
        select: { id: true },
      });
      if (!nhanVien) {
        throw new ForbiddenException(
          'Tài khoản hiện tại chưa gắn hồ sơ nhân viên',
        );
      }

      const daKhoa = await this.khoaTaiChinhVaBuoi(tx, id, {
        nguoiThanhToanIds: [nguoiThanhToanId],
      });

      const buoi = await tx.buoiHoc.findUnique({
        where: { id },
        select: {
          id: true,
          ma: true,
          chiTietBangThuLao: {
            select: {
              bangThuLaoId: true,
              bangThuLao: { select: { trangThai: true } },
            },
          },
          diemDanh: {
            where: { nguoiThanhToanId },
            select: {
              id: true,
              hocVienId: true,
              nguoiThanhToanId: true,
              chiTietPhieuHocPhi: {
                select: {
                  phieuHocPhiId: true,
                  phieuHocPhi: { select: { trangThai: true } },
                },
              },
            },
          },
        },
      });
      if (!buoi) {
        throw new NotFoundException('Không tìm thấy buổi học');
      }

      const diemDanhCuaNtt = buoi.diemDanh.filter(
        (dd) => dd.nguoiThanhToanId === nguoiThanhToanId,
      );

      this.kiemTraToctouTaiChinh(daKhoa, {
        phieuHocPhiIds: diemDanhCuaNtt
          .map((d) => d.chiTietPhieuHocPhi?.phieuHocPhiId)
          .filter((pid): pid is number => pid != null),
        bangThuLaoId: buoi.chiTietBangThuLao?.bangThuLaoId ?? null,
      });

      const xacNhan = await tx.xacNhanBuoiHoc.findUnique({
        where: {
          buoiHocId_nguoiThanhToanId: { buoiHocId: id, nguoiThanhToanId },
        },
        select: { id: true, trangThai: true },
      });
      if (!xacNhan) {
        throw new NotFoundException(
          'Không tìm thấy bản ghi xác nhận của người thanh toán trên buổi học này',
        );
      }
      if (xacNhan.trangThai !== 'PHAN_DOI') {
        throw new ConflictException(
          `Bản ghi xác nhận không ở trạng thái PHAN_DOI (hiện tại: ${xacNhan.trangThai})`,
        );
      }

      const daKhoaThuLao = laBangThuLaoDaKhoa(
        buoi.chiTietBangThuLao?.bangThuLao.trangThai,
      );
      const daKhoaHocPhi = diemDanhCuaNtt.some((dd) =>
        laPhieuHocPhiDaKhoa(dd.chiTietPhieuHocPhi?.phieuHocPhi.trangThai),
      );
      if (daKhoaThuLao || daKhoaHocPhi) {
        throw new ConflictException(
          'Học phí của người thanh toán này hoặc bảng thù lao buổi học đã bị khóa',
        );
      }

      if (dto.huongXuLy === HuongXuLyPhanDoi.DIEU_CHINH_DIEM_DANH) {
        const mapDiemDanh = new Map(
          diemDanhCuaNtt.map((dd) => [dd.hocVienId, dd]),
        );
        const entries = dto.diemDanh ?? [];
        for (const entry of entries) {
          if (!mapDiemDanh.has(entry.hocVienId)) {
            throw new BadRequestException(
              `Học viên ID ${entry.hocVienId} không thuộc người thanh toán ${nguoiThanhToanId} trên buổi học này`,
            );
          }
        }

        await this.goChiTietBanNhapVaTinhLai(
          tx,
          id,
          diemDanhCuaNtt.map((dd) => dd.id),
        );

        for (const entry of entries) {
          const dd = mapDiemDanh.get(entry.hocVienId)!;
          await tx.diemDanh.update({
            where: { id: dd.id },
            data: {
              trangThai: entry.trangThai,
              ...(entry.ghiChu !== undefined ? { ghiChu: entry.ghiChu } : {}),
            },
          });
        }
      }

      await tx.xacNhanBuoiHoc.update({
        where: { id: xacNhan.id },
        data: {
          trangThai: 'DA_XAC_NHAN',
          nhanVienXuLyId: nhanVien.id,
          thoiDiemXuLy: bayGio,
          lyDoXuLy: dto.lyDoXuLy,
        },
      });

      await tx.nhatKyThayDoi.create({
        data: taoBanGhiNhatKy({
          taiKhoanId: user.id,
          hanhDong: HanhDongBuoiHoc.XU_LY_PHAN_DOI_BUOI_HOC,
          loaiDoiTuong: LOAI_DOI_TUONG_BUOI_HOC,
          maBanGhi: buoi.ma,
          truong: 'xacNhan',
          giaTriCu: { trangThai: 'PHAN_DOI', nguoiThanhToanId },
          giaTriMoi: {
            trangThai: 'DA_XAC_NHAN',
            nguoiThanhToanId,
            huongXuLy: dto.huongXuLy,
          },
          lyDo: dto.lyDoXuLy,
        }),
      });

      return this.layChiTietTrongTx(tx, id, user);
    });
  }
}
