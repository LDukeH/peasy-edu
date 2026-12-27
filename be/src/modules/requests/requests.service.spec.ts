import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { CapHoc, NhomMon } from '../../common/enums/mon-hoc.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import {
  HinhThucHoc,
  LoaiDangKyYeuCau,
  TrangThaiCapNhatYeuCau,
  TrangThaiYeuCau,
} from '../../common/enums/yeu-cau.enum.js';
import type { CreateRequestDto } from './dto/create-request.dto.js';
import type { SubmitRequestDto } from './dto/submit-request.dto.js';
import { RequestsService } from './requests.service.js';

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
const quanLyUser: AuthUser = {
  id: 3,
  tenDangNhap: 'quanly01',
  vaiTro: VaiTro.QUAN_LY,
};

const monToan = {
  id: 1,
  dangSuDung: true,
  nhom: NhomMon.VAN_HOA,
  capHocApDung: [CapHoc.THCS, CapHoc.THPT],
};
const monPiano = {
  id: 5,
  dangSuDung: true,
  nhom: NhomMon.NANG_KHIEU_KY_NANG,
  capHocApDung: [CapHoc.TIEU_HOC, CapHoc.THCS],
};

const nhuCauHopLe = {
  monHocId: 1,
  capHoc: CapHoc.THCS,
  khoiLop: '8',
  mucTieu: 'Củng cố kiến thức',
  hinhThuc: HinhThucHoc.TAI_NHA,
  diaChi: 'Quận 1, TP.HCM',
  soBuoiMoiTuan: 2,
  thoiLuongPhut: 90,
  khungGioMongMuon: [{ thu: 2, gioBatDau: '18:00', gioKetThuc: '19:30' }],
};

const banGhiYc = {
  id: 1,
  ma: 'YC00001',
  nguoiThanhToanId: 101,
  monHocId: 1,
  nhanVienPhuTrachId: 5,
  ngayTiepNhan: new Date('2026-11-29T03:00:00.000Z'),
  kenhTiepNhan: 'WEBSITE',
  capHoc: CapHoc.THCS,
  khoiLop: '8',
  mucTieu: 'Củng cố kiến thức',
  hinhThuc: HinhThucHoc.TAI_NHA,
  diaChi: 'Quận 1, TP.HCM',
  soBuoiMoiTuan: 2,
  thoiLuongPhut: 90,
  khungGioMongMuon: [{ thu: 2, gioBatDau: '18:00', gioKetThuc: '19:30' }],
  hocLucHienTai: null,
  tieuChiGiaSu: null,
  nganSachMoiBuoi: 200000,
  ngayMuonBatDau: null,
  trangThai: TrangThaiYeuCau.MOI,
  lyDoHuy: null,
  hocVien: [{ hocVienId: 11, hocVien: { capHoc: CapHoc.THCS } }],
};

const loiPrisma = (code: string, target?: string[]) =>
  new Prisma.PrismaClientKnownRequestError('lỗi', {
    code,
    clientVersion: 'test',
    meta: { target },
  });

