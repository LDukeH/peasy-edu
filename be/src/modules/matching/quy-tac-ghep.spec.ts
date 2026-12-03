import { HinhThucDay, TrangThaiGiaSu } from '../../common/enums/gia-su.enum.js';
import { CapHoc } from '../../common/enums/mon-hoc.enum.js';
import { HinhThucHoc } from '../../common/enums/yeu-cau.enum.js';
import {
  type KhoangBan,
  type KhoangTuan,
  type NhuCauGhep,
  type ThamSoXet,
  type UngVienGhep,
  gopKhoangRanh,
  khoangNgayCuaBuoi,
  khoangTuanCuaBuoi,
  khuVucKhop,
  kiemTraNhanLop,
  soNgayKhac,
  tinhDiemPhuHop,
  vuotNganSach,
  xetTieuChiCung,
} from './quy-tac-ghep.js';

const gio = (g: string) => {
  const [h, m] = g.split(':').map(Number);
  return h * 60 + m;
};
const khoang = (thu: number, bd: string, kt: string): KhoangTuan => ({
  thu,
  bd: gio(bd),
  kt: gio(kt),
});
const ban = (
  thu: number,
  bd: string,
  kt: string,
  hinhThuc = HinhThucHoc.TAI_NHA,
  diaDiem: string | null = '99 Lê Lợi, Phường Bến Thành, TP.HCM',
): KhoangBan => ({ ...khoang(thu, bd, kt), hinhThuc, diaDiem });

const thamSo: ThamSoXet = { soLopToiDa: 5, demPhut: 30 };

const taoNhuCau = (doi: Partial<NhuCauGhep> = {}): NhuCauGhep => ({
  capHoc: CapHoc.THCS,
  hinhThuc: HinhThucHoc.TAI_NHA,
  diaChi: '12 Nguyễn Văn Đậu, Phường Bình Thạnh, TP.HCM',
  soBuoiMoiTuan: 2,
  thoiLuongPhut: 90,
  khungGioMongMuon: [
    { thu: 2, gioBatDau: '18:30', gioKetThuc: '20:00' },
    { thu: 4, gioBatDau: '18:30', gioKetThuc: '20:00' },
  ],
  nganSachMoiBuoi: 250000,
  ...doi,
});

const taoUngVien = (doi: Partial<UngVienGhep> = {}): UngVienGhep => ({
  trangThai: TrangThaiGiaSu.DANG_HOAT_DONG,
  taiKhoanHoatDong: true,
  daCoDeXuat: false,
  capDayMon: [CapHoc.THCS, CapHoc.THPT],
  hinhThucDay: HinhThucDay.CA_HAI,
  khuVucNhanDay: ['Phú Nhuận', 'Bình Thạnh'],
  lichRanh: [khoang(2, '18:00', '21:00'), khoang(4, '18:00', '21:00')],
  lichBan: [],
  soLopDangDay: 1,
  soLopToiDaRieng: null,
  ...doi,
});

describe('gopKhoangRanh', () => {
  it('nối hai khung chạm mép cùng thứ thành một', () => {
    expect(
      gopKhoangRanh([khoang(2, '19:30', '21:00'), khoang(2, '18:00', '19:30')]),
    ).toEqual([khoang(2, '18:00', '21:00')]);
  });

  it('không nối khung khác thứ hoặc cách nhau', () => {
    const rieng = [
      khoang(2, '08:00', '09:00'),
      khoang(2, '10:00', '11:00'),
      khoang(3, '09:00', '10:00'),
    ];
    expect(gopKhoangRanh(rieng)).toEqual(rieng);
  });
});

