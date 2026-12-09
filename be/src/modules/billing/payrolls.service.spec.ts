import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { PayrollsService } from './payrolls.service.js';

const quanLy: AuthUser = { id: 1, vaiTro: VaiTro.QUAN_LY };
const giaSu: AuthUser = { id: 9, vaiTro: VaiTro.GIA_SU };
const BAY_GIO = new Date('2026-12-09T03:00:00.000Z');

function dongThuLao(
  id: number,
  batDauUtc: string,
  heSo: number,
  loai = 'THUONG',
  ketQuaHocThu: string | null = null,
) {
  const batDau = new Date(batDauUtc);
  return {
    id,
    thuLaoSnapshot: 160_000,
    heSoThuLao: heSo,
    thanhTien: Math.floor((160_000 * heSo) / 100),
    buoiHoc: {
      id: id + 200,
      ma: `BH${String(id + 200).padStart(6, '0')}`,
      thoiGianBatDau: batDau,
      thoiGianKetThuc: new Date(batDau.getTime() + 90 * 60_000),
      loai,
      trangThai:
        heSo === 50 && loai === 'THUONG' ? 'NGHI_KHONG_PHEP' : 'DA_DIEN_RA',
      ketQuaHocThu,
      lopHoc: { id: 12, ma: 'LP00012', monHoc: { ten: 'Toán' } },
    },
  };
}

/** Bảng TL-2611-0001: 6 buổi dạy 100% + 1 HV nghỉ không phép 50% + 1 học thử không đạt 50% = 1.120.000. */
function chiTietBang(over: Record<string, unknown> = {}) {
  return {
    id: 9,
    ma: 'TL-2611-0001',
    kyThang: '2026-11',
    soBuoiDaDay: 6,
    soBuoiHvNghiKhongPhep: 1,
    tongThuLao: 1_120_000,
    dieuChinh: null,
    khauTru: null,
    thucNhan: 1_120_000,
    trangThai: 'NHAP',
    ngayChi: null,
    giaSu: { id: 2, ma: 'GS00002', hoTen: 'Trần Minh Khoa' },
    lyDoDieuChinh: null,
    maGiaoDich: null,
    nguoiChi: null,
    chiTiet: [
      dongThuLao(8, '2026-11-28T11:00:00.000Z', 50, 'HOC_THU', 'KHONG_DAT'),
      ...[1, 2, 3, 4, 5, 6].map((i) =>
        dongThuLao(i, `2026-11-0${i}T11:00:00.000Z`, 100),
      ),
      dongThuLao(7, '2026-11-20T11:00:00.000Z', 50),
    ],
    ...over,
  };
}

function taoTx() {
  return {
    $queryRaw: vi.fn().mockResolvedValue([]),
    nhanVien: { findUnique: vi.fn().mockResolvedValue({ id: 3 }) },
    bangThuLao: {
      findUnique: vi.fn(),
      update: vi.fn().mockResolvedValue({}),
      count: vi.fn().mockResolvedValue(0),
      findMany: vi.fn().mockResolvedValue([]),
      aggregate: vi.fn().mockResolvedValue({
        _sum: { tongThuLao: null, thucNhan: null },
      }),
    },
    nhatKyThayDoi: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
  };
}

type Tx = ReturnType<typeof taoTx>;

function taoService(tx: Tx) {
  const prisma = {
    ...tx,
    $transaction: vi.fn((fn: (client: Tx) => unknown) => fn(tx)),
  };
  return {
    service: new PayrollsService(prisma as unknown as PrismaService),
    prisma,
  };
}

/** Lần đọc thứ nhất (sau khóa dòng) trả trạng thái bảng, lần thứ hai trả chi tiết để ánh xạ. */
function bangDangCo(
  tx: Tx,
  bang: Record<string, unknown>,
  chiTiet = chiTietBang(),
) {
  tx.bangThuLao.findUnique
    .mockResolvedValueOnce({
      id: 9,
      ma: 'TL-2611-0001',
      trangThai: 'NHAP',
      tongThuLao: 1_120_000,
      dieuChinh: null,
      khauTru: null,
      thucNhan: 1_120_000,
      ...bang,
    })
    .mockResolvedValueOnce(chiTiet);
}

