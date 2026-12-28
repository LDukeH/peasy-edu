"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FilterX,
  MapPin,
  RotateCcw,
  Video,
  X,
} from "lucide-react";
import {
  useClassesFindAll,
  useSessionsReportLeave,
} from "@/api/generated/peasyApi";
import {
  BenNghi,
  HinhThucHoc,
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiXacNhanBuoiHoc,
  type ClassSummaryDto,
} from "@/api/generated/model";
import { useAuthSession } from "@/hooks/use-auth-session";
import { isMockingEnabled } from "@/mocks/init";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { StatusBadge, type StatusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { getApiErrorInfo } from "@/lib/matching-helpers";
import { cn } from "@/lib/utils";
import {
  calcHoursUntilSession,
  invalidateSessionRelatedQueries,
  useBuoiHocApiList,
  type BuoiHocApiRecord,
} from "@/lib/buoi-hoc/api";
import {
  NGUONG_BAO_NGHI_GIA_DINH_GIO,
  TRANG_THAI_XAC_NHAN_LABEL,
  formatGioBaoTruoc,
  tinhKetQuaBaoNghiGiaDinh,
  vnd,
} from "@/lib/buoi-hoc/data";
import {
  giaDinhBaoNghiBuoi,
  resetBuoiHocData,
  useYeuCauBaoNghiList,
} from "@/lib/buoi-hoc/store";
import {
  HINH_THUC_LABEL,
  LOAI_BUOI_LABEL,
} from "@/components/dieu-phoi/lich-hoc/calendar-utils";
import { LichHocCalendarTab } from "./lich-hoc-calendar-tab";
import {
  FamilySessionConfirmModal,
  type FamilySessionDialogMode,
} from "./xac-nhan-buoi-dialogs";

type ActiveTab = "calendar" | "upcoming" | "confirm" | "leaves";
type ConfirmStatusFilter = "ALL" | "PENDING" | "CONFIRMED" | "DISPUTED";

function parseInitialTab(raw: string | null): ActiveTab {
  if (raw === "calendar" || raw === "upcoming" || raw === "confirm" || raw === "leaves") {
    return raw;
  }
  return "calendar";
}

function formatMonthLabel(yyyyMm: string): string {
  const [y, m] = yyyyMm.split("-");
  if (!y || !m) return yyyyMm;
  return `Tháng ${Number(m)}/${y}`;
}

function getConfirmStatusTone(status: TrangThaiXacNhanBuoiHoc): StatusTone {
  switch (status) {
    case TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN:
    case TrangThaiXacNhanBuoiHoc.TU_DONG_XAC_NHAN:
      return "success";
    case TrangThaiXacNhanBuoiHoc.PHAN_DOI:
      return "danger";
    default:
      return "warning";
  }
}

export function GiaDinhLichVaBaoNghiView() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const { user } = useAuthSession();
  const { sessions: allSessions, ready, error: listError } = useBuoiHocApiList();
  const classesQuery = useClassesFindAll(
    { page: 1, pageSize: 100 },
    { query: { enabled: !isMockingEnabled, staleTime: 60_000 } },
  );
  const mockLeaves = useYeuCauBaoNghiList();
  const reportLeaveMutation = useSessionsReportLeave();

  const phuHuynhTen = user?.hoTen ?? (isMockingEnabled ? "Trần Thu Hà" : "Phụ huynh");
  const [nowMs, setNowMs] = useState<number | null>(null);

  // Tab & bộ lọc
  const [activeTab, setActiveTab] = useState<ActiveTab>(() =>
    parseInitialTab(searchParams.get("tab")),
  );
  const [lopHocIdFilter, setLopHocIdFilter] = useState<string>("ALL");
  const [studentFilter, setStudentFilter] = useState<string>("ALL");
  const [monthFilter, setMonthFilter] = useState<string>("ALL");
  const [confirmStatusFilter, setConfirmStatusFilter] =
    useState<ConfirmStatusFilter>("ALL");

  useEffect(() => {
    if (isMockingEnabled) return;
    const init = window.setTimeout(() => setNowMs(Date.now()), 0);
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(timer);
    };
  }, []);

  const classMap = useMemo(() => {
    const map = new Map<number, ClassSummaryDto>();
    for (const c of classesQuery.data?.items ?? []) {
      map.set(c.id, c);
    }
    return map;
  }, [classesQuery.data]);

  // Phạm vi buổi học của gia đình (trong mock mode chỉ lấy lớp LP00824 như trước)
  const scopedSessions = useMemo(() => {
    if (isMockingEnabled) {
      return allSessions.filter((b) => b.lopMa === "LP00824");
    }
    return allSessions;
  }, [allSessions]);

  const classOptions = useMemo(() => {
    const map = new Map<number, string>();
    if (!isMockingEnabled) {
      for (const c of classesQuery.data?.items ?? []) {
        map.set(c.id, `${c.ma} · ${c.monHoc.ten} ${c.khoiLop}`);
      }
    }
    for (const s of scopedSessions) {
      if (!map.has(s.lopId)) {
        map.set(s.lopId, `${s.lopMa} · ${s.monLop}`);
      }
    }
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [classesQuery.data, scopedSessions]);

  const studentOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of scopedSessions) {
      const name = s.hocVienTen?.trim();
      if (name && name !== s.lopMa && name !== "—") {
        set.add(name);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "vi"));
  }, [scopedSessions]);

  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of scopedSessions) {
      if (s.ngayIso.length >= 7) {
        set.add(s.ngayIso.slice(0, 7));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [scopedSessions]);

  const selectedLopId =
    lopHocIdFilter !== "ALL" && Number(lopHocIdFilter) > 0
      ? Number(lopHocIdFilter)
      : undefined;

  // Lọc theo lớp + học viên (dùng cho calendar & base cho list tabs)
  const sessionsByClassAndStudent = useMemo(() => {
    return scopedSessions.filter((s) => {
      if (selectedLopId && s.lopId !== selectedLopId) return false;
      if (studentFilter !== "ALL" && s.hocVienTen !== studentFilter) return false;
      return true;
    });
  }, [scopedSessions, selectedLopId, studentFilter]);

  // Lọc thêm theo tháng (dùng cho các tab danh sách)
  const filteredSessions = useMemo(() => {
    if (monthFilter === "ALL") return sessionsByClassAndStudent;
    return sessionsByClassAndStudent.filter((s) => s.ngayIso.startsWith(monthFilter));
  }, [monthFilter, sessionsByClassAndStudent]);

  const upcomingSessions = useMemo(() => {
    return filteredSessions
      .filter((b) => b.trangThaiBuoi === TrangThaiBuoiHoc.CHUA_DIEN_RA)
      .sort((a, b) => a.thoiGianBatDauIso.localeCompare(b.thoiGianBatDauIso));
  }, [filteredSessions]);

  const completedSessions = useMemo(() => {
    return filteredSessions
      .filter(
        (b) =>
          b.trangThaiBuoi === TrangThaiBuoiHoc.DA_DIEN_RA ||
          b.trangThaiBuoi === TrangThaiBuoiHoc.CHO_XAC_NHAN,
      )
      .sort((a, b) =>
        isMockingEnabled
          ? b.soBuoi - a.soBuoi
          : b.thoiGianBatDauIso.localeCompare(a.thoiGianBatDauIso),
      );
  }, [filteredSessions]);

  const pendingConfirmCount = useMemo(
    () =>
      completedSessions.filter(
        (b) =>
          b.trangThaiBuoi === TrangThaiBuoiHoc.DA_DIEN_RA &&
          (b.trangThaiXacNhan ?? TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN) ===
            TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
      ).length,
    [completedSessions],
  );

  const visibleCompletedSessions = useMemo(() => {
    if (confirmStatusFilter === "ALL") return completedSessions;
    return completedSessions.filter((b) => {
      if (b.trangThaiBuoi !== TrangThaiBuoiHoc.DA_DIEN_RA) return false;
      const status = b.trangThaiXacNhan ?? TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN;
      if (confirmStatusFilter === "PENDING") {
        return status === TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN;
      }
      if (confirmStatusFilter === "CONFIRMED") {
        return (
          status === TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN ||
          status === TrangThaiXacNhanBuoiHoc.TU_DONG_XAC_NHAN
        );
      }
      return status === TrangThaiXacNhanBuoiHoc.PHAN_DOI;
    });
  }, [completedSessions, confirmStatusFilter]);

  const mockFamilyLeaves = useMemo(() => {
    const allowedSessionIds = new Set(filteredSessions.map((s) => s.id));
    return mockLeaves.filter(
      (item) =>
        item.benNghi === BenNghi.HOC_VIEN &&
        item.lopMa === "LP00824" &&
        (selectedLopId === undefined && studentFilter === "ALL" && monthFilter === "ALL"
          ? true
          : allowedSessionIds.has(item.buoiId)),
    );
  }, [filteredSessions, mockLeaves, monthFilter, selectedLopId, studentFilter]);

  const apiReportedLeaves = useMemo(() => {
    if (isMockingEnabled) return [];
    return filteredSessions
      .filter(
        (b) =>
          b.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_CO_PHEP ||
          b.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_KHONG_PHEP,
      )
      .sort((a, b) => b.thoiGianBatDauIso.localeCompare(a.thoiGianBatDauIso));
  }, [filteredSessions]);

  const leaveCount = isMockingEnabled
    ? mockFamilyLeaves.length
    : apiReportedLeaves.length;

  const hasActiveFilters =
    lopHocIdFilter !== "ALL" ||
    studentFilter !== "ALL" ||
    (activeTab !== "calendar" && monthFilter !== "ALL");

  const clearFilters = () => {
    setLopHocIdFilter("ALL");
    setStudentFilter("ALL");
    setMonthFilter("ALL");
  };

  // Hỗ trợ mở nhanh hộp thoại D01 / D02 qua query `?dialog=d01` hoặc `?dialog=d02`
  const initialDialogParam = searchParams.get("dialog");
  const defaultDialogSession = useMemo(() => {
    if (isMockingEnabled) {
      return allSessions.find((b) => b.id === 207) ?? completedSessions[0] ?? null;
    }
    return completedSessions[0] ?? null;
  }, [allSessions, completedSessions]);

  const [dialogState, setDialogState] = useState<{
    session: BuoiHocApiRecord | null;
    sessionId: number;
    mode: FamilySessionDialogMode;
  } | null>(() => {
    if (initialDialogParam === "d01" || initialDialogParam === "d02") {
      return {
        session: null,
        sessionId: isMockingEnabled ? 207 : 0,
        mode: initialDialogParam,
      };
    }
    return null;
  });

  const activeDialogSession = useMemo(() => {
    if (!dialogState) return null;
    if (dialogState.sessionId > 0) {
      const found = allSessions.find((b) => b.id === dialogState.sessionId);
      if (found) return found;
    }
    return dialogState.session ?? defaultDialogSession;
  }, [allSessions, defaultDialogSession, dialogState]);

  // Modal Báo nghỉ B01
  const [leaveTarget, setLeaveTarget] = useState<BuoiHocApiRecord | null>(null);
  const [leaveHoursSnapshot, setLeaveHoursSnapshot] = useState<number>(12);
  const [lyDoNghi, setLyDoNghi] = useState("");
  const [lyDoError, setLyDoError] = useState("");
  const [leaveApiError, setLeaveApiError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState("");

  const openLeaveModal = (session: BuoiHocApiRecord) => {
    setLeaveTarget(session);
    setLeaveHoursSnapshot(
      isMockingEnabled
        ? (session.soGioBaoTruocMau ?? 12)
        : nowMs !== null
          ? calcHoursUntilSession(session.thoiGianBatDauIso, nowMs)
          : 0,
    );
    setLyDoNghi("");
    setLyDoError("");
    setLeaveApiError(null);
  };

  const openConfirmModal = (
    session: BuoiHocApiRecord,
    mode: FamilySessionDialogMode,
  ) => {
    setDialogState({ session, sessionId: session.id, mode });
  };

  const handleConfirmFamilyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveTarget) return;

    const cleanReason = lyDoNghi.trim();
    if (cleanReason.length < 3) {
      setLyDoError("Vui lòng nhập lý do báo nghỉ (tối thiểu 3 ký tự).");
      return;
    }
    if (cleanReason.length > 500) {
      setLyDoError("Lý do báo nghỉ tối đa 500 ký tự.");
      return;
    }

    if (!isMockingEnabled) {
      setLeaveApiError(null);
      try {
        // W4-C1: PHU_HUYNH chỉ gửi lyDoNghi, không gửi benNghi
        const res = await reportLeaveMutation.mutateAsync({
          id: leaveTarget.id,
          data: { lyDoNghi: cleanReason },
        });
        await invalidateSessionRelatedQueries(queryClient, {
          sessionId: leaveTarget.id,
          classId: leaveTarget.lopId,
        });
        const loaiLabel =
          res.trangThai === TrangThaiBuoiHoc.NGHI_CO_PHEP
            ? "Nghỉ có phép (0 ₫)"
            : "Nghỉ không phép (tính 50%)";
        setToastMsg(
          `Đã gửi báo nghỉ cho buổi ${leaveTarget.ngayText} (${leaveTarget.gioBatDau}–${leaveTarget.gioKetThuc}) · ${loaiLabel}.`,
        );
        setLeaveTarget(null);
      } catch (err) {
        setLeaveApiError(getApiErrorInfo(err).message);
      }
      return;
    }

    const created = giaDinhBaoNghiBuoi({
      buoiId: leaveTarget.id,
      lyDoNghi: cleanReason,
      nguoiGuiTen: phuHuynhTen,
    });

    if (created) {
      setToastMsg(
        `Đã gửi báo nghỉ cho buổi ${created.ngayHocText} (${created.khungGioText}) · Học phí dự kiến: ${vnd(created.hocPhiDuKien)}.`,
      );
    }
    setLeaveTarget(null);
  };

  if (!ready) {
    return (
      <div className="mx-auto max-w-7xl space-y-4">
        <LoadingSkeleton variant="table-row" count={5} />
      </div>
    );
  }

  const leaveHours = leaveHoursSnapshot;
  const leavePreview = leaveTarget
    ? tinhKetQuaBaoNghiGiaDinh(leaveHours, leaveTarget.donGiaHocPhi)
    : null;

  const tabs: Array<{
    id: ActiveTab;
    label: string;
    count?: number;
    highlight?: boolean;
  }> = [
    { id: "calendar", label: "Lịch biểu" },
    { id: "upcoming", label: "Sắp tới", count: upcomingSessions.length },
    {
      id: "confirm",
      label: "Buổi đã học",
      count: pendingConfirmCount > 0 ? pendingConfirmCount : completedSessions.length,
      highlight: pendingConfirmCount > 0,
    },
    { id: "leaves", label: "Đã báo nghỉ", count: leaveCount },
  ];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5">
      <PageHeader
        title="Lịch học & Báo nghỉ"
        actions={
          isMockingEnabled ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                resetBuoiHocData();
                setToastMsg("Đã đặt lại dữ liệu mẫu.");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Đặt lại dữ liệu mẫu
            </Button>
          ) : undefined
        }
      />

      {listError && (
        <Notice tone="error" title="Không tải được danh sách buổi học">
          {getApiErrorInfo(listError).message}
        </Notice>
      )}

      {toastMsg && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-[10px] border border-[#166534]/25 bg-[#ecfdf3] px-4 py-3 text-xs font-medium text-[#166534]"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{toastMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMsg("")}
            aria-label="Đóng thông báo"
            className="rounded p-0.5 text-[#166534]/80 hover:bg-[#166534]/10 hover:text-[#166534] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 4 thẻ tóm tắt nhanh (bấm để chuyển thẳng sang nhóm tương ứng) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setActiveTab("upcoming")}
          className={cn(
            "flex items-center justify-between rounded-[12px] border bg-white px-4 py-3.5 text-left transition-colors cursor-pointer",
            activeTab === "upcoming"
              ? "border-[#116f7c] ring-1 ring-[#116f7c]/20"
              : "border-[#dce4eb] hover:border-[#bac7d6]",
          )}
        >
          <div>
            <p className="text-xs font-medium text-[#52677d]">Buổi sắp tới</p>
            <p className="mt-1 text-2xl font-bold text-[#172b4d] tabular-nums">
              {upcomingSessions.length}
            </p>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#eaf7fa] text-[#116f7c]">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setConfirmStatusFilter("PENDING");
            setActiveTab("confirm");
          }}
          className={cn(
            "flex items-center justify-between rounded-[12px] border bg-white px-4 py-3.5 text-left transition-colors cursor-pointer",
            activeTab === "confirm" && confirmStatusFilter === "PENDING"
              ? "border-[#b2730d] ring-1 ring-[#b2730d]/20"
              : pendingConfirmCount > 0
                ? "border-[#b2730d]/40 hover:border-[#b2730d]"
                : "border-[#dce4eb] hover:border-[#bac7d6]",
          )}
        >
          <div>
            <p className="text-xs font-medium text-[#52677d]">Chờ xác nhận</p>
            <p
              className={cn(
                "mt-1 text-2xl font-bold tabular-nums",
                pendingConfirmCount > 0 ? "text-[#b2730d]" : "text-[#172b4d]",
              )}
            >
              {pendingConfirmCount}
            </p>
          </div>
          <span
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-[10px]",
              pendingConfirmCount > 0
                ? "bg-[#fff7de] text-[#b2730d]"
                : "bg-[#f1f5f9] text-[#52677d]",
            )}
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setConfirmStatusFilter("ALL");
            setActiveTab("confirm");
          }}
          className={cn(
            "flex items-center justify-between rounded-[12px] border bg-white px-4 py-3.5 text-left transition-colors cursor-pointer",
            activeTab === "confirm" && confirmStatusFilter === "ALL"
              ? "border-[#116f7c] ring-1 ring-[#116f7c]/20"
              : "border-[#dce4eb] hover:border-[#bac7d6]",
          )}
        >
          <div>
            <p className="text-xs font-medium text-[#52677d]">Đã học</p>
            <p className="mt-1 text-2xl font-bold text-[#172b4d] tabular-nums">
              {completedSessions.length}
            </p>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#ecfdf3] text-[#166534]">
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("leaves")}
          className={cn(
            "flex items-center justify-between rounded-[12px] border bg-white px-4 py-3.5 text-left transition-colors cursor-pointer",
            activeTab === "leaves"
              ? "border-[#116f7c] ring-1 ring-[#116f7c]/20"
              : "border-[#dce4eb] hover:border-[#bac7d6]",
          )}
        >
          <div>
            <p className="text-xs font-medium text-[#52677d]">Đã báo nghỉ</p>
            <p className="mt-1 text-2xl font-bold text-[#172b4d] tabular-nums">
              {leaveCount}
            </p>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#eaf0f5] text-[#33465c]">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </span>
        </button>
      </div>

      {/* Quy định báo nghỉ 12 giờ */}
      <div className="rounded-[10px] bg-[#dff3f6] px-4 py-2.5 text-xs font-medium leading-5 text-[#116f7c]">
        Báo nghỉ trước ít nhất {NGUONG_BAO_NGHI_GIA_DINH_GIO} giờ: có phép, không tính học phí.
        Báo dưới {NGUONG_BAO_NGHI_GIA_DINH_GIO} giờ: tính 50% đơn giá buổi học.
      </div>

      {/* Thanh Tab + Bộ lọc (Lớp / Học viên / Tháng) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce4eb] pb-3">
        <div
          role="tablist"
          aria-label="Phân nhóm lịch học và báo nghỉ"
          className="inline-flex flex-wrap items-center gap-1 rounded-[10px] border border-[#dce4eb] bg-[#f8fafc] p-1"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  isActive
                    ? "bg-[#116f7c] text-white shadow-xs"
                    : "text-[#52677d] hover:text-[#172b4d]",
                )}
              >
                <span>{tab.label}</span>
                {typeof tab.count === "number" && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums",
                      isActive
                        ? "bg-white/20 text-white"
                        : tab.highlight
                          ? "bg-[#fff7de] text-[#b2730d]"
                          : "bg-[#e5ecf2] text-[#33465c]",
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          {studentOptions.length > 1 && (
            <select
              aria-label="Lọc theo học viên"
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
              className="h-9 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-xs font-medium text-[#172b4d] focus:border-[#116f7c] focus:outline-none"
            >
              <option value="ALL">Tất cả học viên ({studentOptions.length})</option>
              {studentOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          )}

          {activeTab !== "calendar" && monthOptions.length > 0 && (
            <select
              aria-label="Lọc theo tháng"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="h-9 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-xs font-medium text-[#172b4d] focus:border-[#116f7c] focus:outline-none"
            >
              <option value="ALL">Tất cả tháng</option>
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
          )}

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearFilters}
            >
              <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
              Xóa lọc
            </Button>
          )}
        </div>
      </div>

      {/* TAB 1: Lịch biểu (Tuần / Ngày / Tháng) */}
      {activeTab === "calendar" && (
        <LichHocCalendarTab
          allRecords={sessionsByClassAndStudent}
          classMap={classMap}
          selectedLopId={selectedLopId}
          selectedStudentKey={studentFilter}
          nowMs={nowMs}
          onRequestLeave={openLeaveModal}
          onOpenConfirmDialog={openConfirmModal}
        />
      )}

      {/* TAB 2: Buổi học sắp tới */}
      {activeTab === "upcoming" && (
        <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#10213a]">
              Buổi học sắp tới ({upcomingSessions.length})
            </h2>
          </div>

          {upcomingSessions.length === 0 ? (
            <div className="rounded-[8px] bg-[#f8fafc] px-4 py-8 text-center text-xs text-[#52677d]">
              Không có buổi học sắp tới phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e5ecf2] text-[#33465c]">
                    <th className="py-3 pr-4 font-semibold">Thời gian</th>
                    <th className="py-3 pr-4 font-semibold">Lớp &amp; gia sư</th>
                    <th className="py-3 pr-4 font-semibold">Hình thức</th>
                    <th className="py-3 pr-4 font-semibold">Báo trước</th>
                    <th className="py-3 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef2f6]">
                  {upcomingSessions.map((session) => {
                    const hours = isMockingEnabled
                      ? (session.soGioBaoTruocMau ?? 12)
                      : nowMs !== null
                        ? calcHoursUntilSession(session.thoiGianBatDauIso, nowMs)
                        : null;
                    const isPastStart =
                      !isMockingEnabled &&
                      nowMs !== null &&
                      new Date(session.thoiGianBatDauIso).getTime() <= nowMs;
                    const isUnderThreshold =
                      !isPastStart &&
                      hours !== null &&
                      hours < NGUONG_BAO_NGHI_GIA_DINH_GIO;

                    return (
                      <tr key={session.id} className="hover:bg-[#f8fafc]/70">
                        <td className="py-3.5 pr-4 align-middle">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[#172b4d] tabular-nums">
                              {session.ngayText}
                            </span>
                            {session.loai !== LoaiBuoiHoc.THUONG && (
                              <StatusBadge
                                tone={
                                  session.loai === LoaiBuoiHoc.HOC_BU
                                    ? "trial"
                                    : "warning"
                                }
                                showDot={false}
                                label={LOAI_BUOI_LABEL[session.loai]}
                                className="h-5 px-2 text-[11px]"
                              />
                            )}
                          </div>
                          <p className="mt-0.5 text-[#52677d] tabular-nums">
                            {session.gioBatDau}–{session.gioKetThuc} ({session.thoiLuongPhut}{" "}
                            phút)
                          </p>
                        </td>
                        <td className="py-3.5 pr-4 align-middle">
                          <p className="font-semibold text-[#172b4d]">
                            <span className="font-mono text-[11px]">{session.lopMa}</span> ·{" "}
                            {session.monLop}
                          </p>
                          <p className="mt-0.5 text-[#52677d]">
                            Gia sư {session.giaSuTen}
                            {isMockingEnabled ? ` · ${session.hocVienTen}` : ""}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4 align-middle text-[#33465c]">
                          <span className="inline-flex items-center gap-1.5">
                            {session.hinhThuc === HinhThucHoc.ONLINE ? (
                              <Video
                                className="h-3.5 w-3.5 text-[#116f7c]"
                                aria-hidden="true"
                              />
                            ) : (
                              <MapPin
                                className="h-3.5 w-3.5 text-[#116f7c]"
                                aria-hidden="true"
                              />
                            )}
                            {HINH_THUC_LABEL[session.hinhThuc]}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 align-middle">
                          {isPastStart ? (
                            <span className="font-medium text-[#52677d]">
                              Đã qua giờ bắt đầu
                            </span>
                          ) : (
                            <span
                              className={cn(
                                "font-semibold tabular-nums",
                                isUnderThreshold ? "text-[#b2730d]" : "text-[#116f7c]",
                              )}
                            >
                              {hours !== null ? formatGioBaoTruoc(hours) : "—"}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 text-right align-middle">
                          <Button
                            type="button"
                            size="sm"
                            variant={isUnderThreshold ? "outline" : "default"}
                            disabled={isPastStart}
                            onClick={() => openLeaveModal(session)}
                          >
                            {isPastStart ? "Quá giờ" : "Báo nghỉ"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Buổi đã học & Xác nhận (D01 / D02) */}
      {activeTab === "confirm" && (
        <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#10213a]">
              Buổi đã học · Xác nhận trong 48 giờ ({visibleCompletedSessions.length})
            </h2>

            <div
              role="group"
              aria-label="Lọc trạng thái xác nhận"
              className="inline-flex flex-wrap items-center gap-1.5"
            >
              {(
                [
                  { id: "ALL", label: "Tất cả" },
                  { id: "PENDING", label: `Chờ xác nhận (${pendingConfirmCount})` },
                  { id: "CONFIRMED", label: "Đã xác nhận" },
                  { id: "DISPUTED", label: "Phản đối" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setConfirmStatusFilter(opt.id)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                    confirmStatusFilter === opt.id
                      ? "border-[#116f7c] bg-[#eaf7fa] text-[#116f7c]"
                      : "border-[#dce4eb] bg-white text-[#52677d] hover:text-[#172b4d]",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {visibleCompletedSessions.length === 0 ? (
            <div className="rounded-[8px] bg-[#f8fafc] px-4 py-8 text-center text-xs text-[#52677d]">
              Không có buổi đã học nào trong mục này.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e5ecf2] text-[#33465c]">
                    <th className="py-3 pr-4 font-semibold">Buổi học</th>
                    <th className="py-3 pr-4 font-semibold">Nội dung báo cáo</th>
                    <th className="py-3 pr-4 font-semibold">Trạng thái gia đình</th>
                    <th className="py-3 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef2f6]">
                  {visibleCompletedSessions.map((session) => {
                    const awaitingTutorAttendance =
                      session.trangThaiBuoi === TrangThaiBuoiHoc.CHO_XAC_NHAN;
                    const status =
                      session.trangThaiXacNhan ??
                      TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN;
                    return (
                      <tr key={session.id} className="hover:bg-[#f8fafc]/70">
                        <td className="py-3.5 pr-4 align-top">
                          <p className="font-semibold text-[#172b4d]">
                            Buổi {session.soBuoi} · {session.lopMa} · {session.ngayText}
                          </p>
                          <p className="mt-0.5 text-[#52677d]">
                            {session.gioBatDau}–{session.gioKetThuc} · {session.giaSuTen}
                          </p>
                        </td>
                        <td className="max-w-[380px] py-3.5 pr-4 align-top text-[#33465c]">
                          <p className="line-clamp-2">
                            {session.noiDungDaDay ||
                              (session.trangThaiBuoi === TrangThaiBuoiHoc.DA_DIEN_RA
                                ? "Mở xem xác nhận để đọc chi tiết báo cáo buổi học"
                                : "Chưa có nội dung báo cáo")}
                          </p>
                          {session.noiDungPhanDoi && (
                            <p className="mt-1 rounded bg-[#fdeeee] px-2 py-1 text-[11px] text-[#9f2424]">
                              Phản hồi đã gửi: “{session.noiDungPhanDoi}”
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 pr-4 align-top">
                          {awaitingTutorAttendance ? (
                            <StatusBadge tone="neutral" label="Chờ gia sư điểm danh" />
                          ) : (
                            <StatusBadge
                              tone={getConfirmStatusTone(status)}
                              label={TRANG_THAI_XAC_NHAN_LABEL[status]}
                            />
                          )}
                        </td>
                        <td className="py-3.5 align-top">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {awaitingTutorAttendance ? (
                              <span className="text-xs text-[#52677d]">
                                Chờ gia sư điểm danh
                              </span>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant={
                                    status === TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN
                                      ? "default"
                                      : "secondary"
                                  }
                                  onClick={() => openConfirmModal(session, "d01")}
                                >
                                  {status === TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN
                                    ? "Xác nhận buổi học"
                                    : "Xem xác nhận"}
                                </Button>
                                {status === TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => openConfirmModal(session, "d02")}
                                  >
                                    Phản hồi sai sót
                                  </Button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: Các buổi đã báo nghỉ */}
      {activeTab === "leaves" && (
        <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
          <h2 className="text-base font-bold text-[#10213a]">
            Các buổi đã báo nghỉ ({leaveCount})
          </h2>

          {isMockingEnabled ? (
            mockFamilyLeaves.length === 0 ? (
              <div className="rounded-[8px] bg-[#f8fafc] px-4 py-8 text-center text-xs text-[#52677d]">
                Chưa có báo nghỉ nào phù hợp với bộ lọc hiện tại.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {mockFamilyLeaves.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-1.5 rounded-[10px] border border-[#dce4eb] bg-[#fbfdfe] p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#172b4d]">
                        {item.ngayHocText} · {item.khungGioText} ({item.lopMa} ·{" "}
                        {item.monLop})
                      </p>
                      <StatusBadge
                        tone={
                          item.phanLoaiNghi === "NGHI_CO_PHEP" ? "info" : "warning"
                        }
                        label={
                          item.phanLoaiNghi === "NGHI_CO_PHEP"
                            ? `Có phép (${formatGioBaoTruoc(item.soGioBaoTruoc)}) · 0 ₫`
                            : `Dưới 12 giờ (${formatGioBaoTruoc(item.soGioBaoTruoc)}) · 50% (${vnd(item.hocPhiDuKien)})`
                        }
                      />
                    </div>
                    <p className="text-[#33465c]">
                      <span className="text-[#52677d]">Lý do nghỉ:</span> {item.lyDoNghi}
                    </p>
                    <p className="text-[11px] text-[#52677d]">
                      Gửi lúc {item.thoiDiemGuiText}
                    </p>
                  </div>
                ))}
              </div>
            )
          ) : apiReportedLeaves.length === 0 ? (
            <div className="rounded-[8px] bg-[#f8fafc] px-4 py-8 text-center text-xs text-[#52677d]">
              Chưa có buổi học nào được báo nghỉ phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {apiReportedLeaves.map((item) => {
                const isExcused =
                  item.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_CO_PHEP;
                const isTutorLeave = item.benNghi === BenNghi.GIA_SU;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-1.5 rounded-[10px] border border-[#dce4eb] bg-[#fbfdfe] p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#172b4d]">
                        {item.ngayText} · {item.gioBatDau}–{item.gioKetThuc} ({item.lopMa}{" "}
                        · {item.monLop})
                      </p>
                      <StatusBadge
                        tone={isExcused || isTutorLeave ? "info" : "warning"}
                        label={
                          isTutorLeave
                            ? "Gia sư nghỉ · Không tính phí (0 ₫)"
                            : isExcused
                              ? "Nghỉ có phép · Không tính phí (0 ₫)"
                              : "Nghỉ không phép · Tính 50% học phí"
                        }
                      />
                    </div>
                    <p className="text-[#52677d]">Gia sư: {item.giaSuTen}</p>
                    {item.lyDoNghi && (
                      <p className="text-[#33465c]">
                        <span className="text-[#52677d]">Lý do nghỉ:</span>{" "}
                        {item.lyDoNghi}
                      </p>
                    )}
                    {item.thoiDiemBaoNghiText && (
                      <p className="text-[11px] text-[#52677d]">
                        Báo lúc {item.thoiDiemBaoNghiText}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Modal Báo nghỉ B01 (hiển thị trước học phí dự kiến 0 ₫ hoặc 50%) */}
      {leaveTarget && leavePreview && (
        <Modal
          title={`Báo nghỉ buổi học · ${leaveTarget.lopMa}`}
          onClose={() => setLeaveTarget(null)}
        >
          <form onSubmit={handleConfirmFamilyLeave} className="flex flex-col gap-4">
            <div className="space-y-0.5 text-xs text-[#52677d]">
              <p className="font-semibold text-[#172b4d]">
                {leaveTarget.lopMa} · {leaveTarget.monLop} · {leaveTarget.giaSuTen}
              </p>
              <p>
                Buổi học: {leaveTarget.ngayText} · {leaveTarget.gioBatDau}–
                {leaveTarget.gioKetThuc} (Báo trước {formatGioBaoTruoc(leaveHours)})
              </p>
            </div>

            {leaveApiError && (
              <Notice tone="error" title="Không thể gửi báo nghỉ">
                {leaveApiError}
              </Notice>
            )}

            {leavePreview.phanLoai === "NGHI_KHONG_PHEP" ? (
              <div className="flex items-start gap-2.5 rounded-[8px] border border-[#b2730d]/30 bg-[#fff7de] px-3.5 py-3 text-xs leading-5 text-[#7a440a]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    Báo dưới {NGUONG_BAO_NGHI_GIA_DINH_GIO} giờ · Học phí dự kiến:{" "}
                    {leaveTarget.donGiaHocPhi > 0
                      ? `${vnd(leavePreview.hocPhiDuKien)} (50% đơn giá)`
                      : "50% đơn giá buổi học"}
                  </p>
                  <p>
                    {leaveTarget.donGiaHocPhi > 0
                      ? `Đơn giá buổi học ${vnd(leaveTarget.donGiaHocPhi)}. `
                      : ""}
                    Theo quy định báo dưới 12 giờ tính 50% học phí buổi này.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-[8px] bg-[#dff3f6] px-3.5 py-3 text-xs leading-5 text-[#116f7c]">
                <p className="font-semibold">
                  Báo trước từ {NGUONG_BAO_NGHI_GIA_DINH_GIO} giờ trở lên · Học phí dự
                  kiến: 0 ₫ (Nghỉ có phép)
                </p>
                <p>
                  Buổi học được ghi nhận nghỉ có phép và không tính học phí. Trung tâm sẽ
                  thông báo ngay cho gia sư {leaveTarget.giaSuTen}.
                </p>
              </div>
            )}

            <TextareaField
              variant="dialog"
              label="Lý do báo nghỉ *"
              rows={3}
              placeholder="Ví dụ: Cháu bị sốt cần nghỉ ngơi hoặc gia đình có lịch bận đột xuất..."
              value={lyDoNghi}
              error={lyDoError}
              onChange={(e) => {
                setLyDoNghi(e.target.value);
                if (lyDoError) setLyDoError("");
              }}
            />

            <div className="flex justify-end gap-2.5 pt-1">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setLeaveTarget(null)}
              >
                Hủy
              </Button>
              <Button type="submit" isLoading={reportLeaveMutation.isPending}>
                Xác nhận báo nghỉ
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Hộp thoại D01 · Xác nhận buổi đã học & D02 · Thông tin buổi học chưa đúng */}
      {dialogState && activeDialogSession && (
        <FamilySessionConfirmModal
          key={`${activeDialogSession.id}-${dialogState.mode}`}
          session={activeDialogSession}
          mode={dialogState.mode}
          phuHuynhTen={phuHuynhTen}
          onSwitchMode={(nextMode) =>
            setDialogState({
              session: activeDialogSession,
              sessionId: activeDialogSession.id,
              mode: nextMode,
            })
          }
          onClose={() => setDialogState(null)}
          onCompleted={(msg) => setToastMsg(msg)}
        />
      )}
    </div>
  );
}