describe('RequestsService', () => {
  const tx = {
    taiKhoan: { create: vi.fn() },
    phuHuynh: { findFirst: vi.fn(), create: vi.fn() },
    hocVien: { findFirst: vi.fn(), create: vi.fn() },
    yeuCau: {
      findFirst: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
    nhatKyThayDoi: { create: vi.fn(), createMany: vi.fn() },
  };
  const prisma = {
    $transaction: vi.fn(),
    monHoc: { findUnique: vi.fn() },
    nhanVien: { findFirst: vi.fn(), findUnique: vi.fn() },
    taiKhoan: { findFirst: vi.fn() },
    phuHuynh: { findFirst: vi.fn() },
    nguoiThanhToan: { findFirst: vi.fn(), findUnique: vi.fn() },
    hocVien: { findMany: vi.fn() },
    yeuCau: { findMany: vi.fn(), findUnique: vi.fn(), count: vi.fn() },
  };
  const service = new RequestsService(prisma as never);

  beforeEach(() => {
    vi.resetAllMocks();
    prisma.$transaction.mockImplementation((arg: unknown) =>
      typeof arg === 'function'
        ? arg(tx)
        : Promise.all(arg as Promise<unknown>[]),
    );
    prisma.monHoc.findUnique.mockResolvedValue(monToan);
    prisma.nhanVien.findFirst.mockResolvedValue({ id: 5 });
    prisma.nhanVien.findUnique.mockResolvedValue({
      id: 5,
      trangThai: 'HOAT_DONG',
      taiKhoan: { trangThai: 'HOAT_DONG', vaiTro: { ma: VaiTro.DIEU_PHOI } },
    });
    prisma.taiKhoan.findFirst.mockResolvedValue(null);
    prisma.phuHuynh.findFirst.mockResolvedValue(null);
    tx.phuHuynh.findFirst.mockResolvedValue(null);
    tx.hocVien.findFirst.mockResolvedValue(null);
    tx.yeuCau.findFirst.mockResolvedValue(null);
  });

  describe('submit (công khai)', () => {
    const submitPhuHuynh = {
      dangKy: {
        loaiDangKy: LoaiDangKyYeuCau.PHU_HUYNH,
        matKhau: 'MatKhau@123',
        phuHuynh: {
          hoTen: 'Nguyễn Văn An',
          soDienThoai: '0901234567',
          dongYXuLyDuLieu: true,
        },
        hocVien: [
          {
            hoTen: 'Nguyễn Minh An',
            ngaySinh: '2012-08-15',
            capHoc: CapHoc.THCS,
            khoiLop: '8',
            quanHeVoiNguoiDaiDien: 'Con',
          },
          {
            hoTen: 'Nguyễn Minh Bình',
            ngaySinh: '2013-09-20',
            capHoc: CapHoc.THCS,
            khoiLop: '7',
            quanHeVoiNguoiDaiDien: 'Con',
          },
        ],
      },
      nhuCau: nhuCauHopLe,
    } as unknown as SubmitRequestDto;

    const submitBanThan = {
      dangKy: {
        loaiDangKy: LoaiDangKyYeuCau.BAN_THAN,
        matKhau: 'MatKhau@123',
        dongYXuLyDuLieu: true,
        banThan: {
          hoTen: 'Trần Văn Nam',
          ngaySinh: '2004-05-10',
          capHoc: CapHoc.THPT,
          khoiLop: '12',
          soDienThoai: '0911222333',
        },
      },
      nhuCau: { ...nhuCauHopLe, capHoc: CapHoc.THPT, khoiLop: '12' },
    } as unknown as SubmitRequestDto;

    it('nhánh PHU_HUYNH: tạo nguyên tử TaiKhoan, PH00001, 2 HV liên tiếp (HV00001-HV00002), YC00001 và nhật ký', async () => {
      tx.taiKhoan.create.mockResolvedValue({ id: 50 });
      tx.phuHuynh.create.mockResolvedValue({
        id: 1,
        ma: 'PH00001',
        nguoiThanhToan: { id: 101 },
      });
      tx.hocVien.create
        .mockResolvedValueOnce({ id: 11, ma: 'HV00001' })
        .mockResolvedValueOnce({ id: 12, ma: 'HV00002' });
      tx.yeuCau.create.mockResolvedValue(banGhiYc);

      const ketQua = await service.submit(submitPhuHuynh);

      expect(tx.hocVien.create).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          data: expect.objectContaining({ ma: 'HV00001', phuHuynhId: 1 }),
        }),
      );
      expect(tx.hocVien.create).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          data: expect.objectContaining({ ma: 'HV00002', phuHuynhId: 1 }),
        }),
      );
      expect(tx.yeuCau.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ma: 'YC00001',
            kenhTiepNhan: 'WEBSITE',
            nhanVienPhuTrachId: null,
            trangThai: TrangThaiYeuCau.MOI,
          }),
        }),
      );
      expect(ketQua).toEqual({
        ma: 'YC00001',
        trangThai: TrangThaiYeuCau.MOI,
        ngayTiepNhan: banGhiYc.ngayTiepNhan,
        tenDangNhap: '0901234567',
        loaiDangKy: LoaiDangKyYeuCau.PHU_HUYNH,
      });
    }, 10_000);

    it('nhánh BAN_THAN: đủ 18 tuổi tạo HV tự đại diện + ghi nhật ký DONG_Y_XU_LY_DU_LIEU; dưới 18 tuổi → 400', async () => {
      tx.taiKhoan.create.mockResolvedValue({ id: 60 });
      tx.hocVien.create.mockResolvedValue({
        id: 21,
        ma: 'HV00001',
        nguoiThanhToan: { id: 201 },
      });
      tx.yeuCau.create.mockResolvedValue(banGhiYc);

      const ketQua = await service.submit(submitBanThan);

      expect(tx.hocVien.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            phuHuynhId: null,
            quanHeVoiNguoiDaiDien: 'Bản thân',
            nguoiThanhToan: { create: {} },
          }),
        }),
      );
      expect(tx.nhatKyThayDoi.createMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.arrayContaining([
            expect.objectContaining({
              hanhDong: 'DONG_Y_XU_LY_DU_LIEU',
              loaiDoiTuong: 'HocVien',
              maBanGhi: 'HV00001',
            }),
          ]),
        }),
      );
      expect(ketQua.loaiDangKy).toBe(LoaiDangKyYeuCau.BAN_THAN);

      const duoi18 = {
        ...submitBanThan,
        dangKy: {
          ...submitBanThan.dangKy,
          banThan: {
            ...(submitBanThan.dangKy as { banThan: Record<string, unknown> })
              .banThan,
            ngaySinh: '2015-01-01',
          },
        },
      } as unknown as SubmitRequestDto;
      await expect(service.submit(duoi18)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    }, 10_000);

    it('monHocId không tồn tại → 400 (đúng Swagger submit); HV TIEU_HOC chọn môn VAN_HOA → 400', async () => {
      prisma.monHoc.findUnique.mockResolvedValue(null);
      await expect(service.submit(submitPhuHuynh)).rejects.toBeInstanceOf(
        BadRequestException,
      );

      prisma.monHoc.findUnique.mockResolvedValue(monToan);
      const lachTT29 = {
        ...submitPhuHuynh,
        dangKy: {
          ...submitPhuHuynh.dangKy,
          hocVien: [
            {
              hoTen: 'Bé An',
              ngaySinh: '2017-05-01',
              capHoc: CapHoc.TIEU_HOC,
              khoiLop: '4',
              quanHeVoiNguoiDaiDien: 'Con',
            },
          ],
        },
      } as unknown as SubmitRequestDto;
      await expect(service.submit(lachTT29)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('trùng SĐT hoặc P2002 race condition → 409; không có NV DIEU_PHOI hoạt động → 409', async () => {
      prisma.taiKhoan.findFirst.mockResolvedValue({ id: 99 });
      await expect(service.submit(submitPhuHuynh)).rejects.toBeInstanceOf(
        ConflictException,
      );

      prisma.taiKhoan.findFirst.mockResolvedValue(null);
      tx.taiKhoan.create.mockRejectedValue(loiPrisma('P2002', ['tenDangNhap']));
      await expect(service.submit(submitPhuHuynh)).rejects.toBeInstanceOf(
        ConflictException,
      );
    }, 10_000);
  });

  describe('create (riêng tư)', () => {
    const dtoCreate: CreateRequestDto = {
      nguoiThanhToanId: 101,
      hocVienIds: [11],
      nhuCau: nhuCauHopLe,
      kenhTiepNhan: 'Zalo',
    };

    it('PHU_HUYNH gửi kenhTiepNhan/nhanVienPhuTrachId hoặc ID không thuộc mình → 403 (chống dò ID)', async () => {
      await expect(
        service.create(dtoCreate, phuHuynhUser),
      ).rejects.toBeInstanceOf(ForbiddenException);

      prisma.nguoiThanhToan.findFirst.mockResolvedValue(null);
      await expect(
        service.create(
          { nguoiThanhToanId: 101, hocVienIds: [11], nhuCau: nhuCauHopLe },
          phuHuynhUser,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);

      prisma.nguoiThanhToan.findFirst.mockResolvedValue({
        id: 101,
        phuHuynhId: 1,
        hocVienId: null,
        phuHuynh: { dongYXuLyDuLieu: true },
      });
      prisma.hocVien.findMany.mockResolvedValue([]);
      await expect(
        service.create(
          { nguoiThanhToanId: 101, hocVienIds: [999], nhuCau: nhuCauHopLe },
          phuHuynhUser,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('DIEU_PHOI thiếu kenhTiepNhan → 400; nguoiThanhToan không tồn tại → 404; payer XOR hỏng → 500', async () => {
      await expect(
        service.create(
          { nguoiThanhToanId: 101, hocVienIds: [11], nhuCau: nhuCauHopLe },
          dieuPhoiUser,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      prisma.nguoiThanhToan.findUnique.mockResolvedValue(null);
      await expect(
        service.create(dtoCreate, dieuPhoiUser),
      ).rejects.toBeInstanceOf(NotFoundException);

      prisma.nguoiThanhToan.findUnique.mockResolvedValue({
        id: 101,
        phuHuynhId: null,
        hocVienId: null,
        phuHuynh: null,
      });
      prisma.hocVien.findMany.mockResolvedValue([
        { id: 11, phuHuynhId: 1, capHoc: CapHoc.THCS },
      ]);
      await expect(
        service.create(dtoCreate, dieuPhoiUser),
      ).rejects.toBeInstanceOf(InternalServerErrorException);
    });

    it('DIEU_PHOI tạo thành công YC00001 kèm YeuCauHocVien và NhatKyThayDoi', async () => {
      prisma.nguoiThanhToan.findUnique.mockResolvedValue({
        id: 101,
        phuHuynhId: 1,
        hocVienId: null,
        phuHuynh: { dongYXuLyDuLieu: true },
      });
      prisma.hocVien.findMany.mockResolvedValue([
        { id: 11, phuHuynhId: 1, capHoc: CapHoc.THCS },
      ]);
      tx.yeuCau.create.mockResolvedValue(banGhiYc);

      const ketQua = await service.create(dtoCreate, dieuPhoiUser);

      expect(ketQua.ma).toBe('YC00001');
      expect(ketQua.hocVienIds).toEqual([11]);
      expect(tx.nhatKyThayDoi.create).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('PHU_HUYNH luôn bị ép điều kiện nguoiThanhToanCuaMinh và sắp ngayTiepNhan desc, id desc', async () => {
      prisma.yeuCau.findMany.mockResolvedValue([banGhiYc]);
      prisma.yeuCau.count.mockResolvedValue(1);

      const ketQua = await service.findAll(
        { nguoiThanhToanId: 999, page: 1, pageSize: 20 },
        phuHuynhUser,
      );

      expect(prisma.yeuCau.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            AND: expect.arrayContaining([
              expect.objectContaining({ nguoiThanhToan: expect.any(Object) }),
              { nguoiThanhToanId: 999 },
            ]),
          }),
          orderBy: [{ ngayTiepNhan: 'desc' }, { id: 'desc' }],
        }),
      );
      expect(ketQua.total).toBe(1);
    });

    it('lọc chuaPhanCong=true thêm điều kiện nhanVienPhuTrachId: null, false thì không', async () => {
      prisma.yeuCau.findMany.mockResolvedValue([]);
      prisma.yeuCau.count.mockResolvedValue(0);

      await service.findAll(
        { chuaPhanCong: true, page: 1, pageSize: 20 },
        dieuPhoiUser,
      );
      expect(prisma.yeuCau.findMany).toHaveBeenLastCalledWith(
        expect.objectContaining({
          where: { AND: [{ nhanVienPhuTrachId: null }] },
        }),
      );

      await service.findAll(
        { chuaPhanCong: false, page: 1, pageSize: 20 },
        dieuPhoiUser,
      );
      expect(prisma.yeuCau.findMany).toHaveBeenLastCalledWith(
        expect.objectContaining({
          where: {},
        }),
      );
    });

    it('gửi cùng lúc nhanVienPhuTrachId và chuaPhanCong=true → 400', async () => {
      await expect(
        service.findAll(
          { nhanVienPhuTrachId: 5, chuaPhanCong: true, page: 1, pageSize: 20 },
          dieuPhoiUser,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('QUAN_LY không được sửa yêu cầu', async () => {
      await expect(
        service.update(1, { nhuCau: { mucTieu: 'Mới' } }, quanLyUser),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.yeuCau.findUnique).not.toHaveBeenCalled();
    });

    it('trạng thái không thuộc 3 trạng thái đầu → 409', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue({
        ...banGhiYc,
        trangThai: TrangThaiYeuCau.DA_DE_XUAT,
      });

      await expect(
        service.update(1, { nhuCau: { mucTieu: 'Mới' } }, dieuPhoiUser),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('điều phối viên có thể tự nhận yêu cầu chưa có người phụ trách', async () => {
      const chuaPhanCong = { ...banGhiYc, nhanVienPhuTrachId: null };
      prisma.yeuCau.findUnique.mockResolvedValue(chuaPhanCong);
      tx.yeuCau.updateMany.mockResolvedValue({ count: 1 });
      tx.yeuCau.findUniqueOrThrow.mockResolvedValue({
        ...banGhiYc,
        nhanVienPhuTrachId: 5,
      });
      tx.yeuCau.findUniqueOrThrow.mockResolvedValue({
        ...chuaPhanCong,
        nhanVienPhuTrachId: 5,
      });

      await service.update(1, { nhanVienPhuTrachId: 5 }, dieuPhoiUser);

      expect(tx.yeuCau.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: 1,
            nhanVienPhuTrachId: null,
          }),
          data: expect.objectContaining({ nhanVienPhuTrachId: 5 }),
        }),
      );
    });

    it('không cho điều phối viên nhận yêu cầu chưa phân công cho người khác', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue({
        ...banGhiYc,
        nhanVienPhuTrachId: null,
      });

      await expect(
        service.update(1, { nhanVienPhuTrachId: 6 }, dieuPhoiUser),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(tx.yeuCau.updateMany).not.toHaveBeenCalled();
    });

    it('chỉ chủ sở hữu hiện tại được bàn giao và phải ghi lý do vào nhật ký', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue(banGhiYc);
      prisma.nhanVien.findUnique.mockResolvedValue({
        id: 6,
        trangThai: 'HOAT_DONG',
        taiKhoan: {
          trangThai: 'HOAT_DONG',
          vaiTro: { ma: VaiTro.DIEU_PHOI },
        },
      });
      tx.yeuCau.updateMany.mockResolvedValue({ count: 1 });
      tx.yeuCau.findUniqueOrThrow.mockResolvedValue({
        ...banGhiYc,
        nhanVienPhuTrachId: 5,
      });
      tx.yeuCau.findUniqueOrThrow.mockResolvedValue({
        ...banGhiYc,
        nhanVienPhuTrachId: 6,
      });

      await service.update(
        1,
        { nhanVienPhuTrachId: 6, lyDo: '  Bàn giao ca trực  ' },
        dieuPhoiUser,
      );

      expect(tx.yeuCau.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            nhanVienPhuTrachId: 5,
          }),
          data: expect.objectContaining({ nhanVienPhuTrachId: 6 }),
        }),
      );
      const auditRows = tx.nhatKyThayDoi.createMany.mock.calls[0]?.[0].data;
      expect(auditRows).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            truong: 'nhanVienPhuTrachId',
            lyDo: 'Bàn giao ca trực',
          }),
        ]),
      );
    });

    it('không cho điều phối viên khác bàn giao yêu cầu đang có chủ sở hữu', async () => {
      prisma.yeuCau.findUnique
        .mockResolvedValueOnce({
          ...banGhiYc,
          nhanVienPhuTrachId: 7,
        })
        .mockResolvedValueOnce({
          ...banGhiYc,
          nhanVienPhuTrachId: 5,
        });

      await expect(
        service.update(
          1,
          { nhanVienPhuTrachId: 6, lyDo: 'Bàn giao ca trực' },
          dieuPhoiUser,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(tx.yeuCau.updateMany).not.toHaveBeenCalled();
      expect(tx.nhatKyThayDoi.createMany).not.toHaveBeenCalled();
    });

    it('cho phép điều phối viên nhận yêu cầu khi người phụ trách cũ không còn là DIEU_PHOI hoạt động', async () => {
      prisma.yeuCau.findUnique
        .mockResolvedValueOnce({
          ...banGhiYc,
          nhanVienPhuTrachId: 7,
        })
        .mockResolvedValueOnce({
          ...banGhiYc,
          nhanVienPhuTrachId: 5,
        });
      prisma.nhanVien.findUnique
        .mockResolvedValueOnce({
          id: 7,
          trangThai: 'KHOA',
          taiKhoan: {
            trangThai: 'KHOA',
            vaiTro: { ma: VaiTro.DIEU_PHOI },
          },
        })
        .mockResolvedValueOnce({
          id: 5,
          trangThai: 'HOAT_DONG',
          taiKhoan: {
            trangThai: 'HOAT_DONG',
            vaiTro: { ma: VaiTro.DIEU_PHOI },
          },
        });
      tx.yeuCau.updateMany.mockResolvedValue({ count: 1 });
      tx.yeuCau.findUniqueOrThrow.mockResolvedValue({
        ...banGhiYc,
        nhanVienPhuTrachId: 5,
      });

      const res = await service.update(
        1,
        { nhanVienPhuTrachId: 5, lyDo: 'NV cũ đã nghỉ, tiếp nhận xử lý' },
        dieuPhoiUser,
      );

      expect(res.nhanVienPhuTrachId).toBe(5);
      expect(tx.nhatKyThayDoi.createMany).toHaveBeenCalledTimes(1);
    });

    it('yêu cầu lý do không rỗng khi bàn giao yêu cầu đang có người phụ trách', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue(banGhiYc);

      await expect(
        service.update(1, { nhanVienPhuTrachId: 6 }, dieuPhoiUser),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(tx.yeuCau.updateMany).not.toHaveBeenCalled();
    });

    it('chặn gửi lyDo khi tự nhận yêu cầu chưa có người phụ trách → 400', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue({
        ...banGhiYc,
        nhanVienPhuTrachId: null,
      });

      await expect(
        service.update(
          1,
          { nhanVienPhuTrachId: 5, lyDo: 'Tự nhận xử lý' },
          dieuPhoiUser,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(tx.yeuCau.updateMany).not.toHaveBeenCalled();
    });

    it('gửi lại đúng request bàn giao đã thành công trả 200 idempotent, không ghi DB/nhật ký', async () => {
      const daBanGiao = { ...banGhiYc, nhanVienPhuTrachId: 6 };
      prisma.yeuCau.findUnique.mockResolvedValue(daBanGiao);

      const res = await service.update(
        1,
        { nhanVienPhuTrachId: 6, lyDo: 'Bàn giao ca trực' },
        dieuPhoiUser,
      );

      expect(res.nhanVienPhuTrachId).toBe(6);
      expect(tx.yeuCau.updateMany).not.toHaveBeenCalled();
      expect(tx.nhatKyThayDoi.createMany).not.toHaveBeenCalled();
    });

    it('chặn DIEU_PHOI không phụ trách sửa nhuCau → 403', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue({
        ...banGhiYc,
        nhanVienPhuTrachId: 7,
      });
      await expect(
        service.update(1, { nhuCau: { mucTieu: 'Ôn thi' } }, dieuPhoiUser),
      ).rejects.toBeInstanceOf(ForbiddenException);

      prisma.yeuCau.findUnique.mockResolvedValue({
        ...banGhiYc,
        nhanVienPhuTrachId: null,
      });
      await expect(
        service.update(1, { nhuCau: { mucTieu: 'Ôn thi' } }, dieuPhoiUser),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(tx.yeuCau.updateMany).not.toHaveBeenCalled();
    });

    it('kiểm tra TT 29 trên danh sách học viên của yêu cầu khi đổi môn', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue({
        ...banGhiYc,
        monHocId: 5,
        hocVien: [{ hocVienId: 11, hocVien: { capHoc: CapHoc.TIEU_HOC } }],
      });
      prisma.monHoc.findUnique.mockResolvedValue(monToan);

      await expect(
        service.update(
          1,
          { nhuCau: { monHocId: 1, capHoc: CapHoc.THCS } },
          dieuPhoiUser,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('đổi sang ONLINE không gửi diaChi vẫn giữ diaChi cũ; updateMany count = 0 (race condition) → 409 và không ghi log', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue(banGhiYc);
      prisma.monHoc.findUnique.mockResolvedValue(monPiano);
      tx.yeuCau.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.update(
          1,
          { nhuCau: { hinhThuc: HinhThucHoc.ONLINE } },
          dieuPhoiUser,
        ),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.nhatKyThayDoi.createMany).not.toHaveBeenCalled();

      tx.yeuCau.updateMany.mockResolvedValue({ count: 1 });
      tx.yeuCau.findUniqueOrThrow.mockResolvedValue({
        ...banGhiYc,
        nhanVienPhuTrachId: 5,
      });
      tx.yeuCau.findUniqueOrThrow.mockResolvedValue({
        ...banGhiYc,
        hinhThuc: HinhThucHoc.ONLINE,
      });
      const ketQua = await service.update(
        1,
        { nhuCau: { hinhThuc: HinhThucHoc.ONLINE } },
        dieuPhoiUser,
      );
      expect(ketQua.diaChi).toBe('Quận 1, TP.HCM');
      expect(tx.nhatKyThayDoi.createMany).toHaveBeenCalled();
    });

    it('chống race cross-field: đổi ONLINE → TAI_NHA (dùng diaChi cũ) khóa thêm điều kiện diaChi trong updateMany', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue({
        ...banGhiYc,
        hinhThuc: HinhThucHoc.ONLINE,
        diaChi: 'Quận 1, TP.HCM',
      });
      tx.yeuCau.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.update(
          1,
          { nhuCau: { hinhThuc: HinhThucHoc.TAI_NHA } },
          dieuPhoiUser,
        ),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.yeuCau.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: 1,
            diaChi: 'Quận 1, TP.HCM',
          }),
        }),
      );
    });

    it('chống race cross-field môn – cấp học: khóa monHocId + capHoc hiện tại; count = 0 → 409 thông báo tải lại', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue(banGhiYc);
      tx.yeuCau.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.update(1, { nhuCau: { khoiLop: '9' } }, dieuPhoiUser),
      ).rejects.toThrow(
        'Dữ liệu hoặc trạng thái yêu cầu vừa thay đổi, vui lòng tải lại và thử lại',
      );
      expect(tx.yeuCau.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: 1,
            monHocId: banGhiYc.monHocId,
            capHoc: banGhiYc.capHoc,
            hinhThuc: banGhiYc.hinhThuc,
            diaChi: banGhiYc.diaChi,
          }),
        }),
      );
      expect(tx.nhatKyThayDoi.createMany).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('PHU_HUYNH chuyển tiến sang DA_TU_VAN → 403', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue(banGhiYc);

      await expect(
        service.updateStatus(
          1,
          { trangThai: TrangThaiCapNhatYeuCau.DA_TU_VAN },
          phuHuynhUser,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('updateMany count = 0 (race condition) → 409 và không ghi NhatKyThayDoi', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue(banGhiYc);
      tx.yeuCau.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.updateStatus(
          1,
          { trangThai: TrangThaiCapNhatYeuCau.DA_TU_VAN },
          dieuPhoiUser,
        ),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.nhatKyThayDoi.create).not.toHaveBeenCalled();
    });

    it('chuyển trạng thái sang HUY kèm lyDoHuy ghi đúng NhatKyThayDoi', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue(banGhiYc);
      tx.yeuCau.updateMany.mockResolvedValue({ count: 1 });
      tx.yeuCau.findUniqueOrThrow.mockResolvedValue({
        ...banGhiYc,
        nhanVienPhuTrachId: 5,
      });
      tx.yeuCau.findUniqueOrThrow.mockResolvedValue({
        ...banGhiYc,
        trangThai: TrangThaiYeuCau.HUY,
        lyDoHuy: 'Gia đình thay đổi lịch',
      });

      const ketQua = await service.updateStatus(
        1,
        {
          trangThai: TrangThaiCapNhatYeuCau.HUY,
          lyDoHuy: '  Gia đình thay đổi lịch  ',
        },
        phuHuynhUser,
      );

      expect(ketQua.trangThai).toBe(TrangThaiYeuCau.HUY);
      expect(tx.nhatKyThayDoi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            taiKhoanId: phuHuynhUser.id,
            hanhDong: 'HUY_YEU_CAU',
            loaiDoiTuong: 'YeuCau',
            maBanGhi: 'YC00001',
            truong: 'trangThai',
            giaTriCu: TrangThaiYeuCau.MOI,
            giaTriMoi: TrangThaiCapNhatYeuCau.HUY,
            lyDo: 'Gia đình thay đổi lịch',
          }),
        }),
      );
    });

    it('DIEU_PHOI đổi trạng thái yêu cầu chưa có người phụ trách → tự gán kèm khóa race và ghi nhật ký', async () => {
      const chuaPhanCong = { ...banGhiYc, nhanVienPhuTrachId: null };
      prisma.yeuCau.findUnique.mockResolvedValue(chuaPhanCong);
      tx.yeuCau.updateMany.mockResolvedValue({ count: 1 });
      tx.yeuCau.findUniqueOrThrow.mockResolvedValue({
        ...chuaPhanCong,
        trangThai: TrangThaiYeuCau.DA_TU_VAN,
        nhanVienPhuTrachId: 5,
      });

      const ketQua = await service.updateStatus(
        1,
        { trangThai: TrangThaiCapNhatYeuCau.DA_TU_VAN },
        dieuPhoiUser,
      );

      expect(ketQua.trangThai).toBe(TrangThaiYeuCau.DA_TU_VAN);
      expect(ketQua.nhanVienPhuTrachId).toBe(5);
      expect(tx.yeuCau.updateMany).toHaveBeenCalledWith({
        where: {
          id: 1,
          trangThai: TrangThaiYeuCau.MOI,
          nhanVienPhuTrachId: null,
        },
        data: {
          trangThai: TrangThaiCapNhatYeuCau.DA_TU_VAN,
          nhanVienPhuTrachId: 5,
        },
      });
      expect(tx.nhatKyThayDoi.create).toHaveBeenCalledTimes(2);
      expect(tx.nhatKyThayDoi.create).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          data: expect.objectContaining({
            taiKhoanId: dieuPhoiUser.id,
            truong: 'nhanVienPhuTrachId',
            giaTriCu: undefined,
            giaTriMoi: 5,
            lyDo: null,
          }),
        }),
      );
    });

    it('DIEU_PHOI đổi trạng thái yêu cầu chưa phân công gặp race condition → 409 và không ghi nhật ký', async () => {
      prisma.yeuCau.findUnique.mockResolvedValue({
        ...banGhiYc,
        nhanVienPhuTrachId: null,
      });
      tx.yeuCau.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.updateStatus(
          1,
          { trangThai: TrangThaiCapNhatYeuCau.DA_TU_VAN },
          dieuPhoiUser,
        ),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.nhatKyThayDoi.create).not.toHaveBeenCalled();
    });

    it('hủy yêu cầu ở trạng thái DANG_HOC_THU tự đóng/hủy lớp HOC_THU đang mở đồng bộ', async () => {
      const dangHocThu = {
        ...banGhiYc,
        trangThai: TrangThaiYeuCau.DANG_HOC_THU,
      };
      prisma.yeuCau.findUnique.mockResolvedValue(dangHocThu);
      tx.yeuCau.updateMany.mockResolvedValue({ count: 1 });
      const lopHocTx = {
        findMany: vi.fn().mockResolvedValue([{ id: 12, ma: 'LP00012' }]),
        update: vi.fn().mockResolvedValue({ id: 12 }),
      };
      const buoiHocTx = {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      };
      const ghiDanhTx = {
        findMany: vi
          .fn()
          .mockResolvedValue([
            { id: 31, hieuLucTuNgay: new Date('2025-01-01T00:00:00.000Z') },
          ]),
        update: vi.fn().mockResolvedValue({ id: 31 }),
      };
      const phanCongTx = {
        findMany: vi
          .fn()
          .mockResolvedValue([
            { id: 21, hieuLucTuNgay: new Date('2025-01-01T00:00:00.000Z') },
          ]),
        update: vi.fn().mockResolvedValue({ id: 21 }),
      };
      Object.assign(tx, {
        lopHoc: lopHocTx,
        buoiHoc: buoiHocTx,
        ghiDanh: ghiDanhTx,
        phanCong: phanCongTx,
      });
      tx.yeuCau.findUniqueOrThrow.mockResolvedValue({
        ...dangHocThu,
        trangThai: TrangThaiYeuCau.HUY,
        lyDoHuy: 'Phụ huynh đổi ý',
      });

      const ketQua = await service.updateStatus(
        1,
        {
          trangThai: TrangThaiCapNhatYeuCau.HUY,
          lyDoHuy: '  Phụ huynh đổi ý  ',
        },
        phuHuynhUser,
      );

      expect(ketQua.trangThai).toBe(TrangThaiYeuCau.HUY);
      expect(lopHocTx.update).toHaveBeenCalledWith({
        where: { id: 12 },
        data: { trangThai: 'HUY', lyDoTamDungHoacHuy: 'Phụ huynh đổi ý' },
      });
      expect(buoiHocTx.updateMany).toHaveBeenCalledWith({
        where: {
          lopHocId: 12,
          trangThai: { in: ['CHUA_DIEN_RA', 'CHO_XAC_NHAN'] },
        },
        data: { trangThai: 'HUY' },
      });
      expect(ghiDanhTx.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 31 },
          data: expect.objectContaining({ trangThai: 'DA_ROI' }),
        }),
      );
      expect(phanCongTx.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 21 },
          data: expect.objectContaining({ lyDoKetThuc: 'Phụ huynh đổi ý' }),
        }),
      );
      expect(tx.nhatKyThayDoi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            hanhDong: 'HUY_LOP_HOC',
            loaiDoiTuong: 'LopHoc',
            maBanGhi: 'LP00012',
            giaTriCu: 'HOC_THU',
            giaTriMoi: 'HUY',
            lyDo: 'Phụ huynh đổi ý',
          }),
        }),
      );
    });
  });
});
