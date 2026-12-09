import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { ngaySangDate } from '../../common/ngay-gio.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { BillingCalculationService } from './billing-calculation.service.js';
import { GHI_CHU_DIEM_DANH_TU_TAO } from './tai-chinh.common.js';

const keToan: AuthUser = { id: 1, vaiTro: VaiTro.QUAN_LY };
/** 10:00 ngày 09/12/2026 giờ Việt Nam. */
const BAY_GIO = new Date('2026-12-09T03:00:00.000Z');

const THAM_SO = [
  {
    ma: 'hoc_vien_vang_khong_phep_phan_tram',
    giaTri: { hocPhi: 50, thuLao: 50 },
  },
  { ma: 'hoc_thu_khong_dat_thu_lao_phan_tram', giaTri: 50 },
  {
    ma: 'buoi_hoc_han_xu_ly_gio',
    giaTri: { giaSuCapNhat: 24, phuHuynhXacNhan: 48, nhanVienXacMinh: 72 },
  },
  {
    ma: 'tai_chinh_lich_theo_thang',
    giaTri: { lapNhap: 1, phatHanhVaChot: 3, hanThanhToan: 10, chiThuLao: 15 },
  },
];

interface DiemDanhRow {
  id: number;
  ghiDanhId: number;
  nguoiThanhToanId: number;
  trangThai: string;
  chiTietPhieuHocPhi: { id: number } | null;
}

function buoiRow(
  id: number,
  ngayGioUtc: string,
  over: Record<string, unknown> = {},
  diemDanh: Partial<DiemDanhRow>[] = [{}],
) {
  const batDau = new Date(ngayGioUtc);
  return {
    id,
    lopHocId: 12,
    giaSuThucDayId: 16,
    phanCongThucDayId: 5,
    thoiGianBatDau: batDau,
    thoiGianKetThuc: new Date(batDau.getTime() + 90 * 60_000),
    loai: 'THUONG',
    trangThai: 'DA_DIEN_RA',
    benNghi: null,
    ketQuaHocThu: null,
    chiTietBangThuLao: null,
    xacNhan: [{ nguoiThanhToanId: 7, trangThai: 'DA_XAC_NHAN' }],
    diemDanh: diemDanh.map((d, i) => ({
      id: id * 10 + i,
      ghiDanhId: 30,
      nguoiThanhToanId: 7,
      trangThai: 'CO_MAT',
      chiTietPhieuHocPhi: null,
      ...d,
    })),
    ...over,
  };
}

interface TrangThaiGiaLap {
  phieuKy?: unknown[];
  bangKy?: unknown[];
  buoi?: unknown[];
  buoiNghi?: unknown[];
  ghiDanh?: unknown[];
  maHp?: string[];
  maTl?: string[];
  nhanVien?: { id: number } | null;
}

