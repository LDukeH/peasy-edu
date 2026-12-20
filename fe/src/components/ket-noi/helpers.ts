import {
  CapHoc,
  HinhThucDay,
  HinhThucHoc,
  type MonDayDto,
} from "@/api/generated/model";
import { CAP_HOC_SHORT_LABEL } from "@/lib/tutor-helpers";

export const DEFAULT_DISCLAIMER_TEXT =
  "Thông tin liên hệ được mở khóa để hai bên tự trao đổi. Việc học ngoài hệ thống (học phí, lịch học, chất lượng giảng dạy) do hai bên tự thỏa thuận và tự chịu trách nhiệm; Trung tâm không quản lý và không chịu trách nhiệm.";

export const HINH_THUC_HOC_LABEL: Record<HinhThucHoc, string> = {
  [HinhThucHoc.TAI_NHA]: "Tại nhà",
  [HinhThucHoc.ONLINE]: "Trực tuyến",
};

export const HINH_THUC_DAY_SHORT_LABEL: Record<HinhThucDay, string> = {
  [HinhThucDay.TAI_NHA]: "Tại nhà",
  [HinhThucDay.ONLINE]: "Online",
  [HinhThucDay.CA_HAI]: "Tại nhà & Online",
};

export const CAP_LOP_FILTER_OPTIONS: { value: CapHoc; label: string }[] = [
  { value: CapHoc.TIEU_HOC, label: "Tiểu học (Lớp 1–5)" },
  { value: CapHoc.THCS, label: "THCS (Lớp 6–9)" },
  { value: CapHoc.THPT, label: "THPT (Lớp 10–12)" },
  { value: CapHoc.DAI_HOC, label: "Đại học" },
  { value: CapHoc.NGUOI_DI_LAM, label: "Người đi làm" },
];

export const MAX_FEE_FILTER_OPTIONS: { value: number; label: string }[] = [
  { value: 200000, label: "≤ 200.000đ/buổi" },
  { value: 250000, label: "≤ 250.000đ/buổi" },
  { value: 300000, label: "≤ 300.000đ/buổi" },
  { value: 400000, label: "≤ 400.000đ/buổi" },
  { value: 500000, label: "≤ 500.000đ/buổi" },
];

export function formatCurrencyPerSession(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || amount <= 0) {
    return "Thỏa thuận";
  }
  return `${amount.toLocaleString("vi-VN")}đ / buổi`;
}

export function formatMonDayChip(mon: MonDayDto): string {
  const levels = mon.capHoc
    .map((c) => CAP_HOC_SHORT_LABEL[c] ?? c)
    .filter(Boolean);
  if (levels.length === 0) return mon.tenMon;
  return `${mon.tenMon} · ${levels.join(", ")}`;
}

export function getAvailableLearningModes(hinhThucDay: HinhThucDay): HinhThucHoc[] {
  if (hinhThucDay === HinhThucDay.TAI_NHA) return [HinhThucHoc.TAI_NHA];
  if (hinhThucDay === HinhThucDay.ONLINE) return [HinhThucHoc.ONLINE];
  return [HinhThucHoc.TAI_NHA, HinhThucHoc.ONLINE];
}

export function formatRemaining48h(
  hanPhanHoi: string,
  nowMs: number = Date.now(),
): { label: string; isExpired: boolean; isUrgent: boolean } {
  const deadline = new Date(hanPhanHoi).getTime();
  if (Number.isNaN(deadline)) {
    return { label: "—", isExpired: false, isUrgent: false };
  }
  const diffMs = deadline - nowMs;
  if (diffMs <= 0) {
    return { label: "Đã quá hạn 48h", isExpired: true, isUrgent: true };
  }
  const totalMinutes = Math.floor(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const isUrgent = hours < 12;

  if (hours <= 0) {
    return {
      label: `Còn ${Math.max(1, minutes)} phút`,
      isExpired: false,
      isUrgent: true,
    };
  }
  return {
    label: minutes > 0 ? `Còn ${hours} giờ ${minutes} phút` : `Còn ${hours} giờ`,
    isExpired: false,
    isUrgent,
  };
}

export function formatDateTimeVN(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function formatDateVN(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function isRenderableImageUrl(src: string | null | undefined): boolean {
  if (!src) return false;
  return src.startsWith("http://") || src.startsWith("https://") || src.startsWith("/");
}
