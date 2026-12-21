"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { CalendarX2, RefreshCw } from "lucide-react";
import { useClassesFindAll, useTutorsFindAll } from "@/api/generated/peasyApi";
import {
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiXacNhanBuoiHoc,
  VaiTro,
  type SessionSummaryDto,
} from "@/api/generated/model";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { useAuthSession } from "@/hooks/use-auth-session";
import {
  formatRangeLabelVN,
  type CalendarViewMode,
} from "./calendar-utils";
import type { FullCalendarBoardHandle } from "./fullcalendar-board";
import { LichHocToolbar, type StatusFilterValue } from "./lich-hoc-toolbar";
import { SessionDetailDrawer } from "./session-detail-drawer";
import { useCalendarSessions } from "./use-calendar-sessions";

const FullCalendarBoard = dynamic(
  () => import("./fullcalendar-board").then((m) => m.FullCalendarBoard),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[560px] items-center justify-center rounded-[10px] border border-[#dce4eb] bg-white text-sm text-[#52677d]">
        Đang khởi tạo lưới lịch...
      </div>
    ),
  },
);

export function LichHocView() {
  const { user } = useAuthSession();
  const isReadOnly = user?.vaiTro === VaiTro.QUAN_LY;

  const boardRef = useRef<FullCalendarBoardHandle | null>(null);

  const [viewMode, setViewMode] = useState<CalendarViewMode>("timeGridWeek");
  const [dateRange, setDateRange] = useState<{
    tuNgay: string;
    denNgay: string;
  }>({ tuNgay: "", denNgay: "" });

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [giaSuId, setGiaSuId] = useState<number | undefined>(undefined);
  const [lopHocId, setLopHocId] = useState<number | undefined>(undefined);
  const [loai, setLoai] = useState<LoaiBuoiHoc | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("ALL");
  const [selectedSession, setSelectedSession] =
    useState<SessionSummaryDto | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Danh mục lọc Gia sư & Lớp học
  const tutorsQuery = useTutorsFindAll(
    { page: 1, pageSize: 100 },
    { query: { staleTime: 5 * 60_000 } },
  );
  const classesQuery = useClassesFindAll(
    { page: 1, pageSize: 100 },
    { query: { staleTime: 5 * 60_000 } },
  );

  const sessionFilters = useMemo(() => {
    const isDispute = statusFilter === "PHAN_DOI";
    const trangThai =
      statusFilter !== "ALL" && !isDispute
        ? (statusFilter as TrangThaiBuoiHoc)
        : undefined;
    const trangThaiXacNhan = isDispute
      ? TrangThaiXacNhanBuoiHoc.PHAN_DOI
      : undefined;

    return {
      tuNgay: dateRange.tuNgay || undefined,
      denNgay: dateRange.denNgay || undefined,
      giaSuId,
      lopHocId,
      loai,
      trangThai,
      trangThaiXacNhan,
      search: debouncedSearch || undefined,
    };
  }, [dateRange, giaSuId, lopHocId, loai, statusFilter, debouncedSearch]);

  const sessionsQuery = useCalendarSessions(sessionFilters);
  const sessions = useMemo(
    () => sessionsQuery.data?.sessions ?? [],
    [sessionsQuery.data],
  );
  const totalSessions = sessionsQuery.data?.total ?? 0;
  const isTruncated = sessionsQuery.data?.truncated ?? false;

  const disputeCount = useMemo(
    () =>
      sessions.filter(
        (s) =>
          s.trangThaiXacNhanTongHop === TrangThaiXacNhanBuoiHoc.PHAN_DOI,
      ).length,
    [sessions],
  );

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      giaSuId !== undefined ||
      lopHocId !== undefined ||
      loai !== undefined ||
      statusFilter !== "ALL",
  );

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setGiaSuId(undefined);
    setLopHocId(undefined);
    setLoai(undefined);
    setStatusFilter("ALL");
  };

  const handleRangeChange = useCallback(
    (nextRange: { tuNgay: string; denNgay: string }) => {
      setDateRange((prev) =>
        prev.tuNgay === nextRange.tuNgay && prev.denNgay === nextRange.denNgay
          ? prev
          : nextRange,
      );
    },
    [],
  );

  const rangeLabel = useMemo(
    () => formatRangeLabelVN(dateRange.tuNgay, dateRange.denNgay, viewMode),
    [dateRange.tuNgay, dateRange.denNgay, viewMode],
  );

  const showEmptyNotice =
    !sessionsQuery.isLoading &&
    !sessionsQuery.isFetching &&
    !sessionsQuery.isError &&
    Boolean(dateRange.tuNgay) &&
    sessions.length === 0;

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-4">
      <LichHocToolbar
        rangeLabel={rangeLabel}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onPrev={() => boardRef.current?.prev()}
        onToday={() => boardRef.current?.today()}
        onNext={() => boardRef.current?.next()}
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        giaSuId={giaSuId}
        onGiaSuChange={setGiaSuId}
        lopHocId={lopHocId}
        onLopHocChange={setLopHocId}
        loai={loai}
        onLoaiChange={setLoai}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        tutors={tutorsQuery.data?.items ?? []}
        classes={classesQuery.data?.items ?? []}
        isReadOnly={isReadOnly}
        isFetching={sessionsQuery.isFetching}
      />

      {/* Cảnh báo buổi có phản đối cần xử lý */}
      {disputeCount > 0 && (
        <Notice
          tone="warning"
          small
          title={`${disputeCount} buổi học đang có phản đối cần đối chiếu`}
        >
          <span>
            Nhấn vào buổi đánh dấu đỏ trên lịch để xem chi tiết hoặc xử lý tại{" "}
            <Link
              href="/dieu-phoi/diem-danh"
              className="font-semibold underline underline-offset-2"
            >
              Điểm danh buổi học
            </Link>
            .
          </span>
        </Notice>
      )}

      {/* Cảnh báo vượt giới hạn 500 buổi */}
      {isTruncated && (
        <Notice
          tone="info"
          small
          title={`Hiển thị ${sessions.length}/${totalSessions} buổi học`}
        >
          Khoảng thời gian đang chọn có nhiều buổi học. Hãy lọc theo Gia sư, Lớp
          học hoặc chuyển sang chế độ xem Tuần / Ngày để xem đầy đủ.
        </Notice>
      )}

      {/* Lỗi tải dữ liệu */}
      {sessionsQuery.isError && (
        <Notice tone="error" small title="Không thể tải dữ liệu lịch học">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {sessionsQuery.error?.message ||
                "Đã xảy ra lỗi khi gọi GET /api/sessions."}
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => sessionsQuery.refetch()}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Thử lại
            </Button>
          </div>
        </Notice>
      )}

      {/* Lưới lịch chính */}
      <div className="relative rounded-[12px] border border-[#dce4eb] bg-white p-3">
        <FullCalendarBoard
          boardRef={boardRef}
          sessions={sessions}
          viewMode={viewMode}
          onRangeChange={handleRangeChange}
          onSelectSession={setSelectedSession}
        />

        {showEmptyNotice && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-dashed border-[#dce4eb] bg-[#f5f8fa] px-4 py-3 text-xs text-[#52677d]">
            <div className="flex items-center gap-2">
              <CalendarX2 className="h-4 w-4 text-[#52677d]" aria-hidden="true" />
              <span>
                Không có buổi học nào trong khoảng thời gian và bộ lọc hiện tại.
              </span>
            </div>
            <div className="flex items-center gap-2">
              {hasActiveFilters && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleResetFilters}
                >
                  Xóa bộ lọc
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => boardRef.current?.today()}
              >
                Về hôm nay
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Chú thích múi giờ khớp Figma 2431:12248 */}
      <p className="text-xs leading-5 text-[#52677d]">
        Buổi học diễn ra tại nhà hoặc trực tuyến; lớp trực tuyến có đường dẫn
        học trong chi tiết buổi và chi tiết lớp. Múi giờ: Việt Nam (GMT+7).
      </p>

      {/* Drawer chi tiết buổi học */}
      <SessionDetailDrawer
        session={selectedSession}
        onClose={() => setSelectedSession(null)}
      />
    </div>
  );
}
