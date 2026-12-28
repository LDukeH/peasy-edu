import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { ParentsService } from './parents.service.js';

const dieuPhoiUser: AuthUser = {
  id: 2,
  tenDangNhap: 'dieuphoi01',
  vaiTro: VaiTro.DIEU_PHOI,
};
const phuHuynhUser: AuthUser = {
  id: 10,
  tenDangNhap: '0901234567',
  vaiTro: VaiTro.PHU_HUYNH,
};

const banGhiPh = {
  id: 1,
  ma: 'PH00001',
  hoTen: 'Nguyễn Văn An',
  soDienThoai: '0901234567',
  email: 'an@example.com',
  zalo: '0901234567',
  diaChi: 'Quận 1, TP.HCM',
  kenhTiepNhan: 'Zalo',
  ghiChu: 'Ghi chú nội bộ bí mật',
  dongYXuLyDuLieu: true,
  thoiDiemGhiNhanDongY: new Date('2026-11-29T03:00:00.000Z'),
  ngayTao: new Date('2026-11-29T03:00:00.000Z'),
  nguoiTaoId: 5,
  taiKhoanId: 10,
  nguoiThanhToan: { id: 101 },
};

const loiPrisma = (code: string, target?: string[]) =>
  new Prisma.PrismaClientKnownRequestError('lỗi', {
    code,
    clientVersion: 'test',
    meta: { target },
  });

