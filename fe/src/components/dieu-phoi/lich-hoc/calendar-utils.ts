import type { EventInput } from "@fullcalendar/react";
import {
  BenNghi,
  HinhThucHoc,
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiDiemDanh,
  TrangThaiXacNhanBuoiHoc,
  type SessionSummaryDto,
} from "@/api/generated/model";

export const VN_TIME_ZONE = "Asia/Ho_Chi_Minh";

export type CalendarViewMode = "timeGridWeek" | "timeGridDay" | "dayGridMonth";

export const CALENDAR_VIEW_OPTIONS: Array<{
  value: CalendarViewMode;
  label: string;
}> = [
  { value: "timeGridWeek", label: "Tuần" },
  { value: "timeGridDay", label: "Ngày" },
  { value: "dayGridMonth", label: "Tháng" },
];

export type SessionVisualTone =
  | "regular"
  | "trial"
  | "makeup"
  | "dispute"
  | "leave"
  | "cancelled";

export interface CalendarEventMeta {
  session: SessionSummaryDto;
  tone: SessionVisualTone;
  startTimeText: string;
  endTimeText: string;
  badgeText: string | null;
  isCompleted: boolean;
}

export const CALENDAR_LEGEND: Array<{
  tone: SessionVisualTone;
  label: string;
  dotColor: string;
}> = [
  { tone: "regular", label: "Buổi học", dotColor: "#116f7c" },
  { tone: "trial", label: "Học thử", dotColor: "#b2730d" },
  { tone: "makeup", label: "Học bù", dotColor: "#4338ca" },
  { tone: "dispute", label: "Phản đối", dotColor: "#c93b3b" },
  { tone: "leave", label: "Nghỉ / Hủy", dotColor: "#64748b" },
];

export const LOAI_BUOI_LABEL: Record<LoaiBuoiHoc, string> = {
  [LoaiBuoiHoc.THUONG]: "Buổi thường",
  [LoaiBuoiHoc.HOC_THU]: "Học thử",
  [LoaiBuoiHoc.HOC_BU]: "Học bù",
};

export const TRANG_THAI_BUOI_LABEL: Record<TrangThaiBuoiHoc, string> = {
  [TrangThaiBuoiHoc.CHUA_DIEN_RA]: "Chưa diễn ra",
  [TrangThaiBuoiHoc.CHO_XAC_NHAN]: "Chờ xác nhận",
  [TrangThaiBuoiHoc.DA_DIEN_RA]: "Đã diễn ra",
  [TrangThaiBuoiHoc.NGHI_CO_PHEP]: "Nghỉ có phép",
  [TrangThaiBuoiHoc.NGHI_KHONG_PHEP]: "Nghỉ không phép",
  [TrangThaiBuoiHoc.HUY]: "Đã hủy",
};

export const TRANG_THAI_XAC_NHAN_LABEL: Record<TrangThaiXacNhanBuoiHoc, string> = {
  [TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN]: "Chờ xác nhận",
  [TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN]: "Đã xác nhận",
  [TrangThaiXacNhanBuoiHoc.PHAN_DOI]: "Phản đối",
  [TrangThaiXacNhanBuoiHoc.TU_DONG_XAC_NHAN]: "Tự xác nhận (48h)",
};

export const TRANG_THAI_DIEM_DANH_LABEL: Record<TrangThaiDiemDanh, string> = {
  [TrangThaiDiemDanh.CO_MAT]: "Có mặt",
  [TrangThaiDiemDanh.VANG_CO_PHEP]: "Vắng có phép",
  [TrangThaiDiemDanh.VANG_KHONG_PHEP]: "Vắng không phép",
};

export const BEN_NGHI_LABEL: Record<BenNghi, string> = {
  [BenNghi.HOC_VIEN]: "Học viên",
  [BenNghi.GIA_SU]: "Gia sư",
};

export const HINH_THUC_LABEL: Record<HinhThucHoc, string> = {
  [HinhThucHoc.TAI_NHA]: "Tại nhà",
  [HinhThucHoc.ONLINE]: "Trực tuyến",
};

const ymdFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: VN_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const timeFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: VN_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const timePartsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: VN_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const DEFAULT_SLOT_MIN_MINUTES = 7 * 60;
const DEFAULT_SLOT_MAX_MINUTES = 22 * 60;

const ddMmFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: VN_TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
});

const ddMmYyyyFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: VN_TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const weekdayIndexFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: VN_TIME_ZONE,
  weekday: "short",
});

const WEEKDAY_VN: Record<string, string> = {
  Mon: "Thứ 2",
  Tue: "Thứ 3",
  Wed: "Thứ 4",
  Thu: "Thứ 5",
  Fri: "Thứ 6",
  Sat: "Thứ 7",
  Sun: "CN",
};

/** Định dạng Date → YYYY-MM-DD theo múi giờ Asia/Ho_Chi_Minh. */
export function formatYmdVN(date: Date): string {
  return ymdFormatter.format(date);
}

/** Trừ 1 ngày từ chuỗi YYYY-MM-DD (an toàn múi giờ, dùng để đổi end exclusive → denNgay inclusive). */
export function subtractOneDayYmd(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const utc = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) - 1));
  const yy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(utc.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

/** Chuyển khoảng start (inclusive) & end (exclusive) từ FullCalendar datesSet sang { tuNgay, denNgay } inclusive. */
export function toInclusiveDateRangeVN(start: Date, end: Date): {
  tuNgay: string;
  denNgay: string;
} {
  const tuNgay = formatYmdVN(start);
  const endYmd = formatYmdVN(end);
  const denNgay = endYmd > tuNgay ? subtractOneDayYmd(endYmd) : tuNgay;
  return { tuNgay, denNgay };
}

/** Định dạng giờ 24h theo Asia/Ho_Chi_Minh (VD: "17:00"). */
export function formatTimeVN(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--:--";
  return timeFormatter.format(d);
}

/** Định dạng ngày DD/MM/YYYY theo Asia/Ho_Chi_Minh. */
export function formatDateVN(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--/--/----";
  return ddMmYyyyFormatter.format(d);
}

/** Định dạng tiêu đề cột ngày trên lịch khớp Figma: "Thứ 2 · 23/11" hoặc "CN · 29/11". */
export function formatDayHeaderVN(date: Date, includeDate: boolean): string {
  const shortEn = weekdayIndexFormatter.format(date);
  const thu = WEEKDAY_VN[shortEn] ?? shortEn;
  if (!includeDate) return thu;
  return `${thu} · ${ddMmFormatter.format(date)}`;
}

/** Định dạng nhãn khoảng ngày cho toolbar (VD: "Tuần 23/11 – 29/11/2026"). */
export function formatRangeLabelVN(
  tuNgay: string,
  denNgay: string,
  viewMode: CalendarViewMode,
): string {
  if (!tuNgay || !denNgay) return "";
  const [sy, sm, sd] = tuNgay.split("-");
  const [ey, em, ed] = denNgay.split("-");
  if (viewMode === "timeGridDay") {
    return `Ngày ${sd}/${sm}/${sy}`;
  }
  if (viewMode === "dayGridMonth") {
    // Lấy tháng của ngày giữa khoảng để tránh lệch sang tháng trước/sau ở lưới 6 tuần
    const sDate = new Date(`${tuNgay}T12:00:00+07:00`);
    const eDate = new Date(`${denNgay}T12:00:00+07:00`);
    const mid = new Date((sDate.getTime() + eDate.getTime()) / 2);
    const [my, mm] = formatYmdVN(mid).split("-");
    return `Tháng ${Number(mm)}/${my}`;
  }
  if (sy === ey) {
    return `Tuần ${sd}/${sm} – ${ed}/${em}/${ey}`;
  }
  return `Tuần ${sd}/${sm}/${sy} – ${ed}/${em}/${ey}`;
}

export function resolveSessionTone(session: SessionSummaryDto): SessionVisualTone {
  if (session.trangThaiXacNhanTongHop === TrangThaiXacNhanBuoiHoc.PHAN_DOI) {
    return "dispute";
  }
  if (session.trangThai === TrangThaiBuoiHoc.HUY) {
    return "cancelled";
  }
  if (
    session.trangThai === TrangThaiBuoiHoc.NGHI_CO_PHEP ||
    session.trangThai === TrangThaiBuoiHoc.NGHI_KHONG_PHEP
  ) {
    return "leave";
  }
  if (session.loai === LoaiBuoiHoc.HOC_THU) {
    return "trial";
  }
  if (session.loai === LoaiBuoiHoc.HOC_BU) {
    return "makeup";
  }
  return "regular";
}

function resolveBadgeText(session: SessionSummaryDto, tone: SessionVisualTone): string | null {
  if (tone === "dispute") return "Phản đối";
  if (tone === "cancelled") return "Đã hủy";
  if (session.trangThai === TrangThaiBuoiHoc.NGHI_CO_PHEP) return "Nghỉ CP";
  if (session.trangThai === TrangThaiBuoiHoc.NGHI_KHONG_PHEP) return "Nghỉ KP";
  if (tone === "trial") return "Học thử";
  if (tone === "makeup") return "Học bù";
  return null;
}

export function mapSessionToCalendarEvent(session: SessionSummaryDto): EventInput {
  const tone = resolveSessionTone(session);
  const startTimeText = formatTimeVN(session.thoiGianBatDau);
  const endTimeText = formatTimeVN(session.thoiGianKetThuc);
  const badgeText = resolveBadgeText(session, tone);
  const isCompleted = session.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA;

  const meta: CalendarEventMeta = {
    session,
    tone,
    startTimeText,
    endTimeText,
    badgeText,
    isCompleted,
  };

  return {
    id: String(session.id),
    title: `${startTimeText} · ${session.lopHoc.tenMonHoc}`,
    start: session.thoiGianBatDau,
    end: session.thoiGianKetThuc,
    classNames: [`peasy-fc-event--${tone}`],
    extendedProps: meta as unknown as Record<string, unknown>,
  };
}

function getMinutesOfDayVN(date: Date): number {
  const parts = timePartsFormatter.formatToParts(date);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return hour * 60 + minute;
}

function formatSlotTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, totalMinutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
}

