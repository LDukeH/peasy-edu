"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  Clock,
  Info,
  MessageSquarePlus,
  Phone,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import {
  TableFilterBar,
  type TableFilterTab,
} from "@/components/common/table-filter-bar";
import { TablePagination } from "@/components/common/table-pagination";
import { EmptyState } from "@/components/common/empty-state";
import { StatusBadge, type StatusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import {
  ASSIGNEE_OPTIONS,
  COMPLAINT_STATUS_LABEL,
  MOCK_COMPLAINT_TICKETS,
  SEVERITY_LABEL,
  SLA_LABEL,
  type ComplaintSeverity,
  type ComplaintSlaState,
  type ComplaintStatus,
  type ComplaintTicket,
} from "@/lib/khieu-nai/mock-data";
import { cn } from "@/lib/utils";

type StatusTab = "ALL" | ComplaintStatus;

const STATUS_TABS: Array<{ key: StatusTab; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "MOI", label: "Mới tiếp nhận" },
  { key: "DANG_XU_LY", label: "Đang xử lý" },
  { key: "DA_GIAI_QUYET", label: "Đã giải quyết" },
];

const SEVERITY_TONE: Record<ComplaintSeverity, StatusTone> = {
  CAO: "danger",
  VUA: "warning",
  THAP: "neutral",
};

const STATUS_TONE: Record<ComplaintStatus, StatusTone> = {
  MOI: "info",
  DANG_XU_LY: "warning",
  DA_GIAI_QUYET: "success",
};

const SLA_ROW_STYLES: Record<ComplaintSlaState, string> = {
  QUA_HAN: "border-l-4 border-l-[#c93b3b] bg-[#fdeeee]/55 hover:bg-[#fdeeee]/85",
  SAP_QUA_HAN: "border-l-4 border-l-[#b2730d] bg-[#fff7de]/65 hover:bg-[#fff7de]/90",
  DUNG_HAN: "border-l-4 border-l-transparent bg-white hover:bg-[#f5f8fa]",
  HOAN_TAT: "border-l-4 border-l-[#166534]/50 bg-white hover:bg-[#f5f8fa]",
};

const SLA_TEXT_STYLES: Record<ComplaintSlaState, string> = {
  QUA_HAN: "text-[#9f2424] font-semibold",
  SAP_QUA_HAN: "text-[#7a440a] font-semibold",
  DUNG_HAN: "text-[#33465c] font-medium",
  HOAN_TAT: "text-[#166534] font-medium",
};

