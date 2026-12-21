import { BadRequestException } from '@nestjs/common';
import {
  LoaiDongLop,
  NhomBuoiQuyetToan,
  NhomLyDoTamDung,
} from '../../common/enums/lop-hoc.enum.js';
import { ngayGioVietNamSangDate, ngaySangDate } from '../../common/ngay-gio.js';
import type { TyLeTinhTien } from '../billing/quy-tac-tinh-tien.js';
import {
  type BuoiQuyetToan,
  type GhiDanhQuyetToan,
  chonBuoiHuyKhiTamDung,
  chonNgayHocCuoi,
  docThongTinTamDung,
  kiemTraKhoangTamDung,
  kiemTraNgayHocLai,
  loaiDongDuocPhep,
  ngayHocCuoiGoiY,
  ngayKetThucHieuLuc,
  soNgayGiua,
  tinhQuyetToanDongLop,
} from './quy-tac-vong-doi-lop.js';

const TY_LE: TyLeTinhTien = {
  hocPhiVangKhongPhep: 50,
  thuLaoVangKhongPhep: 50,
  thuLaoHocThuKhongDat: 50,
};

let idTiepTheo = 1;

/** Buổi 90 phút lúc `gio` (giờ Việt Nam) ngày `ngay`. */
function buoi(
  ngay: string,
  gio: string,
  overrides: Partial<BuoiQuyetToan> = {},
): BuoiQuyetToan {
  const id = idTiepTheo++;
  const batDau = ngayGioVietNamSangDate(ngay, gio);
  return {
    id,
    ma: `BH${String(id).padStart(6, '0')}`,
    thoiGianBatDau: batDau,
    thoiGianKetThuc: new Date(batDau.getTime() + 90 * 60_000),
    loai: 'THUONG',
    trangThai: 'DA_DIEN_RA',
    benNghi: null,
    ketQuaHocThu: null,
    diemDanh: [{ ghiDanhId: 31, trangThai: 'CO_MAT', daVaoPhieuKhoa: false }],
    ...overrides,
  };
}

const GHI_DANH: GhiDanhQuyetToan[] = [
  {
    id: 31,
    trangThai: 'DANG_HOC',
    hieuLucTuNgay: ngaySangDate('2026-11-01'),
    hieuLucDenNgay: null,
    gia: [{ hieuLucTuNgay: '2026-11-01', hocPhiMoiBuoi: 300_000 }],
  },
];

describe('soNgayGiua', () => {
  it('đếm số ngày giữa hai ngày, khớp ví dụ Figma 27/11 → 11/12 = 14 ngày', () => {
    expect(soNgayGiua('2026-11-27', '2026-12-11')).toBe(14);
    expect(soNgayGiua('2026-12-31', '2027-01-01')).toBe(1);
    expect(soNgayGiua('2026-12-05', '2026-12-01')).toBe(-4);
  });
});

describe('kiemTraKhoangTamDung (tối đa 30 ngày – Bảng 32)', () => {
  const coBan = { homNay: '2026-12-21', soNgayToiDa: 30 };

  it('trả số ngày tạm dừng khi hợp lệ, nhận đúng 30 ngày', () => {
    expect(
      kiemTraKhoangTamDung({
        ...coBan,
        tuNgay: '2026-12-21',
        ngayHocLai: '2027-01-04',
      }),
    ).toBe(14);
    expect(
      kiemTraKhoangTamDung({
        ...coBan,
        tuNgay: '2026-12-22',
        ngayHocLai: '2027-01-21',
      }),
    ).toBe(30);
  });

  it('chặn 400 khi bắt đầu trước hôm nay, học lại không sau ngày bắt đầu hoặc quá 30 ngày', () => {
    expect(() =>
      kiemTraKhoangTamDung({
        ...coBan,
        tuNgay: '2026-12-20',
        ngayHocLai: '2026-12-30',
      }),
    ).toThrow(BadRequestException);
    expect(() =>
      kiemTraKhoangTamDung({
        ...coBan,
        tuNgay: '2026-12-22',
        ngayHocLai: '2026-12-22',
      }),
    ).toThrow(/sau ngày bắt đầu/);
    expect(() =>
      kiemTraKhoangTamDung({
        ...coBan,
        tuNgay: '2026-12-22',
        ngayHocLai: '2027-01-22',
      }),
    ).toThrow(/31 ngày vượt giới hạn 30/);
  });
});

