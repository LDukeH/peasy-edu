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
  | "conflict"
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
  isConflicting: boolean;
}

export interface SessionConflictPair {
  key: string;
  sessionA: SessionSummaryDto;
  sessionB: SessionSummaryDto;
  reason: "GIA_SU" | "LOP_HOC";
  overlapStartIso: string;
  overlapEndIso: string;
  overlapMinutes: number;
}

export interface SessionConflictDetectionResult {
  pairs: SessionConflictPair[];
  conflictingIds: Set<number>;
  conflictsBySessionId: Map<number, SessionConflictPair[]>;
}

export const CALENDAR_LEGEND: Array<{
  tone: SessionVisualTone;
  label: string;
  dotColor: string;
}> = [
  { tone: "regular", label: "Buổi học", dotColor: "#116f7c" },
  { tone: "trial", label: "Học thử", dotColor: "#b2730d" },
  { tone: "makeup", label: "Học bù", dotColor: "#4338ca" },
  { tone: "conflict", label: "Trùng lịch", dotColor: "#c93b3b" },
  { tone: "dispute", label: "Phản đối", dotColor: "#9f2424" },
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

const INACTIVE_CONFLICT_STATUSES = new Set<TrangThaiBuoiHoc>([
  TrangThaiBuoiHoc.HUY,
  TrangThaiBuoiHoc.NGHI_CO_PHEP,
  TrangThaiBuoiHoc.NGHI_KHONG_PHEP,
]);

/**
 * Phát hiện các cặp buổi học trùng khung giờ `[batDau, ketThuc)` trong cùng tập `sessions`:
 * - Cùng gia sư thực dạy (`giaSuThucDay.id`)
 * - Hoặc cùng lớp học (`lopHoc.id`)
 * Bỏ qua buổi đã hủy hoặc đã báo nghỉ.
 */
export function detectSessionConflicts(
  sessions: SessionSummaryDto[],
): SessionConflictDetectionResult {
  const active = sessions
    .filter((s) => !INACTIVE_CONFLICT_STATUSES.has(s.trangThai))
    .map((session) => ({
      session,
      startMs: new Date(session.thoiGianBatDau).getTime(),
      endMs: new Date(session.thoiGianKetThuc).getTime(),
    }))
    .filter(
      (item) =>
        !Number.isNaN(item.startMs) &&
        !Number.isNaN(item.endMs) &&
        item.endMs > item.startMs,
    )
    .sort((a, b) => a.startMs - b.startMs);

  const pairs: SessionConflictPair[] = [];
  const conflictingIds = new Set<number>();
  const conflictsBySessionId = new Map<number, SessionConflictPair[]>();

  for (let i = 0; i < active.length; i++) {
    const a = active[i]!;
    for (let j = i + 1; j < active.length; j++) {
      const b = active[j]!;
      // Đã sắp tăng dần theo startMs: nếu b bắt đầu sau khi a kết thúc thì dừng sớm
      if (b.startMs >= a.endMs) break;

      const sameTutor =
        a.session.giaSuThucDay.id === b.session.giaSuThucDay.id;
      const sameClass = a.session.lopHoc.id === b.session.lopHoc.id;
      if (!sameTutor && !sameClass) continue;

      const overlapStart = Math.max(a.startMs, b.startMs);
      const overlapEnd = Math.min(a.endMs, b.endMs);
      if (overlapEnd <= overlapStart) continue;

      const pair: SessionConflictPair = {
        key: `${Math.min(a.session.id, b.session.id)}-${Math.max(a.session.id, b.session.id)}`,
        sessionA: a.session,
        sessionB: b.session,
        reason: sameTutor ? "GIA_SU" : "LOP_HOC",
        overlapStartIso: new Date(overlapStart).toISOString(),
        overlapEndIso: new Date(overlapEnd).toISOString(),
        overlapMinutes: Math.max(1, Math.round((overlapEnd - overlapStart) / 60_000)),
      };

      pairs.push(pair);
      conflictingIds.add(a.session.id);
      conflictingIds.add(b.session.id);

      const listA = conflictsBySessionId.get(a.session.id) ?? [];
      listA.push(pair);
      conflictsBySessionId.set(a.session.id, listA);

      const listB = conflictsBySessionId.get(b.session.id) ?? [];
      listB.push(pair);
      conflictsBySessionId.set(b.session.id, listB);
    }
  }

  return { pairs, conflictingIds, conflictsBySessionId };
}

export function resolveSessionTone(
  session: SessionSummaryDto,
  isConflicting = false,
): SessionVisualTone {
  if (isConflicting) {
    return "conflict";
  }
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
  if (tone === "conflict") return "Trùng lịch";
  if (tone === "dispute") return "Phản đối";
  if (tone === "cancelled") return "Đã hủy";
  if (session.trangThai === TrangThaiBuoiHoc.NGHI_CO_PHEP) return "Nghỉ CP";
  if (session.trangThai === TrangThaiBuoiHoc.NGHI_KHONG_PHEP) return "Nghỉ KP";
  if (tone === "trial") return "Học thử";
  if (tone === "makeup") return "Học bù";
  return null;
}

export function mapSessionToCalendarEvent(
  session: SessionSummaryDto,
  isConflicting = false,
): EventInput {
  const tone = resolveSessionTone(session, isConflicting);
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
    isConflicting,
  };

  return {
    id: String(session.id),
    title: `${startTimeText} · ${session.lopHoc.tenMonHoc}`,
    start: session.thoiGianBatDau,
    end: session.thoiGianKetThuc,
    classNames: [
      `peasy-fc-event--${tone}`,
      ...(isConflicting ? ["peasy-fc-event--conflict"] : []),
    ],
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
