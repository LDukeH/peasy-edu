import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../../common/auth/auth-user.js';
import {
  BenNghi,
  HuongXuLyPhanDoi,
  LoaiBuoiHoc,
  MaLoiTrungLich,
  PhanHoiXacNhanPhuHuynh,
  TrangThaiBuoiHoc,
  TrangThaiBuoiHocDieuChinh,
  TrangThaiDiemDanh,
  TrangThaiXacNhanBuoiHoc,
} from '../../common/enums/lop-hoc.enum.js';
import { LoaiNguoiThanhToan } from '../../common/enums/tai-chinh.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { HinhThucHoc } from '../../common/enums/yeu-cau.enum.js';
import { SessionsService } from './sessions.service.js';

const dieuPhoi: AuthUser = { id: 2, vaiTro: VaiTro.DIEU_PHOI };
const giaSu: AuthUser = { id: 5, vaiTro: VaiTro.GIA_SU };
const phuHuynh: AuthUser = { id: 8, vaiTro: VaiTro.PHU_HUYNH };

function taoBuoiDetailRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 201,
    ma: 'BH000201',
    lopHocId: 10,
    thoiGianBatDau: new Date('2026-12-07T11:00:00.000Z'),
    thoiGianKetThuc: new Date('2026-12-07T12:30:00.000Z'),
    loai: LoaiBuoiHoc.THUONG,
    trangThai: TrangThaiBuoiHoc.DA_DIEN_RA,
    ketQuaHocThu: null,
    buoiGocId: null,
    benNghi: null,
    lyDoNghi: null,
    thoiDiemBaoNghi: null,
    noiDungDaDay: 'Ôn tập chương 1',
    baiTap: 'Bài 1-5',
    nhanXet: 'Tiếp thu tốt',
    thuLaoSnapshot: 150000,
    kyThuLao: '2026-12',
    lopHoc: {
      id: 10,
      ma: 'LP00010',
      hinhThuc: HinhThucHoc.TAI_NHA,
      diaDiem: '123 Nguyễn Văn Cừ',
      urlHocOnline: null,
      monHoc: { ten: 'Toán' },
    },
    giaSuThucDay: { id: 16, ma: 'GS00016', hoTen: 'Vũ Ngọc Hân' },
    buoiGoc: null,
    cacBuoiHocBu: [],
    chiTietBangThuLao: { bangThuLao: { trangThai: 'NHAP' } },
    diemDanh: [
      {
        id: 455,
        ghiDanhId: 21,
        nguoiThanhToanId: 7,
        trangThai: TrangThaiDiemDanh.CO_MAT,
        ghiChu: 'Tốt',
        donGiaSnapshot: 200000,
        heSoTinhPhi: 100,
        chiTietPhieuHocPhi: { phieuHocPhi: { trangThai: 'DA_PHAT_HANH' } },
        ghiDanh: {
          hocVien: {
            id: 5,
            ma: 'HV00005',
            hoTen: 'Nguyễn Gia Bảo',
            taiKhoanId: null,
            phuHuynh: { taiKhoanId: 8 },
          },
        },
      },
      {
        id: 456,
        ghiDanhId: 22,
        nguoiThanhToanId: 9,
        trangThai: TrangThaiDiemDanh.VANG_CO_PHEP,
        ghiChu: null,
        donGiaSnapshot: 200000,
        heSoTinhPhi: 0,
        chiTietPhieuHocPhi: null,
        ghiDanh: {
          hocVien: {
            id: 6,
            ma: 'HV00006',
            hoTen: 'Trần Bảo An',
            taiKhoanId: 99,
            phuHuynh: null,
          },
        },
      },
    ],
    xacNhan: [
      {
        id: 88,
        nguoiThanhToanId: 7,
        trangThai: TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
        thoiDiemPhanHoi: null,
        noiDungPhanDoi: null,
        thoiDiemXuLy: null,
        lyDoXuLy: null,
        nhanVienXuLy: null,
        nguoiThanhToan: {
          id: 7,
          phuHuynh: {
            id: 7,
            ma: 'PH00007',
            hoTen: 'Nguyễn Thị Lan',
            taiKhoanId: 8,
          },
          hocVien: null,
        },
      },
      {
        id: 89,
        nguoiThanhToanId: 9,
        trangThai: TrangThaiXacNhanBuoiHoc.PHAN_DOI,
        thoiDiemPhanHoi: new Date('2026-12-07T14:00:00.000Z'),
        noiDungPhanDoi: 'Chưa đúng giờ',
        thoiDiemXuLy: null,
        lyDoXuLy: null,
        nhanVienXuLy: null,
        nguoiThanhToan: {
          id: 9,
          phuHuynh: null,
          hocVien: {
            id: 6,
            ma: 'HV00006',
            hoTen: 'Trần Bảo An',
            taiKhoanId: 99,
            phuHuynh: null,
          },
        },
      },
    ],
    ...overrides,
  };
}