/**
 * Tính khung giờ hiển thị cho lưới Tuần/Ngày (mặc định 07:00–22:00).
 * Tự động mở rộng nếu có buổi học nằm ngoài 07:00–22:00 hoặc qua nửa đêm theo giờ VN.
 */
export function computeSlotTimeBounds(sessions: SessionSummaryDto[]): {
  slotMinTime: string;
  slotMaxTime: string;
} {
  let minMinutes = DEFAULT_SLOT_MIN_MINUTES;
  let maxMinutes = DEFAULT_SLOT_MAX_MINUTES;

  for (const session of sessions) {
    const startDate = new Date(session.thoiGianBatDau);
    const endDate = new Date(session.thoiGianKetThuc);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      continue;
    }

    const startMin = getMinutesOfDayVN(startDate);
    const endMin = getMinutesOfDayVN(endDate);
    const crossesMidnight =
      endDate.getTime() > startDate.getTime() &&
      (formatYmdVN(endDate) > formatYmdVN(startDate) || endMin <= startMin);

    minMinutes = Math.min(minMinutes, Math.floor(startMin / 60) * 60);

    if (crossesMidnight) {
      maxMinutes = 24 * 60;
      if (endMin > 0) {
        minMinutes = 0;
      }
    } else if (endMin > startMin) {
      maxMinutes = Math.max(maxMinutes, Math.ceil(endMin / 60) * 60);
    }
  }

  return {
    slotMinTime: formatSlotTime(minMinutes),
    slotMaxTime: formatSlotTime(maxMinutes),
  };
}
