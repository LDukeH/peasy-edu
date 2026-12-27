"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  Info,
  MessageSquareReply,
  Star,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { TableFilterBar } from "@/components/common/table-filter-bar";
import { TablePagination } from "@/components/common/table-pagination";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import {
  CRITERIA_LABELS,
  MOCK_TUTOR_REVIEWS,
  computeReviewSummary,
  type ReviewPeriodKey,
  type TutorReviewItem,
} from "@/lib/danh-gia/mock-data";
import { cn } from "@/lib/utils";

type SortKey = "newest" | "highest" | "lowest" | "unreplied";

function StarRow({
  rating,
  size = "sm",
}: {
  rating: number;
  size?: "sm" | "md";
}) {
  const rounded = Math.round(rating);
  const iconCls = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} trên 5 sao`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn(
            iconCls,
            i <= rounded
              ? "fill-[#d97706] text-[#d97706]"
              : "fill-[#eaf0f5] text-[#cbd5e1]",
          )}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

function SelectFilter({
  ariaLabel,
  value,
  onChange,
  options,
  fullWidth = false,
}: {
  ariaLabel: string;
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
  fullWidth?: boolean;
}) {
  return (
    <label
      className={cn("relative inline-flex items-center", fullWidth && "w-full")}
    >
      <span className="sr-only">{ariaLabel}</span>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-10 cursor-pointer appearance-none rounded-[8px] border border-[#bac7d6] bg-white pl-3 pr-8 text-sm font-medium text-[#172b4d] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20",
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

export function DanhGiaVeToiView() {
  const [reviews, setReviews] = useState<TutorReviewItem[]>(MOCK_TUTOR_REVIEWS);
  const [search, setSearch] = useState("");
  const [periodFilter, setPeriodFilter] = useState<ReviewPeriodKey>("ALL");
  const [classFilter, setClassFilter] = useState("ALL");
  const [starFilter, setStarFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [replyTarget, setReplyTarget] = useState<TutorReviewItem | null>(null);
  const [replyDraft, setReplyDraft] = useState("");

  const summary = useMemo(() => computeReviewSummary(reviews), [reviews]);

  const classOptions = useMemo(() => {
    const uniq = Array.from(
      new Map(reviews.map((r) => [r.lopMa, `${r.lopMa} · ${r.monLop}`])),
    );
    return [
      { value: "ALL", label: "Lớp: Tất cả" },
      ...uniq.map(([value, label]) => ({ value, label })),
    ];
  }, [reviews]);

  const filtered = useMemo(() => {
    const kw = search.trim().toLowerCase();
    const list = reviews.filter((r) => {
      if (periodFilter === "30D" && r.kyMoc !== "30D") return false;
      if (
        periodFilter === "QUARTER" &&
        r.kyMoc !== "30D" &&
        r.kyMoc !== "QUARTER"
      ) {
        return false;
      }
      if (classFilter !== "ALL" && r.lopMa !== classFilter) return false;
      if (starFilter === "5" && r.soSao !== 5) return false;
      if (starFilter === "4" && r.soSao !== 4) return false;
      if (starFilter === "3" && r.soSao !== 3) return false;
      if (starFilter === "1-2" && r.soSao > 2) return false;
      if (!kw) return true;
      return [r.nguoiDanhGia, r.lopMa, r.monLop, r.nhanXet].some((v) =>
        v.toLowerCase().includes(kw),
      );
    });

    const sorted = [...list];
    if (sortBy === "highest") {
      sorted.sort((a, b) => b.soSao - a.soSao || b.ngayIso.localeCompare(a.ngayIso));
    } else if (sortBy === "lowest") {
      sorted.sort((a, b) => a.soSao - b.soSao || b.ngayIso.localeCompare(a.ngayIso));
    } else if (sortBy === "unreplied") {
      sorted.sort(
        (a, b) =>
          Number(Boolean(a.phanHoiGiaSu)) - Number(Boolean(b.phanHoiGiaSu)) ||
          b.ngayIso.localeCompare(a.ngayIso),
      );
    } else {
      sorted.sort((a, b) => b.ngayIso.localeCompare(a.ngayIso));
    }
    return sorted;
  }, [reviews, search, periodFilter, classFilter, starFilter, sortBy]);

  const pagedReviews = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const activeFilterCount =
    (periodFilter !== "ALL" ? 1 : 0) +
    (classFilter !== "ALL" ? 1 : 0) +
    (starFilter !== "ALL" ? 1 : 0) +
    (sortBy !== "newest" ? 1 : 0);
  const hasFilters = activeFilterCount > 0 || search.trim().length > 0;

  const handleResetFilters = () => {
    setPeriodFilter("ALL");
    setClassFilter("ALL");
    setStarFilter("ALL");
    setSortBy("newest");
    setSearch("");
    setPage(1);
  };

  const openReplyModal = (review: TutorReviewItem) => {
    setReplyTarget(review);
    setReplyDraft(review.phanHoiGiaSu?.noiDung ?? "");
  };

  const handleSaveReply = (e: React.FormEvent) => {
    e.preventDefault();
    const content = replyDraft.trim();
    if (!content || !replyTarget) return;
    setReviews((prev) =>
      prev.map((r) =>
        r.id === replyTarget.id
          ? {
              ...r,
              phanHoiGiaSu: {
                noiDung: content,
                thoiGian: "Vừa gửi (mô phỏng)",
              },
            }
          : r,
      ),
    );
    setReplyTarget(null);
    setReplyDraft("");
  };

  const renderFilters = (mobile = false) => (
    <>
      <SelectFilter
        ariaLabel="Lọc theo thời gian"
        value={periodFilter}
        onChange={(v) => {
          setPeriodFilter(v as ReviewPeriodKey);
          setPage(1);
        }}
        fullWidth={mobile}
        options={[
          { value: "ALL", label: "Thời gian: Tất cả" },
          { value: "30D", label: "30 ngày qua" },
          { value: "QUARTER", label: "Quý này" },
          { value: "YEAR", label: "Năm nay" },
        ]}
      />
      <SelectFilter
        ariaLabel="Lọc theo lớp học"
        value={classFilter}
        onChange={(v) => {
          setClassFilter(v);
          setPage(1);
        }}
        fullWidth={mobile}
        options={classOptions}
      />
      <SelectFilter
        ariaLabel="Lọc theo số sao"
        value={starFilter}
        onChange={(v) => {
          setStarFilter(v);
          setPage(1);
        }}
        fullWidth={mobile}
        options={[
          { value: "ALL", label: "Số sao: Tất cả" },
          { value: "5", label: "5 sao" },
          { value: "4", label: "4 sao" },
          { value: "3", label: "3 sao" },
          { value: "1-2", label: "1–2 sao" },
        ]}
      />
      <SelectFilter
        ariaLabel="Sắp xếp đánh giá"
        value={sortBy}
        onChange={(v) => {
          setSortBy(v as SortKey);
          setPage(1);
        }}
        fullWidth={mobile}
        options={[
          { value: "newest", label: "Mới nhất" },
          { value: "highest", label: "Sao cao nhất" },
          { value: "lowest", label: "Sao thấp nhất" },
          { value: "unreplied", label: "Chưa phản hồi" },
        ]}
      />
    </>
  );

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Đánh giá về tôi"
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
          <strong>Dữ liệu mô phỏng — chờ nối API:</strong> Danh sách đánh giá và
          phản hồi hiện hiển thị từ bộ dữ liệu mẫu. Khi BE bổ sung endpoint đánh
          giá gia sư, dữ liệu sẽ tự động đồng bộ.
        </p>
      </div>

      {/* Tổng quan điểm TB (36px Bold) + Phân bổ 5★ → 1★ + 4 tiêu chí */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Điểm TB + Phân bổ 5 sao -> 1 sao */}
        <section className="flex flex-col gap-5 rounded-[12px] border border-[#dce4eb] bg-white p-6 lg:col-span-2">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-[180px_1fr] sm:items-center">
            <div className="flex flex-col items-start gap-1.5 sm:border-r sm:border-[#e3e8f0] sm:pr-6">
              <p className="text-xs font-semibold text-[#52677d]">
                Điểm trung bình
              </p>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-[36px] font-bold leading-[44px] tracking-tight tabular-nums text-[#172b4d]">
                  {summary.average.toFixed(1).replace(".", ",")}
                </span>
                <span className="text-sm font-medium text-[#52677d]">
                  / 5,0
                </span>
              </div>
              <StarRow rating={summary.average} size="md" />
              <p className="text-xs text-[#52677d]">
                <strong className="font-semibold text-[#172b4d]">
                  {summary.total}
                </strong>{" "}
                lượt đánh giá đã xác thực
              </p>
            </div>

            <div className="flex flex-col gap-2">
              {summary.distribution.map((row) => (
                <div
                  key={row.star}
                  className="grid grid-cols-[44px_1fr_72px] items-center gap-3 text-xs"
                >
                  <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-[#172b4d]">
                    <span>{row.star}</span>
                    <Star
                      className="h-3.5 w-3.5 fill-[#d97706] text-[#d97706]"
                      aria-hidden="true"
                    />
                  </span>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#eaf0f5]">
                    <div
                      className="h-full rounded-full bg-[#116f7c] transition-all"
                      style={{ width: `${row.percent}%` }}
                    />
                  </div>
                  <span className="text-right tabular-nums text-[#52677d]">
                    {row.count} ({row.percent}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Thống kê 4 tiêu chí progress bar */}
        <section className="flex flex-col justify-between gap-3.5 rounded-[12px] border border-[#dce4eb] bg-white p-6">
          <h2 className="font-display text-base font-bold text-[#172b4d]">
            Thống kê 4 tiêu chí
          </h2>
          <div className="flex flex-col gap-3">
            {summary.criteria.map((c) => {
              const pct = Math.round((c.average / 5) * 100);
              return (
                <div key={c.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#33465c]">
                      {c.label}
                    </span>
                    <span className="font-semibold tabular-nums text-[#172b4d]">
                      {c.average.toFixed(1).replace(".", ",")} / 5
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#eaf0f5]">
                    <div
                      className="h-full rounded-full bg-[#116f7c]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bộ lọc chuẩn TableFilterBar */}
      <TableFilterBar
        searchValue={search}
        onSearchChange={(next) => {
          setSearch(next);
          setPage(1);
        }}
        searchPlaceholder="Tìm phụ huynh, mã lớp hoặc nội dung nhận xét..."
        searchAriaLabel="Tìm kiếm đánh giá"
        filters={renderFilters(false)}
        mobileFilters={renderFilters(true)}
        mobileDrawerTitle="Lọc đánh giá"
        activeFilterCount={activeFilterCount}
        onResetFilters={handleResetFilters}
      />

      {/* Danh sách đánh giá + TablePagination */}
      <div className="overflow-hidden rounded-[12px] border border-[#dce4eb] bg-white">
        {pagedReviews.length === 0 ? (
          <div className="p-4">
            <EmptyState
              variant={hasFilters ? "no-filter-match" : "default"}
              title="Chưa có đánh giá phù hợp"
              onResetFilters={hasFilters ? handleResetFilters : undefined}
            />
          </div>
        ) : (
          <ul role="list" className="divide-y divide-[#e3e8f0]">
            {pagedReviews.map((review) => (
              <li key={review.id} className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#172b4d]">
                        {review.nguoiDanhGia}
                      </span>
                      <StatusBadge
                        tone="neutral"
                        showDot={false}
                        label={review.vaiTro}
                        className="h-5 px-2 text-[11px]"
                      />
                      <span className="font-mono text-xs font-semibold text-[#116f7c]">
                        {review.lopMa}
                      </span>
                      <span className="text-xs text-[#52677d]">
                        · {review.monLop}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#52677d]">
                      <StarRow rating={review.soSao} />
                      <span className="font-semibold tabular-nums text-[#172b4d]">
                        {review.soSao},0
                      </span>
                      <span>· {review.ngayHienThi}</span>
                    </div>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openReplyModal(review)}
                  >
                    <MessageSquareReply
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                    {review.phanHoiGiaSu ? "Sửa phản hồi" : "Phản hồi"}
                  </Button>
                </div>

                <p className="text-sm leading-[22px] text-[#172b4d]">
                  {review.nhanXet}
                </p>

                {/* 4 criteria mini badges */}
                <div className="flex flex-wrap gap-2">
                  {CRITERIA_LABELS.map((c) => (
                    <span
                      key={c.key}
                      className="inline-flex items-center gap-1 rounded-full border border-[#dce4eb] bg-[#f8fafc] px-2.5 py-0.5 text-[11px] font-medium text-[#33465c]"
                    >
                      <span>{c.label}:</span>
                      <strong className="tabular-nums text-[#116f7c]">
                        {review.tieuChi[c.key]}/5
                      </strong>
                    </span>
                  ))}
                </div>

                {/* Phản hồi của gia sư */}
                {review.phanHoiGiaSu && (
                  <div className="rounded-[10px] border border-[#116f7c]/20 bg-[#eef8f9]/70 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#116f7c]">
                        Phản hồi của bạn
                      </span>
                      <span className="tabular-nums text-[#52677d]">
                        {review.phanHoiGiaSu.thoiGian}
                      </span>
                    </div>
                    <p className="mt-1 leading-[18px] text-[#172b4d]">
                      {review.phanHoiGiaSu.noiDung}
                    </p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        <TablePagination
          page={page}
          pageSize={pageSize}
          pageSizeOptions={[5, 10, 20]}
          total={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setPage(1);
          }}
          unitLabel="đánh giá"
        />
      </div>

      {/* Modal phản hồi đánh giá */}
      {replyTarget && (
        <Modal
          title={`Phản hồi đánh giá từ ${replyTarget.nguoiDanhGia}`}
          onClose={() => setReplyTarget(null)}
        >
          <form onSubmit={handleSaveReply} className="space-y-4">
            <div className="rounded-[10px] border border-[#e3e8f0] bg-[#f8fafc] p-3 text-xs text-[#33465c]">
              <div className="mb-1 flex items-center gap-2">
                <StarRow rating={replyTarget.soSao} />
                <span className="font-mono font-semibold text-[#116f7c]">
                  {replyTarget.lopMa}
                </span>
                <span>· {replyTarget.monLop}</span>
              </div>
              <p className="leading-[18px]">{replyTarget.nhanXet}</p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="tutor-review-reply"
                className="text-xs font-semibold text-[#52677d]"
              >
                Nội dung phản hồi *
              </label>
              <textarea
                id="tutor-review-reply"
                required
                rows={4}
                maxLength={500}
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
                placeholder="Gửi lời cảm ơn hoặc trao đổi lịch sự với phụ huynh / học viên..."
                className="w-full rounded-[8px] border border-[#bac7d6] p-3 text-sm text-[#172b4d] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20"
              />
              <p className="text-[11px] text-[#52677d]">
                Phản hồi hiện chỉ lưu tạm trên phiên làm việc (dữ liệu mô phỏng
                — chờ nối API).
              </p>
            </div>

            <div className="flex justify-end gap-2.5">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setReplyTarget(null)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={!replyDraft.trim()}>
                Gửi phản hồi
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
