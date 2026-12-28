import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../../common/auth/auth-user.js';
import {
  KetQuaHocThu,
  LoaiTaoLop,
  MaLoiTrungLich,
  TrangThaiLopHoc,
} from '../../common/enums/lop-hoc.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { TrangThaiYeuCau } from '../../common/enums/yeu-cau.enum.js';
import {
  homNayTaiVietNam,
  ngayGioVietNamSangDate,
  ngaySangDate,
} from '../../common/ngay-gio.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { ClassSchedulesService } from './class-schedules.service.js';
import type { ClassDetailRow, ClassSummaryRow } from './class.mapper.js';
import { ClassesService } from './classes.service.js';

const dieuPhoiUser: AuthUser = {
  id: 2,
  tenDangNhap: 'dieuphoi01',
  vaiTro: VaiTro.DIEU_PHOI,
};
const giaSuUser: AuthUser = {
  id: 16,
  tenDangNhap: '0911000016',
  vaiTro: VaiTro.GIA_SU,
};
const phuHuynhUser: AuthUser = {
  id: 4,
  tenDangNhap: '0912000004',
  vaiTro: VaiTro.PHU_HUYNH,
};

function makeDetailRow(
  overrides: Partial<ClassDetailRow> = {},
): ClassDetailRow {
  return {
    id: 12,
    ma: 'LP00012',
    yeuCauId: 7,
    yeuCau: { ma: 'YC00007' },
    monHoc: { id: 1, ma: 'MH01', ten: 'Toán' },
    nhanVienPhuTrach: { id: 2, ma: 'NV002', hoTen: 'Trần Minh Anh' },
    capHoc: 'THCS',
    khoiLop: 'Lớp 8',
    hinhThuc: 'TAI_NHA',
    diaDiem: '123 Nguyễn Văn Cừ, Q.5',
    urlHocOnline: null,
    soBuoiMoiTuan: 2,
    thoiLuongPhut: 90,
    ngayBatDau: ngaySangDate('2026-12-07'),
    trangThai: 'HOC_THU',
    mucTieu: 'Ôn thi',
    soBuoiDuKien: 24,
    ngayKetThucDuKien: null,
    lyDoTamDungHoacHuy: null,
    phanCong: [
      {
        id: 21,
        ma: 'PC00021',
        loai: 'CHINH',
        hieuLucTuNgay: ngaySangDate('2026-12-07'),
        hieuLucDenNgay: null,
        thuLaoMoiBuoi: 180_000,
        giaSu: {
          id: 16,
          ma: 'GS00016',
          hoTen: 'Vũ Ngọc Hân',
          soDienThoai: '0903826154',
        },
      },
    ],
    ghiDanh: [
      {
        id: 31,
        ma: 'GD00031',
        nguoiThanhToanId: 4,
        hieuLucTuNgay: ngaySangDate('2026-12-07'),
        hieuLucDenNgay: null,
        trangThai: 'DANG_HOC',
        hocVien: {
          id: 5,
          ma: 'HV00005',
          hoTen: 'Nguyễn Gia Bảo',
          capHoc: 'THCS',
          khoiLop: 'Lớp 8',
        },
        gia: [{ hocPhiMoiBuoi: 250_000 }],
      },
    ],
    lichHocCoDinh: [],
    buoiHoc: [],
    ...overrides,
  };
}

