import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { hocVienCuaMinh } from '../../common/auth/ownership.service.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { TutorReviewsService } from './tutor-reviews.service.js';

// Dùng chung: BAY_GIO tính theo hướng dẫn plan → kỳ 2026-11, 3 kỳ gần nhất = ['2026-11','2026-10','2026-09']

const BAY_GIO = new Date('2026-12-24T03:00:00Z');
// kỳ được chấm = 2026-11

const USER_PH: AuthUser = { id: 10, vaiTro: VaiTro.PHU_HUYNH };

/** Tạo Prisma mock tối giản – chỉ những method dùng trong service. */
function taoMock() {
  return {
    giaSu: {
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    diemDanh: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    danhGiaGiaSu: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
      updateMany: vi.fn(),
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
    // khoangKyThang('2026-11'): 2026-11-01 00:00 VN = 2026-10-31T17:00Z (tu), 2026-12-01 00:00 VN = 2026-11-30T17:00Z (den)
    expect(call?.where?.buoiHoc?.thoiGianBatDau?.gte).toEqual(new Date('2026-10-31T17:00:00.000Z'));
    expect(call?.where?.buoiHoc?.thoiGianBatDau?.lt).toEqual(new Date('2026-11-30T17:00:00.000Z'));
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

    // Hoist createMock để kiểm tra args
    const createMock = vi.fn().mockResolvedValue(BAN_GHI_TAO);
    // $transaction gọi callback và trả về bản ghi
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

    const ket = await service.create(USER_PH, DTO_HOP_LE, BAY_GIO);
    expect(ket.ma).toBe('DG00008');
    // hanSua = BAY_GIO + 7 ngày
    const hanSuaExpected = new Date(BAY_GIO.getTime() + 7 * 24 * 60 * 60 * 1000);
    expect(ket.hanSua).toBe(hanSuaExpected.toISOString());
    // F1a: kiểm tra args truyền vào create
    const createArgs = createMock.mock.calls[0]?.[0];
    expect(createArgs?.data?.ma).toBe('DG00008');
    expect(createArgs?.data?.nguoiGuiTaiKhoanId).toBe(USER_PH.id);
    expect(createArgs?.data?.thoiDiemGui).toBe(BAY_GIO);
    // F1b: kiểm tra toàn bộ where truyền vào diemDanh.count
    const countCall = prisma.diemDanh.count.mock.calls[0]?.[0];
    expect(countCall?.where?.trangThai).toBe('CO_MAT');
    expect(countCall?.where?.ghiDanh?.hocVien).toEqual(hocVienCuaMinh(USER_PH.id));
    expect(countCall?.where?.buoiHoc?.trangThai).toBe('DA_DIEN_RA');
    expect(countCall?.where?.buoiHoc?.loai).toEqual({ in: ['THUONG', 'HOC_BU'] });
    expect(countCall?.where?.buoiHoc?.thoiGianBatDau?.gte).toEqual(new Date('2026-10-31T17:00:00.000Z'));
    expect(countCall?.where?.buoiHoc?.thoiGianBatDau?.lt).toEqual(new Date('2026-11-30T17:00:00.000Z'));
    expect(countCall?.where?.buoiHoc?.giaSuThucDayId).toBe(DTO_HOP_LE.giaSuId);
    expect(countCall?.where?.lopHocId).toBe(DTO_HOP_LE.lopHocId);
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

// ---------------------------------------------------------------------------
// T3: findMine & update
// ---------------------------------------------------------------------------

const BAN_GHI_CU = {
  ...BAN_GHI_TAO,
  diemChuyenMon: 4,
  diemPhuongPhap: 4,
  diemDungGio: 5,
  diemThaiDo: 4,
  nhanXet: 'Nhận xét cũ',
  phanHoi: null as string | null,
  thoiDiemPhanHoi: null as Date | null,
};

const HAN_SUA = new Date(BAY_GIO.getTime() + 7 * 24 * 60 * 60 * 1000);

/** Tạo tx mock dùng cho update tests. */
function taoTxMock(banGhi: typeof BAN_GHI_CU | null = BAN_GHI_CU) {
  return {
    $executeRaw: vi.fn(),
    danhGiaGiaSu: {
      findFirst: vi.fn().mockResolvedValue(banGhi),
      update: vi.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({ ...banGhi, ...data }),
      ),
    },
    nhatKyThayDoi: { createMany: vi.fn() },
  };
}

describe('TutorReviewsService.findMine', () => {
  it('AC-05: lọc nguoiGuiTaiKhoanId = user.id, mới gửi trước, có phân trang', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    prisma.danhGiaGiaSu.count.mockResolvedValue(3);
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([BAN_GHI_TAO]);

    const ket = await service.findMine(USER_PH, { page: 2, pageSize: 10 });

    const goiFindMany = prisma.danhGiaGiaSu.findMany.mock.calls[0]?.[0];
    expect(goiFindMany?.where?.nguoiGuiTaiKhoanId).toBe(USER_PH.id);
    expect(goiFindMany?.orderBy).toEqual([{ thoiDiemGui: 'desc' }, { id: 'desc' }]);
    expect(goiFindMany?.skip).toBe(10); // (2-1)*10
    expect(goiFindMany?.take).toBe(10);

    const goiCount = prisma.danhGiaGiaSu.count.mock.calls[0]?.[0];
    expect(goiCount?.where?.nguoiGuiTaiKhoanId).toBe(USER_PH.id);

    expect(ket.total).toBe(3);
    expect(ket.page).toBe(2);
    expect(ket.pageSize).toBe(10);
    expect(ket.items).toHaveLength(1);
  });
});

describe('TutorReviewsService.update', () => {
  const DTO_DOI_DIEM: Parameters<TutorReviewsService['update']>[2] = {
    diemChuyenMon: 5,
    diemPhuongPhap: 4,
    diemDungGio: 5,
    diemThaiDo: 4,
    nhanXet: 'Nhận xét mới',
  };

  it('AC-05: sửa đúng lúc (thoiDiemGui + 7 ngày) → cập nhật được', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    const tx = taoTxMock();
    prisma.$transaction.mockImplementation(async (cb: (t: typeof tx) => Promise<unknown>) => cb(tx));

    const ket = await service.update(USER_PH, BAN_GHI_CU.id, DTO_DOI_DIEM, HAN_SUA);
    expect(ket.id).toBe(BAN_GHI_CU.id);
    expect(tx.danhGiaGiaSu.update).toHaveBeenCalledOnce();
  });

  it('AC-05: sửa trễ 1 ms → ConflictException', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    const tx = taoTxMock();
    prisma.$transaction.mockImplementation(async (cb: (t: typeof tx) => Promise<unknown>) => cb(tx));

    await expect(
      service.update(USER_PH, BAN_GHI_CU.id, DTO_DOI_DIEM, new Date(HAN_SUA.getTime() + 1)),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(tx.danhGiaGiaSu.update).not.toHaveBeenCalled();
  });

  it('AC-05: đổi một điểm và nhận xét → nhật ký có đúng 2 dòng, đủ giaTriCu, giaTriMoi, maBanGhi = ma', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    const tx = taoTxMock();
    prisma.$transaction.mockImplementation(async (cb: (t: typeof tx) => Promise<unknown>) => cb(tx));

    await service.update(USER_PH, BAN_GHI_CU.id, DTO_DOI_DIEM, BAY_GIO);

    const goiCreateMany = tx.nhatKyThayDoi.createMany.mock.calls[0]?.[0];
    expect(goiCreateMany?.data).toHaveLength(2); // diemChuyenMon + nhanXet
    const mucDiem = goiCreateMany?.data.find((d: { truong: string }) => d.truong === 'diemChuyenMon');
    expect(mucDiem?.giaTriCu).toBe(4);
    expect(mucDiem?.giaTriMoi).toBe(5);
    expect(mucDiem?.maBanGhi).toBe(BAN_GHI_CU.ma);
    const mucNhanXet = goiCreateMany?.data.find((d: { truong: string }) => d.truong === 'nhanXet');
    expect(mucNhanXet?.giaTriCu).toBe('Nhận xét cũ');
    expect(mucNhanXet?.giaTriMoi).toBe('Nhận xét mới');
  });

  it('AC-05: không đổi gì → không ghi nhật ký', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    const tx = taoTxMock();
    prisma.$transaction.mockImplementation(async (cb: (t: typeof tx) => Promise<unknown>) => cb(tx));

    const dtoGiongNhau: Parameters<TutorReviewsService['update']>[2] = {
      diemChuyenMon: BAN_GHI_CU.diemChuyenMon,
      diemPhuongPhap: BAN_GHI_CU.diemPhuongPhap,
      diemDungGio: BAN_GHI_CU.diemDungGio,
      diemThaiDo: BAN_GHI_CU.diemThaiDo,
      nhanXet: BAN_GHI_CU.nhanXet,
    };

    await service.update(USER_PH, BAN_GHI_CU.id, dtoGiongNhau, BAY_GIO);
    expect(tx.nhatKyThayDoi.createMany).not.toHaveBeenCalled();
    expect(tx.danhGiaGiaSu.update).not.toHaveBeenCalled();
  });

  it('AC-05: bỏ trống nhanXet khi đang có → cập nhật null, nhật ký ghi giá trị cũ', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    const tx = taoTxMock();
    prisma.$transaction.mockImplementation(async (cb: (t: typeof tx) => Promise<unknown>) => cb(tx));

    const dtoBoNhanXet: Parameters<TutorReviewsService['update']>[2] = {
      diemChuyenMon: BAN_GHI_CU.diemChuyenMon,
      diemPhuongPhap: BAN_GHI_CU.diemPhuongPhap,
      diemDungGio: BAN_GHI_CU.diemDungGio,
      diemThaiDo: BAN_GHI_CU.diemThaiDo,
      // nhanXet bị bỏ → undefined → null
    };

    await service.update(USER_PH, BAN_GHI_CU.id, dtoBoNhanXet, BAY_GIO);

    const updateCall = tx.danhGiaGiaSu.update.mock.calls[0]?.[0];
    expect(updateCall?.data?.nhanXet).toBeNull();

    const mucNhanXet = tx.nhatKyThayDoi.createMany.mock.calls[0]?.[0]?.data
      .find((d: { truong: string }) => d.truong === 'nhanXet');
    expect(mucNhanXet?.giaTriCu).toBe('Nhận xét cũ');
    // taoBanGhiNhatKy chuyển null → undefined cho cột JSON nullable của Prisma
    expect(mucNhanXet?.giaTriMoi).toBeUndefined();
  });

  it('AC-05: người khác sửa → ForbiddenException, không cập nhật', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    const banGhiCuaNguoiKhac = { ...BAN_GHI_CU, nguoiGuiTaiKhoanId: 999 };
    const tx = taoTxMock(banGhiCuaNguoiKhac as typeof BAN_GHI_CU);
    prisma.$transaction.mockImplementation(async (cb: (t: typeof tx) => Promise<unknown>) => cb(tx));

    await expect(
      service.update(USER_PH, BAN_GHI_CU.id, DTO_DOI_DIEM, BAY_GIO),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(tx.danhGiaGiaSu.update).not.toHaveBeenCalled();
  });

  it('AC-05: id không có → NotFoundException, không cập nhật', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    const tx = taoTxMock(null);
    prisma.$transaction.mockImplementation(async (cb: (t: typeof tx) => Promise<unknown>) => cb(tx));

    await expect(
      service.update(USER_PH, 9999, DTO_DOI_DIEM, BAY_GIO),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(tx.danhGiaGiaSu.update).not.toHaveBeenCalled();
  });

  it('AC-05: đánh giá đã có phản hồi, còn hạn → sửa được, phanHoi giữ nguyên', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    const banGhiCoPhanHoi = { ...BAN_GHI_CU, phanHoi: 'Cảm ơn phụ huynh' };
    const tx = taoTxMock(banGhiCoPhanHoi as typeof BAN_GHI_CU);
    prisma.$transaction.mockImplementation(async (cb: (t: typeof tx) => Promise<unknown>) => cb(tx));

    const ket = await service.update(USER_PH, BAN_GHI_CU.id, DTO_DOI_DIEM, BAY_GIO);
    expect(ket.phanHoi).toBe('Cảm ơn phụ huynh');
    // phanHoi không bị ghi vào update call
    const updateData = tx.danhGiaGiaSu.update.mock.calls[0]?.[0]?.data;
    expect(updateData?.phanHoi).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// T4: findReceived & respond
// ---------------------------------------------------------------------------

const USER_GS: AuthUser = { id: 20, vaiTro: VaiTro.GIA_SU };
const GIA_SU_ID = 3;

/** Stub hồ sơ gia sư hợp lệ: giaSu.findUnique trả về { id: GIA_SU_ID }. */
function stubGiaSuCoHoSo(prisma: ReturnType<typeof taoMock>) {
  prisma.giaSu.findUnique.mockResolvedValue({ id: GIA_SU_ID });
}

const BAN_GHI_CO_PHAN_HOI = {
  ...BAN_GHI_TAO,
  phanHoi: 'Cảm ơn phụ huynh đã đánh giá',
  thoiDiemPhanHoi: new Date('2026-12-25T08:00:00Z'),
};

describe('TutorReviewsService.findReceived', () => {
  it('AC-06: lọc theo giaSuId tra từ tài khoản, không dùng id do client cung cấp', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    stubGiaSuCoHoSo(prisma);
    prisma.danhGiaGiaSu.count.mockResolvedValue(0);
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([]);

    await service.findReceived(USER_GS, {});

    // giaSu.findUnique phải được gọi với taiKhoanId = user.id
    expect(prisma.giaSu.findUnique).toHaveBeenCalledWith({
      where: { taiKhoanId: USER_GS.id },
      select: { id: true },
    });

    const goiFindMany = prisma.danhGiaGiaSu.findMany.mock.calls[0]?.[0];
    expect(goiFindMany?.where?.giaSuId).toBe(GIA_SU_ID);
    // nguoiGuiTaiKhoanId không được có trong where
    expect(goiFindMany?.where?.nguoiGuiTaiKhoanId).toBeUndefined();
  });

  it('AC-06: tài khoản chưa có hồ sơ gia sư → NotFoundException', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    prisma.giaSu.findUnique.mockResolvedValue(null);

    await expect(service.findReceived(USER_GS, {})).rejects.toBeInstanceOf(NotFoundException);
  });

  it('AC-06: kết quả trả cho gia sư không có khóa nguoiGuiTaiKhoanId', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    stubGiaSuCoHoSo(prisma);
    prisma.danhGiaGiaSu.count.mockResolvedValue(1);
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([BAN_GHI_TAO]);

    const ket = await service.findReceived(USER_GS, {});
    expect(ket.items).toHaveLength(1);
    expect(Object.keys(ket.items[0])).not.toContain('nguoiGuiTaiKhoanId');
    expect(Object.keys(ket.items[0])).not.toContain('nguoiGui');
  });
});