describe('ParentsService', () => {
  const tx = {
    phuHuynh: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    taiKhoan: {
      update: vi.fn(),
    },
    nhatKyThayDoi: {
      create: vi.fn(),
      createMany: vi.fn(),
    },
    yeuCau: {
      count: vi.fn(),
    },
  };
  const prisma = {
    $transaction: vi.fn(),
    nhanVien: { findUnique: vi.fn() },
    phuHuynh: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
    taiKhoan: { findFirst: vi.fn() },
    yeuCau: { count: vi.fn() },
  };
  const service = new ParentsService(prisma as never);

  beforeEach(() => {
    vi.resetAllMocks();
    prisma.$transaction.mockImplementation((arg: unknown) =>
      typeof arg === 'function' ? arg(tx) : Promise.all(arg as Promise<unknown>[]),
    );
    prisma.nhanVien.findUnique.mockResolvedValue({
      id: 5,
      trangThai: 'HOAT_DONG',
    });
    prisma.phuHuynh.findFirst.mockResolvedValue(null);
    prisma.taiKhoan.findFirst.mockResolvedValue(null);
    prisma.yeuCau.count.mockResolvedValue(0);
    tx.yeuCau.count.mockResolvedValue(0);
    tx.phuHuynh.findFirst.mockResolvedValue(null);
  });

  describe('create', () => {
    const dto = {
      hoTen: 'Nguyễn Văn An',
      soDienThoai: '0901234567',
      dongYXuLyDuLieu: true,
      email: 'An@Example.com',
      diaChi: 'Quận 1, TP.HCM',
      kenhTiepNhan: 'Zalo',
      ghiChu: 'Nội bộ',
    };

    it('sinh PHxxxxx, tạo kèm NguoiThanhToan, ghi nhật ký và không lộ ghiChu', async () => {
      tx.phuHuynh.create.mockResolvedValue(banGhiPh);

      const ketQua = await service.create(dto, dieuPhoiUser);

      expect(tx.phuHuynh.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ma: 'PH00001',
            soDienThoai: '0901234567',
            email: 'an@example.com',
            dongYXuLyDuLieu: true,
            nguoiTaoId: 5,
            nguoiThanhToan: { create: {} },
          }),
        }),
      );
      expect(tx.nhatKyThayDoi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            taiKhoanId: dieuPhoiUser.id,
            loaiDoiTuong: 'PhuHuynh',
            maBanGhi: 'PH00001',
            hanhDong: 'TAO_MOI',
          }),
        }),
      );
      expect(ketQua.ma).toBe('PH00001');
      expect(ketQua.nguoiThanhToanId).toBe(101);
      expect(ketQua).not.toHaveProperty('ghiChu');
    });

    it('tài khoản DIEU_PHOI không có hồ sơ NhanVien hoạt động → 403', async () => {
      prisma.nhanVien.findUnique.mockResolvedValue(null);

      await expect(service.create(dto, dieuPhoiUser)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });

    it('trùng SĐT trên PhuHuynh hoặc TaiKhoan.tenDangNhap → 409', async () => {
      prisma.phuHuynh.findFirst.mockResolvedValue({ id: 9 });
      await expect(service.create(dto, dieuPhoiUser)).rejects.toBeInstanceOf(
        ConflictException,
      );

      prisma.phuHuynh.findFirst.mockResolvedValue(null);
      prisma.taiKhoan.findFirst.mockResolvedValue({ id: 99 });
      await expect(service.create(dto, dieuPhoiUser)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('race condition P2002 trên soDienThoai ngoài pre-check → 409', async () => {
      tx.phuHuynh.create.mockRejectedValue(loiPrisma('P2002', ['soDienThoai']));

      await expect(service.create(dto, dieuPhoiUser)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });

  describe('findAll / findMe / findOne', () => {
    it('findAll phân trang, tìm kiếm insensitive và sắp ngayTao desc, id desc', async () => {
      prisma.phuHuynh.findMany.mockResolvedValue([banGhiPh]);
      prisma.phuHuynh.count.mockResolvedValue(1);

      const ketQua = await service.findAll({ q: 'an', page: 1, pageSize: 20 });

      expect(prisma.phuHuynh.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ ngayTao: 'desc' }, { id: 'desc' }],
          skip: 0,
          take: 20,
        }),
      );
      expect(ketQua.items[0]).not.toHaveProperty('ghiChu');
      expect(ketQua.total).toBe(1);
    });

    it('findMe không có hồ sơ PH (HV tự đại diện) → 404', async () => {
      prisma.phuHuynh.findUnique.mockResolvedValue(null);

      await expect(service.findMe(phuHuynhUser)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('findOne không tìm thấy → 404', async () => {
      prisma.phuHuynh.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('đổi SĐT thì đồng bộ TaiKhoan.tenDangNhap trong cùng transaction và ghi nhật ký', async () => {
      prisma.phuHuynh.findUnique.mockResolvedValue(banGhiPh);
      tx.phuHuynh.update.mockResolvedValue({
        ...banGhiPh,
        soDienThoai: '0988888888',
      });

      const ketQua = await service.update(
        1,
        { soDienThoai: '0988888888' },
        phuHuynhUser,
      );

      expect(tx.taiKhoan.update).toHaveBeenCalledWith({
        where: { id: 10 },
        data: { tenDangNhap: '0988888888' },
      });
      expect(tx.nhatKyThayDoi.createMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.arrayContaining([
            expect.objectContaining({
              truong: 'soDienThoai',
              giaTriCu: '0901234567',
              giaTriMoi: '0988888888',
            }),
          ]),
        }),
      );
      expect(ketQua.soDienThoai).toBe('0988888888');
    });

    it('đổi SĐT gặp P2002 race condition trên tenDangNhap → 409', async () => {
      prisma.phuHuynh.findUnique.mockResolvedValue(banGhiPh);
      tx.taiKhoan.update.mockRejectedValue(loiPrisma('P2002', ['tenDangNhap']));

      await expect(
        service.update(1, { soDienThoai: '0988888888' }, phuHuynhUser),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('xóa địa chỉ (null) khi còn yêu cầu TAI_NHA đang mở (kiểm tra trong transaction) → 400; hết yêu cầu mở → 200', async () => {
      prisma.phuHuynh.findUnique.mockResolvedValue(banGhiPh);
      tx.yeuCau.count.mockResolvedValue(1);

      await expect(
        service.update(1, { diaChi: null }, phuHuynhUser),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(tx.phuHuynh.update).not.toHaveBeenCalled();

      tx.yeuCau.count.mockResolvedValue(0);
      tx.phuHuynh.update.mockResolvedValue({ ...banGhiPh, diaChi: null });
      const ketQua = await service.update(1, { diaChi: null }, phuHuynhUser);
      expect(ketQua.diaChi).toBeNull();
    });

    it('body rỗng hoặc không đổi giá trị → trả 200 và không ghi nhật ký', async () => {
      prisma.phuHuynh.findUnique.mockResolvedValue(banGhiPh);

      const ketQua = await service.update(1, {}, dieuPhoiUser);

      expect(ketQua.ma).toBe('PH00001');
      expect(tx.phuHuynh.update).not.toHaveBeenCalled();
      expect(tx.nhatKyThayDoi.createMany).not.toHaveBeenCalled();
    });
  });
});
