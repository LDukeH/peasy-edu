"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EmptyState } from "./empty-state";
import { LoadingSkeleton } from "./loading-skeleton";
import { Button } from "@/components/ui/button";
import { cuaSoTrang } from "@/lib/yeu-cau/data";
import { cn } from "@/lib/utils";

export interface ColumnDef<T> {
  header: string | React.ReactNode;
  accessorKey?: keyof T;
  cell?: (row: T, index: number) => React.ReactNode;
  className?: string;
  headerClassName?: string;
  sortDirection?: "ascending" | "descending" | "none";
}

export interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  isLoading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
  keyExtractor?: (item: T, index: number) => string | number;
  pageSize?: number;
  /** Controlled pagination props (optional; defaults to client-side pagination) */
  page?: number;
  total?: number;
  onPageChange?: (nextPage: number) => void;
  /** Row click handler for triage tables */
  onRowClick?: (row: T) => void;
  /** Optional mobile card renderer (< md) for 390px viewports */
  renderMobileCard?: (row: T, index: number) => React.ReactNode;
  unitLabel?: string;
  className?: string;
}

export function DataTable<T>({
  columns,
  data,
  isLoading = false,
  emptyTitle = "Không có dữ liệu",
  emptyDescription = "Hiện chưa có bản ghi nào để hiển thị.",
  emptyAction,
  keyExtractor,
  pageSize = 10,
  page: controlledPage,
  total: controlledTotal,
  onPageChange,
  onRowClick,
  renderMobileCard,
  unitLabel = "kết quả",
  className,
}: DataTableProps<T>) {
  const [internalPage, setInternalPage] = useState(1);
  const isControlled = controlledPage !== undefined && onPageChange !== undefined;
  const totalItems = controlledTotal ?? data.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  useEffect(() => {
    if (!isControlled || controlledPage === undefined || !onPageChange) return;
    const clampedPage = Math.max(1, Math.min(totalPages, controlledPage));
    if (clampedPage !== controlledPage) onPageChange(clampedPage);
  }, [controlledPage, isControlled, onPageChange, totalPages]);

  if (isLoading) {
    return (
      <div
        className={cn(
          "w-full rounded-[12px] border border-[#dce4eb] bg-white p-4",
          className,
        )}
      >
        <LoadingSkeleton variant="table-row" count={5} />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
        className={className}
      />
    );
  }

  const activePage = Math.min(isControlled ? controlledPage : internalPage, totalPages);
  const startIndex = (activePage - 1) * pageSize;
  const currentData = isControlled ? data : data.slice(startIndex, startIndex + pageSize);

  const changePage = (next: number) => {
    const clamped = Math.max(1, Math.min(totalPages, next));
    if (isControlled) onPageChange(clamped);
    else setInternalPage(clamped);
  };

  const handleRowClick = (e: React.MouseEvent<HTMLTableRowElement>, row: T) => {
    if (!onRowClick) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button, input, select, textarea, [role='button']")) {
      return;
    }
    onRowClick(row);
  };

  const handleRowKeyDown = (
    e: React.KeyboardEvent<HTMLTableRowElement>,
    row: T,
  ) => {
    if (!onRowClick || e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onRowClick(row);
    }
  };

  const fromNum = totalItems === 0 ? 0 : startIndex + 1;
  const toNum = Math.min(startIndex + currentData.length, totalItems);

  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-[12px] border border-[#dce4eb] bg-white",
        className,
      )}
    >
      {renderMobileCard && (
        <div className="divide-y divide-[#e3e8f0] md:hidden">
          {currentData.map((row, rowIdx) => {
            const rowKey = keyExtractor
              ? keyExtractor(row, startIndex + rowIdx)
              : startIndex + rowIdx;
            return (
              <div key={rowKey} className="p-4">
                {renderMobileCard(row, startIndex + rowIdx)}
              </div>
            );
          })}
        </div>
      )}

      <div className={cn("overflow-x-auto", renderMobileCard && "hidden md:block")}>
        <table className="w-full border-collapse text-left text-[13px]">
          <thead className="border-b border-[#dce4eb] bg-[#f1f5f9] text-xs font-semibold text-[#52677d]">
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  scope="col"
                  aria-sort={col.sortDirection}
                  className={cn(
                    "h-11 px-4 py-3 font-semibold whitespace-nowrap",
                    col.headerClassName,
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e3e8f0] bg-white">
            {currentData.map((row, rowIdx) => {
              const rowKey = keyExtractor
                ? keyExtractor(row, startIndex + rowIdx)
                : startIndex + rowIdx;

              return (
                <tr
                  key={rowKey}
                  onClick={onRowClick ? (e) => handleRowClick(e, row) : undefined}
                  onKeyDown={
                    onRowClick ? (e) => handleRowKeyDown(e, row) : undefined
                  }
                  tabIndex={onRowClick ? 0 : undefined}
                  className={cn(
                    "transition-colors hover:bg-[#f5f8fa]",
                    onRowClick &&
                      "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#116f7c]",
                  )}
                >
                  {columns.map((col, colIdx) => (
                    <td
                      key={colIdx}
                      className={cn(
                        "px-4 py-3.5 align-middle text-[#172b4d]",
                        col.className,
                      )}
                    >
                      {col.cell
                        ? col.cell(row, startIndex + rowIdx)
                        : col.accessorKey
                          ? String(row[col.accessorKey] ?? "")
                          : null}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Strictly conditional pagination: only render controls when totalPages > 1 */}
      {totalPages > 1 && (
        <nav
          aria-label="Phân trang"
          className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dce4eb] bg-[#f8fafc] px-4 py-3"
        >
          <p className="text-xs tabular-nums text-[#52677d]">
            Hiển thị{" "}
            <span className="font-semibold text-[#172b4d]">
              {fromNum}–{toNum}
            </span>{" "}
            / <span className="font-semibold text-[#172b4d]">{totalItems}</span>{" "}
            {unitLabel}
          </p>

          <div className="flex items-center gap-1">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => changePage(activePage - 1)}
              disabled={activePage === 1}
              aria-label="Trang trước"
              className="h-8 w-8 p-0"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>

            {cuaSoTrang(totalPages, activePage).map((p) => (
              <button
                key={p}
                type="button"
                aria-current={activePage === p ? "page" : undefined}
                onClick={() => changePage(p)}
                className={cn(
                  "flex h-8 min-w-8 items-center justify-center rounded-[6px] px-2 text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                  activePage === p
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
              onClick={() => changePage(activePage + 1)}
              disabled={activePage === totalPages}
              aria-label="Trang sau"
              className="h-8 w-8 p-0"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}