describe('TutorReviewsService.respond', () => {
  const DTO_PHAN_HOI = { phanHoi: 'Cảm ơn phụ huynh đã đánh giá' };

  it('AC-07: phản hồi lần đầu → updateMany với { id, giaSuId, phanHoi: null }, lưu thoiDiemPhanHoi', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    stubGiaSuCoHoSo(prisma);
    // findFirst gọi 2 lần: lần 1 kiểm tra tồn tại, lần 2 lấy bản ghi đã cập nhật
    prisma.danhGiaGiaSu.findFirst
      .mockResolvedValueOnce({ id: BAN_GHI_TAO.id, giaSuId: GIA_SU_ID })
      .mockResolvedValueOnce(BAN_GHI_CO_PHAN_HOI);
    prisma.danhGiaGiaSu.updateMany.mockResolvedValue({ count: 1 });

    await service.respond(USER_GS, BAN_GHI_TAO.id, DTO_PHAN_HOI, BAY_GIO);

    const updateManyCall = prisma.danhGiaGiaSu.updateMany.mock.calls[0]?.[0];
    expect(updateManyCall?.where?.id).toBe(BAN_GHI_TAO.id);
    expect(updateManyCall?.where?.giaSuId).toBe(GIA_SU_ID);
    expect(updateManyCall?.where?.phanHoi).toBeNull();
    expect(updateManyCall?.data?.thoiDiemPhanHoi).toEqual(BAY_GIO);
  });

  it('AC-07: kết quả trả về có phanHoi và thoiDiemPhanHoi đã lưu, không có nguoiGuiTaiKhoanId và nguoiGui', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    stubGiaSuCoHoSo(prisma);
    prisma.danhGiaGiaSu.findFirst
      .mockResolvedValueOnce({ id: BAN_GHI_TAO.id, giaSuId: GIA_SU_ID })
      .mockResolvedValueOnce(BAN_GHI_CO_PHAN_HOI);
    prisma.danhGiaGiaSu.updateMany.mockResolvedValue({ count: 1 });

    const ket = await service.respond(USER_GS, BAN_GHI_TAO.id, DTO_PHAN_HOI, BAY_GIO);
    expect(ket.phanHoi).toBe(BAN_GHI_CO_PHAN_HOI.phanHoi);
    expect(ket.thoiDiemPhanHoi).toBe(BAN_GHI_CO_PHAN_HOI.thoiDiemPhanHoi.toISOString());
    expect(Object.keys(ket)).not.toContain('nguoiGuiTaiKhoanId');
    expect(Object.keys(ket)).not.toContain('nguoiGui');
  });

  it('AC-07: updateMany trả count = 0 → ConflictException', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    stubGiaSuCoHoSo(prisma);
    prisma.danhGiaGiaSu.findFirst.mockResolvedValueOnce({ id: BAN_GHI_TAO.id, giaSuId: GIA_SU_ID });
    prisma.danhGiaGiaSu.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.respond(USER_GS, BAN_GHI_TAO.id, DTO_PHAN_HOI, BAY_GIO),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('AC-06: tài khoản chưa có hồ sơ gia sư → NotFoundException', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    prisma.giaSu.findUnique.mockResolvedValue(null);

    await expect(
      service.respond(USER_GS, BAN_GHI_TAO.id, DTO_PHAN_HOI, BAY_GIO),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('AC-06: id đánh giá không có → NotFoundException', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    stubGiaSuCoHoSo(prisma);
    prisma.danhGiaGiaSu.findFirst.mockResolvedValueOnce(null);

    await expect(
      service.respond(USER_GS, 9999, DTO_PHAN_HOI, BAY_GIO),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('AC-06: đánh giá của gia sư khác → ForbiddenException', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    stubGiaSuCoHoSo(prisma);
    // giaSuId trong bản ghi khác với GIA_SU_ID
    prisma.danhGiaGiaSu.findFirst.mockResolvedValueOnce({ id: BAN_GHI_TAO.id, giaSuId: 999 });

    await expect(
      service.respond(USER_GS, BAN_GHI_TAO.id, DTO_PHAN_HOI, BAY_GIO),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.danhGiaGiaSu.updateMany).not.toHaveBeenCalled();
  });

  it('AC-07: findMine của người gửi trả đúng phanHoi và thoiDiemPhanHoi', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSo(prisma);
    prisma.danhGiaGiaSu.count.mockResolvedValue(1);
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([BAN_GHI_CO_PHAN_HOI]);

    const ket = await service.findMine(USER_PH, {});
    expect(ket.items[0].phanHoi).toBe(BAN_GHI_CO_PHAN_HOI.phanHoi);
    expect(ket.items[0].thoiDiemPhanHoi).toBe(BAN_GHI_CO_PHAN_HOI.thoiDiemPhanHoi.toISOString());
  });
});

// ---------------------------------------------------------------------------
// T5: findWarnings
// ---------------------------------------------------------------------------

/** Stub thamSoNghiepVu với tham số gắn cờ: soThang=3, trungBinhDuoi=3, soDanhGiaKhongTotTu=2, diemKhongTotToiDa=2. */
function stubThamSoGanCo(prisma: ReturnType<typeof taoMock>) {
  prisma.thamSoNghiepVu.findMany.mockResolvedValue([
    { ma: 'danh_gia_han_sua_ngay', giaTri: 7 },
    {
      ma: 'gia_su_dieu_kien_gan_co',
      giaTri: { soThang: 3, trungBinhDuoi: 3.0, soDanhGiaKhongTotTu: 2 },
    },
    { ma: 'danh_gia_khong_tot_diem_toi_da', giaTri: 2 },
  ]);
}

describe('TutorReviewsService.findWarnings', () => {
  it('AC-10: truy vấn kyThang in 3 kỳ gần nhất (BAY_GIO → 2026-11,2026-10,2026-09)', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSoGanCo(prisma);
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([]);

    await service.findWarnings({}, BAY_GIO);

    const goiFindMany = prisma.danhGiaGiaSu.findMany.mock.calls[0]?.[0];
    expect(goiFindMany?.where?.kyThang?.in).toEqual(['2026-11', '2026-10', '2026-09']);
  });

  it('AC-10: đổi soThang=2 → chỉ còn 2 kỳ trong truy vấn', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    prisma.thamSoNghiepVu.findMany.mockResolvedValue([
      { ma: 'danh_gia_han_sua_ngay', giaTri: 7 },
      {
        ma: 'gia_su_dieu_kien_gan_co',
        giaTri: { soThang: 2, trungBinhDuoi: 3.0, soDanhGiaKhongTotTu: 2 },
      },
      { ma: 'danh_gia_khong_tot_diem_toi_da', giaTri: 2 },
    ]);
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([]);

    await service.findWarnings({}, BAY_GIO);

    const goiFindMany = prisma.danhGiaGiaSu.findMany.mock.calls[0]?.[0];
    expect(goiFindMany?.where?.kyThang?.in).toEqual(['2026-11', '2026-10']);
  });

  it('AC-10: không có đánh giá nào trong 3 kỳ → items = []', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSoGanCo(prisma);
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([]);

    const ket = await service.findWarnings({}, BAY_GIO);
    expect(ket.items).toEqual([]);
    expect(ket.cacKy).toEqual(['2026-11', '2026-10', '2026-09']);
  });

  it('AC-08, AC-09: hai gia sư xen kẽ nhau – gia sư A chỉ kích cờ trung bình, gia sư B chỉ kích cờ đánh giá không tốt', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSoGanCo(prisma);
    // Gia sư 1 (A): 3 đánh giá. Chỉ 1 không tốt → không kích cờ bad count.
    //   tongDiem = 8+12+12 = 32; trungBinhThucTe = 32/12 ≈ 2.67 < 3 → kích cờ trung bình.
    //   diemTrungBinh = floor(32*25/3)/100 = floor(266.67)/100 = 2.66
    // Gia sư 2 (B): 3 đánh giá. 2 không tốt → kích cờ bad count.
    //   tongDiem = 8+8+20 = 36; trungBinhThucTe = 36/12 = 3.0, không kích cờ trung bình (< 3.0 là điều kiện).
    //   diemTrungBinh = floor(36*25/3)/100 = 3.0
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([
      { giaSuId: 1, diemChuyenMon: 2, diemPhuongPhap: 2, diemDungGio: 2, diemThaiDo: 2 }, // A bad
      { giaSuId: 2, diemChuyenMon: 2, diemPhuongPhap: 2, diemDungGio: 2, diemThaiDo: 2 }, // B bad
      { giaSuId: 1, diemChuyenMon: 3, diemPhuongPhap: 3, diemDungGio: 3, diemThaiDo: 3 }, // A ok
      { giaSuId: 2, diemChuyenMon: 2, diemPhuongPhap: 2, diemDungGio: 2, diemThaiDo: 2 }, // B bad
      { giaSuId: 1, diemChuyenMon: 3, diemPhuongPhap: 3, diemDungGio: 3, diemThaiDo: 3 }, // A ok
      { giaSuId: 2, diemChuyenMon: 5, diemPhuongPhap: 5, diemDungGio: 5, diemThaiDo: 5 }, // B good
    ]);

    const ket = await service.findWarnings({}, BAY_GIO);

    expect(ket.items).toHaveLength(2);

    const a = ket.items.find((i) => i.giaSuId === 1)!;
    expect(a).toBeDefined();
    expect(a.soDanhGia).toBe(3);
    expect(a.diemTrungBinh).toBe(2.66);
    expect(a.soDanhGiaKhongTot).toBe(1);
    expect(a.coCanhBao).toBe(true);
    expect(a.lyDo).toEqual(['Điểm trung bình 2,66, dưới ngưỡng 3']);

    const b = ket.items.find((i) => i.giaSuId === 2)!;
    expect(b).toBeDefined();
    expect(b.soDanhGia).toBe(3);
    expect(b.diemTrungBinh).toBe(3);
    expect(b.soDanhGiaKhongTot).toBe(2);
    expect(b.coCanhBao).toBe(true);
    expect(b.lyDo).toEqual(['2 đánh giá không tốt, ngưỡng là 2']);
  });

  it('AC-11: trả về đủ diemTrungBinh, soDanhGiaKhongTot, lyDo', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSoGanCo(prisma);
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([
      { giaSuId: 3, diemChuyenMon: 4, diemPhuongPhap: 4, diemDungGio: 4, diemThaiDo: 4 },
    ]);

    const ket = await service.findWarnings({}, BAY_GIO);
    expect(ket.items).toHaveLength(1);
    const item = ket.items[0];
    expect(item.diemTrungBinh).toBe(4);
    expect(item.soDanhGiaKhongTot).toBe(0);
    expect(item.lyDo).toEqual([]);
    expect(item.coCanhBao).toBe(false);
  });

  it('AC-10: lọc theo giaSuId khi có trong query', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSoGanCo(prisma);
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([]);

    await service.findWarnings({ giaSuId: 5 }, BAY_GIO);

    const goiFindMany = prisma.danhGiaGiaSu.findMany.mock.calls[0]?.[0];
    expect(goiFindMany?.where?.giaSuId).toBe(5);
  });

  it('AC-12: không gọi hàm ghi nào của danhGiaGiaSu (chỉ đọc)', async () => {
    const prisma = taoMock();
    const service = taoService(prisma);
    stubThamSoGanCo(prisma);
    prisma.danhGiaGiaSu.findMany.mockResolvedValue([]);

    await service.findWarnings({}, BAY_GIO);

    expect(prisma.danhGiaGiaSu.create).not.toHaveBeenCalled();
    expect(prisma.danhGiaGiaSu.updateMany).not.toHaveBeenCalled();
    expect(prisma.giaSu.update).not.toHaveBeenCalled();
    expect(prisma.giaSu.updateMany).not.toHaveBeenCalled();
  });
});
