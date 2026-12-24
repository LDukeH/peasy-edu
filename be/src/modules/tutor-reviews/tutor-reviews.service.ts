import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { hocVienCuaMinh } from '../../common/auth/ownership.service.js';
import { maTiepTheo, thuLaiKhiTrungMa } from '../../common/ma-nghiep-vu.js';
import { khoangKyThang } from '../../common/ngay-gio.js';
import { taoBanGhiNhatKy, timTruongThayDoi } from '../../common/nhat-ky.js';
import { maLoiPrisma, truongBiTrung } from '../../common/prisma-errors.js';
import {
  docThamSo,
  soNguyenDuong,
} from '../../common/tham-so-nghiep-vu.js';
import type { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  cacKyGanNhat,
  docThamSoGanCo,
  kyDuocCham,
  tongHopDanhGia,
} from './quy-tac-danh-gia.js';
import {
  TUTOR_REVIEW_SELECT,
  toTutorReviewDto,
} from './tutor-review.mapper.js';
import type {
  CreateTutorReviewDto,
  UpdateTutorReviewDto,
} from './dto/save-tutor-review.dto.js';
import type { RespondTutorReviewDto } from './dto/respond-tutor-review.dto.js';
import type {
  PendingTutorReviewDto,
  PendingTutorReviewListDto,
  TutorReviewDto,
  TutorReviewListDto,
} from './dto/tutor-review.dto.js';
import type {
  TutorWarningDto,
  TutorWarningListDto,
  TutorWarningQueryDto,
} from './dto/tutor-warning.dto.js';

/** Điều kiện DiemDanh cho findPending và create (chung). */
function dieuKienDiemDanh(
  taiKhoanId: number,
  kyThang: string,
  lopHocId?: number,
  giaSuId?: number,
): Prisma.DiemDanhWhereInput {
  const { tu, den } = khoangKyThang(kyThang);
  return {
    trangThai: 'CO_MAT',
    ghiDanh: { hocVien: hocVienCuaMinh(taiKhoanId) },
    buoiHoc: {
      trangThai: 'DA_DIEN_RA',
      loai: { in: ['THUONG', 'HOC_BU'] },
      thoiGianBatDau: { gte: tu, lt: den },
      ...(giaSuId !== undefined && { giaSuThucDayId: giaSuId }),
    },
    ...(lopHocId !== undefined && { lopHocId }),
  };
}

const MA_TIEN_TO_DANH_GIA = 'DG';
const DO_RONG_MA = 5;
const LOAI_DOI_TUONG_DANH_GIA = 'DANH_GIA_GIA_SU';
const TRUONG_SUA_DANH_GIA = [
  'diemChuyenMon',
  'diemPhuongPhap',
  'diemDungGio',
  'diemThaiDo',
  'nhanXet',
] as const;

