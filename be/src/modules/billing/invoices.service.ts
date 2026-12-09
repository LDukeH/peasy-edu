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
import {
  dateSangNgay,
  homNayTaiVietNam,
  ngaySangDate,
} from '../../common/ngay-gio.js';
import { taoBanGhiNhatKy } from '../../common/nhat-ky.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  PHIEU_HOC_PHI_CHI_TIET_SELECT,
  PHIEU_HOC_PHI_TOM_TAT_SELECT,
  anhXaChiTietPhieuHocPhi,
  anhXaTomTatPhieuHocPhi,
} from './billing.mapper.js';
import type {
  AdjustInvoiceDto,
  CancelInvoiceDto,
  IssueInvoiceDto,
} from './dto/invoice-action.dto.js';
import type {
  InvoiceDetailDto,
  InvoiceListResponseDto,
  ListInvoicesQueryDto,
} from './dto/invoice.dto.js';
import { laQuaHan, tongTienPhieu } from './quy-tac-tinh-tien.js';
import {
  HanhDongTaiChinh,
  LOAI_DOI_TUONG_TAI_CHINH,
  capNhatPhieuQuaHan,
  chuanHoaChuoi,
  khoaPhieuHocPhi,
} from './tai-chinh.common.js';

type Tx = Prisma.TransactionClient;

/** Tìm theo mã phiếu, mã/tên/SĐT người thanh toán (phụ huynh hoặc học viên tự đứng tên). */
export function dieuKienTimNguoiThanhToan(
  tuKhoa: string,
): Prisma.NguoiThanhToanWhereInput {
  const chua = { contains: tuKhoa, mode: 'insensitive' as const };
  return {
    OR: [
      {
        phuHuynh: {
          OR: [{ ma: chua }, { hoTen: chua }, { soDienThoai: chua }],
        },
      },
      {
        hocVien: { OR: [{ ma: chua }, { hoTen: chua }, { soDienThoai: chua }] },
      },
    ],
  };
}

