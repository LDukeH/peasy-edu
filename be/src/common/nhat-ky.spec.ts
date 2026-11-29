import { taoBanGhiNhatKy, timTruongThayDoi } from './nhat-ky.js';

describe('nhat-ky', () => {
  it('taoBanGhiNhatKy chuyển null/undefined ở giaTriCu/giaTriMoi thành undefined để Prisma ghi SQL NULL', () => {
    const banGhi = taoBanGhiNhatKy({
      taiKhoanId: 10,
      hanhDong: 'TAO_MOI',
      loaiDoiTuong: 'PhuHuynh',
      maBanGhi: 'PH00001',
      truong: 'hoSo',
      giaTriCu: null,
      giaTriMoi: { hoTen: 'Nguyễn Văn An' },
    });

    expect(banGhi).toEqual({
      taiKhoanId: 10,
      hanhDong: 'TAO_MOI',
      loaiDoiTuong: 'PhuHuynh',
      maBanGhi: 'PH00001',
      truong: 'hoSo',
      giaTriCu: undefined,
      giaTriMoi: { hoTen: 'Nguyễn Văn An' },
      lyDo: null,
    });
  });

  it('timTruongThayDoi bỏ qua trường undefined và trường không đổi giá trị', () => {
    const cu = {
      hoTen: 'Nguyễn Văn An',
      email: 'an@example.com',
      diaChi: 'Quận 1',
      khungGio: [{ thu: 2, gioBatDau: '18:00', gioKetThuc: '19:30' }],
    };
    const moi = {
      hoTen: 'Nguyễn Văn An',
      email: undefined,
      diaChi: null,
      khungGio: [{ thu: 2, gioBatDau: '18:00', gioKetThuc: '19:30' }],
    };

    const thayDoi = timTruongThayDoi(cu, moi, [
      'hoTen',
      'email',
      'diaChi',
      'khungGio',
    ]);
    expect(thayDoi).toEqual([
      { truong: 'diaChi', giaTriCu: 'Quận 1', giaTriMoi: null },
    ]);
  });
});