describe('khoangTuanCuaBuoi', () => {
  it('đổi giờ UTC sang thứ và giờ Việt Nam', () => {
    // 11:30Z thứ Ba 08/12/2026 = 18:30 giờ Việt Nam.
    expect(
      khoangTuanCuaBuoi(
        new Date('2026-12-08T11:30:00Z'),
        new Date('2026-12-08T13:00:00Z'),
      ),
    ).toEqual([khoang(2, '18:30', '20:00')]);
  });

  it('18:00Z thứ Bảy đã là Chủ nhật (7) theo giờ Việt Nam', () => {
    expect(
      khoangTuanCuaBuoi(
        new Date('2026-12-05T18:00:00Z'),
        new Date('2026-12-05T19:00:00Z'),
      ),
    ).toEqual([khoang(7, '01:00', '02:00')]);
  });

  it('buổi qua nửa đêm được tách sang thứ và ngày kế tiếp', () => {
    // 23:00 Chủ nhật 06/12 – 00:30 thứ Hai 07/12 giờ Việt Nam.
    const bd = new Date('2026-12-06T16:00:00Z');
    const kt = new Date('2026-12-06T17:30:00Z');
    expect(khoangTuanCuaBuoi(bd, kt)).toEqual([
      { thu: 7, bd: gio('23:00'), kt: 1440 },
      { thu: 1, bd: 0, kt: 30 },
    ]);
    expect(khoangNgayCuaBuoi(bd, kt)).toEqual([
      { ngay: '2026-12-06', thu: 7, bd: gio('23:00'), kt: 1440 },
      { ngay: '2026-12-07', thu: 1, bd: 0, kt: 30 },
    ]);
  });
});

describe('khuVucKhop', () => {
  it.each([
    ['12 Nguyễn Văn Đậu, Phường Bình Thạnh, TP.HCM', 'Bình Thạnh'],
    ['Phường 25, Bình Thạnh, TP.HCM', 'Bình Thạnh'],
    ['12 nguyen van dau, P. BINH THANH, tphcm', 'Bình Thạnh'],
    ['45 Phan Văn Trị Phường Gò Vấp TP.HCM', 'Gò Vấp'],
    ['12 Nguyễn Văn Đậu, Phường Bình Thạnh, TP.HCM', 'Phường Bình Thạnh'],
    ['18 Lê Lợi, Quận 1, TP.HCM', 'Quận 1'],
    ['Đường số 3, Thủ Đức', 'Thủ Đức'],
    ['5 Võ Văn Ngân, Thành phố Thủ Đức', 'Thủ Đức'],
  ])('"%s" thuộc khu vực "%s"', (diaChi, khuVuc) => {
    expect(khuVucKhop(diaChi, ['Tân Bình', khuVuc])).toBe(khuVuc);
  });

  it.each([
    ['18 Lê Lợi, Quận 10, TP.HCM', 'Quận 1'],
    ['1 Lê Lợi, Quận 3, TP.HCM', 'Quận 1'],
    ['Phường 12, Gò Vấp', 'Phường 1'],
    ['Phường Bình Thạnh, TP.HCM', 'Quận Bình Thạnh'],
    ['Xã Bình Thạnh, TP.HCM', 'Phường Bình Thạnh'],
    ['Bình Thạnh', 'Phường Bình Thạnh'],
    ['25 Phú Nhuận, Phường Gò Vấp, TP.HCM', 'Phú Nhuận'],
    ['Phường Tân Sơn Nhì, TP.HCM', 'Tân Sơn'],
    ['8 Âu Cơ Phường Tân Sơn Nhì TP.HCM', 'Tân Sơn'],
    ['12 Nguyễn Văn Đậu, Phường Bình Thạnh, TP.HCM', 'Tân Bình'],
  ])('"%s" không thuộc khu vực "%s"', (diaChi, khuVuc) => {
    expect(khuVucKhop(diaChi, [khuVuc])).toBeNull();
  });

  it('không có địa chỉ hoặc không khai khu vực → null', () => {
    expect(khuVucKhop(null, ['Bình Thạnh'])).toBeNull();
    expect(khuVucKhop('Phường Bình Thạnh', [])).toBeNull();
    expect(khuVucKhop('Phường Bình Thạnh', ['  '])).toBeNull();
  });
});

