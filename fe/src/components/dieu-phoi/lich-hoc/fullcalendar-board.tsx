"use client";

import React, { useEffect, useImperativeHandle, useMemo, useRef } from "react";
import FullCalendar, {
  type CalendarRef,
  type DatesSetInfo,
  type DayHeaderInfo,
  type EventClickInfo,
  type EventDisplayInfo,
} from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import classicThemePlugin from "@fullcalendar/react/themes/classic";
import viLocale from "@fullcalendar/react/locales/vi";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "@fullcalendar/react/themes/classic/palette.css";
import "./fullcalendar-peasy.css";

import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { HinhThucHoc, type SessionSummaryDto } from "@/api/generated/model";
import { cn } from "@/lib/utils";
import {
  VN_TIME_ZONE,
  computeSlotTimeBounds,
  formatDayHeaderVN,
  mapSessionToCalendarEvent,
  toInclusiveDateRangeVN,
  type CalendarEventMeta,
  type CalendarViewMode,
  type SessionVisualTone,
} from "./calendar-utils";

export interface FullCalendarBoardHandle {
  prev: () => void;
  next: () => void;
  today: () => void;
  changeView: (view: CalendarViewMode) => void;
}

interface FullCalendarBoardProps {
  boardRef: React.RefObject<FullCalendarBoardHandle | null>;
  sessions: SessionSummaryDto[];
  conflictingSessionIds?: Set<number>;
  viewMode: CalendarViewMode;
  onRangeChange: (range: { tuNgay: string; denNgay: string }) => void;
  onSelectSession: (session: SessionSummaryDto) => void;
}

const TITLE_COLOR_BY_TONE: Record<SessionVisualTone, string> = {
  regular: "text-[#116f7c]",
  trial: "text-[#7a440a]",
  makeup: "text-[#4338ca]",
  conflict: "text-[#9f2424]",
  dispute: "text-[#9f2424]",
  leave: "text-[#52677d]",
  cancelled: "text-[#52677d] line-through",
};

const PLUGINS = [timeGridPlugin, dayGridPlugin, classicThemePlugin];

export function FullCalendarBoard({
  boardRef,
  sessions,
  conflictingSessionIds,
  viewMode,
  onRangeChange,
  onSelectSession,
}: FullCalendarBoardProps) {
  const fcRef = useRef<CalendarRef>(null);

  useImperativeHandle(
    boardRef,
    () => ({
      prev: () => fcRef.current?.getApi().prev(),
      next: () => fcRef.current?.getApi().next(),
      today: () => fcRef.current?.getApi().today(),
      changeView: (nextView: CalendarViewMode) => {
        fcRef.current?.getApi().changeView(nextView);
      },
    }),
    [],
  );

  // Đồng bộ viewMode khi người dùng đổi dropdown ngoài FullCalendar
  useEffect(() => {
    const api = fcRef.current?.getApi();
    if (api && api.view.type !== viewMode) {
      api.changeView(viewMode);
    }
  }, [viewMode]);

  const events = useMemo(
    () =>
      sessions.map((s) =>
        mapSessionToCalendarEvent(s, conflictingSessionIds?.has(s.id) ?? false),
      ),
    [sessions, conflictingSessionIds],
  );

  const { slotMinTime, slotMaxTime } = useMemo(
    () => computeSlotTimeBounds(sessions),
    [sessions],
  );

  const handleDatesSet = (info: DatesSetInfo) => {
    const range = toInclusiveDateRangeVN(info.start, info.end);
    onRangeChange(range);
  };

  const handleEventClick = (info: EventClickInfo) => {
    const meta = info.event.extendedProps as unknown as CalendarEventMeta | undefined;
    if (meta?.session) {
      onSelectSession(meta.session);
    }
  };

  const renderDayHeader = (info: DayHeaderInfo) => {
    const showDate = viewMode !== "dayGridMonth";
    return <span>{formatDayHeaderVN(info.date, showDate)}</span>;
  };

  const renderEventContent = (info: EventDisplayInfo) => {
    const meta = info.event.extendedProps as unknown as CalendarEventMeta | undefined;
    if (!meta?.session) {
      return <div className="truncate text-xs font-semibold">{info.event.title}</div>;
    }

    const { session, tone, startTimeText, badgeText, isCompleted, isConflicting } = meta;
    const isMonth = viewMode === "dayGridMonth";

    if (isMonth) {
      return (
        <div className="flex items-center gap-1 px-1 py-0.5 text-[11px] leading-4">
          <span className={cn("font-semibold shrink-0 tabular-nums", TITLE_COLOR_BY_TONE[tone])}>
            {startTimeText}
          </span>
          <span className="truncate text-[#172b4d]">{session.lopHoc.tenMonHoc}</span>
          {badgeText && (
            <span
              className={cn(
                "ml-auto shrink-0 rounded px-1 text-[10px] font-semibold",
                isConflicting
                  ? "bg-[#c93b3b] text-white"
                  : "bg-white/75 text-[#33465c]",
              )}
            >
              {badgeText}
            </span>
          )}
        </div>
      );
    }

    return (
      <div className="flex h-full flex-col gap-0.5 overflow-hidden text-left leading-[17px]">
        <div className="flex items-center justify-between gap-1">
          <span
            className={cn(
              "truncate text-xs font-semibold tabular-nums",
              TITLE_COLOR_BY_TONE[tone],
            )}
          >
            {startTimeText} · {session.lopHoc.tenMonHoc}
          </span>
          {isConflicting ? (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-[#c93b3b] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
              <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
              Trùng lịch
            </span>
          ) : isCompleted ? (
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 text-[#166534]"
              aria-label="Đã diễn ra"
            />
          ) : null}
        </div>
        <div className="truncate text-xs font-medium text-[#172b4d]">
          <span className="font-mono text-[11px]">{session.lopHoc.ma}</span> ·{" "}
          {session.lopHoc.hinhThuc === HinhThucHoc.ONLINE
            ? "Trực tuyến"
            : "Tại nhà"}
        </div>
        <div className="truncate text-[11px] text-[#52677d]">
          {session.giaSuThucDay.hoTen}
          {badgeText && !isConflicting ? ` · ${badgeText}` : ""}
        </div>
      </div>
    );
  };

  return (
    <div className="peasy-fc peasy-fc-scroll-wrap">
      <div className="peasy-fc-scroll-inner">
        <FullCalendar
          ref={fcRef}
          plugins={PLUGINS}
          initialView={viewMode}
          headerToolbar={false}
          locale={viLocale}
          firstDay={1}
          timeZone={VN_TIME_ZONE}
          allDaySlot={false}
          slotEventOverlap={false}
          slotMinTime={slotMinTime}
          slotMaxTime={slotMaxTime}
          scrollTime="16:00:00"
          slotDuration="00:30:00"
          slotHeaderFormat={{
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }}
          eventTimeFormat={{
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }}
          nowIndicator
          dayMaxEvents={3}
          height="auto"
          contentHeight={620}
          events={events}
          datesSet={handleDatesSet}
          eventClick={handleEventClick}
          dayHeaderContent={renderDayHeader}
          eventContent={renderEventContent}
        />
      </div>
    </div>
  );
}
