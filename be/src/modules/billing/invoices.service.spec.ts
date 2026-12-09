import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { ngaySangDate } from '../../common/ngay-gio.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { PhieuHocPhiChiTietRow } from './billing.mapper.js';
import { InvoicesService } from './invoices.service.js';

const keToan: AuthUser = { id: 1, vaiTro: VaiTro.QUAN_LY };
const phuHuynh: AuthUser = { id: 4, vaiTro: VaiTro.PHU_HUYNH };
const BAY_GIO = new Date('2026-12-09T03:00:00.000Z');

function dongChiTiet(
  id: number,
  lopHoc: { id: number; ma: string },
  hocVien: { id: number; ma: string; hoTen: string },
  batDauUtc: string,
  heSo: number,
  donGia = 200_000,
) {
  const batDau = new Date(batDauUtc);
  return {
    id,
    diemDanhId: id + 1000,
    donGiaSnapshot: donGia,
    heSoTinhPhi: heSo,
    thanhTien: Math.floor((donGia * heSo) / 100),
    diemDanh: {
      trangThai:
        heSo === 100
          ? 'CO_MAT'
          : heSo === 50
            ? 'VANG_KHONG_PHEP'
            : 'VANG_CO_PHEP',
      ghiDanh: { hocVien },
      buoiHoc: {
        id: id + 200,
        ma: `BH${String(id + 200).padStart(6, '0')}`,
        thoiGianBatDau: batDau,
        thoiGianKetThuc: new Date(batDau.getTime() + 90 * 60_000),
        loai: 'THUONG',
        trangThai: 'DA_DIEN_RA',
        lopHoc: { ...lopHoc, monHoc: { ten: 'Toán' } },
      },
    },
  };
}

function chiTietRow(over: Partial<PhieuHocPhiChiTietRow> = {}) {
  const lop = { id: 12, ma: 'LP00012' };
  const bao = { id: 5, ma: 'HV00005', hoTen: 'Nguyễn Gia Bảo' };
  return {
    id: 41,
    ma: 'HP-2611-0001',
    kyThang: '2026-11',
    tongTien: 1_300_000,
    daThanhToan: 0,
    conNo: 1_300_000,
    trangThai: 'NHAP',
    ngayLap: new Date('2026-12-01T01:00:00.000Z'),
    hanThanhToan: ngaySangDate('2026-12-10'),
    thoiDiemPhatHanh: null,
    nguoiThanhToan: {
      id: 7,
      phuHuynh: {
        ma: 'PH00015',
        hoTen: 'Nguyễn Thị Lan',
        soDienThoai: '0912000001',
      },
      hocVien: null,
    },
    dieuChinh: null,
    lyDoDieuChinh: null,
    thoiDiemHuy: null,
    lyDoHuy: null,
    nguoiLap: { id: 3, ma: 'NV003', hoTen: 'Lê Thu Trang' },
    // Cố ý xáo thứ tự: mapper phải gộp theo lớp – học viên và xếp buổi theo thời gian.
    chiTiet: [
      dongChiTiet(7, lop, bao, '2026-11-26T11:00:00.000Z', 0),
      ...[1, 2, 3, 4, 5, 6].map((i) =>
        dongChiTiet(i, lop, bao, `2026-11-0${i}T11:00:00.000Z`, 100),
      ),
      dongChiTiet(8, lop, bao, '2026-11-20T11:00:00.000Z', 50),
    ],
    phieuThu: [],
    ...over,
  } as unknown as PhieuHocPhiChiTietRow;
}

function taoTx() {
  return {
    $queryRaw: vi.fn().mockResolvedValue([]),
    phieuHocPhi: {
      findUnique: vi.fn(),
      update: vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      count: vi.fn().mockResolvedValue(1),
      findMany: vi.fn().mockResolvedValue([]),
      aggregate: vi.fn().mockResolvedValue({
        _sum: { tongTien: null, daThanhToan: null, conNo: null },
      }),
    },
    chiTietPhieuHocPhi: {
      aggregate: vi.fn().mockResolvedValue({ _sum: { thanhTien: 1_300_000 } }),
    },
    phieuThu: { count: vi.fn().mockResolvedValue(0) },
    nhatKyThayDoi: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
  };
}

