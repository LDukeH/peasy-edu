import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../../common/auth/auth-user.js';
import {
  LoaiDongLop,
  NhomLyDoDongLop,
  NhomLyDoTamDung,
  TrangThaiLopHoc,
} from '../../common/enums/lop-hoc.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import {
  dauNgayVietNam,
  ngayGioVietNamSangDate,
  ngaySangDate,
} from '../../common/ngay-gio.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { ClassLifecycleService } from './class-lifecycle.service.js';

const dieuPhoi: AuthUser = { id: 2, vaiTro: VaiTro.DIEU_PHOI };

/** Bây giờ = 21/12/2026 10:00 giờ Việt Nam. */
const BAY_GIO = ngayGioVietNamSangDate('2026-12-21', '10:00');

const THAM_SO = [
  { ma: 'lop_tam_dung_toi_da_ngay', giaTri: 30 },
  {
    ma: 'hoc_vien_vang_khong_phep_phan_tram',
    giaTri: { hocPhi: 50, thuLao: 50 },
  },
  { ma: 'hoc_thu_khong_dat_thu_lao_phan_tram', giaTri: 50 },
  { ma: 'buoi_hoc_han_xu_ly_gio', giaTri: { phuHuynhXacNhan: 48 } },
  { ma: 'tai_chinh_lich_theo_thang', giaTri: { hanThanhToan: 10 } },
];

let idBuoi = 500;
function buoiRow(
  ngay: string,
  gio: string,
  overrides: Record<string, unknown> = {},
) {
  const id = idBuoi++;
  const batDau = ngayGioVietNamSangDate(ngay, gio);
  return {
    id,
    ma: `BH000${id}`,
    thoiGianBatDau: batDau,
    thoiGianKetThuc: new Date(batDau.getTime() + 90 * 60_000),
    loai: 'THUONG',
    trangThai: 'DA_DIEN_RA',
    benNghi: null,
    ketQuaHocThu: null,
    diemDanh: [
      { ghiDanhId: 31, trangThai: 'CO_MAT', chiTietPhieuHocPhi: null },
    ],
    ...overrides,
  };
}

const GHI_DANH_ROW = {
  id: 31,
  trangThai: 'DANG_HOC',
  hieuLucTuNgay: ngaySangDate('2026-11-01'),
  hieuLucDenNgay: null,
  gia: [{ hieuLucTuNgay: ngaySangDate('2026-11-01'), hocPhiMoiBuoi: 300_000 }],
};

function createMocks(lop: { trangThai: string } | null) {
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([]),
    lopHoc: {
      findUnique: vi
        .fn()
        .mockResolvedValue(lop ? { id: 12, ma: 'LP00012', ...lop } : null),
      update: vi.fn().mockResolvedValue({}),
    },
    buoiHoc: {
      findMany: vi.fn().mockResolvedValue([]),
      updateMany: vi
        .fn()
        .mockImplementation(({ where }: { where: { id: { in: number[] } } }) =>
          Promise.resolve({ count: where.id.in.length }),
        ),
    },
    ghiDanh: {
      findMany: vi.fn().mockResolvedValue([]),
      update: vi.fn().mockResolvedValue({}),
    },
    phanCong: {
      findMany: vi.fn().mockResolvedValue([]),
      update: vi.fn().mockResolvedValue({}),
      count: vi.fn().mockResolvedValue(1),
    },
    lichHocCoDinh: {
      findMany: vi.fn().mockResolvedValue([]),
      update: vi.fn().mockResolvedValue({}),
      count: vi.fn().mockResolvedValue(2),
    },
    thamSoNghiepVu: { findMany: vi.fn().mockResolvedValue(THAM_SO) },
    nhatKyThayDoi: {
      create: vi.fn().mockResolvedValue({}),
      createMany: vi.fn().mockResolvedValue({ count: 2 }),
    },
  };
  const transaction = vi.fn((fn: (client: typeof tx) => unknown) => fn(tx));
  const prisma = {
    ...tx,
    $transaction: transaction,
  } as unknown as PrismaService;
  return { tx, transaction, service: new ClassLifecycleService(prisma) };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(BAY_GIO);
});
afterEach(() => {
  vi.useRealTimers();
});

