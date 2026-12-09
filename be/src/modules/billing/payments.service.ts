import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { nguoiThanhToanCuaMinh } from '../../common/auth/ownership.service.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { maTiepTheo, thuLaiKhiTrungMa } from '../../common/ma-nghiep-vu.js';
import {
  dateSangNgay,
  dauNgayVietNam,
  homNayTaiVietNam,
} from '../../common/ngay-gio.js';
import { taoBanGhiNhatKy } from '../../common/nhat-ky.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  PHIEU_THU_SELECT,
  anhXaPhieuThu,
  anhXaTrangThaiThanhToan,
} from './billing.mapper.js';
import type {
  CancelPaymentDto,
  CreatePaymentDto,
  ListPaymentsQueryDto,
  PaymentListResponseDto,
  PaymentResultDto,
} from './dto/payment.dto.js';
import { dieuKienTimNguoiThanhToan } from './invoices.service.js';
import {
  TRANG_THAI_PHIEU_THU_DUOC,
  khoangNgayVietNam,
  trangThaiPhieuDaPhatHanh,
} from './quy-tac-tinh-tien.js';
import {
  HanhDongTaiChinh,
  LOAI_DOI_TUONG_TAI_CHINH,
  chuanHoaChuoi,
  khoaPhieuHocPhi,
  layNhanVienId,
} from './tai-chinh.common.js';

type Tx = Prisma.TransactionClient;

