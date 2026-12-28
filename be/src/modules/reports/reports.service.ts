import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { TrangThaiPhieuHocPhi, TrangThaiYeuCau } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import {
  dauNgayVietNam,
  homNayTaiVietNam,
  kyThangTaiVietNam,
} from '../../common/ngay-gio.js';
import { docThamSo, soNguyenDuong } from '../../common/tham-so-nghiep-vu.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  moc48GioTuDongXacNhan,
  TRANG_THAI_PHIEU_THU_DUOC,
} from '../billing/quy-tac-tinh-tien.js';
import { capNhatPhieuQuaHan } from '../billing/tai-chinh.common.js';
import { capNhatLoiMoiKetNoiHetHan } from '../direct-connections/direct-connections.constants.js';
import {
  type DashboardDto,
  type DashboardFinanceDto,
  type DashboardOperationsDto,
  type DashboardQueryDto,
  type DashboardRevenuePointDto,
  SO_THANG_BIEU_DO_MAC_DINH,
} from './dto/dashboard.dto.js';

const TRANG_THAI_YEU_CAU_DANG_XU_LY: readonly TrangThaiYeuCau[] = [
  'MOI',
  'DA_TU_VAN',
  'DANG_TIM_GS',
  'DA_DE_XUAT',
  'DANG_HOC_THU',
];

const TRANG_THAI_PHIEU_DOANH_THU: readonly TrangThaiPhieuHocPhi[] = [
  'DA_PHAT_HANH',
  'THANH_TOAN_MOT_PHAN',
  'DA_THANH_TOAN',
  'QUA_HAN',
];

/** Cộng/trừ số tháng nguyên vào kỳ 'YYYY-MM'. */
export function congKyThang(ky: string, soThang: number): string {
  const [nam, thang] = ky.split('-').map(Number);
  const tongThang = nam * 12 + (thang - 1) + soThang;
  const namMoi = Math.floor(tongThang / 12);
  const thangMoi = (tongThang % 12) + 1;
  return `${String(namMoi).padStart(4, '0')}-${String(thangMoi).padStart(2, '0')}`;
}

/** Danh sách soThang kỳ liên tiếp (cũ → mới), kết thúc ở kyCuoi. */
export function danhSachKyThang(kyCuoi: string, soThang: number): string[] {
  const ketQua: string[] = [];
  for (let i = soThang - 1; i >= 0; i -= 1) {
    ketQua.push(congKyThang(kyCuoi, -i));
  }
  return ketQua;
}

@Injectable()
export class ReportsService {
  private static readonly LAZY_SYNC_TTL_MS = 60_000;
  private lastLazySyncAt = 0;
  private lazySyncInFlight: Promise<void> | null = null;

  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(
    query: DashboardQueryDto,
    user: AuthUser,
    bayGio: Date = new Date(),
  ): Promise<DashboardDto> {
    const kyHienTai = kyThangTaiVietNam(bayGio);
    const kyThang = query.kyThang ?? kyHienTai;
    if (kyThang > kyHienTai) {
      throw new BadRequestException(
        'kyThang không được là tháng trong tương lai',
      );
    }
    const soThang = query.soThang ?? SO_THANG_BIEU_DO_MAC_DINH;
    const homNay = homNayTaiVietNam(bayGio);

    // Lazy sync trạng thái buổi, phiếu học phí và lời mời kết nối trực tiếp trước khi đếm.
    await this.dongBoTrangThaiTruocKhiDem(bayGio, homNay);

    const [nghiepVu, taiChinh] = await Promise.all([
      this.tinhSoLieuNghiepVu(kyThang),
      user.vaiTro === VaiTro.QUAN_LY
        ? this.tinhSoLieuTaiChinh(kyThang, soThang)
        : Promise.resolve(null),
    ]);

    return {
      kyThang,
      thoiDiemTinh: bayGio.toISOString(),
      nghiepVu,
      taiChinh,
    };
  }

