import type { TrangThaiDiemDanh } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  type BuoiCanTinh,
  type TyLeTinhTien,
  buoiDaDuXacNhan,
  cacMaTheoKy,
  chonGiaTheoNgay,
  hanThanhToanMacDinh,
  heSoHocPhi,
  heSoThuLao,
  khoangNgayVietNam,
  khoangThoiGianKy,
  kyKeTiep,
  laKyTuongLai,
  laQuaHan,
  moc48GioTuDongXacNhan,
  phanLoaiBuoi,
  thanhTien,
  thucNhanThuLao,
  tienToMaKy,
  tongHopDongLop,
  tongHopThuLao,
  tongTienPhieu,
  trangThaiPhieuDaPhatHanh,
  trongHieuLuc,
  xacNhanDuDieuKien,
} from './quy-tac-tinh-tien.js';

/** Tham số mặc định Bảng 32 (seed): 50% / 50% / 50%. */
const TY_LE: TyLeTinhTien = {
  hocPhiVangKhongPhep: 50,
  thuLaoVangKhongPhep: 50,
  thuLaoHocThuKhongDat: 50,
};
const HOC_PHI = 200_000;
const THU_LAO = 160_000;

function buoi(over: Partial<BuoiCanTinh> = {}): BuoiCanTinh {
  return {
    loai: 'THUONG',
    trangThai: 'DA_DIEN_RA',
    benNghi: null,
    ketQuaHocThu: null,
    ...over,
  };
}

/** Tiền một dòng học phí / thù lao theo hệ số (null = không lập dòng). */
function tienHocPhi(b: BuoiCanTinh, dd: TrangThaiDiemDanh): number | null {
  const heSo = heSoHocPhi(b, dd, TY_LE);
  return heSo === null ? null : thanhTien(HOC_PHI, heSo);
}
function tienThuLao(b: BuoiCanTinh, dd: TrangThaiDiemDanh[]): number | null {
  const heSo = heSoThuLao(b, dd, TY_LE);
  return heSo === null ? null : thanhTien(THU_LAO, heSo);
}

