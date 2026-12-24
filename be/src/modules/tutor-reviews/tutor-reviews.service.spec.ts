import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { hocVienCuaMinh } from '../../common/auth/ownership.service.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { TutorReviewsService } from './tutor-reviews.service.js';

const BAY_GIO = new Date('2026-12-24T03:00:00Z');
// kỳ được chấm = 2026-11

const USER_PH: AuthUser = { id: 10, vaiTro: VaiTro.PHU_HUYNH };

/** Tạo Prisma mock tối giản – chỉ những method dùng trong service. */
function taoMock() {
  return {
    diemDanh: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    danhGiaGiaSu: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    thamSoNghiepVu: {
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
    $executeRaw: vi.fn(),
  };
}

function taoService(prisma: ReturnType<typeof taoMock>) {
  return new TutorReviewsService(prisma as never);
}

/** Stub thamSoNghiepVu trả về hanSuaNgay = 7. */
function stubThamSo(prisma: ReturnType<typeof taoMock>) {
  prisma.thamSoNghiepVu.findMany.mockResolvedValue([
    { ma: 'danh_gia_han_sua_ngay', giaTri: 7 },
  ]);
}

/** Stub điểm danh hợp lệ: count trả về 1. */
function stubDiemDanhCoMat(prisma: ReturnType<typeof taoMock>) {
  prisma.diemDanh.count.mockResolvedValue(1);
}

const BAN_GHI_TAO = {
  id: 8,
  ma: 'DG00008',
  lopHocId: 7,
  giaSuId: 3,
  nguoiGuiTaiKhoanId: 10,
  kyThang: '2026-11',
  diemChuyenMon: 4,
  diemPhuongPhap: 4,
  diemDungGio: 5,
  diemThaiDo: 4,
  nhanXet: null,
  thoiDiemGui: BAY_GIO,
  phanHoi: null,
  thoiDiemPhanHoi: null,
  lopHoc: { ma: 'LP00007', monHoc: { ten: 'Toán' } },
  giaSu: { hoTen: 'Vũ Ngọc Hân' },
};

describe('TutorReviewsService.findPending', () => {
  it('AC-01: truy vấn điểm danh với đúng điều kiện', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    prisma.diemDanh.findMany.mockResolvedValue([] as never);
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([] as never);

    await service.findPending(USER_PH, BAY_GIO);

    const call = prisma.diemDanh.findMany.mock.calls[0]?.[0];
    expect(call?.where?.trangThai).toBe('CO_MAT');
    expect(call?.where?.ghiDanh?.hocVien).toEqual(hocVienCuaMinh(USER_PH.id));
    expect(call?.where?.buoiHoc?.trangThai).toBe('DA_DIEN_RA');
    expect(call?.where?.buoiHoc?.loai).toEqual({ in: ['THUONG', 'HOC_BU'] });
    // khoangKyThang('2026-11')
    expect(call?.where?.buoiHoc?.thoiGianBatDau?.gte).toBeDefined();
    expect(call?.where?.buoiHoc?.thoiGianBatDau?.lt).toBeDefined();
  });

  it('AC-01: hai buổi cùng lớp và gia sư → 1 dòng', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    const buoi = {
      lopHocId: 7,
      ghiDanh: { hocVien: { hoTen: 'Bảo An' } },
      buoiHoc: { giaSuThucDayId: 3, giaSuThucDay: { hoTen: 'Vũ Ngọc Hân' }, lopHoc: { ma: 'LP00007', monHoc: { ten: 'Toán' } } },
    };
    prisma.diemDanh.findMany.mockResolvedValue([buoi, buoi] as never); // 2 buổi cùng lớp+giaSu
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([] as never);

    const ket = await service.findPending(USER_PH, BAY_GIO);
    expect(ket.items).toHaveLength(1);
  });

  it('AC-01: hai con cùng lớp → 1 dòng có 2 tên học viên', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    prisma.diemDanh.findMany.mockResolvedValue([
      {
        lopHocId: 7,
        ghiDanh: { hocVien: { hoTen: 'Bảo An' } },
        buoiHoc: { giaSuThucDayId: 3, giaSuThucDay: { hoTen: 'Vũ Ngọc Hân' }, lopHoc: { ma: 'LP00007', monHoc: { ten: 'Toán' } } },
      },
      {
        lopHocId: 7,
        ghiDanh: { hocVien: { hoTen: 'Bảo Linh' } },
        buoiHoc: { giaSuThucDayId: 3, giaSuThucDay: { hoTen: 'Vũ Ngọc Hân' }, lopHoc: { ma: 'LP00007', monHoc: { ten: 'Toán' } } },
      },
    ] as never);
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([] as never);

    const ket = await service.findPending(USER_PH, BAY_GIO);
    expect(ket.items).toHaveLength(1);
    expect(ket.items[0].tenHocVien).toHaveLength(2);
    expect(ket.items[0].tenHocVien).toContain('Bảo An');
    expect(ket.items[0].tenHocVien).toContain('Bảo Linh');
  });

  it('AC-01: hai gia sư cùng lớp → 2 dòng', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    prisma.diemDanh.findMany.mockResolvedValue([
      {
        lopHocId: 7,
        ghiDanh: { hocVien: { hoTen: 'Bảo An' } },
        buoiHoc: { giaSuThucDayId: 3, giaSuThucDay: { hoTen: 'Giáo viên A' }, lopHoc: { ma: 'LP00007', monHoc: { ten: 'Toán' } } },
      },
      {
        lopHocId: 7,
        ghiDanh: { hocVien: { hoTen: 'Bảo An' } },
        buoiHoc: { giaSuThucDayId: 5, giaSuThucDay: { hoTen: 'Giáo viên B' }, lopHoc: { ma: 'LP00007', monHoc: { ten: 'Toán' } } },
      },
    ] as never);
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([] as never);

    const ket = await service.findPending(USER_PH, BAY_GIO);
    expect(ket.items).toHaveLength(2);
  });

  it('AC-01: lớp + gia sư đã chấm trong kỳ → không còn trong danh sách', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    prisma.diemDanh.findMany.mockResolvedValue([
      {
        lopHocId: 7,
        ghiDanh: { hocVien: { hoTen: 'Bảo An' } },
        buoiHoc: { giaSuThucDayId: 3, giaSuThucDay: { hoTen: 'Vũ Ngọc Hân' }, lopHoc: { ma: 'LP00007', monHoc: { ten: 'Toán' } } },
      },
    ] as never);
    // Đã có review cho lớp 7 + gia sư 3
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([
      { lopHocId: 7, giaSuId: 3 },
    ] as never);

    const ket = await service.findPending(USER_PH, BAY_GIO);
    expect(ket.items).toHaveLength(0);
  });

  it('trả kyThang đúng', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    prisma.diemDanh.findMany.mockResolvedValue([] as never);
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([] as never);

    const ket = await service.findPending(USER_PH, BAY_GIO);
    expect(ket.kyThang).toBe('2026-11');
  });
});