  private async docHanPhuHuynhXacNhanGio(): Promise<number> {
    const ts = await docThamSo(this.prisma, ['buoi_hoc_han_xu_ly_gio']);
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

  private async dongBoTrangThaiTruocKhiDem(
    bayGio: Date,
    homNay: string,
  ): Promise<void> {
    const useThrottle = !process.env.VITEST;
    if (useThrottle) {
      if (Date.now() - this.lastLazySyncAt < ReportsService.LAZY_SYNC_TTL_MS) {
        return;
      }
      if (this.lazySyncInFlight) {
        return this.lazySyncInFlight;
      }
    }

    const task = (async () => {
      const soGio = await this.docHanPhuHuynhXacNhanGio();
      const moc48Gio = moc48GioTuDongXacNhan(bayGio, soGio);

      await Promise.all([
        this.prisma.buoiHoc.updateMany({
          where: {
            trangThai: 'CHUA_DIEN_RA',
            thoiGianKetThuc: { lte: bayGio },
          },
          data: { trangThai: 'CHO_XAC_NHAN' },
        }),
        this.prisma.xacNhanBuoiHoc.updateMany({
          where: {
            trangThai: 'CHUA_XAC_NHAN',
            buoiHoc: {
              trangThai: 'DA_DIEN_RA',
              thoiGianKetThuc: { lte: moc48Gio },
            },
          },
          data: { trangThai: 'TU_DONG_XAC_NHAN', thoiDiemPhanHoi: bayGio },
        }),
        capNhatPhieuQuaHan(this.prisma, homNay),
        capNhatLoiMoiKetNoiHetHan(this.prisma, {}, bayGio),
      ]);
      if (useThrottle) {
        this.lastLazySyncAt = Date.now();
      }
    })().finally(() => {
      this.lazySyncInFlight = null;
    });

    if (useThrottle) {
      this.lazySyncInFlight = task;
    }
    return task;
  }

  private async tinhSoLieuNghiepVu(
    kyThang: string,
  ): Promise<DashboardOperationsDto> {
    const dauKy = dauNgayVietNam(`${kyThang}-01`);
    const cuoiKy = dauNgayVietNam(`${congKyThang(kyThang, 1)}-01`);

    const [
      soHocVienDangHoc,
      soGiaSuDangHoatDong,
      soLopDangHoc,
      soLopHocThu,
      soYeuCauDangXuLy,
      soBuoiChoGiaSuCapNhat,
      soBuoiChoPhuHuynhXacNhan,
      soBuoiPhanDoi,
      daMoKhoaTrongKy,
      tongDaMoKhoa,
      dangChoPhanHoi,
    ] = await Promise.all([
      this.prisma.hocVien.count({
        where: {
          ghiDanh: {
            some: {
              trangThai: 'DANG_HOC',
              lopHoc: { trangThai: { in: ['HOC_THU', 'DANG_HOC'] } },
            },
          },
        },
      }),
      this.prisma.giaSu.count({
        where: { trangThai: 'DANG_HOAT_DONG' },
      }),
      this.prisma.lopHoc.count({
        where: { trangThai: 'DANG_HOC' },
      }),
      this.prisma.lopHoc.count({
        where: { trangThai: 'HOC_THU' },
      }),
      this.prisma.yeuCau.count({
        where: { trangThai: { in: [...TRANG_THAI_YEU_CAU_DANG_XU_LY] } },
      }),
      this.prisma.buoiHoc.count({
        where: { trangThai: 'CHO_XAC_NHAN' },
      }),
      this.prisma.buoiHoc.count({
        where: {
          trangThai: 'DA_DIEN_RA',
          xacNhan: { some: { trangThai: 'CHUA_XAC_NHAN' } },
        },
      }),
      this.prisma.buoiHoc.count({
        where: {
          xacNhan: { some: { trangThai: 'PHAN_DOI' } },
        },
      }),
      this.prisma.loiMoiKetNoi.count({
        where: {
          trangThai: 'DONG_Y',
          thoiDiemMoKhoa: { gte: dauKy, lt: cuoiKy },
        },
      }),
      this.prisma.loiMoiKetNoi.count({
        where: { trangThai: 'DONG_Y' },
      }),
      this.prisma.loiMoiKetNoi.count({
        where: { trangThai: 'DA_GUI' },
      }),
    ]);

    return {
      soHocVienDangHoc,
      soGiaSuDangHoatDong,
      soLopDangHoc,
      soLopHocThu,
      soYeuCauDangXuLy,
      soBuoiChoGiaSuCapNhat,
      soBuoiChoPhuHuynhXacNhan,
      soBuoiPhanDoi,
      ketNoiTrucTiep: {
        daMoKhoaTrongKy,
        tongDaMoKhoa,
        dangChoPhanHoi,
      },
    };
  }

  private async tinhSoLieuTaiChinh(
    kyThang: string,
    soThang: number,
  ): Promise<DashboardFinanceDto> {
    const cacKy = danhSachKyThang(kyThang, soThang);
    const batDauBieuDo = dauNgayVietNam(`${cacKy[0]}-01`);
    const ketThucBieuDo = dauNgayVietNam(`${congKyThang(kyThang, 1)}-01`);

    const [
      doanhThuTheoKyRows,
      phieuThuRows,
      congNoAgg,
      soPhieuQuaHan,
      thuLaoTheoTrangThaiRows,
    ] = await Promise.all([
      this.prisma.phieuHocPhi.groupBy({
        by: ['kyThang'],
        where: {
          kyThang: { in: cacKy },
          trangThai: { in: [...TRANG_THAI_PHIEU_DOANH_THU] },
        },
        _sum: { tongTien: true },
      }),
      this.prisma.phieuThu.findMany({
        where: {
          trangThai: 'HOP_LE',
          ngayThanhToan: { gte: batDauBieuDo, lt: ketThucBieuDo },
        },
        select: { soTien: true, ngayThanhToan: true },
      }),
      this.prisma.phieuHocPhi.aggregate({
        where: { trangThai: { in: [...TRANG_THAI_PHIEU_THU_DUOC] } },
        _sum: { conNo: true },
      }),
      this.prisma.phieuHocPhi.count({
        where: { trangThai: 'QUA_HAN' },
      }),
      this.prisma.bangThuLao.groupBy({
        by: ['trangThai'],
        where: {
          kyThang,
          trangThai: { in: ['DA_CHOT', 'DA_CHI_TRA'] },
        },
        _sum: { thucNhan: true },
      }),
    ]);

    const doanhThuTheoKy = new Map<string, number>();
    for (const row of doanhThuTheoKyRows) {
      doanhThuTheoKy.set(row.kyThang, row._sum.tongTien ?? 0);
    }

    const thucThuTheoKy = new Map<string, number>();
    for (const pt of phieuThuRows) {
      const ky = kyThangTaiVietNam(pt.ngayThanhToan);
      thucThuTheoKy.set(ky, (thucThuTheoKy.get(ky) ?? 0) + pt.soTien);
    }

    const bieuDoDoanhThu: DashboardRevenuePointDto[] = cacKy.map((ky) => ({
      kyThang: ky,
      doanhThuPhatSinh: doanhThuTheoKy.get(ky) ?? 0,
      thucThu: thucThuTheoKy.get(ky) ?? 0,
    }));

    let thuLaoPhatSinh = 0;
    let thuLaoDaChi = 0;
    for (const row of thuLaoTheoTrangThaiRows) {
      const tong = row._sum.thucNhan ?? 0;
      thuLaoPhatSinh += tong;
      if (row.trangThai === 'DA_CHI_TRA') {
        thuLaoDaChi += tong;
      }
    }

    return {
      doanhThuPhatSinh: doanhThuTheoKy.get(kyThang) ?? 0,
      thucThu: thucThuTheoKy.get(kyThang) ?? 0,
      congNo: congNoAgg._sum.conNo ?? 0,
      soPhieuQuaHan,
      thuLaoPhatSinh,
      thuLaoDaChi,
      bieuDoDoanhThu,
    };
  }
}
