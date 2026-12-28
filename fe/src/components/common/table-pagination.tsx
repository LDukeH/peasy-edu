"use client";

import React, { useId } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cuaSoTrang } from "@/lib/yeu-cau/data";
import { cn } from "@/lib/utils";

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50];

export interface TablePaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextPageSize: number) => void;
  pageSizeOptions?: number[];
  unitLabel?: string;
  className?: string;
}

export function TablePagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  unitLabel = "kết quả",
  className,
}: TablePaginationProps) {
  const selectId = useId();
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const minOption =
    pageSizeOptions.length > 0 ? Math.min(...pageSizeOptions) : safePageSize;

  // Ẩn thanh phân trang khi chỉ có <= 1 trang (trừ khi user đang tăng pageSize và tổng > minOption)
  if (totalPages <= 1 && (!onPageSizeChange || total <= minOption)) {
    return null;
  }

  const safePage = Math.max(1, Math.min(totalPages, page));
  const startIndex = (safePage - 1) * safePageSize;
  const fromNum = total === 0 ? 0 : startIndex + 1;
  const toNum = Math.min(startIndex + safePageSize, total);

  const changePage = (next: number) => {
    const clamped = Math.max(1, Math.min(totalPages, next));
    if (clamped !== safePage) onPageChange(clamped);
  };

  return (
    <nav
      aria-label="Phân trang"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-t border-[#dce4eb] bg-[#f8fafc] px-4 py-3",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-xs tabular-nums text-[#52677d]">
          Hiển thị{" "}
          <span className="font-semibold text-[#172b4d]">
            {fromNum}–{toNum}
          </span>{" "}
          / <span className="font-semibold text-[#172b4d]">{total}</span>{" "}
          {unitLabel}
        </p>

        {onPageSizeChange && pageSizeOptions.length > 0 && (
          <div className="flex items-center gap-1.5">
            <label
              htmlFor={selectId}
              className="text-xs text-[#52677d] whitespace-nowrap"
            >
              Mỗi trang
            </label>
            <select
              id={selectId}
              value={safePageSize}
              onChange={(e) => {
                const nextSize = Number(e.target.value);
                if (!Number.isNaN(nextSize) && nextSize > 0) {
                  onPageSizeChange(nextSize);
                }
              }}
              className="h-8 rounded-[6px] border border-[#bac7d6] bg-white px-2 text-xs font-semibold tabular-nums text-[#172b4d] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20 cursor-pointer"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => changePage(safePage - 1)}
            disabled={safePage === 1}
            aria-label="Trang trước"
            className="h-8 w-8 p-0"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>

          {cuaSoTrang(totalPages, safePage).map((p) => (
            <button
              key={p}
              type="button"
              aria-current={safePage === p ? "page" : undefined}
              onClick={() => changePage(p)}
              className={cn(
                "flex h-8 min-w-8 items-center justify-center rounded-[6px] px-2 text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                safePage === p
                  ? "bg-[#116f7c] text-white"
                  : "border border-[#dce4eb] bg-white text-[#33465c] hover:bg-[#f5f8fa]",
              )}
            >
              {p}
            </button>
          ))}

          <Button
            variant="secondary"
            size="sm"
            onClick={() => changePage(safePage + 1)}
            disabled={safePage === totalPages}
            aria-label="Trang sau"
            className="h-8 w-8 p-0"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      )}
    </nav>
  );
}
