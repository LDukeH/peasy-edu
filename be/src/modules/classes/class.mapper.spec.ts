import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { MaLoiTrungLich } from '../../common/enums/lop-hoc.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { chuoiSangTime, ngaySangDate } from '../../common/ngay-gio.js';
import {
  type ClassDetailRow,
  type ClassSummaryRow,
  anhXaChiTietLop,
  anhXaTomTatLop,
  taoLoiTrungLich,
} from './class.mapper.js';

describe('class.mapper', () => {
  const summaryRow: ClassSummaryRow = {
    id: 12,
    ma: 'LP00012',
    yeuCauId: 7,
    yeuCau: { ma: 'YC00007' },
    monHoc: { id: 1, ma: 'MH01', ten: 'Toán' },
    capHoc: 'THCS',
    khoiLop: 'Lớp 8',
    hinhThuc: 'TAI_NHA',
    diaDiem: '123 Nguyễn Văn Cừ',
    urlHocOnline: null,
    soBuoiMoiTuan: 2,
    thoiLuongPhut: 90,
    ngayBatDau: ngaySangDate('2026-12-07'),
    trangThai: 'DANG_HOC',
    phanCong: [
      {
        thuLaoMoiBuoi: 180_000,
        giaSu: { id: 16, ma: 'GS00016', hoTen: 'Vũ Ngọc Hân' },
      },
    ],
    ghiDanh: [{ gia: [{ hocPhiMoiBuoi: 250_000 }] }],
  };

  const detailRow: ClassDetailRow = {
    ...summaryRow,
    nhanVienPhuTrach: { id: 2, ma: 'NV002', hoTen: 'Trần Minh Anh' },
    mucTieu: 'Ôn thi',
    soBuoiDuKien: 24,
    ngayKetThucDuKien: null,
    lyDoTamDungHoacHuy: null,
    phanCong: [
      {
        id: 21,
        ma: 'PC00021',
        loai: 'CHINH',
        hieuLucTuNgay: ngaySangDate('2020-12-07'),
        hieuLucDenNgay: null,
        thuLaoMoiBuoi: 180_000,
        giaSu: {
          id: 16,
          ma: 'GS00016',
          hoTen: 'Vũ Ngọc Hân',
          soDienThoai: '0903826154',
        },
      },
    ],
    ghiDanh: [
      {
        id: 31,
        ma: 'GD00031',
        nguoiThanhToanId: 4,
        hieuLucTuNgay: ngaySangDate('2026-12-07'),
        hieuLucDenNgay: null,
        trangThai: 'DANG_HOC',
        hocVien: {
          id: 5,
          ma: 'HV00005',
          hoTen: 'Nguyễn Gia Bảo',
          capHoc: 'THCS',
          khoiLop: 'Lớp 8',
        },
        gia: [{ hocPhiMoiBuoi: 250_000 }],
      },
    ],
    lichHocCoDinh: [
      {
        id: 51,
        ma: 'LP00012-LC01',
        thu: 2,
        gioBatDau: chuoiSangTime('18:00'),
        gioKetThuc: chuoiSangTime('19:30'),
        hieuLucTuNgay: ngaySangDate('2026-12-07'),
        hieuLucDenNgay: null,
      },
    ],
    buoiHoc: [],
  };

  it('ẩn hocPhiMoiBuoi với GIA_SU và ẩn thuLaoMoiBuoi với PHU_HUYNH ở cả list & detail', () => {
    const gsList = anhXaTomTatLop(summaryRow, VaiTro.GIA_SU);
    expect(gsList.hocPhiMoiBuoi).toBeNull();
    expect(gsList.thuLaoMoiBuoi).toBe(180_000);

    const phList = anhXaTomTatLop(summaryRow, VaiTro.PHU_HUYNH);
    expect(phList.hocPhiMoiBuoi).toBe(250_000);
    expect(phList.thuLaoMoiBuoi).toBeNull();

    const dpDetail = anhXaChiTietLop(detailRow, VaiTro.DIEU_PHOI);
    expect(dpDetail.phanCongHienTai?.thuLaoMoiBuoi).toBe(180_000);
    expect(dpDetail.ghiDanh[0].hocPhiMoiBuoi).toBe(250_000);

    const gsDetail = anhXaChiTietLop(detailRow, VaiTro.GIA_SU);
    expect(gsDetail.phanCongHienTai?.thuLaoMoiBuoi).toBe(180_000);
    expect(gsDetail.ghiDanh[0].hocPhiMoiBuoi).toBeNull();

    const phDetail = anhXaChiTietLop(detailRow, VaiTro.PHU_HUYNH);
    expect(phDetail.phanCongHienTai?.thuLaoMoiBuoi).toBeNull();
    expect(phDetail.ghiDanh[0].hocPhiMoiBuoi).toBe(250_000);
  });

  it('lớp KET_THUC/HUY không còn phân công / lịch cố định hiện hành dù dòng chưa đóng hiệu lực', () => {
    // Dòng có hiệu lực từ sau ngày đóng giữ hieuLucDenNgay = null (CHECK den > tu).
    for (const trangThai of ['KET_THUC', 'HUY'] as const) {
      const list = anhXaTomTatLop({ ...summaryRow, trangThai }, VaiTro.QUAN_LY);
      expect(list.giaSuHienTai).toBeNull();
      expect(list.thuLaoMoiBuoi).toBeNull();

      const detail = anhXaChiTietLop(
        { ...detailRow, trangThai },
        VaiTro.QUAN_LY,
      );
      expect(detail.phanCongHienTai).toBeNull();
      expect(detail.lichCoDinhHienTai).toEqual([]);
      expect(detail.ghiDanh).toHaveLength(1);
    }

    for (const trangThai of ['HOC_THU', 'DANG_HOC', 'TAM_DUNG'] as const) {
      expect(
        anhXaTomTatLop({ ...summaryRow, trangThai }, VaiTro.QUAN_LY)
          .giaSuHienTai,
      ).toMatchObject({ id: 16 });
      const detail = anhXaChiTietLop(
        { ...detailRow, trangThai },
        VaiTro.QUAN_LY,
      );
      expect(detail.phanCongHienTai).toMatchObject({ id: 21 });
      expect(detail.lichCoDinhHienTai).toHaveLength(1);
    }
  });

  it('bàn giao lúc nửa đêm Việt Nam, ẩn phân công sắp tới sau khi đóng lớp', () => {
    vi.useFakeTimers();
    try {
      const moc = ngaySangDate('2026-12-01');
      const pc = detailRow.phanCong[0];
      const row = {
        ...detailRow,
        phanCong: [
          { ...pc, hieuLucDenNgay: moc },
          { ...pc, id: 22, hieuLucTuNgay: moc },
        ],
      };
      vi.setSystemTime(new Date('2026-11-30T16:59:59Z'));
      for (const trangThai of ['DANG_HOC', 'TAM_DUNG'] as const) {
        const detail = anhXaChiTietLop({ ...row, trangThai }, VaiTro.DIEU_PHOI);
        expect(detail.phanCongHienTai?.id).toBe(21);
        expect(detail.phanCongSapToi?.id).toBe(22);
      }
      for (const trangThai of ['KET_THUC', 'HUY'] as const) {
        const detail = anhXaChiTietLop({ ...row, trangThai }, VaiTro.QUAN_LY);
        expect(detail.phanCongHienTai).toBeNull();
        expect(detail.phanCongSapToi).toBeNull();
      }
      for (const role of [VaiTro.GIA_SU, VaiTro.PHU_HUYNH]) {
        expect(anhXaChiTietLop(row, role).phanCongSapToi).toBeNull();
      }
      vi.setSystemTime(new Date('2026-11-30T17:00:00Z'));
      const detail = anhXaChiTietLop(row, VaiTro.DIEU_PHOI);
      expect(detail.phanCongHienTai?.id).toBe(22);
      expect(detail.phanCongSapToi).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('taoLoiTrungLich dựng đúng payload ScheduleConflictErrorDto 409', () => {
    const err = taoLoiTrungLich(
      MaLoiTrungLich.LICH_TRUNG_DB,
      'Trùng lịch gia sư ở tầng cơ sở dữ liệu',
    );
    expect(err).toBeInstanceOf(ConflictException);
    expect(err.getResponse()).toEqual({
      statusCode: 409,
      message: 'Trùng lịch gia sư ở tầng cơ sở dữ liệu',
      error: 'Conflict',
      code: MaLoiTrungLich.LICH_TRUNG_DB,
      chiTietTrung: [],
    });
  });
});