describe('quy-tac-tinh-tien – Bảng 18 (hệ số theo loại buổi)', () => {
  it('DA_DIEN_RA, học viên có mặt → 100% học phí, 100% thù lao', () => {
    const b = buoi();
    expect(tienHocPhi(b, 'CO_MAT')).toBe(200_000);
    expect(tienThuLao(b, ['CO_MAT'])).toBe(160_000);
  });

  it('DA_DIEN_RA lớp nhóm có ≥ 1 HV có mặt: có mặt 100% · vắng có phép 0% · vắng không phép 50%, GS 100%', () => {
    const b = buoi();
    expect(tienHocPhi(b, 'CO_MAT')).toBe(200_000);
    expect(tienHocPhi(b, 'VANG_CO_PHEP')).toBe(0);
    expect(tienHocPhi(b, 'VANG_KHONG_PHEP')).toBe(100_000);
    expect(tienThuLao(b, ['CO_MAT', 'VANG_CO_PHEP', 'VANG_KHONG_PHEP'])).toBe(
      160_000,
    );
  });

  it('NGHI_CO_PHEP do học viên (báo trước ≥ 12h) → 0% / 0%, không lập dòng học phí', () => {
    const b = buoi({ trangThai: 'NGHI_CO_PHEP', benNghi: 'HOC_VIEN' });
    expect(tienHocPhi(b, 'VANG_CO_PHEP')).toBeNull();
    expect(tienThuLao(b, [])).toBe(0);
    expect(phanLoaiBuoi(b)).toBe('KHONG_TINH');
  });

  it('NGHI_CO_PHEP do gia sư (báo trước ≥ 24h) → 0% / 0%', () => {
    const b = buoi({ trangThai: 'NGHI_CO_PHEP', benNghi: 'GIA_SU' });
    expect(tienHocPhi(b, 'CO_MAT')).toBeNull();
    expect(tienThuLao(b, [])).toBe(0);
  });

  it('NGHI_KHONG_PHEP do học viên (báo < 12h / không báo) → 50% học phí, 50% thù lao', () => {
    const b = buoi({ trangThai: 'NGHI_KHONG_PHEP', benNghi: 'HOC_VIEN' });
    expect(phanLoaiBuoi(b)).toBe('HOC_VIEN_NGHI_KHONG_PHEP');
    expect(tienHocPhi(b, 'VANG_KHONG_PHEP')).toBe(100_000);
    expect(tienThuLao(b, [])).toBe(80_000);
  });

  it('NGHI_KHONG_PHEP do gia sư (báo < 24h / không đến) → 0% / 0%', () => {
    const b = buoi({ trangThai: 'NGHI_KHONG_PHEP', benNghi: 'GIA_SU' });
    expect(tienHocPhi(b, 'VANG_KHONG_PHEP')).toBeNull();
    expect(tienThuLao(b, ['VANG_KHONG_PHEP'])).toBe(0);
  });

  it('HOC_THU – ĐẠT → 100% học phí (gộp phiếu tháng đầu), 100% thù lao', () => {
    const b = buoi({ loai: 'HOC_THU', ketQuaHocThu: 'DAT' });
    expect(tienHocPhi(b, 'CO_MAT')).toBe(200_000);
    expect(tienThuLao(b, ['CO_MAT'])).toBe(160_000);
  });

  it('HOC_THU – KHÔNG ĐẠT → 0% học phí (miễn phí, vẫn liệt kê), 50% thù lao (trung tâm chi)', () => {
    const b = buoi({ loai: 'HOC_THU', ketQuaHocThu: 'KHONG_DAT' });
    expect(tienHocPhi(b, 'CO_MAT')).toBe(0);
    expect(tienThuLao(b, ['CO_MAT'])).toBe(80_000);
  });

  it('HUY (tạm dừng, đổi lịch, kết thúc lớp) → 0% / 0%', () => {
    const b = buoi({ trangThai: 'HUY' });
    expect(tienHocPhi(b, 'CO_MAT')).toBeNull();
    expect(tienThuLao(b, ['CO_MAT'])).toBe(0);
  });

  it('lớp nhóm cả lớp vắng không phép (điểm danh DA_DIEN_RA) → mỗi HV 50%, GS 50%', () => {
    const b = buoi();
    expect(tienHocPhi(b, 'VANG_KHONG_PHEP')).toBe(100_000);
    expect(tienThuLao(b, ['VANG_KHONG_PHEP', 'VANG_KHONG_PHEP'])).toBe(80_000);
  });

  it('không ai có mặt: toàn vắng có phép → GS 0%; lẫn vắng không phép → GS 50%', () => {
    const b = buoi();
    expect(tienThuLao(b, ['VANG_CO_PHEP', 'VANG_CO_PHEP'])).toBe(0);
    expect(tienThuLao(b, ['VANG_CO_PHEP', 'VANG_KHONG_PHEP'])).toBe(80_000);
  });

  it('tỷ lệ đọc từ ThamSoNghiepVu, không viết cứng 50%', () => {
    const tyLe: TyLeTinhTien = {
      hocPhiVangKhongPhep: 40,
      thuLaoVangKhongPhep: 30,
      thuLaoHocThuKhongDat: 60,
    };
    expect(heSoHocPhi(buoi(), 'VANG_KHONG_PHEP', tyLe)).toBe(40);
    expect(heSoThuLao(buoi(), ['VANG_KHONG_PHEP'], tyLe)).toBe(30);
    expect(
      heSoThuLao(
        buoi({ loai: 'HOC_THU', ketQuaHocThu: 'KHONG_DAT' }),
        [],
        tyLe,
      ),
    ).toBe(60);
  });

  describe('chưa đủ điều kiện → không tính (để lần tính sau)', () => {
    it.each([
      ['CHUA_DIEN_RA', buoi({ trangThai: 'CHUA_DIEN_RA' })],
      ['CHO_XAC_NHAN (GS chưa cập nhật)', buoi({ trangThai: 'CHO_XAC_NHAN' })],
      [
        'HOC_THU đã diễn ra nhưng chưa có kết quả',
        buoi({ loai: 'HOC_THU', ketQuaHocThu: null }),
      ],
      [
        'NGHI_KHONG_PHEP chưa rõ bên nghỉ',
        buoi({ trangThai: 'NGHI_KHONG_PHEP', benNghi: null }),
      ],
    ])('%s', (_ten, b) => {
      expect(phanLoaiBuoi(b)).toBe('CHUA_DU_DIEU_KIEN');
      expect(heSoHocPhi(b, 'CO_MAT', TY_LE)).toBeNull();
      expect(heSoThuLao(b, ['CO_MAT'], TY_LE)).toBeNull();
    });

    it('DA_DIEN_RA nhưng chưa có điểm danh → chưa xác định thù lao', () => {
      expect(heSoThuLao(buoi(), [], TY_LE)).toBeNull();
    });
  });
});

