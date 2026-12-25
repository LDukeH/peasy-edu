import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../../common/auth/auth-user.js';
import {
  DoiTuongTrungLich,
  LoaiCanhBaoLich,
  MaLoiTrungLich,
} from '../../common/enums/lop-hoc.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import {
  chuoiSangTime,
  ngayGioVietNamSangDate,
  ngaySangDate,
} from '../../common/ngay-gio.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { ClassSchedulesService } from './class-schedules.service.js';

const dieuPhoiUser: AuthUser = {
  id: 2,
  tenDangNhap: 'dieuphoi01',
  vaiTro: VaiTro.DIEU_PHOI,
};

function createTxMock() {
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([]),
    lopHoc: { findUnique: vi.fn() },
    lichHocCoDinh: {
      findMany: vi.fn(),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      create: vi.fn(),
    },
    phanCong: { findMany: vi.fn() },
    ghiDanh: { findMany: vi.fn() },
    buoiHoc: {
      findMany: vi.fn(),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      update: vi.fn(),
      create: vi.fn(),
    },
    thamSoNghiepVu: {
      findMany: vi
        .fn()
        .mockResolvedValue([{ ma: 'lich_dem_di_chuyen_phut', giaTri: 30 }]),
    },
    nhatKyThayDoi: { create: vi.fn().mockResolvedValue({}) },
  };
  const prisma = {
    $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
    lopHoc: tx.lopHoc,
    lichHocCoDinh: tx.lichHocCoDinh,
  } as unknown as PrismaService;
  return { prisma, tx };
}