describe('xetTieuChiCung', () => {
  const xet = (
    ungVien: Partial<UngVienGhep> = {},
    nhuCau: Partial<NhuCauGhep> = {},
  ) => xetTieuChiCung(taoNhuCau(nhuCau), taoUngVien(ungVien), thamSo);

  it('đủ mọi tiêu chí: trả khung khớp, khu vực và giới hạn lớp', () => {
    expect(xet()).toEqual({
      lyDoLoai: [],
      khungGioKhop: taoNhuCau().khungGioMongMuon,
      khuVuc: 'Bình Thạnh',
      soLopToiDa: 5,
    });
  });

  it.each([
    TrangThaiGiaSu.CHO_DUYET,
    TrangThaiGiaSu.TAM_NGUNG,
    TrangThaiGiaSu.NGUNG_HOP_TAC,
    TrangThaiGiaSu.BI_TU_CHOI,
  ])('loại gia sư %s', (trangThai) => {
    expect(xet({ trangThai }).lyDoLoai).toEqual(['không còn hoạt động']);
  });

  it('loại gia sư chưa có tài khoản hoặc tài khoản bị khóa', () => {
    expect(xet({ taiKhoanHoatDong: false }).lyDoLoai).toEqual([
      'tài khoản không hoạt động',
    ]);
  });

  it('loại gia sư đã có đề xuất ở yêu cầu này', () => {
    expect(xet({ daCoDeXuat: true }).lyDoLoai).toEqual([
      'đã có đề xuất ở yêu cầu này',
    ]);
  });

  it('loại khi không dạy môn, hoặc dạy môn nhưng sai cấp', () => {
    const loi = ['không dạy môn này ở cấp học của yêu cầu'];
    expect(xet({ capDayMon: null }).lyDoLoai).toEqual(loi);
    expect(xet({ capDayMon: [CapHoc.THPT] }).lyDoLoai).toEqual(loi);
  });

  it.each([
    [HinhThucHoc.TAI_NHA, HinhThucDay.TAI_NHA, true],
    [HinhThucHoc.TAI_NHA, HinhThucDay.CA_HAI, true],
    [HinhThucHoc.TAI_NHA, HinhThucDay.ONLINE, false],
    [HinhThucHoc.ONLINE, HinhThucDay.ONLINE, true],
    [HinhThucHoc.ONLINE, HinhThucDay.CA_HAI, true],
    [HinhThucHoc.ONLINE, HinhThucDay.TAI_NHA, false],
  ])('yêu cầu %s, gia sư dạy %s → khớp %s', (hinhThuc, hinhThucDay, khop) => {
    const { lyDoLoai } = xet({ hinhThucDay }, { hinhThuc });
    expect(lyDoLoai.includes('không nhận hình thức học này')).toBe(!khop);
  });

  it('TAI_NHA: địa điểm phải thuộc khu vực nhận dạy', () => {
    expect(xet({ khuVucNhanDay: ['Gò Vấp'] }).lyDoLoai).toEqual([
      'địa điểm học ngoài khu vực nhận dạy',
    ]);
  });

  it('ONLINE: không xét khu vực', () => {
    const ketQua = xet(
      { khuVucNhanDay: [] },
      { hinhThuc: HinhThucHoc.ONLINE, diaChi: null },
    );
    expect(ketQua.lyDoLoai).toEqual([]);
    expect(ketQua.khuVuc).toBeNull();
  });

  it('số lớp đạt giới hạn thì loại; giới hạn riêng của gia sư được ưu tiên', () => {
    const loi = ['đã đủ số lớp tối đa'];
    expect(xet({ soLopDangDay: 4 }).lyDoLoai).toEqual([]);
    expect(xet({ soLopDangDay: 5 }).lyDoLoai).toEqual(loi);
    expect(xet({ soLopDangDay: 5, soLopToiDaRieng: 7 })).toMatchObject({
      lyDoLoai: [],
      soLopToiDa: 7,
    });
    expect(xet({ soLopDangDay: 2, soLopToiDaRieng: 2 }).lyDoLoai).toEqual(loi);
  });

  it('gom mọi lý do loại để báo cho nhân viên', () => {
    expect(
      xet({ soLopDangDay: 5, khuVucNhanDay: ['Gò Vấp'] }).lyDoLoai,
    ).toEqual(['địa điểm học ngoài khu vực nhận dạy', 'đã đủ số lớp tối đa']);
  });

  describe('lịch rảnh', () => {
    const loi = ['không đủ khung giờ dạy được'];

    it('khung phải nằm trọn trong lịch rảnh', () => {
      expect(
        xet({
          lichRanh: [khoang(2, '18:00', '21:00'), khoang(4, '19:00', '21:00')],
        }).lyDoLoai,
      ).toEqual(loi);
    });

    it('khung vắt qua hai khung rảnh chạm mép vẫn khớp', () => {
      expect(
        xet({
          lichRanh: [
            khoang(2, '18:00', '19:00'),
            khoang(2, '19:00', '21:00'),
            khoang(4, '18:30', '20:00'),
          ],
        }).lyDoLoai,
      ).toEqual([]);
    });

    it('cần đủ soBuoiMoiTuan ngày, không cần mọi khung', () => {
      const ba = [
        { thu: 2, gioBatDau: '18:30', gioKetThuc: '20:00' },
        { thu: 4, gioBatDau: '18:30', gioKetThuc: '20:00' },
        { thu: 6, gioBatDau: '08:00', gioKetThuc: '09:30' },
      ];
      const ketQua = xet({}, { khungGioMongMuon: ba });
      expect(ketQua.lyDoLoai).toEqual([]);
      expect(ketQua.khungGioKhop).toEqual(ba.slice(0, 2));
    });

    it('hai khung cùng ngày chỉ tính một buổi', () => {
      const cungNgay = [
        { thu: 2, gioBatDau: '18:00', gioKetThuc: '19:30' },
        { thu: 2, gioBatDau: '19:30', gioKetThuc: '21:00' },
      ];
      expect(xet({}, { khungGioMongMuon: cungNgay }).lyDoLoai).toEqual(loi);
      expect(
        xet({}, { khungGioMongMuon: cungNgay, soBuoiMoiTuan: 1 }),
      ).toMatchObject({ lyDoLoai: [], khungGioKhop: cungNgay });
    });

    it('khung dài hơn buổi học: chỉ cần cửa sổ con đủ thời lượng', () => {
      const dai = [{ thu: 6, gioBatDau: '08:00', gioKetThuc: '11:30' }];
      const nhuCau = { khungGioMongMuon: dai, soBuoiMoiTuan: 1 };
      expect(
        xet({ lichRanh: [khoang(6, '09:00', '11:30')] }, nhuCau).lyDoLoai,
      ).toEqual([]);
      expect(
        xet({ lichRanh: [khoang(6, '10:15', '11:30')] }, nhuCau).lyDoLoai,
      ).toEqual(loi);
    });

    it('khung dài bị bận một đầu vẫn dạy được phần còn lại sau đệm di chuyển', () => {
      // Khung 17:00–21:00 (buổi 90 phút), gia sư bận tại nhà nơi khác 17:00–18:00 + đệm 30p → còn 18:30–21:00.
      const nhuCau = {
        soBuoiMoiTuan: 1,
        khungGioMongMuon: [{ thu: 2, gioBatDau: '17:00', gioKetThuc: '21:00' }],
      };
      expect(
        xet(
          {
            lichRanh: [khoang(2, '17:00', '21:00')],
            lichBan: [ban(2, '17:00', '18:00')],
          },
          nhuCau,
        ).lyDoLoai,
      ).toEqual([]);
      // Bận 18:30–19:30 + đệm 30p hai phía = 18:00–20:00 → hai đầu chỉ còn 60p < 90p.
      expect(
        xet(
          {
            lichRanh: [khoang(2, '17:00', '21:00')],
            lichBan: [ban(2, '18:30', '19:30')],
          },
          nhuCau,
        ).lyDoLoai,
      ).toEqual(loi);
    });

    it('khung ngắn hơn thời lượng buổi bị bỏ qua', () => {
      const ngan = [{ thu: 2, gioBatDau: '18:30', gioKetThuc: '19:30' }];
      expect(
        xet({}, { khungGioMongMuon: ngan, soBuoiMoiTuan: 1 }).lyDoLoai,
      ).toEqual(loi);
    });
  });

  describe('lịch dạy hiện có và đệm di chuyển 30 phút', () => {
    const motKhung = {
      soBuoiMoiTuan: 1,
      khungGioMongMuon: [{ thu: 2, gioBatDau: '18:30', gioKetThuc: '20:00' }],
    };
    const khop = (lichBan: KhoangBan[], nhuCau: Partial<NhuCauGhep> = {}) =>
      xet({ lichBan }, { ...motKhung, ...nhuCau }).lyDoLoai.length === 0;

    it('giao nhau thì loại, kể cả lớp online', () => {
      expect(khop([ban(2, '19:30', '21:00', HinhThucHoc.ONLINE, null)])).toBe(
        false,
      );
    });

    it('lớp online chạm mép không cần đệm', () => {
      expect(khop([ban(2, '20:00', '21:30', HinhThucHoc.ONLINE, null)])).toBe(
        true,
      );
    });

    it('hai buổi tại nhà khác địa điểm cách dưới 30 phút thì loại', () => {
      expect(khop([ban(2, '20:15', '21:45')])).toBe(false);
      expect(khop([ban(2, '16:30', '18:01')])).toBe(false);
    });

    it('cách đúng 30 phút thì không loại', () => {
      expect(khop([ban(2, '20:30', '22:00'), ban(2, '16:30', '18:00')])).toBe(
        true,
      );
    });

    it('cùng địa điểm (khác cách viết hoa, khoảng trắng) không cần đệm', () => {
      expect(
        khop([
          ban(
            2,
            '20:00',
            '21:30',
            HinhThucHoc.TAI_NHA,
            ' 12 nguyễn văn đậu,  phường Bình Thạnh, TP.HCM',
          ),
        ]),
      ).toBe(true);
    });

    it('yêu cầu online không cần đệm với buổi tại nhà', () => {
      expect(
        khop([ban(2, '20:00', '21:30')], {
          hinhThuc: HinhThucHoc.ONLINE,
          diaChi: null,
        }),
      ).toBe(true);
    });

    it('lịch dạy khác thứ không ảnh hưởng', () => {
      expect(khop([ban(3, '18:30', '20:00')])).toBe(true);
    });

    it('buổi lẻ theo ngày chỉ chặn đúng ngày trong tuần bắt đầu, không chặn mọi tuần', () => {
      const bayGio = new Date('2026-12-02T03:00:00.000Z'); // Thứ Tư 02/12 10:00 VN → Thứ Ba đầu tiên là 08/12
      const buoiThangSau = { ...ban(2, '18:30', '20:00'), ngay: '2027-01-05' };
      const buoiDungNgay = { ...ban(2, '18:30', '20:00'), ngay: '2026-12-08' };
      expect(khop([buoiThangSau], { bayGio, ngayMuonBatDau: null })).toBe(true);
      expect(khop([buoiDungNgay], { bayGio, ngayMuonBatDau: null })).toBe(
        false,
      );
      // PH muốn bắt đầu từ 14/12 → Thứ Ba đầu tiên là 15/12 nên buổi 08/12 không chặn.
      expect(
        khop([buoiDungNgay], { bayGio, ngayMuonBatDau: '2026-12-14' }),
      ).toBe(true);
    });
  });
});

