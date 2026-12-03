import { ConflictException } from '@nestjs/common';
import {
  KetQuaPhanHoiPhuHuynh,
  PhanHoiDeXuatGiaSu,
  PhanHoiDeXuatPhuHuynh,
} from '../../common/enums/de-xuat.enum.js';
import { TrangThaiYeuCau } from '../../common/enums/yeu-cau.enum.js';

/**
 * Máy trạng thái đề xuất hai phía (Mục 6.3, sơ đồ B1) viết dạng hàm thuần:
 * PH chọn/từ chối → lời mời gia sư có hạn → gia sư nhận/từ chối/quá hạn.
 */

/** NhatKyThayDoi.loaiDoiTuong của đề xuất; maBanGhi = mã YCxxxxx-Dn-n. */
export const LOAI_DOI_TUONG_DE_XUAT = 'DeXuatGiaSu';

/** NhatKyThayDoi.hanhDong của module ghép gia sư. */
export const HanhDongDeXuat = {
  GUI_DE_XUAT: 'GUI_DE_XUAT',
  PHU_HUYNH_CHON: 'PHU_HUYNH_CHON',
  PHU_HUYNH_TU_CHOI: 'PHU_HUYNH_TU_CHOI',
  GIA_SU_NHAN: 'GIA_SU_NHAN',
  GIA_SU_TU_CHOI: 'GIA_SU_TU_CHOI',
  /** Server tự ghi khi quá hạn 24 giờ (taiKhoanId = null). */
  GIA_SU_QUA_HAN: 'GIA_SU_QUA_HAN',
} as const;

export interface HoSoDeXuat {
  id: number;
  dot: number;
  phanHoiPhuHuynh: string;
  phanHoiGiaSu: string;
  hanPhanHoi: Date;
}

const TRANG_THAI_XEM_GOI_Y: readonly TrangThaiYeuCau[] = [
  TrangThaiYeuCau.MOI,
  TrangThaiYeuCau.DA_TU_VAN,
  TrangThaiYeuCau.DANG_TIM_GS,
  TrangThaiYeuCau.DA_DE_XUAT,
];

export function maDeXuat(maYeuCau: string, dot: number, thuTu: number): string {
  return `${maYeuCau}-D${dot}-${thuTu}`;
}

export function congGio(moc: Date, soGio: number): Date {
  return new Date(moc.getTime() + soGio * 60 * 60 * 1000);
}

export function kiemTraXemGoiY(trangThai: TrangThaiYeuCau): void {
  if (!TRANG_THAI_XEM_GOI_Y.includes(trangThai)) {
    throw new ConflictException(
      `Không gợi ý gia sư cho yêu cầu đang ở trạng thái ${trangThai}`,
    );
  }
}

/** Hạn chỉ có hiệu lực sau khi PH chọn; lúc tạo đợt hanPhanHoi mới là giá trị tạm. */
export function laLoiMoiQuaHan(hoSo: HoSoDeXuat, bayGio: Date): boolean {
  return (
    hoSo.phanHoiPhuHuynh === PhanHoiDeXuatPhuHuynh.CHON &&
    hoSo.phanHoiGiaSu === PhanHoiDeXuatGiaSu.CHUA_PHAN_HOI &&
    hoSo.hanPhanHoi < bayGio
  );
}

function daDong(hoSo: HoSoDeXuat, bayGio: Date): boolean {
  return (
    hoSo.phanHoiPhuHuynh === PhanHoiDeXuatPhuHuynh.TU_CHOI ||
    hoSo.phanHoiGiaSu === PhanHoiDeXuatGiaSu.TU_CHOI ||
    hoSo.phanHoiGiaSu === PhanHoiDeXuatGiaSu.QUA_HAN ||
    laLoiMoiQuaHan(hoSo, bayGio)
  );
}

/** Mọi hồ sơ của đợt đã đóng → YC về DANG_TIM_GS để gửi đợt mới. */
export function daHetHoSo(
  dotMoiNhat: readonly HoSoDeXuat[],
  bayGio: Date,
): boolean {
  return dotMoiNhat.length > 0 && dotMoiNhat.every((hs) => daDong(hs, bayGio));
}

/**
 * Gọi sau khi đã khóa YC ở DA_DE_XUAT; hồ sơ CHON đã quá bayGio coi như đã đóng
 * kể cả khi vừa hết hạn ngay trước lúc khóa dòng YC.
 */
export function kiemTraPhuHuynhTraLoi(
  dangXet: HoSoDeXuat,
  dotMoiNhat: readonly HoSoDeXuat[],
  phanHoi: KetQuaPhanHoiPhuHuynh,
  bayGio: Date,
): void {
  if (!dotMoiNhat.some((hoSo) => hoSo.id === dangXet.id)) {
    throw new ConflictException(
      'Hồ sơ thuộc đợt cũ, chỉ trả lời được đợt đề xuất mới nhất',
    );
  }
  if (dangXet.phanHoiPhuHuynh !== PhanHoiDeXuatPhuHuynh.CHUA_PHAN_HOI) {
    throw new ConflictException('Phụ huynh đã trả lời hồ sơ này');
  }
  const dangGiuLuaChon = dotMoiNhat.some(
    (hoSo) =>
      hoSo.phanHoiPhuHuynh === PhanHoiDeXuatPhuHuynh.CHON &&
      !daDong(hoSo, bayGio),
  );
  if (phanHoi === KetQuaPhanHoiPhuHuynh.CHON && dangGiuLuaChon) {
    throw new ConflictException(
      'Đang có hồ sơ khác được chọn, chờ gia sư trả lời hoặc đã được gia sư nhận',
    );
  }
}

export function kiemTraGiaSuTraLoi(hoSo: HoSoDeXuat, bayGio: Date): void {
  if (
    hoSo.phanHoiGiaSu === PhanHoiDeXuatGiaSu.QUA_HAN ||
    laLoiMoiQuaHan(hoSo, bayGio)
  ) {
    throw new ConflictException('Lời mời đã quá hạn trả lời');
  }
  if (hoSo.phanHoiGiaSu !== PhanHoiDeXuatGiaSu.CHUA_PHAN_HOI) {
    throw new ConflictException('Bạn đã trả lời lời mời này');
  }
}