function taoService(tx: ReturnType<typeof taoTx>) {
  const prisma = {
    ...tx,
    $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
  };
  return new InvoicesService(prisma as unknown as PrismaService);
}

/** Lần đọc thứ nhất (sau khóa dòng) trả trạng thái phiếu, lần thứ hai trả chi tiết để ánh xạ. */
function phieuDangCo(
  tx: ReturnType<typeof taoTx>,
  phieu: Record<string, unknown>,
  chiTiet = chiTietRow(),
) {
  tx.phieuHocPhi.findUnique
    .mockResolvedValueOnce({
      id: 41,
      ma: 'HP-2611-0001',
      trangThai: 'NHAP',
      tongTien: 1_300_000,
      daThanhToan: 0,
      conNo: 1_300_000,
      dieuChinh: null,
      hanThanhToan: ngaySangDate('2026-12-10'),
      ...phieu,
    })
    .mockResolvedValueOnce(chiTiet);
}

describe('InvoicesService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(BAY_GIO);
  });
  afterEach(() => vi.useRealTimers());

  describe('findOne – ánh xạ chi tiết theo lớp – học viên', () => {
    it('gộp 6 có mặt + 1 vắng không phép + 1 vắng có phép thành một dòng lớp 1.300.000', async () => {
      const tx = taoTx();
      tx.phieuHocPhi.findUnique.mockResolvedValueOnce(chiTietRow());
      const kq = await taoService(tx).findOne(41, keToan);
      expect(kq.chiTiet).toHaveLength(1);
      expect(kq.chiTiet[0]).toMatchObject({
        lopHoc: { id: 12, ma: 'LP00012', tenMonHoc: 'Toán' },
        hocVien: { id: 5, ma: 'HV00005' },
        soBuoiCoMat: 6,
        soBuoiVangKhongPhep: 1,
        soBuoiKhongTinhPhi: 1,
        donGia: 200_000,
        thanhTien: 1_300_000,
      });
      expect(kq.chiTiet[0].buoi.map((b) => b.chiTietId)).toEqual([
        1, 2, 3, 4, 5, 6, 8, 7,
      ]);
      expect(kq.tongThanhTienLop).toBe(1_300_000);
      expect(kq.nguoiThanhToan).toEqual({
        id: 7,
        loai: 'PHU_HUYNH',
        ma: 'PH00015',
        hoTen: 'Nguyễn Thị Lan',
        soDienThoai: '0912000001',
      });
      expect(kq.hanThanhToan).toBe('2026-12-10');
    });

    it('cập nhật phiếu quá hạn trước khi đọc (không có cron)', async () => {
      const tx = taoTx();
      tx.phieuHocPhi.findUnique.mockResolvedValueOnce(chiTietRow());
      await taoService(tx).findOne(41, keToan);
      expect(tx.phieuHocPhi.updateMany).toHaveBeenCalledWith({
        where: {
          trangThai: { in: ['DA_PHAT_HANH', 'THANH_TOAN_MOT_PHAN'] },
          hanThanhToan: { lt: ngaySangDate('2026-12-09') },
          conNo: { gt: 0 },
        },
        data: { trangThai: 'QUA_HAN' },
      });
    });

    it('không có phiếu → 404', async () => {
      const tx = taoTx();
      tx.phieuHocPhi.findUnique.mockResolvedValueOnce(null);
      await expect(taoService(tx).findOne(99, keToan)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('findAll', () => {
    it('PHU_HUYNH chỉ thấy phiếu của mình đã phát hành, bỏ qua nguoiThanhToanId; tổng hợp không tính DA_HUY', async () => {
      const tx = taoTx();
      await taoService(tx).findAll(
        { page: 1, pageSize: 20, nguoiThanhToanId: 99 },
        phuHuynh,
      );
      const where = tx.phieuHocPhi.count.mock.calls[0][0].where;
      expect(where).toEqual({
        AND: [
          {
            nguoiThanhToan: {
              OR: [
                { phuHuynh: { taiKhoanId: 4 } },
                {
                  hocVien: {
                    OR: [{ taiKhoanId: 4 }, { phuHuynh: { taiKhoanId: 4 } }],
                  },
                },
              ],
            },
            thoiDiemPhatHanh: { not: null },
          },
        ],
      });
      expect(tx.phieuHocPhi.aggregate.mock.calls[0][0].where).toEqual({
        AND: [where, { trangThai: { not: 'DA_HUY' } }],
      });
    });

    it('QUAN_LY lọc theo kỳ, trạng thái, người thanh toán và từ khóa', async () => {
      const tx = taoTx();
      const kq = await taoService(tx).findAll(
        {
          page: 2,
          pageSize: 10,
          kyThang: '2026-11',
          trangThai: 'QUA_HAN' as never,
          nguoiThanhToanId: 7,
          search: ' HP-2611 ',
        },
        keToan,
      );
      const args = tx.phieuHocPhi.findMany.mock.calls[0][0];
      expect(args.skip).toBe(10);
      expect(args.take).toBe(10);
      expect(args.orderBy).toEqual([{ kyThang: 'desc' }, { id: 'desc' }]);
      expect(args.where.AND).toEqual(
        expect.arrayContaining([
          { nguoiThanhToanId: 7 },
          { kyThang: '2026-11' },
          { trangThai: 'QUA_HAN' },
        ]),
      );
      expect(kq.tongHop).toEqual({ tongTien: 0, daThanhToan: 0, conNo: 0 });
    });
  });

  describe('adjust', () => {
    it('ghi đè điều chỉnh, tongTien = Σ thành tiền lớp + điều chỉnh, ghi nhật ký', async () => {
      const tx = taoTx();
      phieuDangCo(tx, {});
      await taoService(tx).adjust(
        41,
        { dieuChinh: -100_000, lyDoDieuChinh: '  Giảm trừ trả thừa kỳ 10  ' },
        keToan,
      );
      expect(tx.$queryRaw).toHaveBeenCalledOnce();
      expect(tx.phieuHocPhi.update).toHaveBeenCalledWith({
        where: { id: 41 },
        data: {
          dieuChinh: -100_000,
          lyDoDieuChinh: 'Giảm trừ trả thừa kỳ 10',
          tongTien: 1_200_000,
          conNo: 1_200_000,
        },
      });
      expect(tx.nhatKyThayDoi.createMany).toHaveBeenCalledOnce();
    });

    it('dieuChinh = 0 → bỏ điều chỉnh (lưu null)', async () => {
      const tx = taoTx();
      phieuDangCo(tx, { dieuChinh: -100_000 });
      await taoService(tx).adjust(41, { dieuChinh: 0 }, keToan);
      expect(tx.phieuHocPhi.update.mock.calls[0][0].data).toEqual({
        dieuChinh: null,
        lyDoDieuChinh: null,
        tongTien: 1_300_000,
        conNo: 1_300_000,
      });
    });

    it('tổng tiền sau điều chỉnh âm → 400', async () => {
      const tx = taoTx();
      phieuDangCo(tx, {});
      await expect(
        taoService(tx).adjust(
          41,
          { dieuChinh: -1_300_001, lyDoDieuChinh: 'x' },
          keToan,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(tx.phieuHocPhi.update).not.toHaveBeenCalled();
    });

    it('phiếu không NHAP → 409; không có phiếu → 404', async () => {
      const tx = taoTx();
      phieuDangCo(tx, { trangThai: 'DA_PHAT_HANH' });
      await expect(
        taoService(tx).adjust(41, { dieuChinh: 0 }, keToan),
      ).rejects.toBeInstanceOf(ConflictException);

      const tx2 = taoTx();
      tx2.phieuHocPhi.findUnique.mockResolvedValueOnce(null);
      await expect(
        taoService(tx2).adjust(41, { dieuChinh: 0 }, keToan),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('issue', () => {
    it('NHAP → DA_PHAT_HANH, ghi thoiDiemPhatHanh và hạn mới', async () => {
      const tx = taoTx();
      phieuDangCo(tx, {});
      await taoService(tx).issue(41, { hanThanhToan: '2026-12-15' }, keToan);
      expect(tx.phieuHocPhi.update).toHaveBeenCalledWith({
        where: { id: 41 },
        data: {
          trangThai: 'DA_PHAT_HANH',
          thoiDiemPhatHanh: BAY_GIO,
          hanThanhToan: ngaySangDate('2026-12-15'),
          conNo: 1_300_000,
        },
      });
      // trạng thái + đổi hạn
      expect(tx.nhatKyThayDoi.createMany.mock.calls[0][0].data).toHaveLength(2);
    });

    it('giữ hạn đã lập nhưng hạn đã qua → phát hành thẳng QUA_HAN', async () => {
      const tx = taoTx();
      phieuDangCo(tx, { hanThanhToan: ngaySangDate('2026-12-05') });
      await taoService(tx).issue(41, {}, keToan);
      expect(tx.phieuHocPhi.update.mock.calls[0][0].data.trangThai).toBe(
        'QUA_HAN',
      );
    });

    it('hạn mới trước hôm nay → 400 trước khi mở transaction', async () => {
      const tx = taoTx();
      await expect(
        taoService(tx).issue(41, { hanThanhToan: '2026-12-08' }, keToan),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(tx.$queryRaw).not.toHaveBeenCalled();
    });

    it.each([
      ['không NHAP', { trangThai: 'DA_PHAT_HANH' }],
      ['tổng tiền 0', { tongTien: 0 }],
    ])('%s → 409', async (_ten, phieu) => {
      const tx = taoTx();
      phieuDangCo(tx, phieu);
      await expect(taoService(tx).issue(41, {}, keToan)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });

  describe('cancel', () => {
    it('phiếu NHAP → DA_HUY, conNo = 0, ghi lý do', async () => {
      const tx = taoTx();
      phieuDangCo(tx, {});
      await taoService(tx).cancel(41, { lyDoHuy: ' Miễn học phí ' }, keToan);
      expect(tx.phieuHocPhi.update).toHaveBeenCalledWith({
        where: { id: 41 },
        data: {
          trangThai: 'DA_HUY',
          thoiDiemHuy: BAY_GIO,
          lyDoHuy: 'Miễn học phí',
          conNo: 0,
        },
      });
    });

    it('phiếu DA_PHAT_HANH chưa có phiếu thu hợp lệ → hủy được', async () => {
      const tx = taoTx();
      phieuDangCo(tx, { trangThai: 'DA_PHAT_HANH' });
      tx.phieuThu.count.mockResolvedValueOnce(0);
      await taoService(tx).cancel(41, { lyDoHuy: 'Lập sai' }, keToan);
      expect(tx.phieuHocPhi.update).toHaveBeenCalledOnce();
    });

    it.each([
      ['đã DA_HUY', { trangThai: 'DA_HUY' }, 0],
      ['THANH_TOAN_MOT_PHAN', { trangThai: 'THANH_TOAN_MOT_PHAN' }, 1],
      ['DA_THANH_TOAN', { trangThai: 'DA_THANH_TOAN', conNo: 0 }, 1],
      [
        'DA_PHAT_HANH đã qua hạn (thực chất QUA_HAN)',
        { trangThai: 'DA_PHAT_HANH', hanThanhToan: ngaySangDate('2026-12-05') },
        0,
      ],
      ['DA_PHAT_HANH đã có phiếu thu HOP_LE', { trangThai: 'DA_PHAT_HANH' }, 1],
    ])('%s → 409', async (_ten, phieu, soPhieuThu) => {
      const tx = taoTx();
      phieuDangCo(tx, phieu);
      tx.phieuThu.count.mockResolvedValue(soPhieuThu);
      await expect(
        taoService(tx).cancel(41, { lyDoHuy: 'x' }, keToan),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.phieuHocPhi.update).not.toHaveBeenCalled();
    });
  });
});
