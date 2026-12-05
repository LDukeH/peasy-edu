import { InternalServerErrorException } from '@nestjs/common';
import {
  docThamSoGhep,
  taiLichDay,
  taiSoLopCungMonCap,
} from './du-lieu-ghep.js';

const bayGio = new Date('2026-12-02T03:00:00.000Z');
const gioTime = (g: string) => new Date(`1970-01-01T${g}:00.000Z`);

describe('docThamSoGhep', () => {
  const day = [
    { ma: 'gia_su_so_lop_hoat_dong_toi_da', giaTri: 5 },
    { ma: 'lich_dem_di_chuyen_phut', giaTri: 30 },
    { ma: 'de_xuat_so_ho_so_toi_da', giaTri: 3 },
    { ma: 'gia_su_han_phan_hoi_loi_moi_gio', giaTri: 24 },
    { ma: 'phi_dich_vu_vi_du', giaTri: { phanTram: 20, chiLaViDu: true } },
  ];
  const db = { thamSoNghiepVu: { findMany: vi.fn() } };

  it('đọc đủ 5 tham số từ ThamSoNghiepVu', async () => {
    db.thamSoNghiepVu.findMany.mockResolvedValue(day);

    await expect(docThamSoGhep(db as never)).resolves.toEqual({
      soLopToiDa: 5,
      demPhut: 30,
      soHoSoToiDa: 3,
      hanPhanHoiGio: 24,
      phiDichVuPhanTram: 20,
    });
  });

  it('phi_dich_vu_vi_du sai cấu trúc → 500', async () => {
    db.thamSoNghiepVu.findMany.mockResolvedValue(
      day.map((ts) =>
        ts.ma === 'phi_dich_vu_vi_du' ? { ...ts, giaTri: 20 } : ts,
      ),
    );

    await expect(docThamSoGhep(db as never)).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });
});

