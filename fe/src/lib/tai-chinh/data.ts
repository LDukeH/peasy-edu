/**
 * Hằng số, nhãn và hàm thuần cho nhóm màn Tài chính (W4-FE2):
 * Tính học phí · Phiếu học phí · Ghi nhận thanh toán · Thù lao gia sư.
 *
 * Không đọc đồng hồ ở đây ngoài các hàm nhận `Date` / chuỗi ngày từ bên ngoài
 * (dự án bật Cache Components: không gọi `new Date()` khi render).
 */
import type { QueryClient } from "@tanstack/react-query";
import {
  KetQuaHocThu,
  LoaiBuoiHoc,
  PhuongThucThanhToan,
  TrangThaiBangThuLao,
  TrangThaiDiemDanh,
  TrangThaiPhieuHocPhi,
  TrangThaiPhieuThu,
} from "@/api/generated/model";
import type { BadgeVariant } from "@/components/ui/badge";
import { formatVND } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Nhãn & tông màu trạng thái                                          */
/* ------------------------------------------------------------------ */

export const TRANG_THAI_PHIEU_HOC_PHI: Record<
  TrangThaiPhieuHocPhi,
  { label: string; variant: BadgeVariant; dot: string }
> = {
  NHAP: { label: "Nháp", variant: "neutral", dot: "bg-[#52677d]" },
  DA_PHAT_HANH: { label: "Đã phát hành", variant: "info", dot: "bg-[#0891b2]" },
  THANH_TOAN_MOT_PHAN: {
    label: "Thanh toán một phần",
    variant: "warning",
    dot: "bg-[#b2730d]",
  },
  DA_THANH_TOAN: { label: "Đã thanh toán", variant: "success", dot: "bg-[#166534]" },
  QUA_HAN: { label: "Quá hạn", variant: "destructive", dot: "bg-[#c93b3b]" },
  DA_HUY: { label: "Đã hủy", variant: "outline", dot: "bg-[#8594a8]" },
};

export const ALL_TRANG_THAI_PHIEU_HOC_PHI: TrangThaiPhieuHocPhi[] = [
  TrangThaiPhieuHocPhi.NHAP,
  TrangThaiPhieuHocPhi.DA_PHAT_HANH,
  TrangThaiPhieuHocPhi.THANH_TOAN_MOT_PHAN,
  TrangThaiPhieuHocPhi.QUA_HAN,
  TrangThaiPhieuHocPhi.DA_THANH_TOAN,
  TrangThaiPhieuHocPhi.DA_HUY,
];

export const TRANG_THAI_BANG_THU_LAO: Record<
  TrangThaiBangThuLao,
  { label: string; variant: BadgeVariant; dot: string }
> = {
  NHAP: { label: "Nháp · chưa chốt", variant: "warning", dot: "bg-[#b2730d]" },
  DA_CHOT: { label: "Đã chốt", variant: "info", dot: "bg-[#0891b2]" },
  DA_CHI_TRA: { label: "Đã chi trả", variant: "success", dot: "bg-[#166534]" },
};

export const ALL_TRANG_THAI_BANG_THU_LAO: TrangThaiBangThuLao[] = [
  TrangThaiBangThuLao.NHAP,
  TrangThaiBangThuLao.DA_CHOT,
  TrangThaiBangThuLao.DA_CHI_TRA,
];

export const TRANG_THAI_PHIEU_THU: Record<
  TrangThaiPhieuThu,
  { label: string; variant: BadgeVariant }
> = {
  HOP_LE: { label: "Hợp lệ", variant: "success" },
  DA_HUY: { label: "Đã hủy", variant: "outline" },
};

export const PHUONG_THUC_LABEL: Record<PhuongThucThanhToan, string> = {
  TIEN_MAT: "Tiền mặt",
  CHUYEN_KHOAN: "Chuyển khoản",
};

export const TRANG_THAI_DIEM_DANH_LABEL: Record<TrangThaiDiemDanh, string> = {
  CO_MAT: "Có mặt",
  VANG_CO_PHEP: "Vắng có phép",
  VANG_KHONG_PHEP: "Vắng không phép",
};

export const LOAI_BUOI_LABEL: Record<LoaiBuoiHoc, string> = {
  THUONG: "Buổi thường",
  HOC_THU: "Học thử",
  HOC_BU: "Học bù",
};

