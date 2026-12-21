"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  type ClassSummaryDto,
  type TutorDto,
} from "@/api/generated/model";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import {
  CALENDAR_LEGEND,
  CALENDAR_VIEW_OPTIONS,
  LOAI_BUOI_LABEL,
  TRANG_THAI_BUOI_LABEL,
  type CalendarViewMode,
} from "./calendar-utils";

export type StatusFilterValue = "ALL" | "PHAN_DOI" | TrangThaiBuoiHoc;

interface LichHocToolbarProps {
  rangeLabel: string;
  viewMode: CalendarViewMode;
  onViewModeChange: (view: CalendarViewMode) => void;
  onPrev: () => void;
  onToday: () => void;
  onNext: () => void;
  searchInput: string;
  onSearchChange: (value: string) => void;
  giaSuId?: number;
  onGiaSuChange: (id?: number) => void;
  lopHocId?: number;
  onLopHocChange: (id?: number) => void;
  loai?: LoaiBuoiHoc;
  onLoaiChange: (loai?: LoaiBuoiHoc) => void;
  statusFilter: StatusFilterValue;
  onStatusFilterChange: (value: StatusFilterValue) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  tutors: TutorDto[];
  classes: ClassSummaryDto[];
  isReadOnly: boolean;
  isFetching: boolean;
}

const selectCls =
  "h-9 rounded-[8px] border border-[#dce4eb] bg-white px-3 text-xs font-medium text-[#172b4d] focus:border-[#116f7c] focus:outline-none cursor-pointer";

export function LichHocToolbar({
  rangeLabel,
  viewMode,
  onViewModeChange,
  onPrev,
  onToday,
  onNext,
  searchInput,
  onSearchChange,
  giaSuId,
  onGiaSuChange,
  lopHocId,
  onLopHocChange,
  loai,
  onLoaiChange,
  statusFilter,
  onStatusFilterChange,
  hasActiveFilters,
  onResetFilters,
  tutors,
  classes,
  isReadOnly,
  isFetching,
}: LichHocToolbarProps) {
  const prevLabel =
    viewMode === "timeGridDay"
      ? "Ngày trước"
      : viewMode === "dayGridMonth"
        ? "Tháng trước"
        : "Tuần trước";
  const nextLabel =
    viewMode === "timeGridDay"
      ? "Ngày sau"
      : viewMode === "dayGridMonth"
        ? "Tháng sau"
        : "Tuần sau";

  return (
    <div className="flex flex-col gap-3">
      {/* Hàng 1: Tiêu đề + hành động chính/phụ */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold leading-8 text-[#172b4d]">
            Lịch học
          </h1>
          {rangeLabel && (
            <span className="inline-flex items-center rounded-[8px] bg-[#eaf7fa] px-3 py-1 text-xs font-semibold text-[#155e75]">
              {rangeLabel}
            </span>
          )}
          {isReadOnly && (
            <Badge variant="outline" className="gap-1">
              <Eye className="h-3.5 w-3.5 text-[#52677d]" aria-hidden="true" />
              Chế độ chỉ xem
            </Badge>
          )}
          {isFetching && (
            <span className="text-xs text-[#52677d]" role="status">
              Đang cập nhật...
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dieu-phoi/lich-hoc/trung-lich"
            className={buttonClasses("secondary", false, "sm")}
          >
            <AlertTriangle className="h-3.5 w-3.5 text-[#b2730d]" aria-hidden="true" />
            Kiểm tra trường hợp trùng lịch
          </Link>

          {!isReadOnly && (
            <Link
              href="/dieu-phoi/lop/tao"
              className={buttonClasses("default", false, "sm")}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Thêm lịch
            </Link>
          )}
        </div>
      </div>

      {/* Hàng 2: Thanh tìm kiếm & bộ lọc */}
      <div className="flex flex-wrap items-center gap-2 rounded-[12px] border border-[#dce4eb] bg-white p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52677d]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm lớp, môn, gia sư, học viên..."
            aria-label="Tìm kiếm buổi học"
            className="h-9 w-full rounded-[8px] border border-[#dce4eb] bg-white pl-9 pr-3 text-xs text-[#172b4d] placeholder:text-[#52677d] focus:border-[#116f7c] focus:outline-none"
          />
        </div>

        <select
          aria-label="Lọc theo gia sư"
          value={giaSuId ?? ""}
          onChange={(e) =>
            onGiaSuChange(e.target.value ? Number(e.target.value) : undefined)
          }
          className={selectCls}
        >
          <option value="">Gia sư: Tất cả</option>
          {tutors.map((t) => (
            <option key={t.id} value={t.id}>
              {t.hoTen} ({t.ma})
            </option>
          ))}
        </select>

        <select
          aria-label="Lọc theo lớp học"
          value={lopHocId ?? ""}
          onChange={(e) =>
            onLopHocChange(e.target.value ? Number(e.target.value) : undefined)
          }
          className={selectCls}
        >
          <option value="">Lớp học: Tất cả</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.ma} · {c.monHoc.ten} ({c.khoiLop})
            </option>
          ))}
        </select>

        <select
          aria-label="Lọc theo loại buổi"
          value={loai ?? ""}
          onChange={(e) =>
            onLoaiChange(
              e.target.value ? (e.target.value as LoaiBuoiHoc) : undefined,
            )
          }
          className={selectCls}
        >
          <option value="">Loại buổi: Tất cả</option>
          {Object.values(LoaiBuoiHoc).map((val) => (
            <option key={val} value={val}>
              {LOAI_BUOI_LABEL[val]}
            </option>
          ))}
        </select>

        <select
          aria-label="Lọc theo trạng thái"
          value={statusFilter}
          onChange={(e) =>
            onStatusFilterChange(e.target.value as StatusFilterValue)
          }
          className={selectCls}
        >
          <option value="ALL">Trạng thái: Tất cả</option>
          <option value="PHAN_DOI">Có phản đối</option>
          {Object.values(TrangThaiBuoiHoc).map((val) => (
            <option key={val} value={val}>
              {TRANG_THAI_BUOI_LABEL[val]}
            </option>
          ))}
        </select>

        <select
          aria-label="Chế độ xem lịch"
          value={viewMode}
          onChange={(e) => onViewModeChange(e.target.value as CalendarViewMode)}
          className={selectCls}
        >
          {CALENDAR_VIEW_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              Xem: {opt.label}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onResetFilters}
            className="h-9 px-2.5 text-xs text-[#52677d]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Xóa lọc
          </Button>
        )}
      </div>

      {/* Hàng 3: Điều hướng tuần/ngày/tháng + Chú giải màu */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onPrev}>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {prevLabel}
          </Button>
          <Button variant="secondary" size="sm" onClick={onToday}>
            Hôm nay
          </Button>
          <Button variant="secondary" size="sm" onClick={onNext}>
            {nextLabel}
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div
          className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-[#33465c]"
          aria-label="Chú giải màu trạng thái buổi học"
        >
          {CALENDAR_LEGEND.map((item) => (
            <span key={item.tone} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.dotColor }}
              />
              {item.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
