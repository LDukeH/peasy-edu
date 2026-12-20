import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { vi } from 'vitest';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { HinhThucDay } from '../../common/enums/gia-su.enum.js';
import { TrangThaiTaiKhoan, VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { HinhThucHoc } from '../../common/enums/yeu-cau.enum.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import {
  DIRECT_TUTOR_DETAIL_SELECT,
  DIRECT_TUTOR_SUMMARY_SELECT,
} from './direct-connection.mapper.js';
import { MIEN_TRU_TRACH_NHIEM_KET_NOI } from './direct-connections.constants.js';
import { DirectConnectionsService } from './direct-connections.service.js';
import {
  HanhDongPhanHoiKetNoi,
  LoaiNguoiGuiKetNoi,
  TrangThaiLoiMoiKetNoi,
} from './dto/direct-connection.enum.js';

const PHU_HUYNH_USER: AuthUser = { id: 101, vaiTro: VaiTro.PHU_HUYNH };
const HOC_VIEN_USER: AuthUser = { id: 102, vaiTro: VaiTro.PHU_HUYNH };
const GIA_SU_USER: AuthUser = { id: 201, vaiTro: VaiTro.GIA_SU };
const BAY_GIO = new Date('2026-12-10T08:00:00.000Z');
const HAN_CON = new Date('2026-12-12T08:00:00.000Z');
const HAN_QUA = new Date('2026-12-09T08:00:00.000Z');

function p2002(target: string | string[]) {
  return new Prisma.PrismaClientKnownRequestError('Unique violation', {
    code: 'P2002',
    clientVersion: '6.0.0',
    meta: { target },
  });
}

function giaSuSummaryRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 16,
    ma: 'GS00016',
    hoTen: 'Vũ Ngọc Hân',
    gioiTinh: 'NU',
    anhChanDung: 'ung-tuyen/gs16/chan-dung.jpg',
    trinhDo: 'Sinh viên',
    truongDaoTao: 'ĐH Sư phạm TP.HCM',
    chuyenNganh: 'Sư phạm Toán',
    hinhThucDay: HinhThucDay.CA_HAI,
    khuVucNhanDay: ['Bình Thạnh', 'Phú Nhuận'],
    thuLaoMongMuon: 200000,
    kinhNghiem: '2 năm dạy kèm Toán',
    monDay: [
      {
        id: 12,
        monHocId: 1,
        capLop: ['THCS', 'THPT'],
        monHoc: { ma: 'MH01', ten: 'Toán' },
      },
    ],
    hoSoNangLuc: [{ id: 1 }],
    ...overrides,
  };
}

function giaSuDetailRow(overrides: Record<string, unknown> = {}) {
  return {
    ...giaSuSummaryRow(),
    nienKhoa: '2022–2026',
    donViCongTac: null,
    laGiaoVienCongLap: null,
    gioiThieu: 'Dạy dễ hiểu',
    lichRanh: [
      {
        id: 2,
        thu: 4,
        gioBatDau: new Date('1970-01-01T18:00:00.000Z'),
        gioKetThuc: new Date('1970-01-01T20:00:00.000Z'),
      },
      {
        id: 1,
        thu: 2,
        gioBatDau: new Date('1970-01-01T18:30:00.000Z'),
        gioKetThuc: new Date('1970-01-01T20:30:00.000Z'),
      },
    ],
    ...overrides,
  };
}

function senderItemRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 50,
    ma: 'KN00001',
    trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
    capLop: 'Lớp 8',
    hinhThuc: HinhThucHoc.TAI_NHA,
    khungGioMongMuon: 'Tối T2, T4 (18:30-20:00)',
    loiNhan: 'Nhờ cô hỗ trợ hình học',
    thoiDiemGui: BAY_GIO,
    hanPhanHoi: HAN_CON,
    thoiDiemPhanHoi: null,
    thoiDiemMoKhoa: null,
    lyDoTuChoi: null,
    phiMoKhoa: 0,
    monHoc: { id: 1, ma: 'MH01', ten: 'Toán' },
    giaSu: {
      id: 16,
      ma: 'GS00016',
      hoTen: 'Vũ Ngọc Hân',
      anhChanDung: 'ung-tuyen/gs16/chan-dung.jpg',
      trinhDo: 'Sinh viên',
      truongDaoTao: 'ĐH Sư phạm TP.HCM',
      soDienThoai: '0903826154',
      zalo: '0903826154',
      email: 'han.vu@example.com',
      hoSoNangLuc: [{ id: 1 }],
    },
    ...overrides,
  };
}

function tutorItemRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 50,
    ma: 'KN00001',
    trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
    loaiNguoiGui: LoaiNguoiGuiKetNoi.PHU_HUYNH,
    capLop: 'Lớp 8',
    hinhThuc: HinhThucHoc.TAI_NHA,
    khungGioMongMuon: 'Tối T2, T4 (18:30-20:00)',
    loiNhan: 'Nhờ cô hỗ trợ hình học',
    thoiDiemGui: BAY_GIO,
    hanPhanHoi: HAN_CON,
    thoiDiemPhanHoi: null,
    thoiDiemMoKhoa: null,
    lyDoTuChoi: null,
    phiMoKhoa: 0,
    monHoc: { id: 1, ma: 'MH01', ten: 'Toán' },
    phuHuynh: {
      hoTen: 'Nguyễn Văn An',
      soDienThoai: '0901111222',
      zalo: '0901111222',
      email: 'an.nguyen@example.com',
    },
    hocVien: null,
    ...overrides,
  };
}

function createPrismaMock() {
  const prisma = {
    taiKhoan: {
      findUnique: vi.fn(),
    },
    giaSu: {
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn().mockResolvedValue(0),
    },
    loiMoiKetNoi: {
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi.fn().mockResolvedValue(null),
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      count: vi.fn().mockResolvedValue(0),
      create: vi.fn(),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    nhatKyThayDoi: {
      create: vi.fn().mockResolvedValue({ id: 1 }),
    },
    $executeRaw: vi.fn().mockResolvedValue(0),
    $transaction: vi.fn(),
  };
  prisma.$transaction.mockImplementation(
    async (cb: (tx: typeof prisma) => Promise<unknown>) => cb(prisma),
  );
  return prisma;
}

describe('DirectConnectionsService', () => {
  describe('listTutors & getTutorDetail (PII hiding & eligibility)', () => {
    it('listTutors dùng whitelist select, lọc DANG_HOAT_DONG & choPhepTuKetNoi=true, không lộ PII', async () => {
      const prisma = createPrismaMock();
      prisma.giaSu.findMany.mockResolvedValue([giaSuSummaryRow()]);
      prisma.giaSu.count.mockResolvedValue(1);
      prisma.loiMoiKetNoi.findMany.mockResolvedValue([
        { giaSuId: 16, trangThai: TrangThaiLoiMoiKetNoi.DA_GUI },
      ]);

      const service = new DirectConnectionsService(
        prisma as unknown as PrismaService,
      );
      const res = await service.listTutors(
        {
          monHocId: 1,
          capLop: 'THCS',
          hinhThucDay: HinhThucDay.TAI_NHA,
          khuVuc: 'Bình Thạnh',
          daXacMinh: true,
          thuLaoToiDa: 250000,
          tuKhoa: 'Hân',
        },
        PHU_HUYNH_USER,
        BAY_GIO,
      );

      expect(prisma.loiMoiKetNoi.updateMany).toHaveBeenCalledWith({
        where: {
          nguoiGuiTaiKhoanId: PHU_HUYNH_USER.id,
          trangThai: 'DA_GUI',
          hanPhanHoi: { lte: BAY_GIO },
        },
        data: { trangThai: 'HET_HAN' },
      });
      expect(DIRECT_TUTOR_SUMMARY_SELECT.monDay.where).toEqual({
        monHoc: { dangSuDung: true },
      });
      expect(prisma.giaSu.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          select: DIRECT_TUTOR_SUMMARY_SELECT,
          where: expect.objectContaining({
            trangThai: 'DANG_HOAT_DONG',
            choPhepTuKetNoi: true,
            taiKhoan: { trangThai: TrangThaiTaiKhoan.HOAT_DONG },
            hinhThucDay: { in: [HinhThucDay.TAI_NHA, HinhThucDay.CA_HAI] },
            khuVucNhanDay: { has: 'Bình Thạnh' },
            hoSoNangLuc: { some: { trangThai: 'DA_XAC_MINH' } },
            thuLaoMongMuon: { lte: 250000 },
            monDay: {
              some: {
                monHoc: { dangSuDung: true },
                monHocId: 1,
                capLop: { has: 'THCS' },
              },
            },
          }),
        }),
      );

      expect(res.total).toBe(1);
      expect(res.items[0]).toMatchObject({
        id: 16,
        ma: 'GS00016',
        daXacMinhHoSo: true,
        soHoSoDaXacMinh: 1,
        trangThaiLoiMoiHienTai: TrangThaiLoiMoiKetNoi.DA_GUI,
      });
      for (const forbidden of [
        'soDienThoai',
        'email',
        'zalo',
        'diaChi',
        'cccdMaHoa',
        'taiKhoanNganHangMaHoa',
        'ngaySinh',
      ]) {
        expect(res.items[0]).not.toHaveProperty(forbidden);
      }
    });

    it('getTutorDetail trả 404 nếu gia sư không đủ điều kiện và không lộ PII khi hợp lệ', async () => {
      const prisma = createPrismaMock();
      const service = new DirectConnectionsService(
        prisma as unknown as PrismaService,
      );

      prisma.giaSu.findFirst.mockResolvedValueOnce(null);
      await expect(
        service.getTutorDetail(99, PHU_HUYNH_USER, BAY_GIO),
      ).rejects.toThrow(NotFoundException);

      prisma.giaSu.findFirst.mockResolvedValueOnce(giaSuDetailRow());
      prisma.loiMoiKetNoi.findFirst.mockResolvedValueOnce({
        id: 50,
        trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
      });

      const detail = await service.getTutorDetail(16, PHU_HUYNH_USER, BAY_GIO);
      expect(prisma.giaSu.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: 16,
            trangThai: 'DANG_HOAT_DONG',
            choPhepTuKetNoi: true,
            taiKhoan: { trangThai: TrangThaiTaiKhoan.HOAT_DONG },
            monDay: { some: { monHoc: { dangSuDung: true } } },
          }),
          select: DIRECT_TUTOR_DETAIL_SELECT,
        }),
      );
      expect(detail.loiMoiDangChoId).toBe(50);
      expect(detail.lichRanh.map((lr) => lr.thu)).toEqual([2, 4]);
      expect(detail).not.toHaveProperty('soDienThoai');
      expect(detail).not.toHaveProperty('email');
      expect(detail).not.toHaveProperty('zalo');
      expect(detail).not.toHaveProperty('hoSoNangLuc');
    });
  });

  describe('create (sender validation, lazy-expire outside tx, anti-spam)', () => {
    const validDto = {
      giaSuId: 16,
      monHocId: 1,
      capLop: 'Lớp 8',
      hinhThuc: HinhThucHoc.TAI_NHA,
      khungGioMongMuon: 'Tối T2, T4 (18:30-20:00)',
      loiNhan: 'Nhờ cô hỗ trợ',
    };

    it('tạo lời mời thành công cho PHU_HUYNH, lazy-expire ngoài tx, lock advisory, sinh mã KN00001, ẩn liên hệ GS', async () => {
      const prisma = createPrismaMock();
      const callOrder: string[] = [];

      prisma.taiKhoan.findUnique.mockResolvedValue({
        phuHuynh: {
          id: 10,
          soDienThoai: '0901111222',
          zalo: null,
          email: null,
        },
        hocVien: null,
      });
      prisma.giaSu.findFirst.mockResolvedValue({
        id: 16,
        hinhThucDay: HinhThucDay.CA_HAI,
        monDay: [{ monHocId: 1 }],
      });
      prisma.loiMoiKetNoi.updateMany.mockImplementation(async () => {
        callOrder.push('lazy-expire');
        return { count: 1 };
      });
      prisma.$transaction.mockImplementation(
        async (cb: (tx: typeof prisma) => Promise<unknown>) => {
          callOrder.push('tx-start');
          return cb(prisma);
        },
      );
      prisma.$executeRaw.mockImplementation(async () => {
        callOrder.push('advisory-lock');
        return 0;
      });
      prisma.loiMoiKetNoi.findFirst
        .mockResolvedValueOnce(null) // duplicate check
        .mockResolvedValueOnce(null); // sinhMaKetNoi
      prisma.loiMoiKetNoi.count.mockResolvedValue(2);
      prisma.loiMoiKetNoi.create.mockResolvedValue(senderItemRow());

      const service = new DirectConnectionsService(
        prisma as unknown as PrismaService,
      );
      const res = await service.create(validDto, PHU_HUYNH_USER, BAY_GIO);

      expect(prisma.giaSu.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: 16,
            trangThai: 'DANG_HOAT_DONG',
            choPhepTuKetNoi: true,
            taiKhoan: { trangThai: TrangThaiTaiKhoan.HOAT_DONG },
          }),
        }),
      );
      expect(callOrder.slice(0, 3)).toEqual([
        'lazy-expire',
        'tx-start',
        'advisory-lock',
      ]);
      expect(prisma.loiMoiKetNoi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ma: 'KN00001',
            nguoiGuiTaiKhoanId: PHU_HUYNH_USER.id,
            loaiNguoiGui: LoaiNguoiGuiKetNoi.PHU_HUYNH,
            phuHuynhId: 10,
            hocVienId: null,
            phiMoKhoa: 0,
            hanPhanHoi: HAN_CON,
          }),
        }),
      );
      expect(prisma.nhatKyThayDoi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            hanhDong: 'TAO',
            loaiDoiTuong: 'LoiMoiKetNoi',
            maBanGhi: 'KN00001',
          }),
        }),
      );
      expect(res.lienHeGiaSu).toBeNull();
      expect(res.mienTruTrachNhiem).toBeNull();
    });

    it('hỗ trợ người gửi là HOC_VIEN độc lập và từ chối nếu thiếu kênh liên hệ (400) hoặc chưa gắn hồ sơ (403)', async () => {
      const prisma = createPrismaMock();
      const service = new DirectConnectionsService(
        prisma as unknown as PrismaService,
      );

      // Chưa liên kết hồ sơ -> 403
      prisma.taiKhoan.findUnique.mockResolvedValueOnce({
        phuHuynh: null,
        hocVien: null,
      });
      await expect(
        service.create(validDto, HOC_VIEN_USER, BAY_GIO),
      ).rejects.toThrow(ForbiddenException);

      // Học viên trống cả 3 kênh liên hệ -> 400
      prisma.taiKhoan.findUnique.mockResolvedValueOnce({
        phuHuynh: null,
        hocVien: { id: 25, soDienThoai: null, zalo: '   ', email: '' },
      });
      await expect(
        service.create(validDto, HOC_VIEN_USER, BAY_GIO),
      ).rejects.toThrow(
        'Vui lòng cập nhật ít nhất một kênh liên hệ (SĐT, Zalo hoặc Email) trước khi gửi lời mời',
      );

      // Học viên có zalo -> tạo thành công với loaiNguoiGui = HOC_VIEN
      prisma.taiKhoan.findUnique.mockResolvedValueOnce({
        phuHuynh: null,
        hocVien: { id: 25, soDienThoai: null, zalo: '0988777666', email: null },
      });
      prisma.giaSu.findFirst.mockResolvedValueOnce({
        id: 16,
        hinhThucDay: HinhThucDay.TAI_NHA,
        monDay: [{ monHocId: 1 }],
      });
      prisma.loiMoiKetNoi.findFirst
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ ma: 'KN00009' });
      prisma.loiMoiKetNoi.count.mockResolvedValueOnce(0);
      prisma.loiMoiKetNoi.create.mockResolvedValueOnce(
        senderItemRow({ ma: 'KN00010' }),
      );

      await service.create(validDto, HOC_VIEN_USER, BAY_GIO);
      expect(prisma.loiMoiKetNoi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ma: 'KN00010',
            loaiNguoiGui: LoaiNguoiGuiKetNoi.HOC_VIEN,
            phuHuynhId: null,
            hocVienId: 25,
          }),
        }),
      );
    });

    it('validate gia sư không nhận kết nối (409), môn không dạy (400), hình thức không khớp (400)', async () => {
      const prisma = createPrismaMock();
      prisma.taiKhoan.findUnique.mockResolvedValue({
        phuHuynh: { id: 10, soDienThoai: '0901111222', zalo: null, email: null },
        hocVien: null,
      });
      const service = new DirectConnectionsService(
        prisma as unknown as PrismaService,
      );

      prisma.giaSu.findFirst.mockResolvedValueOnce(null);
      await expect(
        service.create(validDto, PHU_HUYNH_USER, BAY_GIO),
      ).rejects.toThrow(ConflictException);

      prisma.giaSu.findFirst.mockResolvedValueOnce({
        id: 16,
        hinhThucDay: HinhThucDay.CA_HAI,
        monDay: [],
      });
      await expect(
        service.create(validDto, PHU_HUYNH_USER, BAY_GIO),
      ).rejects.toThrow(BadRequestException);

      prisma.giaSu.findFirst.mockResolvedValueOnce({
        id: 16,
        hinhThucDay: HinhThucDay.ONLINE,
        monDay: [{ monHocId: 1 }],
      });
      await expect(
        service.create(validDto, PHU_HUYNH_USER, BAY_GIO),
      ).rejects.toThrow(
        'Hình thức học không phù hợp với hình thức nhận dạy của gia sư',
      );
    });

    it('chống spam: trùng cặp DA_GUI (409), bắt P2002 unique active pair (409), và quá 5 lời mời DA_GUI (409)', async () => {
      const prisma = createPrismaMock();
      prisma.taiKhoan.findUnique.mockResolvedValue({
        phuHuynh: { id: 10, soDienThoai: '0901111222', zalo: null, email: null },
        hocVien: null,
      });
      prisma.giaSu.findFirst.mockResolvedValue({
        id: 16,
        hinhThucDay: HinhThucDay.CA_HAI,
        monDay: [{ monHocId: 1 }],
      });
      const service = new DirectConnectionsService(
        prisma as unknown as PrismaService,
      );

      // Trùng cặp
      prisma.loiMoiKetNoi.findFirst.mockResolvedValueOnce({ id: 50 });
      await expect(
        service.create(validDto, PHU_HUYNH_USER, BAY_GIO),
      ).rejects.toThrow('Bạn đã gửi lời mời đang chờ phản hồi cho gia sư này');

      // Đủ 5 lời mời đang chờ
      prisma.loiMoiKetNoi.findFirst.mockResolvedValueOnce(null);
      prisma.loiMoiKetNoi.count.mockResolvedValueOnce(5);
      await expect(
        service.create(validDto, PHU_HUYNH_USER, BAY_GIO),
      ).rejects.toThrow(
        'Bạn chỉ được giữ tối đa 5 lời mời kết nối đang chờ phản hồi cùng lúc',
      );

      // P2002 từ partial unique index
      prisma.loiMoiKetNoi.findFirst
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);
      prisma.loiMoiKetNoi.count.mockResolvedValueOnce(1);
      prisma.loiMoiKetNoi.create.mockRejectedValueOnce(
        p2002('LoiMoiKetNoi_unique_active_pair_idx'),
      );
      await expect(
        service.create(validDto, PHU_HUYNH_USER, BAY_GIO),
      ).rejects.toThrow('Bạn đã gửi lời mời đang chờ phản hồi cho gia sư này');
    });
  });

  describe('listSent & listReceived (2-way contact unlock + disclaimer)', () => {
    it('listSent chỉ mở khóa lienHeGiaSu và mienTruTrachNhiem khi DONG_Y', async () => {
      const prisma = createPrismaMock();
      prisma.loiMoiKetNoi.findMany.mockResolvedValue([
        senderItemRow({ id: 1, trangThai: TrangThaiLoiMoiKetNoi.DA_GUI }),
        senderItemRow({
          id: 2,
          trangThai: TrangThaiLoiMoiKetNoi.DONG_Y,
          thoiDiemPhanHoi: BAY_GIO,
          thoiDiemMoKhoa: BAY_GIO,
        }),
      ]);
      prisma.loiMoiKetNoi.count
        .mockResolvedValueOnce(2) // total
        .mockResolvedValueOnce(1); // soDangCho

      const service = new DirectConnectionsService(
        prisma as unknown as PrismaService,
      );
      const res = await service.listSent({}, PHU_HUYNH_USER, BAY_GIO);

      expect(res.soDangCho).toBe(1);
      expect(res.gioiHanDangCho).toBe(5);
      expect(res.items[0].lienHeGiaSu).toBeNull();
      expect(res.items[0].mienTruTrachNhiem).toBeNull();
      expect(res.items[0].giaSu).not.toHaveProperty('soDienThoai');

      expect(res.items[1].lienHeGiaSu).toEqual({
        hoTen: 'Vũ Ngọc Hân',
        soDienThoai: '0903826154',
        zalo: '0903826154',
        email: 'han.vu@example.com',
      });
      expect(res.items[1].mienTruTrachNhiem).toBe(MIEN_TRU_TRACH_NHIEM_KET_NOI);
    });

    it('listReceived chỉ mở khóa lienHeNguoiGui và mienTruTrachNhiem khi DONG_Y', async () => {
      const prisma = createPrismaMock();
      prisma.giaSu.findUnique.mockResolvedValue({ id: 16 });
      prisma.loiMoiKetNoi.findMany.mockResolvedValue([
        tutorItemRow({ id: 1, trangThai: TrangThaiLoiMoiKetNoi.DA_GUI }),
        tutorItemRow({
          id: 2,
          trangThai: TrangThaiLoiMoiKetNoi.DONG_Y,
          loaiNguoiGui: LoaiNguoiGuiKetNoi.HOC_VIEN,
          phuHuynh: null,
          hocVien: {
            hoTen: 'Trần Minh Khôi',
            soDienThoai: null,
            zalo: '0977666555',
            email: 'khoi@example.com',
          },
        }),
      ]);
      prisma.loiMoiKetNoi.count.mockResolvedValue(2);

      const service = new DirectConnectionsService(
        prisma as unknown as PrismaService,
      );
      const res = await service.listReceived({}, GIA_SU_USER, BAY_GIO);

      expect(res.items[0].nguoiGui).toEqual({
        loaiNguoiGui: LoaiNguoiGuiKetNoi.PHU_HUYNH,
        hoTen: 'Nguyễn Văn An',
      });
      expect(res.items[0].lienHeNguoiGui).toBeNull();
      expect(res.items[0].mienTruTrachNhiem).toBeNull();

      expect(res.items[1].lienHeNguoiGui).toEqual({
        loaiNguoiGui: LoaiNguoiGuiKetNoi.HOC_VIEN,
        hoTen: 'Trần Minh Khôi',
        soDienThoai: null,
        zalo: '0977666555',
        email: 'khoi@example.com',
      });
      expect(res.items[1].mienTruTrachNhiem).toBe(MIEN_TRU_TRACH_NHIEM_KET_NOI);
    });
  });

  describe('cancel & respond (IDOR 403, atomic updateMany, 48h expiry 409)', () => {
    it('cancel: IDOR trả 403, quá hạn trả 409, hợp lệ chạy lazy-expire ngoài tx + atomic updateMany', async () => {
      const prisma = createPrismaMock();
      const service = new DirectConnectionsService(
        prisma as unknown as PrismaService,
      );

      // IDOR
      prisma.loiMoiKetNoi.findUnique.mockResolvedValueOnce({
        id: 50,
        ma: 'KN00001',
        nguoiGuiTaiKhoanId: 999,
        trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
        hanPhanHoi: HAN_CON,
      });
      await expect(
        service.cancel(50, PHU_HUYNH_USER, BAY_GIO),
      ).rejects.toThrow(ForbiddenException);

      // Quá hạn (sau khi lazy-expire)
      prisma.loiMoiKetNoi.findUnique.mockResolvedValueOnce({
        id: 50,
        ma: 'KN00001',
        nguoiGuiTaiKhoanId: PHU_HUYNH_USER.id,
        trangThai: TrangThaiLoiMoiKetNoi.HET_HAN,
        hanPhanHoi: HAN_QUA,
      });
      await expect(
        service.cancel(50, PHU_HUYNH_USER, BAY_GIO),
      ).rejects.toThrow('Lời mời kết nối đã hết hạn sau 48 giờ');

      // Hợp lệ
      prisma.loiMoiKetNoi.findUnique.mockResolvedValueOnce({
        id: 50,
        ma: 'KN00001',
        nguoiGuiTaiKhoanId: PHU_HUYNH_USER.id,
        trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
        hanPhanHoi: HAN_CON,
      });
      prisma.loiMoiKetNoi.updateMany
        .mockResolvedValueOnce({ count: 0 }) // lazy-expire
        .mockResolvedValueOnce({ count: 1 }); // atomic cancel
      prisma.loiMoiKetNoi.findUniqueOrThrow.mockResolvedValueOnce(
        senderItemRow({ trangThai: TrangThaiLoiMoiKetNoi.DA_HUY }),
      );

      const res = await service.cancel(50, PHU_HUYNH_USER, BAY_GIO);
      expect(res.trangThai).toBe(TrangThaiLoiMoiKetNoi.DA_HUY);
      expect(prisma.loiMoiKetNoi.updateMany).toHaveBeenLastCalledWith({
        where: {
          id: 50,
          trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
          hanPhanHoi: { gt: BAY_GIO },
        },
        data: {
          trangThai: TrangThaiLoiMoiKetNoi.DA_HUY,
          thoiDiemPhanHoi: BAY_GIO,
        },
      });
    });

    it('respond: IDOR trả 403, atomic updateMany count=0 trả 409, DONG_Y mở khóa 2 chiều kèm miễn trừ', async () => {
      const prisma = createPrismaMock();
      const service = new DirectConnectionsService(
        prisma as unknown as PrismaService,
      );

      // IDOR
      prisma.loiMoiKetNoi.findUnique.mockResolvedValueOnce({
        id: 50,
        ma: 'KN00001',
        trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
        hanPhanHoi: HAN_CON,
        giaSu: { taiKhoanId: 999 },
      });
      await expect(
        service.respond(
          50,
          { hanhDong: HanhDongPhanHoiKetNoi.DONG_Y },
          GIA_SU_USER,
          BAY_GIO,
        ),
      ).rejects.toThrow(ForbiddenException);

      // Race condition: count = 0 -> 409
      prisma.loiMoiKetNoi.findUnique.mockResolvedValueOnce({
        id: 50,
        ma: 'KN00001',
        trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
        hanPhanHoi: HAN_CON,
        giaSu: { taiKhoanId: GIA_SU_USER.id },
      });
      prisma.loiMoiKetNoi.updateMany
        .mockResolvedValueOnce({ count: 0 }) // lazy-expire
        .mockResolvedValueOnce({ count: 0 }); // atomic updateMany lost race
      await expect(
        service.respond(
          50,
          { hanhDong: HanhDongPhanHoiKetNoi.DONG_Y },
          GIA_SU_USER,
          BAY_GIO,
        ),
      ).rejects.toThrow(ConflictException);

      // DONG_Y thành công
      prisma.loiMoiKetNoi.findUnique.mockResolvedValueOnce({
        id: 50,
        ma: 'KN00001',
        trangThai: TrangThaiLoiMoiKetNoi.DA_GUI,
        hanPhanHoi: HAN_CON,
        giaSu: { taiKhoanId: GIA_SU_USER.id },
      });
      prisma.loiMoiKetNoi.updateMany
        .mockResolvedValueOnce({ count: 0 }) // lazy-expire
        .mockResolvedValueOnce({ count: 1 }); // atomic respond
      prisma.loiMoiKetNoi.findUniqueOrThrow.mockResolvedValueOnce(
        tutorItemRow({
          trangThai: TrangThaiLoiMoiKetNoi.DONG_Y,
          thoiDiemPhanHoi: BAY_GIO,
          thoiDiemMoKhoa: BAY_GIO,
        }),
      );

      const res = await service.respond(
        50,
        { hanhDong: HanhDongPhanHoiKetNoi.DONG_Y },
        GIA_SU_USER,
        BAY_GIO,
      );
      expect(res.trangThai).toBe(TrangThaiLoiMoiKetNoi.DONG_Y);
      expect(res.lienHeNguoiGui).toEqual({
        loaiNguoiGui: LoaiNguoiGuiKetNoi.PHU_HUYNH,
        hoTen: 'Nguyễn Văn An',
        soDienThoai: '0901111222',
        zalo: '0901111222',
        email: 'an.nguyen@example.com',
      });
      expect(res.mienTruTrachNhiem).toBe(MIEN_TRU_TRACH_NHIEM_KET_NOI);
      expect(prisma.nhatKyThayDoi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            hanhDong: 'DONG_Y',
            loaiDoiTuong: 'LoiMoiKetNoi',
            maBanGhi: 'KN00001',
            giaTriMoi: 'DONG_Y',
          }),
        }),
      );
    });
  });
});