describe('kiemTraNgayHocLai', () => {
  it('cho phép hôm nay hoặc sau, chặn ngày đã qua', () => {
    expect(() => kiemTraNgayHocLai('2026-12-21', '2026-12-21')).not.toThrow();
    expect(() => kiemTraNgayHocLai('2026-12-20', '2026-12-21')).toThrow(
      BadRequestException,
    );
  });
});

describe('chonNgayHocCuoi', () => {
  it('mặc định lấy ngày gợi ý, không có gợi ý thì hôm nay', () => {
    expect(chonNgayHocCuoi(undefined, '2026-12-19', '2026-12-21')).toBe(
      '2026-12-19',
    );
    expect(chonNgayHocCuoi(undefined, null, '2026-12-21')).toBe('2026-12-21');
    expect(chonNgayHocCuoi('2026-12-15', '2026-12-19', '2026-12-21')).toBe(
      '2026-12-15',
    );
  });

  it('chặn ngày sau hôm nay, trừ khi gợi ý là buổi tương lai đã ghi nghỉ không phép', () => {
    expect(() =>
      chonNgayHocCuoi('2026-12-22', '2026-12-19', '2026-12-21'),
    ).toThrow(BadRequestException);
    expect(chonNgayHocCuoi(undefined, '2026-12-23', '2026-12-21')).toBe(
      '2026-12-23',
    );
    expect(() =>
      chonNgayHocCuoi('2026-12-24', '2026-12-23', '2026-12-21'),
    ).toThrow(/không được sau 2026-12-23/);
  });
});

describe('loaiDongDuocPhep (sơ đồ B2)', () => {
  it('DANG_HOC kết thúc hoặc hủy, TAM_DUNG chỉ hủy, trạng thái khác không đóng được', () => {
    expect(loaiDongDuocPhep('DANG_HOC')).toEqual([
      LoaiDongLop.KET_THUC,
      LoaiDongLop.HUY,
    ]);
    expect(loaiDongDuocPhep('TAM_DUNG')).toEqual([LoaiDongLop.HUY]);
    for (const tt of ['HOC_THU', 'KET_THUC', 'HUY']) {
      expect(loaiDongDuocPhep(tt)).toEqual([]);
    }
  });
});

describe('ngayKetThucHieuLuc (khoảng nửa mở [tu, den))', () => {
  it('den = ngày học cuối + 1 để buổi ngày cuối vẫn tính tiền', () => {
    expect(ngayKetThucHieuLuc('2026-12-19', '2026-11-01')).toBe('2026-12-20');
    expect(ngayKetThucHieuLuc('2026-12-19', '2026-12-19')).toBe('2026-12-20');
  });

  it('trả null khi den không lớn hơn tu (tránh vi phạm CHECK hieu_luc_hop_le)', () => {
    expect(ngayKetThucHieuLuc('2026-12-19', '2026-12-20')).toBeNull();
    expect(ngayKetThucHieuLuc('2026-12-19', '2026-12-25')).toBeNull();
  });
});

