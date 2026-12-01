/**
 * Phản hồi của phụ huynh với một hồ sơ đề xuất (Mục 4.2.8).
 * Khớp enum Prisma PhanHoiDeXuatPhuHuynh.
 */
export enum PhanHoiDeXuatPhuHuynh {
  CHUA_PHAN_HOI = 'CHUA_PHAN_HOI',
  CHON = 'CHON',
  TU_CHOI = 'TU_CHOI',
}

/**
 * Phản hồi của gia sư với lời mời nhận lớp (Mục 4.2.8, 6.3).
 * Khớp enum Prisma PhanHoiDeXuatGiaSu; QUA_HAN do server ghi khi quá hạn.
 */
export enum PhanHoiDeXuatGiaSu {
  CHUA_PHAN_HOI = 'CHUA_PHAN_HOI',
  NHAN = 'NHAN',
  TU_CHOI = 'TU_CHOI',
  QUA_HAN = 'QUA_HAN',
}

/** Giá trị PH (hoặc NV ghi nhận hộ) được gửi khi trả lời một hồ sơ. */
export enum KetQuaPhanHoiPhuHuynh {
  CHON = 'CHON',
  TU_CHOI = 'TU_CHOI',
}

/** Giá trị gia sư được gửi khi trả lời lời mời. */
export enum KetQuaPhanHoiGiaSu {
  NHAN = 'NHAN',
  TU_CHOI = 'TU_CHOI',
}