describe('quy-tac-tinh-tien – công thức cuối tháng (A4)', () => {
  it('ví dụ chuẩn: 6 buổi có mặt + 1 vắng không phép + 1 vắng có phép, đơn giá 200.000 → 1.300.000', () => {
    const dong = [...Array.from({ length: 6 }, () => 100), 50, 0].map(
      (heSo) => ({
        heSo,
        donGia: HOC_PHI,
        thanhTien: thanhTien(HOC_PHI, heSo),
      }),
    );
    expect(tongHopDongLop(dong)).toEqual({
      soBuoiCoMat: 6,
      soBuoiVangKhongPhep: 1,
      soBuoiKhongTinhPhi: 1,
      donGia: 200_000,
      thanhTien: 1_300_000,
    });
  });

  it('làm tròn xuống theo từng buổi: 150.001 × 2 buổi vắng không phép = 75.000 × 2 = 150.000', () => {
    expect(thanhTien(150_001, 50)).toBe(75_000);
    const dong = [50, 50].map((heSo) => ({
      heSo,
      donGia: 150_001,
      thanhTien: thanhTien(150_001, heSo),
    }));
    expect(tongHopDongLop(dong).thanhTien).toBe(150_000);
  });

  it('trong kỳ đổi giá → donGia null, thành tiền cộng theo giá từng buổi', () => {
    const kq = tongHopDongLop([
      { heSo: 100, donGia: 200_000, thanhTien: 200_000 },
      { heSo: 100, donGia: 220_000, thanhTien: 220_000 },
    ]);
    expect(kq.donGia).toBeNull();
    expect(kq.thanhTien).toBe(420_000);
  });

  it('Tổng tiền phiếu = Σ thành tiền lớp ± điều chỉnh', () => {
    expect(tongTienPhieu(1_300_000, null)).toBe(1_300_000);
    expect(tongTienPhieu(1_300_000, -100_000)).toBe(1_200_000);
    expect(tongTienPhieu(1_300_000, 50_000)).toBe(1_350_000);
  });

  it('Tổng thù lao = buổi đã dạy 100% + buổi HV nghỉ không phép 50% + học thử không đạt 50%', () => {
    const dong = [
      ...Array.from({ length: 6 }, () => ({
        heSo: 100,
        loai: 'THUONG' as const,
        ketQuaHocThu: null,
      })),
      { heSo: 50, loai: 'THUONG' as const, ketQuaHocThu: null },
      {
        heSo: 50,
        loai: 'HOC_THU' as const,
        ketQuaHocThu: 'KHONG_DAT' as const,
      },
    ].map((d) => ({ ...d, thanhTien: thanhTien(THU_LAO, d.heSo) }));
    expect(tongHopThuLao(dong)).toEqual({
      soBuoiDaDay: 6,
      soBuoiHvNghiKhongPhep: 1,
      soBuoiHocThuKhongDat: 1,
      tongThuLao: 960_000 + 80_000 + 80_000,
    });
  });

  it('Thực nhận = tổng thù lao + điều chỉnh − khấu trừ', () => {
    expect(thucNhanThuLao(1_120_000, null, null)).toBe(1_120_000);
    expect(thucNhanThuLao(1_120_000, 50_000, 100_000)).toBe(1_070_000);
    expect(thucNhanThuLao(1_120_000, -20_000, null)).toBe(1_100_000);
  });
});