describe('kiemTraNhanLop (gia sư bấm NHAN)', () => {
  const ungVienNhan = (
    doi: Partial<Parameters<typeof kiemTraNhanLop>[1]> = {},
  ): Parameters<typeof kiemTraNhanLop>[1] => ({
    ...taoUngVien(),
    coTaiKhoanNganHang: true,
    ...doi,
  });
  const kiemTra = (
    ungVien: Partial<Parameters<typeof kiemTraNhanLop>[1]> = {},
  ) => kiemTraNhanLop(taoNhuCau(), ungVienNhan(ungVien), thamSo);

  it('đủ điều kiện → không có lỗi', () => {
    expect(kiemTra()).toBeNull();
  });

  it('chưa khai báo tài khoản nhận thù lao', () => {
    expect(kiemTra({ coTaiKhoanNganHang: false })).toMatch(
      /tài khoản nhận thù lao/,
    );
  });

  it('đã đủ số lớp tối đa', () => {
    expect(kiemTra({ soLopDangDay: 5 })).toMatch(/số lớp tối đa/);
  });

  it('kiểm lại môn/cấp, hình thức, khu vực và trạng thái tài khoản', () => {
    expect(kiemTra({ taiKhoanHoatDong: false })).toMatch(
      /tài khoản không hoạt động/,
    );
    expect(kiemTra({ capDayMon: [CapHoc.THPT] })).toMatch(/không dạy môn này/);
    expect(kiemTra({ hinhThucDay: HinhThucDay.ONLINE })).toMatch(
      /hình thức học/,
    );
    expect(kiemTra({ khuVucNhanDay: ['Gò Vấp'] })).toMatch(/ngoài khu vực/);
  });

  it('lịch dạy đã chiếm khung nên không còn đủ ngày', () => {
    expect(kiemTra({ lichBan: [ban(4, '18:00', '19:30')] })).toMatch(
      /khung giờ/,
    );
  });

  it('khung ngoài lịch rảnh không bù được cho khung đã trùng', () => {
    const nhuCau = taoNhuCau({
      khungGioMongMuon: [2, 3, 4].map((thu) => ({
        thu,
        gioBatDau: '18:30',
        gioKetThuc: '20:00',
      })),
    });
    const giaSu = ungVienNhan();
    expect(kiemTraNhanLop(nhuCau, giaSu, thamSo)).toBeNull();
    // Thứ 4 (thu = 4) bị chiếm; thu = 3 không trùng lịch dạy nhưng gia sư không rảnh.
    expect(
      kiemTraNhanLop(
        nhuCau,
        { ...giaSu, lichBan: [ban(4, '18:00', '19:30')] },
        thamSo,
      ),
    ).toMatch(/khung giờ/);
  });
});

