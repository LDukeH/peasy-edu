import { BadRequestException } from '@nestjs/common';
import {
  BenNghi,
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiXacNhanBuoiHoc,
} from '../../common/enums/lop-hoc.enum.js';
import {
  ghiDanhHieuLucChoBuoi,
  kiemTraHanHocBu,
  laBangThuLaoDaKhoa,
  laPhieuHocPhiDaKhoa,
  phanLoaiBaoNghi,
  tinhKhungGioBuoiBu,
  tinhTrangThaiXacNhanTongHop,
} from './quy-tac-buoi-hoc.js';

describe('quy-tac-buoi-hoc', () => {
  describe('phanLoaiBaoNghi', () => {
    const nguong = { hocVienGio: 12, giaSuGio: 24 };
    const batDau = new Date('2026-12-20T11:00:00.000Z'); // 18:00 VN

    it('học viên báo trước đúng 12 giờ → NGHI_CO_PHEP', () => {
      const baoNghi = new Date(batDau.getTime() - 12 * 3_600_000);
      expect(
        phanLoaiBaoNghi(batDau, baoNghi, BenNghi.HOC_VIEN, nguong),
      ).toBe(TrangThaiBuoiHoc.NGHI_CO_PHEP);
    });

    it('học viên báo trước 11 giờ 59 phút → NGHI_KHONG_PHEP', () => {
      const baoNghi = new Date(batDau.getTime() - (12 * 60 - 1) * 60_000);
      expect(
        phanLoaiBaoNghi(batDau, baoNghi, BenNghi.HOC_VIEN, nguong),
      ).toBe(TrangThaiBuoiHoc.NGHI_KHONG_PHEP);
    });

    it('gia sư báo trước đúng 24 giờ → NGHI_CO_PHEP', () => {
      const baoNghi = new Date(batDau.getTime() - 24 * 3_600_000);
      expect(phanLoaiBaoNghi(batDau, baoNghi, BenNghi.GIA_SU, nguong)).toBe(
        TrangThaiBuoiHoc.NGHI_CO_PHEP,
      );
    });

    it('gia sư báo trước 23 giờ 59 phút → NGHI_KHONG_PHEP', () => {
      const baoNghi = new Date(batDau.getTime() - (24 * 60 - 1) * 60_000);
      expect(phanLoaiBaoNghi(batDau, baoNghi, BenNghi.GIA_SU, nguong)).toBe(
        TrangThaiBuoiHoc.NGHI_KHONG_PHEP,
      );
    });
  });

  describe('tinhKhungGioBuoiBu', () => {
    it('tự cộng thoiLuongPhutLop khi bỏ trống gioKetThuc', () => {
      const kq = tinhKhungGioBuoiBu({
        ngay: '2026-12-20',
        gioBatDau: '18:00',
        thoiLuongPhutLop: 90,
      });
      expect(kq.batDau.toISOString()).toBe('2026-12-20T11:00:00.000Z');
      expect(kq.ketThuc.toISOString()).toBe('2026-12-20T12:30:00.000Z');
    });

    it('nhận gioKetThuc tường minh hợp lệ', () => {
      const kq = tinhKhungGioBuoiBu({
        ngay: '2026-12-20',
        gioBatDau: '18:00',
        gioKetThuc: '20:00',
        thoiLuongPhutLop: 90,
      });
      expect(kq.ketThuc.getTime() - kq.batDau.getTime()).toBe(120 * 60_000);
    });

    it('ném 400 khi gioKetThuc <= gioBatDau', () => {
      expect(() =>
        tinhKhungGioBuoiBu({
          ngay: '2026-12-20',
          gioBatDau: '18:00',
          gioKetThuc: '18:00',
          thoiLuongPhutLop: 90,
        }),
      ).toThrow(BadRequestException);
    });

    it('ném 400 khi tự cộng thoiLuongPhutLop vượt quá 24:00', () => {
      expect(() =>
        tinhKhungGioBuoiBu({
          ngay: '2026-12-20',
          gioBatDau: '23:00',
          thoiLuongPhutLop: 90,
        }),
      ).toThrow(BadRequestException);
    });
  });

  describe('kiemTraHanHocBu', () => {
    it('chấp nhận đúng ngày thứ 14 sau buổi gốc', () => {
      expect(kiemTraHanHocBu('2026-12-10', '2026-12-24', 14)).toBe(true);
    });

    it('từ chối ngày thứ 15 sau buổi gốc', () => {
      expect(kiemTraHanHocBu('2026-12-10', '2026-12-25', 14)).toBe(false);
    });
  });

  describe('tinhTrangThaiXacNhanTongHop', () => {
    it('trả null khi mảng rỗng', () => {
      expect(tinhTrangThaiXacNhanTongHop([])).toBeNull();
    });

    it('ưu tiên PHAN_DOI > CHUA_XAC_NHAN > DA_XAC_NHAN > TU_DONG_XAC_NHAN', () => {
      expect(
        tinhTrangThaiXacNhanTongHop([
          TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN,
          TrangThaiXacNhanBuoiHoc.PHAN_DOI,
          TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
        ]),
      ).toBe(TrangThaiXacNhanBuoiHoc.PHAN_DOI);

      expect(
        tinhTrangThaiXacNhanTongHop([
          TrangThaiXacNhanBuoiHoc.TU_DONG_XAC_NHAN,
          TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
          TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN,
        ]),
      ).toBe(TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN);

      expect(
        tinhTrangThaiXacNhanTongHop([
          TrangThaiXacNhanBuoiHoc.TU_DONG_XAC_NHAN,
          TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN,
        ]),
      ).toBe(TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN);

      expect(
        tinhTrangThaiXacNhanTongHop([
          TrangThaiXacNhanBuoiHoc.TU_DONG_XAC_NHAN,
        ]),
      ).toBe(TrangThaiXacNhanBuoiHoc.TU_DONG_XAC_NHAN);
    });
  });

  describe('laPhieuHocPhiDaKhoa & laBangThuLaoDaKhoa', () => {
    it('NHAP hoặc null/undefined → false', () => {
      expect(laPhieuHocPhiDaKhoa('NHAP')).toBe(false);
      expect(laPhieuHocPhiDaKhoa(null)).toBe(false);
      expect(laBangThuLaoDaKhoa('NHAP')).toBe(false);
      expect(laBangThuLaoDaKhoa(undefined)).toBe(false);
    });

    it('DA_PHAT_HANH / DA_HUY / DA_CHOT / DA_CHI_TRA → true', () => {
      expect(laPhieuHocPhiDaKhoa('DA_PHAT_HANH')).toBe(true);
      expect(laPhieuHocPhiDaKhoa('DA_HUY')).toBe(true);
      expect(laPhieuHocPhiDaKhoa('DA_THANH_TOAN')).toBe(true);
      expect(laBangThuLaoDaKhoa('DA_CHOT')).toBe(true);
      expect(laBangThuLaoDaKhoa('DA_CHI_TRA')).toBe(true);
    });
  });

  describe('ghiDanhHieuLucChoBuoi', () => {
    const ds = [
      {
        id: 1,
        trangThai: 'DANG_HOC',
        hieuLucTuNgay: new Date('2026-12-10T00:00:00.000Z'),
        hieuLucDenNgay: null,
      },
      {
        id: 2,
        trangThai: 'DA_ROI',
        hieuLucTuNgay: new Date('2026-12-01T00:00:00.000Z'),
        hieuLucDenNgay: new Date('2026-12-15T00:00:00.000Z'),
      },
      {
        id: 3,
        trangThai: 'DA_ROI',
        hieuLucTuNgay: new Date('2026-12-10T00:00:00.000Z'),
        hieuLucDenNgay: null,
      },
    ];

    it('HOC_THU nhận mọi DANG_HOC kể cả ngayBuoi < hieuLucTuNgay', () => {
      const kq = ghiDanhHieuLucChoBuoi(ds, LoaiBuoiHoc.HOC_THU, '2026-12-05');
      expect(kq.map((g) => g.id)).toEqual([1]);
    });

    it('THUONG nhận DANG_HOC trong hiệu lực và DA_ROI khi ngayBuoi < hieuLucDenNgay', () => {
      const kq1 = ghiDanhHieuLucChoBuoi(ds, LoaiBuoiHoc.THUONG, '2026-12-14');
      expect(kq1.map((g) => g.id)).toEqual([1, 2]);

      const kq2 = ghiDanhHieuLucChoBuoi(ds, LoaiBuoiHoc.THUONG, '2026-12-15');
      expect(kq2.map((g) => g.id)).toEqual([1]);
    });
  });
});