export function XuLyKhieuNaiView() {
  const [tickets, setTickets] = useState<ComplaintTicket[]>(
    MOCK_COMPLAINT_TICKETS,
  );
  const [selectedId, setSelectedId] = useState<string>(
    MOCK_COMPLAINT_TICKETS[0]?.id ?? "",
  );
  const [activeTab, setActiveTab] = useState<StatusTab>("ALL");
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState<"" | ComplaintSeverity>(
    "",
  );
  const [slaFilter, setSlaFilter] = useState<"" | ComplaintSlaState>("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [noteInput, setNoteInput] = useState("");

  const filtered = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (activeTab !== "ALL" && t.trangThai !== activeTab) return false;
      if (severityFilter && t.mucDo !== severityFilter) return false;
      if (slaFilter && t.slaTrangThai !== slaFilter) return false;
      if (!kw) return true;
      return [
        t.ma,
        t.tieuDe,
        t.nguoiGui,
        t.lopMa ?? "",
        t.giaSuTen ?? "",
        t.danhMuc,
      ].some((v) => v.toLowerCase().includes(kw));
    });
  }, [tickets, activeTab, severityFilter, slaFilter, search]);

  const pagedTickets = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const selectedTicket = useMemo(() => {
    return (
      tickets.find((t) => t.id === selectedId) ??
      filtered[0] ??
      tickets[0] ??
      null
    );
  }, [tickets, selectedId, filtered]);

  const counts = useMemo(
    () => ({
      ALL: tickets.length,
      MOI: tickets.filter((t) => t.trangThai === "MOI").length,
      DANG_XU_LY: tickets.filter((t) => t.trangThai === "DANG_XU_LY").length,
      DA_GIAI_QUYET: tickets.filter((t) => t.trangThai === "DA_GIAI_QUYET")
        .length,
      SLA_ALERT: tickets.filter(
        (t) =>
          t.trangThai !== "DA_GIAI_QUYET" &&
          (t.slaTrangThai === "QUA_HAN" || t.slaTrangThai === "SAP_QUA_HAN"),
      ).length,
    }),
    [tickets],
  );

  const tabItems: TableFilterTab[] = STATUS_TABS.map((t) => ({
    value: t.key,
    label: t.label,
    count: counts[t.key],
  }));

  const activeFilterCount = (severityFilter ? 1 : 0) + (slaFilter ? 1 : 0);
  const hasFilters =
    activeFilterCount > 0 || search.trim().length > 0 || activeTab !== "ALL";

  const handleResetFilters = () => {
    setActiveTab("ALL");
    setSeverityFilter("");
    setSlaFilter("");
    setSearch("");
    setPage(1);
  };

  const handleUpdateAssignee = (ticketId: string, nextAssignee: string) => {
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== ticketId) return t;
        return {
          ...t,
          nguoiPhuTrach: nextAssignee,
          timeline: [
            ...t.timeline,
            {
              id: `tl-${t.timeline.length + 1}`,
              thoiGian: "Vừa xong (mô phỏng)",
              nguoiThucHien: "Quản trị viên",
              hanhDong: `Chuyển phụ trách cho ${nextAssignee}`,
            },
          ],
        };
      }),
    );
  };

  const handleUpdateStatus = (ticketId: string, nextStatus: ComplaintStatus) => {
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== ticketId) return t;
        return {
          ...t,
          trangThai: nextStatus,
          slaTrangThai:
            nextStatus === "DA_GIAI_QUYET" ? "HOAN_TAT" : t.slaTrangThai,
          slaCountdown:
            nextStatus === "DA_GIAI_QUYET" ? "Đã hoàn tất" : t.slaCountdown,
          timeline: [
            ...t.timeline,
            {
              id: `tl-${t.timeline.length + 1}`,
              thoiGian: "Vừa xong (mô phỏng)",
              nguoiThucHien: "Quản trị viên",
              hanhDong: `Chuyển trạng thái sang ${COMPLAINT_STATUS_LABEL[nextStatus]}`,
            },
          ],
        };
      }),
    );
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    const text = noteInput.trim();
    if (!text || !selectedTicket) return;
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== selectedTicket.id) return t;
        return {
          ...t,
          trangThai: t.trangThai === "MOI" ? "DANG_XU_LY" : t.trangThai,
          timeline: [
            ...t.timeline,
            {
              id: `tl-${t.timeline.length + 1}`,
              thoiGian: "Vừa xong (mô phỏng)",
              nguoiThucHien: t.nguoiPhuTrach,
              hanhDong: "Cập nhật ghi chú xử lý",
              ghiChu: text,
            },
          ],
        };
      }),
    );
    setNoteInput("");
  };

  const renderFilterSelects = (mobile = false) => (
    <>
      <label
        className={cn("relative inline-flex items-center", mobile && "w-full")}
      >
        <span className="sr-only">Lọc theo mức độ</span>
        <select
          aria-label="Lọc theo mức độ"
          value={severityFilter}
          onChange={(e) => {
            setSeverityFilter(e.target.value as "" | ComplaintSeverity);
            setPage(1);
          }}
          className={cn(
            "h-10 cursor-pointer appearance-none rounded-[8px] border border-[#bac7d6] bg-white pl-3 pr-8 text-sm font-medium text-[#172b4d] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20",
            mobile ? "w-full" : "min-w-[152px]",
          )}
        >
          <option value="">Tất cả mức độ</option>
          <option value="CAO">Mức độ: Cao</option>
          <option value="VUA">Mức độ: Vừa</option>
          <option value="THAP">Mức độ: Thấp</option>
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#52677d]"
          aria-hidden="true"
        />
      </label>

      <label
        className={cn("relative inline-flex items-center", mobile && "w-full")}
      >
        <span className="sr-only">Lọc theo SLA</span>
        <select
          aria-label="Lọc theo SLA"
          value={slaFilter}
          onChange={(e) => {
            setSlaFilter(e.target.value as "" | ComplaintSlaState);
            setPage(1);
          }}
          className={cn(
            "h-10 cursor-pointer appearance-none rounded-[8px] border border-[#bac7d6] bg-white pl-3 pr-8 text-sm font-medium text-[#172b4d] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20",
            mobile ? "w-full" : "min-w-[164px]",
          )}
        >
          <option value="">Tất cả SLA</option>
          <option value="QUA_HAN">Quá hạn SLA</option>
          <option value="SAP_QUA_HAN">Sắp quá hạn (&lt;4h)</option>
          <option value="DUNG_HAN">Trong hạn SLA</option>
          <option value="HOAN_TAT">Đạt SLA</option>
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#52677d]"
          aria-hidden="true"
        />
      </label>
    </>
  );

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-6">
      <PageHeader
        title="Khiếu nại & hỗ trợ"
        badge={
          <StatusBadge
            tone="info"
            showDot={false}
            label="Dữ liệu mô phỏng — chờ nối API"
          />
        }
      />

      {/* Mock adapter notice */}
      <div className="flex items-start gap-2.5 rounded-[12px] border border-[#0891b2]/25 bg-[#eaf7fa] px-4 py-3 text-xs leading-[18px] text-[#155e75]">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          <strong>Dữ liệu mô phỏng — chờ nối API:</strong> Màn hình đang chạy
          trên bộ chuyển đổi dữ liệu mẫu (mock adapter). Mọi thao tác phân công,
          cập nhật trạng thái và ghi chú chỉ lưu tạm trong phiên hiện tại.
        </p>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="space-y-1 rounded-[12px] border border-[#dce4eb] bg-white p-5">
          <p className="text-[13px] font-medium text-[#52677d]">
            Mới tiếp nhận
          </p>
          <p className="font-display text-2xl font-bold leading-8 tabular-nums text-[#172b4d]">
            {counts.MOI}
          </p>
          <p className="text-xs text-[#52677d]">Chờ điều phối phản hồi đầu</p>
        </div>

        <div className="space-y-1 rounded-[12px] border border-[#dce4eb] bg-white p-5">
          <p className="text-[13px] font-medium text-[#52677d]">Đang xử lý</p>
          <p className="font-display text-2xl font-bold leading-8 tabular-nums text-[#172b4d]">
            {counts.DANG_XU_LY}
          </p>
          <p className="text-xs text-[#52677d]">Đang đối chiếu với các bên</p>
        </div>

        <div className="space-y-1 rounded-[12px] border border-[#dce4eb] bg-white p-5">
          <p className="text-[13px] font-medium text-[#52677d]">
            Cảnh báo / Quá hạn SLA
          </p>
          <p
            className={cn(
              "font-display text-2xl font-bold leading-8 tabular-nums",
              counts.SLA_ALERT > 0 ? "text-[#9f2424]" : "text-[#172b4d]",
            )}
          >
            {counts.SLA_ALERT}
          </p>
          <p className="text-xs text-[#9f2424]">Cần ưu tiên xử lý ngay</p>
        </div>

        <div className="space-y-1 rounded-[12px] border border-[#dce4eb] bg-white p-5">
          <p className="text-[13px] font-medium text-[#52677d]">
            Đã giải quyết
          </p>
          <p className="font-display text-2xl font-bold leading-8 tabular-nums text-[#166534]">
            {counts.DA_GIAI_QUYET}
          </p>
          <p className="text-xs text-[#52677d]">Đóng hồ sơ trong kỳ</p>
        </div>
      </div>

      {/* Filter Bar */}
      <TableFilterBar
        tabs={tabItems}
        activeTab={activeTab}
        onTabChange={(next) => {
          setActiveTab(next as StatusTab);
          setPage(1);
        }}
        searchValue={search}
        onSearchChange={(next) => {
          setSearch(next);
          setPage(1);
        }}
        searchPlaceholder="Tìm mã ticket, tiêu đề, người gửi, mã lớp..."
        searchAriaLabel="Tìm kiếm khiếu nại"
        filters={renderFilterSelects(false)}
        mobileFilters={renderFilterSelects(true)}
        mobileDrawerTitle="Lọc khiếu nại & SLA"
        activeFilterCount={activeFilterCount}
        onResetFilters={handleResetFilters}
      />

      {/* Master-Detail: 2-tier Queue (Left) + Detail & Timeline Panel (Right) */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1.35fr_1fr]">
        {/* Left: Hàng đợi 2 tầng không vỡ cột */}
        <div className="overflow-hidden rounded-[12px] border border-[#dce4eb] bg-white">
          <div className="flex items-center justify-between border-b border-[#dce4eb] bg-[#f1f5f9] px-4 py-3">
            <h2 className="text-[13px] font-semibold text-[#52677d]">
              Hàng đợi khiếu nại ({filtered.length})
            </h2>
            <span className="text-xs text-[#52677d]">
              Viền đỏ: quá hạn · Viền cam: sắp quá hạn SLA
            </span>
          </div>

          {pagedTickets.length === 0 ? (
            <div className="p-4">
              <EmptyState
                variant={hasFilters ? "no-filter-match" : "default"}
                title="Không có khiếu nại nào khớp bộ lọc"
                onResetFilters={hasFilters ? handleResetFilters : undefined}
              />
            </div>
          ) : (
            <ul role="list" className="divide-y divide-[#e3e8f0]">
              {pagedTickets.map((ticket) => {
                const isSelected = selectedTicket?.id === ticket.id;
                return (
                  <li key={ticket.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(ticket.id)}
                      className={cn(
                        "flex w-full cursor-pointer flex-col gap-2 px-4 py-3.5 text-left transition-colors",
                        SLA_ROW_STYLES[ticket.slaTrangThai],
                        isSelected && "ring-2 ring-inset ring-[#116f7c]/50",
                      )}
                    >
                      {/* Tier 1: Mã + Tiêu đề + Mức độ + Trạng thái */}
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-[#116f7c]">
                              {ticket.ma}
                            </span>
                            <span className="rounded bg-[#eaf0f5] px-1.5 py-0.5 text-[11px] font-medium text-[#33465c]">
                              {ticket.danhMuc}
                            </span>
                            <StatusBadge
                              tone={SEVERITY_TONE[ticket.mucDo]}
                              showDot={false}
                              label={`Mức độ: ${SEVERITY_LABEL[ticket.mucDo]}`}
                              className="h-5 px-2 text-[11px]"
                            />
                          </div>
                          <p className="mt-1 text-sm font-semibold leading-5 text-[#172b4d]">
                            {ticket.tieuDe}
                          </p>
                        </div>

                        <StatusBadge
                          tone={STATUS_TONE[ticket.trangThai]}
                          label={COMPLAINT_STATUS_LABEL[ticket.trangThai]}
                        />
                      </div>

                      {/* Tier 2: Meta + SLA Countdown */}
                      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-[#52677d]">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span>
                            <strong className="font-medium text-[#33465c]">
                              {ticket.nguoiGui}
                            </strong>{" "}
                            ({ticket.vaiTroNguoiGui})
                          </span>
                          {ticket.lopMa && (
                            <span className="font-mono text-[#116f7c]">
                              {ticket.lopMa}
                            </span>
                          )}
                          <span>Phụ trách: {ticket.nguoiPhuTrach}</span>
                        </div>

                        <span
                          className={cn(
                            "inline-flex items-center gap-1 whitespace-nowrap tabular-nums",
                            SLA_TEXT_STYLES[ticket.slaTrangThai],
                          )}
                        >
                          {ticket.slaTrangThai === "QUA_HAN" ? (
                            <ShieldAlert
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          ) : ticket.slaTrangThai === "SAP_QUA_HAN" ? (
                            <AlertTriangle
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <Clock
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>{ticket.slaCountdown}</span>
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <TablePagination
            page={page}
            pageSize={pageSize}
            total={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={(next) => {
              setPageSize(next);
              setPage(1);
            }}
            unitLabel="khiếu nại"
          />
        </div>

        {/* Right: Panel chi tiết & timeline */}
        <aside className="rounded-[12px] border border-[#dce4eb] bg-white p-5">
          {!selectedTicket ? (
            <p className="py-10 text-center text-sm text-[#52677d]">
              Chọn một khiếu nại bên trái để xem chi tiết và tiến trình xử lý.
            </p>
          ) : (
            <div className="flex flex-col gap-5">
              {/* Header */}
              <div className="space-y-2 border-b border-[#e3e8f0] pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold text-[#116f7c]">
                    {selectedTicket.ma}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge
                      tone={SEVERITY_TONE[selectedTicket.mucDo]}
                      showDot={false}
                      label={SEVERITY_LABEL[selectedTicket.mucDo]}
                    />
                    <StatusBadge
                      tone={STATUS_TONE[selectedTicket.trangThai]}
                      label={COMPLAINT_STATUS_LABEL[selectedTicket.trangThai]}
                    />
                  </div>
                </div>
                <h2 className="font-display text-base font-bold leading-6 text-[#172b4d]">
                  {selectedTicket.tieuDe}
                </h2>
                <div
                  className={cn(
                    "flex items-center justify-between rounded-[8px] px-3 py-2 text-xs",
                    selectedTicket.slaTrangThai === "QUA_HAN" &&
                      "bg-[#fdeeee] text-[#9f2424]",
                    selectedTicket.slaTrangThai === "SAP_QUA_HAN" &&
                      "bg-[#fff7de] text-[#7a440a]",
                    selectedTicket.slaTrangThai === "DUNG_HAN" &&
                      "bg-[#f5f8fa] text-[#33465c]",
                    selectedTicket.slaTrangThai === "HOAN_TAT" &&
                      "bg-[#ecfdf3] text-[#166534]",
                  )}
                >
                  <span className="font-semibold">
                    {SLA_LABEL[selectedTicket.slaTrangThai]} ·{" "}
                    {selectedTicket.slaCountdown}
                  </span>
                  <span className="tabular-nums">
                    Hạn: {selectedTicket.hanSla}
                  </span>
                </div>
              </div>

              {/* Meta grid */}
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-[#52677d]">Người gửi</dt>
                  <dd className="mt-0.5 font-semibold text-[#172b4d]">
                    {selectedTicket.nguoiGui} ({selectedTicket.vaiTroNguoiGui})
                  </dd>
                </div>
                <div>
                  <dt className="text-[#52677d]">Liên hệ</dt>
                  <dd className="mt-0.5 inline-flex items-center gap-1 font-mono font-medium text-[#172b4d]">
                    <Phone className="h-3 w-3 text-[#52677d]" aria-hidden="true" />
                    {selectedTicket.soDienThoai}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#52677d]">Lớp học liên quan</dt>
                  <dd className="mt-0.5 font-semibold text-[#172b4d]">
                    {selectedTicket.lopMa ? (
                      <>
                        <span className="font-mono text-[#116f7c]">
                          {selectedTicket.lopMa}
                        </span>
                        {selectedTicket.monHoc ? ` · ${selectedTicket.monHoc}` : ""}
                      </>
                    ) : (
                      "—"
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#52677d]">Gia sư liên quan</dt>
                  <dd className="mt-0.5 font-semibold text-[#172b4d]">
                    {selectedTicket.giaSuTen ?? "—"}
                  </dd>
                </div>
              </dl>

              {/* Nội dung */}
              <div className="space-y-1.5 rounded-[10px] border border-[#e3e8f0] bg-[#f8fafc] p-3.5">
                <p className="text-xs font-semibold text-[#52677d]">
                  Nội dung phản ánh
                </p>
                <p className="text-sm leading-[22px] text-[#172b4d]">
                  {selectedTicket.noiDung}
                </p>
              </div>

              {/* Điều phối xử lý */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#52677d]">
                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Người phụ trách
                  </span>
                  <select
                    value={selectedTicket.nguoiPhuTrach}
                    onChange={(e) =>
                      handleUpdateAssignee(selectedTicket.id, e.target.value)
                    }
                    className="h-9 rounded-[8px] border border-[#bac7d6] bg-white px-2.5 text-xs font-medium text-[#172b4d] focus:border-[#116f7c] focus:outline-none"
                  >
                    {ASSIGNEE_OPTIONS.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-semibold text-[#52677d]">
                    Trạng thái xử lý
                  </span>
                  <select
                    value={selectedTicket.trangThai}
                    onChange={(e) =>
                      handleUpdateStatus(
                        selectedTicket.id,
                        e.target.value as ComplaintStatus,
                      )
                    }
                    className="h-9 rounded-[8px] border border-[#bac7d6] bg-white px-2.5 text-xs font-medium text-[#172b4d] focus:border-[#116f7c] focus:outline-none"
                  >
                    <option value="MOI">Mới tiếp nhận</option>
                    <option value="DANG_XU_LY">Đang xử lý</option>
                    <option value="DA_GIAI_QUYET">Đã giải quyết</option>
                  </select>
                </label>
              </div>

              {/* Timeline */}
              <div className="space-y-2.5 border-t border-[#e3e8f0] pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#52677d]">
                  Lịch sử xử lý ({selectedTicket.timeline.length})
                </h3>
                <ol className="space-y-3 border-l-2 border-[#dce4eb] pl-3.5">
                  {selectedTicket.timeline.map((step) => (
                    <li key={step.id} className="relative text-xs">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[19px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#116f7c]"
                      />
                      <p className="font-semibold text-[#172b4d]">
                        {step.hanhDong}
                      </p>
                      <p className="text-[#52677d]">
                        {step.nguoiThucHien} · {step.thoiGian}
                      </p>
                      {step.ghiChu && (
                        <p className="mt-1 rounded bg-[#f5f8fa] px-2.5 py-1.5 text-[#33465c]">
                          {step.ghiChu}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              </div>

              {/* Quick note form */}
              <form
                onSubmit={handleAddNote}
                className="space-y-2 border-t border-[#e3e8f0] pt-4"
              >
                <label
                  htmlFor="complaint-note"
                  className="text-xs font-semibold text-[#52677d]"
                >
                  Thêm ghi chú xử lý
                </label>
                <textarea
                  id="complaint-note"
                  rows={2}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Nhập kết quả trao đổi với phụ huynh hoặc gia sư..."
                  className="w-full rounded-[8px] border border-[#bac7d6] p-2.5 text-xs text-[#172b4d] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20"
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!noteInput.trim()}
                  >
                    <MessageSquarePlus
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                    Lưu ghi chú
                  </Button>
                </div>
              </form>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
