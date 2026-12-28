import { BadRequestException } from '@nestjs/common';
import {
  dateSangNgay,
  homNayTaiVietNam,
  kiemTraKhungGio,
  khoangKyThang,
  luiKyThang,
  ngaySangDate,
  phutTrongNgay,
  tinhTuoi,
} from './ngay-gio.js';

describe('luiKyThang', () => {
  it('lùi 1 tháng qua ranh giới năm', () => {
    expect(luiKyThang('2027-01', 1)).toBe('2026-12');
  });

  it('lùi 0 tháng trả về cùng kỳ', () => {
    expect(luiKyThang('2026-11', 0)).toBe('2026-11');
  });
});

describe('khoangKyThang', () => {
  it('khoangKyThang("2026-11") trả [tu, den) theo giờ Việt Nam', () => {
    const { tu, den } = khoangKyThang('2026-11');
    expect(tu.toISOString()).toBe('2026-10-31T17:00:00.000Z');
    expect(den.toISOString()).toBe('2026-11-30T17:00:00.000Z');
  });

  it('buổi 23:30 ngày 30/11 VN nằm trong kỳ 2026-11', () => {
    const { tu, den } = khoangKyThang('2026-11');
    // 2026-11-30T16:30:00Z = 2026-11-30T23:30+07
    const buoi = new Date('2026-11-30T16:30:00Z');
    expect(buoi >= tu && buoi < den).toBe(true);
  });
});

describe('ngay-gio', () => {
  it('chuyển đổi YYYY-MM-DD ↔ Date UTC không lệch ngày', () => {
    const date = ngaySangDate('2012-08-15');
    expect(date.toISOString()).toBe('2012-08-15T00:00:00.000Z');
    expect(dateSangNgay(date)).toBe('2012-08-15');
  });

  it('homNayTaiVietNam trả về ngày theo múi giờ Asia/Ho_Chi_Minh', () => {
    // 2026-11-29T18:00:00Z = 2026-11-30 01:00:00 ICT
    expect(homNayTaiVietNam(new Date('2026-11-29T18:00:00.000Z'))).toBe(
      '2026-11-30',
    );
  });

  it('tinhTuoi xử lý chính xác sinh nhật đúng ngày 18 tuổi và trước 1 ngày', () => {
    expect(tinhTuoi('2008-11-29', '2026-11-29')).toBe(18);
    expect(tinhTuoi('2008-11-30', '2026-11-29')).toBe(17);
    expect(tinhTuoi('2008-11-28', '2026-11-29')).toBe(18);
  });

  it('phutTrongNgay đổi HH:mm sang số phút từ 00:00', () => {
    expect(phutTrongNgay('08:30')).toBe(510);
    expect(() => phutTrongNgay('8:30')).toThrow(BadRequestException);
  });

  describe('kiemTraKhungGio', () => {
    it('chấp nhận các khung chạm mép hoặc khác thứ', () => {
      expect(() =>
        kiemTraKhungGio([
          { thu: 2, gioBatDau: '18:00', gioKetThuc: '19:30' },
          { thu: 2, gioBatDau: '19:30', gioKetThuc: '21:00' },
          { thu: 4, gioBatDau: '18:00', gioKetThuc: '20:00' },
        ]),
      ).not.toThrow();
    });

    it('chặn giờ kết thúc nhỏ hơn hoặc bằng giờ bắt đầu', () => {
      expect(() =>
        kiemTraKhungGio([{ thu: 2, gioBatDau: '19:00', gioKetThuc: '19:00' }]),
      ).toThrow(BadRequestException);
      expect(() =>
        kiemTraKhungGio([{ thu: 2, gioBatDau: '20:00', gioKetThuc: '19:00' }]),
      ).toThrow(BadRequestException);
    });

    it('chặn hai khung giờ chồng nhau trong cùng một thứ', () => {
      expect(() =>
        kiemTraKhungGio([
          { thu: 3, gioBatDau: '18:00', gioKetThuc: '20:00' },
          { thu: 3, gioBatDau: '19:30', gioKetThuc: '21:00' },
        ]),
      ).toThrow(BadRequestException);
    });
  });
});