describe('chonBuoiHuyKhiTamDung', () => {
  it('chỉ hủy buổi THUONG/HOC_BU CHUA_DIEN_RA chưa bắt đầu từ tuNgay, đánh dấu buổi trong khoảng tạm dừng', () => {
    const bayGio = ngayGioVietNamSangDate('2026-12-22', '12:00');
    const truocTuNgay = buoi('2026-12-21', '18:00', {
      trangThai: 'CHUA_DIEN_RA',
    });
    const daBatDauHomNay = buoi('2026-12-22', '08:00', {
      trangThai: 'CHUA_DIEN_RA',
    });
    const chieuHomNay = buoi('2026-12-22', '18:00', {
      trangThai: 'CHUA_DIEN_RA',
    });
    const hocBu = buoi('2026-12-26', '09:00', {
      trangThai: 'CHUA_DIEN_RA',
      loai: 'HOC_BU',
    });
    const hocThu = buoi('2026-12-27', '09:00', {
      trangThai: 'CHUA_DIEN_RA',
      loai: 'HOC_THU',
    });
    const daNghi = buoi('2026-12-28', '18:00', { trangThai: 'NGHI_CO_PHEP' });
    const sauHocLai = buoi('2027-01-06', '18:00', {
      trangThai: 'CHUA_DIEN_RA',
    });
    const dungNgayHocLai = buoi('2027-01-05', '18:00', {
      trangThai: 'CHUA_DIEN_RA',
    });

    const kq = chonBuoiHuyKhiTamDung(
      [
        sauHocLai,
        truocTuNgay,
        daBatDauHomNay,
        chieuHomNay,
        hocBu,
        hocThu,
        daNghi,
        dungNgayHocLai,
      ],
      '2026-12-22',
      '2027-01-05',
      bayGio,
    );

    expect(kq.map((k) => [k.buoi.id, k.trongThoiGianTamDung])).toEqual([
      [chieuHomNay.id, true],
      [hocBu.id, true],
      [dungNgayHocLai.id, false],
      [sauHocLai.id, false],
    ]);
  });
});

describe('docThongTinTamDung', () => {
  const giaTri = {
    nhomLyDo: NhomLyDoTamDung.HOC_VIEN_NGHI_DAI_NGAY,
    tuNgay: '2026-12-01',
    ngayHocLaiDuKien: '2026-12-15',
    soNgayToiDa: 30,
  };

  it('tính số ngày đã tạm dừng và cờ quá hạn theo hôm nay', () => {
    expect(docThongTinTamDung(giaTri, 'Đi xa', '2026-12-10')).toEqual({
      nhomLyDo: NhomLyDoTamDung.HOC_VIEN_NGHI_DAI_NGAY,
      lyDo: 'Đi xa',
      tuNgay: '2026-12-01',
      ngayHocLaiDuKien: '2026-12-15',
      soNgayDuKien: 14,
      soNgayDaTamDung: 9,
      quaHanHocLai: false,
      quaHanToiDa: false,
    });
    expect(docThongTinTamDung(giaTri, null, '2026-12-15')?.quaHanHocLai).toBe(
      false,
    );
    expect(docThongTinTamDung(giaTri, null, '2026-12-16')?.quaHanHocLai).toBe(
      true,
    );
    expect(docThongTinTamDung(giaTri, null, '2026-12-31')?.quaHanToiDa).toBe(
      false,
    );
    expect(docThongTinTamDung(giaTri, null, '2027-01-01')?.quaHanToiDa).toBe(
      true,
    );
    expect(
      docThongTinTamDung(giaTri, null, '2026-11-28')?.soNgayDaTamDung,
    ).toBe(0);
  });

  it('dữ liệu nhật ký hỏng trả null thay vì làm vỡ màn chi tiết lớp', () => {
    expect(docThongTinTamDung(null, null, '2026-12-10')).toBeNull();
    expect(docThongTinTamDung('TAM_DUNG', null, '2026-12-10')).toBeNull();
    expect(
      docThongTinTamDung({ ...giaTri, nhomLyDo: 'X' }, null, '2026-12-10'),
    ).toBeNull();
    expect(
      docThongTinTamDung(
        { ...giaTri, tuNgay: '01/12/2026' },
        null,
        '2026-12-10',
      ),
    ).toBeNull();
  });
});

