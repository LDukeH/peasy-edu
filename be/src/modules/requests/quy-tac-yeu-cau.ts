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

export const LOAI_DOI_TUONG_YEU_CAU = 'YeuCau';

export const HanhDongYeuCau = {
  TAO_MOI: 'TAO_MOI',
  CAP_NHAT_NHU_CAU: 'CAP_NHAT_NHU_CAU',
  CHUYEN_TRANG_THAI: 'CHUYEN_TRANG_THAI',
  HUY_YEU_CAU: 'HUY_YEU_CAU',
} as const;

export const TRANG_THAI_DUOC_SUA_NHU_CAU: readonly TrangThaiYeuCau[] = [
  TrangThaiYeuCau.MOI,
  TrangThaiYeuCau.DA_TU_VAN,
  TrangThaiYeuCau.DANG_TIM_GS,
];

export const TRANG_THAI_DUOC_HUY: readonly TrangThaiYeuCau[] = [
  TrangThaiYeuCau.MOI,
  TrangThaiYeuCau.DA_TU_VAN,
  TrangThaiYeuCau.DANG_TIM_GS,
  TrangThaiYeuCau.DA_DE_XUAT,
  TrangThaiYeuCau.DANG_HOC_THU,
];

/**
 * Kiểm tra môn học đang dùng, áp dụng đúng cấp học, và tuân thủ TT 29/2024:
 * nếu yêu cầu hoặc bất kỳ học viên nào thuộc cấp Tiểu học thì chỉ được chọn nhóm NANG_KHIEU_KY_NANG.
 */
export function kiemTraMonHocVaTT29(
  monHoc: { dangSuDung: boolean; nhom: string; capHocApDung: string[] },
  capHocYeuCau: CapHoc,
  capHocHocViens: readonly string[],
): void {
  if (!monHoc.dangSuDung) {
    throw new BadRequestException('Môn học hiện đã ngừng sử dụng');
  }

  const coTieuHoc =
    capHocYeuCau === CapHoc.TIEU_HOC ||
    capHocHocViens.includes(CapHoc.TIEU_HOC);
  if (coTieuHoc && monHoc.nhom !== NhomMon.NANG_KHIEU_KY_NANG) {
    throw new BadRequestException(
      'Cấp Tiểu học chỉ được đăng ký nhóm môn năng khiếu – kỹ năng theo Thông tư 29/2024',
    );
  }
  if (coTieuHoc && !monHoc.capHocApDung.includes(CapHoc.TIEU_HOC)) {
    throw new BadRequestException(
      'Môn học không áp dụng cho cấp Tiểu học',
    );
  }

  if (!monHoc.capHocApDung.includes(capHocYeuCau)) {
    throw new BadRequestException(
      'Môn học không áp dụng cho cấp học đã chọn',
    );
  }
}

export function kiemTraDiaChiHoc(
  hinhThuc: HinhThucHoc,
  diaChi: string | null | undefined,
): void {
  if (hinhThuc === HinhThucHoc.TAI_NHA && (!diaChi || !diaChi.trim())) {
    throw new BadRequestException(
      'Học tại nhà bắt buộc phải có địa chỉ học hợp lệ',
    );
  }
}

/**
 * Ma trận chuyển trạng thái yêu cầu:
 * - DIEU_PHOI: MOI → DA_TU_VAN, DA_TU_VAN → DANG_TIM_GS,
 *   {MOI, DA_TU_VAN, DANG_TIM_GS, DA_DE_XUAT, DANG_HOC_THU} → HUY
 * - PHU_HUYNH: chỉ {MOI, DA_TU_VAN, DANG_TIM_GS, DA_DE_XUAT, DANG_HOC_THU} → HUY; cố chuyển đích khác → 403
 */
export function kiemTraChuyenTrangThai(
  vaiTro: VaiTro,
  hienTai: TrangThaiYeuCau,
  dich: TrangThaiCapNhatYeuCau,
): void {
  if (vaiTro === VaiTro.PHU_HUYNH && dich !== TrangThaiCapNhatYeuCau.HUY) {
    throw new ForbiddenException(
      'Phụ huynh chỉ có quyền hủy yêu cầu tìm gia sư',
    );
  }

  if (dich === TrangThaiCapNhatYeuCau.HUY) {
    if (!TRANG_THAI_DUOC_HUY.includes(hienTai)) {
      throw new ConflictException(
        `Không thể hủy yêu cầu đang ở trạng thái ${hienTai}`,
      );
    }
    return;
  }

  const hopLe =
    (hienTai === TrangThaiYeuCau.MOI &&
      dich === TrangThaiCapNhatYeuCau.DA_TU_VAN) ||
    (hienTai === TrangThaiYeuCau.DA_TU_VAN &&
      dich === TrangThaiCapNhatYeuCau.DANG_TIM_GS);
  if (!hopLe) {
    throw new ConflictException(
      `Không thể chuyển yêu cầu từ trạng thái ${hienTai} sang ${dich}`,
    );
  }
}