/** Phiếu học phí HP-YYMM-xxxx (Mục 4.2.17, sơ đồ B4). */
@Injectable()
export class InvoicesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    query: ListInvoicesQueryDto,
    user: AuthUser,
  ): Promise<InvoiceListResponseDto> {
    await capNhatPhieuQuaHan(this.prisma, homNayTaiVietNam());

    const dieuKien: Prisma.PhieuHocPhiWhereInput[] = [];
    if (user.vaiTro === VaiTro.PHU_HUYNH) {
      // PH chỉ thấy phiếu của mình đã từng phát hành; bỏ qua nguoiThanhToanId.
      dieuKien.push({
        nguoiThanhToan: nguoiThanhToanCuaMinh(user.id),
        thoiDiemPhatHanh: { not: null },
      });
    } else if (query.nguoiThanhToanId) {
      dieuKien.push({ nguoiThanhToanId: query.nguoiThanhToanId });
    }
    if (query.kyThang) dieuKien.push({ kyThang: query.kyThang });
    if (query.trangThai) dieuKien.push({ trangThai: query.trangThai });
    const tuKhoa = query.search?.trim();
    if (tuKhoa) {
      dieuKien.push({
        OR: [
          { ma: { contains: tuKhoa, mode: 'insensitive' } },
          { nguoiThanhToan: dieuKienTimNguoiThanhToan(tuKhoa) },
        ],
      });
    }

    const where: Prisma.PhieuHocPhiWhereInput =
      dieuKien.length > 0 ? { AND: dieuKien } : {};
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const [total, rows, tongHop] = await Promise.all([
      this.prisma.phieuHocPhi.count({ where }),
      this.prisma.phieuHocPhi.findMany({
        where,
        orderBy: [{ kyThang: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: PHIEU_HOC_PHI_TOM_TAT_SELECT,
      }),
      this.prisma.phieuHocPhi.aggregate({
        where: { AND: [where, { trangThai: { not: 'DA_HUY' } }] },
        _sum: { tongTien: true, daThanhToan: true, conNo: true },
      }),
    ]);

    return {
      items: rows.map(anhXaTomTatPhieuHocPhi),
      total,
      page,
      pageSize,
      tongHop: {
        tongTien: tongHop._sum.tongTien ?? 0,
        daThanhToan: tongHop._sum.daThanhToan ?? 0,
        conNo: tongHop._sum.conNo ?? 0,
      },
    };
  }

  /** PH đã được OwnershipGuard chặn 403 nếu phiếu không thuộc mình hoặc chưa phát hành. */
  async findOne(id: number, _user: AuthUser): Promise<InvoiceDetailDto> {
    await capNhatPhieuQuaHan(this.prisma, homNayTaiVietNam());
    return this.layChiTiet(this.prisma, id);
  }

  async adjust(
    id: number,
    dto: AdjustInvoiceDto,
    user: AuthUser,
  ): Promise<InvoiceDetailDto> {
    return this.prisma.$transaction(async (tx) => {
      const phieu = await this.khoaVaDoc(tx, id);
      if (phieu.trangThai !== 'NHAP') {
        throw new ConflictException(
          `Chỉ điều chỉnh được phiếu NHAP (hiện tại: ${phieu.trangThai})`,
        );
      }
      const tongLop = await tx.chiTietPhieuHocPhi.aggregate({
        where: { phieuHocPhiId: id },
        _sum: { thanhTien: true },
      });
      const dieuChinh = dto.dieuChinh === 0 ? null : dto.dieuChinh;
      const lyDoDieuChinh =
        dieuChinh === null ? null : chuanHoaChuoi(dto.lyDoDieuChinh);
      const tongTien = tongTienPhieu(tongLop._sum.thanhTien ?? 0, dieuChinh);
      if (tongTien < 0) {
        throw new BadRequestException(
          `Tổng tiền sau điều chỉnh bị âm (${tongTien} VNĐ)`,
        );
      }
      await tx.phieuHocPhi.update({
        where: { id },
        data: {
          dieuChinh,
          lyDoDieuChinh,
          tongTien,
          conNo: tongTien - phieu.daThanhToan,
        },
      });
      await tx.nhatKyThayDoi.createMany({
        data: [
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongTaiChinh.DIEU_CHINH_PHIEU_HOC_PHI,
            loaiDoiTuong: LOAI_DOI_TUONG_TAI_CHINH.PHIEU_HOC_PHI,
            maBanGhi: phieu.ma,
            truong: 'dieuChinh',
            giaTriCu: phieu.dieuChinh,
            giaTriMoi: dieuChinh,
            lyDo: lyDoDieuChinh,
          }),
        ],
      });
      return this.layChiTiet(tx, id);
    });
  }

  async issue(
    id: number,
    dto: IssueInvoiceDto,
    user: AuthUser,
  ): Promise<InvoiceDetailDto> {
    const bayGio = new Date();
    const homNay = homNayTaiVietNam(bayGio);
    if (dto.hanThanhToan && dto.hanThanhToan < homNay) {
      throw new BadRequestException(
        'hanThanhToan không được trước hôm nay (giờ Việt Nam)',
      );
    }
    return this.prisma.$transaction(async (tx) => {
      const phieu = await this.khoaVaDoc(tx, id);
      if (phieu.trangThai !== 'NHAP') {
        throw new ConflictException(
          `Chỉ phát hành được phiếu NHAP (hiện tại: ${phieu.trangThai})`,
        );
      }
      if (phieu.tongTien <= 0) {
        throw new ConflictException(
          'Không phát hành phiếu có tổng tiền bằng 0 hoặc âm; kiểm tra lại chi tiết và điều chỉnh',
        );
      }
      const hanThanhToan = dto.hanThanhToan ?? dateSangNgay(phieu.hanThanhToan);
      const trangThai = laQuaHan(hanThanhToan, homNay)
        ? 'QUA_HAN'
        : 'DA_PHAT_HANH';
      await tx.phieuHocPhi.update({
        where: { id },
        data: {
          trangThai,
          thoiDiemPhatHanh: bayGio,
          hanThanhToan: ngaySangDate(hanThanhToan),
          conNo: phieu.tongTien - phieu.daThanhToan,
        },
      });
      await tx.nhatKyThayDoi.createMany({
        data: [
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongTaiChinh.PHAT_HANH_PHIEU_HOC_PHI,
            loaiDoiTuong: LOAI_DOI_TUONG_TAI_CHINH.PHIEU_HOC_PHI,
            maBanGhi: phieu.ma,
            truong: 'trangThai',
            giaTriCu: phieu.trangThai,
            giaTriMoi: trangThai,
          }),
          ...(dto.hanThanhToan &&
          dto.hanThanhToan !== dateSangNgay(phieu.hanThanhToan)
            ? [
                taoBanGhiNhatKy({
                  taiKhoanId: user.id,
                  hanhDong: HanhDongTaiChinh.PHAT_HANH_PHIEU_HOC_PHI,
                  loaiDoiTuong: LOAI_DOI_TUONG_TAI_CHINH.PHIEU_HOC_PHI,
                  maBanGhi: phieu.ma,
                  truong: 'hanThanhToan',
                  giaTriCu: dateSangNgay(phieu.hanThanhToan),
                  giaTriMoi: dto.hanThanhToan,
                }),
              ]
            : []),
        ],
      });
      return this.layChiTiet(tx, id);
    });
  }

  async cancel(
    id: number,
    dto: CancelInvoiceDto,
    user: AuthUser,
  ): Promise<InvoiceDetailDto> {
    const bayGio = new Date();
    const homNay = homNayTaiVietNam(bayGio);
    return this.prisma.$transaction(async (tx) => {
      const phieu = await this.khoaVaDoc(tx, id);
      const trangThai =
        (phieu.trangThai === 'DA_PHAT_HANH' ||
          phieu.trangThai === 'THANH_TOAN_MOT_PHAN') &&
        phieu.conNo > 0 &&
        laQuaHan(dateSangNgay(phieu.hanThanhToan), homNay)
          ? 'QUA_HAN'
          : phieu.trangThai;
      if (trangThai === 'DA_HUY') {
        throw new ConflictException('Phiếu học phí đã bị hủy trước đó');
      }
      if (trangThai !== 'NHAP' && trangThai !== 'DA_PHAT_HANH') {
        throw new ConflictException(
          `Không hủy được phiếu ở trạng thái ${trangThai}; sai lệch sau khi đã thu tiền đưa vào điều chỉnh kỳ sau`,
        );
      }
      const soPhieuThuHopLe = await tx.phieuThu.count({
        where: { phieuHocPhiId: id, trangThai: 'HOP_LE' },
      });
      if (soPhieuThuHopLe > 0) {
        throw new ConflictException(
          'Phiếu đã có phiếu thu hợp lệ; hủy phiếu thu trước hoặc điều chỉnh vào kỳ sau',
        );
      }
      const lyDoHuy = chuanHoaChuoi(dto.lyDoHuy);
      await tx.phieuHocPhi.update({
        where: { id },
        data: { trangThai: 'DA_HUY', thoiDiemHuy: bayGio, lyDoHuy, conNo: 0 },
      });
      await tx.nhatKyThayDoi.createMany({
        data: [
          taoBanGhiNhatKy({
            taiKhoanId: user.id,
            hanhDong: HanhDongTaiChinh.HUY_PHIEU_HOC_PHI,
            loaiDoiTuong: LOAI_DOI_TUONG_TAI_CHINH.PHIEU_HOC_PHI,
            maBanGhi: phieu.ma,
            truong: 'trangThai',
            giaTriCu: phieu.trangThai,
            giaTriMoi: 'DA_HUY',
            lyDo: lyDoHuy,
          }),
        ],
      });
      return this.layChiTiet(tx, id);
    });
  }

  private async khoaVaDoc(tx: Tx, id: number) {
    await khoaPhieuHocPhi(tx, id);
    const phieu = await tx.phieuHocPhi.findUnique({
      where: { id },
      select: {
        id: true,
        ma: true,
        trangThai: true,
        tongTien: true,
        daThanhToan: true,
        conNo: true,
        dieuChinh: true,
        hanThanhToan: true,
      },
    });
    if (!phieu) throw new NotFoundException('Không tìm thấy phiếu học phí');
    return phieu;
  }

  private async layChiTiet(
    db: Pick<Tx, 'phieuHocPhi'>,
    id: number,
  ): Promise<InvoiceDetailDto> {
    const row = await db.phieuHocPhi.findUnique({
      where: { id },
      select: PHIEU_HOC_PHI_CHI_TIET_SELECT,
    });
    if (!row) throw new NotFoundException('Không tìm thấy phiếu học phí');
    return anhXaChiTietPhieuHocPhi(row);
  }
}
