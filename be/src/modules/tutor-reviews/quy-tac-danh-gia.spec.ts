import { InternalServerErrorException } from '@nestjs/common';
import {
  type BonDiem,
  type ThamSoGanCo,
  cacKyGanNhat,
  docThamSoGanCo,
  kyDuocCham,
  tongHopDanhGia,
} from './quy-tac-danh-gia.js';

const BAY_GIO = new Date('2026-12-24T03:00:00Z');

/** Tạo BonDiem nhanh để test ngắn gọn. */
function d(
  diemChuyenMon: number,
  diemPhuongPhap: number,
  diemDungGio: number,
  diemThaiDo: number,
): BonDiem {
  return { diemChuyenMon, diemPhuongPhap, diemDungGio, diemThaiDo };
}

const THAM_SO_CHUAN: ThamSoGanCo = {
  soThang: 3,
  trungBinhDuoi: 3,
  soDanhGiaKhongTotTu: 2,
  diemKhongTotToiDa: 2,
};

describe('kyDuocCham và cacKyGanNhat', () => {
  it('kyDuocCham trả về kỳ tháng trước theo giờ Việt Nam', () => {
    // 2026-12-24T03:00Z = 2026-12-24 10:00 VN → đang ở tháng 12 → kỳ được chấm là 11
    expect(kyDuocCham(BAY_GIO)).toBe('2026-11');
  });

  it('cacKyGanNhat trả về 3 kỳ gần nhất, mới trước', () => {
    expect(cacKyGanNhat(BAY_GIO, 3)).toEqual([
      '2026-11',
      '2026-10',
      '2026-09',
    ]);
  });

  it('kyDuocCham: 23:59:59 VN ngày cuối tháng 12 → kỳ 11, 00:00:00 VN ngày 1/1 → kỳ 12', () => {
    // 2026-12-31T16:59:59Z = 2026-12-31T23:59:59+07 → tháng 12 → kỳ 11
    expect(kyDuocCham(new Date('2026-12-31T16:59:59Z'))).toBe('2026-11');
    // 2026-12-31T17:00:00Z = 2027-01-01T00:00:00+07 → tháng 1/2027 → kỳ 12/2026
    expect(kyDuocCham(new Date('2026-12-31T17:00:00Z'))).toBe('2026-12');
  });
});

describe('docThamSoGanCo', () => {
  it('đọc đúng khi dữ liệu hợp lệ', () => {
    const ket = docThamSoGanCo(
      { soThang: 3, trungBinhDuoi: 3.0, soDanhGiaKhongTotTu: 2 },
      2,
    );
    expect(ket).toEqual<ThamSoGanCo>({
      soThang: 3,
      trungBinhDuoi: 3,
      soDanhGiaKhongTotTu: 2,
      diemKhongTotToiDa: 2,
    });
  });

  it('ném InternalServerErrorException khi thiếu trường', () => {
    // { soThang: 3 } thiếu trungBinhDuoi và soDanhGiaKhongTotTu
    expect(() => docThamSoGanCo({ soThang: 3 }, 2)).toThrow(
      InternalServerErrorException,
    );
    expect(() => docThamSoGanCo(null, 2)).toThrow(InternalServerErrorException);
    expect(() =>
      docThamSoGanCo(
        { soThang: 3, trungBinhDuoi: 3, soDanhGiaKhongTotTu: 2 },
        'không phải số',
      ),
    ).toThrow(InternalServerErrorException);
  });

  it('soThang = 0 → InternalServerErrorException', () => {
    expect(() =>
      docThamSoGanCo({ soThang: 0, trungBinhDuoi: 3.0, soDanhGiaKhongTotTu: 2 }, 2),
    ).toThrow(InternalServerErrorException);
  });
});

describe('tongHopDanhGia', () => {
  describe('AC-08: cờ theo điểm trung bình', () => {
    it('AC-08: [d(3,3,3,2)] → trung bình 2,75, có cờ, lyDo đúng', () => {
      const ket = tongHopDanhGia([d(3, 3, 3, 2)], THAM_SO_CHUAN);
      expect(ket.diemTrungBinh).toBe(2.75);
      expect(ket.coCanhBao).toBe(true);
      expect(ket.lyDo).toEqual(['Điểm trung bình 2,75, dưới ngưỡng 3']);
    });

    it('AC-08: [d(3,3,3,3)] → trung bình 3, không cờ', () => {
      const ket = tongHopDanhGia([d(3, 3, 3, 3)], THAM_SO_CHUAN);
      expect(ket.diemTrungBinh).toBe(3);
      expect(ket.coCanhBao).toBe(false);
      expect(ket.lyDo).toEqual([]);
    });

    it('AC-08: 248×(3,3,3,3) + (3,3,3,2) + (3,3,2,2) → diemTrungBinh 2,99, có cờ', () => {
      const ds: BonDiem[] = [
        ...Array.from({ length: 248 }, () => d(3, 3, 3, 3)),
        d(3, 3, 3, 2),
        d(3, 3, 2, 2),
      ];
      const ket = tongHopDanhGia(ds, THAM_SO_CHUAN);
      expect(ket.diemTrungBinh).toBe(2.99);
      expect(ket.coCanhBao).toBe(true);
    });
  });

  describe('AC-09: cờ theo số đánh giá không tốt', () => {
    it('AC-09: 2×(2,2,2,2) + 2×(5,5,5,5) → 2 không tốt, có cờ, lyDo đúng', () => {
      const ket = tongHopDanhGia(
        [d(2, 2, 2, 2), d(2, 2, 2, 2), d(5, 5, 5, 5), d(5, 5, 5, 5)],
        THAM_SO_CHUAN,
      );
      expect(ket.diemTrungBinh).toBe(3.5);
      expect(ket.soDanhGiaKhongTot).toBe(2);
      expect(ket.coCanhBao).toBe(true);
      expect(ket.lyDo).toEqual(['2 đánh giá không tốt, ngưỡng là 2']);
    });

    it('AC-09: (2,2,2,2) + (5,5,5,5) → 1 không tốt, không cờ', () => {
      const ket = tongHopDanhGia(
        [d(2, 2, 2, 2), d(5, 5, 5, 5)],
        THAM_SO_CHUAN,
      );
      expect(ket.soDanhGiaKhongTot).toBe(1);
      expect(ket.coCanhBao).toBe(false);
    });

    it('AC-09: [d(2,2,2,3)] → 0 không tốt', () => {
      const ket = tongHopDanhGia([d(2, 2, 2, 3)], THAM_SO_CHUAN);
      expect(ket.soDanhGiaKhongTot).toBe(0);
    });
  });

  it('trả về đủ trường soDanhGia', () => {
    const ket = tongHopDanhGia([d(5, 5, 5, 5), d(3, 3, 3, 3)], THAM_SO_CHUAN);
    expect(ket.soDanhGia).toBe(2);
  });
});