/** Phiếu thu PTxxxxx (Mục 4.2.18): không xóa, chỉ hủy có lý do. */
@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    dto: CreatePaymentDto,
    user: AuthUser,
  ): Promise<PaymentResultDto> {
    const homNay = homNayTaiVietNam();
    if (dto.ngayThanhToan > homNay) {
      throw new BadRequestException(
        'ngayThanhToan không được ở tương lai (giờ Việt Nam)',
      );
    }
    return thuLaiKhiTrungMa(() =>
      this.prisma.$transaction(async (tx) => {
        // Khóa dòng phiếu: hai lần thu đồng thời không vượt conNo.
        await khoaPhieuHocPhi(tx, dto.phieuHocPhiId);
        const phieu = await tx.phieuHocPhi.findUnique({
          where: { id: dto.phieuHocPhiId },
          select: {
            id: true,
            ma: true,
            trangThai: true,
            tongTien: true,
            hanThanhToan: true,
            thoiDiemPhatHanh: true,
          },
        });
        if (!phieu) throw new NotFoundException('Không tìm thấy phiếu học phí');
        if (!TRANG_THAI_PHIEU_THU_DUOC.includes(phieu.trangThai)) {
          throw new ConflictException(
            `Phiếu học phí ở trạng thái ${phieu.trangThai} nên không lập phiếu thu được`,
          );
        }
        if (
          phieu.thoiDiemPhatHanh &&
          dto.ngayThanhToan < homNayTaiVietNam(phieu.thoiDiemPhatHanh)
        ) {
          throw new BadRequestException(
            'ngayThanhToan không được trước ngày phát hành phiếu học phí',
          );
        }
        const daThanhToan = await this.tongDaThu(tx, phieu.id);
        const conNo = phieu.tongTien - daThanhToan;
        if (dto.soTien > conNo) {
          throw new ConflictException(
            `Số tiền thu (${dto.soTien}) vượt số còn nợ hiện tại (${conNo})`,
          );
        }

        const nhanVienId = await layNhanVienId(tx, user.id);
        const maHienCo = await tx.phieuThu.findMany({
          where: { ma: { startsWith: 'PT' } },
          select: { ma: true },
        });
        const phieuThu = await tx.phieuThu.create({
          data: {
            ma: maTiepTheo(
              'PT',
              5,
              maHienCo.map((p) => p.ma),
            ),
            phieuHocPhiId: phieu.id,
            nguoiGhiNhanId: nhanVienId,
            soTien: dto.soTien,
            ngayThanhToan: dauNgayVietNam(dto.ngayThanhToan),
            phuongThuc: dto.phuongThuc,
            maGiaoDich: chuanHoaChuoi(dto.maGiaoDich),
            trangThai: 'HOP_LE',
          },
          select: PHIEU_THU_SELECT,
        });

        const daThanhToanMoi = daThanhToan + dto.soTien;
        const capNhat = await tx.phieuHocPhi.update({
          where: { id: phieu.id },
          data: {
            daThanhToan: daThanhToanMoi,
            conNo: phieu.tongTien - daThanhToanMoi,
            trangThai: trangThaiPhieuDaPhatHanh({
              tongTien: phieu.tongTien,
              daThanhToan: daThanhToanMoi,
              hanThanhToan: dateSangNgay(phieu.hanThanhToan),
              homNay,
            }),
          },
          select: {
            id: true,
            ma: true,
            tongTien: true,
            daThanhToan: true,
            conNo: true,
            trangThai: true,
          },
        });

        await tx.nhatKyThayDoi.createMany({
          data: [
            taoBanGhiNhatKy({
              taiKhoanId: user.id,
              hanhDong: HanhDongTaiChinh.GHI_PHIEU_THU,
              loaiDoiTuong: LOAI_DOI_TUONG_TAI_CHINH.PHIEU_THU,
              maBanGhi: phieuThu.ma,
              truong: 'soTien',
              giaTriMoi: dto.soTien,
            }),
            taoBanGhiNhatKy({
              taiKhoanId: user.id,
              hanhDong: HanhDongTaiChinh.GHI_PHIEU_THU,
              loaiDoiTuong: LOAI_DOI_TUONG_TAI_CHINH.PHIEU_HOC_PHI,
              maBanGhi: phieu.ma,
              truong: 'daThanhToan',
              giaTriCu: daThanhToan,
              giaTriMoi: daThanhToanMoi,
            }),
          ],
        });

        return {
          phieuThu: anhXaPhieuThu(phieuThu),
          phieuHocPhi: anhXaTrangThaiThanhToan(capNhat),
        };
      }),
    );
  }

  async findAll(
    query: ListPaymentsQueryDto,
    user: AuthUser,
  ): Promise<PaymentListResponseDto> {
    if (query.tuNgay && query.denNgay && query.denNgay < query.tuNgay) {
      throw new BadRequestException('denNgay không được nhỏ hơn tuNgay');
    }

    const dieuKien: Prisma.PhieuThuWhereInput[] = [];
    if (user.vaiTro === VaiTro.PHU_HUYNH) {
      dieuKien.push({
        phieuHocPhi: { nguoiThanhToan: nguoiThanhToanCuaMinh(user.id) },
      });
    } else if (query.nguoiThanhToanId) {
      dieuKien.push({
        phieuHocPhi: { nguoiThanhToanId: query.nguoiThanhToanId },
      });
    }
    if (query.phieuHocPhiId) {
      dieuKien.push({ phieuHocPhiId: query.phieuHocPhiId });
    }
    if (query.phuongThuc) dieuKien.push({ phuongThuc: query.phuongThuc });
    if (query.trangThai) dieuKien.push({ trangThai: query.trangThai });
    const khoangNgay = khoangNgayVietNam(query.tuNgay, query.denNgay);
    if (khoangNgay) dieuKien.push({ ngayThanhToan: khoangNgay });
    const tuKhoa = query.search?.trim();
    if (tuKhoa) {
      const chua = { contains: tuKhoa, mode: 'insensitive' as const };
      dieuKien.push({
        OR: [
          { ma: chua },
          { maGiaoDich: chua },
          { phieuHocPhi: { ma: chua } },
          {
            phieuHocPhi: {
              nguoiThanhToan: dieuKienTimNguoiThanhToan(tuKhoa),
            },
          },
        ],
      });
    }

    const where: Prisma.PhieuThuWhereInput =
      dieuKien.length > 0 ? { AND: dieuKien } : {};
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const [total, rows, tongHop] = await Promise.all([
      this.prisma.phieuThu.count({ where }),
      this.prisma.phieuThu.findMany({
        where,
        orderBy: [{ ngayThanhToan: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: PHIEU_THU_SELECT,
      }),
      this.prisma.phieuThu.aggregate({
        where: { AND: [where, { trangThai: 'HOP_LE' }] },
        _sum: { soTien: true },
      }),
    ]);

    return {
      items: rows.map(anhXaPhieuThu),
      total,
      page,
      pageSize,
      tongSoTienHopLe: tongHop._sum.soTien ?? 0,
    };
  }

  async cancel(
    id: number,
    dto: CancelPaymentDto,
    user: AuthUser,
  ): Promise<PaymentResultDto> {
    const homNay = homNayTaiVietNam();
    return this.prisma.$transaction(async (tx) => {
      const timThay = await tx.phieuThu.findUnique({
        where: { id },
        select: { phieuHocPhiId: true },
      });
      if (!timThay) throw new NotFoundException('Không tìm thấy phiếu thu');
      // Khóa phiếu học phí trước (cùng thứ tự với lập phiếu thu) rồi mới đọc lại phiếu thu.
      await khoaPhieuHocPhi(tx, timThay.phieuHocPhiId);
      const phieuThuCu = await tx.phieuThu.findUniqueOrThrow({
        where: { id },
        select: { ma: true, trangThai: true },
      });
      if (phieuThuCu.trangThai === 'DA_HUY') {
        throw new ConflictException('Phiếu thu đã ở trạng thái DA_HUY');
      }
      const lyDoHuy = chuanHoaChuoi(dto.lyDoHuy);
      const phieuThu = await tx.phieuThu.update({
        where: { id },
        data: { trangThai: 'DA_HUY', lyDoHuy },
        select: PHIEU_THU_SELECT,
      });

      const phieu = await tx.phieuHocPhi.findUniqueOrThrow({
        where: { id: timThay.phieuHocPhiId },
        select: {
          id: true,
          ma: true,
          trangThai: true,
          tongTien: true,
          daThanhToan: true,
          hanThanhToan: true,
        },
      });
      const daThanhToan = await this.tongDaThu(tx, phieu.id);
      const han = dateSangNgay(phieu.hanThanhToan);
      const capNhat = await tx.phieuHocPhi.update({
        where: { id: phieu.id },
        data: {
          daThanhToan,
          conNo: phieu.tongTien - daThanhToan,
          trangThai:
            phieu.trangThai === 'DA_HUY'
              ? 'DA_HUY'
              : trangThaiPhieuDaPhatHanh({
                  tongTien: phieu.tongTien,
                  daThanhToan,
                  hanThanhToan: han,
                  homNay,
                }),
        },
        select: {
          id: true,
          ma: true,
          tongTien: true,
          daThanhToan: true,
          conNo: true,
          trangThai: true,
        },
      });

      await tx.nhatKyThayDoi.createMany({
        data: [
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongTaiChinh.HUY_PHIEU_THU,
            loaiDoiTuong: LOAI_DOI_TUONG_TAI_CHINH.PHIEU_THU,
            maBanGhi: phieuThuCu.ma,
            truong: 'trangThai',
            giaTriCu: 'HOP_LE',
            giaTriMoi: 'DA_HUY',
            lyDo: lyDoHuy,
          }),
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongTaiChinh.HUY_PHIEU_THU,
            loaiDoiTuong: LOAI_DOI_TUONG_TAI_CHINH.PHIEU_HOC_PHI,
            maBanGhi: phieu.ma,
            truong: 'daThanhToan',
            giaTriCu: phieu.daThanhToan,
            giaTriMoi: daThanhToan,
          }),
        ],
      });

      return {
        phieuThu: anhXaPhieuThu(phieuThu),
        phieuHocPhi: anhXaTrangThaiThanhToan(capNhat),
      };
    });
  }

  /** daThanhToan luôn tính lại từ Σ phiếu thu HOP_LE, không tin cột cũ. */
  private async tongDaThu(tx: Tx, phieuHocPhiId: number): Promise<number> {
    const kq = await tx.phieuThu.aggregate({
      where: { phieuHocPhiId, trangThai: 'HOP_LE' },
      _sum: { soTien: true },
    });
    return kq._sum.soTien ?? 0;
  }
}
