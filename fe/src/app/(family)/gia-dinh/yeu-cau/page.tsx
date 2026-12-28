"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  BellRing,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  FilterX,
  MapPin,
  Plus,
  Search,
  Video,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { Badge, RequestStatusBadge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { useAuthSession } from "@/hooks/use-auth-session";
import { cn } from "@/lib/utils";
import { useRequestsApiList } from "@/lib/yeu-cau/api";
import {
  formatBudgetPerSession,
  formatKhungGioFromSlotsOrStrings,
  type TrangThaiYeuCau,
} from "@/lib/yeu-cau/data";
import { TAI_KHOAN_GIA_DINH, useStoreReady } from "@/lib/yeu-cau/store";
import { isMockingEnabled } from "@/mocks/init";

type StatusFilter = "ALL" | "ACTION_NEEDED" | "IN_PROGRESS" | "DONE" | "CANCELLED";

function isActionNeeded(status: TrangThaiYeuCau): boolean {
  return status === "DA_DE_XUAT" || status === "DANG_HOC_THU";
}

function isInProgress(status: TrangThaiYeuCau): boolean {
  return status === "MOI" || status === "DA_TU_VAN" || status === "DANG_TIM_GS";
}

function formatKhoiLopLabel(lop: string | number): string {
  const trimmed = String(lop).trim();
  if (!trimmed) return "";
  if (/^(lớp|mầm|đại học|sinh viên|người đi làm)/i.test(trimmed)) {
    return trimmed;
  }
  return `Lớp ${trimmed}`;
}

export default function GiaDinhDanhSachYeuCauPage() {
  const ready = useStoreReady();
  const { user } = useAuthSession();
  const parentCode = user?.maDoiTuong ?? TAI_KHOAN_GIA_DINH.ma;
  const { yeuCau, isLoading } = useRequestsApiList({ isStaff: false });

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const list = useMemo(
    () =>
      isMockingEnabled
        ? yeuCau.filter((r) => r.phuHuynhMa === parentCode)
        : yeuCau,
    [parentCode, yeuCau],
  );

  const counts = useMemo(() => {
    let actionNeeded = 0;
    let inProgress = 0;
    let done = 0;
    let cancelled = 0;
    for (const r of list) {
      if (isActionNeeded(r.trangThai)) actionNeeded++;
      else if (isInProgress(r.trangThai)) inProgress++;
      else if (r.trangThai === "THANH_CONG") done++;
      else if (r.trangThai === "HUY") cancelled++;
    }
    return {
      total: list.length,
      actionNeeded,
      inProgress,
      done,
      cancelled,
    };
  }, [list]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return list.filter((r) => {
      if (statusFilter === "ACTION_NEEDED" && !isActionNeeded(r.trangThai)) {
        return false;
      }
      if (statusFilter === "IN_PROGRESS" && !isInProgress(r.trangThai)) {
        return false;
      }
      if (statusFilter === "DONE" && r.trangThai !== "THANH_CONG") {
        return false;
      }
      if (statusFilter === "CANCELLED" && r.trangThai !== "HUY") {
        return false;
      }
      if (q) {
        const haystack =
          `${r.ma} ${r.mon} ${r.lop} ${r.hocVien} ${r.khuVuc}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [list, searchQuery, statusFilter]);

  const hasActiveFilter = statusFilter !== "ALL" || searchQuery.trim() !== "";

  if (isMockingEnabled ? !ready : isLoading) {
    return (
      <div className="mx-auto max-w-[1180px]">
        <LoadingSkeleton variant="table-row" count={4} />
      </div>
    );
  }

  const filterTabs: Array<{
    id: StatusFilter;
    label: string;
    count: number;
    highlight?: boolean;
  }> = [
    { id: "ALL", label: "Tất cả", count: counts.total },
    {
      id: "ACTION_NEEDED",
      label: "Cần phản hồi",
      count: counts.actionNeeded,
      highlight: counts.actionNeeded > 0,
    },
    { id: "IN_PROGRESS", label: "Đang xử lý", count: counts.inProgress },
    { id: "DONE", label: "Đã ghép lớp", count: counts.done },
    { id: "CANCELLED", label: "Đã hủy", count: counts.cancelled },
  ];

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-5">
      <PageHeader
        title="Yêu cầu tìm gia sư"
        badge={
          list.length > 0 ? (
            <Badge variant="neutral" className="tabular-nums">
              {list.length} yêu cầu
            </Badge>
          ) : undefined
        }
        actions={
          <Link
            href="/gia-dinh/yeu-cau/tao"
            className={buttonClasses("default", false, "default")}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tạo yêu cầu mới
          </Link>
        }
      />

      {list.length === 0 ? (
        <EmptyState
          title="Chưa có yêu cầu tìm gia sư nào"
          description="Tạo yêu cầu mới để điều phối viên tư vấn và giới thiệu tối đa 3 gia sư phù hợp với lịch học của con"
          action={{ label: "Tạo yêu cầu mới", href: "/gia-dinh/yeu-cau/tao" }}
        />
      ) : (
        <>
          {/* 4 thẻ tóm tắt trạng thái */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setStatusFilter("ALL")}
              className={cn(
                "flex items-center justify-between rounded-[12px] border bg-white px-4 py-3.5 text-left transition-colors cursor-pointer",
                statusFilter === "ALL"
                  ? "border-[#116f7c] ring-1 ring-[#116f7c]/20"
                  : "border-[#dce4eb] hover:border-[#bac7d6]",
              )}
            >
              <div>
                <p className="text-xs font-medium text-[#52677d]">
                  Tổng yêu cầu
                </p>
                <p className="mt-1 text-2xl font-bold text-[#172b4d] tabular-nums">
                  {counts.total}
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#eaf7fa] text-[#116f7c]">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("ACTION_NEEDED")}
              className={cn(
                "flex items-center justify-between rounded-[12px] border bg-white px-4 py-3.5 text-left transition-colors cursor-pointer",
                statusFilter === "ACTION_NEEDED"
                  ? "border-[#b2730d] ring-1 ring-[#b2730d]/20"
                  : counts.actionNeeded > 0
                    ? "border-[#b2730d]/40 hover:border-[#b2730d]"
                    : "border-[#dce4eb] hover:border-[#bac7d6]",
              )}
            >
              <div>
                <p className="text-xs font-medium text-[#52677d]">
                  Cần phản hồi
                </p>
                <p
                  className={cn(
                    "mt-1 text-2xl font-bold tabular-nums",
                    counts.actionNeeded > 0
                      ? "text-[#b2730d]"
                      : "text-[#172b4d]",
                  )}
                >
                  {counts.actionNeeded}
                </p>
              </div>
              <span
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-[10px]",
                  counts.actionNeeded > 0
                    ? "bg-[#fff7de] text-[#b2730d]"
                    : "bg-[#f1f5f9] text-[#52677d]",
                )}
              >
                <BellRing className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("IN_PROGRESS")}
              className={cn(
                "flex items-center justify-between rounded-[12px] border bg-white px-4 py-3.5 text-left transition-colors cursor-pointer",
                statusFilter === "IN_PROGRESS"
                  ? "border-[#116f7c] ring-1 ring-[#116f7c]/20"
                  : "border-[#dce4eb] hover:border-[#bac7d6]",
              )}
            >
              <div>
                <p className="text-xs font-medium text-[#52677d]">
                  Đang xử lý
                </p>
                <p className="mt-1 text-2xl font-bold text-[#172b4d] tabular-nums">
                  {counts.inProgress}
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#eaf0f5] text-[#33465c]">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("DONE")}
              className={cn(
                "flex items-center justify-between rounded-[12px] border bg-white px-4 py-3.5 text-left transition-colors cursor-pointer",
                statusFilter === "DONE"
                  ? "border-[#166534] ring-1 ring-[#166534]/20"
                  : "border-[#dce4eb] hover:border-[#bac7d6]",
              )}
            >
              <div>
                <p className="text-xs font-medium text-[#52677d]">
                  Đã ghép lớp
                </p>
                <p className="mt-1 text-2xl font-bold text-[#172b4d] tabular-nums">
                  {counts.done}
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#ecfdf3] text-[#166534]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          </div>

          {/* Thanh lọc trạng thái + tìm kiếm */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Lọc trạng thái yêu cầu"
              className="inline-flex flex-wrap items-center gap-1 rounded-[10px] border border-[#dce4eb] bg-[#f8fafc] p-1"
            >
              {filterTabs.map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setStatusFilter(tab.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                      active
                        ? "bg-[#116f7c] text-white shadow-xs"
                        : "text-[#52677d] hover:text-[#172b4d]",
                    )}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums",
                        active
                          ? "bg-white/20 text-white"
                          : tab.highlight
                            ? "bg-[#fff7de] text-[#b2730d]"
                            : "bg-[#e5ecf2] text-[#33465c]",
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#52677d]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm mã, môn học, học viên..."
                  aria-label="Tìm kiếm yêu cầu"
                  className="h-9 w-60 rounded-[8px] border border-[#bac7d6] bg-white pl-8 pr-3 text-xs text-[#172b4d] placeholder:text-[#7a8ca0] focus:border-[#116f7c] focus:outline-none"
                />
              </div>

              {hasActiveFilter && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStatusFilter("ALL");
                    setSearchQuery("");
                  }}
                >
                  <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
                  Xóa lọc
                </Button>
              )}
            </div>
          </div>

          {filteredList.length === 0 ? (
            <div className="rounded-[12px] border border-[#dce4eb] bg-white px-4 py-10 text-center text-xs text-[#52677d]">
              Không có yêu cầu nào phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {filteredList.map((r) => {
                const scheduleText = formatKhungGioFromSlotsOrStrings(
                  r.form?.khungGioSlots,
                  r.form?.khungGio,
                );
                const isOnline =
                  r.form?.hinhThuc === "ONLINE" || r.hinhThucHoc === "ONLINE";
                const urgent = isActionNeeded(r.trangThai);
                const quickAction =
                  r.trangThai === "DA_DE_XUAT"
                    ? {
                        label: "Chọn gia sư",
                        href: `/gia-dinh/yeu-cau/${r.ma}/chon-gia-su`,
                      }
                    : r.trangThai === "DANG_HOC_THU"
                      ? {
                          label: "Xem học thử",
                          href: `/gia-dinh/yeu-cau/${r.ma}/hoc-thu`,
                        }
                      : null;

                return (
                  <li
                    key={r.ma}
                    className={cn(
                      "flex flex-col gap-3.5 rounded-[12px] border bg-white p-5 transition-colors sm:flex-row sm:items-center sm:justify-between",
                      urgent
                        ? "border-[#b2730d]/45 bg-[#fffdf7] hover:border-[#b2730d]"
                        : "border-[#dce4eb] hover:border-[#116f7c]/50 hover:bg-[#f8fbfc]",
                    )}
                  >
                    <Link
                      href={`/gia-dinh/yeu-cau/${r.ma}`}
                      className="group flex min-w-0 flex-1 flex-col gap-1.5"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-sm font-semibold tabular-nums text-[#116f7c] group-hover:underline">
                          {r.ma}
                        </span>
                        <span className="text-base font-semibold text-[#172b4d]">
                          {r.mon} — {formatKhoiLopLabel(r.lop)}
                        </span>
                        <span className="text-sm text-[#52677d]">
                          ({r.hocVien})
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#52677d]">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar
                            className="h-3.5 w-3.5 shrink-0 text-[#116f7c]"
                            aria-hidden="true"
                          />
                          {scheduleText}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          {isOnline ? (
                            <Video
                              className="h-3.5 w-3.5 shrink-0 text-[#116f7c]"
                              aria-hidden="true"
                            />
                          ) : (
                            <MapPin
                              className="h-3.5 w-3.5 shrink-0 text-[#116f7c]"
                              aria-hidden="true"
                            />
                          )}
                          {isOnline ? "Trực tuyến" : `Tại nhà (${r.khuVuc})`}
                        </span>
                        <span className="tabular-nums">
                          {formatBudgetPerSession(r.nganSachMoiBuoi)}
                        </span>
                        <span className="tabular-nums">
                          Gửi ngày {r.ngayTiepNhan}
                        </span>
                      </div>
                    </Link>

                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 sm:justify-end">
                      <RequestStatusBadge status={r.trangThai} />
                      {quickAction && (
                        <Link
                          href={quickAction.href}
                          className={buttonClasses("default", false, "sm")}
                        >
                          {quickAction.label}
                        </Link>
                      )}
                      <Link
                        href={`/gia-dinh/yeu-cau/${r.ma}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#116f7c] hover:underline"
                      >
                        Chi tiết
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
