import { Prisma } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { cacMaTiepTheo } from './ma-nghiep-vu.js';
import {
  chuoiSangTime,
  congNgay,
  dauNgayVietNam,
  kyThangTaiVietNam,
  ngayGioVietNamSangDate,
  timeSangChuoi,
} from './ngay-gio.js';
import { laLoiTrungLichDb23P01 } from './prisma-errors.js';

describe('common helpers for W3-BE2', () => {
  it('chuyển đổi ngày giờ Việt Nam (+07:00) và cột TIME chính xác', () => {
    expect(congNgay('2026-12-31', 1)).toBe('2027-01-01');
    expect(congNgay('2026-12-07', 27)).toBe('2027-01-03');
    expect(dauNgayVietNam('2026-12-07').toISOString()).toBe(
      '2026-12-06T17:00:00.000Z',
    );
    expect(ngayGioVietNamSangDate('2026-12-07', '18:00').toISOString()).toBe(
      '2026-12-07T11:00:00.000Z',
    );
    expect(timeSangChuoi(chuoiSangTime('08:30'))).toBe('08:30');
    expect(timeSangChuoi(chuoiSangTime('19:05'))).toBe('19:05');
    expect(kyThangTaiVietNam(new Date('2026-12-31T18:00:00.000Z'))).toBe(
      '2027-01',
    );
    expect(kyThangTaiVietNam(new Date('2026-12-31T16:59:59.000Z'))).toBe(
      '2026-12',
    );
  });

  it('cấp mã hàng loạt liên tiếp qua cacMaTiepTheo', () => {
    expect(cacMaTiepTheo('BH', 6, ['BH000009', 'BH000002'], 3)).toEqual([
      'BH000010',
      'BH000011',
      'BH000012',
    ]);
    expect(cacMaTiepTheo('LP00001-LC', 2, [], 2)).toEqual([
      'LP00001-LC01',
      'LP00001-LC02',
    ]);
    expect(cacMaTiepTheo('BH', 6, [], 0)).toEqual([]);
  });

  it('nhận diện lỗi PostgreSQL 23P01 qua Known/Unknown/driver error', () => {
    const p2010 = new Prisma.PrismaClientKnownRequestError('raw', {
      code: 'P2010',
      clientVersion: '6.0.0',
      meta: { code: '23P01' },
    });
    const unknown = new Prisma.PrismaClientUnknownRequestError(
      'ERROR: conflicting key value violates exclusion constraint "buoihoc_giasu_no_overlap" (SQLSTATE 23P01)',
      { clientVersion: '6.0.0' },
    );
    const p2002 = new Prisma.PrismaClientKnownRequestError('unique', {
      code: 'P2002',
      clientVersion: '6.0.0',
    });
    expect(laLoiTrungLichDb23P01(p2010)).toBe(true);
    expect(laLoiTrungLichDb23P01(unknown)).toBe(true);
    expect(laLoiTrungLichDb23P01({ code: '23P01' })).toBe(true);
    expect(laLoiTrungLichDb23P01({ cause: { originalCode: '23P01' } })).toBe(
      true,
    );
    expect(laLoiTrungLichDb23P01(p2002)).toBe(false);
    expect(laLoiTrungLichDb23P01(new Error('other error'))).toBe(false);
    expect(laLoiTrungLichDb23P01(null)).toBe(false);
  });
});