describe('soNgayKhac', () => {
  it('đếm số thứ khác nhau', () => {
    expect(soNgayKhac([{ thu: 2 }, { thu: 2 }, { thu: 5 }])).toBe(2);
    expect(soNgayKhac([])).toBe(0);
  });
});

describe('vuotNganSach', () => {
  it('so với ngân sách × (1 − phí dịch vụ)', () => {
    // 250.000 × 80% = 200.000
    expect(vuotNganSach(250000, 200000, 20)).toBe(false);
    expect(vuotNganSach(250000, 200001, 20)).toBe(true);
  });

  it('thiếu ngân sách hoặc chưa khai thù lao → null', () => {
    expect(vuotNganSach(null, 200000, 20)).toBeNull();
    expect(vuotNganSach(250000, null, 20)).toBeNull();
  });
});

describe('tinhDiemPhuHop', () => {
  const diem = (doi: Partial<Parameters<typeof tinhDiemPhuHop>[0]> = {}) =>
    tinhDiemPhuHop({
      soLopCungMonCap: 0,
      soLopDangDay: 0,
      soLopToiDa: 5,
      nganSachMoiBuoi: 250000,
      thuLaoMongMuon: 200000,
      phiDichVuPhanTram: 20,
      ...doi,
    });

  it('gia sư mới, đúng ngân sách, chưa có lớp: 50×0,5 + 100×0,3 + 100×0,2', () => {
    expect(diem()).toBe(75);
  });

  it('kinh nghiệm cộng 10 mỗi lớp, tối đa 5 lớp', () => {
    expect(diem({ soLopCungMonCap: 2 })).toBe(85);
    expect(diem({ soLopCungMonCap: 5 })).toBe(100);
    expect(diem({ soLopCungMonCap: 9 })).toBe(100);
  });

  it('còn trống = phần chỗ lớp còn lại', () => {
    expect(diem({ soLopDangDay: 4 })).toBe(59);
  });

  it('vượt ngân sách trừ 2 điểm mỗi 1%, không âm', () => {
    // 220.000 vượt 10% so với 200.000 → thù lao 80 điểm.
    expect(diem({ thuLaoMongMuon: 220000 })).toBe(69);
    expect(diem({ thuLaoMongMuon: 900000 })).toBe(45);
  });

  it('gia sư chưa khai thù lao được điểm trung tính 50', () => {
    expect(diem({ thuLaoMongMuon: null })).toBe(60);
  });

  it('yêu cầu không có ngân sách: bỏ phần thù lao, chia lại 50:20', () => {
    // (50×0,5 + 100×0,2) / 0,7 = 64,2857…
    expect(diem({ nganSachMoiBuoi: null })).toBe(64.29);
  });

  it('luôn nằm trong 0–100 kể cả số lớp vượt giới hạn', () => {
    expect(diem({ soLopDangDay: 9 })).toBe(55);
  });
});
