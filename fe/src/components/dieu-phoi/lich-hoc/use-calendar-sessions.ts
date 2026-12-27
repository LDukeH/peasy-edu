"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getSessionsFindAllQueryKey,
  sessionsFindAll,
} from "@/api/generated/peasyApi";
import type {
  ErrorResponseDto,
  LoaiBuoiHoc,
  SessionSummaryDto,
  SessionsFindAllParams,
  TrangThaiBuoiHoc,
  TrangThaiXacNhanBuoiHoc,
} from "@/api/generated/model";

const PAGE_SIZE = 100;
const MAX_CALENDAR_PAGES = 5; // Tối đa 500 buổi cho 1 khoảng hiển thị

export interface CalendarSessionFilters {
  tuNgay?: string;
  denNgay?: string;
  giaSuId?: number;
  lopHocId?: number;
  loai?: LoaiBuoiHoc;
  trangThai?: TrangThaiBuoiHoc;
  trangThaiXacNhan?: TrangThaiXacNhanBuoiHoc;
  search?: string;
}

export interface CalendarSessionsResult {
  sessions: SessionSummaryDto[];
  total: number;
  truncated: boolean;
}

function buildBaseParams(filters: CalendarSessionFilters): SessionsFindAllParams {
  const params: SessionsFindAllParams = {
    page: 1,
    pageSize: PAGE_SIZE,
  };
  if (filters.tuNgay) params.tuNgay = filters.tuNgay;
  if (filters.denNgay) params.denNgay = filters.denNgay;
  if (filters.giaSuId) params.giaSuId = filters.giaSuId;
  if (filters.lopHocId) params.lopHocId = filters.lopHocId;
  if (filters.loai) params.loai = filters.loai;
  if (filters.trangThai) params.trangThai = filters.trangThai;
  if (filters.trangThaiXacNhan) params.trangThaiXacNhan = filters.trangThaiXacNhan;
  if (filters.search?.trim()) params.search = filters.search.trim();
  return params;
}

/**
 * Tải toàn bộ buổi học trong khoảng `tuNgay..denNgay` qua `GET /api/sessions`.
 * Tự động phân trang khi `total > 100` (tối đa 5 trang = 500 buổi) và trả cờ `truncated`.
 */
export function useCalendarSessions(
  filters: CalendarSessionFilters,
  enabled = true,
) {
  const baseParams = buildBaseParams(filters);
  // Chi tiết lớp giới hạn theo lopHocId, lịch tuần giới hạn theo ngày.
  const canFetch = enabled && Boolean(filters.lopHocId || (filters.tuNgay && filters.denNgay));

  return useQuery<CalendarSessionsResult, ErrorResponseDto>({
    queryKey: [...getSessionsFindAllQueryKey(baseParams), "calendar-all"],
    enabled: canFetch,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async ({ signal }) => {
      const firstPage = await sessionsFindAll(baseParams, undefined, signal);
      const total = firstPage.total;

      if (total <= firstPage.items.length || firstPage.items.length === 0) {
        return {
          sessions: firstPage.items,
          total,
          truncated: false,
        };
      }

      const neededPages = Math.ceil(total / PAGE_SIZE);
      const cappedPages = Math.min(neededPages, MAX_CALENDAR_PAGES);
      const restPromises = Array.from(
        { length: Math.max(0, cappedPages - 1) },
        (_, idx) =>
          sessionsFindAll(
            { ...baseParams, page: idx + 2, pageSize: PAGE_SIZE },
            undefined,
            signal,
          ),
      );

      const restPages = await Promise.all(restPromises);
      const byId = new Map<number, SessionSummaryDto>();
      for (const item of firstPage.items) byId.set(item.id, item);
      for (const pageRes of restPages) {
        for (const item of pageRes.items) byId.set(item.id, item);
      }

      return {
        sessions: Array.from(byId.values()),
        total,
        truncated: neededPages > MAX_CALENDAR_PAGES,
      };
    },
  });
}
