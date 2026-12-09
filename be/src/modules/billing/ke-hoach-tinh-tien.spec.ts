import type { TrangThaiDiemDanh } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  type BuoiNguon,
  type DauVaoKeHoach,
  type DiemDanhNguon,
  type GiaGhiDanhNguon,
  type PhanCongNguon,
  donGiaHocPhiTaiNgay,
  gomTheo,
  lapKeHoachTinhTien,
  thuLaoTaiNgay,
} from './ke-hoach-tinh-tien.js';
import type { TyLeTinhTien } from './quy-tac-tinh-tien.js';

const TY_LE: TyLeTinhTien = {
  hocPhiVangKhongPhep: 50,
  thuLaoVangKhongPhep: 50,
  thuLaoHocThuKhongDat: 50,
};

/** Lớp LP00012: GS 16 dạy chính (PC 5, 160.000/buổi), HV ghi danh 30 của người thanh toán 7 (200.000/buổi). */
const PHAN_CONG: PhanCongNguon[] = [
  {
    id: 5,
    lopHocId: 12,
    giaSuId: 16,
    tuNgay: '2026-11-01',
    denNgay: null,
    thuLaoMoiBuoi: 160_000,
  },
];
const GIA = new Map<number, GiaGhiDanhNguon[]>([
  [30, [{ hieuLucTuNgay: '2026-11-01', hocPhiMoiBuoi: 200_000 }]],
  [31, [{ hieuLucTuNgay: '2026-11-01', hocPhiMoiBuoi: 180_000 }]],
]);

let soThuTu = 0;

function dd(
  trangThai: TrangThaiDiemDanh,
  over: Partial<DiemDanhNguon> = {},
): DiemDanhNguon {
  soThuTu += 1;
  return {
    id: 1000 + soThuTu,
    ghiDanhId: 30,
    nguoiThanhToanId: 7,
    trangThai,
    daGanPhieu: false,
    ...over,
  };
}

function buoi(over: Partial<BuoiNguon> = {}): BuoiNguon {
  soThuTu += 1;
  return {
    id: soThuTu,
    lopHocId: 12,
    giaSuThucDayId: 16,
    phanCongThucDayId: 5,
    ngay: '2026-11-03',
    daKetThuc: true,
    daGanBangThuLao: false,
    loai: 'THUONG',
    trangThai: 'DA_DIEN_RA',
    benNghi: null,
    ketQuaHocThu: null,
    xacNhan: [{ nguoiThanhToanId: 7, trangThai: 'DA_XAC_NHAN' }],
    diemDanh: [dd('CO_MAT')],
    ...over,
  };
}

function dauVao(
  dsBuoi: BuoiNguon[],
  over: Partial<DauVaoKeHoach> = {},
): DauVaoKeHoach {
  return {
    buoi: dsBuoi,
    giaGhiDanh: GIA,
    phanCong: PHAN_CONG,
    tyLe: TY_LE,
    nguoiThanhToanDaKhoa: new Set(),
    giaSuDaKhoa: new Set(),
    ...over,
  };
}

const tong = (ds: { thanhTien: number }[]) =>
  ds.reduce((s, d) => s + d.thanhTien, 0);