export const KET_QUA_HOC_THU_LABEL: Record<KetQuaHocThu, string> = {
  DAT: "Đạt",
  KHONG_DAT: "Không đạt",
};

/** Bảng 18 (SE100.R12): hệ số tính phí / thù lao, hiển thị cho người dùng đối chiếu. */
export const QUY_TAC_HE_SO = [
  { ten: "Có mặt · học thử Đạt", hocPhi: "100%", thuLao: "100%" },
  { ten: "Học viên vắng không phép", hocPhi: "50%", thuLao: "50%" },
  { ten: "Vắng có phép", hocPhi: "0%", thuLao: "—" },
  { ten: "Học thử Không đạt", hocPhi: "0%", thuLao: "50%" },
] as const;

/* ------------------------------------------------------------------ */
/* Quy tắc thao tác (khớp BE W4-BE2)                                   */
/* ------------------------------------------------------------------ */

const TRANG_THAI_THU_DUOC: TrangThaiPhieuHocPhi[] = [
  TrangThaiPhieuHocPhi.DA_PHAT_HANH,
  TrangThaiPhieuHocPhi.THANH_TOAN_MOT_PHAN,
  TrangThaiPhieuHocPhi.QUA_HAN,
];

/** POST /payments chỉ nhận phiếu DA_PHAT_HANH | THANH_TOAN_MOT_PHAN | QUA_HAN. */
export function coTheGhiNhanThanhToan(trangThai: TrangThaiPhieuHocPhi): boolean {
  return TRANG_THAI_THU_DUOC.includes(trangThai);
}

/** Hủy chỉ được phiếu NHAP / DA_PHAT_HANH chưa có phiếu thu HOP_LE. */
export function coTheHuyPhieuHocPhi(
  trangThai: TrangThaiPhieuHocPhi,
  phieuThu: ReadonlyArray<{ trangThai: TrangThaiPhieuThu }>,
): boolean {
  const trangThaiHuyDuoc =
    trangThai === TrangThaiPhieuHocPhi.NHAP ||
    trangThai === TrangThaiPhieuHocPhi.DA_PHAT_HANH;
  return (
    trangThaiHuyDuoc &&
    !phieuThu.some((p) => p.trangThai === TrangThaiPhieuThu.HOP_LE)
  );
}

/* ------------------------------------------------------------------ */
/* Hướng dẫn thanh toán thủ công (Figma · Gia đình · Chi tiết phiếu)    */
/* ------------------------------------------------------------------ */

/**
 * Tài khoản nhận học phí hiển thị cho phụ huynh. Giá trị lấy theo Figma — thay bằng
 * thông tin thật của trung tâm (hoặc cấu hình từ BE khi có endpoint) trước khi go-live.
 */
export const THONG_TIN_NHAN_TIEN = {
  nganHang: "Vietcombank · Chi nhánh TP.HCM",
  chuTaiKhoan: "PeasyEdu",
  soTaiKhoan: "0123 4567 890",
} as const;

function boDau(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d");
}

/** `HP-2611-0124` + `Lê Hoàng Nam` → `PEASYEDU HP2611-0124 LE HOANG NAM`. */
export function noiDungChuyenKhoan(maPhieu: string, tenHocVien?: string): string {
  const ma = maPhieu.replace(/^HP-/, "HP");
  return boDau(`PEASYEDU ${ma}${tenHocVien ? ` ${tenHocVien}` : ""}`).toUpperCase();
}

/* ------------------------------------------------------------------ */
/* Ngày / kỳ / tiền                                                    */
/* ------------------------------------------------------------------ */

const TZ_VN = "Asia/Ho_Chi_Minh";

