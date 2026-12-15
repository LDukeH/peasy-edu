import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { CapHoc, NhomMon } from '../../common/enums/mon-hoc.enum.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import {
  HinhThucHoc,
  TrangThaiCapNhatYeuCau,
  TrangThaiYeuCau,
} from '../../common/enums/yeu-cau.enum.js';
import {
  kiemTraChuyenTrangThai,
  kiemTraDiaChiHoc,
  kiemTraMonHocVaTT29,
} from './quy-tac-yeu-cau.js';

describe('quy-tac-yeu-cau', () => {
  describe('kiemTraMonHocVaTT29', () => {
    const monToan = {
      dangSuDung: true,
      nhom: NhomMon.VAN_HOA,
      capHocApDung: [CapHoc.THCS, CapHoc.THPT],
    };
    const monPiano = {
      dangSuDung: true,
      nhom: NhomMon.NANG_KHIEU_KY_NANG,
      capHocApDung: [CapHoc.TIEU_HOC, CapHoc.THCS],
    };

    it('chặn môn ngừng sử dụng → 400', () => {
      expect(() =>
        kiemTraMonHocVaTT29(
          { ...monToan, dangSuDung: false },
          CapHoc.THCS,
          [CapHoc.THCS],
        ),
      ).toThrow(BadRequestException);
    });

    it('chặn Tiểu học chọn môn văn hóa/ngoại ngữ/luyện thi (TT 29/2024) → 400', () => {
      expect(() =>
        kiemTraMonHocVaTT29(
          { ...monToan, capHocApDung: [CapHoc.TIEU_HOC, CapHoc.THCS] },
          CapHoc.TIEU_HOC,
          [CapHoc.TIEU_HOC],
        ),
      ).toThrow(BadRequestException);
    });

    it('chặn lách TT 29: nhuCau.capHoc = THCS nhưng có học viên TIEU_HOC chọn môn VAN_HOA → 400', () => {
      expect(() =>
        kiemTraMonHocVaTT29(monToan, CapHoc.THCS, [
          CapHoc.THCS,
          CapHoc.TIEU_HOC,
        ]),
      ).toThrow(BadRequestException);
    });

    it('cho phép Tiểu học chọn môn năng khiếu - kỹ năng có áp dụng TIEU_HOC', () => {
      expect(() =>
        kiemTraMonHocVaTT29(monPiano, CapHoc.TIEU_HOC, [CapHoc.TIEU_HOC]),
      ).not.toThrow();
    });

    it('chặn học viên TIEU_HOC khi môn NANG_KHIEU_KY_NANG không có TIEU_HOC trong capHocApDung → 400', () => {
      expect(() =>
        kiemTraMonHocVaTT29(
          {
            dangSuDung: true,
            nhom: NhomMon.NANG_KHIEU_KY_NANG,
            capHocApDung: [CapHoc.THCS, CapHoc.THPT],
          },
          CapHoc.THCS,
          [CapHoc.TIEU_HOC],
        ),
      ).toThrow(BadRequestException);
    });

    it('chặn môn không áp dụng cho cấp học yêu cầu → 400', () => {
      expect(() =>
        kiemTraMonHocVaTT29(monToan, CapHoc.DAI_HOC, [CapHoc.DAI_HOC]),
      ).toThrow(BadRequestException);
    });
  });

  describe('kiemTraDiaChiHoc', () => {
    it('TAI_NHA thiếu địa chỉ hoặc chỉ khoảng trắng → 400', () => {
      expect(() => kiemTraDiaChiHoc(HinhThucHoc.TAI_NHA, null)).toThrow(
        BadRequestException,
      );
      expect(() => kiemTraDiaChiHoc(HinhThucHoc.TAI_NHA, '   ')).toThrow(
        BadRequestException,
      );
    });

    it('ONLINE không cần địa chỉ và TAI_NHA có địa chỉ hợp lệ → pass', () => {
      expect(() => kiemTraDiaChiHoc(HinhThucHoc.ONLINE, null)).not.toThrow();
      expect(() =>
        kiemTraDiaChiHoc(HinhThucHoc.TAI_NHA, 'Quận 1, TP.HCM'),
      ).not.toThrow();
    });
  });

  describe('kiemTraChuyenTrangThai', () => {
    it('DIEU_PHOI chuyển MOI → DA_TU_VAN → DANG_TIM_GS và hủy từ 5 trạng thái đang xử lý → pass', () => {
      expect(() =>
        kiemTraChuyenTrangThai(
          VaiTro.DIEU_PHOI,
          TrangThaiYeuCau.MOI,
          TrangThaiCapNhatYeuCau.DA_TU_VAN,
        ),
      ).not.toThrow();
      expect(() =>
        kiemTraChuyenTrangThai(
          VaiTro.DIEU_PHOI,
          TrangThaiYeuCau.DA_TU_VAN,
          TrangThaiCapNhatYeuCau.DANG_TIM_GS,
        ),
      ).not.toThrow();
      for (const nguon of [
        TrangThaiYeuCau.MOI,
        TrangThaiYeuCau.DA_TU_VAN,
        TrangThaiYeuCau.DANG_TIM_GS,
        TrangThaiYeuCau.DA_DE_XUAT,
        TrangThaiYeuCau.DANG_HOC_THU,
      ]) {
        expect(() =>
          kiemTraChuyenTrangThai(
            VaiTro.DIEU_PHOI,
            nguon,
            TrangThaiCapNhatYeuCau.HUY,
          ),
        ).not.toThrow();
      }
    });

    it('PHU_HUYNH chuyển tiến sang DA_TU_VAN/DANG_TIM_GS → 403; hủy từ các trạng thái đang xử lý (kể cả DA_DE_XUAT, DANG_HOC_THU) → pass', () => {
      expect(() =>
        kiemTraChuyenTrangThai(
          VaiTro.PHU_HUYNH,
          TrangThaiYeuCau.MOI,
          TrangThaiCapNhatYeuCau.DA_TU_VAN,
        ),
      ).toThrow(ForbiddenException);
      for (const nguon of [
        TrangThaiYeuCau.DANG_TIM_GS,
        TrangThaiYeuCau.DA_DE_XUAT,
        TrangThaiYeuCau.DANG_HOC_THU,
      ]) {
        expect(() =>
          kiemTraChuyenTrangThai(
            VaiTro.PHU_HUYNH,
            nguon,
            TrangThaiCapNhatYeuCau.HUY,
          ),
        ).not.toThrow();
      }
    });

    it('nhảy bước, quay ngược, lặp chính trạng thái, nguồn THANH_CONG/HUY → 409', () => {
      const caLoi: [TrangThaiYeuCau, TrangThaiCapNhatYeuCau][] = [
        [TrangThaiYeuCau.MOI, TrangThaiCapNhatYeuCau.DANG_TIM_GS],
        [TrangThaiYeuCau.DANG_TIM_GS, TrangThaiCapNhatYeuCau.DA_TU_VAN],
        [TrangThaiYeuCau.DA_TU_VAN, TrangThaiCapNhatYeuCau.DA_TU_VAN],
        [TrangThaiYeuCau.THANH_CONG, TrangThaiCapNhatYeuCau.HUY],
        [TrangThaiYeuCau.HUY, TrangThaiCapNhatYeuCau.DA_TU_VAN],
        [TrangThaiYeuCau.HUY, TrangThaiCapNhatYeuCau.HUY],
      ];
      for (const [nguon, dich] of caLoi) {
        expect(() =>
          kiemTraChuyenTrangThai(VaiTro.DIEU_PHOI, nguon, dich),
        ).toThrow(ConflictException);
      }
    });
  });
});
