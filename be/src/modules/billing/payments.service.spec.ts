import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { nguoiThanhToanCuaMinh } from '../../common/auth/ownership.service.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { ngaySangDate } from '../../common/ngay-gio.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { PaymentsService } from './payments.service.js';

const keToan: AuthUser = { id: 1, vaiTro: VaiTro.QUAN_LY };
const phuHuynh: AuthUser = { id: 4, vaiTro: VaiTro.PHU_HUYNH };
// 10:00 ngày 09/12/2026 giờ Việt Nam.
const BAY_GIO = new Date('2026-12-09T03:00:00.000Z');
const TONG_TIEN = 1_300_000;

const PHIEU_THU_ROW = {
  id: 88,
  ma: 'PT00013',
  soTien: 500_000,
  ngayThanhToan: new Date('2026-12-08T17:00:00.000Z'),
  phuongThuc: 'CHUYEN_KHOAN',
  maGiaoDich: 'FT2612090001',
  trangThai: 'HOP_LE',
  lyDoHuy: null,
  nguoiGhiNhan: { id: 3, ma: 'NV003', hoTen: 'Lê Thu Trang' },
  phieuHocPhi: {
    id: 41,
    ma: 'HP-2611-0001',
    kyThang: '2026-11',
    nguoiThanhToan: {
      id: 7,
      phuHuynh: {
        ma: 'PH00015',
        hoTen: 'Nguyễn Thị Lan',
        soDienThoai: '0912000001',
      },
      hocVien: null,
    },
  },
};

