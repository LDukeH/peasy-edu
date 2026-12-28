import { VaiTro } from '../enums/tai-khoan.enum.js';
import type { AuthUser } from './auth-user.js';
import {
  OwnershipService,
  dieuKienBuoiHocCuaPhuHuynh,
  type TaiNguyenCuaMinh,
} from './ownership.service.js';

const giaSu: AuthUser = { id: 5, vaiTro: VaiTro.GIA_SU };
const phuHuynh: AuthUser = { id: 8, vaiTro: VaiTro.PHU_HUYNH };

describe('OwnershipService', () => {
  const taoBang = () => ({ count: vi.fn().mockResolvedValue(1) });
  const prisma = {
    phuHuynh: taoBang(),
    hocVien: taoBang(),
    giaSu: taoBang(),
    yeuCau: taoBang(),
    lopHoc: taoBang(),
    buoiHoc: {
      count: vi.fn().mockResolvedValue(1),
      findUnique: vi.fn().mockResolvedValue({
        id: 9,
        loai: 'THUONG',
        thoiGianBatDau: new Date('2026-12-15T11:00:00.000Z'), // 2026-12-15 18:00 VN
      }),
    },
    ghiDanh: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    phieuHocPhi: taoBang(),
    bangThuLao: taoBang(),
    deXuatGiaSu: taoBang(),
  };
  const service = new OwnershipService(prisma as never);

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.buoiHoc.count.mockResolvedValue(1);
    prisma.buoiHoc.findUnique.mockResolvedValue({
      id: 9,
      loai: 'THUONG',
      thoiGianBatDau: new Date('2026-12-15T11:00:00.000Z'),
    });
  });

  it.each<[AuthUser, TaiNguyenCuaMinh, keyof typeof prisma]>([
    [phuHuynh, 'PHU_HUYNH', 'phuHuynh'],
    [phuHuynh, 'HOC_VIEN', 'hocVien'],
    [phuHuynh, 'YEU_CAU', 'yeuCau'],
    [phuHuynh, 'LOP_HOC', 'lopHoc'],
    [phuHuynh, 'BUOI_HOC', 'buoiHoc'],
    [phuHuynh, 'PHIEU_HOC_PHI', 'phieuHocPhi'],
    [giaSu, 'GIA_SU', 'giaSu'],
    [giaSu, 'LOP_HOC', 'lopHoc'],
    [giaSu, 'BUOI_HOC', 'buoiHoc'],
    [giaSu, 'BANG_THU_LAO', 'bangThuLao'],
    [phuHuynh, 'DE_XUAT', 'deXuatGiaSu'],
    [giaSu, 'DE_XUAT', 'deXuatGiaSu'],
  ])('%o sở hữu %s: lọc theo id và tài khoản', async (user, taiNguyen, bang) => {
    await expect(service.laCuaMinh(user, taiNguyen, 9)).resolves.toBe(true);

    const mockBang = prisma[bang] as { count: ReturnType<typeof vi.fn> };
    const { where } = mockBang.count.mock.calls[0][0] as {
      where: { id: number };
    };
    expect(where.id).toBe(9);
    expect(JSON.stringify(where)).toContain(`"taiKhoanId":${user.id}`);
  });

  it('LOP_HOC (GIA_SU): cho phép khi có phân công hiện tại/sắp tới hoặc có buổi thực dạy', async () => {
    await expect(service.laCuaMinh(giaSu, 'LOP_HOC', 9)).resolves.toBe(true);

    const { where } = prisma.lopHoc.count.mock.calls[0][0] as {
      where: { id: number; OR: unknown[] };
    };
    expect(where.id).toBe(9);
    expect(where.OR).toEqual([
      {
        phanCong: {
          some: {
            giaSu: { taiKhoanId: giaSu.id },
            OR: [
              { hieuLucDenNgay: null },
              { hieuLucDenNgay: { gt: expect.any(Date) } },
            ],
          },
        },
      },
      { buoiHoc: { some: { giaSuThucDay: { taiKhoanId: giaSu.id } } } },
    ]);
  });

  it('BUOI_HOC (PHU_HUYNH): kiểm 3 nhánh lịch sử diemDanh/xacNhan, HOC_THU và GhiDanh hiệu lực theo ngày VN', async () => {
    await expect(service.laCuaMinh(phuHuynh, 'BUOI_HOC', 9)).resolves.toBe(
      true,
    );

    expect(prisma.buoiHoc.findUnique).toHaveBeenCalledWith({
      where: { id: 9 },
      select: { id: true, loai: true, thoiGianBatDau: true },
    });
    const { where } = prisma.buoiHoc.count.mock.calls[0][0] as {
      where: { id: number; OR: unknown[] };
    };
    expect(where.id).toBe(9);
    expect(where.OR).toHaveLength(4);
    expect(JSON.stringify(where.OR)).toContain('"ghiDanh":{"hocVien"');
    expect(JSON.stringify(where.OR)).toContain('"xacNhan"');
    expect(JSON.stringify(where.OR)).toContain('"loai":"HOC_THU"');
    expect(JSON.stringify(where.OR)).toContain('"trangThai":"DANG_HOC"');
    expect(JSON.stringify(where.OR)).toContain('2026-12-15T00:00:00.000Z');
  });

  it('BUOI_HOC (PHU_HUYNH): buổi không tồn tại → false, không gọi count', async () => {
    prisma.buoiHoc.findUnique.mockResolvedValueOnce(null);

    await expect(service.laCuaMinh(phuHuynh, 'BUOI_HOC', 999)).resolves.toBe(
      false,
    );
    expect(prisma.buoiHoc.count).not.toHaveBeenCalled();
  });

  it('dieuKienBuoiHocCuaPhuHuynh: sinh OR theo khoảng ngày VN cho GhiDanh hiệu lực và lọc theo hocVienId', async () => {
    prisma.ghiDanh.findMany.mockResolvedValueOnce([
      {
        lopHocId: 10,
        trangThai: 'DANG_HOC',
        hieuLucTuNgay: new Date('2026-12-01T00:00:00.000Z'),
        hieuLucDenNgay: null,
      },
      {
        lopHocId: 11,
        trangThai: 'DA_ROI',
        hieuLucTuNgay: new Date('2026-12-01T00:00:00.000Z'),
        hieuLucDenNgay: new Date('2026-12-15T00:00:00.000Z'),
      },
      {
        lopHocId: 12,
        trangThai: 'DA_ROI',
        hieuLucTuNgay: new Date('2026-12-01T00:00:00.000Z'),
        hieuLucDenNgay: null,
      },
    ]);

    const where = await dieuKienBuoiHocCuaPhuHuynh(prisma as never, 8, 25);
    expect(prisma.ghiDanh.findMany).toHaveBeenCalledWith({
      where: {
        hocVien: {
          id: 25,
          OR: [{ taiKhoanId: 8 }, { phuHuynh: { taiKhoanId: 8 } }],
        },
      },
      select: {
        lopHocId: true,
        trangThai: true,
        hieuLucTuNgay: true,
        hieuLucDenNgay: true,
      },
    });
    const orList = (where as { OR: unknown[] }).OR;
    // Gồm: diemDanh, HOC_THU (lopIds [10, 11, 12]), lopHoc 10 (DANG_HOC), lopHoc 11 (DA_ROI có denNgay); bỏ lopHoc 12
    expect(orList).toHaveLength(4);
    expect(JSON.stringify(orList)).not.toContain('"lopHocId":12');
    expect(JSON.stringify(orList)).toContain('"lopHocId":11');
  });

  it('DE_XUAT: gia sư chỉ thấy lời mời PH đã CHON; PH thấy mọi hồ sơ của YC mình', async () => {
    await service.laCuaMinh(giaSu, 'DE_XUAT', 9);
    await service.laCuaMinh(phuHuynh, 'DE_XUAT', 9);

    const [cuaGiaSu, cuaPhuHuynh] = prisma.deXuatGiaSu.count.mock.calls.map(
      ([thamSo]) => (thamSo as { where: object }).where,
    );
    expect(cuaGiaSu).toEqual({
      id: 9,
      giaSu: { taiKhoanId: giaSu.id },
      phanHoiPhuHuynh: 'CHON',
    });
    expect(cuaPhuHuynh).not.toHaveProperty('phanHoiPhuHuynh');
    expect(cuaPhuHuynh).toHaveProperty('yeuCau.nguoiThanhToan');
  });

  it('PHIEU_HOC_PHI: PH chỉ sở hữu phiếu đã từng phát hành (chặn phiếu NHAP)', async () => {
    await service.laCuaMinh(phuHuynh, 'PHIEU_HOC_PHI', 9);

    const { where } = prisma.phieuHocPhi.count.mock.calls[0][0] as {
      where: object;
    };
    expect(where).toEqual({
      id: 9,
      nguoiThanhToan: expect.any(Object),
      thoiDiemPhatHanh: { not: null },
    });
  });

  it('không tìm thấy bản ghi khớp → false', async () => {
    prisma.lopHoc.count.mockResolvedValueOnce(0);

    await expect(service.laCuaMinh(giaSu, 'LOP_HOC', 9)).resolves.toBe(false);
  });

  it.each<[AuthUser, TaiNguyenCuaMinh]>([
    [giaSu, 'PHIEU_HOC_PHI'],
    [giaSu, 'HOC_VIEN'],
    [giaSu, 'YEU_CAU'],
    [phuHuynh, 'BANG_THU_LAO'],
    [phuHuynh, 'GIA_SU'],
  ])('%o không có quyền với %s → false, không truy vấn', async (user, taiNguyen) => {
    await expect(service.laCuaMinh(user, taiNguyen, 9)).resolves.toBe(false);

    const allTables = [
      prisma.phuHuynh,
      prisma.hocVien,
      prisma.giaSu,
      prisma.yeuCau,
      prisma.lopHoc,
      prisma.buoiHoc,
      prisma.phieuHocPhi,
      prisma.bangThuLao,
      prisma.deXuatGiaSu,
    ];
    allTables.forEach((bang) => {
      expect(bang.count).not.toHaveBeenCalled();
    });
  });
});
