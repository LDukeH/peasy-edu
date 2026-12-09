import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../../common/auth/auth-user.js';
import {
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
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

describe('SessionsService', () => {
  const prisma = {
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
  const classSchedulesService = {
    kiemTraTrungLichTrongTx: vi.fn().mockResolvedValue([]),
  };

  let service: SessionsService;

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.buoiHoc.updateMany.mockResolvedValue({ count: 0 });
    prisma.xacNhanBuoiHoc.updateMany.mockResolvedValue({ count: 0 });
    prisma.thamSoNghiepVu.findMany.mockResolvedValue([
      {
        ma: 'buoi_hoc_han_xu_ly_gio',
        giaTri: { giaSuCapNhat: 24, phuHuynhXacNhan: 48, nhanVienXacMinh: 72 },
      },
    ]);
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
      expect(JSON.stringify(findArg.where)).not.toContain('"giaSuThucDayId":999');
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
});
