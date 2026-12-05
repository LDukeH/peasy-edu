import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  DoiTuongTrungLich,
  LoaiCanhBaoLich,
  LoaiTaoLop,
} from '../../common/enums/lop-hoc.enum.js';
import { HinhThucHoc } from '../../common/enums/yeu-cau.enum.js';
import { ngayGioVietNamSangDate } from '../../common/ngay-gio.js';
import {
  chuanHoaDiaDiem,
  kiemTraBoLichCoDinh,
  kiemTraThongSoTaoLop,
  kiemTraTrungLichVaDem,
  sinhSlotBuoiHoc,
} from './quy-tac-lop-hoc.js';

describe('quy-tac-lop-hoc (pure rules)', () => {
  describe('chuanHoaDiaDiem', () => {
    it('chuẩn hóa chữ thường, trim và gộp nhiều khoảng trắng', () => {
      expect(chuanHoaDiaDiem('  123  Nguyễn   Văn Cừ, Q.5  ')).toBe(
        '123 nguyễn văn cừ, q.5',
      );
      expect(chuanHoaDiaDiem(null)).toBe('');
    });
  });

  describe('kiemTraThongSoTaoLop', () => {
    const yeuCauBase = {
      hinhThuc: HinhThucHoc.TAI_NHA,
      diaChi: '123 Nguyễn Văn Cừ, Q.5',
      soBuoiMoiTuan: 2,
      thoiLuongPhut: 90,
    };

    it('chấp nhận khi thuLaoMoiBuoi <= hocPhiMoiBuoi * soHocVien (biên bằng nhau)', () => {
      const kq = kiemTraThongSoTaoLop({
        loaiTao: LoaiTaoLop.CHINH_THUC,
        hocPhiMoiBuoi: 150_000,
        thuLaoMoiBuoi: 300_000,
        soHocVien: 2,
        ngayBatDau: '2026-12-07',
        yeuCau: yeuCauBase,
      });
      expect(kq.hinhThuc).toBe(HinhThucHoc.TAI_NHA);
      expect(kq.diaDiem).toBe('123 Nguyễn Văn Cừ, Q.5');
      expect(kq.urlHocOnline).toBeNull();
      expect(kq.thoiLuongPhut).toBe(90);
      expect(kq.buoiHocThu).toBeNull();
    });

    it('chặn 400 khi thuLaoMoiBuoi > hocPhiMoiBuoi * soHocVien', () => {
      expect(() =>
        kiemTraThongSoTaoLop({
          loaiTao: LoaiTaoLop.CHINH_THUC,
          hocPhiMoiBuoi: 150_000,
          thuLaoMoiBuoi: 300_001,
          soHocVien: 2,
          ngayBatDau: '2026-12-07',
          yeuCau: yeuCauBase,
        }),
      ).toThrow(BadRequestException);
    });

    it('chặn 400 khi thoiLuongPhut kế thừa từ yêu cầu nằm ngoài [60, 90, 120, 150, 180]', () => {
      expect(() =>
        kiemTraThongSoTaoLop({
          loaiTao: LoaiTaoLop.CHINH_THUC,
          hocPhiMoiBuoi: 200_000,
          thuLaoMoiBuoi: 150_000,
          soHocVien: 1,
          ngayBatDau: '2026-12-07',
          yeuCau: { ...yeuCauBase, thoiLuongPhut: 75 },
        }),
      ).toThrow(BadRequestException);
    });

    it('chặn 400 khi thiếu diaDiem cho TAI_NHA hoặc thiếu urlHocOnline cho ONLINE', () => {
      expect(() =>
        kiemTraThongSoTaoLop({
          loaiTao: LoaiTaoLop.CHINH_THUC,
          hocPhiMoiBuoi: 200_000,
          thuLaoMoiBuoi: 150_000,
          soHocVien: 1,
          ngayBatDau: '2026-12-07',
          yeuCau: { ...yeuCauBase, diaChi: null },
        }),
      ).toThrow(BadRequestException);

      expect(() =>
        kiemTraThongSoTaoLop({
          loaiTao: LoaiTaoLop.CHINH_THUC,
          hocPhiMoiBuoi: 200_000,
          thuLaoMoiBuoi: 150_000,
          soHocVien: 1,
          hinhThuc: HinhThucHoc.ONLINE,
          ngayBatDau: '2026-12-07',
          yeuCau: yeuCauBase,
        }),
      ).toThrow(BadRequestException);
    });

    it('chặn 400 khi ngayKetThucDuKien < ngayBatDau', () => {
      expect(() =>
        kiemTraThongSoTaoLop({
          loaiTao: LoaiTaoLop.CHINH_THUC,
          hocPhiMoiBuoi: 200_000,
          thuLaoMoiBuoi: 150_000,
          soHocVien: 1,
          ngayBatDau: '2026-12-10',
          ngayKetThucDuKien: '2026-12-09',
          yeuCau: yeuCauBase,
        }),
      ).toThrow(BadRequestException);
    });

    it('tự tính gioKetThuc của buoiHocThu theo thoiLuongPhut và chặn qua nửa đêm', () => {
      const kq = kiemTraThongSoTaoLop({
        loaiTao: LoaiTaoLop.HOC_THU,
        hocPhiMoiBuoi: 200_000,
        thuLaoMoiBuoi: 150_000,
        soHocVien: 1,
        ngayBatDau: '2026-12-07',
        buoiHocThu: { ngay: '2026-12-07', gioBatDau: '18:00' },
        yeuCau: yeuCauBase,
      });
      expect(kq.buoiHocThu?.batDau.toISOString()).toBe(
        '2026-12-07T11:00:00.000Z',
      );
      expect(kq.buoiHocThu?.ketThuc.toISOString()).toBe(
        '2026-12-07T12:30:00.000Z',
      );

      expect(() =>
        kiemTraThongSoTaoLop({
          loaiTao: LoaiTaoLop.HOC_THU,
          hocPhiMoiBuoi: 200_000,
          thuLaoMoiBuoi: 150_000,
          soHocVien: 1,
          ngayBatDau: '2026-12-07',
          buoiHocThu: { ngay: '2026-12-07', gioBatDau: '23:00' },
          yeuCau: yeuCauBase,
        }),
      ).toThrow(BadRequestException);
    });
  });

  describe('kiemTraBoLichCoDinh', () => {
    it('chấp nhận bộ lịch hợp lệ kể cả 2 khung chạm mép cùng thứ', () => {
      expect(() =>
        kiemTraBoLichCoDinh(
          [
            { thu: 2, gioBatDau: '18:00', gioKetThuc: '19:30' },
            { thu: 2, gioBatDau: '19:30', gioKetThuc: '21:00' },
          ],
          2,
          90,
        ),
      ).not.toThrow();
    });

    it('chặn 400 khi sai số buổi, sai thời lượng hoặc chồng giờ cùng thứ', () => {
      expect(() =>
        kiemTraBoLichCoDinh(
          [{ thu: 2, gioBatDau: '18:00', gioKetThuc: '19:30' }],
          2,
          90,
        ),
      ).toThrow(BadRequestException);

      expect(() =>
        kiemTraBoLichCoDinh(
          [
            { thu: 2, gioBatDau: '18:00', gioKetThuc: '20:00' },
            { thu: 4, gioBatDau: '18:00', gioKetThuc: '19:30' },
          ],
          2,
          90,
        ),
      ).toThrow(BadRequestException);

      expect(() =>
        kiemTraBoLichCoDinh(
          [
            { thu: 2, gioBatDau: '18:00', gioKetThuc: '19:30' },
            { thu: 2, gioBatDau: '19:00', gioKetThuc: '20:30' },
          ],
          2,
          90,
        ),
      ).toThrow(BadRequestException);
    });
  });

  describe('sinhSlotBuoiHoc', () => {
    it('sinh đúng 8 buổi cho 4 tuần theo thứ ISO 1..7 giờ VN và tôn trọng hieuLucTuNgay', () => {
      // 2026-12-07 là Thứ Hai (ISO thu = 1), 2026-12-09 là Thứ Tư (ISO thu = 3)
      const { denNgay, slots } = sinhSlotBuoiHoc(
        [
          {
            id: 1,
            thu: 1,
            gioBatDau: '18:00',
            gioKetThuc: '19:30',
            hieuLucTuNgay: '2026-12-07',
          },
          {
            id: 2,
            thu: 3,
            gioBatDau: '18:00',
            gioKetThuc: '19:30',
            hieuLucTuNgay: '2026-12-10', // bỏ qua 2026-12-09
          },
        ],
        '2026-12-07',
        4,
      );
      expect(denNgay).toBe('2027-01-03');
      expect(slots).toHaveLength(7); // 4 buổi T2 + 3 buổi T4 (bỏ T4 đầu tiên vì < 2026-12-10)
      expect(slots[0].thoiGianBatDau.toISOString()).toBe(
        '2026-12-07T11:00:00.000Z',
      );
      expect(slots[0].thoiGianKetThuc.toISOString()).toBe(
        '2026-12-07T12:30:00.000Z',
      );
      expect(slots[slots.length - 1].thoiGianBatDau.toISOString()).toBe(
        '2026-12-30T11:00:00.000Z',
      );
    });
  });

  describe('kiemTraTrungLichVaDem (S05)', () => {
    const giaSu = { id: 16, hoTen: 'Vũ Ngọc Hân' };
    const hocVienMap = new Map([[5, { id: 5, hoTen: 'Nguyễn Gia Bảo' }]]);
    const slotBase = {
      thoiGianBatDau: ngayGioVietNamSangDate('2026-12-07', '18:00'),
      thoiGianKetThuc: ngayGioVietNamSangDate('2026-12-07', '19:30'),
    };

    it('phát hiện trùng cứng GIA_SU (chồng một phần) và HOC_VIEN (khác gia sư)', () => {
      const kq = kiemTraTrungLichVaDem({
        slots: [slotBase],
        buoiGiaSu: [
          {
            id: 101,
            ma: 'BH000101',
            lopHocId: 9,
            maLopHoc: 'LP00009',
            hinhThuc: HinhThucHoc.ONLINE,
            diaDiem: null,
            thoiGianBatDau: ngayGioVietNamSangDate('2026-12-07', '19:00'),
            thoiGianKetThuc: ngayGioVietNamSangDate('2026-12-07', '20:30'),
          },
        ],
        buoiHocVien: [
          {
            hocVienId: 5,
            id: 102,
            ma: 'BH000102',
            lopHocId: 10,
            maLopHoc: 'LP00010',
            thoiGianBatDau: ngayGioVietNamSangDate('2026-12-07', '17:30'),
            thoiGianKetThuc: ngayGioVietNamSangDate('2026-12-07', '18:30'),
          },
        ],
        giaSu,
        hocVienMap,
        hinhThucLop: HinhThucHoc.TAI_NHA,
        diaDiemLop: '123 Nguyễn Văn Cừ, Q.5',
        demPhut: 30,
      });

      expect(kq.xungDot).toHaveLength(2);
      expect(kq.xungDot[0]).toMatchObject({
        doiTuong: DoiTuongTrungLich.GIA_SU,
        doiTuongId: 16,
        buoiHocId: 101,
        maBuoiHoc: 'BH000101',
      });
      expect(kq.xungDot[1]).toMatchObject({
        doiTuong: DoiTuongTrungLich.HOC_VIEN,
        doiTuongId: 5,
        buoiHocId: 102,
        maBuoiHoc: 'BH000102',
      });
    });

    it('KHÔNG coi chạm mép là trùng cứng, nhưng phát cảnh báo đệm < 30p (2 chiều) khi cả 2 TAI_NHA khác địa điểm', () => {
      const kq = kiemTraTrungLichVaDem({
        slots: [slotBase],
        buoiGiaSu: [
          {
            id: 201,
            ma: 'BH000201',
            lopHocId: 8,
            maLopHoc: 'LP00008',
            hinhThuc: HinhThucHoc.TAI_NHA,
            diaDiem: '45 Lý Tự Trọng, Q.1',
            thoiGianBatDau: ngayGioVietNamSangDate('2026-12-07', '16:15'),
            thoiGianKetThuc: ngayGioVietNamSangDate('2026-12-07', '17:45'), // cách 15 phút trước
          },
          {
            id: 202,
            ma: 'BH000202',
            lopHocId: 9,
            maLopHoc: 'LP00009',
            hinhThuc: HinhThucHoc.TAI_NHA,
            diaDiem: '99 Trần Hưng Đạo, Q.1',
            thoiGianBatDau: ngayGioVietNamSangDate('2026-12-07', '19:30'), // chạm mép = 0 phút sau
            thoiGianKetThuc: ngayGioVietNamSangDate('2026-12-07', '21:00'),
          },
        ],
        buoiHocVien: [],
        giaSu,
        hocVienMap,
        hinhThucLop: HinhThucHoc.TAI_NHA,
        diaDiemLop: '123 Nguyễn Văn Cừ, Q.5',
        demPhut: 30,
      });

      expect(kq.xungDot).toHaveLength(0);
      expect(kq.canhBao).toHaveLength(2);
      expect(kq.canhBao[0]).toMatchObject({
        loai: LoaiCanhBaoLich.DEM_DI_CHUYEN_NGAN,
        buoiLienKeId: 201,
        khoangCachPhut: 15,
      });
      expect(kq.canhBao[1]).toMatchObject({
        loai: LoaiCanhBaoLich.DEM_DI_CHUYEN_NGAN,
        buoiLienKeId: 202,
        khoangCachPhut: 0,
      });
    });

    it('KHÔNG cảnh báo đệm khi cách đúng 30p, cùng địa điểm (sau chuẩn hóa), hoặc có buổi ONLINE', () => {
      const kq = kiemTraTrungLichVaDem({
        slots: [slotBase],
        buoiGiaSu: [
          {
            id: 301,
            ma: 'BH000301',
            lopHocId: 8,
            maLopHoc: 'LP00008',
            hinhThuc: HinhThucHoc.TAI_NHA,
            diaDiem: '45 Lý Tự Trọng, Q.1',
            thoiGianBatDau: ngayGioVietNamSangDate('2026-12-07', '16:00'),
            thoiGianKetThuc: ngayGioVietNamSangDate('2026-12-07', '17:30'), // đúng 30 phút
          },
          {
            id: 302,
            ma: 'BH000302',
            lopHocId: 9,
            maLopHoc: 'LP00009',
            hinhThuc: HinhThucHoc.TAI_NHA,
            diaDiem: '  123  nguyễn văn cừ, q.5 ', // cùng địa điểm
            thoiGianBatDau: ngayGioVietNamSangDate('2026-12-07', '19:40'),
            thoiGianKetThuc: ngayGioVietNamSangDate('2026-12-07', '21:10'),
          },
          {
            id: 303,
            ma: 'BH000303',
            lopHocId: 11,
            maLopHoc: 'LP00011',
            hinhThuc: HinhThucHoc.ONLINE, // ONLINE
            diaDiem: null,
            thoiGianBatDau: ngayGioVietNamSangDate('2026-12-07', '19:35'),
            thoiGianKetThuc: ngayGioVietNamSangDate('2026-12-07', '20:35'),
          },
        ],
        buoiHocVien: [],
        giaSu,
        hocVienMap,
        hinhThucLop: HinhThucHoc.TAI_NHA,
        diaDiemLop: '123 Nguyễn Văn Cừ, Q.5',
        demPhut: 30,
      });

      expect(kq.xungDot).toHaveLength(0);
      expect(kq.canhBao).toHaveLength(0);
    });
  });
});