describe('quy-tac-tinh-tien – xác nhận buổi (A3)', () => {
  it('chỉ DA_XAC_NHAN / TU_DONG_XAC_NHAN được tính', () => {
    expect(xacNhanDuDieuKien('DA_XAC_NHAN')).toBe(true);
    expect(xacNhanDuDieuKien('TU_DONG_XAC_NHAN')).toBe(true);
    expect(xacNhanDuDieuKien('CHUA_XAC_NHAN')).toBe(false);
    expect(xacNhanDuDieuKien('PHAN_DOI')).toBe(false);
    expect(xacNhanDuDieuKien(undefined)).toBe(false);
  });

  it('thù lao cần mọi người thanh toán đã xác nhận; một người PHAN_DOI là tranh chấp', () => {
    expect(buoiDaDuXacNhan(['DA_XAC_NHAN', 'TU_DONG_XAC_NHAN'])).toBe(true);
    expect(buoiDaDuXacNhan(['DA_XAC_NHAN', 'PHAN_DOI'])).toBe(false);
    expect(buoiDaDuXacNhan(['CHUA_XAC_NHAN'])).toBe(false);
    expect(buoiDaDuXacNhan([])).toBe(false);
  });

  it('mốc tự động xác nhận lùi đúng 48 giờ', () => {
    expect(
      moc48GioTuDongXacNhan(
        new Date('2026-12-09T10:00:00.000Z'),
        48,
      ).toISOString(),
    ).toBe('2026-12-07T10:00:00.000Z');
  });
});

describe('quy-tac-tinh-tien – trạng thái phiếu đã phát hành (sơ đồ B4)', () => {
  const co = { tongTien: 1_300_000, hanThanhToan: '2026-12-10' };

  it.each([
    [0, '2026-12-05', 'DA_PHAT_HANH'],
    [500_000, '2026-12-05', 'THANH_TOAN_MOT_PHAN'],
    [1_300_000, '2026-12-05', 'DA_THANH_TOAN'],
    [1_300_000, '2026-12-20', 'DA_THANH_TOAN'],
    [500_000, '2026-12-11', 'QUA_HAN'],
    [0, '2026-12-11', 'QUA_HAN'],
    [500_000, '2026-12-10', 'THANH_TOAN_MOT_PHAN'],
  ] as const)('đã thu %i, hôm nay %s → %s', (daThanhToan, homNay, ky) => {
    expect(trangThaiPhieuDaPhatHanh({ ...co, daThanhToan, homNay })).toBe(ky);
  });

  it('quá hạn là sau ngày hạn (ngày 10 vẫn trong hạn)', () => {
    expect(laQuaHan('2026-12-10', '2026-12-10')).toBe(false);
    expect(laQuaHan('2026-12-10', '2026-12-11')).toBe(true);
  });
});

