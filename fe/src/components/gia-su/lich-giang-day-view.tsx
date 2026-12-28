"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ChevronLeft, ChevronRight, CalendarDays, MapPin, Video } from "lucide-react";
import {
  HinhThucHoc,
  TrangThaiBuoiHoc,
  type SessionSummaryDto,
} from "@/api/generated/model";
import { useClassesFindAll, useSessionsFindAll } from "@/api/generated/peasyApi";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { Button, buttonClasses } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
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
import { formatIsoDateVN } from "@/lib/buoi-hoc/api";
import { useBuoiHocList } from "@/lib/buoi-hoc/store";
import { splitIsoDateTimeVN } from "@/lib/lop/api";
import { getApiErrorInfo } from "@/lib/matching-helpers";
import { isMockingEnabled } from "@/mocks/init";
import { cn } from "@/lib/utils";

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

export function LichGiangDayView() {
  const boardRef = useRef<FullCalendarBoardHandle | null>(null);
  const mockList = useBuoiHocList();

  const [viewMode, setViewMode] = useState<CalendarViewMode>("timeGridWeek");
  const [range, setRange] = useState<{ tuNgay: string; denNgay: string } | null>(null);
  const [lopHocIdFilter, setLopHocIdFilter] = useState<string>("ALL");
  const [selectedSession, setSelectedSession] = useState<SessionSummaryDto | null>(null);

  const apiEnabled = !isMockingEnabled;
  const classesQuery = useClassesFindAll(
    { page: 1, pageSize: 100 },
    { query: { enabled: apiEnabled } },
  );

  const selectedLopId =
    lopHocIdFilter !== "ALL" && Number(lopHocIdFilter) > 0
      ? Number(lopHocIdFilter)
      : undefined;

  const sessionsQuery = useSessionsFindAll(
    {
      tuNgay: range?.tuNgay,
      denNgay: range?.denNgay,
      lopHocId: selectedLopId,
      page: 1,
      pageSize: 100,
    },
    { query: { enabled: apiEnabled && Boolean(range?.tuNgay && range?.denNgay) } },
  );

  const mockSessions = useMemo<SessionSummaryDto[]>(() => {
    if (!isMockingEnabled) return [];
    return mockList
      .filter((m) => m.giaSuMa === "GS00018")
      .filter((m) => (selectedLopId ? m.lopId === selectedLopId : true))
      .map((m) => ({
        id: m.id,
        ma: m.ma,
        lopHoc: {
          id: m.lopId,
          ma: m.lopMa,
          tenMonHoc: m.monHoc,
          hinhThuc: m.hinhThuc,
          diaDiem: m.hinhThuc === HinhThucHoc.TAI_NHA ? "Tại nhà gia đình" : null,
          urlHocOnline: m.hinhThuc === HinhThucHoc.ONLINE ? "https://meet.google.com" : null,
        },
        giaSuThucDay: {
          id: m.giaSuId,
          ma: m.giaSuMa,
          hoTen: m.giaSuTen,
        },
        thoiGianBatDau: `${m.ngayIso}T${m.gioBatDau}:00+07:00`,
        thoiGianKetThuc: `${m.ngayIso}T${m.gioKetThuc}:00+07:00`,
        loai: m.loai,
        trangThai: m.trangThaiBuoi,
        ketQuaHocThu: null,
        buoiGocId: null,
        benNghi: m.benNghi,
        lyDoNghi: m.lyDoNghi,
        thoiDiemBaoNghi: null,
        soHocVienCoMat: m.diemDanh === "CO_MAT" ? 1 : 0,
        soHocVienVang:
          m.diemDanh === "VANG_CO_PHEP" || m.diemDanh === "VANG_KHONG_PHEP" ? 1 : 0,
        trangThaiXacNhanTongHop: m.trangThaiXacNhan,
      }));
  }, [mockList, selectedLopId]);

  const sessions = isMockingEnabled
    ? mockSessions
    : (sessionsQuery.data?.items ?? []);

  const classOptions = useMemo(() => {
    if (isMockingEnabled) {
      const map = new Map<number, string>();
      for (const m of mockList) {
        if (m.giaSuMa === "GS00018") {
          map.set(m.lopId, `${m.lopMa} · ${m.monLop}`);
        }
      }
      return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
    }
    return (classesQuery.data?.items ?? []).map((c) => ({
      id: c.id,
      label: `${c.ma} · ${c.monHoc.ten} ${c.khoiLop}`,
    }));
  }, [classesQuery.data, mockList]);

  const handleRangeChange = useCallback(
    (next: { tuNgay: string; denNgay: string }) => {
      setRange((prev) =>
        prev && prev.tuNgay === next.tuNgay && prev.denNgay === next.denNgay
          ? prev
          : next,
      );
    },
    [],
  );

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

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5">
      <PageHeader
        title="Lịch giảng dạy"
        actions={
          <Link href="/gia-su/buoi-hoc" className={buttonClasses("outline")}>
            Mở không gian buổi học
          </Link>
        }
      />

      {sessionsQuery.error && (
        <Notice tone="error" title="Không tải được lịch giảng dạy">
          {getApiErrorInfo(sessionsQuery.error).message}
        </Notice>
      )}

      {/* Thanh công cụ điều hướng lịch & lọc lớp */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4">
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

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Lọc theo lớp học"
            value={lopHocIdFilter}
            onChange={(e) => setLopHocIdFilter(e.target.value)}
            className="h-9 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-xs font-medium text-[#172b4d] focus:border-[#116f7c] focus:outline-none"
          >
            <option value="ALL">Tất cả lớp ({classOptions.length})</option>
            {classOptions.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.label}
              </option>
            ))}
          </select>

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
        <span className="ml-auto text-xs font-medium text-[#33465c]">
          {sessionsQuery.isFetching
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

      {/* Modal xem nhanh buổi học & nhảy sang điểm danh */}
      {selectedSession && selectedTime && (
        <Modal
          title={`${selectedSession.lopHoc.ma} · ${selectedSession.lopHoc.tenMonHoc} (${selectedSession.ma})`}
          onClose={() => setSelectedSession(null)}
        >
          <div className="flex flex-col gap-4">
            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[#52677d]">Thời gian</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d] tabular-nums">
                  {formatIsoDateVN(selectedTime.start.ngay)} · {selectedTime.start.gio}–
                  {selectedTime.end.gio}
                </dd>
              </div>
              <div>
                <dt className="text-[#52677d]">Loại &amp; trạng thái</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#172b4d]">
                  {LOAI_BUOI_LABEL[selectedSession.loai]} ·{" "}
                  {TRANG_THAI_BUOI_LABEL[selectedSession.trangThai]}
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
                  <dd className="mt-0.5 text-sm font-medium text-[#172b4d]">
                    {selectedSession.lopHoc.hinhThuc === HinhThucHoc.ONLINE
                      ? selectedSession.lopHoc.urlHocOnline ?? "Trực tuyến"
                      : selectedSession.lopHoc.diaDiem ?? "—"}
                  </dd>
                </div>
              )}
            </dl>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#eef2f6] pt-3">
              {selectedSession.trangThai === TrangThaiBuoiHoc.CHUA_DIEN_RA && (
                <Link
                  href="/gia-su/bao-nghi"
                  className={buttonClasses("outline")}
                  onClick={() => setSelectedSession(null)}
                >
                  Báo nghỉ
                </Link>
              )}
              <Link
                href={`/gia-su/buoi-hoc?ma=${selectedSession.ma}`}
                className={buttonClasses("default")}
                onClick={() => setSelectedSession(null)}
              >
                Mở không gian buổi học
              </Link>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