describe('ClassLifecycleService', () => {
  describe('pause / previewPause', () => {
    const body = {
      nhomLyDo: NhomLyDoTamDung.HOC_VIEN_NGHI_DAI_NGAY,
      tuNgay: '2026-12-21',
      ngayHocLai: '2027-01-04',
      lyDo: 'Gia đình về quê dịp Tết dương lịch',
    };

    it('404 khi không có lớp, 409 khi lớp không ở DANG_HOC (không ghi gì)', async () => {
      const khongCo = createMocks(null);
      await expect(khongCo.service.pause(99, body, dieuPhoi)).rejects.toThrow(
        NotFoundException,
      );

      const tamDung = createMocks({ trangThai: 'TAM_DUNG' });
      await expect(tamDung.service.pause(12, body, dieuPhoi)).rejects.toThrow(
        ConflictException,
      );
      await expect(tamDung.service.previewPause(12, body)).rejects.toThrow(
        /DANG_HOC/,
      );
      expect(tamDung.tx.lopHoc.update).not.toHaveBeenCalled();
      expect(tamDung.tx.buoiHoc.updateMany).not.toHaveBeenCalled();
    });

    it('khóa lớp, hủy buổi chưa bắt đầu từ tuNgay, chuyển TAM_DUNG và lưu đợt tạm dừng vào nhật ký', async () => {
      const { tx, service } = createMocks({ trangThai: 'DANG_HOC' });
      const daBatDau = buoiRow('2026-12-21', '08:00', {
        trangThai: 'CHUA_DIEN_RA',
      });
      const chieuNay = buoiRow('2026-12-21', '18:00', {
        trangThai: 'CHUA_DIEN_RA',
      });
      const sauHocLai = buoiRow('2027-01-07', '18:00', {
        trangThai: 'CHUA_DIEN_RA',
      });
      tx.buoiHoc.findMany.mockResolvedValue([daBatDau, chieuNay, sauHocLai]);

      const res = await service.pause(12, body, dieuPhoi);

      expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
      expect(tx.buoiHoc.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            lopHocId: 12,
            trangThai: 'CHUA_DIEN_RA',
            loai: { in: ['THUONG', 'HOC_BU'] },
            thoiGianBatDau: { gte: dauNgayVietNam('2026-12-21') },
          },
        }),
      );
      expect(tx.buoiHoc.updateMany).toHaveBeenCalledWith({
        where: {
          id: { in: [chieuNay.id, sauHocLai.id] },
          trangThai: 'CHUA_DIEN_RA',
        },
        data: { trangThai: 'HUY' },
      });
      expect(tx.lopHoc.update).toHaveBeenCalledWith({
        where: { id: 12 },
        data: { trangThai: 'TAM_DUNG', lyDoTamDungHoacHuy: body.lyDo },
      });
      const nhatKy = tx.nhatKyThayDoi.createMany.mock.calls[0][0].data;
      expect(nhatKy).toEqual([
        expect.objectContaining({
          hanhDong: 'TAM_DUNG_LOP',
          maBanGhi: 'LP00012',
          truong: 'trangThai',
          giaTriCu: 'DANG_HOC',
          giaTriMoi: 'TAM_DUNG',
        }),
        expect.objectContaining({
          hanhDong: 'TAM_DUNG_LOP',
          truong: 'tamDung',
          giaTriMoi: {
            nhomLyDo: 'HOC_VIEN_NGHI_DAI_NGAY',
            tuNgay: '2026-12-21',
            ngayHocLaiDuKien: '2027-01-04',
            soNgayToiDa: 30,
            soBuoiDaHuy: 2,
          },
          lyDo: body.lyDo,
        }),
      ]);
      expect(res).toEqual({
        lopHocId: 12,
        maLopHoc: 'LP00012',
        trangThai: TrangThaiLopHoc.TAM_DUNG,
        soBuoiDaHuy: 2,
        tamDung: {
          nhomLyDo: NhomLyDoTamDung.HOC_VIEN_NGHI_DAI_NGAY,
          lyDo: body.lyDo,
          tuNgay: '2026-12-21',
          ngayHocLaiDuKien: '2027-01-04',
          soNgayDuKien: 14,
          soNgayDaTamDung: 0,
          quaHanHocLai: false,
          quaHanToiDa: false,
        },
      });
    });

    it('đọc giới hạn ngày từ tham số lop_tam_dung_toi_da_ngay và chặn 400 trước khi ghi', async () => {
      const { tx, service } = createMocks({ trangThai: 'DANG_HOC' });
      tx.thamSoNghiepVu.findMany.mockResolvedValue([
        { ma: 'lop_tam_dung_toi_da_ngay', giaTri: 10 },
      ]);
      await expect(service.pause(12, body, dieuPhoi)).rejects.toThrow(
        /14 ngày vượt giới hạn 10/,
      );
      expect(tx.buoiHoc.updateMany).not.toHaveBeenCalled();
      expect(tx.nhatKyThayDoi.createMany).not.toHaveBeenCalled();
    });

    it('không có buổi nào để hủy thì không gọi updateMany', async () => {
      const { tx, service } = createMocks({ trangThai: 'DANG_HOC' });
      const res = await service.pause(12, body, dieuPhoi);
      expect(tx.buoiHoc.updateMany).not.toHaveBeenCalled();
      expect(res.soBuoiDaHuy).toBe(0);
    });

    it('previewPause liệt kê buổi sẽ hủy kèm cờ trong khoảng tạm dừng, không ghi dữ liệu', async () => {
      const { tx, transaction, service } = createMocks({
        trangThai: 'DANG_HOC',
      });
      const trong = buoiRow('2026-12-24', '18:00', {
        trangThai: 'CHUA_DIEN_RA',
      });
      const sau = buoiRow('2027-01-04', '18:00', { trangThai: 'CHUA_DIEN_RA' });
      tx.buoiHoc.findMany.mockResolvedValue([sau, trong]);

      const res = await service.previewPause(12, {
        tuNgay: '2026-12-21',
        ngayHocLai: '2027-01-04',
      });

      expect(res).toMatchObject({
        soNgayTamDung: 14,
        soNgayToiDa: 30,
        buoiSeHuy: [
          { id: trong.id, trongThoiGianTamDung: true },
          { id: sau.id, trongThoiGianTamDung: false },
        ],
      });
      expect(transaction).not.toHaveBeenCalled();
      expect(tx.buoiHoc.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('resume', () => {
    it('409 khi lớp không ở TAM_DUNG', async () => {
      const { service } = createMocks({ trangThai: 'DANG_HOC' });
      await expect(service.resume(12, {}, dieuPhoi)).rejects.toThrow(
        ConflictException,
      );
    });

    it('chặn 400 khi ngày học lại đã qua', async () => {
      const { tx, service } = createMocks({ trangThai: 'TAM_DUNG' });
      await expect(
        service.resume(12, { ngayHocLai: '2026-12-20' }, dieuPhoi),
      ).rejects.toThrow(BadRequestException);
      expect(tx.lopHoc.update).not.toHaveBeenCalled();
    });

    it('mặc định học lại hôm nay, xóa lý do tạm dừng, báo có thể sinh buổi khi còn lịch + phân công chính', async () => {
      const { tx, service } = createMocks({ trangThai: 'TAM_DUNG' });

      const res = await service.resume(
        12,
        { ghiChu: 'Phụ huynh đã thanh toán phiếu quá hạn' },
        dieuPhoi,
      );

      expect(tx.lopHoc.update).toHaveBeenCalledWith({
        where: { id: 12 },
        data: { trangThai: 'DANG_HOC', lyDoTamDungHoacHuy: null },
      });
      expect(tx.nhatKyThayDoi.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          hanhDong: 'HOC_LAI_LOP',
          giaTriCu: 'TAM_DUNG',
          giaTriMoi: 'DANG_HOC',
          lyDo: 'Học lại từ 2026-12-21: Phụ huynh đã thanh toán phiếu quá hạn',
        }),
      });
      expect(res).toEqual({
        lopHocId: 12,
        maLopHoc: 'LP00012',
        trangThai: TrangThaiLopHoc.DANG_HOC,
        ngayHocLai: '2026-12-21',
        coTheSinhBuoi: true,
      });
    });

    it('coTheSinhBuoi = false khi lớp không còn lịch cố định hiệu lực', async () => {
      const { tx, service } = createMocks({ trangThai: 'TAM_DUNG' });
      tx.lichHocCoDinh.count.mockResolvedValue(0);
      const res = await service.resume(
        12,
        { ngayHocLai: '2027-01-04' },
        dieuPhoi,
      );
      expect(res).toMatchObject({
        ngayHocLai: '2027-01-04',
        coTheSinhBuoi: false,
      });
    });
  });

  describe('close / previewClosure', () => {
    const huy = {
      loai: LoaiDongLop.HUY,
      nhomLyDo: NhomLyDoDongLop.PHU_HUYNH_DUNG,
      lyDo: 'Phụ huynh đề nghị dừng lớp để điều chỉnh kế hoạch học tập',
    };

    it('409 khi trạng thái không cho phép loại đóng (KET_THUC từ TAM_DUNG, mọi loại từ HOC_THU)', async () => {
      const tamDung = createMocks({ trangThai: 'TAM_DUNG' });
      await expect(
        tamDung.service.close(
          12,
          {
            ...huy,
            loai: LoaiDongLop.KET_THUC,
            nhomLyDo: NhomLyDoDongLop.DAT_MUC_TIEU,
          },
          dieuPhoi,
        ),
      ).rejects.toThrow(/TAM_DUNG sang KET_THUC/);

      const hocThu = createMocks({ trangThai: 'HOC_THU' });
      await expect(hocThu.service.close(12, huy, dieuPhoi)).rejects.toThrow(
        ConflictException,
      );
      expect(hocThu.tx.buoiHoc.findMany).not.toHaveBeenCalled();
    });

    it('409 kèm lý do khi còn buổi chưa chốt, không ghi gì', async () => {
      const { tx, service } = createMocks({ trangThai: 'DANG_HOC' });
      const choXacNhan = buoiRow('2026-12-17', '18:00', {
        trangThai: 'CHO_XAC_NHAN',
      });
      tx.buoiHoc.findMany.mockResolvedValue([
        buoiRow('2026-12-15', '18:00'),
        choXacNhan,
      ]);
      tx.ghiDanh.findMany.mockResolvedValue([GHI_DANH_ROW]);

      await expect(service.close(12, huy, dieuPhoi)).rejects.toThrow(
        new RegExp(`Còn 1 buổi chưa chốt.*${choXacNhan.ma}`),
      );
      expect(tx.buoiHoc.updateMany).not.toHaveBeenCalled();
      expect(tx.ghiDanh.update).not.toHaveBeenCalled();
      expect(tx.lopHoc.update).not.toHaveBeenCalled();
    });

    it('HUY từ DANG_HOC: hủy buổi tương lai, đóng ghi danh/phân công/lịch ở ngày cuối + 1, lưu lý do và nhật ký', async () => {
      const { tx, service } = createMocks({ trangThai: 'DANG_HOC' });
      const b1 = buoiRow('2026-12-15', '18:00');
      const b2 = buoiRow('2026-12-18', '18:00');
      const t1 = buoiRow('2026-12-22', '18:00', {
        trangThai: 'CHUA_DIEN_RA',
        diemDanh: [],
      });
      const t2 = buoiRow('2026-12-25', '18:00', {
        trangThai: 'CHUA_DIEN_RA',
        diemDanh: [],
      });
      tx.buoiHoc.findMany.mockResolvedValue([b1, b2, t1, t2]);
      tx.ghiDanh.findMany.mockResolvedValue([
        GHI_DANH_ROW,
        {
          ...GHI_DANH_ROW,
          id: 32,
          trangThai: 'DA_ROI',
          hieuLucDenNgay: ngaySangDate('2026-12-01'),
        },
      ]);
      tx.phanCong.findMany.mockResolvedValue([
        { id: 21, hieuLucTuNgay: ngaySangDate('2026-11-01') },
      ]);
      tx.lichHocCoDinh.findMany.mockResolvedValue([
        { id: 41, hieuLucTuNgay: ngaySangDate('2026-11-01') },
        { id: 42, hieuLucTuNgay: ngaySangDate('2026-12-28') },
      ]);

      const res = await service.close(12, huy, dieuPhoi);

      // Ngày học cuối mặc định = buổi đã diễn ra gần nhất (18/12) → mốc đóng 19/12.
      expect(tx.buoiHoc.updateMany).toHaveBeenCalledWith({
        where: { id: { in: [t1.id, t2.id] }, trangThai: 'CHUA_DIEN_RA' },
        data: { trangThai: 'HUY' },
      });
      expect(tx.ghiDanh.update).toHaveBeenCalledTimes(1);
      expect(tx.ghiDanh.update).toHaveBeenCalledWith({
        where: { id: 31 },
        data: {
          trangThai: 'DA_ROI',
          hieuLucDenNgay: ngaySangDate('2026-12-19'),
        },
      });
      const conHieuLucSauMoc = {
        OR: [
          { hieuLucDenNgay: null },
          { hieuLucDenNgay: { gt: ngaySangDate('2026-12-19') } },
        ],
      };
      expect(tx.phanCong.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { lopHocId: 12, ...conHieuLucSauMoc },
        }),
      );
      expect(tx.phanCong.update).toHaveBeenCalledWith({
        where: { id: 21 },
        data: {
          lyDoKetThuc: huy.lyDo,
          hieuLucDenNgay: ngaySangDate('2026-12-19'),
        },
      });
      // Lịch bắt đầu sau mốc đóng không thu hẹp được (CHECK den > tu) → giữ nguyên.
      expect(tx.lichHocCoDinh.update).toHaveBeenCalledTimes(1);
      expect(tx.lichHocCoDinh.update).toHaveBeenCalledWith({
        where: { id: 41 },
        data: { hieuLucDenNgay: ngaySangDate('2026-12-19') },
      });
      expect(tx.lopHoc.update).toHaveBeenCalledWith({
        where: { id: 12 },
        data: { trangThai: 'HUY', lyDoTamDungHoacHuy: huy.lyDo },
      });
      expect(tx.nhatKyThayDoi.createMany.mock.calls[0][0].data).toEqual([
        expect.objectContaining({
          hanhDong: 'HUY_LOP',
          truong: 'trangThai',
          giaTriCu: 'DANG_HOC',
          giaTriMoi: 'HUY',
        }),
        expect.objectContaining({
          hanhDong: 'HUY_LOP',
          truong: 'dongLop',
          giaTriMoi: {
            loai: 'HUY',
            nhomLyDo: 'PHU_HUYNH_DUNG',
            ngayHocCuoi: '2026-12-18',
            soBuoiDaHuy: 2,
            soGhiDanhDaDong: 1,
            tongHocPhi: 600_000,
          },
        }),
      ]);
      expect(res).toEqual({
        lopHocId: 12,
        maLopHoc: 'LP00012',
        trangThaiCu: TrangThaiLopHoc.DANG_HOC,
        trangThai: TrangThaiLopHoc.HUY,
        nhomLyDo: NhomLyDoDongLop.PHU_HUYNH_DUNG,
        ngayHocCuoi: '2026-12-18',
        soBuoiDaHuy: 2,
        soGhiDanhDaDong: 1,
        tongHocPhi: 600_000,
      });
    });

    it('KET_THUC ngay ngày mở lớp chưa có buổi nào: ghi danh chỉ chuyển DA_ROI, không đặt hieuLucDenNgay vi phạm CHECK', async () => {
      const { tx, service } = createMocks({ trangThai: 'DANG_HOC' });
      tx.ghiDanh.findMany.mockResolvedValue([
        { ...GHI_DANH_ROW, hieuLucTuNgay: ngaySangDate('2026-12-22') },
      ]);
      tx.phanCong.findMany.mockResolvedValue([
        { id: 21, hieuLucTuNgay: ngaySangDate('2026-12-22') },
      ]);

      const res = await service.close(
        12,
        {
          loai: LoaiDongLop.KET_THUC,
          nhomLyDo: NhomLyDoDongLop.HET_KE_HOACH,
          lyDo: 'Hết kế hoạch',
        },
        dieuPhoi,
      );

      expect(tx.ghiDanh.update).toHaveBeenCalledWith({
        where: { id: 31 },
        data: { trangThai: 'DA_ROI' },
      });
      expect(tx.phanCong.update).toHaveBeenCalledWith({
        where: { id: 21 },
        data: { lyDoKetThuc: 'Hết kế hoạch' },
      });
      expect(res).toMatchObject({
        trangThai: TrangThaiLopHoc.KET_THUC,
        ngayHocCuoi: '2026-12-21',
        soBuoiDaHuy: 0,
        tongHocPhi: 0,
      });
      expect(
        tx.nhatKyThayDoi.createMany.mock.calls[0][0].data[0],
      ).toMatchObject({ hanhDong: 'KET_THUC_LOP', giaTriMoi: 'KET_THUC' });
    });

    it('chặn 400 khi ngày học cuối sau hôm nay', async () => {
      const { tx, service } = createMocks({ trangThai: 'DANG_HOC' });
      await expect(
        service.close(12, { ...huy, ngayHocCuoi: '2026-12-22' }, dieuPhoi),
      ).rejects.toThrow(BadRequestException);
      expect(tx.lopHoc.update).not.toHaveBeenCalled();
    });

    it('previewClosure trả bảng quyết toán, buổi sẽ hủy và loại đóng được phép mà không mở giao dịch', async () => {
      const { tx, transaction, service } = createMocks({
        trangThai: 'TAM_DUNG',
      });
      const daVaoPhieu = buoiRow('2026-11-20', '18:00', {
        diemDanh: [
          {
            ghiDanhId: 31,
            trangThai: 'CO_MAT',
            chiTietPhieuHocPhi: { phieuHocPhi: { trangThai: 'DA_PHAT_HANH' } },
          },
        ],
      });
      const trongPhieuNhap = buoiRow('2026-12-01', '18:00', {
        diemDanh: [
          {
            ghiDanhId: 31,
            trangThai: 'CO_MAT',
            chiTietPhieuHocPhi: { phieuHocPhi: { trangThai: 'NHAP' } },
          },
        ],
      });
      const hvNghi = buoiRow('2026-12-04', '18:00', {
        trangThai: 'NGHI_KHONG_PHEP',
        benNghi: 'HOC_VIEN',
        diemDanh: [],
      });
      const tuongLai = buoiRow('2027-01-05', '18:00', {
        trangThai: 'CHUA_DIEN_RA',
        diemDanh: [],
      });
      tx.buoiHoc.findMany.mockResolvedValue([
        daVaoPhieu,
        trongPhieuNhap,
        hvNghi,
        tuongLai,
      ]);
      tx.ghiDanh.findMany.mockResolvedValue([GHI_DANH_ROW]);

      const res = await service.previewClosure(12, {});

      expect(transaction).not.toHaveBeenCalled();
      expect(res).toMatchObject({
        trangThai: TrangThaiLopHoc.TAM_DUNG,
        loaiDongDuocPhep: [LoaiDongLop.HUY],
        ngayHocCuoi: '2026-12-04',
        ngayHocCuoiGoiY: '2026-12-04',
        ngayXuLy: '2026-12-21',
        tongHocPhi: 450_000,
        soBuoiDaVaoPhieu: 1,
        buoiChuaChot: [],
        buoiSeHuy: [{ id: tuongLai.id, trangThai: 'CHUA_DIEN_RA' }],
        coTheDong: true,
        lyDoKhongTheDong: null,
      });
      expect(res.nhomBuoi.map((n) => [n.nhom, n.soBuoi, n.hocPhi])).toEqual([
        ['DA_DIEN_RA', 1, 300_000],
        ['HOC_THU_DAT', 0, 0],
        ['HOC_THU_KHONG_DAT', 0, 0],
        ['HOC_VIEN_NGHI_KHONG_PHEP', 1, 150_000],
        ['GIA_SU_NGHI_KHONG_PHEP', 0, 0],
        ['NGHI_CO_PHEP', 0, 0],
      ]);
    });
  });
});
