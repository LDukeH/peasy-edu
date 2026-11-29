/** Số hop proxy mặc định khi không cấu hình TRUST_PROXY_HOPS (giữ hành vi cũ). */
export const TRUST_PROXY_HOPS_MAC_DINH = 1;

/**
 * Đọc số hop proxy tin cậy cho Express `trust proxy`.
 * Express lấy `req.ip` là IP thứ N tính từ PHẢI của X-Forwarded-For (N = số hop),
 * nên client không thể giả IP bằng cách tự chèn phần tử ở đầu header.
 * Giá trị không hợp lệ (âm, không phải số nguyên) → dùng mặc định.
 */
export function docTrustProxyHops(giaTri: string | undefined): number {
  if (giaTri === undefined || giaTri.trim() === '') {
    return TRUST_PROXY_HOPS_MAC_DINH;
  }
  const soHop = Number(giaTri.trim());
  return Number.isInteger(soHop) && soHop >= 0
    ? soHop
    : TRUST_PROXY_HOPS_MAC_DINH;
}
