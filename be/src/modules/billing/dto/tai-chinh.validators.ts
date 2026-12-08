import { ValidateBy } from 'class-validator';

/** Trần số tiền một lần ghi (1 tỷ VNĐ), luôn nằm trong INT4 của Postgres. */
export const SO_TIEN_TOI_DA = 1_000_000_000;

export const LY_DO_TAI_CHINH_TOI_DA = 500;

/** Mã giao dịch ngân hàng (chuyển khoản). */
export const MA_GIAO_DICH_TOI_DA = 100;

function laLyDoHopLe(value: unknown): boolean {
  return (
    typeof value === 'string' &&
    /\S/.test(value) &&
    Array.from(value).length <= LY_DO_TAI_CHINH_TOI_DA
  );
}

/** Lý do bắt buộc: chuỗi có nội dung, tối đa 500 ký tự. */
export function LyDoBatBuoc(): PropertyDecorator {
  return ValidateBy({
    name: 'lyDoBatBuoc',
    validator: {
      validate: (value: unknown) => laLyDoHopLe(value),
      defaultMessage: (args) =>
        `${args?.property ?? 'lyDo'} bắt buộc 1–${LY_DO_TAI_CHINH_TOI_DA} ký tự có nội dung`,
    },
  });
}

/**
 * lyDoDieuChinh bắt buộc khi dieuChinh ≠ 0 (Mục 4.2.17, 4.2.19: điều chỉnh phải kèm lý do).
 * dieuChinh = 0 nghĩa là bỏ điều chỉnh → không gửi lyDoDieuChinh.
 */
export function LyDoKhiCoDieuChinh(): PropertyDecorator {
  return ValidateBy({
    name: 'lyDoKhiCoDieuChinh',
    validator: {
      validate(value: unknown, args) {
        const dto = args?.object as { dieuChinh?: unknown } | undefined;
        return dto?.dieuChinh === 0 ? value === undefined : laLyDoHopLe(value);
      },
      defaultMessage: () =>
        `lyDoDieuChinh bắt buộc 1–${LY_DO_TAI_CHINH_TOI_DA} ký tự có nội dung khi dieuChinh khác 0; không gửi khi dieuChinh = 0`,
    },
  });
}