describe('ClassSchedulesService', () => {
  describe('replaceSchedules', () => {
    it('xóa lịch cũ chưa sinh buổi khi đổi lịch cùng ngày và hủy buổi tương lai CHUA_DIEN_RA', async () => {
      const { prisma, tx } = createTxMock();
      const service = new ClassSchedulesService(prisma);

      tx.lopHoc.findUnique.mockResolvedValue({
        id: 12,
        ma: 'LP00012',
        trangThai: 'DANG_HOC',
        ngayBatDau: ngaySangDate('2026-12-07'),
        soBuoiMoiTuan: 1,
        thoiLuongPhut: 90,
      });
      tx.lichHocCoDinh.findMany
        .mockResolvedValueOnce([
          {
            id: 50,
            hieuLucTuNgay: ngaySangDate('2026-12-07'),
            _count: { buoiHoc: 0 },
          },
        ])
        .mockResolvedValueOnce([{ ma: 'LP00012-LC01' }]);
      tx.lichHocCoDinh.create.mockResolvedValue({
        id: 51,
        ma: 'LP00012-LC02',
        thu: 3,
        gioBatDau: chuoiSangTime('18:00'),
        gioKetThuc: chuoiSangTime('19:30'),
        hieuLucTuNgay: ngaySangDate('2026-12-07'),
        hieuLucDenNgay: null,
      });
      tx.buoiHoc.updateMany.mockResolvedValue({ count: 4 });

      const res = await service.replaceSchedules(
        12,
        {
          hieuLucTuNgay: '2026-12-07',
          lichHoc: [{ thu: 3, gioBatDau: '18:00', gioKetThuc: '19:30' }],
        },
        dieuPhoiUser,
      );

      expect(tx.lichHocCoDinh.deleteMany).toHaveBeenCalledWith({
        where: { id: { in: [50] } },
      });
      expect(tx.lichHocCoDinh.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ ma: 'LP00012-LC02' }),
        }),
      );
      expect(res.soBuoiTuongLaiDaHuy).toBe(4);
      expect(res.lichHieuLuc[0].ma).toBe('LP00012-LC02');
    });

    it('chặn 400 khi hieuLucTuNgay <= old.hieuLucTuNgay mà lịch cũ đã có buổi tham chiếu', async () => {
      const { prisma, tx } = createTxMock();
      const service = new ClassSchedulesService(prisma);

      tx.lopHoc.findUnique.mockResolvedValue({
        id: 12,
        ma: 'LP00012',
        trangThai: 'DANG_HOC',
        ngayBatDau: ngaySangDate('2026-12-07'),
        soBuoiMoiTuan: 1,
        thoiLuongPhut: 90,
      });
      tx.lichHocCoDinh.findMany.mockResolvedValueOnce([
        {
          id: 50,
          hieuLucTuNgay: ngaySangDate('2026-12-07'),
          _count: { buoiHoc: 2 },
        },
      ]);

      await expect(
        service.replaceSchedules(
          12,
          {
            hieuLucTuNgay: '2026-12-07',
            lichHoc: [{ thu: 3, gioBatDau: '18:00', gioKetThuc: '19:30' }],
          },
          dieuPhoiUser,
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('generateSessions', () => {
    function setupActiveClass(tx: ReturnType<typeof createTxMock>['tx']) {
      tx.lopHoc.findUnique.mockResolvedValue({
        id: 12,
        ma: 'LP00012',
        trangThai: 'DANG_HOC',
        hinhThuc: 'TAI_NHA',
        diaDiem: '123 Nguyễn Văn Cừ, Q.5',
        ngayBatDau: ngaySangDate('2026-12-07'),
      });
      tx.phanCong.findMany.mockResolvedValue([
        {
          hieuLucTuNgay: ngaySangDate('2026-12-07'),
          hieuLucDenNgay: null,
          id: 21,
          giaSuId: 16,
          giaSu: { id: 16, hoTen: 'Vũ Ngọc Hân' },
        },
      ]);
      tx.lichHocCoDinh.findMany.mockResolvedValue([
        {
          id: 51,
          thu: 1, // Thứ Hai
          gioBatDau: chuoiSangTime('18:00'),
          gioKetThuc: chuoiSangTime('19:30'),
          hieuLucTuNgay: ngaySangDate('2026-12-07'),
        },
      ]);
      tx.ghiDanh.findMany.mockResolvedValue([
        { hocVien: { id: 5, hoTen: 'Nguyễn Gia Bảo' } },
      ]);
    }

    it('sinh buổi theo từng phân công khi ngày bàn giao nằm giữa đợt sinh', async () => {
      const { prisma, tx } = createTxMock();
      setupActiveClass(tx);
      const ngayDoi = ngaySangDate('2026-12-14');
      tx.phanCong.findMany.mockResolvedValue([
        {
          id: 21,
          giaSuId: 16,
          giaSu: { id: 16, hoTen: 'Hân' },
          hieuLucTuNgay: ngaySangDate('2026-12-07'),
          hieuLucDenNgay: ngayDoi,
        },
        {
          id: 22,
          giaSuId: 17,
          giaSu: { id: 17, hoTen: 'Bảo' },
          hieuLucTuNgay: ngayDoi,
          hieuLucDenNgay: null,
        },
      ]);
      tx.buoiHoc.findMany.mockResolvedValue([]);
      tx.buoiHoc.create.mockImplementation(({ data }) => ({
        ...data,
        id: data.phanCongThucDayId,
        ketQuaHocThu: null,
      }));
      const service = new ClassSchedulesService(prisma);
      await service.generateSessions(
        12,
        { tuNgay: '2026-12-07', soTuan: 2 },
        dieuPhoiUser,
      );
      expect(
        tx.buoiHoc.create.mock.calls.map(([{ data }]) => [
          data.phanCongThucDayId,
          data.giaSuThucDayId,
        ]),
      ).toEqual([
        [21, 16],
        [22, 17],
      ]);
    });

    it('idempotent: bỏ qua slot đã tồn tại khác HUY và tái kích hoạt slot HUY (loai = THUONG)', async () => {
      const { prisma, tx } = createTxMock();
      const service = new ClassSchedulesService(prisma);
      setupActiveClass(tx);

      // 2 tuần từ 2026-12-07 (T2): 2026-12-07 (đã tồn tại CHUA_DIEN_RA) & 2026-12-14 (đang HUY → kích hoạt lại)
      const t1 = ngayGioVietNamSangDate('2026-12-07', '18:00');
      const t2 = ngayGioVietNamSangDate('2026-12-14', '18:00');
      const t2End = ngayGioVietNamSangDate('2026-12-14', '19:30');

      tx.buoiHoc.findMany
        // 1) buoiHienCo của lớp trong cửa sổ
        .mockResolvedValueOnce([
          {
            id: 201,
            loai: 'THUONG',
            trangThai: 'CHUA_DIEN_RA',
            thoiGianBatDau: t1,
            lichHocCoDinhId: 51,
            thoiGianBatDauGoc: t1,
            _count: { diemDanh: 0, xacNhan: 0 },
            chiTietBangThuLao: null,
          },
          {
            id: 202,
            loai: 'THUONG',
            trangThai: 'HUY',
            thoiGianBatDau: t2,
            lichHocCoDinhId: 49,
            thoiGianBatDauGoc: t2,
            _count: { diemDanh: 0, xacNhan: 0 },
            chiTietBangThuLao: null,
          },
        ])
        // 2) buoiGiaSu cho S05 (có 1 buổi cách 15 phút để kiểm cảnh báo đệm)
        .mockResolvedValueOnce([
          {
            id: 300,
            ma: 'BH000300',
            lopHocId: 8,
            thoiGianBatDau: ngayGioVietNamSangDate('2026-12-14', '16:15'),
            thoiGianKetThuc: ngayGioVietNamSangDate('2026-12-14', '17:45'),
            lopHoc: {
              ma: 'LP00008',
              hinhThuc: 'TAI_NHA',
              diaDiem: '45 Lý Tự Trọng, Q.1',
            },
          },
        ])
        // 3) buoiHocVien cho S05
        .mockResolvedValueOnce([]);

      tx.buoiHoc.update.mockResolvedValue({
        id: 202,
        ma: 'BH000202',
        thoiGianBatDau: t2,
        thoiGianKetThuc: t2End,
        loai: 'THUONG',
        trangThai: 'CHUA_DIEN_RA',
        ketQuaHocThu: null,
      });

      const res = await service.generateSessions(
        12,
        { tuNgay: '2026-12-07', soTuan: 2 },
        dieuPhoiUser,
      );

      expect(res.soBuoiDaTonTai).toBe(1);
      expect(res.soBuoiTaoMoi).toBe(1);
      expect(res.buoiMoi).toHaveLength(1);
      expect(res.buoiMoi[0].id).toBe(202);
      expect(tx.buoiHoc.update).toHaveBeenCalledTimes(1);
      expect(tx.buoiHoc.create).not.toHaveBeenCalled();
      expect(res.canhBao).toHaveLength(1);
      expect(res.canhBao[0]).toMatchObject({
        loai: LoaiCanhBaoLich.DEM_DI_CHUYEN_NGAN,
        khoangCachPhut: 15,
      });
    });

    it('trả 409 LICH_TRUNG khi ứng dụng phát hiện trùng lịch học viên (rollback, không ghi DB)', async () => {
      const { prisma, tx } = createTxMock();
      const service = new ClassSchedulesService(prisma);
      setupActiveClass(tx);

      tx.buoiHoc.findMany
        .mockResolvedValueOnce([]) // buoiHienCo
        .mockResolvedValueOnce([]) // buoiGiaSu
        .mockResolvedValueOnce([
          {
            id: 401,
            ma: 'BH000401',
            lopHocId: 15,
            thoiGianBatDau: ngayGioVietNamSangDate('2026-12-07', '18:30'),
            thoiGianKetThuc: ngayGioVietNamSangDate('2026-12-07', '20:00'),
            lopHoc: { ma: 'LP00015', ghiDanh: [{ hocVienId: 5 }] },
          },
        ]);

      try {
        await service.generateSessions(
          12,
          { tuNgay: '2026-12-07', soTuan: 1 },
          dieuPhoiUser,
        );
        expect.fail('Phải ném 409 LICH_TRUNG');
      } catch (err) {
        expect(err).toBeInstanceOf(ConflictException);
        const body = (err as ConflictException).getResponse() as {
          code: string;
          chiTietTrung: { doiTuong: string; doiTuongId: number }[];
        };
        expect(body.code).toBe(MaLoiTrungLich.LICH_TRUNG);
        expect(body.chiTietTrung[0]).toMatchObject({
          doiTuong: DoiTuongTrungLich.HOC_VIEN,
          doiTuongId: 5,
        });
        expect(tx.buoiHoc.create).not.toHaveBeenCalled();
      }
    });

    it('bắt lỗi PostgreSQL 23P01 ngoài $transaction và trả 409 LICH_TRUNG_DB chuẩn S05', async () => {
      const { prisma, tx } = createTxMock();
      const service = new ClassSchedulesService(prisma);
      setupActiveClass(tx);

      tx.buoiHoc.findMany
        .mockResolvedValueOnce([]) // buoiHienCo
        .mockResolvedValueOnce([]) // buoiGiaSu
        .mockResolvedValueOnce([]) // buoiHocVien
        .mockResolvedValueOnce([{ ma: 'BH000010' }]); // maBuoiHienCo

      tx.buoiHoc.create.mockRejectedValueOnce(
        new Prisma.PrismaClientUnknownRequestError(
          'ERROR: conflicting key value violates exclusion constraint "buoihoc_giasu_no_overlap" (SQLSTATE 23P01)',
          { clientVersion: '6.0.0' },
        ),
      );

      try {
        await service.generateSessions(
          12,
          { tuNgay: '2026-12-07', soTuan: 1 },
          dieuPhoiUser,
        );
        expect.fail('Phải ném 409 LICH_TRUNG_DB');
      } catch (err) {
        expect(err).toBeInstanceOf(ConflictException);
        expect((err as ConflictException).getResponse()).toMatchObject({
          statusCode: 409,
          error: 'Conflict',
          code: MaLoiTrungLich.LICH_TRUNG_DB,
          chiTietTrung: [],
        });
      }
    });
  });

  describe('findSchedules', () => {
    const lichMo = {
      id: 52,
      ma: 'LP00012-LC03',
      thu: 2,
      gioBatDau: chuoiSangTime('18:00'),
      gioKetThuc: chuoiSangTime('19:30'),
      hieuLucTuNgay: ngaySangDate('2027-01-04'),
      hieuLucDenNgay: null,
    };
    function moLop(trangThai: string) {
      const { prisma, tx } = createTxMock();
      tx.lopHoc.findUnique.mockResolvedValue({
        id: 12,
        ma: 'LP00012',
        soBuoiMoiTuan: 1,
        thoiLuongPhut: 90,
        trangThai,
      });
      tx.lichHocCoDinh.findMany.mockResolvedValue([lichMo]);
      return { service: new ClassSchedulesService(prisma), tx };
    }

    it('lớp đang mở trả lịch hieuLucDenNgay = null', async () => {
      const { service, tx } = moLop('DANG_HOC');
      const res = await service.findSchedules(12, {});
      expect(tx.lichHocCoDinh.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { lopHocId: 12, hieuLucDenNgay: null },
        }),
      );
      expect(res.lichCoDinh.map((l) => l.id)).toEqual([52]);
    });

    it('lớp KET_THUC/HUY trả rỗng; baoGomLichSu=true vẫn xem được mọi dòng', async () => {
      for (const trangThai of ['KET_THUC', 'HUY']) {
        const { service, tx } = moLop(trangThai);
        const res = await service.findSchedules(12, {});
        expect(res.lichCoDinh).toEqual([]);
        expect(tx.lichHocCoDinh.findMany).not.toHaveBeenCalled();

        const lichSu = await service.findSchedules(12, { baoGomLichSu: true });
        expect(tx.lichHocCoDinh.findMany).toHaveBeenCalledWith(
          expect.objectContaining({ where: { lopHocId: 12 } }),
        );
        expect(lichSu.lichCoDinh.map((l) => l.id)).toEqual([52]);
      }
    });
  });
});
