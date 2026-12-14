import { BadRequestException } from '@nestjs/common';
import { vi } from 'vitest';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { dauNgayVietNam, ngaySangDate } from '../../common/ngay-gio.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import {
  congKyThang,
  danhSachKyThang,
  ReportsService,
} from './reports.service.js';

const QUAN_LY: AuthUser = {
  id: 1,
  vaiTro: VaiTro.QUAN_LY,
};

const DIEU_PHOI: AuthUser = {
  id: 2,
  vaiTro: VaiTro.DIEU_PHOI,
};

function createPrismaMock() {
  const prisma = {
    thamSoNghiepVu: {
      findMany: vi.fn().mockResolvedValue([
        {
          ma: 'buoi_hoc_han_xu_ly_gio',
          giaTri: { phuHuynhXacNhan: 48 },
        },
      ]),
    },
    buoiHoc: {
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      count: vi.fn().mockResolvedValue(0),
    },
    xacNhanBuoiHoc: {
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    phieuHocPhi: {
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      groupBy: vi.fn().mockResolvedValue([]),
      aggregate: vi.fn().mockResolvedValue({ _sum: { conNo: 0 } }),
      count: vi.fn().mockResolvedValue(0),
    },
    phieuThu: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    bangThuLao: {
      groupBy: vi.fn().mockResolvedValue([]),
    },
    hocVien: {
      count: vi.fn().mockResolvedValue(0),
    },
    giaSu: {
      count: vi.fn().mockResolvedValue(0),
    },
    lopHoc: {
      count: vi.fn().mockResolvedValue(0),
    },
    yeuCau: {
      count: vi.fn().mockResolvedValue(0),
    },
    loiMoiKetNoi: {
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      count: vi.fn().mockResolvedValue(0),
    },
  };
  return prisma;
}

describe('ReportsService', () => {
  it('congKyThang & danhSachKyThang xử lý chuyển năm chính xác', () => {
    expect(congKyThang('2026-01', -1)).toBe('2025-12');
    expect(congKyThang('2025-12', 1)).toBe('2026-01');
    expect(danhSachKyThang('2026-02', 4)).toEqual([
      '2025-11',
      '2025-12',
      '2026-01',
      '2026-02',
    ]);
  });

  it('từ chối kyThang trong tương lai (400) và không truy vấn DB', async () => {
    const prisma = createPrismaMock();
    const service = new ReportsService(prisma as unknown as PrismaService);
    const bayGio = new Date('2026-11-15T10:00:00.000Z');

    await expect(
      service.getDashboard({ kyThang: '2026-12' }, QUAN_LY, bayGio),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.buoiHoc.updateMany).not.toHaveBeenCalled();
    expect(prisma.phieuHocPhi.updateMany).not.toHaveBeenCalled();
  });

  it('chạy lazy sync CHO_XAC_NHAN, TU_DONG_XAC_NHAN (48h) và QUA_HAN trước khi đếm', async () => {
    const prisma = createPrismaMock();
    const order: string[] = [];

    prisma.buoiHoc.updateMany.mockImplementation(async () => {
      order.push('sync:buoiHoc');
      return { count: 2 };
    });
    prisma.xacNhanBuoiHoc.updateMany.mockImplementation(async () => {
      order.push('sync:xacNhan');
      return { count: 3 };
    });
    prisma.phieuHocPhi.updateMany.mockImplementation(async () => {
      order.push('sync:phieuQuaHan');
      return { count: 1 };
    });
    prisma.loiMoiKetNoi.updateMany.mockImplementation(async () => {
      order.push('sync:loiMoiKetNoi');
      return { count: 2 };
    });
    prisma.hocVien.count.mockImplementation(async () => {
      order.push('count:hocVien');
      return 10;
    });

    const service = new ReportsService(prisma as unknown as PrismaService);
    const bayGio = new Date('2026-11-30T17:30:00.000Z'); // 2026-12-01 00:30 giờ VN
    const moc48h = new Date(bayGio.getTime() - 48 * 60 * 60 * 1000);

    const res = await service.getDashboard({}, DIEU_PHOI, bayGio);

    expect(res.kyThang).toBe('2026-12');
    expect(res.thoiDiemTinh).toBe(bayGio.toISOString());

    expect(prisma.buoiHoc.updateMany).toHaveBeenCalledWith({
      where: {
        trangThai: 'CHUA_DIEN_RA',
        thoiGianKetThuc: { lte: bayGio },
      },
      data: { trangThai: 'CHO_XAC_NHAN' },
    });
    expect(prisma.xacNhanBuoiHoc.updateMany).toHaveBeenCalledWith({
      where: {
        trangThai: 'CHUA_XAC_NHAN',
        buoiHoc: {
          trangThai: 'DA_DIEN_RA',
          thoiGianKetThuc: { lte: moc48h },
        },
      },
      data: { trangThai: 'TU_DONG_XAC_NHAN', thoiDiemPhanHoi: bayGio },
    });
    expect(prisma.phieuHocPhi.updateMany).toHaveBeenCalledWith({
      where: {
        trangThai: { in: ['DA_PHAT_HANH', 'THANH_TOAN_MOT_PHAN'] },
        hanThanhToan: { lt: ngaySangDate('2026-12-01') },
        conNo: { gt: 0 },
      },
      data: { trangThai: 'QUA_HAN' },
    });

    expect(prisma.loiMoiKetNoi.updateMany).toHaveBeenCalledWith({
      where: {
        trangThai: 'DA_GUI',
        hanPhanHoi: { lte: bayGio },
      },
      data: { trangThai: 'HET_HAN' },
    });

    const idxCount = order.indexOf('count:hocVien');
    expect(order.indexOf('sync:buoiHoc')).toBeLessThan(idxCount);
    expect(order.indexOf('sync:xacNhan')).toBeLessThan(idxCount);
    expect(order.indexOf('sync:phieuQuaHan')).toBeLessThan(idxCount);
    expect(order.indexOf('sync:loiMoiKetNoi')).toBeLessThan(idxCount);
  });

  it('DIEU_PHOI nhận đủ nghiepVu và taiChinh = null (không truy vấn tài chính)', async () => {
    const prisma = createPrismaMock();
    prisma.hocVien.count.mockResolvedValue(28);
    prisma.giaSu.count.mockResolvedValue(25);
    prisma.lopHoc.count
      .mockResolvedValueOnce(18) // DANG_HOC
      .mockResolvedValueOnce(2); // HOC_THU
    prisma.yeuCau.count.mockResolvedValue(6);
    prisma.buoiHoc.count
      .mockResolvedValueOnce(1) // CHO_XAC_NHAN
      .mockResolvedValueOnce(5) // DA_DIEN_RA + CHUA_XAC_NHAN
      .mockResolvedValueOnce(2); // PHAN_DOI
    prisma.loiMoiKetNoi.count
      .mockResolvedValueOnce(4) // daMoKhoaTrongKy
      .mockResolvedValueOnce(11) // tongDaMoKhoa
      .mockResolvedValueOnce(3); // dangChoPhanHoi

    const service = new ReportsService(prisma as unknown as PrismaService);
    const bayGio = new Date('2026-12-07T08:30:00.000Z');

    const res = await service.getDashboard(
      { kyThang: '2026-11', soThang: 3 },
      DIEU_PHOI,
      bayGio,
    );

    expect(res).toEqual({
      kyThang: '2026-11',
      thoiDiemTinh: '2026-12-07T08:30:00.000Z',
      nghiepVu: {
        soHocVienDangHoc: 28,
        soGiaSuDangHoatDong: 25,
        soLopDangHoc: 18,
        soLopHocThu: 2,
        soYeuCauDangXuLy: 6,
        soBuoiChoGiaSuCapNhat: 1,
        soBuoiChoPhuHuynhXacNhan: 5,
        soBuoiPhanDoi: 2,
        ketNoiTrucTiep: {
          daMoKhoaTrongKy: 4,
          tongDaMoKhoa: 11,
          dangChoPhanHoi: 3,
        },
      },
      taiChinh: null,
    });
    expect(prisma.loiMoiKetNoi.count).toHaveBeenNthCalledWith(1, {
      where: {
        trangThai: 'DONG_Y',
        thoiDiemMoKhoa: {
          gte: dauNgayVietNam('2026-11-01'),
          lt: dauNgayVietNam('2026-12-01'),
        },
      },
    });
    expect(prisma.phieuHocPhi.groupBy).not.toHaveBeenCalled();
    expect(prisma.phieuThu.findMany).not.toHaveBeenCalled();
    expect(prisma.bangThuLao.groupBy).not.toHaveBeenCalled();
  });

  it('QUAN_LY nhận đủ taiChinh + bieuDoDoanhThu gom đúng ranh giới tháng Asia/Ho_Chi_Minh', async () => {
    const prisma = createPrismaMock();
    prisma.phieuHocPhi.groupBy.mockResolvedValue([
      { kyThang: '2026-10', _sum: { tongTien: 12_000_000 } },
      { kyThang: '2026-12', _sum: { tongTien: 23_400_000 } },
    ]);
    // 2026-11-30T16:59:59.999Z = 2026-11-30 23:59:59.999 +07:00 → thuộc 2026-11
    // 2026-11-30T17:00:00.000Z = 2026-12-01 00:00:00.000 +07:00 → thuộc 2026-12
    prisma.phieuThu.findMany.mockResolvedValue([
      {
        soTien: 5_000_000,
        ngayThanhToan: new Date('2026-11-30T16:59:59.999Z'),
      },
      {
        soTien: 15_000_000,
        ngayThanhToan: new Date('2026-11-30T17:00:00.000Z'),
      },
      {
        soTien: 2_500_000,
        ngayThanhToan: new Date('2026-12-05T03:00:00.000Z'),
      },
    ]);
    prisma.phieuHocPhi.aggregate.mockResolvedValue({
      _sum: { conNo: 8_400_000 },
    });
    prisma.phieuHocPhi.count.mockResolvedValue(2);
    prisma.bangThuLao.groupBy.mockResolvedValue([
      { trangThai: 'DA_CHOT', _sum: { thucNhan: 10_000_000 } },
      { trangThai: 'DA_CHI_TRA', _sum: { thucNhan: 7_800_000 } },
    ]);

    const service = new ReportsService(prisma as unknown as PrismaService);
    const bayGio = new Date('2026-12-10T08:00:00.000Z');

    const res = await service.getDashboard(
      { kyThang: '2026-12', soThang: 3 },
      QUAN_LY,
      bayGio,
    );

    expect(prisma.phieuThu.findMany).toHaveBeenCalledWith({
      where: {
        trangThai: 'HOP_LE',
        ngayThanhToan: {
          gte: dauNgayVietNam('2026-10-01'),
          lt: dauNgayVietNam('2027-01-01'),
        },
      },
      select: { soTien: true, ngayThanhToan: true },
    });

    expect(res.taiChinh).toEqual({
      doanhThuPhatSinh: 23_400_000,
      thucThu: 17_500_000,
      congNo: 8_400_000,
      soPhieuQuaHan: 2,
      thuLaoPhatSinh: 17_800_000,
      thuLaoDaChi: 7_800_000,
      bieuDoDoanhThu: [
        { kyThang: '2026-10', doanhThuPhatSinh: 12_000_000, thucThu: 0 },
        { kyThang: '2026-11', doanhThuPhatSinh: 0, thucThu: 5_000_000 },
        {
          kyThang: '2026-12',
          doanhThuPhatSinh: 23_400_000,
          thucThu: 17_500_000,
        },
      ],
    });
  });
});
