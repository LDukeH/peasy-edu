import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { TrangThaiTaiKhoan } from '../../common/enums/tai-khoan.enum.js';
import { HinhThucHoc, TrangThaiYeuCau } from '../../common/enums/yeu-cau.enum.js';
import { maTiepTheo, thuLaiKhiTrungMa } from '../../common/ma-nghiep-vu.js';
import { taoBanGhiNhatKy, timTruongThayDoi } from '../../common/nhat-ky.js';
import { maLoiPrisma, truongBiTrung } from '../../common/prisma-errors.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateParentDto } from './dto/create-parent.dto.js';
import type { ListParentsQueryDto } from './dto/list-parents-query.dto.js';
import type { ParentListResponseDto } from './dto/parent-list-response.dto.js';
import type { ParentDetailDto } from './dto/parent.dto.js';
import type { UpdateParentDto } from './dto/update-parent.dto.js';
import {
  PHU_HUYNH_CHI_TIET_INCLUDE,
  toParentDetailDto,
  toParentDto,
} from './parent.mapper.js';

export const LOAI_DOI_TUONG_PHU_HUYNH = 'PhuHuynh';

const TRUONG_SUA_DUOC = [
  'hoTen',
  'soDienThoai',
  'email',
  'zalo',
  'diaChi',
] as const;

function chuanHoaEmail(email: string | null | undefined): string | null | undefined {
  if (email === undefined) return undefined;
  if (email === null) return null;
  return email.trim().toLowerCase();
}

function chuyenLoiTrung(error: unknown): unknown {
  if (maLoiPrisma(error) !== 'P2002') return error;
  const truong = truongBiTrung(error);
  if (truong.includes('tenDangNhap')) {
    return new ConflictException(
      'Số điện thoại đã là tên đăng nhập của tài khoản khác',
    );
  }
  if (truong.includes('soDienThoai')) {
    return new ConflictException('Số điện thoại phụ huynh đã được sử dụng');
  }
  return new ConflictException('Dữ liệu phụ huynh đã tồn tại');
}

@Injectable()
export class ParentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateParentDto, user: AuthUser): Promise<ParentDetailDto> {
    const nhanVien = await this.prisma.nhanVien.findUnique({
      where: { taiKhoanId: user.id },
      select: { id: true, trangThai: true },
    });
    if (!nhanVien || nhanVien.trangThai !== TrangThaiTaiKhoan.HOAT_DONG) {
      throw new ForbiddenException(
        'Tài khoản điều phối không có hồ sơ nhân viên đang hoạt động',
      );
    }

    await this.kiemTraTrungSoDienThoai(dto.soDienThoai);
    const thoiDiem = new Date();
    const email = chuanHoaEmail(dto.email) ?? null;