describe('lapKeHoachTinhTien', () => {
  it('tháng chuẩn A4: 6 có mặt + 1 vắng không phép + 1 nghỉ có phép → học phí 1.300.000, thù lao 1.040.000', () => {
    const cacBuoi = [
      ...Array.from({ length: 6 }, () => buoi()),
      buoi({ diemDanh: [dd('VANG_KHONG_PHEP')] }),
      buoi({
        trangThai: 'NGHI_CO_PHEP',
        benNghi: 'HOC_VIEN',
        xacNhan: [],
        diemDanh: [],
      }),
    ];
    const kq = lapKeHoachTinhTien(dauVao(cacBuoi));
    expect(kq.hocPhi).toHaveLength(7);
    expect(tong(kq.hocPhi)).toBe(1_300_000);
    expect(kq.hocPhi.every((d) => d.nguoiThanhToanId === 7)).toBe(true);
    // GS: 6 × 160.000 + buổi HV duy nhất vắng không phép 50% = 960.000 + 80.000.
    expect(kq.thuLao).toHaveLength(7);
    expect(tong(kq.thuLao)).toBe(1_040_000);
    expect(kq.soBuoiChuaDuDieuKien).toBe(0);
  });

  it('NGHI_KHONG_PHEP do học viên: 50% / 50% mà không cần phụ huynh xác nhận', () => {
    const b = buoi({
      trangThai: 'NGHI_KHONG_PHEP',
      benNghi: 'HOC_VIEN',
      xacNhan: [],
      diemDanh: [dd('VANG_KHONG_PHEP')],
    });
    const kq = lapKeHoachTinhTien(dauVao([b]));
    expect(kq.hocPhi).toEqual([
      expect.objectContaining({
        donGia: 200_000,
        heSo: 50,
        thanhTien: 100_000,
      }),
    ]);
    expect(kq.thuLao).toEqual([
      expect.objectContaining({ thuLao: 160_000, heSo: 50, thanhTien: 80_000 }),
    ]);
  });

  it.each(['CHUA_XAC_NHAN', 'PHAN_DOI'] as const)(
    'buổi DA_DIEN_RA phụ huynh %s → chưa tính, lùi sang lần sau và được đếm',
    (trangThai) => {
      const b = buoi({ xacNhan: [{ nguoiThanhToanId: 7, trangThai }] });
      const kq = lapKeHoachTinhTien(dauVao([b]));
      expect(kq.hocPhi).toEqual([]);
      expect(kq.thuLao).toEqual([]);
      expect(kq.soBuoiChuaDuDieuKien).toBe(1);
    },
  );

  it('lớp nhóm: người 7 đã xác nhận được lập dòng; người 8 phản đối → thù lao cả buổi chờ tranh chấp', () => {
    const b = buoi({
      xacNhan: [
        { nguoiThanhToanId: 7, trangThai: 'DA_XAC_NHAN' },
        { nguoiThanhToanId: 8, trangThai: 'PHAN_DOI' },
      ],
      diemDanh: [
        dd('CO_MAT'),
        dd('CO_MAT', { ghiDanhId: 31, nguoiThanhToanId: 8 }),
      ],
    });
    const kq = lapKeHoachTinhTien(dauVao([b]));
    expect(kq.hocPhi.map((d) => d.nguoiThanhToanId)).toEqual([7]);
    expect(kq.thuLao).toEqual([]);
    expect(kq.soBuoiChuaDuDieuKien).toBe(1);
  });

  it('lớp nhóm mỗi HV một đơn giá riêng (GhiDanh), GS 100% vì có người có mặt', () => {
    const b = buoi({
      xacNhan: [
        { nguoiThanhToanId: 7, trangThai: 'DA_XAC_NHAN' },
        { nguoiThanhToanId: 8, trangThai: 'TU_DONG_XAC_NHAN' },
      ],
      diemDanh: [
        dd('CO_MAT'),
        dd('VANG_KHONG_PHEP', { ghiDanhId: 31, nguoiThanhToanId: 8 }),
      ],
    });
    const kq = lapKeHoachTinhTien(dauVao([b]));
    expect(kq.hocPhi.map((d) => [d.nguoiThanhToanId, d.thanhTien])).toEqual([
      [7, 200_000],
      [8, 90_000],
    ]);
    expect(kq.thuLao.map((d) => d.thanhTien)).toEqual([160_000]);
  });

  it('người thanh toán đã có phiếu kỳ này bị khóa → dòng mới không lập (lùi kỳ sau), thù lao vẫn tính', () => {
    const kq = lapKeHoachTinhTien(
      dauVao([buoi()], { nguoiThanhToanDaKhoa: new Set([7]) }),
    );
    expect(kq.hocPhi).toEqual([]);
    expect(kq.thuLao).toHaveLength(1);
    expect(kq.soBuoiChuaDuDieuKien).toBe(0);
  });

  it('gia sư đã có bảng kỳ này bị khóa → không lập dòng thù lao mới', () => {
    const kq = lapKeHoachTinhTien(
      dauVao([buoi()], { giaSuDaKhoa: new Set([16]) }),
    );
    expect(kq.hocPhi).toHaveLength(1);
    expect(kq.thuLao).toEqual([]);
  });

  it('dòng đã nằm trong phiếu/bảng khác thì bỏ qua (không tính hai lần)', () => {
    const b = buoi({
      daGanBangThuLao: true,
      diemDanh: [dd('CO_MAT', { daGanPhieu: true })],
    });
    const kq = lapKeHoachTinhTien(dauVao([b]));
    expect(kq.hocPhi).toEqual([]);
    expect(kq.thuLao).toEqual([]);
    expect(kq.soBuoiChuaDuDieuKien).toBe(0);
  });

  it('đổi giá giữa kỳ: buổi sau ngày hiệu lực dùng giá mới', () => {
    const gia = new Map<number, GiaGhiDanhNguon[]>([
      [
        30,
        [
          { hieuLucTuNgay: '2026-11-01', hocPhiMoiBuoi: 200_000 },
          { hieuLucTuNgay: '2026-11-16', hocPhiMoiBuoi: 220_000 },
        ],
      ],
    ]);
    const kq = lapKeHoachTinhTien(
      dauVao([buoi({ ngay: '2026-11-10' }), buoi({ ngay: '2026-11-20' })], {
        giaGhiDanh: gia,
      }),
    );
    expect(kq.hocPhi.map((d) => d.donGia)).toEqual([200_000, 220_000]);
  });

  it('thiếu đơn giá hoặc thiếu phân công → không lập dòng, đếm chưa đủ điều kiện', () => {
    const thieuGia = buoi({ diemDanh: [dd('CO_MAT', { ghiDanhId: 99 })] });
    const thieuPhanCong = buoi({ lopHocId: 77, phanCongThucDayId: null });
    const kq = lapKeHoachTinhTien(dauVao([thieuGia, thieuPhanCong]));
    expect(kq.hocPhi).toHaveLength(1);
    expect(kq.thuLao).toHaveLength(1);
    expect(kq.soBuoiChuaDuDieuKien).toBe(2);
  });

  it('học thử ĐẠT: 100% / 100%; KHÔNG ĐẠT: dòng học phí 0% để đối chiếu + thù lao 50%', () => {
    const dat = buoi({ loai: 'HOC_THU', ketQuaHocThu: 'DAT' });
    const khongDat = buoi({ loai: 'HOC_THU', ketQuaHocThu: 'KHONG_DAT' });
    const kq = lapKeHoachTinhTien(dauVao([dat, khongDat]));
    expect(kq.hocPhi.map((d) => [d.heSo, d.thanhTien])).toEqual([
      [100, 200_000],
      [0, 0],
    ]);
    expect(kq.thuLao.map((d) => [d.heSo, d.thanhTien, d.ketQuaHocThu])).toEqual(
      [
        [100, 160_000, 'DAT'],
        [50, 80_000, 'KHONG_DAT'],
      ],
    );
  });

  it('học thử đã diễn ra chưa có kết quả → chưa tính', () => {
    const kq = lapKeHoachTinhTien(
      dauVao([buoi({ loai: 'HOC_THU', ketQuaHocThu: null })]),
    );
    expect(kq.hocPhi).toEqual([]);
    expect(kq.thuLao).toEqual([]);
    expect(kq.soBuoiChuaDuDieuKien).toBe(1);
  });

  it('dạy thay: thù lao vào gia sư thực dạy theo phân công DAY_THAY của buổi', () => {
    const phanCong: PhanCongNguon[] = [
      ...PHAN_CONG,
      {
        id: 9,
        lopHocId: 12,
        giaSuId: 20,
        tuNgay: '2026-11-03',
        denNgay: '2026-11-04',
        thuLaoMoiBuoi: 150_000,
      },
    ];
    const b = buoi({ giaSuThucDayId: 20, phanCongThucDayId: 9 });
    const kq = lapKeHoachTinhTien(dauVao([b], { phanCong }));
    expect(kq.thuLao).toEqual([
      expect.objectContaining({
        giaSuId: 20,
        thuLao: 150_000,
        thanhTien: 150_000,
      }),
    ]);
  });

  it('buổi chưa diễn ra không bị đếm; CHO_XAC_NHAN đã kết thúc thì đếm', () => {
    const kq = lapKeHoachTinhTien(
      dauVao([
        buoi({
          trangThai: 'CHUA_DIEN_RA',
          daKetThuc: false,
          xacNhan: [],
          diemDanh: [],
        }),
        buoi({ trangThai: 'CHO_XAC_NHAN', xacNhan: [], diemDanh: [] }),
      ]),
    );
    expect(kq.soBuoiChuaDuDieuKien).toBe(1);
  });

  it('HUY và NGHI_KHONG_PHEP do gia sư: không tiền, không đếm', () => {
    const kq = lapKeHoachTinhTien(
      dauVao([
        buoi({ trangThai: 'HUY', xacNhan: [], diemDanh: [] }),
        buoi({
          trangThai: 'NGHI_KHONG_PHEP',
          benNghi: 'GIA_SU',
          xacNhan: [],
          diemDanh: [],
        }),
      ]),
    );
    expect(kq).toEqual({ hocPhi: [], thuLao: [], soBuoiChuaDuDieuKien: 0 });
  });
});