describe('ngayHocCuoiGoiY', () => {
  it('lấy ngày (giờ VN) của buổi DA_DIEN_RA / NGHI_KHONG_PHEP muộn nhất', () => {
    expect(
      ngayHocCuoiGoiY([
        buoi('2026-12-15', '18:00'),
        buoi('2026-12-19', '23:30', {
          trangThai: 'NGHI_KHONG_PHEP',
          benNghi: 'GIA_SU',
        }),
        buoi('2026-12-22', '18:00', { trangThai: 'CHUA_DIEN_RA' }),
        buoi('2026-12-20', '18:00', { trangThai: 'NGHI_CO_PHEP' }),
      ]),
    ).toBe('2026-12-19');
    expect(
      ngayHocCuoiGoiY([buoi('2026-12-22', '18:00', { trangThai: 'HUY' })]),
    ).toBeNull();
  });
});

describe('tinhQuyetToanDongLop (Bảng 18, Bảng 25 dòng 1 & 9)', () => {
  const bayGio = ngayGioVietNamSangDate('2026-11-27', '10:00');
  const chay = (
    danhSach: BuoiQuyetToan[],
    ngayHocCuoi = '2026-11-25',
    trangThaiLop = 'DANG_HOC',
    ghiDanh: GhiDanhQuyetToan[] = GHI_DANH,
  ) =>
    tinhQuyetToanDongLop({
      trangThaiLop,
      buoi: danhSach,
      ghiDanh,
      tyLe: TY_LE,
      ngayHocCuoi,
      bayGio,
    });

  it('khớp ví dụ Figma: 7 buổi × 300.000 = 2.100.000, GS nghỉ không phép 0đ, 2 buổi tương lai chuyển HUY', () => {
    const daHoc = [
      '2026-11-02',
      '2026-11-05',
      '2026-11-09',
      '2026-11-12',
      '2026-11-16',
      '2026-11-19',
      '2026-11-23',
    ].map((n) => buoi(n, '18:00'));
    const gsNghi = buoi('2026-11-25', '18:00', {
      trangThai: 'NGHI_KHONG_PHEP',
      benNghi: 'GIA_SU',
      diemDanh: [],
    });
    const tuongLai = [
      buoi('2026-11-28', '18:00', { trangThai: 'CHUA_DIEN_RA', diemDanh: [] }),
      buoi('2026-12-02', '18:00', { trangThai: 'CHUA_DIEN_RA', diemDanh: [] }),
    ];

    const kq = chay([...tuongLai, gsNghi, ...daHoc]);

    expect(kq.nhomBuoi).toEqual([
      {
        nhom: NhomBuoiQuyetToan.DA_DIEN_RA,
        soBuoi: 7,
        heSoHocPhi: 100,
        hocPhi: 2_100_000,
      },
      {
        nhom: NhomBuoiQuyetToan.HOC_THU_DAT,
        soBuoi: 0,
        heSoHocPhi: 100,
        hocPhi: 0,
      },
      {
        nhom: NhomBuoiQuyetToan.HOC_THU_KHONG_DAT,
        soBuoi: 0,
        heSoHocPhi: 0,
        hocPhi: 0,
      },
      {
        nhom: NhomBuoiQuyetToan.HOC_VIEN_NGHI_KHONG_PHEP,
        soBuoi: 0,
        heSoHocPhi: 50,
        hocPhi: 0,
      },
      {
        nhom: NhomBuoiQuyetToan.GIA_SU_NGHI_KHONG_PHEP,
        soBuoi: 1,
        heSoHocPhi: 0,
        hocPhi: 0,
      },
      {
        nhom: NhomBuoiQuyetToan.NGHI_CO_PHEP,
        soBuoi: 0,
        heSoHocPhi: 0,
        hocPhi: 0,
      },
    ]);
    expect(kq.tongHocPhi).toBe(2_100_000);
    expect(kq.buoiSeHuy.map((b) => b.id)).toEqual(tuongLai.map((b) => b.id));
    expect(kq.buoiChuaChot).toEqual([]);
    expect(kq.coTheDong).toBe(true);
    expect(kq.lyDoKhongTheDong).toBeNull();
  });

  it('học viên nghỉ không phép chưa có điểm danh: 50% × đơn giá cho mỗi ghi danh hiệu lực; có điểm danh thì theo điểm danh', () => {
    const chuaCoDiemDanh = buoi('2026-11-20', '18:00', {
      trangThai: 'NGHI_KHONG_PHEP',
      benNghi: 'HOC_VIEN',
      diemDanh: [],
    });
    const coDiemDanh = buoi('2026-11-21', '18:00', {
      trangThai: 'NGHI_KHONG_PHEP',
      benNghi: 'HOC_VIEN',
      diemDanh: [
        { ghiDanhId: 31, trangThai: 'VANG_KHONG_PHEP', daVaoPhieuKhoa: false },
      ],
    });
    const kq = chay([chuaCoDiemDanh, coDiemDanh]);
    const hvNghi = kq.nhomBuoi.find(
      (n) => n.nhom === NhomBuoiQuyetToan.HOC_VIEN_NGHI_KHONG_PHEP,
    );
    expect(hvNghi).toMatchObject({ soBuoi: 2, hocPhi: 300_000 });
  });

  it('lớp nhóm tính theo điểm danh từng học viên và đơn giá hiệu lực tại ngày buổi', () => {
    const ghiDanh: GhiDanhQuyetToan[] = [
      {
        ...GHI_DANH[0],
        gia: [
          { hieuLucTuNgay: '2026-11-01', hocPhiMoiBuoi: 200_000 },
          { hieuLucTuNgay: '2026-11-15', hocPhiMoiBuoi: 220_000 },
        ],
      },
      {
        id: 32,
        trangThai: 'DANG_HOC',
        hieuLucTuNgay: ngaySangDate('2026-11-01'),
        hieuLucDenNgay: null,
        gia: [{ hieuLucTuNgay: '2026-11-01', hocPhiMoiBuoi: 200_000 }],
      },
    ];
    const truocTangGia = buoi('2026-11-10', '18:00', {
      diemDanh: [
        { ghiDanhId: 31, trangThai: 'CO_MAT', daVaoPhieuKhoa: false },
        { ghiDanhId: 32, trangThai: 'VANG_CO_PHEP', daVaoPhieuKhoa: false },
      ],
    });
    const sauTangGia = buoi('2026-11-17', '18:00', {
      diemDanh: [
        { ghiDanhId: 31, trangThai: 'CO_MAT', daVaoPhieuKhoa: false },
        { ghiDanhId: 32, trangThai: 'VANG_KHONG_PHEP', daVaoPhieuKhoa: false },
      ],
    });
    const kq = chay(
      [truocTangGia, sauTangGia],
      '2026-11-25',
      'DANG_HOC',
      ghiDanh,
    );
    // 200.000 + 0 + 220.000 + 50% × 200.000
    expect(kq.nhomBuoi[0]).toMatchObject({ soBuoi: 2, hocPhi: 520_000 });
  });

  it('học thử ĐẠT tính 100%, KHÔNG ĐẠT 0%; chưa có kết quả thì chặn đóng lớp', () => {
    const dat = buoi('2026-11-01', '09:00', {
      loai: 'HOC_THU',
      ketQuaHocThu: 'DAT',
    });
    const khongDat = buoi('2026-11-02', '09:00', {
      loai: 'HOC_THU',
      ketQuaHocThu: 'KHONG_DAT',
    });
    const kq = chay([dat, khongDat]);
    expect(kq.nhomBuoi[1]).toMatchObject({ soBuoi: 1, hocPhi: 300_000 });
    expect(kq.nhomBuoi[2]).toMatchObject({ soBuoi: 1, hocPhi: 0 });

    const chuaKetQua = buoi('2026-11-03', '09:00', { loai: 'HOC_THU' });
    expect(chay([chuaKetQua]).buoiChuaChot.map((b) => b.id)).toEqual([
      chuaKetQua.id,
    ]);
  });

  it('bỏ qua dòng điểm danh đã vào phiếu đã phát hành; buổi đã vào phiếu hết thì đếm riêng', () => {
    const daVaoPhieu = buoi('2026-11-05', '18:00', {
      diemDanh: [{ ghiDanhId: 31, trangThai: 'CO_MAT', daVaoPhieuKhoa: true }],
    });
    const conLai = buoi('2026-11-24', '18:00');
    const kq = chay([daVaoPhieu, conLai]);
    expect(kq.soBuoiDaVaoPhieu).toBe(1);
    expect(kq.nhomBuoi[0]).toMatchObject({ soBuoi: 1, hocPhi: 300_000 });
  });

  it('chặn đóng lớp khi còn buổi chưa chốt: CHO_XAC_NHAN, CHUA_DIEN_RA đã bắt đầu, buổi còn lại trong ngày học cuối, nghỉ không phép chưa rõ bên', () => {
    const choXacNhan = buoi('2026-11-24', '18:00', {
      trangThai: 'CHO_XAC_NHAN',
    });
    const quaGioChuaCapNhat = buoi('2026-11-27', '08:00', {
      trangThai: 'CHUA_DIEN_RA',
    });
    const chieuNgayCuoi = buoi('2026-11-27', '18:00', {
      trangThai: 'CHUA_DIEN_RA',
    });
    const chuaRoBen = buoi('2026-11-20', '18:00', {
      trangThai: 'NGHI_KHONG_PHEP',
      benNghi: null,
    });

    const kq = chay(
      [choXacNhan, quaGioChuaCapNhat, chieuNgayCuoi, chuaRoBen],
      '2026-11-27',
    );

    expect(kq.coTheDong).toBe(false);
    expect(kq.buoiChuaChot.map((b) => b.id)).toEqual([
      chuaRoBen.id,
      choXacNhan.id,
      quaGioChuaCapNhat.id,
      chieuNgayCuoi.id,
    ]);
    expect(kq.buoiSeHuy).toEqual([]);
    expect(kq.lyDoKhongTheDong).toMatch(/Còn 4 buổi chưa chốt trạng thái/);
  });

  it('chặn khi có buổi đã diễn ra sau ngày học cuối; nghỉ có phép và buổi đã hủy sau ngày cuối thì bỏ qua', () => {
    const sauNgayCuoi = buoi('2026-11-26', '18:00');
    const coPhep = buoi('2026-11-26', '20:00', { trangThai: 'NGHI_CO_PHEP' });
    const daHuy = buoi('2026-11-28', '18:00', { trangThai: 'HUY' });
    const kq = chay([sauNgayCuoi, coPhep, daHuy], '2026-11-25');
    expect(kq.buoiChuaChot.map((b) => b.id)).toEqual([sauNgayCuoi.id]);
    expect(kq.lyDoKhongTheDong).toMatch(
      /sau ngày học cuối 2026-11-25.*chọn ngày học cuối muộn hơn/,
    );
    expect(kq.nhomBuoi[5].soBuoi).toBe(0);
  });

  it('nghỉ có phép đến ngày học cuối vào nhóm NGHI_CO_PHEP với 0đ', () => {
    const coPhep = buoi('2026-11-24', '18:00', {
      trangThai: 'NGHI_CO_PHEP',
      benNghi: 'HOC_VIEN',
      diemDanh: [],
    });
    expect(chay([coPhep]).nhomBuoi[5]).toMatchObject({ soBuoi: 1, hocPhi: 0 });
  });

  it('lớp HOC_THU không đóng được qua quy trình này', () => {
    const kq = chay([], '2026-11-25', 'HOC_THU');
    expect(kq.coTheDong).toBe(false);
    expect(kq.lyDoKhongTheDong).toMatch(/HOC_THU/);
  });
});