describe('TutorReviewsService.create', () => {
  const DTO_HOP_LE = {
    lopHocId: 7,
    giaSuId: 3,
    kyThang: '2026-11',
    diemChuyenMon: 4,
    diemPhuongPhap: 4,
    diemDungGio: 5,
    diemThaiDo: 4,
    nhanXet: undefined as string | undefined,
  };

  it('AC-02: gửi hợp lệ khi mã lớn nhất là DG00007 → tạo DG00008, hanSua = lúc gửi + 7 ngày', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    stubDiemDanhCoMat(prisma);
    prisma.danhGiaGiaSu.findFirst.mockResolvedValue({ ma: 'DG00007' });

    // $transaction gọi callback và trả về bản ghi
    prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        $executeRaw: vi.fn(),
        danhGiaGiaSu: {
          findFirst: vi.fn().mockResolvedValue({ ma: 'DG00007' }),
          create: vi.fn().mockResolvedValue(BAN_GHI_TAO),
        },
      };
      return cb(tx);
    });

    const ket = await service.create(USER_PH, DTO_HOP_LE, BAY_GIO);
    expect(ket.ma).toBe('DG00008');
    // hanSua = BAY_GIO + 7 ngày
    const hanSuaExpected = new Date(BAY_GIO.getTime() + 7 * 24 * 60 * 60 * 1000);
    expect(ket.hanSua).toBe(hanSuaExpected.toISOString());
  });

  it('AC-02: nhanXet toàn khoảng trắng → lưu null', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    stubDiemDanhCoMat(prisma);

    let nhanXetLuu: string | null | undefined;
    prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        $executeRaw: vi.fn(),
        danhGiaGiaSu: {
          findFirst: vi.fn().mockResolvedValue(null),
          create: vi.fn().mockImplementation((args: { data: { nhanXet?: string | null } }) => {
            nhanXetLuu = args.data.nhanXet;
            return Promise.resolve({ ...BAN_GHI_TAO, nhanXet: null });
          }),
        },
      };
      return cb(tx);
    });

    await service.create(USER_PH, { ...DTO_HOP_LE, nhanXet: '   ' }, BAY_GIO);
    expect(nhanXetLuu).toBeNull();
  });

  it('AC-03: bản ghi cùng khóa tồn tại trước → ConflictException, create gọi đúng một lần', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    stubDiemDanhCoMat(prisma);

    const p2002Composite = new Prisma.PrismaClientKnownRequestError('Unique constraint', {
      code: 'P2002',
      clientVersion: '6',
      meta: { target: ['nguoiGuiTaiKhoanId', 'lopHocId', 'giaSuId', 'kyThang'] },
    });
    const createMock = vi.fn().mockRejectedValue(p2002Composite);

    prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        $executeRaw: vi.fn(),
        danhGiaGiaSu: {
          findFirst: vi.fn().mockResolvedValue({ ma: 'DG00007' }),
          create: createMock,
        },
      };
      return cb(tx);
    });

    await expect(service.create(USER_PH, DTO_HOP_LE, BAY_GIO)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  it('AC-03: hai yêu cầu đồng thời → 1 thành công, 1 ConflictException', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    stubDiemDanhCoMat(prisma);

    const p2002Composite = new Prisma.PrismaClientKnownRequestError('Unique constraint', {
      code: 'P2002',
      clientVersion: '6',
      meta: { target: ['nguoiGuiTaiKhoanId', 'lopHocId', 'giaSuId', 'kyThang'] },
    });
    const createMock = vi.fn()
      .mockResolvedValueOnce(BAN_GHI_TAO)
      .mockRejectedValueOnce(p2002Composite);

    prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        $executeRaw: vi.fn(),
        danhGiaGiaSu: {
          findFirst: vi.fn().mockResolvedValue({ ma: 'DG00007' }),
          create: createMock,
        },
      };
      return cb(tx);
    });

    const results = await Promise.allSettled([
      service.create(USER_PH, DTO_HOP_LE, BAY_GIO),
      service.create(USER_PH, DTO_HOP_LE, BAY_GIO),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter(
      (r) => r.status === 'rejected' && r.reason instanceof ConflictException,
    );
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
  });

  it('AC-04: không có điểm danh hợp lệ → ForbiddenException', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    prisma.diemDanh.count.mockResolvedValue(0);

    await expect(service.create(USER_PH, DTO_HOP_LE, BAY_GIO)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it.each(['2026-10', '2026-12'])(
    'AC-04: kyThang %s khác kỳ hiện tại → BadRequestException',
    async (kyThang) => {
      const prisma = taoMock();
      const service = taoService(prisma);
      stubThamSo(prisma);

      await expect(
        service.create(USER_PH, { ...DTO_HOP_LE, kyThang }, BAY_GIO),
      ).rejects.toBeInstanceOf(BadRequestException);
    },
  );

  it('AC-04: gửi kỳ 2026-11 lúc 2026-12-31T17:00:00Z → BadRequestException (kỳ hiện tại đã là 2026-12)', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    // Lúc 2026-12-31T17:00Z = 2027-01-01 00:00 VN → tháng 1 → kỳ được chấm là 2026-12
    const bayGioMoi = new Date('2026-12-31T17:00:00Z');

    await expect(
      service.create(USER_PH, { ...DTO_HOP_LE, kyThang: '2026-11' }, bayGioMoi),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