function taoTx() {
  return {
    $queryRaw: vi.fn().mockResolvedValue([]),
    nhanVien: { findUnique: vi.fn().mockResolvedValue({ id: 3 }) },
    phieuHocPhi: {
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      update: vi.fn(
        ({
          where,
          data,
        }: {
          where: { id: number };
          data: Record<string, unknown>;
        }) =>
          Promise.resolve({
            id: where.id,
            ma: 'HP-2611-0001',
            tongTien: TONG_TIEN,
            ...data,
          }),
      ),
    },
    phieuThu: {
      // Σ phiếu thu HOP_LE của phiếu học phí, mặc định chưa thu đồng nào.
      aggregate: vi.fn().mockResolvedValue({ _sum: { soTien: null } }),
      findMany: vi
        .fn()
        .mockResolvedValue([{ ma: 'PT00012' }, { ma: 'PT00003' }]),
      create: vi.fn(({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({ ...PHIEU_THU_ROW, ...data }),
      ),
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      update: vi.fn(({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({ ...PHIEU_THU_ROW, ...data }),
      ),
      count: vi.fn().mockResolvedValue(0),
    },
    nhatKyThayDoi: { createMany: vi.fn().mockResolvedValue({ count: 2 }) },
  };
}

type Tx = ReturnType<typeof taoTx>;

function taoService(tx: Tx) {
  const prisma = {
    ...tx,
    $transaction: vi.fn((fn: (client: Tx) => unknown) => fn(tx)),
  };
  return {
    service: new PaymentsService(prisma as unknown as PrismaService),
    prisma,
  };
}

function phieuHocPhi(over: Record<string, unknown> = {}) {
  return {
    id: 41,
    ma: 'HP-2611-0001',
    trangThai: 'DA_PHAT_HANH',
    tongTien: TONG_TIEN,
    hanThanhToan: ngaySangDate('2026-12-10'),
    thoiDiemPhatHanh: new Date('2026-12-01T02:00:00.000Z'),
    ...over,
  };
}

const daThu = (soTien: number | null) => ({ _sum: { soTien } });

const thuTien = (over: Record<string, unknown> = {}) => ({
  phieuHocPhiId: 41,
  soTien: 500_000,
  ngayThanhToan: '2026-12-09',
  phuongThuc: 'CHUYEN_KHOAN' as never,
  maGiaoDich: '  FT2612090001 ',
  ...over,
});

describe('PaymentsService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(BAY_GIO);
  });
  afterEach(() => vi.useRealTimers());

  describe('create – ghi nhận phiếu thu', () => {
    it('thu một phần: sinh PT kế tiếp, ngày theo giờ VN, phiếu → THANH_TOAN_MOT_PHAN', async () => {
      const tx = taoTx();
      tx.phieuHocPhi.findUnique.mockResolvedValueOnce(phieuHocPhi());
      const { service } = taoService(tx);

      const kq = await service.create(thuTien(), keToan);

      expect(tx.$queryRaw).toHaveBeenCalledOnce();
      expect(tx.phieuThu.create.mock.calls[0][0].data).toEqual({
        ma: 'PT00013',
        phieuHocPhiId: 41,
        nguoiGhiNhanId: 3,
        soTien: 500_000,
        // 00:00 ngày 09/12 giờ VN = 17:00 ngày 08/12 UTC.
        ngayThanhToan: new Date('2026-12-08T17:00:00.000Z'),
        phuongThuc: 'CHUYEN_KHOAN',
        maGiaoDich: 'FT2612090001',
        trangThai: 'HOP_LE',
      });
      expect(tx.phieuHocPhi.update.mock.calls[0][0].data).toEqual({
        daThanhToan: 500_000,
        conNo: 800_000,
        trangThai: 'THANH_TOAN_MOT_PHAN',
      });
      expect(kq.phieuThu).toMatchObject({
        ma: 'PT00013',
        ngayThanhToan: '2026-12-09',
        phieuHocPhi: { id: 41, ma: 'HP-2611-0001', kyThang: '2026-11' },
        nguoiThanhToan: { loai: 'PHU_HUYNH', ma: 'PH00015' },
      });
      expect(kq.phieuHocPhi).toEqual({
        id: 41,
        ma: 'HP-2611-0001',
        tongTien: TONG_TIEN,
        daThanhToan: 500_000,
        conNo: 800_000,
        trangThai: 'THANH_TOAN_MOT_PHAN',
      });
      expect(tx.nhatKyThayDoi.createMany.mock.calls[0][0].data).toHaveLength(2);
    });

    it('chưa có phiếu thu nào thì mã đầu tiên là PT00001', async () => {
      const tx = taoTx();
      tx.phieuHocPhi.findUnique.mockResolvedValueOnce(phieuHocPhi());
      tx.phieuThu.findMany.mockResolvedValueOnce([]);
      await taoService(tx).service.create(thuTien(), keToan);
      expect(tx.phieuThu.create.mock.calls[0][0].data.ma).toBe('PT00001');
    });

    it('thu nốt phần còn lại → DA_THANH_TOAN; daThanhToan lấy từ Σ phiếu thu HOP_LE', async () => {
      const tx = taoTx();
      tx.phieuHocPhi.findUnique.mockResolvedValueOnce(
        phieuHocPhi({ trangThai: 'THANH_TOAN_MOT_PHAN' }),
      );
      tx.phieuThu.aggregate.mockResolvedValueOnce(daThu(800_000));
      await taoService(tx).service.create(thuTien(), keToan);
      expect(tx.phieuThu.aggregate).toHaveBeenCalledWith({
        where: { phieuHocPhiId: 41, trangThai: 'HOP_LE' },
        _sum: { soTien: true },
      });
      expect(tx.phieuHocPhi.update.mock.calls[0][0].data).toEqual({
        daThanhToan: TONG_TIEN,
        conNo: 0,
        trangThai: 'DA_THANH_TOAN',
      });
    });

    it.each([
      ['QUA_HAN thu một phần vẫn QUA_HAN', 'QUA_HAN', 0, 300_000, 'QUA_HAN'],
      [
        'QUA_HAN thu đủ → DA_THANH_TOAN',
        'QUA_HAN',
        0,
        TONG_TIEN,
        'DA_THANH_TOAN',
      ],
      [
        'DA_PHAT_HANH đã qua hạn (chưa kịp đổi) thu một phần → QUA_HAN',
        'DA_PHAT_HANH',
        0,
        300_000,
        'QUA_HAN',
      ],
      [
        'THANH_TOAN_MOT_PHAN đã qua hạn thu thêm → QUA_HAN',
        'THANH_TOAN_MOT_PHAN',
        500_000,
        300_000,
        'QUA_HAN',
      ],
    ])('%s', async (_ten, trangThai, daThuTruoc, soTien, ketQua) => {
      const tx = taoTx();
      tx.phieuHocPhi.findUnique.mockResolvedValueOnce(
        phieuHocPhi({ trangThai, hanThanhToan: ngaySangDate('2026-12-05') }),
      );
      tx.phieuThu.aggregate.mockResolvedValueOnce(daThu(daThuTruoc));
      await taoService(tx).service.create(thuTien({ soTien }), keToan);
      expect(tx.phieuHocPhi.update.mock.calls[0][0].data.trangThai).toBe(
        ketQua,
      );
    });

    it('thu đúng ngày hạn chưa bị coi là quá hạn', async () => {
      vi.setSystemTime(new Date('2026-12-10T10:00:00.000Z'));
      const tx = taoTx();
      tx.phieuHocPhi.findUnique.mockResolvedValueOnce(phieuHocPhi());
      await taoService(tx).service.create(
        thuTien({ ngayThanhToan: '2026-12-10', soTien: 300_000 }),
        keToan,
      );
      expect(tx.phieuHocPhi.update.mock.calls[0][0].data.trangThai).toBe(
        'THANH_TOAN_MOT_PHAN',
      );
    });

    it('số tiền vượt số còn nợ → 409, không tạo phiếu thu', async () => {
      const tx = taoTx();
      tx.phieuHocPhi.findUnique.mockResolvedValueOnce(phieuHocPhi());
      tx.phieuThu.aggregate.mockResolvedValueOnce(daThu(1_000_000));
      await expect(
        taoService(tx).service.create(thuTien({ soTien: 300_001 }), keToan),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.phieuThu.create).not.toHaveBeenCalled();
    });

    it.each(['NHAP', 'DA_THANH_TOAN', 'DA_HUY'])(
      'phiếu học phí %s → 409',
      async (trangThai) => {
        const tx = taoTx();
        tx.phieuHocPhi.findUnique.mockResolvedValueOnce(
          phieuHocPhi({ trangThai }),
        );
        await expect(
          taoService(tx).service.create(thuTien(), keToan),
        ).rejects.toBeInstanceOf(ConflictException);
        expect(tx.phieuThu.create).not.toHaveBeenCalled();
      },
    );

    it('ngày thanh toán ở tương lai (giờ VN) → 400, không mở transaction', async () => {
      const tx = taoTx();
      const { service, prisma } = taoService(tx);
      await expect(
        service.create(thuTien({ ngayThanhToan: '2026-12-10' }), keToan),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('ngày thanh toán trước ngày phát hành (so theo giờ VN) → 400', async () => {
      // 18:00 UTC ngày 04/12 = 01:00 ngày 05/12 giờ VN → phát hành ngày 05/12.
      const phatHanh = new Date('2026-12-04T18:00:00.000Z');
      const tx = taoTx();
      tx.phieuHocPhi.findUnique.mockResolvedValueOnce(
        phieuHocPhi({ thoiDiemPhatHanh: phatHanh }),
      );
      await expect(
        taoService(tx).service.create(
          thuTien({ ngayThanhToan: '2026-12-04' }),
          keToan,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      const tx2 = taoTx();
      tx2.phieuHocPhi.findUnique.mockResolvedValueOnce(
        phieuHocPhi({ thoiDiemPhatHanh: phatHanh }),
      );
      await taoService(tx2).service.create(
        thuTien({ ngayThanhToan: '2026-12-05' }),
        keToan,
      );
      expect(tx2.phieuThu.create).toHaveBeenCalledOnce();
    });

    it('không có phiếu học phí → 404; tài khoản chưa gắn nhân viên → 403', async () => {
      const tx = taoTx();
      tx.phieuHocPhi.findUnique.mockResolvedValueOnce(null);
      await expect(
        taoService(tx).service.create(thuTien(), keToan),
      ).rejects.toBeInstanceOf(NotFoundException);

      const tx2 = taoTx();
      tx2.phieuHocPhi.findUnique.mockResolvedValueOnce(phieuHocPhi());
      tx2.nhanVien.findUnique.mockResolvedValueOnce(null);
      await expect(
        taoService(tx2).service.create(thuTien(), keToan),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('hai người cùng sinh một mã PT: lần sau thử lại trong transaction mới', async () => {
      const tx = taoTx();
      tx.phieuHocPhi.findUnique.mockResolvedValue(phieuHocPhi());
      tx.phieuThu.create.mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: 'test',
          meta: { target: ['ma'] },
        }),
      );
      const { service, prisma } = taoService(tx);
      const kq = await service.create(thuTien(), keToan);
      expect(prisma.$transaction).toHaveBeenCalledTimes(2);
      expect(kq.phieuThu.ma).toBe('PT00013');
    });
  });

  describe('findAll', () => {
    it('PHU_HUYNH chỉ thấy phiếu thu của mình, bỏ qua nguoiThanhToanId', async () => {
      const prisma = {
        phieuThu: {
          count: vi.fn().mockResolvedValue(0),
          findMany: vi.fn().mockResolvedValue([]),
          aggregate: vi.fn().mockResolvedValue({ _sum: { soTien: null } }),
        },
      };
      const service = new PaymentsService(prisma as unknown as PrismaService);
      const kq = await service.findAll({ nguoiThanhToanId: 99 }, phuHuynh);
      const where = prisma.phieuThu.count.mock.calls[0][0].where;
      expect(where).toEqual({
        AND: [{ phieuHocPhi: { nguoiThanhToan: nguoiThanhToanCuaMinh(4) } }],
      });
      expect(prisma.phieuThu.aggregate.mock.calls[0][0].where).toEqual({
        AND: [where, { trangThai: 'HOP_LE' }],
      });
      expect(kq).toEqual({
        items: [],
        total: 0,
        page: 1,
        pageSize: 20,
        tongSoTienHopLe: 0,
      });
    });

    it('lọc khoảng ngày theo giờ VN (đến hết ngày denNgay) và các bộ lọc khác', async () => {
      const prisma = {
        phieuThu: {
          count: vi.fn().mockResolvedValue(1),
          findMany: vi.fn().mockResolvedValue([PHIEU_THU_ROW]),
          aggregate: vi.fn().mockResolvedValue({ _sum: { soTien: 500_000 } }),
        },
      };
      const service = new PaymentsService(prisma as unknown as PrismaService);
      const kq = await service.findAll(
        {
          nguoiThanhToanId: 7,
          phieuHocPhiId: 41,
          phuongThuc: 'TIEN_MAT' as never,
          trangThai: 'HOP_LE' as never,
          tuNgay: '2026-12-01',
          denNgay: '2026-12-09',
        },
        keToan,
      );
      const args = prisma.phieuThu.findMany.mock.calls[0][0];
      expect(args.where).toEqual({
        AND: [
          { phieuHocPhi: { nguoiThanhToanId: 7 } },
          { phieuHocPhiId: 41 },
          { phuongThuc: 'TIEN_MAT' },
          { trangThai: 'HOP_LE' },
          {
            ngayThanhToan: {
              gte: new Date('2026-11-30T17:00:00.000Z'),
              lt: new Date('2026-12-09T17:00:00.000Z'),
            },
          },
        ],
      });
      expect(args.orderBy).toEqual([{ ngayThanhToan: 'desc' }, { id: 'desc' }]);
      expect(kq.tongSoTienHopLe).toBe(500_000);
      expect(kq.items[0].ngayThanhToan).toBe('2026-12-09');
    });

    it('denNgay trước tuNgay → 400', async () => {
      const service = new PaymentsService({} as PrismaService);
      await expect(
        service.findAll(
          { tuNgay: '2026-12-09', denNgay: '2026-12-01' },
          keToan,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('cancel – hủy phiếu thu', () => {
    function chuanBiHuy(
      tx: Tx,
      phieu: Record<string, unknown>,
      conLaiHopLe: number,
      trangThaiPhieuThu = 'HOP_LE',
    ) {
      tx.phieuThu.findUnique.mockResolvedValueOnce({ phieuHocPhiId: 41 });
      tx.phieuThu.findUniqueOrThrow.mockResolvedValueOnce({
        ma: 'PT00013',
        trangThai: trangThaiPhieuThu,
      });
      tx.phieuHocPhi.findUniqueOrThrow.mockResolvedValueOnce({
        id: 41,
        ma: 'HP-2611-0001',
        tongTien: TONG_TIEN,
        hanThanhToan: ngaySangDate('2026-12-10'),
        ...phieu,
      });
      tx.phieuThu.aggregate.mockResolvedValueOnce(daThu(conLaiHopLe));
    }

    it('hủy phiếu thu duy nhất → tính lại từ Σ HOP_LE, phiếu về DA_PHAT_HANH', async () => {
      const tx = taoTx();
      chuanBiHuy(
        tx,
        { trangThai: 'THANH_TOAN_MOT_PHAN', daThanhToan: 500_000 },
        0,
      );
      const kq = await taoService(tx).service.cancel(
        88,
        { lyDoHuy: ' Ghi nhầm phiếu ' },
        keToan,
      );

      // Khóa phiếu học phí trước khi đọc lại trạng thái phiếu thu.
      expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
        tx.phieuThu.findUniqueOrThrow.mock.invocationCallOrder[0],
      );
      expect(tx.phieuThu.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 88 },
          data: { trangThai: 'DA_HUY', lyDoHuy: 'Ghi nhầm phiếu' },
        }),
      );
      expect(tx.phieuHocPhi.update.mock.calls[0][0].data).toEqual({
        daThanhToan: 0,
        conNo: TONG_TIEN,
        trangThai: 'DA_PHAT_HANH',
      });
      expect(kq.phieuThu.trangThai).toBe('DA_HUY');
      expect(kq.phieuHocPhi.conNo).toBe(TONG_TIEN);
    });

    it.each([
      [
        'phiếu đã thu đủ, hủy 1 trong 2 phiếu thu → THANH_TOAN_MOT_PHAN',
        { trangThai: 'DA_THANH_TOAN', daThanhToan: TONG_TIEN },
        800_000,
        '2026-12-10',
        'THANH_TOAN_MOT_PHAN',
      ],
      [
        'đã qua hạn → QUA_HAN',
        { trangThai: 'THANH_TOAN_MOT_PHAN', daThanhToan: 500_000 },
        0,
        '2026-12-05',
        'QUA_HAN',
      ],
      [
        'phiếu học phí DA_HUY giữ nguyên DA_HUY',
        { trangThai: 'DA_HUY', daThanhToan: 0 },
        0,
        '2026-12-10',
        'DA_HUY',
      ],
    ])('%s', async (_ten, phieu, conLai, han, ketQua) => {
      const tx = taoTx();
      chuanBiHuy(tx, { ...phieu, hanThanhToan: ngaySangDate(han) }, conLai);
      await taoService(tx).service.cancel(88, { lyDoHuy: 'x' }, keToan);
      expect(tx.phieuHocPhi.update.mock.calls[0][0].data).toMatchObject({
        daThanhToan: conLai,
        conNo: TONG_TIEN - conLai,
        trangThai: ketQua,
      });
    });

    it('phiếu thu đã DA_HUY → 409; không có phiếu thu → 404', async () => {
      const tx = taoTx();
      chuanBiHuy(
        tx,
        { trangThai: 'DA_PHAT_HANH', daThanhToan: 0 },
        0,
        'DA_HUY',
      );
      await expect(
        taoService(tx).service.cancel(88, { lyDoHuy: 'x' }, keToan),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.phieuThu.update).not.toHaveBeenCalled();

      const tx2 = taoTx();
      tx2.phieuThu.findUnique.mockResolvedValueOnce(null);
      await expect(
        taoService(tx2).service.cancel(88, { lyDoHuy: 'x' }, keToan),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
