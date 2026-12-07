/**
 * Ngày dạng YYYY-MM-DD cho các trường `format: 'date'`.
 * Dùng kèm IsISO8601({ strict: true }): IsISO8601 kiểm tra ngày có thật
 * nhưng vẫn nhận chuỗi có giờ (2000-08-15T10:00:00Z).
 */
export const NGAY_YYYY_MM_DD = /^\d{4}-\d{2}-\d{2}$/;

/** Giờ dạng HH:mm (24 giờ), giờ Việt Nam. */
export const GIO_PHUT_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Kỳ thanh toán dạng YYYY-MM (tháng dương lịch, giờ Việt Nam – Bảng 32). */
export const KY_THANG_YYYY_MM = /^\d{4}-(0[1-9]|1[0-2])$/;
