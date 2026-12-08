/**
 * Contract enums cho Học phí, Phiếu thu, Thù lao (Mục 4.2.17–4.2.19, 6.7).
 * Khớp enum Prisma cùng tên; không import @prisma/client vào tầng DTO.
 */

/** Trạng thái phiếu học phí (sơ đồ B4). */
export enum TrangThaiPhieuHocPhi {
  NHAP = 'NHAP',
  DA_PHAT_HANH = 'DA_PHAT_HANH',
  THANH_TOAN_MOT_PHAN = 'THANH_TOAN_MOT_PHAN',
  DA_THANH_TOAN = 'DA_THANH_TOAN',
  QUA_HAN = 'QUA_HAN',
  DA_HUY = 'DA_HUY',
}

export enum PhuongThucThanhToan {
  TIEN_MAT = 'TIEN_MAT',
  CHUYEN_KHOAN = 'CHUYEN_KHOAN',
}

/** Phiếu thu không bị xóa, chỉ hủy có lý do (Mục 4.2.18). */
export enum TrangThaiPhieuThu {
  HOP_LE = 'HOP_LE',
  DA_HUY = 'DA_HUY',
}

/** Trạng thái bảng thù lao gia sư (sơ đồ B4, Mục 4.2.19). */
export enum TrangThaiBangThuLao {
  NHAP = 'NHAP',
  DA_CHOT = 'DA_CHOT',
  DA_CHI_TRA = 'DA_CHI_TRA',
}

/** Người thanh toán là phụ huynh, hoặc học viên đã thành niên tự đứng tên. */
export enum LoaiNguoiThanhToan {
  PHU_HUYNH = 'PHU_HUYNH',
  HOC_VIEN = 'HOC_VIEN',
}
