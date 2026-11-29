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
import { chuanHoaEmail } from '../../common/chuan-hoa.js';
import { CapHoc, NhomMon } from '../../common/enums/mon-hoc.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { TrangThaiYeuCau } from '../../common/enums/yeu-cau.enum.js';
import { maTiepTheo, thuLaiKhiTrungMa } from '../../common/ma-nghiep-vu.js';
import { ngaySangDate } from '../../common/ngay-gio.js';
import { taoBanGhiNhatKy, timTruongThayDoi } from '../../common/nhat-ky.js';
import { maLoiPrisma, truongBiTrung } from '../../common/prisma-errors.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateStudentDto } from './dto/create-student.dto.js';
import type { ListStudentsQueryDto } from './dto/list-students-query.dto.js';
import type { StudentListResponseDto } from './dto/student-list-response.dto.js';
import type { StudentDetailDto } from './dto/student.dto.js';
import type { UpdateStudentDto } from './dto/update-student.dto.js';
import {
  LOAI_DOI_TUONG_HOC_VIEN,
  kiemTraDongYPhuHuynh,
  kiemTraNgaySinhVaTuoi,
  kiemTraQuyTacDaiDien,
} from './quy-tac-hoc-vien.js';
import {
  HOC_VIEN_CHI_TIET_INCLUDE,
  toStudentDetailDto,
  toStudentDto,
} from './student.mapper.js';

const TRUONG_SUA_DUOC = [
  'hoTen',
  'capHoc',
  'khoiLop',
  'truong',
  'hocLuc',
  'soDienThoai',
  'email',
  'diaChi',
] as const;

function chuyenLoiTrung(error: unknown): unknown {
  if (maLoiPrisma(error) !== 'P2002') return error;
  if (truongBiTrung(error).includes('tenDangNhap')) {
    return new ConflictException(
      'Số điện thoại đã là tên đăng nhập của tài khoản khác',
    );
  }
  return new ConflictException('Dữ liệu học viên đã tồn tại');
}

