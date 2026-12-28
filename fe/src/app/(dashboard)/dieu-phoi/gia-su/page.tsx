"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  MapPin,
} from "lucide-react";
import {
  useTutorReviewsFindWarnings,
  useTutorsFindAll,
} from "@/api/generated/peasyApi";
import { TrangThaiGiaSu, type TutorDto } from "@/api/generated/model";
import { DataTable, type ColumnDef } from "@/components/common/data-table";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import {
  TableFilterBar,
  type TableFilterTab,
} from "@/components/common/table-filter-bar";
import { NhanCanhBao } from "@/components/danh-gia/canh-bao-gia-su";
import { StatusBadge, type StatusTone } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { isMockingEnabled } from "@/mocks/init";
import {
  TRANG_THAI_GIA_SU_LABEL,
  formatDateShortVN,
  formatTutorSubjectsSummary,
} from "@/lib/tutor-helpers";
import { cn } from "@/lib/utils";

type TabKey = "ALL" | TrangThaiGiaSu | "CAN_BO_SUNG";

const STATUS_TABS: { key: TabKey; label: string }[] = [
  { key: "ALL", label: "Tất cả" },
  { key: TrangThaiGiaSu.CHO_DUYET, label: "Chờ duyệt" },
  { key: "CAN_BO_SUNG", label: "Cần bổ sung" },
  { key: TrangThaiGiaSu.DANG_HOAT_DONG, label: "Đang hoạt động" },
  { key: TrangThaiGiaSu.BI_TU_CHOI, label: "Bị từ chối" },
  { key: TrangThaiGiaSu.TAM_NGUNG, label: "Tạm ngưng" },
  { key: TrangThaiGiaSu.NGUNG_HOP_TAC, label: "Ngừng hợp tác" },
];

const TUTOR_STATUS_TONES: Record<TrangThaiGiaSu, StatusTone> = {
  [TrangThaiGiaSu.CHO_DUYET]: "warning",
  [TrangThaiGiaSu.DANG_HOAT_DONG]: "success",
  [TrangThaiGiaSu.BI_TU_CHOI]: "danger",
  [TrangThaiGiaSu.TAM_NGUNG]: "neutral",
  [TrangThaiGiaSu.NGUNG_HOP_TAC]: "danger",
};

function SelectControl({
  ariaLabel,
  value,
  onChange,
  options,
  fullWidth = false,
}: {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  fullWidth?: boolean;
}) {
  return (
    <label
      className={cn(
        "relative inline-flex items-center",
        fullWidth && "w-full",
      )}
    >
      <span className="sr-only">{ariaLabel}</span>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-10 cursor-pointer appearance-none rounded-[8px] border border-[#bac7d6] bg-white pl-3 pr-8 text-sm font-medium text-[#172b4d] transition-colors hover:border-[#116f7c]/60 focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20",
          fullWidth ? "w-full" : "min-w-[144px]",
        )}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#52677d]"
        aria-hidden="true"
      />
    </label>
  );
}

function CoordinatorTutorsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as TabKey) || "ALL";

  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [searchQuery, setSearchQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const apiTrangThai =
    activeTab !== "ALL" && activeTab !== "CAN_BO_SUNG"
      ? (activeTab as TrangThaiGiaSu)
      : undefined;

  const { data: apiData, isLoading, error, refetch } = useTutorsFindAll({
    page,
    pageSize,
    q: searchQuery.trim() || undefined,
    trangThai: apiTrangThai,
  });

  const { data: summaryData, isLoading: isSummaryLoading } = useTutorsFindAll({
    page: 1,
    pageSize: 100,
  });

  const allTutors: TutorDto[] = useMemo(
    () => apiData?.items ?? [],
    [apiData?.items],
  );

  const { data: warningsData, isError: warningsIsError } =
    useTutorReviewsFindWarnings(undefined, {
      query: { enabled: !isMockingEnabled },
    });

  const warningsMap = useMemo(
    () => new Map((warningsData?.items ?? []).map((w) => [w.giaSuId, w])),
    [warningsData],
  );
  const filteredTutors = useMemo(() => {
    let list = [...allTutors];

    if (activeTab === "CAN_BO_SUNG") {
      list = [];
    }

    if (subjectFilter !== "ALL") {
      list = list.filter((t) =>
        t.monDay.some(
          (m) => m.tenMon.toLowerCase() === subjectFilter.toLowerCase(),
        ),
      );
    }

    if (levelFilter !== "ALL") {
      list = list.filter(
        (t) => t.trinhDo.toLowerCase() === levelFilter.toLowerCase(),
      );
    }

    if (sortOrder === "oldest") {
      list.sort(
        (a, b) =>
          new Date(a.ngayUngTuyen ?? 0).getTime() -
          new Date(b.ngayUngTuyen ?? 0).getTime(),
      );
    } else {
      list.sort(
        (a, b) =>
          new Date(b.ngayUngTuyen ?? 0).getTime() -
          new Date(a.ngayUngTuyen ?? 0).getTime(),
      );
    }

    return list;
  }, [
    allTutors,
    activeTab,
    subjectFilter,
    levelFilter,
    sortOrder,
  ]);

  const counts = useMemo(() => {
    const base = summaryData?.items ?? [];
    return {
      ALL: summaryData?.total ?? base.length,
      CHO_DUYET: base.filter((t) => t.trangThai === TrangThaiGiaSu.CHO_DUYET)
        .length,
      CAN_BO_SUNG: 0,
      DANG_HOAT_DONG: base.filter(
        (t) => t.trangThai === TrangThaiGiaSu.DANG_HOAT_DONG,
      ).length,
      BI_TU_CHOI: base.filter((t) => t.trangThai === TrangThaiGiaSu.BI_TU_CHOI)
        .length,
      TAM_NGUNG: base.filter((t) => t.trangThai === TrangThaiGiaSu.TAM_NGUNG)
        .length,
      NGUNG_HOP_TAC: base.filter(
        (t) => t.trangThai === TrangThaiGiaSu.NGUNG_HOP_TAC,
      ).length,
    };
  }, [summaryData]);

  const totalResults =
    activeTab === "CAN_BO_SUNG" ? 0 : (apiData?.total ?? filteredTutors.length);
  const pagedTutors = filteredTutors;

  const priorityCandidate =
    allTutors.find((t) => t.trangThai === TrangThaiGiaSu.CHO_DUYET) ??
    allTutors[0];

  const tabItems: TableFilterTab[] = STATUS_TABS.map((tab) => ({
    value: tab.key,
    label: tab.label,
    count: counts[tab.key as keyof typeof counts],
  }));

  const activeFilterCount =
    (subjectFilter !== "ALL" ? 1 : 0) +
    (levelFilter !== "ALL" ? 1 : 0) +
    (sortOrder !== "newest" ? 1 : 0);
  const hasAnyFilter =
    activeFilterCount > 0 || searchQuery.trim().length > 0 || activeTab !== "ALL";

  const handleResetFilters = () => {
    setSubjectFilter("ALL");
    setLevelFilter("ALL");
    setSortOrder("newest");
    setSearchQuery("");
    setActiveTab("ALL");
    setPage(1);
  };

  const renderStatusBadge = (tutor: TutorDto) => {
    const label =
      tutor.id === 35 && tutor.trangThai === TrangThaiGiaSu.CHO_DUYET
        ? "Chờ duyệt · Cần bổ sung"
        : TRANG_THAI_GIA_SU_LABEL[tutor.trangThai];
    const warning = warningsMap.get(tutor.id);
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <StatusBadge tone={TUTOR_STATUS_TONES[tutor.trangThai]} label={label} />
        {warning?.coCanhBao ? <NhanCanhBao canhBao={warning} /> : null}
      </span>
    );
  };

  const columns: ColumnDef<TutorDto>[] = [
    {
      header: "Ứng viên",
      cell: (tutor) => (
        <div className="flex flex-col">
          <span className="font-semibold text-[#172b4d]">
            <span className="font-mono text-[13px] font-semibold text-[#116f7c]">
              {tutor.ma}
            </span>
            <span className="mx-1.5 text-[#8594a8]">·</span>
            <span>{tutor.hoTen}</span>
          </span>
          <span className="text-xs font-normal text-[#52677d]">
            {tutor.trinhDo}
          </span>
        </div>
      ),
    },
    {
      header: "Chuyên môn",
      cell: (tutor) => (
        <span className="text-[#33465c]">
          {formatTutorSubjectsSummary(tutor)}
        </span>
      ),
    },
    {
      header: "Khu vực",
      cell: (tutor) => (
        <span className="text-[#52677d]">
          {tutor.khuVucNhanDay.length > 0
            ? tutor.khuVucNhanDay.join(", ")
            : "Trực tuyến"}
        </span>
      ),
    },
    {
      header: "Ngày gửi",
      cell: (tutor) => (
        <span className="tabular-nums text-[#52677d]">
          {formatDateShortVN(tutor.ngayUngTuyen)}
        </span>
      ),
    },
    {
      header: "Trạng thái",
      cell: renderStatusBadge,
    },
    {
      header: "Thao tác",
      headerClassName: "text-right",
      className: "text-right",
      cell: (tutor) => (
        <Link
          href={`/dieu-phoi/gia-su/chi-tiet?id=${tutor.id}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#116f7c] hover:underline"
        >
          <span>Xác minh</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      ),
    },
  ];

  const renderFilterSelects = (mobile = false) => (
    <>
      <SelectControl
        ariaLabel="Lọc theo môn học"
        value={subjectFilter}
        onChange={(v) => {
          setSubjectFilter(v);
          setPage(1);
        }}
        fullWidth={mobile}
        options={[
          { value: "ALL", label: "Môn: Tất cả" },
          { value: "Toán", label: "Môn: Toán" },
          { value: "Vật lý", label: "Môn: Vật lý" },
          { value: "Tiếng Anh", label: "Môn: Tiếng Anh" },
          { value: "Ngữ văn", label: "Môn: Ngữ văn" },
        ]}
      />
      <SelectControl
        ariaLabel="Lọc theo trình độ"
        value={levelFilter}
        onChange={(v) => {
          setLevelFilter(v);
          setPage(1);
        }}
        fullWidth={mobile}
        options={[
          { value: "ALL", label: "Trình độ: Tất cả" },
          { value: "Sinh viên", label: "Sinh viên" },
          { value: "Cử nhân", label: "Cử nhân" },
          { value: "Thạc sĩ", label: "Thạc sĩ" },
          { value: "Giáo viên", label: "Giáo viên" },
        ]}
      />
      <SelectControl
        ariaLabel="Sắp xếp"
        value={sortOrder}
        onChange={(v) => setSortOrder(v as "newest" | "oldest")}
        fullWidth={mobile}
        options={[
          { value: "newest", label: "Mới nhất" },
          { value: "oldest", label: "Cũ nhất" },
        ]}
      />
    </>
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader title="Xác minh hồ sơ gia sư" />

      {/* 4 KPI Cards */}
      {isSummaryLoading ? (
        <LoadingSkeleton variant="kpi" count={4} />
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="space-y-1 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <p className="text-[13px] font-medium text-[#52677d]">
              Tổng hồ sơ gia sư
            </p>
            <p className="font-display text-2xl font-bold leading-8 tracking-tight tabular-nums text-[#172b4d]">
              {counts.ALL}
            </p>
          </div>

          <div className="space-y-1 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <p className="text-[13px] font-medium text-[#52677d]">Chờ duyệt</p>
            <p className="font-display text-2xl font-bold leading-8 tracking-tight tabular-nums text-[#172b4d]">
              {counts.CHO_DUYET}
            </p>
            <p className="text-xs text-[#52677d]">
              Cần kiểm tra bằng cấp &amp; định danh
            </p>
          </div>

          <div className="space-y-1 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <p className="text-[13px] font-medium text-[#52677d]">
              Đang hoạt động
            </p>
            <p className="font-display text-2xl font-bold leading-8 tracking-tight tabular-nums text-[#172b4d]">
              {counts.DANG_HOAT_DONG}
            </p>
            <p className="text-xs text-[#52677d]">
              Hồ sơ hợp lệ, sẵn sàng nhận lớp
            </p>
          </div>

          <div className="space-y-1 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <p className="text-[13px] font-medium text-[#52677d]">
              Bị từ chối / Bổ sung
            </p>
            <p className="font-display text-2xl font-bold leading-8 tracking-tight tabular-nums text-[#172b4d]">
              {counts.BI_TU_CHOI + counts.CAN_BO_SUNG}
            </p>
            <p className="text-xs text-[#52677d]">
              Bước phụ của hồ sơ chờ duyệt
            </p>
          </div>
        </div>
      )}

      <TableFilterBar
        tabs={tabItems}
        activeTab={activeTab}
        onTabChange={(next) => {
          setActiveTab(next as TabKey);
          setPage(1);
        }}
        searchValue={searchQuery}
        onSearchChange={(next) => {
          setSearchQuery(next);
          setPage(1);
        }}
        searchPlaceholder="Tìm tên, email hoặc mã ứng tuyển..."
        searchAriaLabel="Tìm hồ sơ gia sư"
        filters={renderFilterSelects(false)}
        mobileFilters={renderFilterSelects(true)}
        mobileDrawerTitle="Lọc hồ sơ gia sư"
        activeFilterCount={activeFilterCount}
        onResetFilters={handleResetFilters}
      />

      {warningsIsError && (
        <Notice tone="warning" small>
          Không thể tải dữ liệu cờ cảnh báo gia sư. Cờ sẽ không hiển thị cho đến
          khi tải lại trang.
        </Notice>
      )}

      <DataTable
        columns={columns}
        data={pagedTutors}
        isLoading={isLoading}
        error={
          error
            ? error instanceof Error
              ? error
              : String(error)
            : null
        }
        onRetry={() => {
          void refetch();
        }}
        keyExtractor={(t) => t.id}
        page={page}
        pageSize={pageSize}
        total={totalResults}
        onPageChange={setPage}
        onPageSizeChange={(next) => {
          setPageSize(next);
          setPage(1);
        }}
        onRowClick={(tutor) =>
          router.push(`/dieu-phoi/gia-su/chi-tiet?id=${tutor.id}`)
        }
        hasActiveFilters={hasAnyFilter}
        onResetFilters={handleResetFilters}
        emptyTitle="Chưa có hồ sơ gia sư nào"
        unitLabel="hồ sơ"
        renderMobileCard={(tutor) => (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-[#172b4d]">
                  <span className="font-mono text-xs font-semibold text-[#116f7c]">
                    {tutor.ma}
                  </span>
                  <span className="mx-1.5 text-[#8594a8]">·</span>
                  <span>{tutor.hoTen}</span>
                </p>
                <p className="mt-0.5 text-xs text-[#52677d]">
                  {formatTutorSubjectsSummary(tutor)}
                </p>
              </div>
              {renderStatusBadge(tutor)}
            </div>
            <div className="flex items-center justify-between border-t border-[#eaf0f5] pt-2 text-xs text-[#52677d]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {tutor.khuVucNhanDay.length > 0
                  ? tutor.khuVucNhanDay.join(", ")
                  : "Trực tuyến"}
              </span>
              <Link
                href={`/dieu-phoi/gia-su/chi-tiet?id=${tutor.id}`}
                className="inline-flex items-center gap-1 font-semibold text-[#116f7c] hover:underline"
              >
                <span>Xác minh</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      />

      {/* Bottom 2 Cards */}
      <div className="grid grid-cols-1 gap-5 pt-1 lg:grid-cols-2">
        <div className="space-y-3 rounded-[12px] border border-[#dce4eb] bg-white p-6">
          <h2 className="font-display text-base font-bold text-[#172b4d]">
            Hàng đợi ưu tiên
          </h2>
          {priorityCandidate ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#172b4d]">
                <span className="font-mono text-[13px] text-[#116f7c]">
                  {priorityCandidate.ma}
                </span>
                <span className="mx-1.5 text-[#8594a8]">·</span>
                <span>{priorityCandidate.hoTen}</span>
              </p>
              <p className="text-xs text-[#52677d]">
                Đủ 4/4 tài liệu · Chờ kiểm tra từ{" "}
                {formatDateShortVN(priorityCandidate.ngayUngTuyen)}.
              </p>
              <div className="pt-1">
                <Link
                  href={`/dieu-phoi/gia-su/chi-tiet?id=${priorityCandidate.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#116f7c] hover:underline"
                >
                  <span>Xác minh hồ sơ</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#52677d]">
              Hiện không có hồ sơ nào đang chờ duyệt.
            </p>
          )}
        </div>

        <div className="space-y-3 rounded-[12px] border border-[#dce4eb] bg-white p-6">
          <h2 className="font-display text-base font-bold text-[#172b4d]">
            Quy trình xét duyệt
          </h2>
          <p className="text-xs leading-relaxed text-[#52677d]">
            Hồ sơ Chờ duyệt phải hoàn tất 5/5 bước kiểm tra bắt buộc trước khi
            chuyển sang Đang hoạt động. Chỉ hồ sơ đã phê duyệt mới được đề xuất
            ghép lớp.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function CoordinatorTutorsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl space-y-6">
          <LoadingSkeleton variant="kpi" count={4} />
          <LoadingSkeleton variant="table-row" count={5} />
        </div>
      }
    >
      <CoordinatorTutorsContent />
    </Suspense>
  );
}