describe('donGiaHocPhiTaiNgay / thuLaoTaiNgay', () => {
  it('buổi trước mức giá đầu tiên (học thử trước ngày bắt đầu) → lấy mức sớm nhất', () => {
    const muc = [
      { hieuLucTuNgay: '2026-11-16', hocPhiMoiBuoi: 220_000 },
      { hieuLucTuNgay: '2026-11-05', hocPhiMoiBuoi: 200_000 },
    ];
    expect(donGiaHocPhiTaiNgay(muc, '2026-11-02')).toBe(200_000);
    expect(donGiaHocPhiTaiNgay([], '2026-11-02')).toBeNull();
    expect(donGiaHocPhiTaiNgay(undefined, '2026-11-02')).toBeNull();
  });

  it('không có phanCongThucDayId → phân công của gia sư hiệu lực tại ngày, rồi phân công gần nhất', () => {
    const phanCong: PhanCongNguon[] = [
      {
        id: 5,
        lopHocId: 12,
        giaSuId: 16,
        tuNgay: '2026-11-01',
        denNgay: '2026-11-16',
        thuLaoMoiBuoi: 160_000,
      },
      {
        id: 6,
        lopHocId: 12,
        giaSuId: 16,
        tuNgay: '2026-11-16',
        denNgay: null,
        thuLaoMoiBuoi: 170_000,
      },
    ];
    const co = { lopHocId: 12, giaSuThucDayId: 16, phanCongThucDayId: null };
    expect(thuLaoTaiNgay({ ...co, ngay: '2026-11-10' }, phanCong)).toBe(
      160_000,
    );
    expect(thuLaoTaiNgay({ ...co, ngay: '2026-11-20' }, phanCong)).toBe(
      170_000,
    );
    expect(thuLaoTaiNgay({ ...co, ngay: '2026-10-20' }, phanCong)).toBe(
      170_000,
    );
    expect(
      thuLaoTaiNgay(
        { ...co, giaSuThucDayId: 99, ngay: '2026-11-20' },
        phanCong,
      ),
    ).toBeNull();
  });

  it('gomTheo giữ thứ tự xuất hiện', () => {
    const kq = gomTheo([3, 1, 4, 1, 5], (x) => x % 2);
    expect([...kq.entries()]).toEqual([
      [1, [3, 1, 1, 5]],
      [0, [4]],
    ]);
  });
});