describe('PayrollsService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(BAY_GIO);
  });
  afterEach(() => vi.useRealTimers());

  describe('findOne – ánh xạ chi tiết', () => {
    it('xếp buổi theo thời gian và đếm học thử không đạt từ chi tiết', async () => {
      const tx = taoTx();
      tx.bangThuLao.findUnique.mockResolvedValueOnce(chiTietBang());
      const kq = await taoService(tx).service.findOne(9, quanLy);
      expect(kq.chiTiet.map((ct) => ct.chiTietId)).toEqual([
        1, 2, 3, 4, 5, 6, 7, 8,
      ]);
      expect(kq.soBuoiHocThuKhongDat).toBe(1);
      expect(kq.chiTiet[7]).toMatchObject({
        ketQuaHocThu: 'KHONG_DAT',
        thuLaoSnapshot: 160_000,
        heSoThuLao: 50,
        thanhTien: 80_000,
        lopHoc: { id: 12, ma: 'LP00012', tenMonHoc: 'Toán' },
      });
      expect(kq.chiTiet.reduce((s, ct) => s + ct.thanhTien, 0)).toBe(
        kq.tongThuLao,
      );
    });

    it('không có bảng → 404', async () => {
      const tx = taoTx();
      tx.bangThuLao.findUnique.mockResolvedValueOnce(null);
      await expect(
        taoService(tx).service.findOne(99, quanLy),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('GIA_SU chỉ thấy bảng của mình (kể cả NHAP), bỏ qua giaSuId', async () => {
      const tx = taoTx();
      await taoService(tx).service.findAll({ giaSuId: 5 }, giaSu);
      expect(tx.bangThuLao.count.mock.calls[0][0].where).toEqual({
        AND: [{ giaSu: { taiKhoanId: 9 } }],
      });
    });

    it('QUAN_LY lọc theo gia sư, kỳ, trạng thái, từ khóa; trả tổng hợp', async () => {
      const tx = taoTx();
      tx.bangThuLao.aggregate.mockResolvedValueOnce({
        _sum: { tongThuLao: 2_240_000, thucNhan: 2_100_000 },
      });
      const kq = await taoService(tx).service.findAll(
        {
          giaSuId: 2,
          kyThang: '2026-11',
          trangThai: 'DA_CHOT' as never,
          search: ' Khoa ',
          page: 3,
          pageSize: 5,
        },
        quanLy,
      );
      const args = tx.bangThuLao.findMany.mock.calls[0][0];
      expect(args.where).toEqual({
        AND: [
          { giaSuId: 2 },
          { kyThang: '2026-11' },
          { trangThai: 'DA_CHOT' },
          {
            OR: [
              { ma: { contains: 'Khoa', mode: 'insensitive' } },
              { giaSu: { ma: { contains: 'Khoa', mode: 'insensitive' } } },
              { giaSu: { hoTen: { contains: 'Khoa', mode: 'insensitive' } } },
            ],
          },
        ],
      });
      expect(args.skip).toBe(10);
      expect(args.orderBy).toEqual([{ kyThang: 'desc' }, { id: 'desc' }]);
      expect(kq.tongHop).toEqual({
        tongThuLao: 2_240_000,
        thucNhan: 2_100_000,
      });
    });
  });

  describe('adjust – thực nhận = tổng + điều chỉnh − khấu trừ', () => {
    it('cộng thưởng và khấu trừ: 1.120.000 + 100.000 − 50.000 = 1.170.000', async () => {
      const tx = taoTx();
      bangDangCo(tx, {});
      await taoService(tx).service.adjust(
        9,
        {
          dieuChinh: 100_000,
          lyDoDieuChinh: ' Thưởng chuyên cần ',
          khauTru: 50_000,
        },
        quanLy,
      );
      expect(tx.$queryRaw).toHaveBeenCalledOnce();
      expect(tx.bangThuLao.update).toHaveBeenCalledWith({
        where: { id: 9 },
        data: {
          dieuChinh: 100_000,
          lyDoDieuChinh: 'Thưởng chuyên cần',
          khauTru: 50_000,
          thucNhan: 1_170_000,
        },
      });
      // điều chỉnh + khấu trừ đổi → 2 dòng nhật ký
      expect(tx.nhatKyThayDoi.createMany.mock.calls[0][0].data).toHaveLength(2);
    });

    it('không gửi khauTru → giữ khấu trừ cũ, chỉ ghi nhật ký điều chỉnh', async () => {
      const tx = taoTx();
      bangDangCo(tx, { khauTru: 20_000 });
      await taoService(tx).service.adjust(
        9,
        { dieuChinh: -100_000, lyDoDieuChinh: 'Đi muộn 2 buổi' },
        quanLy,
      );
      expect(tx.bangThuLao.update.mock.calls[0][0].data).toEqual({
        dieuChinh: -100_000,
        lyDoDieuChinh: 'Đi muộn 2 buổi',
        khauTru: 20_000,
        thucNhan: 1_000_000,
      });
      expect(tx.nhatKyThayDoi.createMany.mock.calls[0][0].data).toHaveLength(1);
    });

    it('dieuChinh = 0 và khauTru = 0 → lưu null, thực nhận về đúng tổng', async () => {
      const tx = taoTx();
      bangDangCo(tx, { dieuChinh: 100_000, khauTru: 50_000 });
      await taoService(tx).service.adjust(
        9,
        { dieuChinh: 0, khauTru: 0 },
        quanLy,
      );
      expect(tx.bangThuLao.update.mock.calls[0][0].data).toEqual({
        dieuChinh: null,
        lyDoDieuChinh: null,
        khauTru: null,
        thucNhan: 1_120_000,
      });
    });

    it('thực nhận âm → 400', async () => {
      const tx = taoTx();
      bangDangCo(tx, {});
      await expect(
        taoService(tx).service.adjust(
          9,
          { dieuChinh: -1_000_000, lyDoDieuChinh: 'x', khauTru: 120_001 },
          quanLy,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(tx.bangThuLao.update).not.toHaveBeenCalled();
    });

    it.each(['DA_CHOT', 'DA_CHI_TRA'])('bảng %s → 409', async (trangThai) => {
      const tx = taoTx();
      bangDangCo(tx, { trangThai });
      await expect(
        taoService(tx).service.adjust(9, { dieuChinh: 0 }, quanLy),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('không có bảng → 404', async () => {
      const tx = taoTx();
      tx.bangThuLao.findUnique.mockResolvedValueOnce(null);
      await expect(
        taoService(tx).service.adjust(9, { dieuChinh: 0 }, quanLy),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('finalize – chốt bảng', () => {
    it('NHAP → DA_CHOT, ghi nhật ký', async () => {
      const tx = taoTx();
      bangDangCo(tx, {}, chiTietBang({ trangThai: 'DA_CHOT' }));
      const kq = await taoService(tx).service.finalize(9, quanLy);
      expect(tx.bangThuLao.update).toHaveBeenCalledWith({
        where: { id: 9 },
        data: { trangThai: 'DA_CHOT' },
      });
      expect(tx.nhatKyThayDoi.createMany).toHaveBeenCalledOnce();
      expect(kq.trangThai).toBe('DA_CHOT');
    });

    it.each(['DA_CHOT', 'DA_CHI_TRA'])('bảng %s → 409', async (trangThai) => {
      const tx = taoTx();
      bangDangCo(tx, { trangThai });
      await expect(
        taoService(tx).service.finalize(9, quanLy),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.bangThuLao.update).not.toHaveBeenCalled();
    });

    it.each([
      ['âm (dữ liệu cũ trước khi chặn ở lần tính)', -100_000],
      ['bằng 0 (khấu trừ đúng bằng tổng)', 0],
    ])('thực nhận %s → 409, không chốt', async (_ten, thucNhan) => {
      const tx = taoTx();
      bangDangCo(tx, { thucNhan });
      await expect(taoService(tx).service.finalize(9, quanLy)).rejects.toThrow(
        `Thực nhận phải lớn hơn 0 mới chốt được (hiện tại: ${thucNhan} VNĐ)`,
      );
      expect(tx.bangThuLao.update).not.toHaveBeenCalled();
      expect(tx.nhatKyThayDoi.createMany).not.toHaveBeenCalled();
    });
  });

  describe('pay – chi trả', () => {
    it('DA_CHOT → DA_CHI_TRA, ngày chi theo giờ VN, ghi người chi và mã giao dịch', async () => {
      const tx = taoTx();
      bangDangCo(
        tx,
        { trangThai: 'DA_CHOT' },
        chiTietBang({
          trangThai: 'DA_CHI_TRA',
          ngayChi: new Date('2026-12-08T17:00:00.000Z'),
          maGiaoDich: 'FT2612090099',
          nguoiChi: { id: 3, ma: 'NV003', hoTen: 'Lê Thu Trang' },
        }),
      );
      const kq = await taoService(tx).service.pay(
        9,
        { ngayChi: '2026-12-09', maGiaoDich: ' FT2612090099 ' },
        quanLy,
      );
      expect(tx.bangThuLao.update).toHaveBeenCalledWith({
        where: { id: 9 },
        data: {
          trangThai: 'DA_CHI_TRA',
          ngayChi: new Date('2026-12-08T17:00:00.000Z'),
          maGiaoDich: 'FT2612090099',
          nguoiChiId: 3,
        },
      });
      expect(
        tx.nhatKyThayDoi.createMany.mock.calls[0][0].data[0],
      ).toMatchObject({
        lyDo: 'Mã giao dịch: FT2612090099',
      });
      expect(kq).toMatchObject({
        trangThai: 'DA_CHI_TRA',
        ngayChi: '2026-12-09',
        maGiaoDich: 'FT2612090099',
        nguoiChi: { id: 3, ma: 'NV003', hoTen: 'Lê Thu Trang' },
      });
    });

    it.each(['NHAP', 'DA_CHI_TRA'])('bảng %s → 409', async (trangThai) => {
      const tx = taoTx();
      bangDangCo(tx, { trangThai });
      await expect(
        taoService(tx).service.pay(
          9,
          { ngayChi: '2026-12-09', maGiaoDich: 'FT26349876543' },
          quanLy,
        ),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.bangThuLao.update).not.toHaveBeenCalled();
    });

    it('ngày chi ở tương lai (giờ VN) → 400, không mở transaction', async () => {
      const tx = taoTx();
      const { service, prisma } = taoService(tx);
      await expect(
        service.pay(
          9,
          { ngayChi: '2026-12-10', maGiaoDich: 'FT26349876543' },
          quanLy,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('tài khoản chưa gắn nhân viên → 403', async () => {
      const tx = taoTx();
      bangDangCo(tx, { trangThai: 'DA_CHOT' });
      tx.nhanVien.findUnique.mockResolvedValueOnce(null);
      await expect(
        taoService(tx).service.pay(
          9,
          { ngayChi: '2026-12-09', maGiaoDich: 'FT26349876543' },
          quanLy,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });
});