/** `YYYY-MM-DD` theo giờ Việt Nam của một thời điểm. */
export function ngayVN(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ_VN,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** `YYYY-MM-DD` theo giờ Việt Nam của một chuỗi ISO date-time. */
export function ngayVNTuISO(iso: string): string {
  return ngayVN(new Date(iso));
}

/** `2026-11` → `Tháng 11/2026`. */
export function formatKyThang(kyThang: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(kyThang);
  return m ? `Tháng ${m[2]}/${m[1]}` : kyThang;
}

/** Kỳ ngay trước ngày `homNay` (`YYYY-MM-DD`). */
export function kyThangTruoc(homNay: string): string {
  let nam = Number(homNay.slice(0, 4));
  let thang = Number(homNay.slice(5, 7)) - 1;
  if (thang === 0) {
    thang = 12;
    nam -= 1;
  }
  return `${nam}-${String(thang).padStart(2, "0")}`;
}

/** Các kỳ gần nhất, mới nhất trước, tính từ `homNay` (`YYYY-MM-DD`). */
export function danhSachKyThang(homNay: string, soThang = 18): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(homNay)) return [];
  let nam = Number(homNay.slice(0, 4));
  let thang = Number(homNay.slice(5, 7));
  const ketQua: string[] = [];
  for (let i = 0; i < soThang; i++) {
    ketQua.push(`${nam}-${String(thang).padStart(2, "0")}`);
    thang -= 1;
    if (thang === 0) {
      thang = 12;
      nam -= 1;
    }
  }
  return ketQua;
}

/** Số ngày từ `han` đến `homNay` (cả hai `YYYY-MM-DD`); > 0 nghĩa là đã quá hạn. */
export function soNgayQuaHan(han: string, homNay: string): number {
  const toMs = (d: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d);
    return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : NaN;
  };
  const diff = (toMs(homNay) - toMs(han)) / 86_400_000;
  return Number.isFinite(diff) ? Math.round(diff) : 0;
}

export type NhomTuoiNo = "1-15" | "16-30" | "30+";

export const NHOM_TUOI_NO: { key: NhomTuoiNo; label: string }[] = [
  { key: "1-15", label: "Quá hạn 1–15 ngày" },
  { key: "16-30", label: "Quá hạn 16–30 ngày" },
  { key: "30+", label: "Quá hạn trên 30 ngày" },
];

export function nhomTuoiNo(soNgay: number): NhomTuoiNo {
  if (soNgay > 30) return "30+";
  if (soNgay > 15) return "16-30";
  return "1-15";
}

/** Chuỗi `YYYY-MM` của n tháng trước kỳ `ky` (n ≥ 0). */
export function kyThangLui(ky: string, n: number): string {
  let nam = Number(ky.slice(0, 4));
  let thang = Number(ky.slice(5, 7)) - n;
  while (thang <= 0) {
    thang += 12;
    nam -= 1;
  }
  return `${nam}-${String(thang).padStart(2, "0")}`;
}

/** `2026-12-10` → `10/12/2026` (không đi qua `Date`, tránh lệch múi giờ). */
export function formatNgay(ngay: string | null | undefined): string {
  if (!ngay) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ngay);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ngay;
}

function formatGio(iso: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: TZ_VN,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

/** `03/11/2026 · 18:00–19:30` theo giờ Việt Nam. */
export function formatKhungGioBuoi(batDauISO: string, ketThucISO: string): string {
  return `${formatNgay(ngayVNTuISO(batDauISO))} · ${formatGio(batDauISO)}–${formatGio(ketThucISO)}`;
}

/** Khoản điều chỉnh có dấu: `+50.000 ₫` / `−100.000 ₫`. */
export function formatSignedVND(amount: number | null | undefined): string {
  if (!amount) return "0 ₫";
  return amount > 0
    ? `+${formatVND(amount)}`
    : `\u2212${formatVND(Math.abs(amount))}`;
}

/** Hệ số % hiển thị cho từng buổi. */
export function formatHeSo(heSo: number): string {
  return `${heSo}%`;
}

/* ------------------------------------------------------------------ */
/* React Query                                                         */
/* ------------------------------------------------------------------ */

/**
 * Sau mọi thao tác ghi: làm mới toàn bộ truy vấn /billing, /payments, /payrolls.
 * Khoá của Orval là `[url, params?]` nên `/api/billing/invoices` không phải
 * tiền tố của `/api/billing/invoices/41` — phải so khớp theo chuỗi url.
 */
export function invalidateTaiChinh(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: (query) => {
      const url = query.queryKey[0];
      return (
        typeof url === "string" &&
        (url.startsWith("/api/billing") ||
          url.startsWith("/api/payments") ||
          url.startsWith("/api/payrolls"))
      );
    },
  });
}

/** Chuyển tham số đường dẫn `[id]` thành số nguyên dương, hoặc `null` nếu sai. */
export function parseIdParam(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}
