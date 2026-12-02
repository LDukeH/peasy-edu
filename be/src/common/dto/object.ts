/** Kiểm tra giá trị là plain object (loại trừ null, mảng và kiểu nguyên thủy). */
export function laObjectThuan(value: unknown): boolean {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