function taoMockPrisma() {
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([]),
    buoiHoc: {
      findUnique: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({ id: 301 }),
      update: vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    nhanVien: {
      findUnique: vi.fn().mockResolvedValue({ id: 2 }),
    },
    diemDanh: {
      findMany: vi.fn().mockResolvedValue([]),
      upsert: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    xacNhanBuoiHoc: {
      findUnique: vi.fn().mockResolvedValue(null),
      findMany: vi.fn().mockResolvedValue([]),
      upsert: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    chiTietPhieuHocPhi: {
      findMany: vi.fn().mockResolvedValue([]),
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    phieuHocPhi: {
      findUnique: vi.fn().mockResolvedValue(null),
      update: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({}),
    },
    chiTietBangThuLao: {
      findUnique: vi.fn().mockResolvedValue(null),
      findMany: vi.fn().mockResolvedValue([]),
      delete: vi.fn().mockResolvedValue({}),
    },
    bangThuLao: {
      findUnique: vi.fn().mockResolvedValue(null),
      update: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({}),
    },
    thamSoNghiepVu: {
      findMany: vi.fn().mockResolvedValue([
        { ma: 'hoc_vien_bao_nghi_truoc_gio', giaTri: 12 },
        { ma: 'gia_su_bao_nghi_truoc_gio', giaTri: 24 },
      ]),
    },
    nhatKyThayDoi: {
      create: vi.fn().mockResolvedValue({}),
    },
  };

  const prisma = {
    $transaction: vi.fn(async (cb: (client: typeof tx) => unknown) => cb(tx)),
    buoiHoc: {
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      count: vi.fn().mockResolvedValue(1),
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn().mockResolvedValue(null),
    },
    xacNhanBuoiHoc: {
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    thamSoNghiepVu: {
      findMany: vi.fn().mockResolvedValue([
        {
          ma: 'buoi_hoc_han_xu_ly_gio',
          giaTri: { giaSuCapNhat: 24, phuHuynhXacNhan: 48, nhanVienXacMinh: 72 },
        },
      ]),
    },
    hocVien: {
      count: vi.fn().mockResolvedValue(1),
    },
    ghiDanh: {
      findMany: vi.fn().mockResolvedValue([]),
    },
  };

  return { prisma, tx };
}

function taoBuoiLockRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 201,
    ma: 'BH000201',
    lopHocId: 10,
    loai: LoaiBuoiHoc.THUONG,
    trangThai: TrangThaiBuoiHoc.CHUA_DIEN_RA,
    thoiGianBatDau: new Date('2026-12-07T11:00:00.000Z'),
    thoiGianKetThuc: new Date('2026-12-07T12:30:00.000Z'),
    ketQuaHocThu: null,
    lopHoc: {
      id: 10,
      trangThai: 'DANG_HOC',
      ghiDanh: [
        {
          id: 21,
          hocVienId: 5,
          nguoiThanhToanId: 7,
          trangThai: 'DANG_HOC',
          hieuLucTuNgay: new Date('2026-12-01T00:00:00.000Z'),
          hieuLucDenNgay: null,
        },
      ],
    },
    chiTietBangThuLao: null,
    diemDanh: [],
    xacNhan: [],
    ...overrides,
  };
}

describe('SessionsService', () => {
  let prisma: ReturnType<typeof taoMockPrisma>['prisma'];
  let tx: ReturnType<typeof taoMockPrisma>['tx'];
  const classSchedulesService = {
    kiemTraTrungLichTrongTx: vi.fn().mockResolvedValue([]),
  };
  let service: SessionsService;

  beforeEach(() => {
    vi.clearAllMocks();
    const mocks = taoMockPrisma();
    prisma = mocks.prisma;
    tx = mocks.tx;
    service = new SessionsService(
      prisma as never,
      classSchedulesService as never,
    );
  });

  describe('findAll', () => {
    it('chạy lazy sync, GIA_SU chỉ thấy buổi mình thực dạy và bỏ qua giaSuId', async () => {
      prisma.buoiHoc.count.mockResolvedValueOnce(1);
      prisma.buoiHoc.findMany.mockResolvedValueOnce([taoBuoiDetailRow()]);

      const res = await service.findAll(
        { page: 1, pageSize: 20, giaSuId: 999 },
        giaSu,
      );

      expect(prisma.buoiHoc.updateMany).toHaveBeenCalledTimes(1);
      expect(prisma.xacNhanBuoiHoc.updateMany).toHaveBeenCalledTimes(1);
      const findArg = prisma.buoiHoc.findMany.mock.calls[0][0] as {
        where: { AND: unknown[] };
      };
      expect(JSON.stringify(findArg.where)).toContain('"taiKhoanId":5');
      expect(JSON.stringify(findArg.where)).not.toContain(
        '"giaSuThucDayId":999',
      );
      expect(res.total).toBe(1);
      expect(res.items[0].soHocVienCoMat).toBe(1);
      expect(res.items[0].soHocVienVang).toBe(1);
      expect(res.items[0].trangThaiXacNhanTongHop).toBe(
        TrangThaiXacNhanBuoiHoc.PHAN_DOI,
      );
    });

    it('PHU_HUYNH gửi hocVienId không thuộc mình → 403 Forbidden', async () => {
      prisma.hocVien.count.mockResolvedValueOnce(0);

      await expect(
        service.findAll({ page: 1, pageSize: 20, hocVienId: 777 }, phuHuynh),
      ).rejects.toThrow(ForbiddenException);
    });

    it('PHU_HUYNH: lọc bộ đếm theo con của mình và ràng buộc search hocVien.hoTen theo hocVienCuaMinh', async () => {
      prisma.ghiDanh.findMany.mockResolvedValueOnce([
        {
          lopHocId: 10,
          trangThai: 'DANG_HOC',
          hieuLucTuNgay: new Date('2026-12-01T00:00:00.000Z'),
          hieuLucDenNgay: null,
        },
      ]);
      prisma.buoiHoc.count.mockResolvedValueOnce(1);
      prisma.buoiHoc.findMany.mockResolvedValueOnce([taoBuoiDetailRow()]);

      const res = await service.findAll(
        { page: 1, pageSize: 20, search: 'Bảo' },
        phuHuynh,
      );

      const findArg = prisma.buoiHoc.findMany.mock.calls[0][0] as {
        where: unknown;
      };
      expect(JSON.stringify(findArg.where)).toContain('"taiKhoanId":8');
      expect(res.items[0].soHocVienCoMat).toBe(1);
      expect(res.items[0].soHocVienVang).toBe(0);
      expect(res.items[0].trangThaiXacNhanTongHop).toBe(
        TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
      );
    });
  });

  describe('findOne', () => {
    it('QUAN_LY / DIEU_PHOI nhận 404 khi không tìm thấy buổi học', async () => {
      prisma.buoiHoc.findUnique.mockResolvedValueOnce(null);

      await expect(service.findOne(999, dieuPhoi)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('DIEU_PHOI thấy đầy đủ điểm danh, xác nhận, đúng LoaiNguoiThanhToan và cờ khóa tài chính', async () => {
      prisma.buoiHoc.findUnique.mockResolvedValueOnce(taoBuoiDetailRow());

      const res = await service.findOne(201, dieuPhoi);

      expect(res.daKhoaTaiChinh).toBe(true);
      expect(res.thuLaoSnapshot).toBe(150000);
      expect(res.diemDanh).toHaveLength(2);
      expect(res.xacNhan[0].nguoiThanhToan.loai).toBe(
        LoaiNguoiThanhToan.PHU_HUYNH,
      );
      expect(res.xacNhan[0].daKhoaHocPhi).toBe(true);
      expect(res.xacNhan[1].nguoiThanhToan.loai).toBe(
        LoaiNguoiThanhToan.HOC_VIEN,
      );
      expect(res.xacNhan[1].daKhoaHocPhi).toBe(false);
    });

    it('GIA_SU: ẩn donGiaSnapshot và heSoTinhPhi (= null), vẫn thấy thuLaoSnapshot', async () => {
      prisma.buoiHoc.findUnique.mockResolvedValueOnce(taoBuoiDetailRow());

      const res = await service.findOne(201, giaSu);

      expect(res.thuLaoSnapshot).toBe(150000);
      expect(res.diemDanh[0].donGiaSnapshot).toBeNull();
      expect(res.diemDanh[0].heSoTinhPhi).toBeNull();
    });

    it('PHU_HUYNH: ẩn thuLaoSnapshot/kyThuLao và chỉ thấy diemDanh/xacNhan của tài khoản mình', async () => {
      prisma.buoiHoc.findUnique.mockResolvedValueOnce(taoBuoiDetailRow());

      const res = await service.findOne(201, phuHuynh);

      expect(res.thuLaoSnapshot).toBeNull();
      expect(res.kyThuLao).toBeNull();
      expect(res.diemDanh).toHaveLength(1);
      expect(res.diemDanh[0].hocVien.id).toBe(5);
      expect(res.diemDanh[0].donGiaSnapshot).toBe(200000);
      expect(res.xacNhan).toHaveLength(1);
      expect(res.xacNhan[0].nguoiThanhToan.id).toBe(7);
      expect(res.soHocVienCoMat).toBe(1);
      expect(res.soHocVienVang).toBe(0);
    });
  });

  describe('recordAttendance', () => {
    const dto = {
      noiDungDaDay: 'Ôn tập đạo hàm',
      diemDanh: [{ hocVienId: 5, trangThai: TrangThaiDiemDanh.CO_MAT }],
    };

    it('GIA_SU điểm danh buổi CHUA_DIEN_RA khi đã đến giờ bắt đầu → chuyển DA_DIEN_RA, tạo XacNhan & DiemDanh', async () => {
      const lockInfo = {
        id: 201,
        lopHocId: 10,
        chiTietBangThuLao: null,
        diemDanh: [],
      };
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce(lockInfo)
        .mockResolvedValueOnce(taoBuoiLockRow())
        .mockResolvedValueOnce(taoBuoiDetailRow());

      const res = await service.recordAttendance(201, dto, giaSu);

      expect(prisma.xacNhanBuoiHoc.updateMany).toHaveBeenCalledTimes(1);
      expect(tx.buoiHoc.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 201 },
          data: expect.objectContaining({
            trangThai: 'DA_DIEN_RA',
            noiDungDaDay: 'Ôn tập đạo hàm',
            baiTap: null,
            nhanXet: null,
          }),
        }),
      );
      expect(tx.xacNhanBuoiHoc.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            buoiHocId_nguoiThanhToanId: { buoiHocId: 201, nguoiThanhToanId: 7 },
          },
          update: {},
        }),
      );
      expect(tx.diemDanh.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            buoiHocId: 201,
            lopHocId: 10,
            ghiDanhId: 21,
            hocVienId: 5,
            nguoiThanhToanId: 7,
          }),
        }),
      );
      expect(tx.nhatKyThayDoi.create).toHaveBeenCalledTimes(1);
      expect(res.diemDanh[0].donGiaSnapshot).toBeNull();
    });

    it('chặn 409 khi chưa đến giờ bắt đầu buổi học (bayGio < thoiGianBatDau)', async () => {
      const tuongLai = new Date(Date.now() + 2 * 3_600_000);
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({
          id: 201,
          lopHocId: 10,
          chiTietBangThuLao: null,
          diemDanh: [],
        })
        .mockResolvedValueOnce(
          taoBuoiLockRow({
            thoiGianBatDau: tuongLai,
            thoiGianKetThuc: new Date(tuongLai.getTime() + 90 * 60_000),
          }),
        );

      await expect(service.recordAttendance(201, dto, giaSu)).rejects.toThrow(
        ConflictException,
      );
    });

    it('chặn 409 khi lớp ở trạng thái KET_THUC hoặc HUY', async () => {
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({
          id: 201,
          lopHocId: 10,
          chiTietBangThuLao: null,
          diemDanh: [],
        })
        .mockResolvedValueOnce(
          taoBuoiLockRow({
            lopHoc: { id: 10, trangThai: 'KET_THUC', ghiDanh: [] },
          }),
        );

      await expect(
        service.recordAttendance(201, dto, dieuPhoi),
      ).rejects.toThrow(ConflictException);
    });

    it('chặn 400 khi danh sách hocVienId không khớp 1-1 GhiDanh hiệu lực', async () => {
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({
          id: 201,
          lopHocId: 10,
          chiTietBangThuLao: null,
          diemDanh: [],
        })
        .mockResolvedValueOnce(taoBuoiLockRow());

      await expect(
        service.recordAttendance(
          201,
          {
            noiDungDaDay: 'Ôn tập',
            diemDanh: [{ hocVienId: 999, trangThai: TrangThaiDiemDanh.CO_MAT }],
          },
          dieuPhoi,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('chặn 409 khi GIA_SU sửa buổi DA_DIEN_RA đã có xác nhận rời CHUA_XAC_NHAN', async () => {
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({
          id: 201,
          lopHocId: 10,
          chiTietBangThuLao: null,
          diemDanh: [],
        })
        .mockResolvedValueOnce(
          taoBuoiLockRow({
            trangThai: TrangThaiBuoiHoc.DA_DIEN_RA,
            xacNhan: [{ id: 88, trangThai: TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN }],
          }),
        );

      await expect(service.recordAttendance(201, dto, giaSu)).rejects.toThrow(
        ConflictException,
      );
    });

    it('DIEU_PHOI sửa buổi DA_DIEN_RA đang gắn phiếu NHAP: gỡ chi tiết, xóa phiếu rỗng nếu dieuChinh = 0 và giữ nguyên XacNhan', async () => {
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({
          id: 201,
          lopHocId: 10,
          chiTietBangThuLao: null,
          diemDanh: [
            {
              id: 455,
              chiTietPhieuHocPhi: { phieuHocPhiId: 50 },
            },
          ],
        })
        .mockResolvedValueOnce(
          taoBuoiLockRow({
            trangThai: TrangThaiBuoiHoc.DA_DIEN_RA,
            diemDanh: [
              {
                id: 455,
                hocVienId: 5,
                nguoiThanhToanId: 7,
                chiTietPhieuHocPhi: {
                  id: 901,
                  phieuHocPhiId: 50,
                  phieuHocPhi: { id: 50, ma: 'HP-2612-0001', trangThai: 'NHAP' },
                },
              },
            ],
            xacNhan: [{ id: 88, trangThai: TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN }],
          }),
        )
        .mockResolvedValueOnce(taoBuoiDetailRow());

      tx.chiTietPhieuHocPhi.findMany.mockResolvedValueOnce([
        { id: 901, phieuHocPhiId: 50, diemDanhId: 455 },
      ]);
      tx.phieuHocPhi.findUnique.mockResolvedValueOnce({
        id: 50,
        ma: 'HP-2612-0001',
        dieuChinh: 0,
        daThanhToan: 0,
        chiTiet: [],
      });

      await service.recordAttendance(201, dto, dieuPhoi);

      expect(tx.chiTietPhieuHocPhi.deleteMany).toHaveBeenCalledWith({
        where: { id: { in: [901] } },
      });
      expect(tx.phieuHocPhi.delete).toHaveBeenCalledWith({ where: { id: 50 } });
      expect(tx.xacNhanBuoiHoc.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ update: {} }),
      );
    });

    it('ném 409 khi gỡ chi tiết phiếu NHAP làm tổng tiền bị âm do dieuChinh âm đã nhập trước', async () => {
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({
          id: 201,
          lopHocId: 10,
          chiTietBangThuLao: null,
          diemDanh: [
            {
              id: 455,
              chiTietPhieuHocPhi: { phieuHocPhiId: 50 },
            },
          ],
        })
        .mockResolvedValueOnce(
          taoBuoiLockRow({
            trangThai: TrangThaiBuoiHoc.DA_DIEN_RA,
            diemDanh: [
              {
                id: 455,
                hocVienId: 5,
                nguoiThanhToanId: 7,
                chiTietPhieuHocPhi: {
                  id: 901,
                  phieuHocPhiId: 50,
                  phieuHocPhi: { id: 50, ma: 'HP-2612-0001', trangThai: 'NHAP' },
                },
              },
            ],
          }),
        );

      tx.chiTietPhieuHocPhi.findMany.mockResolvedValueOnce([
        { id: 901, phieuHocPhiId: 50, diemDanhId: 455 },
      ]);
      tx.phieuHocPhi.findUnique.mockResolvedValueOnce({
        id: 50,
        ma: 'HP-2612-0001',
        dieuChinh: -50000,
        daThanhToan: 0,
        chiTiet: [],
      });

      await expect(
        service.recordAttendance(201, dto, dieuPhoi),
      ).rejects.toThrow(ConflictException);
    });

    it('DIEU_PHOI sửa buổi DA_DIEN_RA sau khi 1 học viên rời lớp: xóa DiemDanh thừa và XacNhanBuoiHoc mồ côi', async () => {
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({
          id: 201,
          lopHocId: 10,
          chiTietBangThuLao: null,
          diemDanh: [],
        })
        .mockResolvedValueOnce(
          taoBuoiLockRow({
            trangThai: TrangThaiBuoiHoc.DA_DIEN_RA,
            diemDanh: [
              {
                id: 455,
                hocVienId: 5,
                nguoiThanhToanId: 7,
                chiTietPhieuHocPhi: null,
              },
              {
                id: 456,
                hocVienId: 6,
                nguoiThanhToanId: 9,
                chiTietPhieuHocPhi: null,
              },
            ],
          }),
        )
        .mockResolvedValueOnce(taoBuoiDetailRow());

      await service.recordAttendance(201, dto, dieuPhoi);

      expect(tx.diemDanh.deleteMany).toHaveBeenCalledWith({
        where: { id: { in: [456] } },
      });
      expect(tx.xacNhanBuoiHoc.deleteMany).toHaveBeenCalledWith({
        where: { buoiHocId: 201, nguoiThanhToanId: { notIn: [7] } },
      });
    });
  });

  describe('confirm', () => {
    it('PHU_HUYNH xác nhận DA_XAC_NHAN thành công và chạy tuDongXacNhanQuaHan48Gio trước $transaction', async () => {
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({
          id: 201,
          ma: 'BH000201',
          trangThai: TrangThaiBuoiHoc.DA_DIEN_RA,
          diemDanh: [],
        })
        .mockResolvedValueOnce(taoBuoiDetailRow());
      tx.xacNhanBuoiHoc.findMany.mockResolvedValueOnce([
        { id: 88, nguoiThanhToanId: 7, trangThai: 'CHUA_XAC_NHAN' },
      ]);
      tx.xacNhanBuoiHoc.updateMany.mockResolvedValueOnce({ count: 1 });

      await service.confirm(
        201,
        { hanhDong: PhanHoiXacNhanPhuHuynh.DA_XAC_NHAN },
        phuHuynh,
      );

      expect(prisma.xacNhanBuoiHoc.updateMany).toHaveBeenCalledTimes(1);
      expect(tx.xacNhanBuoiHoc.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: { in: [88] }, trangThai: 'CHUA_XAC_NHAN' },
          data: expect.objectContaining({
            trangThai: 'DA_XAC_NHAN',
            noiDungPhanDoi: null,
          }),
        }),
      );
      expect(tx.nhatKyThayDoi.create).toHaveBeenCalledTimes(1);
    });

    it('sau mốc 48h: tuDongXacNhanQuaHan48Gio commit trước $transaction, rồi trả 409 khi không còn CHUA_XAC_NHAN', async () => {
      prisma.xacNhanBuoiHoc.updateMany.mockResolvedValueOnce({ count: 1 });
      tx.buoiHoc.findUnique.mockResolvedValueOnce({
        id: 201,
        ma: 'BH000201',
        trangThai: TrangThaiBuoiHoc.DA_DIEN_RA,
        diemDanh: [],
      });
      tx.xacNhanBuoiHoc.findMany.mockResolvedValueOnce([]);

      await expect(
        service.confirm(
          201,
          {
            hanhDong: PhanHoiXacNhanPhuHuynh.PHAN_DOI,
            noiDungPhanDoi: 'Gia sư dạy thiếu giờ',
          },
          phuHuynh,
        ),
      ).rejects.toThrow(ConflictException);
      expect(prisma.xacNhanBuoiHoc.updateMany).toHaveBeenCalledTimes(1);
    });

    it('PHU_HUYNH truyền nguoiThanhToanId → 400', async () => {
      await expect(
        service.confirm(
          201,
          {
            hanhDong: PhanHoiXacNhanPhuHuynh.DA_XAC_NHAN,
            nguoiThanhToanId: 7,
          },
          phuHuynh,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('DIEU_PHOI xác nhận hộ theo nguoiThanhToanId cụ thể hoặc toàn bộ CHUA_XAC_NHAN thành công', async () => {
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({
          id: 201,
          ma: 'BH000201',
          trangThai: TrangThaiBuoiHoc.DA_DIEN_RA,
          diemDanh: [],
        })
        .mockResolvedValueOnce(taoBuoiDetailRow());
      tx.xacNhanBuoiHoc.findMany.mockResolvedValueOnce([
        { id: 91, nguoiThanhToanId: 12 },
      ]);
      tx.xacNhanBuoiHoc.updateMany.mockResolvedValueOnce({ count: 1 });

      await service.confirm(
        201,
        {
          hanhDong: PhanHoiXacNhanPhuHuynh.DA_XAC_NHAN,
          nguoiThanhToanId: 12,
        },
        dieuPhoi,
      );

      expect(tx.xacNhanBuoiHoc.findMany).toHaveBeenCalledWith({
        where: {
          buoiHocId: 201,
          trangThai: 'CHUA_XAC_NHAN',
          nguoiThanhToanId: 12,
        },
        select: { id: true, nguoiThanhToanId: true },
      });
      expect(tx.xacNhanBuoiHoc.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: { in: [91] }, trangThai: 'CHUA_XAC_NHAN' },
          data: expect.objectContaining({ trangThai: 'DA_XAC_NHAN' }),
        }),
      );
      expect(tx.nhatKyThayDoi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ taiKhoanId: dieuPhoi.id }),
        }),
      );
    });
  });

  describe('reportLeave', () => {
    it('GIA_SU gửi kèm benNghi → 400; DIEU_PHOI thiếu benNghi → 400', async () => {
      await expect(
        service.reportLeave(
          201,
          { lyDoNghi: 'Bận đột xuất', benNghi: BenNghi.GIA_SU },
          giaSu,
        ),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.reportLeave(201, { lyDoNghi: 'Báo hộ phụ huynh' }, dieuPhoi),
      ).rejects.toThrow(BadRequestException);
    });

    it('PHU_HUYNH báo nghỉ trước >= 12h → NGHI_CO_PHEP; < 12h → NGHI_KHONG_PHEP (không tạo DiemDanh)', async () => {
      const sau15Gio = new Date(Date.now() + 15 * 3_600_000);
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({ id: 201, lopHocId: 10 })
        .mockResolvedValueOnce(
          taoBuoiLockRow({
            thoiGianBatDau: sau15Gio,
            thoiGianKetThuc: new Date(sau15Gio.getTime() + 90 * 60_000),
            lopHoc: {
              id: 10,
              trangThai: 'DANG_HOC',
              ghiDanh: [
                {
                  id: 21,
                  hocVienId: 5,
                  nguoiThanhToanId: 7,
                  trangThai: 'DANG_HOC',
                  hieuLucTuNgay: new Date('2026-12-01T00:00:00.000Z'),
                  hieuLucDenNgay: null,
                  nguoiThanhToan: {
                    id: 7,
                    phuHuynh: { taiKhoanId: 8 },
                    hocVien: null,
                  },
                },
              ],
            },
          }),
        )
        .mockResolvedValueOnce(taoBuoiDetailRow());

      await service.reportLeave(201, { lyDoNghi: 'Bé bị sốt' }, phuHuynh);

      expect(tx.buoiHoc.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            trangThai: TrangThaiBuoiHoc.NGHI_CO_PHEP,
            benNghi: BenNghi.HOC_VIEN,
          }),
        }),
      );
      expect(tx.diemDanh.upsert).not.toHaveBeenCalled();
    });

    it('PHU_HUYNH báo nghỉ trên lớp nhóm có > 1 người thanh toán → 409', async () => {
      const sau15Gio = new Date(Date.now() + 15 * 3_600_000);
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({ id: 201, lopHocId: 10 })
        .mockResolvedValueOnce(
          taoBuoiLockRow({
            thoiGianBatDau: sau15Gio,
            thoiGianKetThuc: new Date(sau15Gio.getTime() + 90 * 60_000),
            lopHoc: {
              id: 10,
              trangThai: 'DANG_HOC',
              ghiDanh: [
                {
                  id: 21,
                  hocVienId: 5,
                  nguoiThanhToanId: 7,
                  trangThai: 'DANG_HOC',
                  hieuLucTuNgay: new Date('2026-12-01T00:00:00.000Z'),
                  hieuLucDenNgay: null,
                  nguoiThanhToan: {
                    id: 7,
                    phuHuynh: { taiKhoanId: 8 },
                    hocVien: null,
                  },
                },
                {
                  id: 22,
                  hocVienId: 6,
                  nguoiThanhToanId: 9,
                  trangThai: 'DANG_HOC',
                  hieuLucTuNgay: new Date('2026-12-01T00:00:00.000Z'),
                  hieuLucDenNgay: null,
                  nguoiThanhToan: {
                    id: 9,
                    phuHuynh: { taiKhoanId: 99 },
                    hocVien: null,
                  },
                },
              ],
            },
          }),
        );

      await expect(
        service.reportLeave(201, { lyDoNghi: 'Bé bị sốt' }, phuHuynh),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('createMakeup', () => {
    const ngayGoc = new Date(Date.now() + 24 * 3_600_000);
    const ngayGocStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
    }).format(ngayGoc);
    const ngayBuDate = new Date(ngayGoc.getTime() + 3 * 24 * 3_600_000);
    const ngayBuStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
    }).format(ngayBuDate);

    function taoBuoiGocMakeup(overrides: Record<string, unknown> = {}) {
      return {
        id: 201,
        ma: 'BH000201',
        lopHocId: 10,
        loai: LoaiBuoiHoc.THUONG,
        trangThai: TrangThaiBuoiHoc.NGHI_CO_PHEP,
        benNghi: BenNghi.GIA_SU,
        thoiGianBatDau: new Date(`${ngayGocStr}T11:00:00.000Z`),
        thoiGianKetThuc: new Date(`${ngayGocStr}T12:30:00.000Z`),
        cacBuoiHocBu: [],
        lopHoc: {
          id: 10,
          trangThai: 'DANG_HOC',
          hinhThuc: HinhThucHoc.TAI_NHA,
          diaDiem: '123 Nguyễn Văn Cừ',
          thoiLuongPhut: 90,
          phanCong: [
            {
              id: 31,
              giaSuId: 16,
              loai: 'CHINH',
              hieuLucTuNgay: new Date('2026-01-01T00:00:00.000Z'),
              hieuLucDenNgay: null,
              giaSu: { id: 16, hoTen: 'Vũ Ngọc Hân' },
            },
          ],
          ghiDanh: [
            {
              id: 21,
              hocVienId: 5,
              trangThai: 'DANG_HOC',
              hieuLucTuNgay: new Date('2026-01-01T00:00:00.000Z'),
              hieuLucDenNgay: null,
              hocVien: { id: 5, hoTen: 'Nguyễn Gia Bảo' },
            },
          ],
        },
        ...overrides,
      };
    }

    it('tạo buổi học bù hợp lệ, gọi kiemTraTrungLichTrongTx và trả 201 kèm canhBao[]', async () => {
      tx.thamSoNghiepVu.findMany.mockResolvedValueOnce([
        { ma: 'day_bu_han_ngay', giaTri: 14 },
      ]);
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({ id: 201, lopHocId: 10 })
        .mockResolvedValueOnce(taoBuoiGocMakeup())
        .mockResolvedValueOnce(
          taoBuoiDetailRow({ id: 301, ma: 'BH000202', loai: LoaiBuoiHoc.HOC_BU }),
        );
      tx.buoiHoc.findMany.mockResolvedValueOnce([{ ma: 'BH000201' }]);
      classSchedulesService.kiemTraTrungLichTrongTx.mockResolvedValueOnce([
        { loai: 'DEM_DI_CHUYEN', thongDiep: 'Cách buổi trước 15 phút' },
      ]);

      const res = await service.createMakeup(
        201,
        { ngay: ngayBuStr, gioBatDau: '18:00' },
        dieuPhoi,
      );

      expect(classSchedulesService.kiemTraTrungLichTrongTx).toHaveBeenCalledTimes(
        1,
      );
      expect(tx.buoiHoc.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ma: 'BH000202',
            loai: 'HOC_BU',
            buoiGocId: 201,
            giaSuThucDayId: 16,
            phanCongThucDayId: 31,
          }),
        }),
      );
      expect(res.canhBao).toHaveLength(1);
    });

    it('từ chối 409 TRANG_THAI_KHONG_HOP_LE nếu buổi gốc là HOC_THU hoặc quá hạn 14 ngày', async () => {
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({ id: 201, lopHocId: 10 })
        .mockResolvedValueOnce(taoBuoiGocMakeup({ loai: LoaiBuoiHoc.HOC_THU }));

      await expect(
        service.createMakeup(
          201,
          { ngay: ngayBuStr, gioBatDau: '18:00' },
          dieuPhoi,
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('bắt 23P01 ngoài $transaction → ném 409 ScheduleConflictErrorDto (LICH_TRUNG_DB)', async () => {
      prisma.$transaction.mockRejectedValueOnce({ code: '23P01' });

      await expect(
        service.createMakeup(
          201,
          { ngay: ngayBuStr, gioBatDau: '18:00' },
          dieuPhoi,
        ),
      ).rejects.toMatchObject({
        response: expect.objectContaining({
          code: MaLoiTrungLich.LICH_TRUNG_DB,
        }),
      });
    });
  });

  describe('updateStatus', () => {
    it('rời NGHI_KHONG_PHEP (HOC_VIEN) đã có DiemDanh do Billing tạo: gỡ chi tiết NHAP, xóa DiemDanh → XacNhanBuoiHoc và ghi NhatKy', async () => {
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({
          id: 201,
          lopHocId: 10,
          chiTietBangThuLao: null,
          diemDanh: [{ id: 455, chiTietPhieuHocPhi: { phieuHocPhiId: 50 } }],
        })
        .mockResolvedValueOnce(
          taoBuoiLockRow({
            trangThai: TrangThaiBuoiHoc.NGHI_KHONG_PHEP,
            benNghi: BenNghi.HOC_VIEN,
            cacBuoiHocBu: [],
            diemDanh: [
              {
                id: 455,
                chiTietPhieuHocPhi: {
                  phieuHocPhiId: 50,
                  phieuHocPhi: { trangThai: 'NHAP' },
                },
              },
            ],
          }),
        )
        .mockResolvedValueOnce(
          taoBuoiDetailRow({ trangThai: TrangThaiBuoiHoc.NGHI_CO_PHEP }),
        );
      tx.chiTietPhieuHocPhi.findMany.mockResolvedValueOnce([
        { id: 901, phieuHocPhiId: 50, diemDanhId: 455 },
      ]);
      tx.phieuHocPhi.findUnique.mockResolvedValueOnce({
        id: 50,
        ma: 'HP-2612-0001',
        dieuChinh: null,
        daThanhToan: 0,
        chiTiet: [],
      });

      await service.updateStatus(
        201,
        {
          trangThai: TrangThaiBuoiHocDieuChinh.NGHI_CO_PHEP,
          benNghi: BenNghi.HOC_VIEN,
          lyDo: 'Phụ huynh đã xin phép qua điện thoại',
        },
        dieuPhoi,
      );

      expect(tx.chiTietPhieuHocPhi.deleteMany).toHaveBeenCalled();
      expect(tx.diemDanh.deleteMany).toHaveBeenCalledWith({
        where: { buoiHocId: 201 },
      });
      expect(tx.xacNhanBuoiHoc.deleteMany).toHaveBeenCalledWith({
        where: { buoiHocId: 201 },
      });
      expect(tx.nhatKyThayDoi.create).toHaveBeenCalledTimes(1);
    });

    it('chặn 409 nếu buổi gốc đang có buổi học bù chưa HUY', async () => {
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({
          id: 201,
          lopHocId: 10,
          chiTietBangThuLao: null,
          diemDanh: [],
        })
        .mockResolvedValueOnce(
          taoBuoiLockRow({
            trangThai: TrangThaiBuoiHoc.NGHI_CO_PHEP,
            cacBuoiHocBu: [{ id: 301, trangThai: 'CHUA_DIEN_RA' }],
          }),
        );

      await expect(
        service.updateStatus(
          201,
          {
            trangThai: TrangThaiBuoiHocDieuChinh.HUY,
            lyDo: 'Hủy nhầm cần sửa lại',
          },
          dieuPhoi,
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('hồi sinh HUY → CHUA_DIEN_RA khóa GiaSu & HocVien trước BuoiHoc, kiểm tra trùng lịch và lưu CHO_XAC_NHAN nếu đã qua giờ kết thúc', async () => {
      const lockInfo = {
        id: 201,
        lopHocId: 10,
        loai: LoaiBuoiHoc.THUONG,
        trangThai: TrangThaiBuoiHoc.HUY,
        giaSuThucDayId: 16,
        thoiGianBatDau: new Date('2026-12-07T11:00:00.000Z'),
        chiTietBangThuLao: null,
        diemDanh: [],
        lopHoc: {
          ghiDanh: [
            {
              hocVienId: 5,
              trangThai: 'DANG_HOC',
              hieuLucTuNgay: new Date('2026-01-01T00:00:00.000Z'),
              hieuLucDenNgay: null,
            },
          ],
        },
      };
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce(lockInfo)
        .mockResolvedValueOnce(
          taoBuoiLockRow({
            trangThai: TrangThaiBuoiHoc.HUY,
            giaSuThucDayId: 16,
            giaSuThucDay: { id: 16, hoTen: 'Vũ Ngọc Hân' },
            cacBuoiHocBu: [],
            buoiGoc: null,
            lopHoc: {
              id: 10,
              trangThai: 'DANG_HOC',
              hinhThuc: HinhThucHoc.TAI_NHA,
              diaDiem: '123 Nguyễn Văn Cừ',
              ghiDanh: [
                {
                  id: 21,
                  hocVienId: 5,
                  trangThai: 'DANG_HOC',
                  hieuLucTuNgay: new Date('2026-01-01T00:00:00.000Z'),
                  hieuLucDenNgay: null,
                  hocVien: { id: 5, hoTen: 'Nguyễn Gia Bảo' },
                },
              ],
            },
          }),
        )
        .mockResolvedValueOnce(
          taoBuoiDetailRow({ trangThai: TrangThaiBuoiHoc.CHO_XAC_NHAN }),
        );

      await service.updateStatus(
        201,
        {
          trangThai: TrangThaiBuoiHocDieuChinh.CHUA_DIEN_RA,
          lyDo: 'Khôi phục buổi hủy nhầm',
        },
        dieuPhoi,
      );

      const lockSqls = tx.$queryRaw.mock.calls.map((c) =>
        (c[0] as TemplateStringsArray).join('?'),
      );
      const idxLop = lockSqls.findIndex((s) => s.includes('"LopHoc"'));
      const idxGs = lockSqls.findIndex((s) => s.includes('"GiaSu"'));
      const idxHv = lockSqls.findIndex((s) => s.includes('"HocVien"'));
      const idxBuoi = lockSqls.findIndex((s) => s.includes('"BuoiHoc"'));
      expect(idxLop).toBeGreaterThanOrEqual(0);
      expect(idxGs).toBeGreaterThan(idxLop);
      expect(idxHv).toBeGreaterThan(idxGs);
      expect(idxBuoi).toBeGreaterThan(idxHv);

      expect(classSchedulesService.kiemTraTrungLichTrongTx).toHaveBeenCalledWith(
        tx,
        expect.objectContaining({ excludeBuoiIds: [201] }),
      );
      expect(tx.buoiHoc.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            trangThai: 'CHO_XAC_NHAN',
            benNghi: null,
          }),
        }),
      );
    });

    it('hồi sinh buổi HOC_BU từ HUY → CHUA_DIEN_RA bị chặn 409 nếu buổi gốc đã có buổi bù khác đang mở', async () => {
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({
          id: 301,
          lopHocId: 10,
          loai: LoaiBuoiHoc.HOC_BU,
          trangThai: TrangThaiBuoiHoc.HUY,
          giaSuThucDayId: 16,
          thoiGianBatDau: new Date('2026-12-07T11:00:00.000Z'),
          chiTietBangThuLao: null,
          diemDanh: [],
          lopHoc: { ghiDanh: [] },
        })
        .mockResolvedValueOnce(
          taoBuoiLockRow({
            id: 301,
            loai: LoaiBuoiHoc.HOC_BU,
            trangThai: TrangThaiBuoiHoc.HUY,
            giaSuThucDayId: 16,
            giaSuThucDay: { id: 16, hoTen: 'Vũ Ngọc Hân' },
            cacBuoiHocBu: [],
            buoiGoc: {
              id: 201,
              trangThai: TrangThaiBuoiHoc.NGHI_CO_PHEP,
              benNghi: BenNghi.GIA_SU,
              cacBuoiHocBu: [
                { id: 301, trangThai: 'HUY' },
                { id: 302, trangThai: 'CHUA_DIEN_RA' },
              ],
            },
          }),
        );

      await expect(
        service.updateStatus(
          301,
          {
            trangThai: TrangThaiBuoiHocDieuChinh.CHUA_DIEN_RA,
            lyDo: 'Khôi phục buổi bù đã hủy',
          },
          dieuPhoi,
        ),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('resolveDispute', () => {
    it('lớp nhóm: người A đã khóa học phí, người B đang PHAN_DOI → DIEU_CHINH_DIEM_DANH cho B vẫn thành công', async () => {
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({
          id: 201,
          lopHocId: 10,
          chiTietBangThuLao: null,
          diemDanh: [],
        })
        .mockResolvedValueOnce(
          taoBuoiLockRow({
            trangThai: TrangThaiBuoiHoc.DA_DIEN_RA,
            chiTietBangThuLao: null,
            diemDanh: [
              {
                id: 455,
                hocVienId: 5,
                nguoiThanhToanId: 7,
                chiTietPhieuHocPhi: {
                  phieuHocPhiId: 50,
                  phieuHocPhi: { trangThai: 'DA_PHAT_HANH' },
                },
              },
              {
                id: 456,
                hocVienId: 6,
                nguoiThanhToanId: 9,
                chiTietPhieuHocPhi: null,
              },
            ],
          }),
        )
        .mockResolvedValueOnce(taoBuoiDetailRow());
      tx.xacNhanBuoiHoc.findUnique.mockResolvedValueOnce({
        id: 89,
        buoiHocId: 201,
        nguoiThanhToanId: 9,
        trangThai: 'PHAN_DOI',
      });

      await service.resolveDispute(
        201,
        9,
        {
          huongXuLy: HuongXuLyPhanDoi.DIEU_CHINH_DIEM_DANH,
          lyDoXuLy: 'Xác minh học viên vắng có phép',
          diemDanh: [
            { hocVienId: 6, trangThai: TrangThaiDiemDanh.VANG_CO_PHEP },
          ],
        },
        dieuPhoi,
      );

      expect(tx.diemDanh.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 456 },
          data: { trangThai: TrangThaiDiemDanh.VANG_CO_PHEP },
        }),
      );
      expect(tx.xacNhanBuoiHoc.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 89 },
          data: expect.objectContaining({
            trangThai: 'DA_XAC_NHAN',
            nhanVienXuLyId: 2,
          }),
        }),
      );
    });

    it('chặn 400 nếu diemDanh chứa hocVienId không thuộc nguoiThanhToanId đang xử lý', async () => {
      tx.buoiHoc.findUnique
        .mockResolvedValueOnce({
          id: 201,
          lopHocId: 10,
          chiTietBangThuLao: null,
          diemDanh: [],
        })
        .mockResolvedValueOnce(
          taoBuoiLockRow({
            trangThai: TrangThaiBuoiHoc.DA_DIEN_RA,
            diemDanh: [
              {
                id: 456,
                hocVienId: 6,
                nguoiThanhToanId: 9,
                chiTietPhieuHocPhi: null,
              },
            ],
          }),
        );
      tx.xacNhanBuoiHoc.findUnique.mockResolvedValueOnce({
        id: 89,
        buoiHocId: 201,
        nguoiThanhToanId: 9,
        trangThai: 'PHAN_DOI',
      });

      await expect(
        service.resolveDispute(
          201,
          9,
          {
            huongXuLy: HuongXuLyPhanDoi.DIEU_CHINH_DIEM_DANH,
            lyDoXuLy: 'Cố tình sửa nhầm học viên khác',
            diemDanh: [{ hocVienId: 5, trangThai: TrangThaiDiemDanh.CO_MAT }],
          },
          dieuPhoi,
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