    try {
      const taoMoi = await thuLaiKhiTrungMa(() =>
        this.prisma.$transaction(async (tx) => {
          const moiNhat = await tx.phuHuynh.findFirst({
            where: { ma: { startsWith: 'PH' } },
            orderBy: { id: 'desc' },
            select: { ma: true },
          });
          const ma = maTiepTheo('PH', 5, moiNhat ? [moiNhat.ma] : []);
          const ph = await tx.phuHuynh.create({
            data: {
              ma,
              hoTen: dto.hoTen.trim(),
              soDienThoai: dto.soDienThoai,
              email,
              zalo: dto.zalo?.trim() ?? null,
              diaChi: dto.diaChi?.trim() ?? null,
              kenhTiepNhan: dto.kenhTiepNhan?.trim() ?? null,
              ghiChu: dto.ghiChu ?? null,
              dongYXuLyDuLieu: true,
              thoiDiemGhiNhanDongY: thoiDiem,
              nguoiTaoId: nhanVien.id,
              nguoiThanhToan: { create: {} },
            },
            include: PHU_HUYNH_CHI_TIET_INCLUDE,
          });
          await tx.nhatKyThayDoi.create({
            data: taoBanGhiNhatKy({
              taiKhoanId: user.id,
              hanhDong: 'TAO_MOI',
              loaiDoiTuong: LOAI_DOI_TUONG_PHU_HUYNH,
              maBanGhi: ph.ma,
              truong: 'hoSo',
              giaTriCu: null,
              giaTriMoi: {
                hoTen: ph.hoTen,
                soDienThoai: ph.soDienThoai,
                dongYXuLyDuLieu: true,
              },
            }),
          });
          return ph;
        }),
      );
      return toParentDetailDto(taoMoi);
    } catch (error) {
      throw chuyenLoiTrung(error);
    }
  }

  async findAll(query: ListParentsQueryDto): Promise<ParentListResponseDto> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const tuKhoa = query.q?.trim();
    const khop = { contains: tuKhoa, mode: 'insensitive' } as const;
    const where: Prisma.PhuHuynhWhereInput = tuKhoa
      ? {
          OR: [
            { ma: khop },
            { hoTen: khop },
            { soDienThoai: khop },
            { email: khop },
          ],
        }
      : {};

    const [items, total] = await this.prisma.$transaction([
      this.prisma.phuHuynh.findMany({
        where,
        orderBy: [{ ngayTao: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.phuHuynh.count({ where }),
    ]);

    return { items: items.map(toParentDto), total, page, pageSize };
  }

  async findMe(user: AuthUser): Promise<ParentDetailDto> {
    const ph = await this.prisma.phuHuynh.findUnique({
      where: { taiKhoanId: user.id },
      include: PHU_HUYNH_CHI_TIET_INCLUDE,
    });
    if (!ph) {
      throw new NotFoundException('Tài khoản hiện tại không có hồ sơ phụ huynh');
    }
    return toParentDetailDto(ph);
  }

  async findOne(id: number): Promise<ParentDetailDto> {
    const ph = await this.prisma.phuHuynh.findUnique({
      where: { id },
      include: PHU_HUYNH_CHI_TIET_INCLUDE,
    });
    if (!ph) {
      throw new NotFoundException('Không tìm thấy phụ huynh');
    }
    return toParentDetailDto(ph);
  }

  async update(
    id: number,
    dto: UpdateParentDto,
    user: AuthUser,
  ): Promise<ParentDetailDto> {
    const hienTai = await this.prisma.phuHuynh.findUnique({
      where: { id },
      include: PHU_HUYNH_CHI_TIET_INCLUDE,
    });
    if (!hienTai) {
      throw new NotFoundException('Không tìm thấy phụ huynh');
    }

    const duLieuMoi: Record<string, unknown> = {
      ...(dto.hoTen !== undefined && { hoTen: dto.hoTen.trim() }),
      ...(dto.soDienThoai !== undefined && { soDienThoai: dto.soDienThoai }),
      ...(dto.email !== undefined && { email: chuanHoaEmail(dto.email) }),
      ...(dto.zalo !== undefined && {
        zalo: dto.zalo === null ? null : dto.zalo.trim(),
      }),
      ...(dto.diaChi !== undefined && {
        diaChi: dto.diaChi === null ? null : dto.diaChi.trim(),
      }),
    };

    const thayDoi = timTruongThayDoi(
      hienTai as unknown as Record<string, unknown>,
      duLieuMoi,
      TRUONG_SUA_DUOC,
    );
    if (thayDoi.length === 0) {
      return toParentDetailDto(hienTai);
    }

    const doiSdt =
      dto.soDienThoai !== undefined && dto.soDienThoai !== hienTai.soDienThoai;
    if (doiSdt) {
      await this.kiemTraTrungSoDienThoai(
        dto.soDienThoai as string,
        hienTai.id,
        hienTai.taiKhoanId,
      );
    }

    try {
      const capNhat = await this.prisma.$transaction(async (tx) => {
        if (dto.diaChi === null && hienTai.nguoiThanhToan) {
          const conYeuCauTaiNha = await tx.yeuCau.count({
            where: {
              nguoiThanhToanId: hienTai.nguoiThanhToan.id,
              hinhThuc: HinhThucHoc.TAI_NHA,
              trangThai: {
                notIn: [TrangThaiYeuCau.HUY, TrangThaiYeuCau.THANH_CONG],
              },
            },
          });
          if (conYeuCauTaiNha > 0) {
            throw new BadRequestException(
              'Không thể xóa địa chỉ khi còn yêu cầu học tại nhà đang xử lý',
            );
          }
        }
        if (doiSdt && hienTai.taiKhoanId !== null) {
          await tx.taiKhoan.update({
            where: { id: hienTai.taiKhoanId },
            data: { tenDangNhap: dto.soDienThoai as string },
          });
        }
        const ph = await tx.phuHuynh.update({
          where: { id },
          data: duLieuMoi as Prisma.PhuHuynhUpdateInput,
          include: PHU_HUYNH_CHI_TIET_INCLUDE,
        });
        await tx.nhatKyThayDoi.createMany({
          data: thayDoi.map((muc) =>
            taoBanGhiNhatKy({
              taiKhoanId: user.id,
              hanhDong: 'CAP_NHAT_HO_SO',
              loaiDoiTuong: LOAI_DOI_TUONG_PHU_HUYNH,
              maBanGhi: ph.ma,
              truong: muc.truong,
              giaTriCu: muc.giaTriCu,
              giaTriMoi: muc.giaTriMoi,
            }),
          ),
        });
        return ph;
      });
      return toParentDetailDto(capNhat);
    } catch (error) {
      throw chuyenLoiTrung(error);
    }
  }

  private async kiemTraTrungSoDienThoai(
    soDienThoai: string,
    boQuaPhuHuynhId?: number,
    boQuaTaiKhoanId?: number | null,
  ): Promise<void> {
    const [trungPh, trungTk] = await Promise.all([
      this.prisma.phuHuynh.findFirst({
        where: {
          soDienThoai,
          ...(boQuaPhuHuynhId !== undefined && {
            id: { not: boQuaPhuHuynhId },
          }),
        },
        select: { id: true },
      }),
      this.prisma.taiKhoan.findFirst({
        where: {
          tenDangNhap: soDienThoai,
          ...(boQuaTaiKhoanId != null && { id: { not: boQuaTaiKhoanId } }),
        },
        select: { id: true },
      }),
    ]);
    if (trungPh) {
      throw new ConflictException('Số điện thoại phụ huynh đã được sử dụng');
    }
    if (trungTk) {
      throw new ConflictException(
        'Số điện thoại đã là tên đăng nhập của tài khoản khác',
      );
    }
  }
}