describe('mốc cuối ngày theo giờ Việt Nam (UTC+7)', () => {
  // 23:30 VN ngày 22/12 = 16:30 UTC; 00:00 VN ngày 23/12 = 17:00 UTC: cả hai vẫn cùng ngày UTC 22/12.
  const truocNuaDem = (overrides: Partial<BuoiQuyetToan> = {}) => {
    const b = buoi('2026-12-22', '23:30', overrides);
    return {
      ...b,
      thoiGianKetThuc: new Date(b.thoiGianBatDau.getTime() + 25 * 60_000),
    };
  };

  it('tinhQuyetToanDongLop: buổi 23:30 VN ngày học cuối được tính, buổi 00:00 VN hôm sau là sau ngày học cuối', () => {
    const cuoiNgay = truocNuaDem();
    const nuaDem = buoi('2026-12-23', '00:00');
    expect(cuoiNgay.thoiGianBatDau.toISOString()).toBe(
      '2026-12-22T16:30:00.000Z',
    );
    expect(nuaDem.thoiGianBatDau.toISOString()).toBe(
      '2026-12-22T17:00:00.000Z',
    );
    const dauVao = {
      trangThaiLop: 'DANG_HOC',
      ghiDanh: GHI_DANH,
      tyLe: TY_LE,
      ngayHocCuoi: '2026-12-22',
    };

    const kq = tinhQuyetToanDongLop({
      ...dauVao,
      buoi: [cuoiNgay, nuaDem],
      bayGio: ngayGioVietNamSangDate('2026-12-23', '09:00'),
    });
    expect(kq.nhomBuoi[0]).toMatchObject({
      nhom: NhomBuoiQuyetToan.DA_DIEN_RA,
      soBuoi: 1,
      hocPhi: 300_000,
    });
    expect(kq.buoiChuaChot.map((b) => b.id)).toEqual([nuaDem.id]);
    expect(kq.coTheDong).toBe(false);

    // Cùng mốc nhưng buổi 00:00 VN chưa diễn ra (bây giờ 23:45 VN 22/12) → chuyển HUY.
    const nuaDemChuaHoc = buoi('2026-12-23', '00:00', {
      trangThai: 'CHUA_DIEN_RA',
      diemDanh: [],
    });
    const kq2 = tinhQuyetToanDongLop({
      ...dauVao,
      buoi: [cuoiNgay, nuaDemChuaHoc],
      bayGio: ngayGioVietNamSangDate('2026-12-22', '23:45'),
    });
    expect(kq2.buoiSeHuy.map((b) => b.id)).toEqual([nuaDemChuaHoc.id]);
    expect(kq2.coTheDong).toBe(true);
    expect(kq2.tongHocPhi).toBe(300_000);
  });

  it('chonBuoiHuyKhiTamDung và ngayHocCuoiGoiY tính theo ngày giờ VN, không theo ngày UTC', () => {
    const bayGio = ngayGioVietNamSangDate('2026-12-22', '17:00');
    const conNgay22 = truocNuaDem({ trangThai: 'CHUA_DIEN_RA' });
    const sangNgay23 = buoi('2026-12-23', '00:00', {
      trangThai: 'CHUA_DIEN_RA',
    });
    const kq = chonBuoiHuyKhiTamDung(
      [conNgay22, sangNgay23],
      '2026-12-23',
      '2027-01-05',
      bayGio,
    );
    expect(kq.map((k) => k.buoi.id)).toEqual([sangNgay23.id]);

    // 00:30 VN ngày 23/12 = 17:30 UTC ngày 22/12 → gợi ý là 23/12.
    expect(ngayHocCuoiGoiY([buoi('2026-12-23', '00:30')])).toBe('2026-12-23');
  });
});
