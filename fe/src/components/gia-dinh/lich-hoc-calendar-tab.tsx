"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Video,
} from "lucide-react";
import {
  BenNghi,
  HinhThucHoc,
  TrangThaiBuoiHoc,
  TrangThaiXacNhanBuoiHoc,
  type ClassSummaryDto,
  type SessionSummaryDto,
} from "@/api/generated/model";
import { useSessionsFindAll } from "@/api/generated/peasyApi";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { StatusBadge, type StatusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import type { FullCalendarBoardHandle } from "@/components/dieu-phoi/lich-hoc/fullcalendar-board";
import {
  CALENDAR_LEGEND,
  CALENDAR_VIEW_OPTIONS,
  HINH_THUC_LABEL,
  LOAI_BUOI_LABEL,
  TRANG_THAI_BUOI_LABEL,
  TRANG_THAI_XAC_NHAN_LABEL,
  type CalendarViewMode,
} from "@/components/dieu-phoi/lich-hoc/calendar-utils";
import {
  calcHoursUntilSession,
  formatIsoDateVN,
  mapSessionSummaryToRecord,
  type BuoiHocApiRecord,
} from "@/lib/buoi-hoc/api";
import { formatGioBaoTruoc, NGUONG_BAO_NGHI_GIA_DINH_GIO } from "@/lib/buoi-hoc/data";
import { splitIsoDateTimeVN } from "@/lib/lop/api";
import { getApiErrorInfo } from "@/lib/matching-helpers";
import { isMockingEnabled } from "@/mocks/init";
import { cn } from "@/lib/utils";
import type { FamilySessionDialogMode } from "./xac-nhan-buoi-dialogs";

const FullCalendarBoard = dynamic(
  () =>
    import("@/components/dieu-phoi/lich-hoc/fullcalendar-board").then(
      (m) => m.FullCalendarBoard,
    ),
  {
    ssr: false,
    loading: () => <LoadingSkeleton variant="table-row" count={5} />,
  },
);

function getSessionStatusTone(status: TrangThaiBuoiHoc): StatusTone {
  switch (status) {
    case TrangThaiBuoiHoc.DA_DIEN_RA:
      return "success";
    case TrangThaiBuoiHoc.CHO_XAC_NHAN:
      return "warning";
    case TrangThaiBuoiHoc.CHUA_DIEN_RA:
      return "info";
    case TrangThaiBuoiHoc.NGHI_KHONG_PHEP:
    case TrangThaiBuoiHoc.HUY:
      return "danger";
    default:
      return "neutral";
  }
}

function recordToSummaryDto(r: BuoiHocApiRecord): SessionSummaryDto {
  return {
    id: r.id,
    ma: r.ma,
    lopHoc: {
      id: r.lopId,
      ma: r.lopMa,
      tenMonHoc: r.monHoc,
      hinhThuc: r.hinhThuc,
      diaDiem: r.hinhThuc === HinhThucHoc.TAI_NHA ? "Tại nhà gia đình" : null,
      urlHocOnline: r.hinhThuc === HinhThucHoc.ONLINE ? "https://meet.google.com" : null,
    },
    giaSuThucDay: {
      id: r.giaSuId,
      ma: r.giaSuMa,
      hoTen: r.giaSuTen,
    },
    thoiGianBatDau: r.thoiGianBatDauIso,
    thoiGianKetThuc: r.thoiGianKetThucIso,
    loai: r.loai,
    trangThai: r.trangThaiBuoi,
    ketQuaHocThu: null,
    buoiGocId: null,
    benNghi: r.benNghi,
    lyDoNghi: r.lyDoNghi,
    thoiDiemBaoNghi: null,
    soHocVienCoMat: r.soHocVienCoMat,
    soHocVienVang: r.soHocVienVang,
    trangThaiXacNhanTongHop: r.trangThaiXacNhan,
  };
}

interface LichHocCalendarTabProps {
  /** Danh sách buổi đã lọc theo lớp/học viên (dùng cho mock và tra cứu nhanh record đầy đủ) */
  allRecords: BuoiHocApiRecord[];
  classMap: Map<number, ClassSummaryDto>;
  selectedLopId?: number;
  selectedStudentKey: string;
  nowMs: number | null;
  onRequestLeave: (record: BuoiHocApiRecord) => void;
  onOpenConfirmDialog: (record: BuoiHocApiRecord, mode: FamilySessionDialogMode) => void;
}

export function LichHocCalendarTab({
  allRecords,
  classMap,
  selectedLopId,
  selectedStudentKey,
  nowMs,
  onRequestLeave,
  onOpenConfirmDialog,
}: LichHocCalendarTabProps) {
  const boardRef = useRef<FullCalendarBoardHandle | null>(null);
  const [viewMode, setViewMode] = useState<CalendarViewMode>("timeGridWeek");
  const [range, setRange] = useState<{ tuNgay: string; denNgay: string } | null>(null);
  const [selectedSession, setSelectedSession] = useState<SessionSummaryDto | null>(null);

  const apiEnabled = !isMockingEnabled;
  const calendarQuery = useSessionsFindAll(
    {
      tuNgay: range?.tuNgay,
      denNgay: range?.denNgay,
      lopHocId: selectedLopId,
      page: 1,
      pageSize: 100,
    },
    { query: { enabled: apiEnabled && Boolean(range?.tuNgay && range?.denNgay) } },
  );

  const recordById = useMemo(() => {
    const map = new Map<number, BuoiHocApiRecord>();
    for (const r of allRecords) {
      map.set(r.id, r);
    }
    return map;
  }, [allRecords]);

  const allowedLopIdsByStudent = useMemo(() => {
    if (selectedStudentKey === "ALL") return null;
    const set = new Set<number>();
    for (const r of allRecords) {
      if (r.hocVienTen === selectedStudentKey) {
        set.add(r.lopId);
      }
    }
    return set;
  }, [allRecords, selectedStudentKey]);

  const sessions = useMemo<SessionSummaryDto[]>(() => {
    if (isMockingEnabled) {
      return allRecords.map(recordToSummaryDto);
    }
    const items = calendarQuery.data?.items ?? [];
    if (!allowedLopIdsByStudent) return items;
    return items.filter((s) => allowedLopIdsByStudent.has(s.lopHoc.id));
  }, [allRecords, allowedLopIdsByStudent, calendarQuery.data]);

  const handleRangeChange = useCallback((next: { tuNgay: string; denNgay: string }) => {
    setRange((prev) =>
      prev && prev.tuNgay === next.tuNgay && prev.denNgay === next.denNgay ? prev : next,
    );
  }, []);

  const rangeLabel = range
    ? range.tuNgay === range.denNgay
      ? formatIsoDateVN(range.tuNgay)
      : `${formatIsoDateVN(range.tuNgay)} – ${formatIsoDateVN(range.denNgay)}`
    : "Đang tải...";

  const selectedTime = selectedSession
    ? {
        start: splitIsoDateTimeVN(selectedSession.thoiGianBatDau),
        end: splitIsoDateTimeVN(selectedSession.thoiGianKetThuc),
      }
    : null;

  const selectedRecord = useMemo<BuoiHocApiRecord | null>(() => {
    if (!selectedSession) return null;
    const existing = recordById.get(selectedSession.id);
    if (existing) return existing;
    return mapSessionSummaryToRecord(
      selectedSession,
      classMap.get(selectedSession.lopHoc.id),
      1,
    );
  }, [classMap, recordById, selectedSession]);

  const selectedHoursUntil = useMemo(() => {
    if (!selectedRecord) return null;
    if (isMockingEnabled) return selectedRecord.soGioBaoTruocMau ?? 12;
    if (nowMs === null) return null;
    return calcHoursUntilSession(selectedRecord.thoiGianBatDauIso, nowMs);
  }, [nowMs, selectedRecord]);

  const isPastStart =
    !isMockingEnabled &&
    selectedRecord !== null &&
    nowMs !== null &&
    new Date(selectedRecord.thoiGianBatDauIso).getTime() <= nowMs;

  const canConfirmSelected =
    selectedSession &&
    (selectedSession.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA ||
      selectedSession.trangThai === TrangThaiBuoiHoc.CHO_XAC_NHAN);

  const selectedConfirmStatus =
    selectedSession?.trangThaiXacNhanTongHop ?? TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN;

  return (
    <div className="flex flex-col gap-3">
      {calendarQuery.error && (
        <Notice tone="error" title="Không tải được lịch học theo khung thời gian">
          {getApiErrorInfo(calendarQuery.error).message}
        </Notice>
      )}

      {/* Thanh điều hướng lịch: Hôm nay / Trước-Sau / Tuần-Ngày-Tháng */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#dce4eb] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => boardRef.current?.today()}
          >
            Hôm nay
          </Button>
          <div className="inline-flex items-center overflow-hidden rounded-[8px] border border-[#dce4eb]">
            <button
              type="button"
              onClick={() => boardRef.current?.prev()}
              aria-label="Khoảng thời gian trước"
              className="flex h-8 w-8 items-center justify-center bg-white text-[#33465c] hover:bg-[#f5f8fa] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => boardRef.current?.next()}
              aria-label="Khoảng thời gian sau"
              className="flex h-8 w-8 items-center justify-center border-l border-[#dce4eb] bg-white text-[#33465c] hover:bg-[#f5f8fa] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <span className="ml-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#172b4d] tabular-nums">
            <CalendarDays className="h-4 w-4 text-[#116f7c]" aria-hidden="true" />
            {rangeLabel}
          </span>
        </div>

        <div
          role="group"
          aria-label="Chế độ xem lịch"
          className="inline-flex overflow-hidden rounded-[8px] border border-[#dce4eb] bg-[#f8fafc] p-0.5"
        >
          {CALENDAR_VIEW_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                setViewMode(opt.value);
                boardRef.current?.changeView(opt.value);
              }}
              className={cn(
                "rounded-[6px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                viewMode === opt.value
                  ? "bg-[#116f7c] text-white"
                  : "text-[#52677d] hover:text-[#172b4d]",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chú giải màu trạng thái */}
      <div className="flex flex-wrap items-center gap-4 px-1 text-xs text-[#52677d]">
        {CALENDAR_LEGEND.filter((item) => item.tone !== "conflict").map((item) => (
          <span key={item.tone} className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: item.dotColor }}
              aria-hidden="true"
            />
            {item.label}
          </span>
        ))}
        <span className="ml-auto text-xs font-medium text-[#33465c] tabular-nums">
          {calendarQuery.isFetching
            ? "Đang cập nhật..."
            : `${sessions.length} buổi trong khung xem`}
        </span>
      </div>

      {/* Bảng lịch FullCalendar */}
      <section className="overflow-hidden rounded-[12px] border border-[#dce4eb] bg-white p-3">
        <FullCalendarBoard
          boardRef={boardRef}
          sessions={sessions}
          viewMode={viewMode}
          onRangeChange={handleRangeChange}
          onSelectSession={setSelectedSession}
        />
      </section>

      {/* Modal chi tiết buổi học & thao tác nhanh từ lịch */}
      {selectedSession && selectedTime && selectedRecord && (
        <Modal
          title={`${selectedSession.lopHoc.ma} · ${selectedSession.lopHoc.tenMonHoc}`}
          onClose={() => setSelectedSession(null)}
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                tone={getSessionStatusTone(selectedSession.trangThai)}
                label={TRANG_THAI_BUOI_LABEL[selectedSession.trangThai]}
              />
              <StatusBadge
                tone={
                  selectedSession.loai === "HOC_BU"
                    ? "trial"
                    : selectedSession.loai === "HOC_THU"
                      ? "warning"
                      : "neutral"
                }
                showDot={false}
                label={LOAI_BUOI_LABEL[selectedSession.loai]}
              />
            </div>

            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[#52677d]">Thời gian</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d] tabular-nums">
                  {formatIsoDateVN(selectedTime.start.ngay)} · {selectedTime.start.gio}–
                  {selectedTime.end.gio}
                </dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Gia sư</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {selectedSession.giaSuThucDay.hoTen}
                </dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Hình thức</dt>
                <dd className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#172b4d]">
                  {selectedSession.lopHoc.hinhThuc === HinhThucHoc.ONLINE ? (
                    <Video className="h-3.5 w-3.5 text-[#116f7c]" aria-hidden="true" />
                  ) : (
                    <MapPin className="h-3.5 w-3.5 text-[#116f7c]" aria-hidden="true" />
                  )}
                  {HINH_THUC_LABEL[selectedSession.lopHoc.hinhThuc]}
                </dd>
              </div>
              {selectedSession.trangThai === TrangThaiBuoiHoc.CHUA_DIEN_RA && (
                <div>
                  <dt className="text-[#52677d]">Thời gian báo trước</dt>
                  <dd
                    className={cn(
                      "mt-0.5 text-sm font-semibold tabular-nums",
                      isPastStart
                        ? "text-[#52677d]"
                        : selectedHoursUntil !== null &&
                            selectedHoursUntil < NGUONG_BAO_NGHI_GIA_DINH_GIO
                          ? "text-[#b2730d]"
                          : "text-[#116f7c]",
                    )}
                  >
                    {isPastStart
                      ? "Đã qua giờ bắt đầu"
                      : selectedHoursUntil !== null
                        ? formatGioBaoTruoc(selectedHoursUntil)
                        : "—"}
                  </dd>
                </div>
              )}
              {selectedSession.trangThaiXacNhanTongHop && (
                <div>
                  <dt className="text-[#52677d]">Xác nhận gia đình</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                    {TRANG_THAI_XAC_NHAN_LABEL[selectedSession.trangThaiXacNhanTongHop]}
                  </dd>
                </div>
              )}
              {(selectedSession.lopHoc.diaDiem || selectedSession.lopHoc.urlHocOnline) && (
                <div className="sm:col-span-2">
                  <dt className="text-[#52677d]">Địa điểm / liên kết</dt>
                  <dd className="mt-0.5 break-all text-sm font-medium text-[#172b4d]">
                    {selectedSession.lopHoc.hinhThuc === HinhThucHoc.ONLINE
                      ? selectedSession.lopHoc.urlHocOnline ?? "Trực tuyến"
                      : selectedSession.lopHoc.diaDiem ?? "—"}
                  </dd>
                </div>
              )}
            </dl>

            {(selectedSession.trangThai === TrangThaiBuoiHoc.NGHI_CO_PHEP ||
              selectedSession.trangThai === TrangThaiBuoiHoc.NGHI_KHONG_PHEP) && (
              <div className="rounded-[8px] border border-[#dce4eb] bg-[#f8fafc] px-3.5 py-2.5 text-xs text-[#33465c] space-y-1">
                <p className="font-semibold text-[#172b4d]">
                  {selectedSession.benNghi === BenNghi.GIA_SU
                    ? "Gia sư báo nghỉ · Không tính học phí (0 ₫)"
                    : selectedSession.trangThai === TrangThaiBuoiHoc.NGHI_CO_PHEP
                      ? "Gia đình nghỉ có phép · Không tính học phí (0 ₫)"
                      : "Gia đình nghỉ không phép · Tính 50% học phí"}
                </p>
                {selectedSession.lyDoNghi && (
                  <p>
                    <span className="text-[#52677d]">Lý do:</span> {selectedSession.lyDoNghi}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#eef2f6] pt-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setSelectedSession(null)}
              >
                Đóng
              </Button>

              {selectedSession.trangThai === TrangThaiBuoiHoc.CHUA_DIEN_RA && (
                <Button
                  type="button"
                  size="sm"
                  disabled={isPastStart}
                  onClick={() => {
                    const target = selectedRecord;
                    setSelectedSession(null);
                    onRequestLeave(target);
                  }}
                >
                  {isPastStart ? "Đã qua giờ báo nghỉ" : "Báo nghỉ"}
                </Button>
              )}

              {canConfirmSelected && (
                <>
                  {selectedConfirmStatus === TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        const target = selectedRecord;
                        setSelectedSession(null);
                        onOpenConfirmDialog(target, "d02");
                      }}
                    >
                      Phản hồi sai sót
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      const target = selectedRecord;
                      setSelectedSession(null);
                      onOpenConfirmDialog(target, "d01");
                    }}
                  >
                    {selectedConfirmStatus === TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN
                      ? "Xác nhận buổi học"
                      : "Xem xác nhận"}
                  </Button>
                </>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
