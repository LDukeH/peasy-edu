/**
 * Contract enums cho Lớp học, Ghi danh, Phân công, Lịch cố định & Buổi học.
 * Không import @prisma/client vào tầng DTO.
 */

export enum TrangThaiLopHoc {
  HOC_THU = 'HOC_THU',
  DANG_HOC = 'DANG_HOC',
  TAM_DUNG = 'TAM_DUNG',
  KET_THUC = 'KET_THUC',
  HUY = 'HUY',
}

/** Chế độ mở lớp trên POST /classes. */
export enum LoaiTaoLop {
  HOC_THU = 'HOC_THU',
  CHINH_THUC = 'CHINH_THUC',
}

/** Kết quả buổi học thử (Mục 4.2.13, 6.4). */
export enum KetQuaHocThu {
  DAT = 'DAT',
  KHONG_DAT = 'KHONG_DAT',
}

export enum TrangThaiGhiDanh {
  DANG_HOC = 'DANG_HOC',
  DA_ROI = 'DA_ROI',
}

export enum LoaiPhanCong {
  CHINH = 'CHINH',
  DAY_THAY = 'DAY_THAY',
}

export enum LoaiBuoiHoc {
  HOC_THU = 'HOC_THU',
  THUONG = 'THUONG',
  HOC_BU = 'HOC_BU',
}

export enum TrangThaiBuoiHoc {
  CHUA_DIEN_RA = 'CHUA_DIEN_RA',
  CHO_XAC_NHAN = 'CHO_XAC_NHAN',
  DA_DIEN_RA = 'DA_DIEN_RA',
  NGHI_CO_PHEP = 'NGHI_CO_PHEP',
  NGHI_KHONG_PHEP = 'NGHI_KHONG_PHEP',
  HUY = 'HUY',
}

/** Mã lỗi phân biệt nguyên nhân 409 trên các API kiểm tra trùng lịch S05. */
export enum MaLoiTrungLich {
  LICH_TRUNG = 'LICH_TRUNG',
  LICH_TRUNG_DB = 'LICH_TRUNG_DB',
  TRANG_THAI_KHONG_HOP_LE = 'TRANG_THAI_KHONG_HOP_LE',
}

export enum DoiTuongTrungLich {
  GIA_SU = 'GIA_SU',
  HOC_VIEN = 'HOC_VIEN',
}

export enum LoaiCanhBaoLich {
  DEM_DI_CHUYEN_NGAN = 'DEM_DI_CHUYEN_NGAN',
}

/** Điểm danh từng học viên trong buổi (Mục 4.2.16, Bảng 18) – khớp enum Prisma TrangThaiDiemDanh. */
export enum TrangThaiDiemDanh {
  CO_MAT = 'CO_MAT',
  VANG_CO_PHEP = 'VANG_CO_PHEP',
  VANG_KHONG_PHEP = 'VANG_KHONG_PHEP',
}

/** Bên báo nghỉ buổi học – khớp enum Prisma BenNghi. */
export enum BenNghi {
  HOC_VIEN = 'HOC_VIEN',
  GIA_SU = 'GIA_SU',
}

/** Trạng thái xác nhận buổi học của người thanh toán – khớp enum Prisma TrangThaiXacNhanBuoiHoc. */
export enum TrangThaiXacNhanBuoiHoc {
  CHUA_XAC_NHAN = 'CHUA_XAC_NHAN',
  DA_XAC_NHAN = 'DA_XAC_NHAN',
  PHAN_DOI = 'PHAN_DOI',
  TU_DONG_XAC_NHAN = 'TU_DONG_XAC_NHAN',
}

/** Enum tầng DTO/API: phản hồi phụ huynh trên POST /sessions/:id/confirm. */
export enum PhanHoiXacNhanPhuHuynh {
  DA_XAC_NHAN = 'DA_XAC_NHAN',
  PHAN_DOI = 'PHAN_DOI',
}

/** Enum tầng DTO/API: hướng xử lý phản đối cấp người thanh toán trên POST /sessions/:id/disputes/:nguoiThanhToanId/resolve. */
export enum HuongXuLyPhanDoi {
  GIU_NGUYEN = 'GIU_NGUYEN',
  DIEU_CHINH_DIEM_DANH = 'DIEU_CHINH_DIEM_DANH',
}

/**
 * Enum tầng DTO/API: các trạng thái đích được phép trên PATCH /sessions/:id/status.
 * Loại trừ DA_DIEN_RA (phải đi qua POST /sessions/:id/attendance) và CHO_XAC_NHAN (trạng thái hệ thống).
 */
export enum TrangThaiBuoiHocDieuChinh {
  CHUA_DIEN_RA = 'CHUA_DIEN_RA',
  NGHI_CO_PHEP = 'NGHI_CO_PHEP',
  NGHI_KHONG_PHEP = 'NGHI_KHONG_PHEP',
  HUY = 'HUY',
}
