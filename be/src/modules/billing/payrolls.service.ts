import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { dauNgayVietNam, homNayTaiVietNam } from '../../common/ngay-gio.js';
import { taoBanGhiNhatKy } from '../../common/nhat-ky.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  BANG_THU_LAO_CHI_TIET_SELECT,
  BANG_THU_LAO_TOM_TAT_SELECT,
  anhXaChiTietBangThuLao,
  anhXaTomTatBangThuLao,
} from './billing.mapper.js';
import type {
  AdjustPayrollDto,
  ListPayrollsQueryDto,
  PayPayrollDto,
  PayrollDetailDto,
  PayrollListResponseDto,
} from './dto/payroll.dto.js';
import { thucNhanThuLao } from './quy-tac-tinh-tien.js';
import {
  HanhDongTaiChinh,
  LOAI_DOI_TUONG_TAI_CHINH,
  chuanHoaChuoi,
  khoaBangThuLao,
  layNhanVienId,
} from './tai-chinh.common.js';

type Tx = Prisma.TransactionClient;

/** Bảng thù lao TL-YYMM-xxxx (Mục 4.2.19, sơ đồ B4): NHAP → DA_CHOT → DA_CHI_TRA. */
@Injectable()
export class PayrollsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    query: ListPayrollsQueryDto,
    user: AuthUser,
  ): Promise<PayrollListResponseDto> {
    const dieuKien: Prisma.BangThuLaoWhereInput[] = [];
    if (user.vaiTro === VaiTro.GIA_SU) {
      // GS xem bảng của chính mình, kể cả NHAP để đối chiếu; bỏ qua giaSuId.
      dieuKien.push({ giaSu: { taiKhoanId: user.id } });
    } else if (query.giaSuId) {
      dieuKien.push({ giaSuId: query.giaSuId });
    }
    if (query.kyThang) dieuKien.push({ kyThang: query.kyThang });
    if (query.trangThai) dieuKien.push({ trangThai: query.trangThai });
    const tuKhoa = query.search?.trim();
    if (tuKhoa) {
      const chua = { contains: tuKhoa, mode: 'insensitive' as const };
      dieuKien.push({
        OR: [{ ma: chua }, { giaSu: { ma: chua } }, { giaSu: { hoTen: chua } }],
      });
    }

    const where: Prisma.BangThuLaoWhereInput =
      dieuKien.length > 0 ? { AND: dieuKien } : {};
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const [total, rows, tongHop] = await Promise.all([
      this.prisma.bangThuLao.count({ where }),
      this.prisma.bangThuLao.findMany({
        where,
        orderBy: [{ kyThang: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: BANG_THU_LAO_TOM_TAT_SELECT,
      }),
      this.prisma.bangThuLao.aggregate({
        where,
        _sum: { tongThuLao: true, thucNhan: true },
      }),
    ]);

    return {
      items: rows.map(anhXaTomTatBangThuLao),
      total,
      page,
      pageSize,
      tongHop: {
        tongThuLao: tongHop._sum.tongThuLao ?? 0,
        thucNhan: tongHop._sum.thucNhan ?? 0,
      },
    };
  }

  /** GS đã được OwnershipGuard chặn 403 nếu bảng không thuộc mình. */
  async findOne(id: number, _user: AuthUser): Promise<PayrollDetailDto> {
    return this.layChiTiet(this.prisma, id);
  }

  async adjust(
    id: number,
    dto: AdjustPayrollDto,
    user: AuthUser,
  ): Promise<PayrollDetailDto> {
    return this.prisma.$transaction(async (tx) => {
      const bang = await this.khoaVaDoc(tx, id);
      if (bang.trangThai !== 'NHAP') {
        throw new ConflictException(
          `Chỉ điều chỉnh được bảng NHAP (hiện tại: ${bang.trangThai})`,
        );
      }
      const dieuChinh = dto.dieuChinh === 0 ? null : dto.dieuChinh;
      const lyDoDieuChinh =
        dieuChinh === null ? null : chuanHoaChuoi(dto.lyDoDieuChinh);
      const khauTru =
        dto.khauTru === undefined
          ? bang.khauTru
          : dto.khauTru === 0
            ? null
            : dto.khauTru;
      const thucNhan = thucNhanThuLao(bang.tongThuLao, dieuChinh, khauTru);
      if (thucNhan < 0) {
        throw new BadRequestException(
          `Thực nhận sau điều chỉnh bị âm (${thucNhan} VNĐ)`,
        );
      }
      await tx.bangThuLao.update({
        where: { id },
        data: { dieuChinh, lyDoDieuChinh, khauTru, thucNhan },
      });
      const nhatKy = [
        taoBanGhiNhatKy({
          taiKhoanId: user.id,
          hanhDong: HanhDongTaiChinh.DIEU_CHINH_BANG_THU_LAO,
          loaiDoiTuong: LOAI_DOI_TUONG_TAI_CHINH.BANG_THU_LAO,
          maBanGhi: bang.ma,
          truong: 'dieuChinh',
          giaTriCu: bang.dieuChinh,
          giaTriMoi: dieuChinh,
          lyDo: lyDoDieuChinh,
        }),
      ];
      if (khauTru !== bang.khauTru) {
        nhatKy.push(
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongTaiChinh.DIEU_CHINH_BANG_THU_LAO,
            loaiDoiTuong: LOAI_DOI_TUONG_TAI_CHINH.BANG_THU_LAO,
            maBanGhi: bang.ma,
            truong: 'khauTru',
            giaTriCu: bang.khauTru,
            giaTriMoi: khauTru,
          }),
        );
      }
      await tx.nhatKyThayDoi.createMany({ data: nhatKy });
      return this.layChiTiet(tx, id);
    });
  }

  async finalize(id: number, user: AuthUser): Promise<PayrollDetailDto> {
    return this.prisma.$transaction(async (tx) => {
      const bang = await this.khoaVaDoc(tx, id);
      if (bang.trangThai !== 'NHAP') {
        throw new ConflictException(
          `Chỉ chốt được bảng NHAP (hiện tại: ${bang.trangThai})`,
        );
      }
      // Giống phát hành phiếu 0đ: không chốt rồi chi trả một bảng không có tiền để chuyển.
      if (bang.thucNhan <= 0) {
        throw new ConflictException(
          `Thực nhận phải lớn hơn 0 mới chốt được (hiện tại: ${bang.thucNhan} VNĐ)`,
        );
      }
      await tx.bangThuLao.update({
        where: { id },
        data: { trangThai: 'DA_CHOT' },
      });
      await tx.nhatKyThayDoi.createMany({
        data: [
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongTaiChinh.CHOT_BANG_THU_LAO,
            loaiDoiTuong: LOAI_DOI_TUONG_TAI_CHINH.BANG_THU_LAO,
            maBanGhi: bang.ma,
            truong: 'trangThai',
            giaTriCu: 'NHAP',
            giaTriMoi: 'DA_CHOT',
          }),
        ],
      });
      return this.layChiTiet(tx, id);
    });
  }

  async pay(
    id: number,
    dto: PayPayrollDto,
    user: AuthUser,
  ): Promise<PayrollDetailDto> {
    if (dto.ngayChi > homNayTaiVietNam()) {
      throw new BadRequestException(
        'ngayChi không được ở tương lai (giờ Việt Nam)',
      );
    }
    return this.prisma.$transaction(async (tx) => {
      const bang = await this.khoaVaDoc(tx, id);
      if (bang.trangThai !== 'DA_CHOT') {
        throw new ConflictException(
          `Chỉ chi trả được bảng DA_CHOT (hiện tại: ${bang.trangThai})`,
        );
      }
      const nhanVienId = await layNhanVienId(tx, user.id);
      const maGiaoDich = chuanHoaChuoi(dto.maGiaoDich);
      await tx.bangThuLao.update({
        where: { id },
        data: {
          trangThai: 'DA_CHI_TRA',
          ngayChi: dauNgayVietNam(dto.ngayChi),
          maGiaoDich,
          nguoiChiId: nhanVienId,
        },
      });
      await tx.nhatKyThayDoi.createMany({
        data: [
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongTaiChinh.CHI_TRA_THU_LAO,
            loaiDoiTuong: LOAI_DOI_TUONG_TAI_CHINH.BANG_THU_LAO,
            maBanGhi: bang.ma,
            truong: 'trangThai',
            giaTriCu: 'DA_CHOT',
            giaTriMoi: 'DA_CHI_TRA',
            lyDo: maGiaoDich ? `Mã giao dịch: ${maGiaoDich}` : null,
          }),
        ],
      });
      return this.layChiTiet(tx, id);
    });
  }

  private async khoaVaDoc(tx: Tx, id: number) {
    await khoaBangThuLao(tx, id);
    const bang = await tx.bangThuLao.findUnique({
      where: { id },
      select: {
        id: true,
        ma: true,
        trangThai: true,
        tongThuLao: true,
        dieuChinh: true,
        khauTru: true,
        thucNhan: true,
      },
    });
    if (!bang) throw new NotFoundException('Không tìm thấy bảng thù lao');
    return bang;
  }

  private async layChiTiet(
    db: Pick<Tx, 'bangThuLao'>,
    id: number,
  ): Promise<PayrollDetailDto> {
    const row = await db.bangThuLao.findUnique({
      where: { id },
      select: BANG_THU_LAO_CHI_TIET_SELECT,
    });
    if (!row) throw new NotFoundException('Không tìm thấy bảng thù lao');
    return anhXaChiTietBangThuLao(row);
  }
}