function taoTx(s: TrangThaiGiaLap = {}) {
  let idMoi = 500;
  return {
    $queryRaw: vi.fn().mockResolvedValue([]),
    nhanVien: {
      findUnique: vi
        .fn()
        .mockResolvedValue(s.nhanVien === undefined ? { id: 3 } : s.nhanVien),
    },
    thamSoNghiepVu: { findMany: vi.fn().mockResolvedValue(THAM_SO) },
    xacNhanBuoiHoc: {
      updateMany: vi.fn().mockResolvedValue({ count: 2 }),
      createMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    phieuHocPhi: {
      findMany: vi.fn((args: { where: { kyThang?: string } }) =>
        Promise.resolve(
          args.where.kyThang
            ? (s.phieuKy ?? [])
            : (s.maHp ?? []).map((ma) => ({ ma })),
        ),
      ),
      create: vi.fn(() => Promise.resolve({ id: (idMoi += 1) })),
      update: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({}),
    },
    bangThuLao: {
      findMany: vi.fn((args: { where: { kyThang?: string } }) =>
        Promise.resolve(
          args.where.kyThang
            ? (s.bangKy ?? [])
            : (s.maTl ?? []).map((ma) => ({ ma })),
        ),
      ),
      create: vi.fn(() => Promise.resolve({ id: (idMoi += 1) })),
      update: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({}),
    },
    chiTietPhieuHocPhi: {
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      createMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    chiTietBangThuLao: {
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      createMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    buoiHoc: {
      findMany: vi.fn((args: { where: { benNghi?: string } }) =>
        Promise.resolve(
          args.where.benNghi ? (s.buoiNghi ?? []) : (s.buoi ?? []),
        ),
      ),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    ghiDanh: { findMany: vi.fn().mockResolvedValue(s.ghiDanh ?? []) },
    diemDanh: {
      createMany: vi.fn().mockResolvedValue({ count: 0 }),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    giaGhiDanh: {
      findMany: vi.fn().mockResolvedValue([
        {
          ghiDanhId: 30,
          hieuLucTuNgay: ngaySangDate('2026-11-01'),
          hocPhiMoiBuoi: 200_000,
        },
      ]),
    },
    phanCong: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 5,
          lopHocId: 12,
          giaSuId: 16,
          hieuLucTuNgay: ngaySangDate('2026-11-01'),
          hieuLucDenNgay: null,
          thuLaoMoiBuoi: 160_000,
        },
      ]),
    },
    nhatKyThayDoi: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
  };
}

function taoService(tx: ReturnType<typeof taoTx>) {
  const prisma = {
    $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
  };
  return {
    service: new BillingCalculationService(prisma as unknown as PrismaService),
    prisma,
  };
}

/** Hai buổi có mặt trong tháng 11 (giờ VN 18:00) của người thanh toán 7, GS 16. */
const HAI_BUOI = [
  buoiRow(201, '2026-11-03T11:00:00.000Z'),
  buoiRow(202, '2026-11-05T11:00:00.000Z'),
];

describe('BillingCalculationService.calculate', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(BAY_GIO);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('kỳ trong tương lai → 400, không mở transaction', async () => {
    const tx = taoTx();
    const { service, prisma } = taoService(tx);
    await expect(
      service.calculate({ kyThang: '2027-01' }, keToan),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('tài khoản QUAN_LY chưa gắn hồ sơ nhân viên → 403', async () => {
    const tx = taoTx({ nhanVien: null });
    const { service } = taoService(tx);
    await expect(
      service.calculate({ kyThang: '2026-11' }, keToan),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('lần đầu: khóa tuần tự, tự xác nhận quá 48h, lập HP-2611-0001 và TL-2611-0001 kèm snapshot', async () => {
    const tx = taoTx({ buoi: HAI_BUOI });
    const { service } = taoService(tx);

    const kq = await service.calculate({ kyThang: '2026-11' }, keToan);

    // pg_advisory_xact_lock + khóa phiếu/bảng của kỳ
    expect(tx.$queryRaw).toHaveBeenCalledTimes(3);
    expect(tx.xacNhanBuoiHoc.updateMany).toHaveBeenCalledWith({
      where: {
        trangThai: 'CHUA_XAC_NHAN',
        buoiHoc: {
          trangThai: 'DA_DIEN_RA',
          thoiGianBatDau: { lt: new Date('2026-11-30T17:00:00.000Z') },
          thoiGianKetThuc: { lte: new Date('2026-12-07T03:00:00.000Z') },
        },
      },
      data: { trangThai: 'TU_DONG_XAC_NHAN', thoiDiemPhanHoi: BAY_GIO },
    });
    expect(tx.phieuHocPhi.create).toHaveBeenCalledWith({
      data: {
        ma: 'HP-2611-0001',
        nguoiThanhToanId: 7,
        kyThang: '2026-11',
        nguoiLapId: 3,
        ngayLap: BAY_GIO,
        hanThanhToan: ngaySangDate('2026-12-10'),
        tongTien: 400_000,
        conNo: 400_000,
        trangThai: 'NHAP',
      },
      select: { id: true },
    });
    expect(tx.chiTietPhieuHocPhi.createMany).toHaveBeenCalledWith({
      data: [
        {
          phieuHocPhiId: 501,
          diemDanhId: 2010,
          donGiaSnapshot: 200_000,
          heSoTinhPhi: 100,
          thanhTien: 200_000,
        },
        {
          phieuHocPhiId: 501,
          diemDanhId: 2020,
          donGiaSnapshot: 200_000,
          heSoTinhPhi: 100,
          thanhTien: 200_000,
        },
      ],
    });
    expect(tx.diemDanh.updateMany).toHaveBeenCalledWith({
      where: { id: { in: [2010, 2020] } },
      data: { donGiaSnapshot: 200_000, heSoTinhPhi: 100 },
    });
    expect(tx.bangThuLao.create).toHaveBeenCalledWith({
      data: {
        ma: 'TL-2611-0001',
        giaSuId: 16,
        kyThang: '2026-11',
        soBuoiDaDay: 2,
        soBuoiHvNghiKhongPhep: 0,
        tongThuLao: 320_000,
        thucNhan: 320_000,
        trangThai: 'NHAP',
      },
      select: { id: true },
    });
    expect(tx.buoiHoc.updateMany).toHaveBeenCalledWith({
      where: { id: { in: [201, 202] } },
      data: { thuLaoSnapshot: 160_000, kyThuLao: '2026-11' },
    });
    expect(kq).toEqual({
      kyThang: '2026-11',
      soBuoiTuDongXacNhan: 2,
      soBuoiChuaDuDieuKien: 0,
      hocPhi: {
        soPhieuTaoMoi: 1,
        soPhieuTinhLai: 0,
        soPhieuDaKhoa: 0,
        tongTienNhap: 400_000,
      },
      thuLao: {
        soBangTaoMoi: 1,
        soBangTinhLai: 0,
        soBangDaKhoa: 0,
        tongThucNhanNhap: 320_000,
      },
      thoiDiemTinh: BAY_GIO.toISOString(),
    });
    expect(tx.nhatKyThayDoi.createMany).toHaveBeenCalledOnce();
  });

  it('mã mới nối tiếp mã đã có trong kỳ', async () => {
    const tx = taoTx({
      buoi: HAI_BUOI,
      maHp: ['HP-2611-0007'],
      maTl: ['TL-2611-0002'],
    });
    const { service } = taoService(tx);
    await service.calculate({ kyThang: '2026-11' }, keToan);
    expect(tx.phieuHocPhi.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ ma: 'HP-2611-0008' }),
      }),
    );
    expect(tx.bangThuLao.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ ma: 'TL-2611-0003' }),
      }),
    );
  });

  it('bấm lại (idempotent): phiếu/bảng NHAP được gỡ chi tiết, tính lại, giữ điều chỉnh và khấu trừ, không tạo mới', async () => {
    const tx = taoTx({
      buoi: HAI_BUOI,
      phieuKy: [
        {
          id: 41,
          ma: 'HP-2611-0001',
          nguoiThanhToanId: 7,
          trangThai: 'NHAP',
          dieuChinh: -100_000,
          daThanhToan: 0,
        },
      ],
      bangKy: [
        {
          id: 9,
          ma: 'TL-2611-0001',
          giaSuId: 16,
          trangThai: 'NHAP',
          dieuChinh: null,
          khauTru: 20_000,
        },
      ],
    });
    const { service } = taoService(tx);

    const kq = await service.calculate({ kyThang: '2026-11' }, keToan);

    expect(tx.chiTietPhieuHocPhi.deleteMany).toHaveBeenCalledWith({
      where: { phieuHocPhiId: { in: [41] } },
    });
    expect(tx.chiTietBangThuLao.deleteMany).toHaveBeenCalledWith({
      where: { bangThuLaoId: { in: [9] } },
    });
    expect(tx.phieuHocPhi.create).not.toHaveBeenCalled();
    expect(tx.bangThuLao.create).not.toHaveBeenCalled();
    expect(tx.phieuHocPhi.update).toHaveBeenCalledWith({
      where: { id: 41 },
      data: { tongTien: 300_000, conNo: 300_000 },
    });
    expect(tx.bangThuLao.update).toHaveBeenCalledWith({
      where: { id: 9 },
      data: {
        soBuoiDaDay: 2,
        soBuoiHvNghiKhongPhep: 0,
        tongThuLao: 320_000,
        thucNhan: 300_000,
      },
    });
    expect(kq.hocPhi).toEqual({
      soPhieuTaoMoi: 0,
      soPhieuTinhLai: 1,
      soPhieuDaKhoa: 0,
      tongTienNhap: 300_000,
    });
    expect(kq.thuLao).toEqual({
      soBangTaoMoi: 0,
      soBangTinhLai: 1,
      soBangDaKhoa: 0,
      tongThucNhanNhap: 300_000,
    });
  });

  it('phiếu đã phát hành / bảng đã chốt của kỳ bị khóa: không gỡ, không tạo phiếu thứ hai', async () => {
    const tx = taoTx({
      buoi: HAI_BUOI,
      phieuKy: [
        {
          id: 41,
          ma: 'HP-2611-0001',
          nguoiThanhToanId: 7,
          trangThai: 'DA_PHAT_HANH',
          dieuChinh: null,
          daThanhToan: 0,
        },
      ],
      bangKy: [
        {
          id: 9,
          ma: 'TL-2611-0001',
          giaSuId: 16,
          trangThai: 'DA_CHOT',
          dieuChinh: null,
          khauTru: null,
        },
      ],
    });
    const { service } = taoService(tx);

    const kq = await service.calculate({ kyThang: '2026-11' }, keToan);

    expect(tx.chiTietPhieuHocPhi.deleteMany).not.toHaveBeenCalled();
    expect(tx.chiTietBangThuLao.deleteMany).not.toHaveBeenCalled();
    expect(tx.phieuHocPhi.create).not.toHaveBeenCalled();
    expect(tx.bangThuLao.create).not.toHaveBeenCalled();
    expect(tx.chiTietPhieuHocPhi.createMany).not.toHaveBeenCalled();
    expect(kq.hocPhi.soPhieuDaKhoa).toBe(1);
    expect(kq.thuLao.soBangDaKhoa).toBe(1);
  });

  it('phiếu/bảng NHAP không còn dòng nào và không có điều chỉnh → xóa, không đếm là tính lại', async () => {
    const tx = taoTx({
      buoi: [],
      phieuKy: [
        {
          id: 41,
          ma: 'HP-2611-0001',
          nguoiThanhToanId: 7,
          trangThai: 'NHAP',
          dieuChinh: null,
          daThanhToan: 0,
        },
      ],
      bangKy: [
        {
          id: 9,
          ma: 'TL-2611-0001',
          giaSuId: 16,
          trangThai: 'NHAP',
          dieuChinh: null,
          khauTru: null,
        },
      ],
    });
    const { service } = taoService(tx);
    const kq = await service.calculate({ kyThang: '2026-11' }, keToan);
    expect(tx.phieuHocPhi.delete).toHaveBeenCalledWith({ where: { id: 41 } });
    expect(tx.bangThuLao.delete).toHaveBeenCalledWith({ where: { id: 9 } });
    expect(kq.hocPhi).toMatchObject({ soPhieuTinhLai: 0, tongTienNhap: 0 });
    expect(kq.thuLao).toMatchObject({ soBangTinhLai: 0, tongThucNhanNhap: 0 });
  });

  it('gỡ snapshot của dòng thuộc phiếu/bảng NHAP trước khi gỡ chi tiết, rồi ghi lại cho dòng còn được tính', async () => {
    const tx = taoTx({
      buoi: HAI_BUOI,
      phieuKy: [
        {
          id: 41,
          ma: 'HP-2611-0001',
          nguoiThanhToanId: 7,
          trangThai: 'NHAP',
          dieuChinh: null,
          daThanhToan: 0,
        },
      ],
      bangKy: [
        {
          id: 9,
          ma: 'TL-2611-0001',
          giaSuId: 16,
          trangThai: 'NHAP',
          dieuChinh: null,
          khauTru: null,
        },
      ],
    });
    const { service } = taoService(tx);
    await service.calculate({ kyThang: '2026-11' }, keToan);

    expect(tx.diemDanh.updateMany).toHaveBeenNthCalledWith(1, {
      where: { chiTietPhieuHocPhi: { is: { phieuHocPhiId: { in: [41] } } } },
      data: { donGiaSnapshot: null, heSoTinhPhi: null },
    });
    expect(tx.buoiHoc.updateMany).toHaveBeenNthCalledWith(1, {
      where: { chiTietBangThuLao: { is: { bangThuLaoId: { in: [9] } } } },
      data: { thuLaoSnapshot: null, kyThuLao: null },
    });
    // Khóa ngoại chi tiết → điểm danh/buổi phải còn lúc reset, nên reset chạy trước deleteMany.
    expect(tx.diemDanh.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
      tx.chiTietPhieuHocPhi.deleteMany.mock.invocationCallOrder[0],
    );
    expect(tx.buoiHoc.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
      tx.chiTietBangThuLao.deleteMany.mock.invocationCallOrder[0],
    );
    // Hai buổi vẫn được tính → snapshot ghi lại sau đó.
    expect(tx.diemDanh.updateMany).toHaveBeenLastCalledWith({
      where: { id: { in: [2010, 2020] } },
      data: { donGiaSnapshot: 200_000, heSoTinhPhi: 100 },
    });
    expect(tx.buoiHoc.updateMany).toHaveBeenLastCalledWith({
      where: { id: { in: [201, 202] } },
      data: { thuLaoSnapshot: 160_000, kyThuLao: '2026-11' },
    });
  });

  it('không có bản NHAP → không reset snapshot của phiếu/bảng đã khóa', async () => {
    const tx = taoTx({ buoi: [] });
    const { service } = taoService(tx);
    await service.calculate({ kyThang: '2026-11' }, keToan);
    expect(tx.diemDanh.updateMany).not.toHaveBeenCalled();
    expect(tx.buoiHoc.updateMany).not.toHaveBeenCalled();
  });

  it('tính lại làm phiếu và bảng NHAP âm → 409 nêu đủ mã, không ghi phiếu/bảng nào', async () => {
    const tx = taoTx({
      buoi: HAI_BUOI,
      phieuKy: [
        {
          id: 41,
          ma: 'HP-2611-0001',
          nguoiThanhToanId: 7,
          trangThai: 'NHAP',
          dieuChinh: -500_000,
          daThanhToan: 0,
        },
      ],
      bangKy: [
        {
          id: 9,
          ma: 'TL-2611-0001',
          giaSuId: 16,
          trangThai: 'NHAP',
          dieuChinh: null,
          khauTru: 400_000,
        },
      ],
    });
    const { service } = taoService(tx);

    const loi = await service
      .calculate({ kyThang: '2026-11' }, keToan)
      .catch((e: unknown) => e);

    expect(loi).toBeInstanceOf(ConflictException);
    const thongBao = (loi as ConflictException).message;
    expect(thongBao).toContain(
      'HP-2611-0001 (thành tiền 400000, điều chỉnh -500000 → -100000)',
    );
    expect(thongBao).toContain(
      'TL-2611-0001 (thù lao 320000, điều chỉnh 0, khấu trừ 400000 → -80000)',
    );
    expect(tx.phieuHocPhi.update).not.toHaveBeenCalled();
    expect(tx.bangThuLao.update).not.toHaveBeenCalled();
    expect(tx.chiTietPhieuHocPhi.createMany).not.toHaveBeenCalled();
    expect(tx.nhatKyThayDoi.createMany).not.toHaveBeenCalled();
  });

  it('phiếu NHAP không còn dòng nào nhưng còn điều chỉnh âm → 409 thay vì ghi tổng âm', async () => {
    const tx = taoTx({
      buoi: [],
      phieuKy: [
        {
          id: 41,
          ma: 'HP-2611-0001',
          nguoiThanhToanId: 7,
          trangThai: 'NHAP',
          dieuChinh: -100_000,
          daThanhToan: 0,
        },
      ],
    });
    const { service } = taoService(tx);
    await expect(
      service.calculate({ kyThang: '2026-11' }, keToan),
    ).rejects.toThrow(
      'HP-2611-0001 (thành tiền 0, điều chỉnh -100000 → -100000)',
    );
    expect(tx.phieuHocPhi.update).not.toHaveBeenCalled();
    expect(tx.phieuHocPhi.delete).not.toHaveBeenCalled();
  });

  it('tổng đúng bằng 0 sau điều chỉnh không bị coi là âm', async () => {
    const tx = taoTx({
      buoi: HAI_BUOI,
      phieuKy: [
        {
          id: 41,
          ma: 'HP-2611-0001',
          nguoiThanhToanId: 7,
          trangThai: 'NHAP',
          dieuChinh: -400_000,
          daThanhToan: 0,
        },
      ],
    });
    const { service } = taoService(tx);
    await service.calculate({ kyThang: '2026-11' }, keToan);
    expect(tx.phieuHocPhi.update).toHaveBeenCalledWith({
      where: { id: 41 },
      data: { tongTien: 0, conNo: 0 },
    });
  });

  it('người chỉ có buổi 0% (vắng có phép) → không lập phiếu 0 đồng, gia sư cũng không có thù lao', async () => {
    const tx = taoTx({
      buoi: [
        buoiRow(201, '2026-11-03T11:00:00.000Z', {}, [
          { trangThai: 'VANG_CO_PHEP' },
        ]),
      ],
    });
    const { service } = taoService(tx);
    const kq = await service.calculate({ kyThang: '2026-11' }, keToan);
    expect(tx.phieuHocPhi.create).not.toHaveBeenCalled();
    expect(tx.bangThuLao.create).not.toHaveBeenCalled();
    expect(kq.hocPhi.soPhieuTaoMoi).toBe(0);
  });

  it('buổi NGHI_KHONG_PHEP do học viên chưa có điểm danh → tạo DiemDanh VANG_KHONG_PHEP + XacNhan TU_DONG cho HV ghi danh hiệu lực', async () => {
    const tx = taoTx({
      buoiNghi: [
        {
          id: 210,
          lopHocId: 12,
          thoiGianBatDau: new Date('2026-11-20T11:00:00.000Z'),
          xacNhan: [],
        },
      ],
      ghiDanh: [
        {
          id: 30,
          lopHocId: 12,
          hocVienId: 5,
          nguoiThanhToanId: 7,
          hieuLucTuNgay: ngaySangDate('2026-11-01'),
          hieuLucDenNgay: null,
        },
        // Đã rời lớp từ 15/11 → không còn hiệu lực ngày 20/11.
        {
          id: 31,
          lopHocId: 12,
          hocVienId: 6,
          nguoiThanhToanId: 8,
          hieuLucTuNgay: ngaySangDate('2026-11-01'),
          hieuLucDenNgay: ngaySangDate('2026-11-15'),
        },
      ],
    });
    const { service } = taoService(tx);
    await service.calculate({ kyThang: '2026-11' }, keToan);

    expect(tx.xacNhanBuoiHoc.createMany).toHaveBeenCalledWith({
      data: [
        {
          buoiHocId: 210,
          nguoiThanhToanId: 7,
          trangThai: 'TU_DONG_XAC_NHAN',
          thoiDiemPhanHoi: BAY_GIO,
        },
      ],
      skipDuplicates: true,
    });
    expect(tx.diemDanh.createMany).toHaveBeenCalledWith({
      data: [
        {
          buoiHocId: 210,
          lopHocId: 12,
          ghiDanhId: 30,
          hocVienId: 5,
          nguoiThanhToanId: 7,
          trangThai: 'VANG_KHONG_PHEP',
          ghiChu: GHI_CHU_DIEM_DANH_TU_TAO,
        },
      ],
      skipDuplicates: true,
    });
  });

  it('nạp buổi của kỳ này và các kỳ trước còn dòng chưa vào phiếu/bảng (lùi kỳ)', async () => {
    const tx = taoTx();
    const { service } = taoService(tx);
    await service.calculate({ kyThang: '2026-11' }, keToan);
    const lanNap = tx.buoiHoc.findMany.mock.calls.find(
      ([args]) => !(args as { where: { benNghi?: string } }).where.benNghi,
    );
    expect(lanNap?.[0]).toMatchObject({
      where: {
        thoiGianBatDau: { lt: new Date('2026-11-30T17:00:00.000Z') },
        AND: [
          {
            OR: [
              {
                trangThai: {
                  in: ['DA_DIEN_RA', 'NGHI_KHONG_PHEP', 'CHO_XAC_NHAN'],
                },
              },
              { trangThai: 'CHUA_DIEN_RA', thoiGianKetThuc: { lte: BAY_GIO } },
            ],
          },
          {
            OR: [
              { chiTietBangThuLao: { is: null } },
              { diemDanh: { some: { chiTietPhieuHocPhi: { is: null } } } },
            ],
          },
        ],
      },
    });
  });
});