describe('quy-tac-tinh-tien – kỳ theo giờ Asia/Ho_Chi_Minh', () => {
  it('kỳ tương lai so với hôm nay giờ Việt Nam', () => {
    expect(laKyTuongLai('2026-12', '2026-12-09')).toBe(false);
    expect(laKyTuongLai('2026-11', '2026-12-09')).toBe(false);
    expect(laKyTuongLai('2027-01', '2026-12-31')).toBe(true);
  });

  it('kỳ kế tiếp qua năm', () => {
    expect(kyKeTiep('2026-11')).toBe('2026-12');
    expect(kyKeTiep('2026-12')).toBe('2027-01');
  });

  it('khoảng kỳ = [00:00 ngày 1, 00:00 ngày 1 tháng sau) giờ VN', () => {
    const { batDau, ketThuc } = khoangThoiGianKy('2026-11');
    expect(batDau.toISOString()).toBe('2026-10-31T17:00:00.000Z');
    expect(ketThuc.toISOString()).toBe('2026-11-30T17:00:00.000Z');
    // 23:30 ngày 30/11 giờ VN thuộc kỳ 11, 00:30 ngày 01/12 giờ VN thuộc kỳ 12.
    const truoc = new Date('2026-11-30T16:30:00.000Z');
    const sau = new Date('2026-11-30T17:30:00.000Z');
    expect(truoc < ketThuc).toBe(true);
    expect(sau < ketThuc).toBe(false);
  });

  it('hạn thanh toán mặc định = ngày 10 tháng sau kỳ', () => {
    expect(hanThanhToanMacDinh('2026-11', 10)).toBe('2026-12-10');
    expect(hanThanhToanMacDinh('2026-12', 10)).toBe('2027-01-10');
    expect(hanThanhToanMacDinh('2026-12', 5)).toBe('2027-01-05');
  });

  it('khoảng ngày lọc phiếu thu theo giờ VN, tính cả ngày cuối', () => {
    expect(khoangNgayVietNam()).toBeUndefined();
    const k = khoangNgayVietNam('2026-12-01', '2026-12-31');
    expect(k?.gte?.toISOString()).toBe('2026-11-30T17:00:00.000Z');
    expect(k?.lt?.toISOString()).toBe('2026-12-31T17:00:00.000Z');
    expect(khoangNgayVietNam(undefined, '2026-12-31')).toEqual({
      lt: new Date('2026-12-31T17:00:00.000Z'),
    });
  });
});

describe('quy-tac-tinh-tien – mã phiếu và đơn giá hiệu lực', () => {
  it('HP-YYMM-xxxx / TL-YYMM-xxxx đánh số riêng từng kỳ', () => {
    expect(tienToMaKy('HP', '2026-11')).toBe('HP-2611-');
    expect(tienToMaKy('TL', '2027-01')).toBe('TL-2701-');
    expect(
      cacMaTheoKy(
        'HP',
        '2026-11',
        ['HP-2611-0001', 'HP-2611-0009', 'HP-2610-0050'],
        2,
      ),
    ).toEqual(['HP-2611-0010', 'HP-2611-0011']);
    expect(cacMaTheoKy('TL', '2026-12', [], 1)).toEqual(['TL-2612-0001']);
  });

  it('đơn giá hiệu lực = mức có hieuLucTuNgay gần nhất không sau ngày buổi học', () => {
    const muc = [
      { hieuLucTuNgay: '2026-11-01', gia: 200_000 },
      { hieuLucTuNgay: '2026-11-16', gia: 220_000 },
    ];
    expect(chonGiaTheoNgay(muc, '2026-11-15')?.gia).toBe(200_000);
    expect(chonGiaTheoNgay(muc, '2026-11-16')?.gia).toBe(220_000);
    expect(chonGiaTheoNgay(muc, '2026-10-31')).toBeNull();
  });

  it('khoảng hiệu lực [tuNgay, denNgay)', () => {
    const hl = { tuNgay: '2026-11-01', denNgay: '2026-11-16' };
    expect(trongHieuLuc(hl, '2026-11-01')).toBe(true);
    expect(trongHieuLuc(hl, '2026-11-15')).toBe(true);
    expect(trongHieuLuc(hl, '2026-11-16')).toBe(false);
    expect(
      trongHieuLuc({ tuNgay: '2026-11-01', denNgay: null }, '2027-05-01'),
    ).toBe(true);
  });
});
