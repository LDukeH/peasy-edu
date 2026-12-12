/**
 * Xuất bảng ra CSV (mở được bằng Excel; có BOM để giữ tiếng Việt có dấu).
 * Chỉ chạy ở client, gọi từ sự kiện bấm nút.
 */
function escapeCell(value: string | number | null | undefined): string {
  const goc = value === null || value === undefined ? "" : String(value);
  // Chống CSV formula injection: chuỗi người dùng nhập bắt đầu bằng = + - @ tab CR sẽ bị Excel hiểu là công thức.
  // Chỉ áp dụng cho chuỗi, số (kể cả số âm) giữ nguyên.
  const text = typeof value === "string" && /^[=+\-@\t\r]/.test(goc) ? `'${goc}` : goc;
  return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function taiCsv(
  tenFile: string,
  tieuDe: string[],
  dong: ReadonlyArray<ReadonlyArray<string | number | null | undefined>>,
): void {
  const noiDung = [tieuDe, ...dong].map((r) => r.map(escapeCell).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF", noiDung], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = tenFile.endsWith(".csv") ? tenFile : `${tenFile}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
