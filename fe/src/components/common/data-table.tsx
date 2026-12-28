"use client";

import React, { useEffect, useState } from "react";
import { EmptyState, type EmptyStateVariant } from "./empty-state";
import { ErrorState } from "./error-state";
import { LoadingSkeleton } from "./loading-skeleton";
import { TablePagination } from "./table-pagination";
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
  /** Hiển thị trạng thái lỗi kèm nút Thử lại */
  error?: string | Error | null;
  errorTitle?: string;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyVariant?: EmptyStateVariant;
  /** Tự động chuyển EmptyState sang `no-filter-match` khi đang lọc mà không có bản ghi */
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
  emptyAction?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
  keyExtractor?: (item: T, index: number) => string | number;
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (nextPageSize: number) => void;
  /** Controlled pagination props (optional; defaults to client-side pagination) */
  page?: number;
  total?: number;
  onPageChange?: (nextPage: number) => void;
  /** Row click handler for triage tables */
  onRowClick?: (row: T) => void;
  /** Custom row styling (ví dụ highlight SLA cảnh báo/quá hạn) */
  rowClassName?: string | ((row: T, index: number) => string);
  /** Optional mobile card renderer (< md) for 390px viewports */
  renderMobileCard?: (row: T, index: number) => React.ReactNode;
  unitLabel?: string;
  className?: string;
}

export function DataTable<T>({
  columns,
  data,
  isLoading = false,
  error = null,
  errorTitle,
  onRetry,
  emptyTitle,
  emptyDescription,
  emptyVariant,
  hasActiveFilters = false,
  onResetFilters,
  emptyAction,
  keyExtractor,
  pageSize = 10,
  pageSizeOptions,
  onPageSizeChange,
  page: controlledPage,
  total: controlledTotal,
  onPageChange,
  onRowClick,
  rowClassName,
  renderMobileCard,
  unitLabel = "kết quả",
  className,
}: DataTableProps<T>) {
  const [internalPage, setInternalPage] = useState(1);
  const isControlled =
    controlledPage !== undefined && onPageChange !== undefined;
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

  if (error) {
    const errorMessage =
      typeof error === "string"
        ? error
        : error instanceof Error
          ? error.message
          : undefined;
    return (
      <ErrorState
        variant="retry"
        title={errorTitle}
        message={errorMessage}
        onRetry={onRetry}
        className={className}
      />
    );
  }

  if (!data || data.length === 0) {
    const resolvedVariant: EmptyStateVariant =
      emptyVariant ?? (hasActiveFilters ? "no-filter-match" : "default");
    return (
      <EmptyState
        variant={resolvedVariant}
        title={emptyTitle}
        description={
          emptyDescription ??
          (resolvedVariant === "default"
            ? "Hiện chưa có bản ghi nào để hiển thị."
            : undefined)
        }
        action={emptyAction}
        onResetFilters={onResetFilters}
        className={className}
      />
    );
  }

  const activePage = Math.min(
    isControlled ? controlledPage : internalPage,
    totalPages,
  );
  const startIndex = (activePage - 1) * pageSize;
  const currentData = isControlled
    ? data
    : data.slice(startIndex, startIndex + pageSize);

  const changePage = (next: number) => {
    const clamped = Math.max(1, Math.min(totalPages, next));
    if (isControlled) onPageChange(clamped);
    else setInternalPage(clamped);
  };

  const handleRowClick = (
    e: React.MouseEvent<HTMLTableRowElement>,
    row: T,
  ) => {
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

  const resolveRowClass = (row: T, index: number) =>
    typeof rowClassName === "function" ? rowClassName(row, index) : rowClassName;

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
            const absIdx = startIndex + rowIdx;
            const rowKey = keyExtractor ? keyExtractor(row, absIdx) : absIdx;
            return (
              <div
                key={rowKey}
                className={cn("p-4", resolveRowClass(row, absIdx))}
              >
                {renderMobileCard(row, absIdx)}
              </div>
            );
          })}
        </div>
      )}

      <div
        className={cn("overflow-x-auto", renderMobileCard && "hidden md:block")}
      >
        <table className="w-full border-collapse text-left">
          <thead className="border-b border-[#dce4eb] bg-[#f1f5f9] text-[13px] font-semibold leading-[18px] text-[#52677d]">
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
              const absIdx = startIndex + rowIdx;
              const rowKey = keyExtractor ? keyExtractor(row, absIdx) : absIdx;

              return (
                <tr
                  key={rowKey}
                  onClick={
                    onRowClick ? (e) => handleRowClick(e, row) : undefined
                  }
                  onKeyDown={
                    onRowClick ? (e) => handleRowKeyDown(e, row) : undefined
                  }
                  tabIndex={onRowClick ? 0 : undefined}
                  className={cn(
                    "transition-colors hover:bg-[#f5f8fa]",
                    onRowClick &&
                      "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#116f7c]",
                    resolveRowClass(row, absIdx),
                  )}
                >
                  {columns.map((col, colIdx) => (
                    <td
                      key={colIdx}
                      className={cn(
                        "px-4 py-3.5 align-middle text-sm font-medium leading-[22px] text-[#172b4d]",
                        col.className,
                      )}
                    >
                      {col.cell
                        ? col.cell(row, absIdx)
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

      <TablePagination
        page={activePage}
        pageSize={pageSize}
        total={totalItems}
        onPageChange={changePage}
        onPageSizeChange={onPageSizeChange}
        pageSizeOptions={pageSizeOptions}
        unitLabel={unitLabel}
      />
    </div>
  );
}
