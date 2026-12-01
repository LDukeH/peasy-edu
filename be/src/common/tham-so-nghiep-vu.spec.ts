import { InternalServerErrorException } from '@nestjs/common';
import { docThamSo, soKhongAm, soNguyenDuong } from './tham-so-nghiep-vu.js';

describe('docThamSo', () => {
  const taoDb = (banGhi: { ma: string; giaTri: unknown }[]) => ({
    thamSoNghiepVu: { findMany: vi.fn().mockResolvedValue(banGhi) },
  });

  it('trả giá trị theo từng mã đã yêu cầu', async () => {
    const db = taoDb([
      { ma: 'b', giaTri: { phanTram: 20 } },
      { ma: 'a', giaTri: 5 },
    ]);

    await expect(docThamSo(db as never, ['a', 'b'])).resolves.toEqual({
      a: 5,
      b: { phanTram: 20 },
    });
    expect(db.thamSoNghiepVu.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { ma: { in: ['a', 'b'] } } }),
    );
  });

  it('thiếu tham số → 500 nêu tên mã, không dùng số viết cứng', async () => {
    await expect(
      docThamSo(taoDb([{ ma: 'a', giaTri: 5 }]) as never, ['a', 'b']),
    ).rejects.toThrow(
      new InternalServerErrorException('Thiếu tham số nghiệp vụ: b'),
    );
  });
});

describe('soNguyenDuong, soKhongAm', () => {
  it('nhận số hợp lệ', () => {
    expect(soNguyenDuong('a', 5)).toBe(5);
    expect(soKhongAm('a', 0)).toBe(0);
    expect(soKhongAm('a', 12.5)).toBe(12.5);
  });

  it.each([0, -1, 1.5, '5', null, { phanTram: 20 }])(
    'soNguyenDuong(%o) → 500',
    (giaTri) => {
      expect(() => soNguyenDuong('a', giaTri)).toThrow(
        InternalServerErrorException,
      );
    },
  );

  it.each([-1, '5', null, undefined, Number.NaN])(
    'soKhongAm(%o) → 500',
    (giaTri) => {
      expect(() => soKhongAm('a', giaTri)).toThrow(
        InternalServerErrorException,
      );
    },
  );
});