function createMocks() {
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([]),
    yeuCau: { findUnique: vi.fn(), update: vi.fn().mockResolvedValue({}) },
    lopHoc: {
      findFirst: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      create: vi.fn(),
      update: vi.fn().mockResolvedValue({}),
      count: vi.fn(),
    },
    giaSu: { findUnique: vi.fn() },
    deXuatGiaSu: { findFirst: vi.fn() },
    nhanVien: { findUnique: vi.fn() },
    ghiDanh: {
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({ id: 31 }),
      update: vi.fn().mockResolvedValue({}),
    },
    giaGhiDanh: { create: vi.fn().mockResolvedValue({}) },
    phanCong: {
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi.fn(),
      create: vi.fn().mockResolvedValue({ id: 21 }),
      update: vi.fn().mockResolvedValue({}),
    },
    buoiHoc: {
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    nhatKyThayDoi: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
  };
  const prisma = {
    $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
    lopHoc: tx.lopHoc,
  } as unknown as PrismaService;
  const kiemTraTrungLichTrongTx = vi.fn().mockResolvedValue([]);
  const schedulesService = {
    kiemTraTrungLichTrongTx,
  } as unknown as ClassSchedulesService;

  return { prisma, tx, schedulesService, kiemTraTrungLichTrongTx };
}