describe('taiLichDay', () => {
  const db = {
    phanCong: { findMany: vi.fn() },
    buoiHoc: { findMany: vi.fn() },
    deXuatGiaSu: { findMany: vi.fn() },
  };
  const tai = (ids = [16]) => taiLichDay(db as never, ids, bayGio);
  const phanCong = (doi: object = {}, lopHoc: object = {}) => ({
    giaSuId: 16,
    loai: 'CHINH',
    lopHocId: 1,
    ...doi,
    lopHoc: {
      hinhThuc: 'TAI_NHA',
      diaDiem: '99 Lê Lợi',
      lichHocCoDinh: [
        { thu: 2, gioBatDau: gioTime('18:30'), gioKetThuc: gioTime('20:00') },
      ],
      ...lopHoc,
    },
  });

  beforeEach(() => {
    vi.resetAllMocks();
    db.phanCong.findMany.mockResolvedValue([]);
    db.buoiHoc.findMany.mockResolvedValue([]);
    db.deXuatGiaSu.findMany.mockResolvedValue([]);
  });

  it('gia sư không có lớp nào', async () => {
    const kq = await tai([16, 3]);
    expect(kq.get(16)).toEqual({ lichBan: [], soLopDangDay: 0 });
    expect(kq.get(3)).toEqual({ lichBan: [], soLopDangDay: 0 });
  });

  it('danh sách rỗng thì không truy vấn', async () => {
    expect((await tai([])).size).toBe(0);
    expect(db.phanCong.findMany).not.toHaveBeenCalled();
  });

  it('lấy lớp HOC_THU, DANG_HOC, TAM_DUNG và phân công còn hiệu lực từ hôm nay', async () => {
    await tai();

    const { where } = db.phanCong.findMany.mock.calls[0][0];
    expect(where.lopHoc).toEqual({
      trangThai: { in: ['HOC_THU', 'DANG_HOC', 'TAM_DUNG'] },
    });
    // Ngày hết hiệu lực là mốc mở '[)': hết hiệu lực đúng hôm nay là đã thôi.
    expect(where.OR).toEqual([
      { hieuLucDenNgay: null },
      { hieuLucDenNgay: { gt: new Date('2026-12-02T00:00:00.000Z') } },
    ]);
  });

  it('lịch cố định thành khoảng bận kèm hình thức, địa điểm của lớp', async () => {
    db.phanCong.findMany.mockResolvedValue([phanCong()]);

    expect((await tai()).get(16)).toEqual({
      lichBan: [
        {
          thu: 2,
          bd: 1110,
          kt: 1200,
          hinhThuc: 'TAI_NHA',
          diaDiem: '99 Lê Lợi',
        },
      ],
      soLopDangDay: 1,
    });
  });

  it('dạy thay chiếm lịch nhưng không tính vào số lớp; cùng lớp chỉ đếm một', async () => {
    db.phanCong.findMany.mockResolvedValue([
      phanCong(),
      phanCong({ lopHocId: 1 }),
      phanCong({ lopHocId: 2, loai: 'DAY_THAY' }),
    ]);

    const kq = (await tai()).get(16);
    expect(kq?.soLopDangDay).toBe(1);
    expect(kq?.lichBan).toHaveLength(3);
  });

  it('buổi sắp tới trong tuần bắt đầu chiếm khung kèm ngày cụ thể theo giờ Việt Nam', async () => {
    db.buoiHoc.findMany.mockResolvedValue([
      {
        giaSuThucDayId: 16,
        thoiGianBatDau: new Date('2026-12-03T11:30:00.000Z'),
        thoiGianKetThuc: new Date('2026-12-03T13:00:00.000Z'),
        lopHoc: { hinhThuc: 'ONLINE', diaDiem: null },
      },
    ]);

    expect((await tai()).get(16)).toEqual({
      lichBan: [
        {
          ngay: '2026-12-03',
          thu: 4,
          bd: 1110,
          kt: 1200,
          hinhThuc: 'ONLINE',
          diaDiem: null,
        },
      ],
      soLopDangDay: 0,
    });
    expect(db.buoiHoc.findMany.mock.calls[0][0].where).toEqual({
      giaSuThucDayId: { in: [16] },
      thoiGianKetThuc: { gt: bayGio },
      // Hôm nay 2026-12-02 + 8 ngày = 00:00 VN ngày 2026-12-10.
      thoiGianBatDau: { lt: new Date('2026-12-09T17:00:00.000Z') },
      trangThai: { notIn: ['HUY', 'NGHI_CO_PHEP', 'NGHI_KHONG_PHEP'] },
    });
  });

  it('có ngayMuonBatDau tương lai: chỉ lấy buổi trong 7 ngày từ ngayMuonBatDau', async () => {
    await taiLichDay(
      db as never,
      [16],
      bayGio,
      new Date('2026-12-14T00:00:00.000Z'),
    );

    expect(db.buoiHoc.findMany.mock.calls[0][0].where).toMatchObject({
      thoiGianKetThuc: { gt: new Date('2026-12-13T17:00:00.000Z') },
      thoiGianBatDau: { lt: new Date('2026-12-20T17:00:00.000Z') },
    });
  });

  describe('giữ chỗ: gia sư đã NHAN nhưng NV chưa tạo lớp', () => {
    const daNhan = (lopHoc: object[] = []) => ({
      giaSuId: 16,
      yeuCau: {
        hinhThuc: 'TAI_NHA',
        diaChi: '12 Nguyễn Văn Đậu',
        khungGioMongMuon: [{ thu: 5, gioBatDau: '18:00', gioKetThuc: '19:30' }],
        lopHoc,
      },
    });

    it('tính một lớp và chiếm các khung của yêu cầu', async () => {
      db.deXuatGiaSu.findMany.mockResolvedValue([daNhan()]);

      expect((await tai()).get(16)).toEqual({
        lichBan: [
          {
            thu: 5,
            bd: 1080,
            kt: 1170,
            hinhThuc: 'TAI_NHA',
            diaDiem: '12 Nguyễn Văn Đậu',
          },
        ],
        soLopDangDay: 1,
      });
      expect(db.deXuatGiaSu.findMany.mock.calls[0][0].where).toEqual({
        giaSuId: { in: [16] },
        phanHoiPhuHuynh: 'CHON',
        phanHoiGiaSu: 'NHAN',
        yeuCau: { trangThai: 'DANG_HOC_THU' },
      });
    });

    it('yêu cầu đã có lớp phân công gia sư này thì thôi giữ chỗ', async () => {
      db.deXuatGiaSu.findMany.mockResolvedValue([
        daNhan([{ phanCong: [{ giaSuId: 16 }] }]),
      ]);
      expect((await tai()).get(16)?.soLopDangDay).toBe(0);
    });

    it('lớp của yêu cầu phân công người khác thì vẫn giữ chỗ', async () => {
      db.deXuatGiaSu.findMany.mockResolvedValue([
        daNhan([{ phanCong: [{ giaSuId: 99 }] }]),
      ]);
      expect((await tai()).get(16)?.soLopDangDay).toBe(1);
    });
  });
});

describe('taiSoLopCungMonCap', () => {
  it('đếm lớp khác nhau theo phân công CHINH cùng môn, cùng cấp', async () => {
    const db = {
      phanCong: {
        findMany: vi.fn().mockResolvedValue([
          { giaSuId: 16, lopHocId: 1 },
          { giaSuId: 16, lopHocId: 1 },
          { giaSuId: 16, lopHocId: 2 },
          { giaSuId: 3, lopHocId: 9 },
        ]),
      },
    };

    const kq = await taiSoLopCungMonCap(db as never, [16, 3, 7], 1, 'THCS');

    expect([kq.get(16), kq.get(3), kq.get(7)]).toEqual([2, 1, undefined]);
    expect(db.phanCong.findMany.mock.calls[0][0].where).toEqual({
      giaSuId: { in: [16, 3, 7] },
      loai: 'CHINH',
      lopHoc: {
        monHocId: 1,
        capHoc: 'THCS',
        trangThai: { in: ['DANG_HOC', 'TAM_DUNG', 'KET_THUC'] },
      },
    });
  });
});
