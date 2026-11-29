import { BadRequestException } from '@nestjs/common';
import { homNayTaiVietNam, tinhTuoi } from '../../common/ngay-gio.js';

export const LOAI_DOI_TUONG_HOC_VIEN = 'HocVien';
export const QUAN_HE_BAN_THAN = 'Bản thân';

export function laQuanHeBanThan(quanHe: string): boolean {
  return quanHe.trim().toLocaleLowerCase('vi-VN') === 'bản thân';
}

export function kiemTraNgaySinhVaTuoi(
  ngaySinh: string,
  homNay = homNayTaiVietNam(),
): number {
  if (ngaySinh > homNay) {
    throw new BadRequestException('Ngày sinh không được ở tương lai');
  }
  return tinhTuoi(ngaySinh, homNay);
}

/**
 * Kiểm tra tuổi và quan hệ đại diện; trả về chuỗi quan hệ đã chuẩn hóa.
 * - < 18 tuổi: bắt buộc có phụ huynh, không được khai quan hệ "Bản thân".
 * - >= 18 tuổi không có phụ huynh (tự đại diện): bắt buộc quan hệ "Bản thân".
 * - Có phụ huynh (mọi độ tuổi): không được khai quan hệ "Bản thân".
 */
export function kiemTraQuyTacDaiDien(thamSo: {
  tuoi: number;
  coPhuHuynh: boolean;
  quanHe: string;
}): string {
  const { tuoi, coPhuHuynh, quanHe } = thamSo;
  const banThan = laQuanHeBanThan(quanHe);

  if (tuoi < 18 && !coPhuHuynh) {
    throw new BadRequestException(
      'Học viên dưới 18 tuổi bắt buộc phải có phụ huynh đại diện',
    );
  }

  if (coPhuHuynh) {
    if (banThan) {
      throw new BadRequestException(
        'Học viên có phụ huynh đại diện không thể khai quan hệ là Bản thân',
      );
    }
    return quanHe.trim();
  }

  if (!banThan) {
    throw new BadRequestException(
      'Học viên thành niên tự đại diện bắt buộc có quan hệ là Bản thân',
    );
  }
  return QUAN_HE_BAN_THAN;
}

/** Chặn khi phụ huynh từ chối đồng ý xử lý dữ liệu cá nhân (false); chấp nhận true hoặc null từ hồ sơ cũ. */
export function kiemTraDongYPhuHuynh(dongYXuLyDuLieu: boolean | null): void {
  if (dongYXuLyDuLieu === false) {
    throw new BadRequestException(
      'Phụ huynh chưa đồng ý xử lý dữ liệu cá nhân',
    );
  }
}