describe('ClassesService', () => {
  describe('create', () => {
    const baseYeuCau = {
      id: 7,
      ma: 'YC00007',
      nguoiThanhToanId: 4,
      monHocId: 1,
      nhanVienPhuTrachId: null as number | null,
      capHoc: 'THCS',
      khoiLop: 'Lớp 8',
      hinhThuc: 'TAI_NHA',
      diaChi: '123 Nguyễn Văn Cừ, Q.5',
      soBuoiMoiTuan: 2,
      thoiLuongPhut: 90,
      mucTieu: 'Ôn thi',
      trangThai: TrangThaiYeuCau.DANG_HOC_THU,
      hocVien: [{ hocVienId: 5, hocVien: { id: 5, hoTen: 'Nguyễn Gia Bảo' } }],
    };

    it('tự gán nhanVienPhuTrachId từ DIEU_PHOI khi YeuCau.nhanVienPhuTrachId = null và tạo lớp HOC_THU kèm buổi thử', async () => {
      const { prisma, tx, schedulesService, kiemTraTrungLichTrongTx } =
        createMocks();
      const service = new ClassesService(prisma, schedulesService);

      tx.yeuCau.findUnique.mockResolvedValue(baseYeuCau);
      tx.lopHoc.findFirst.mockResolvedValue(null);
      tx.giaSu.findUnique.mockResolvedValue({ id: 16, hoTen: 'Vũ Ngọc Hân' });
      tx.deXuatGiaSu.findFirst.mockResolvedValue({ id: 99 });
      tx.nhanVien.findUnique.mockResolvedValue({ id: 2 });
      tx.lopHoc.create.mockResolvedValue({ id: 12, ma: 'LP00001' });
      tx.buoiHoc.create.mockResolvedValue({
        id: 201,
        ma: 'BH000001',
        thoiGianBatDau: ngayGioVietNamSangDate('2026-12-07', '18:00'),
        thoiGianKetThuc: ngayGioVietNamSangDate('2026-12-07', '19:30'),
        loai: 'HOC_THU',
        trangThai: 'CHUA_DIEN_RA',
        ketQuaHocThu: null,
      });
      tx.lopHoc.findUniqueOrThrow.mockResolvedValue(makeDetailRow());

      const res = await service.create(
        {
          yeuCauId: 7,
          giaSuId: 16,
          loaiTao: LoaiTaoLop.HOC_THU,
          hocPhiMoiBuoi: 250_000,
          thuLaoMoiBuoi: 180_000,
          ngayBatDau: '2026-12-07',
          buoiHocThu: { ngay: '2026-12-07', gioBatDau: '18:00' },
        },
        dieuPhoiUser,
      );

      expect(tx.yeuCau.update).toHaveBeenCalledWith({
        where: { id: 7 },
        data: { nhanVienPhuTrachId: 2 },
      });
      expect(kiemTraTrungLichTrongTx).toHaveBeenCalledTimes(1);
      expect(res.buoiHocThu?.ma).toBe('BH000001');
      expect(res.lopHoc.ma).toBe('LP00012');
    });

    it('chặn 400 khi YeuCau.nhanVienPhuTrachId = null và tài khoản DIEU_PHOI không có hồ sơ NhanVien', async () => {
      const { prisma, tx, schedulesService } = createMocks();
      const service = new ClassesService(prisma, schedulesService);

      tx.yeuCau.findUnique.mockResolvedValue(baseYeuCau);
      tx.lopHoc.findFirst.mockResolvedValue(null);
      tx.giaSu.findUnique.mockResolvedValue({ id: 16, hoTen: 'Vũ Ngọc Hân' });
      tx.deXuatGiaSu.findFirst.mockResolvedValue({ id: 99 });
      tx.nhanVien.findUnique.mockResolvedValue(null);

      await expect(
        service.create(
          {
            yeuCauId: 7,
            giaSuId: 16,
            loaiTao: LoaiTaoLop.CHINH_THUC,
            hocPhiMoiBuoi: 250_000,
            thuLaoMoiBuoi: 180_000,
            ngayBatDau: '2026-12-07',
          },
          dieuPhoiUser,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('loaiTao = CHINH_THUC mở thẳng DANG_HOC và chuyển YeuCau → THANH_CONG', async () => {
      const { prisma, tx, schedulesService } = createMocks();
      const service = new ClassesService(prisma, schedulesService);

      tx.yeuCau.findUnique.mockResolvedValue({
        ...baseYeuCau,
        nhanVienPhuTrachId: 2,
      });
      tx.lopHoc.findFirst.mockResolvedValue(null);
      tx.giaSu.findUnique.mockResolvedValue({ id: 16, hoTen: 'Vũ Ngọc Hân' });
      tx.deXuatGiaSu.findFirst.mockResolvedValue({ id: 99 });
      tx.lopHoc.create.mockResolvedValue({ id: 12, ma: 'LP00001' });
      tx.lopHoc.findUniqueOrThrow.mockResolvedValue(
        makeDetailRow({ trangThai: 'DANG_HOC' }),
      );

      const res = await service.create(
        {
          yeuCauId: 7,
          giaSuId: 16,
          loaiTao: LoaiTaoLop.CHINH_THUC,
          hocPhiMoiBuoi: 250_000,
          thuLaoMoiBuoi: 180_000,
          ngayBatDau: '2026-12-07',
        },
        dieuPhoiUser,
      );

      expect(tx.buoiHoc.create).not.toHaveBeenCalled();
      expect(tx.yeuCau.update).toHaveBeenCalledWith({
        where: { id: 7 },
        data: { trangThai: TrangThaiYeuCau.THANH_CONG },
      });
      expect(res.buoiHocThu).toBeNull();
      expect(res.lopHoc.trangThai).toBe(TrangThaiLopHoc.DANG_HOC);
    });

    it('bắt lỗi PostgreSQL 23P01 ngoài $transaction khi tạo buổi học thử', async () => {
      const { prisma, tx, schedulesService } = createMocks();
      const service = new ClassesService(prisma, schedulesService);

      tx.yeuCau.findUnique.mockResolvedValue({
        ...baseYeuCau,
        nhanVienPhuTrachId: 2,
      });
      tx.lopHoc.findFirst.mockResolvedValue(null);
      tx.giaSu.findUnique.mockResolvedValue({ id: 16, hoTen: 'Vũ Ngọc Hân' });
      tx.deXuatGiaSu.findFirst.mockResolvedValue({ id: 99 });
      tx.lopHoc.create.mockResolvedValue({ id: 12, ma: 'LP00001' });
      tx.buoiHoc.create.mockRejectedValueOnce(
        new Prisma.PrismaClientUnknownRequestError('SQLSTATE 23P01', {
          clientVersion: '6.0.0',
        }),
      );

      try {
        await service.create(
          {
            yeuCauId: 7,
            giaSuId: 16,
            loaiTao: LoaiTaoLop.HOC_THU,
            hocPhiMoiBuoi: 250_000,
            thuLaoMoiBuoi: 180_000,
            ngayBatDau: '2026-12-07',
            buoiHocThu: { ngay: '2026-12-07', gioBatDau: '18:00' },
          },
          dieuPhoiUser,
        );
        expect.fail('Phải ném 409 LICH_TRUNG_DB');
      } catch (err) {
        expect(err).toBeInstanceOf(ConflictException);
        expect((err as ConflictException).getResponse()).toMatchObject({
          code: MaLoiTrungLich.LICH_TRUNG_DB,
          chiTietTrung: [],
        });
      }
    });
  });

  describe('findAll (scope AND & ẩn giá chéo)', () => {
    const summaryRow: ClassSummaryRow = {
      id: 12,
      ma: 'LP00012',
      yeuCauId: 7,
      yeuCau: { ma: 'YC00007' },
      monHoc: { id: 1, ma: 'MH01', ten: 'Toán' },
      capHoc: 'THCS',
      khoiLop: 'Lớp 8',
      hinhThuc: 'TAI_NHA',
      diaDiem: '123 Nguyễn Văn Cừ',
      urlHocOnline: null,
      soBuoiMoiTuan: 2,
      thoiLuongPhut: 90,
      ngayBatDau: ngaySangDate('2026-12-07'),
      trangThai: 'DANG_HOC',
      phanCong: [
        {
          thuLaoMoiBuoi: 180_000,
          giaSu: { id: 16, ma: 'GS00016', hoTen: 'Vũ Ngọc Hân' },
        },
      ],
      ghiDanh: [{ gia: [{ hocPhiMoiBuoi: 250_000 }] }],
    };

    it('ghép scope GIA_SU bằng AND chống bypass giaSuId và ẩn hocPhiMoiBuoi', async () => {
      const { prisma, tx, schedulesService } = createMocks();
      const service = new ClassesService(prisma, schedulesService);

      tx.lopHoc.count.mockResolvedValue(1);
      tx.lopHoc.findMany.mockResolvedValue([summaryRow]);

      const res = await service.findAll({ giaSuId: 999 }, giaSuUser);

      expect(tx.lopHoc.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            AND: [
              {
                phanCong: {
                  some: expect.objectContaining({
                    giaSu: { taiKhoanId: 16 },
                    hieuLucTuNgay: { lte: expect.any(Date) },
                  }),
                },
              },
              {
                phanCong: {
                  some: expect.objectContaining({
                    giaSuId: 999,
                    hieuLucTuNgay: { lte: expect.any(Date) },
                  }),
                },
              },
            ],
          },
        }),
      );
      expect(res.items[0].hocPhiMoiBuoi).toBeNull();
      expect(res.items[0].thuLaoMoiBuoi).toBe(180_000);
    });

    it('ghép scope PHU_HUYNH bằng AND và ẩn thuLaoMoiBuoi', async () => {
      const { prisma, tx, schedulesService } = createMocks();
      const service = new ClassesService(prisma, schedulesService);

      tx.lopHoc.count.mockResolvedValue(1);
      tx.lopHoc.findMany.mockResolvedValue([summaryRow]);

      const res = await service.findAll({ hocVienId: 888 }, phuHuynhUser);
      const callArg = tx.lopHoc.findMany.mock.calls[0][0] as {
        where: { AND: unknown[] };
      };
      expect(callArg.where.AND).toHaveLength(2);
      expect(res.items[0].thuLaoMoiBuoi).toBeNull();
      expect(res.items[0].hocPhiMoiBuoi).toBe(250_000);
    });
  });

  describe('recordTrialResult', () => {
    it('chặn 409 nếu buổi học thử chưa ở trạng thái DA_DIEN_RA (Quyết định #3)', async () => {
      const { prisma, tx, schedulesService } = createMocks();
      const service = new ClassesService(prisma, schedulesService);

      tx.lopHoc.findUnique
        .mockResolvedValueOnce({ id: 12, yeuCauId: 7 })
        .mockResolvedValueOnce({
          id: 12,
          ma: 'LP00012',
          trangThai: 'HOC_THU',
          yeuCauId: 7,
          yeuCau: { id: 7, ma: 'YC00007', trangThai: 'DANG_HOC_THU' },
        });
      tx.buoiHoc.findFirst.mockResolvedValue({
        id: 201,
        trangThai: 'CHUA_DIEN_RA',
        ketQuaHocThu: null,
        thoiGianBatDau: ngayGioVietNamSangDate('2026-12-07', '18:00'),
        thuLaoSnapshot: null,
        kyThuLao: null,
      });

      await expect(
        service.recordTrialResult(
          12,
          { ketQua: KetQuaHocThu.DAT },
          dieuPhoiUser,
        ),
      ).rejects.toThrow(ConflictException);
      expect(tx.lopHoc.update).not.toHaveBeenCalled();
    });

    it('DAT: chuyển LopHoc → DANG_HOC, YeuCau → THANH_CONG, snapshot 100% thù lao', async () => {
      const { prisma, tx, schedulesService } = createMocks();
      const service = new ClassesService(prisma, schedulesService);

      tx.lopHoc.findUnique
        .mockResolvedValueOnce({ id: 12, yeuCauId: 7 })
        .mockResolvedValueOnce({
          id: 12,
          ma: 'LP00012',
          trangThai: 'HOC_THU',
          yeuCauId: 7,
          yeuCau: { id: 7, ma: 'YC00007', trangThai: 'DANG_HOC_THU' },
        });
      tx.buoiHoc.findFirst.mockResolvedValue({
        id: 201,
        trangThai: 'DA_DIEN_RA',
        ketQuaHocThu: null,
        thoiGianBatDau: ngayGioVietNamSangDate('2026-12-07', '18:00'),
        thuLaoSnapshot: null,
        kyThuLao: null,
      });
      tx.phanCong.findFirst.mockResolvedValue({
        id: 21,
        thuLaoMoiBuoi: 180_000,
        hieuLucTuNgay: ngaySangDate('2026-12-07'),
      });

      const res = await service.recordTrialResult(
        12,
        { ketQua: KetQuaHocThu.DAT, ngayBatDauChinhThuc: '2026-12-09' },
        dieuPhoiUser,
      );

      expect(tx.buoiHoc.update).toHaveBeenCalledWith({
        where: { id: 201 },
        data: {
          ketQuaHocThu: KetQuaHocThu.DAT,
          thuLaoSnapshot: 180_000,
          kyThuLao: '2026-12',
        },
      });
      expect(res).toMatchObject({
        trangThaiLopHoc: TrangThaiLopHoc.DANG_HOC,
        trangThaiYeuCau: TrangThaiYeuCau.THANH_CONG,
        tyLeHocPhiApDung: 100,
        tyLeThuLaoApDung: 100,
      });
    });

    it('KHONG_DAT cùng ngày mở lớp: giữ hieuLucDenNgay = null (tránh vi phạm CHECK), đóng GhiDanh = DA_ROI, lưu thuLaoSnapshot theo đơn giá gốc và tyLeThuLaoApDung = 50', async () => {
      const { prisma, tx, schedulesService } = createMocks();
      const service = new ClassesService(prisma, schedulesService);
      const homNay = homNayTaiVietNam();

      tx.lopHoc.findUnique
        .mockResolvedValueOnce({ id: 12, yeuCauId: 7 })
        .mockResolvedValueOnce({
          id: 12,
          ma: 'LP00012',
          trangThai: 'HOC_THU',
          yeuCauId: 7,
          yeuCau: { id: 7, ma: 'YC00007', trangThai: 'DANG_HOC_THU' },
        });
      tx.buoiHoc.findFirst.mockResolvedValue({
        id: 201,
        trangThai: 'DA_DIEN_RA',
        ketQuaHocThu: null,
        thoiGianBatDau: ngayGioVietNamSangDate(homNay, '18:00'),
        thuLaoSnapshot: null,
        kyThuLao: null,
      });
      tx.phanCong.findFirst.mockResolvedValue({
        id: 21,
        thuLaoMoiBuoi: 185_001,
        hieuLucTuNgay: ngaySangDate(homNay),
      });
      tx.ghiDanh.findMany.mockResolvedValue([
        { id: 31, hieuLucTuNgay: ngaySangDate(homNay) },
      ]);

      const res = await service.recordTrialResult(
        12,
        { ketQua: KetQuaHocThu.KHONG_DAT, lyDo: 'Chưa hợp phong cách' },
        dieuPhoiUser,
      );

      expect(tx.buoiHoc.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ketQuaHocThu: KetQuaHocThu.KHONG_DAT,
            thuLaoSnapshot: 185_001,
          }),
        }),
      );
      expect(tx.ghiDanh.update).toHaveBeenCalledWith({
        where: { id: 31 },
        data: { trangThai: 'DA_ROI' },
      });
      expect(tx.phanCong.update).toHaveBeenCalledWith({
        where: { id: 21 },
        data: { lyDoKetThuc: 'Chưa hợp phong cách' },
      });
      expect(res).toMatchObject({
        trangThaiLopHoc: TrangThaiLopHoc.HUY,
        trangThaiYeuCau: TrangThaiYeuCau.DANG_TIM_GS,
        tyLeHocPhiApDung: 0,
        tyLeThuLaoApDung: 50,
      });
    });
  });

  describe('findOne (thông tin tạm dừng – BL-01)', () => {
    function moPrisma(row: ClassDetailRow, giaTriMoi: unknown) {
      const findFirst = vi
        .fn()
        .mockResolvedValue(
          giaTriMoi === undefined ? null : { giaTriMoi, lyDo: 'Đi xa' },
        );
      const prisma = {
        lopHoc: { findUnique: vi.fn().mockResolvedValue(row) },
        nhatKyThayDoi: { findFirst },
      } as unknown as PrismaService;
      const service = new ClassesService(
        prisma,
        {} as unknown as ClassSchedulesService,
      );
      return { service, findFirst };
    }

    it('lớp TAM_DUNG: đọc đợt tạm dừng mới nhất từ nhật ký', async () => {
      const { service, findFirst } = moPrisma(
        makeDetailRow({ trangThai: 'TAM_DUNG' }),
        {
          nhomLyDo: 'HOC_VIEN_NGHI_DAI_NGAY',
          tuNgay: homNayTaiVietNam(),
          ngayHocLaiDuKien: '2099-01-01',
          soNgayToiDa: 30,
        },
      );

      const res = await service.findOne(12, dieuPhoiUser);

      expect(findFirst).toHaveBeenCalledWith({
        where: {
          loaiDoiTuong: 'LopHoc',
          maBanGhi: 'LP00012',
          hanhDong: 'TAM_DUNG_LOP',
          truong: 'tamDung',
        },
        orderBy: [{ thoiDiem: 'desc' }, { id: 'desc' }],
        select: { giaTriMoi: true, lyDo: true },
      });
      expect(res.tamDung).toMatchObject({
        nhomLyDo: 'HOC_VIEN_NGHI_DAI_NGAY',
        lyDo: 'Đi xa',
        ngayHocLaiDuKien: '2099-01-01',
        soNgayDaTamDung: 0,
        quaHanHocLai: false,
      });
    });

    it('pause → resume → pause: lấy đợt mới nhất theo thoiDiem rồi id, bỏ qua bản ghi khác lớp/khác trường', async () => {
      type BanGhi = {
        id: number;
        thoiDiem: Date;
        loaiDoiTuong: string;
        maBanGhi: string;
        hanhDong: string;
        truong: string;
        giaTriMoi: unknown;
        lyDo: string | null;
      };
      const dot = (tuNgay: string, ngayHocLaiDuKien: string) => ({
        nhomLyDo: 'HOC_VIEN_NGHI_DAI_NGAY',
        tuNgay,
        ngayHocLaiDuKien,
        soNgayToiDa: 30,
      });
      const ban = (
        id: number,
        thoiDiem: string,
        rieng: Partial<BanGhi>,
      ): BanGhi => ({
        id,
        thoiDiem: new Date(thoiDiem),
        loaiDoiTuong: 'LopHoc',
        maBanGhi: 'LP00012',
        hanhDong: 'TAM_DUNG_LOP',
        truong: 'tamDung',
        giaTriMoi: null,
        lyDo: null,
        ...rieng,
      });
      const bang: BanGhi[] = [
        ban(105, '2026-12-28T02:00:00Z', {
          giaTriMoi: dot('2026-12-28', '2027-01-04'),
          lyDo: 'Đợt 2',
        }),
        ban(101, '2026-12-01T02:00:00Z', {
          giaTriMoi: dot('2026-12-01', '2026-12-15'),
          lyDo: 'Đợt 1',
        }),
        ban(102, '2026-12-01T02:00:00Z', {
          truong: 'trangThai',
          giaTriMoi: 'TAM_DUNG',
        }),
        ban(103, '2026-12-15T02:00:00Z', {
          hanhDong: 'HOC_LAI_LOP',
          truong: 'trangThai',
          giaTriMoi: 'DANG_HOC',
        }),
        ban(110, '2027-01-10T02:00:00Z', {
          maBanGhi: 'LP00099',
          giaTriMoi: dot('2027-01-10', '2027-01-20'),
          lyDo: 'Lớp khác',
        }),
      ];
      const findFirst = vi.fn(
        (args: {
          where: Partial<BanGhi>;
          orderBy: Partial<Record<keyof BanGhi, 'asc' | 'desc'>>[];
        }) => {
          const khop = bang.filter((b) =>
            Object.entries(args.where).every(
              ([k, v]) => b[k as keyof BanGhi] === v,
            ),
          );
          khop.sort((a, b) => {
            for (const tieuChi of args.orderBy) {
              const [truong, chieu] = Object.entries(tieuChi)[0] as [
                keyof BanGhi,
                'asc' | 'desc',
              ];
              const x = Number(a[truong]);
              const y = Number(b[truong]);
              if (x !== y) return chieu === 'desc' ? y - x : x - y;
            }
            return 0;
          });
          return Promise.resolve(khop[0] ?? null);
        },
      );
      const prisma = {
        lopHoc: {
          findUnique: vi
            .fn()
            .mockResolvedValue(makeDetailRow({ trangThai: 'TAM_DUNG' })),
        },
        nhatKyThayDoi: { findFirst },
      } as unknown as PrismaService;
      const service = new ClassesService(
        prisma,
        {} as unknown as ClassSchedulesService,
      );

      const res = await service.findOne(12, dieuPhoiUser);
      expect(res.tamDung).toMatchObject({
        lyDo: 'Đợt 2',
        tuNgay: '2026-12-28',
        ngayHocLaiDuKien: '2027-01-04',
      });

      // Hai đợt cùng thoiDiem (cùng giao dịch / cùng giây): id lớn hơn là đợt ghi sau.
      bang.push(
        ban(107, '2026-12-28T02:00:00Z', {
          giaTriMoi: dot('2026-12-29', '2027-01-05'),
          lyDo: 'Đợt 2 (sửa)',
        }),
      );
      const res2 = await service.findOne(12, dieuPhoiUser);
      expect(res2.tamDung).toMatchObject({
        lyDo: 'Đợt 2 (sửa)',
        tuNgay: '2026-12-29',
      });
    });

    it('lớp không TAM_DUNG: tamDung = null, không đọc nhật ký', async () => {
      const { service, findFirst } = moPrisma(
        makeDetailRow({ trangThai: 'DANG_HOC' }),
        undefined,
      );
      const res = await service.findOne(12, dieuPhoiUser);
      expect(res.tamDung).toBeNull();
      expect(findFirst).not.toHaveBeenCalled();
    });
  });
});