@Injectable()
export class TutorReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async findPending(
    user: AuthUser,
    bayGio: Date = new Date(),
  ): Promise<PendingTutorReviewListDto> {
    const kyThang = kyDuocCham(bayGio);

    const diemDanhRecords = await this.prisma.diemDanh.findMany({
      where: dieuKienDiemDanh(user.id, kyThang),
      select: {
        lopHocId: true,
        ghiDanh: { select: { hocVien: { select: { hoTen: true } } } },
        buoiHoc: {
          select: {
            giaSuThucDayId: true,
            giaSuThucDay: { select: { hoTen: true } },
            lopHoc: {
              select: {
                ma: true,
                monHoc: { select: { ten: true } },
              },
            },
          },
        },
      },
    });

    // Gom nhóm theo (lopHocId, giaSuId)
    type PairInfo = {
      lopHocId: number;
      maLop: string;
      tenMon: string;
      giaSuId: number;
      tenGiaSu: string;
      tenHocVien: Set<string>;
    };
    const pairsMap = new Map<string, PairInfo>();

    for (const dd of diemDanhRecords) {
      const giaSuId = dd.buoiHoc.giaSuThucDayId;
      const key = `${dd.lopHocId}:${giaSuId}`;
      if (!pairsMap.has(key)) {
        pairsMap.set(key, {
          lopHocId: dd.lopHocId,
          maLop: dd.buoiHoc.lopHoc.ma,
          tenMon: dd.buoiHoc.lopHoc.monHoc.ten,
          giaSuId,
          tenGiaSu: dd.buoiHoc.giaSuThucDay.hoTen,
          tenHocVien: new Set(),
        });
      }
      pairsMap.get(key)!.tenHocVien.add(dd.ghiDanh.hocVien.hoTen);
    }

    if (pairsMap.size === 0) {
      return { kyThang, items: [] };
    }

    // Lấy các cặp đã có đánh giá trong kỳ này từ user này
    const daDanhGia = await this.prisma.danhGiaGiaSu.findMany({
      where: {
        nguoiGuiTaiKhoanId: user.id,
        kyThang,
        lopHocId: { in: [...pairsMap.values()].map((p) => p.lopHocId) },
      },
      select: { lopHocId: true, giaSuId: true },
    });

    const daReviewKeys = new Set(
      daDanhGia.map((r) => `${r.lopHocId}:${r.giaSuId}`),
    );

    const items: PendingTutorReviewDto[] = [...pairsMap.entries()]
      .filter(([key]) => !daReviewKeys.has(key))
      .map(([, pair]) => ({
        lopHocId: pair.lopHocId,
        maLop: pair.maLop,
        tenMon: pair.tenMon,
        giaSuId: pair.giaSuId,
        tenGiaSu: pair.tenGiaSu,
        tenHocVien: [...pair.tenHocVien].sort(),
      }));

    return { kyThang, items };
  }

  async create(
    user: AuthUser,
    dto: CreateTutorReviewDto,
    bayGio: Date = new Date(),
  ): Promise<TutorReviewDto> {
    // AC-04: kiểm tra kỳ hợp lệ
    const kyHienTai = kyDuocCham(bayGio);
    if (dto.kyThang !== kyHienTai) {
      throw new BadRequestException(
        `Kỳ được chấm hiện tại là ${kyHienTai}, không thể gửi đánh giá cho kỳ ${dto.kyThang}`,
      );
    }

    // AC-04: kiểm tra có điểm danh hợp lệ
    const coDiemDanh = await this.prisma.diemDanh.count({
      where: dieuKienDiemDanh(user.id, dto.kyThang, dto.lopHocId, dto.giaSuId),
    });
    if (!coDiemDanh) {
      throw new ForbiddenException(
        'Không có điểm danh hợp lệ cho lớp học và gia sư này trong kỳ',
      );
    }

    const hanSuaNgay = await this.docHanSuaNgay();

    try {
      const created = await thuLaiKhiTrungMa(() =>
        this.prisma.$transaction(async (tx) => {
          // Khóa tuần tự các request gửi song song từ cùng một tài khoản
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(${user.id})`;

          const moiNhat = await tx.danhGiaGiaSu.findFirst({
            where: { ma: { startsWith: MA_TIEN_TO_DANH_GIA } },
            orderBy: { ma: 'desc' },
            select: { ma: true },
          });
          const ma = maTiepTheo(
            MA_TIEN_TO_DANH_GIA,
            DO_RONG_MA,
            moiNhat ? [moiNhat.ma] : [],
          );

          return tx.danhGiaGiaSu.create({
            data: {
              ma,
              lopHocId: dto.lopHocId,
              giaSuId: dto.giaSuId,
              nguoiGuiTaiKhoanId: user.id,
              kyThang: dto.kyThang,
              diemChuyenMon: dto.diemChuyenMon,
              diemPhuongPhap: dto.diemPhuongPhap,
              diemDungGio: dto.diemDungGio,
              diemThaiDo: dto.diemThaiDo,
              nhanXet: dto.nhanXet?.trim() || null,
              thoiDiemGui: bayGio,
            },
            select: TUTOR_REVIEW_SELECT,
          });
        }),
      );

      return toTutorReviewDto(created, hanSuaNgay);
    } catch (error) {
      if (
        maLoiPrisma(error) === 'P2002' &&
        !truongBiTrung(error).includes('ma')
      ) {
        throw new ConflictException(
          'Đánh giá cho lớp học và gia sư này trong kỳ đã được gửi',
        );
      }
      throw error;
    }
  }

  async findMine(
    user: AuthUser,
    query: PaginationQueryDto,
  ): Promise<TutorReviewListDto> {
    const hanSuaNgay = await this.docHanSuaNgay();
    return this.danhSachDanhGia({ nguoiGuiTaiKhoanId: user.id }, query, hanSuaNgay);
  }

  async findReceived(
    user: AuthUser,
    query: PaginationQueryDto,
  ): Promise<TutorReviewListDto> {
    const giaSu = await this.prisma.giaSu.findUnique({
      where: { taiKhoanId: user.id },
      select: { id: true },
    });
    if (!giaSu) {
      throw new NotFoundException('Tài khoản chưa liên kết hồ sơ gia sư');
    }
    const hanSuaNgay = await this.docHanSuaNgay();
    return this.danhSachDanhGia({ giaSuId: giaSu.id }, query, hanSuaNgay);
  }

  async respond(
    user: AuthUser,
    id: number,
    dto: RespondTutorReviewDto,
    bayGio: Date = new Date(),
  ): Promise<TutorReviewDto> {
    const hanSuaNgay = await this.docHanSuaNgay();

    const giaSu = await this.prisma.giaSu.findUnique({
      where: { taiKhoanId: user.id },
      select: { id: true },
    });
    if (!giaSu) {
      throw new NotFoundException('Tài khoản chưa liên kết hồ sơ gia sư');
    }

    const banGhi = await this.prisma.danhGiaGiaSu.findFirst({
      where: { id },
      select: { id: true, giaSuId: true },
    });
    if (!banGhi) {
      throw new NotFoundException(`Không tìm thấy đánh giá #${id}`);
    }

    if (banGhi.giaSuId !== giaSu.id) {
      throw new ForbiddenException('Bạn không có quyền phản hồi đánh giá này');
    }

    const { count } = await this.prisma.danhGiaGiaSu.updateMany({
      where: { id, giaSuId: giaSu.id, phanHoi: null },
      data: { phanHoi: dto.phanHoi, thoiDiemPhanHoi: bayGio },
    });
    if (count === 0) {
      throw new ConflictException('Đánh giá này đã được phản hồi');
    }

    const updated = await this.prisma.danhGiaGiaSu.findFirst({
      where: { id },
      select: TUTOR_REVIEW_SELECT,
    });
    return toTutorReviewDto(updated!, hanSuaNgay);
  }

  async findWarnings(
    query: TutorWarningQueryDto,
    bayGio: Date = new Date(),
  ): Promise<TutorWarningListDto> {
    const thamSoBanGhi = await docThamSo(this.prisma, [
      'gia_su_dieu_kien_gan_co',
      'danh_gia_khong_tot_diem_toi_da',
    ] as const);
    const thamSo = docThamSoGanCo(
      thamSoBanGhi.gia_su_dieu_kien_gan_co,
      thamSoBanGhi.danh_gia_khong_tot_diem_toi_da,
    );

    const cacKy = cacKyGanNhat(bayGio, thamSo.soThang);

    const banGhi = await this.prisma.danhGiaGiaSu.findMany({
      where: {
        kyThang: { in: cacKy },
        ...(query.giaSuId !== undefined && { giaSuId: query.giaSuId }),
      },
      select: {
        giaSuId: true,
        diemChuyenMon: true,
        diemPhuongPhap: true,
        diemDungGio: true,
        diemThaiDo: true,
      },
    });

    // Gom nhóm theo giaSuId
    const nhomTheoGiaSu = new Map<number, typeof banGhi>();
    for (const bg of banGhi) {
      let nhom = nhomTheoGiaSu.get(bg.giaSuId);
      if (!nhom) {
        nhom = [];
        nhomTheoGiaSu.set(bg.giaSuId, nhom);
      }
      nhom.push(bg);
    }

    const items: TutorWarningDto[] = [];
    for (const [giaSuId, dsDanhGia] of nhomTheoGiaSu) {
      const tongHop = tongHopDanhGia(dsDanhGia, thamSo);
      items.push({ giaSuId, ...tongHop });
    }

    return { cacKy, items };
  }

  /** Đọc hanSuaNgay từ tham số nghiệp vụ. */
  private async docHanSuaNgay(): Promise<number> {
    const thamSo = await docThamSo(this.prisma, ['danh_gia_han_sua_ngay'] as const);
    return soNguyenDuong('danh_gia_han_sua_ngay', thamSo.danh_gia_han_sua_ngay);
  }

  /** Truy vấn danh sách đánh giá có phân trang, dùng chung cho findMine và findReceived. */
  private async danhSachDanhGia(
    where: Prisma.DanhGiaGiaSuWhereInput,
    query: PaginationQueryDto,
    hanSuaNgay: number,
  ): Promise<TutorReviewListDto> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const [items, total] = await Promise.all([
      this.prisma.danhGiaGiaSu.findMany({
        where,
        select: TUTOR_REVIEW_SELECT,
        orderBy: [{ thoiDiemGui: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.danhGiaGiaSu.count({ where }),
    ]);

    return {
      items: items.map((item) => toTutorReviewDto(item, hanSuaNgay)),
      total,
      page,
      pageSize,
    };
  }

  async update(
    user: AuthUser,
    id: number,
    dto: UpdateTutorReviewDto,
    bayGio: Date = new Date(),
  ): Promise<TutorReviewDto> {
    const hanSuaNgay = await this.docHanSuaNgay();

    const nhanXetMoi = dto.nhanXet?.trim() || null;

    const banGhiCuoiCung = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${user.id})`;

      const banGhi = await tx.danhGiaGiaSu.findFirst({
        where: { id },
        select: TUTOR_REVIEW_SELECT,
      });

      if (!banGhi) {
        throw new NotFoundException(`Không tìm thấy đánh giá #${id}`);
      }

      if (banGhi.nguoiGuiTaiKhoanId !== user.id) {
        throw new ForbiddenException('Bạn không có quyền sửa đánh giá này');
      }

      const hanSua = new Date(
        banGhi.thoiDiemGui.getTime() + hanSuaNgay * 24 * 60 * 60 * 1000,
      );
      if (bayGio > hanSua) {
        throw new ConflictException('Đánh giá đã quá hạn chỉnh sửa');
      }

      const soSanhMoi: Record<string, unknown> = {
        diemChuyenMon: dto.diemChuyenMon,
        diemPhuongPhap: dto.diemPhuongPhap,
        diemDungGio: dto.diemDungGio,
        diemThaiDo: dto.diemThaiDo,
        nhanXet: nhanXetMoi,
      };

      const thayDoi = timTruongThayDoi(
        banGhi as unknown as Record<string, unknown>,
        soSanhMoi,
        TRUONG_SUA_DANH_GIA,
      );

      if (thayDoi.length === 0) {
        return banGhi;
      }

      const capNhat = await tx.danhGiaGiaSu.update({
        where: { id },
        data: soSanhMoi as Prisma.DanhGiaGiaSuUpdateInput,
        select: TUTOR_REVIEW_SELECT,
      });

      await tx.nhatKyThayDoi.createMany({
        data: thayDoi.map((muc) =>
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: 'CAP_NHAT',
            loaiDoiTuong: LOAI_DOI_TUONG_DANH_GIA,
            maBanGhi: banGhi.ma,
            truong: muc.truong,
            giaTriCu: muc.giaTriCu,
            giaTriMoi: muc.giaTriMoi,
          }),
        ),
      });

      return capNhat;
    });

    return toTutorReviewDto(banGhiCuoiCung, hanSuaNgay);
  }
}
