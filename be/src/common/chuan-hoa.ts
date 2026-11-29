/**
 * Chuẩn hóa email trước khi lưu/so sánh: bỏ khoảng trắng 2 đầu và đưa về chữ thường.
 * Giữ nguyên ngữ nghĩa PATCH: `undefined` = không gửi (không sửa), `null` = xóa giá trị.
 */
export function chuanHoaEmail(email: string): string;
export function chuanHoaEmail(
  email: string | null | undefined,
): string | null | undefined;
export function chuanHoaEmail(
  email: string | null | undefined,
): string | null | undefined {
  if (email === undefined) return undefined;
  if (email === null) return null;
  return email.trim().toLowerCase();
}
