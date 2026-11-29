import { BadRequestException } from '@nestjs/common';
import {
  QUAN_HE_BAN_THAN,
  kiemTraDongYPhuHuynh,
  kiemTraNgaySinhVaTuoi,
  kiemTraQuyTacDaiDien,
  laQuanHeBanThan,
} from './quy-tac-hoc-vien.js';

describe('quy-tac-hoc-vien', () => {
  it('laQuanHeBanThan chuẩn hóa trim và không phân biệt hoa/thường', () => {
    expect(laQuanHeBanThan('Bản thân')).toBe(true);
    expect(laQuanHeBanThan('  bản thân ')).toBe(true);
    expect(laQuanHeBanThan('BẢN THÂN')).toBe(true);
    expect(laQuanHeBanThan('Con')).toBe(false);
  });

  it('kiemTraNgaySinhVaTuoi chặn ngày sinh tương lai và tính tuổi chính xác', () => {
    expect(() => kiemTraNgaySinhVaTuoi('2026-11-30', '2026-11-29')).toThrow(
      BadRequestException,
    );
    expect(kiemTraNgaySinhVaTuoi('2008-11-29', '2026-11-29')).toBe(18);
    expect(kiemTraNgaySinhVaTuoi('2008-11-30', '2026-11-29')).toBe(17);
  });

  describe('kiemTraQuyTacDaiDien', () => {
    it('dưới 18 tuổi thiếu phụ huynh → 400', () => {
      expect(() =>
        kiemTraQuyTacDaiDien({
          tuoi: 17,
          coPhuHuynh: false,
          quanHe: 'Bản thân',
        }),
      ).toThrow(BadRequestException);
    });

    it('có phụ huynh nhưng quan hệ là Bản thân → 400', () => {
      expect(() =>
        kiemTraQuyTacDaiDien({
          tuoi: 19,
          coPhuHuynh: true,
          quanHe: ' BẢN THÂN ',
        }),
      ).toThrow(BadRequestException);
    });

    it('từ đủ 18 tuổi tự đại diện chuẩn hóa thành Bản thân; quan hệ khác → 400', () => {
      expect(
        kiemTraQuyTacDaiDien({
          tuoi: 18,
          coPhuHuynh: false,
          quanHe: ' bản thân ',
        }),
      ).toBe(QUAN_HE_BAN_THAN);
      expect(() =>
        kiemTraQuyTacDaiDien({
          tuoi: 20,
          coPhuHuynh: false,
          quanHe: 'Con',
        }),
      ).toThrow(BadRequestException);
    });

    it('dưới 18 tuổi có phụ huynh và quan hệ Con → trả chuỗi đã trim', () => {
      expect(
        kiemTraQuyTacDaiDien({
          tuoi: 12,
          coPhuHuynh: true,
          quanHe: ' Con ',
        }),
      ).toBe('Con');
    });
  });

  it('kiemTraDongYPhuHuynh chỉ chặn khi false, cho phép true hoặc null', () => {
    expect(() => kiemTraDongYPhuHuynh(false)).toThrow(BadRequestException);
    expect(() => kiemTraDongYPhuHuynh(true)).not.toThrow();
    expect(() => kiemTraDongYPhuHuynh(null)).not.toThrow();
  });
});
