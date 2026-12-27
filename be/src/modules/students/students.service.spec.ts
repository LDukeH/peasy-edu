import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { GioiTinh } from '../../common/enums/gia-su.enum.js';
import { CapHoc } from '../../common/enums/mon-hoc.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { StudentsService } from './students.service.js';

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

const banGhiHv = {
  id: 1,
  ma: 'HV00001',
  hoTen: 'Nguyễn Minh An',
  ngaySinh: new Date('2012-08-15T00:00:00.000Z'),
  gioiTinh: GioiTinh.NAM,
  capHoc: CapHoc.THCS,
  khoiLop: '8',
  phuHuynhId: 1,
  quanHeVoiNguoiDaiDien: 'Con',
  truong: 'THCS Nguyễn Du',
  hocLuc: null,
  soDienThoai: null,
  email: null,
  diaChi: null,
  taiKhoanId: null,
  nguoiThanhToan: null,
};

const banGhiHvTuDaiDien = {
  ...banGhiHv,
  id: 2,
  ma: 'HV00002',
  ngaySinh: new Date('2004-05-10T00:00:00.000Z'),
  capHoc: CapHoc.DAI_HOC,
  khoiLop: 'Năm 2',
  phuHuynhId: null,
  quanHeVoiNguoiDaiDien: 'Bản thân',
  soDienThoai: '0911222333',
  taiKhoanId: 20,
  nguoiThanhToan: { id: 201 },
};