@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    dto: CreateStudentDto,
    user: AuthUser,
  ): Promise<StudentDetailDto> {
    let phuHuynhId: number | null = dto.phuHuynhId ?? null;

    if (user.vaiTro === VaiTro.PHU_HUYNH) {
      const phCuaUser = await this.prisma.phuHuynh.findUnique({
        where: { taiKhoanId: user.id },
        select: { id: true, dongYXuLyDuLieu: true },
      });
      if (
        !phCuaUser ||
        phuHuynhId === null ||
        phuHuynhId !== phCuaUser.id
      ) {
        throw new ForbiddenException(
          'Phụ huynh chỉ được thêm học viên thuộc hồ sơ của mình',
        );
      }
      kiemTraDongYPhuHuynh(phCuaUser.dongYXuLyDuLieu);
    } else if (phuHuynhId !== null) {
      const ph = await this.prisma.phuHuynh.findUnique({
        where: { id: phuHuynhId },
        select: { id: true, dongYXuLyDuLieu: true },
      });
      if (!ph) {
        throw new NotFoundException('Không tìm thấy phụ huynh');
      }
      kiemTraDongYPhuHuynh(ph.dongYXuLyDuLieu);
    }

    const tuoi = kiemTraNgaySinhVaTuoi(dto.ngaySinh);
    const quanHe = kiemTraQuyTacDaiDien({
      tuoi,
      coPhuHuynh: phuHuynhId !== null,
      quanHe: dto.quanHeVoiNguoiDaiDien,
    });

    const laTuDaiDien = phuHuynhId === null;

    const taoMoi = await thuLaiKhiTrungMa(() =>
      this.prisma.$transaction(async (tx) => {
        const moiNhat = await tx.hocVien.findFirst({
          where: { ma: { startsWith: 'HV' } },
          orderBy: { id: 'desc' },
          select: { ma: true },
        });
        const ma = maTiepTheo('HV', 5, moiNhat ? [moiNhat.ma] : []);
        const hv = await tx.hocVien.create({
          data: {
            ma,
            hoTen: dto.hoTen.trim(),
            ngaySinh: ngaySangDate(dto.ngaySinh),
            gioiTinh: dto.gioiTinh ?? null,
            capHoc: dto.capHoc,
            khoiLop: dto.khoiLop.trim(),
            quanHeVoiNguoiDaiDien: quanHe,
            phuHuynhId,
            truong: dto.truong?.trim() ?? null,
            hocLuc: dto.hocLuc?.trim() ?? null,
            soDienThoai: dto.soDienThoai ?? null,
            email: chuanHoaEmail(dto.email) ?? null,
            diaChi: dto.diaChi?.trim() ?? null,
            ...(laTuDaiDien && { nguoiThanhToan: { create: {} } }),
          },
          include: HOC_VIEN_CHI_TIET_INCLUDE,
        });
        await tx.nhatKyThayDoi.create({
          data: taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: 'TAO_MOI',
            loaiDoiTuong: LOAI_DOI_TUONG_HOC_VIEN,
            maBanGhi: hv.ma,
            truong: 'hoSo',
            giaTriCu: null,
            giaTriMoi: {
              hoTen: hv.hoTen,
              capHoc: hv.capHoc,
              khoiLop: hv.khoiLop,
              phuHuynhId: hv.phuHuynhId,
            },
          }),
        });
        return hv;
      }),
    );

    return toStudentDetailDto(taoMoi);
  }

  async findAll(
    query: ListStudentsQueryDto,
    user: AuthUser,
  ): Promise<StudentListResponseDto> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const tuKhoa = query.q?.trim();
    const khop = { contains: tuKhoa, mode: 'insensitive' } as const;

    const dieuKien: Prisma.HocVienWhereInput[] = [];
    if (user.vaiTro === VaiTro.PHU_HUYNH) {
      dieuKien.push(hocVienCuaMinh(user.id));
    }
    if (query.phuHuynhId !== undefined) {
      dieuKien.push({ phuHuynhId: query.phuHuynhId });
    }
    if (query.capHoc !== undefined) {
      dieuKien.push({ capHoc: query.capHoc });
    }
    if (tuKhoa) {
      dieuKien.push({
        OR: [
          { ma: khop },
          { hoTen: khop },
          { soDienThoai: khop },
          { email: khop },
        ],
      });
    }

    const where: Prisma.HocVienWhereInput =
      dieuKien.length > 0 ? { AND: dieuKien } : {};

    const [items, total] = await this.prisma.$transaction([
      this.prisma.hocVien.findMany({
        where,
        orderBy: [{ id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.hocVien.count({ where }),
    ]);

    return { items: items.map(toStudentDto), total, page, pageSize };
  }

  async findOne(id: number): Promise<StudentDetailDto> {
    const hv = await this.prisma.hocVien.findUnique({
      where: { id },
      include: HOC_VIEN_CHI_TIET_INCLUDE,
    });
    if (!hv) {
      throw new NotFoundException('Không tìm thấy học viên');
    }
    return toStudentDetailDto(hv);
  }

  async update(
    id: number,
    dto: UpdateStudentDto,
    user: AuthUser,
  ): Promise<StudentDetailDto> {
    const hienTai = await this.prisma.hocVien.findUnique({
      where: { id },
      include: HOC_VIEN_CHI_TIET_INCLUDE,
    });
    if (!hienTai) {
      throw new NotFoundException('Không tìm thấy học viên');
    }

    if (hienTai.taiKhoanId !== null && dto.soDienThoai === null) {
      throw new BadRequestException(
        'Học viên tự đại diện có tài khoản không thể xóa số điện thoại',
      );
    }

    const duLieuMoi: Record<string, unknown> = {
      ...(dto.hoTen !== undefined && { hoTen: dto.hoTen.trim() }),
      ...(dto.capHoc !== undefined && { capHoc: dto.capHoc }),
      ...(dto.khoiLop !== undefined && { khoiLop: dto.khoiLop.trim() }),
      ...(dto.truong !== undefined && {
        truong: dto.truong === null ? null : dto.truong.trim(),
      }),
      ...(dto.hocLuc !== undefined && {
        hocLuc: dto.hocLuc === null ? null : dto.hocLuc.trim(),
      }),
      ...(dto.soDienThoai !== undefined && { soDienThoai: dto.soDienThoai }),
      ...(dto.email !== undefined && { email: chuanHoaEmail(dto.email) }),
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
      return toStudentDetailDto(hienTai);
    }

    const doiSangTieuHoc =
      dto.capHoc === CapHoc.TIEU_HOC && hienTai.capHoc !== CapHoc.TIEU_HOC;

    // Học viên tự đại diện đăng nhập bằng SĐT (TaiKhoan.tenDangNhap) → đổi SĐT
    // thì đồng bộ tenDangNhap trong cùng transaction, nhất quán với PATCH /parents/:id.
    const taiKhoanIdCanDongBo =
      hienTai.taiKhoanId !== null &&
      typeof dto.soDienThoai === 'string' &&
      dto.soDienThoai !== hienTai.soDienThoai
        ? hienTai.taiKhoanId
        : null;
    if (taiKhoanIdCanDongBo !== null) {
      await this.kiemTraTrungSdtDangNhap(
        dto.soDienThoai as string,
        taiKhoanIdCanDongBo,
      );
    }

    try {
      const capNhat = await this.prisma.$transaction(async (tx) => {
        if (doiSangTieuHoc) {
          const yeuCauViPhamTT29 = await tx.yeuCau.count({
            where: {
              hocVien: { some: { hocVienId: id } },
              trangThai: {
                notIn: [TrangThaiYeuCau.HUY, TrangThaiYeuCau.THANH_CONG],
              },
              monHoc: { nhom: { not: NhomMon.NANG_KHIEU_KY_NANG } },
            },
          });
          if (yeuCauViPhamTT29 > 0) {
            throw new BadRequestException(
              'Không thể chuyển học viên sang cấp Tiểu học khi đang có yêu cầu môn ngoài nhóm năng khiếu – kỹ năng (TT 29/2024)',
            );
          }
        }
        if (taiKhoanIdCanDongBo !== null) {
          await tx.taiKhoan.update({
            where: { id: taiKhoanIdCanDongBo },
            data: { tenDangNhap: dto.soDienThoai as string },
          });
        }
        const hv = await tx.hocVien.update({
          where: { id },
          data: duLieuMoi as Prisma.HocVienUpdateInput,
          include: HOC_VIEN_CHI_TIET_INCLUDE,
        });
        await tx.nhatKyThayDoi.createMany({
          data: thayDoi.map((muc) =>
            taoBanGhiNhatKy({
              taiKhoanId: user.id,
              hanhDong: 'CAP_NHAT_HO_SO',
              loaiDoiTuong: LOAI_DOI_TUONG_HOC_VIEN,
              maBanGhi: hv.ma,
              truong: muc.truong,
              giaTriCu: muc.giaTriCu,
              giaTriMoi: muc.giaTriMoi,
            }),
          ),
        });
        return hv;
      });
      return toStudentDetailDto(capNhat);
    } catch (error) {
      throw chuyenLoiTrung(error);
    }
  }

  /**
   * SĐT mới của học viên tự đại diện sẽ thành tên đăng nhập (vai trò PHU_HUYNH)
   * nên không được trùng tài khoản khác hay SĐT hồ sơ phụ huynh (cùng quy tắc submit).
   */
  private async kiemTraTrungSdtDangNhap(
    soDienThoai: string,
    boQuaTaiKhoanId: number,
  ): Promise<void> {
    const [trungTk, trungPh] = await Promise.all([
      this.prisma.taiKhoan.findFirst({
        where: { tenDangNhap: soDienThoai, id: { not: boQuaTaiKhoanId } },
        select: { id: true },
      }),
      this.prisma.phuHuynh.findFirst({
        where: { soDienThoai },
        select: { id: true },
      }),
    ]);
    if (trungTk) {
      throw new ConflictException(
        'Số điện thoại đã là tên đăng nhập của tài khoản khác',
      );
    }
    if (trungPh) {
      throw new ConflictException('Số điện thoại phụ huynh đã được sử dụng');
    }
  }
}
