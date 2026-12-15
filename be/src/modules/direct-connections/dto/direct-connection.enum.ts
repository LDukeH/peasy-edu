/** Contract enums cho tính năng Kết nối trực tiếp; không import Prisma vào tầng DTO. */
export enum LoaiNguoiGuiKetNoi {
  PHU_HUYNH = 'PHU_HUYNH',
  HOC_VIEN = 'HOC_VIEN',
}

export enum TrangThaiLoiMoiKetNoi {
  DA_GUI = 'DA_GUI',
  DONG_Y = 'DONG_Y',
  TU_CHOI = 'TU_CHOI',
  HET_HAN = 'HET_HAN',
  DA_HUY = 'DA_HUY',
}

export enum HanhDongPhanHoiKetNoi {
  DONG_Y = 'DONG_Y',
  TU_CHOI = 'TU_CHOI',
}