describe('StudentsService', () => {
  const tx = {
    hocVien: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    nhatKyThayDoi: {
      create: vi.fn(),
      createMany: vi.fn(),
    },
    taiKhoan: {
      update: vi.fn(),
    },
  };
  const prisma = {
    $transaction: vi.fn(),
    phuHuynh: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
    taiKhoan: {
      findFirst: vi.fn(),
    },
    hocVien: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
    },
  };
  const service = new StudentsService(prisma as never);

  beforeEach(() => {
    vi.resetAllMocks();
    prisma.$transaction.mockImplementation((arg: unknown) =>
      typeof arg === 'function' ? arg(tx) : Promise.all(arg as Promise<unknown>[]),
    );
    tx.hocVien.findFirst.mockResolvedValue(null);
  });

  describe('create', () => {
    it('PHU_HUYNH thiếu phuHuynhId, không có hồ sơ PH, hoặc phuHuynhId khác của mình → 403', async () => {
      prisma.phuHuynh.findUnique.mockResolvedValue({
        id: 1,
        dongYXuLyDuLieu: true,
      });

      await expect(
        service.create(
          {
            hoTen: 'Nguyễn Minh An',
            ngaySinh: '2012-08-15',
            capHoc: CapHoc.THCS,
            khoiLop: '8',
            quanHeVoiNguoiDaiDien: 'Con',
          },
          phuHuynhUser,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);

      await expect(
        service.create(
          {
            hoTen: 'Nguyễn Minh An',
            ngaySinh: '2012-08-15',
            capHoc: CapHoc.THCS,
            khoiLop: '8',
            quanHeVoiNguoiDaiDien: 'Con',
            phuHuynhId: 999,
          },
          phuHuynhUser,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);

      prisma.phuHuynh.findUnique.mockResolvedValue(null);
      await expect(
        service.create(
          {
            hoTen: 'Nguyễn Minh An',
            ngaySinh: '2012-08-15',
            capHoc: CapHoc.THCS,
            khoiLop: '8',
            quanHeVoiNguoiDaiDien: 'Con',
            phuHuynhId: 1,
          },
          phuHuynhUser,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('DIEU_PHOI tạo HV với phuHuynhId không tồn tại → 404', async () => {
      prisma.phuHuynh.findUnique.mockResolvedValue(null);

      await expect(
        service.create(
          {
            hoTen: 'Nguyễn Minh An',
            ngaySinh: '2012-08-15',
            capHoc: CapHoc.THCS,
            khoiLop: '8',
            quanHeVoiNguoiDaiDien: 'Con',
            phuHuynhId: 999,
          },
          dieuPhoiUser,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('DIEU_PHOI tạo HV tự đại diện >= 18 tuổi: sinh HVxxxxx, tạo kèm NguoiThanhToan và ghi nhật ký', async () => {
      tx.hocVien.create.mockResolvedValue(banGhiHvTuDaiDien);

      const ketQua = await service.create(
        {
          hoTen: 'Nguyễn Minh An',
          ngaySinh: '2004-05-10',
          capHoc: CapHoc.DAI_HOC,
          khoiLop: 'Năm 2',
          quanHeVoiNguoiDaiDien: ' bản thân ',
          soDienThoai: '0911222333',
        },
        dieuPhoiUser,
      );

      expect(tx.hocVien.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ma: 'HV00001',
            phuHuynhId: null,
            quanHeVoiNguoiDaiDien: 'Bản thân',
            nguoiThanhToan: { create: {} },
          }),
        }),
      );
      expect(tx.nhatKyThayDoi.create).toHaveBeenCalled();
      expect(ketQua.nguoiThanhToanId).toBe(201);
      expect(ketQua.ngaySinh).toBe('2004-05-10');
    });
  });

  describe('findAll', () => {
    it('PHU_HUYNH gửi phuHuynhId người khác vẫn bị ép điều kiện hocVienCuaMinh và sắp id desc', async () => {
      prisma.hocVien.findMany.mockResolvedValue([banGhiHv]);
      prisma.hocVien.count.mockResolvedValue(1);

      const ketQua = await service.findAll(
        { phuHuynhId: 999, page: 1, pageSize: 20 },
        phuHuynhUser,
      );

      expect(prisma.hocVien.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            AND: [
              { OR: [{ taiKhoanId: 10 }, { phuHuynh: { taiKhoanId: 10 } }] },
              { phuHuynhId: 999 },
            ],
          },
          orderBy: [{ id: 'desc' }],
        }),
      );
      expect(ketQua.total).toBe(1);
    });
  });

  describe('update', () => {
    it('HV tự đại diện có taiKhoanId gửi soDienThoai: null → 400', async () => {
      prisma.hocVien.findUnique.mockResolvedValue(banGhiHvTuDaiDien);

      await expect(
        service.update(2, { soDienThoai: null }, dieuPhoiUser),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('đổi soDienThoai HV tự đại diện đồng bộ TaiKhoan.tenDangNhap trong cùng transaction và ghi nhật ký', async () => {
      prisma.hocVien.findUnique.mockResolvedValue(banGhiHvTuDaiDien);
      prisma.taiKhoan.findFirst.mockResolvedValue(null);
      prisma.phuHuynh.findFirst.mockResolvedValue(null);
      tx.hocVien.update.mockResolvedValue({
        ...banGhiHvTuDaiDien,
        soDienThoai: '0977666555',
      });

      const ketQua = await service.update(
        2,
        { soDienThoai: '0977666555' },
        dieuPhoiUser,
      );

      expect(ketQua.soDienThoai).toBe('0977666555');
      expect(prisma.taiKhoan.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { tenDangNhap: '0977666555', id: { not: 20 } },
        }),
      );
      expect(tx.taiKhoan.update).toHaveBeenCalledWith({
        where: { id: 20 },
        data: { tenDangNhap: '0977666555' },
      });
      expect(tx.nhatKyThayDoi.createMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.arrayContaining([
            expect.objectContaining({
              loaiDoiTuong: 'HocVien',
              maBanGhi: 'HV00002',
              truong: 'soDienThoai',
            }),
          ]),
        }),
      );
    });

    it('HV tự đại diện đổi sang SĐT đã là tên đăng nhập khác hoặc SĐT phụ huynh → 409, không cập nhật', async () => {
      prisma.hocVien.findUnique.mockResolvedValue(banGhiHvTuDaiDien);
      prisma.taiKhoan.findFirst.mockResolvedValue({ id: 99 });
      prisma.phuHuynh.findFirst.mockResolvedValue(null);

      await expect(
        service.update(2, { soDienThoai: '0977666555' }, dieuPhoiUser),
      ).rejects.toBeInstanceOf(ConflictException);

      prisma.taiKhoan.findFirst.mockResolvedValue(null);
      prisma.phuHuynh.findFirst.mockResolvedValue({ id: 5 });
      await expect(
        service.update(2, { soDienThoai: '0977666555' }, dieuPhoiUser),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(tx.taiKhoan.update).not.toHaveBeenCalled();
      expect(tx.hocVien.update).not.toHaveBeenCalled();
    });

    it('race trùng tenDangNhap (P2002) khi đồng bộ SĐT → 409', async () => {
      prisma.hocVien.findUnique.mockResolvedValue(banGhiHvTuDaiDien);
      prisma.taiKhoan.findFirst.mockResolvedValue(null);
      prisma.phuHuynh.findFirst.mockResolvedValue(null);
      tx.taiKhoan.update.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: 'test',
          meta: { target: ['tenDangNhap'] },
        }),
      );

      await expect(
        service.update(2, { soDienThoai: '0977666555' }, dieuPhoiUser),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('HV do PH đại diện (không có tài khoản) đổi soDienThoai chỉ sửa HocVien, không đụng TaiKhoan', async () => {
      prisma.hocVien.findUnique.mockResolvedValue(banGhiHv);
      tx.hocVien.update.mockResolvedValue({
        ...banGhiHv,
        soDienThoai: '0977666555',
      });

      await service.update(1, { soDienThoai: '0977666555' }, phuHuynhUser);

      expect(prisma.taiKhoan.findFirst).not.toHaveBeenCalled();
      expect(tx.taiKhoan.update).not.toHaveBeenCalled();
      expect(tx.hocVien.update).toHaveBeenCalled();
    });

    it('body rỗng → trả 200 và không ghi nhật ký', async () => {
      prisma.hocVien.findUnique.mockResolvedValue(banGhiHv);

      const ketQua = await service.update(1, {}, phuHuynhUser);

      expect(ketQua.ma).toBe('HV00001');
      expect(tx.hocVien.update).not.toHaveBeenCalled();
      expect(tx.nhatKyThayDoi.createMany).not.toHaveBeenCalled();
    });

    it('chặn lách TT 29: đổi capHoc sang TIEU_HOC khi HV đang có yêu cầu mở môn ngoài NANG_KHIEU_KY_NANG → 400', async () => {
      prisma.hocVien.findUnique.mockResolvedValue(banGhiHv);
      (tx as Record<string, unknown>).yeuCau = { count: vi.fn().mockResolvedValue(1) };

      await expect(
        service.update(1, { capHoc: CapHoc.TIEU_HOC }, dieuPhoiUser),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(tx.hocVien.update).not.toHaveBeenCalled();
    });
  });
});
