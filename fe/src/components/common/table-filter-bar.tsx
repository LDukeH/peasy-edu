"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface TableFilterTab {
  value: string;
  label: string;
  count?: number;
}

export interface FilterChipOption {
  value: string;
  label: string;
}

export interface FilterChipGroupProps {
  label: string;
  options: FilterChipOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function FilterChipGroup({
  label,
  options,
  value,
  onChange,
  className,
}: FilterChipGroupProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <p className="text-xs font-semibold leading-[18px] text-[#172b4d]">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-semibold leading-[18px] transition-colors cursor-pointer",
                active
                  ? "border-[#116f7c] bg-[#ddf2f4] text-[#116f7c]"
                  : "border-[#dce4eb] bg-[#f5f8fa] text-[#33465c] hover:bg-[#eaf0f5]",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface TableFilterBarProps {
  /** Thanh tab trạng thái phía trên (tùy chọn) */
  tabs?: TableFilterTab[];
  activeTab?: string;
  onTabChange?: (value: string) => void;
  /** Ô tìm kiếm từ khóa */
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  /** Bộ lọc hiển thị inline trên desktop (`>= md`) và trong Drawer trên mobile (`< md`) */
  filters?: React.ReactNode;
  /** Tùy chọn nội dung riêng cho Mobile Filter Drawer (mặc định dùng `filters`) */
  mobileFilters?: React.ReactNode;
  mobileDrawerTitle?: string;
  /** Số bộ lọc đang áp dụng để hiển thị badge trên nút Bộ lọc di động & hiện nút Xóa bộ lọc */
  activeFilterCount?: number;
  onResetFilters?: () => void;
  resetLabel?: string;
  /** Thao tác phụ góc phải (ví dụ Xuất file, Chuyển chế độ xem) */
  trailingActions?: React.ReactNode;
  className?: string;
}

export function TableFilterBar({
  tabs,
  activeTab,
  onTabChange,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Tìm kiếm...",
  searchAriaLabel = "Tìm kiếm",
  filters,
  mobileFilters,
  mobileDrawerTitle = "Bộ lọc",
  activeFilterCount = 0,
  onResetFilters,
  resetLabel = "Xóa bộ lọc",
  trailingActions,
  className,
}: TableFilterBarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const hasSearch = onSearchChange !== undefined;
  const hasMobileFilters = Boolean(mobileFilters ?? filters);

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-3 sm:p-4",
        className,
      )}
    >
      {tabs && tabs.length > 0 && onTabChange && (
        <div
          role="tablist"
          aria-label="Lọc theo trạng thái"
          className="flex items-center gap-1 overflow-x-auto border-b border-[#e3e8f0] pb-2.5"
        >
          {tabs.map((tab) => {
            const active = tab.value === activeTab;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(tab.value)}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-semibold leading-[18px] transition-colors cursor-pointer whitespace-nowrap",
                  active
                    ? "bg-[#eef8f9] text-[#116f7c] ring-1 ring-inset ring-[#116f7c]/30"
                    : "text-[#52677d] hover:bg-[#f5f8fa] hover:text-[#172b4d]",
                )}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none tabular-nums",
                      active
                        ? "bg-[#116f7c] text-white"
                        : "bg-[#eaf0f5] text-[#52677d]",
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        {hasSearch && (
          <div className="relative min-w-0 flex-1 sm:min-w-[240px] sm:max-w-[340px]">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52677d]"
            />
            <input
              type="search"
              value={searchValue ?? ""}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchAriaLabel}
              className="h-10 w-full rounded-[8px] border border-[#bac7d6] bg-white pl-9 pr-9 text-sm leading-[22px] text-[#172b4d] placeholder:text-[#8594a8] transition-colors focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20 [&::-webkit-search-cancel-button]:hidden"
            />
            {searchValue && searchValue.length > 0 && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#52677d] hover:bg-[#eaf0f5] hover:text-[#172b4d] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {/* Desktop inline filters */}
        {filters && (
          <div className="hidden flex-wrap items-center gap-2.5 md:flex">
            {filters}
          </div>
        )}

        {/* Mobile filter drawer trigger */}
        {hasMobileFilters && (
          <Button
            variant="secondary"
            size="default"
            onClick={() => setDrawerOpen(true)}
            className="shrink-0 md:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Bộ lọc</span>
            {activeFilterCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#116f7c] px-1.5 text-[11px] font-bold leading-none text-white tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </Button>
        )}

        {activeFilterCount > 0 && onResetFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onResetFilters}
            className="hidden shrink-0 text-[#52677d] hover:text-[#172b4d] md:inline-flex"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {resetLabel}
          </Button>
        )}

        {trailingActions && (
          <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">
            {trailingActions}
          </div>
        )}
      </div>

      {/* Mobile Filter Bottom Drawer (Figma 2741:10699) */}
      {drawerOpen && hasMobileFilters && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-[#0f1729]/50 md:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label={mobileDrawerTitle}
            tabIndex={-1}
            className="flex max-h-[85vh] w-full flex-col gap-4 rounded-t-[18px] bg-white px-5 pb-6 pt-3 shadow-[0px_12px_28px_-4px_rgba(15,33,59,0.2)] outline-none"
          >
            <div className="flex justify-center">
              <div className="h-1 w-10 rounded-full bg-[#c5d0da]" />
            </div>

            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold leading-7 text-[#172b4d]">
                {mobileDrawerTitle}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Đóng bộ lọc"
                className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#52677d] hover:bg-[#f5f8fa] hover:text-[#172b4d] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-4 overflow-y-auto py-1">
              {mobileFilters ?? filters}
            </div>

            <div className="grid grid-cols-2 gap-2.5 border-t border-[#dce4eb] pt-3">
              <Button
                variant="secondary"
                onClick={() => {
                  onResetFilters?.();
                }}
                disabled={!onResetFilters || activeFilterCount === 0}
              >
                Đặt lại
              </Button>
              <Button variant="default" onClick={() => setDrawerOpen(false)}>
                Áp dụng
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
