"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import {
  HinhThucDay,
  type DirectConnectionsListTutorsParams,
  type DirectTutorDetailDto,
  type DirectTutorSummaryDto,
} from "@/api/generated/model";
import {
  useDirectConnectionsListSent,
  useDirectConnectionsListTutors,
} from "@/api/generated/peasyApi";
import { Button } from "@/components/ui/button";
import { controlCls } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { extractApiError } from "@/lib/api-error";
import { useActiveSubjectCatalog } from "@/lib/subject-catalog";
import { KHU_VUC_SUGGESTIONS } from "@/lib/tutor-helpers";
import { cn } from "@/lib/utils";
import { DirectTutorCard } from "./direct-tutor-card";
import { DirectTutorDetailModal } from "./direct-tutor-detail-modal";
import {
  CAP_LOP_FILTER_OPTIONS,
  MAX_FEE_FILTER_OPTIONS,
} from "./helpers";
import { SendConnectionModal } from "./send-connection-modal";

const PAGE_SIZE = 12;

interface FilterDraft {
  monHocId: string;
  capLop: string;
  hinhThucDay: string;
  khuVuc: string;
  daXacMinh: string;
  thuLaoToiDa: string;
  tuKhoa: string;
}

const EMPTY_DRAFT: FilterDraft = {
  monHocId: "",
  capLop: "",
  hinhThucDay: "",
  khuVuc: "",
  daXacMinh: "",
  thuLaoToiDa: "",
  tuKhoa: "",
};

function buildQueryParams(
  draft: FilterDraft,
  page: number,
): DirectConnectionsListTutorsParams {
  const params: DirectConnectionsListTutorsParams = {
    page,
    pageSize: PAGE_SIZE,
  };
  if (draft.monHocId) params.monHocId = Number(draft.monHocId);
  if (draft.capLop) params.capLop = draft.capLop;
  if (draft.hinhThucDay) params.hinhThucDay = draft.hinhThucDay as HinhThucDay;
  if (draft.khuVuc.trim()) params.khuVuc = draft.khuVuc.trim();
  if (draft.daXacMinh === "true") params.daXacMinh = true;
  if (draft.thuLaoToiDa) params.thuLaoToiDa = Number(draft.thuLaoToiDa);
  if (draft.tuKhoa.trim()) params.tuKhoa = draft.tuKhoa.trim();
  return params;
}

export function TimGiaSuView() {
  const { subjects } = useActiveSubjectCatalog();
  const [draft, setDraft] = useState<FilterDraft>(EMPTY_DRAFT);
  const [applied, setApplied] = useState<FilterDraft>(EMPTY_DRAFT);
  const [page, setPage] = useState(1);

  const [detailTutor, setDetailTutor] = useState<DirectTutorSummaryDto | null>(null);
  const [inviteTutor, setInviteTutor] = useState<
    DirectTutorSummaryDto | DirectTutorDetailDto | null
  >(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const queryParams = buildQueryParams(applied, page);
  const { data, isLoading, isError, error, refetch } =
    useDirectConnectionsListTutors(queryParams);

  const { data: sentMeta } = useDirectConnectionsListSent({
    page: 1,
    pageSize: 1,
  });

  const pendingCount = sentMeta?.soDangCho ?? 0;
  const pendingLimit = sentMeta?.gioiHanDangCho ?? 5;

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const startItem = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(total, page * PAGE_SIZE);

  const hasActiveFilters = Object.values(applied).some((v) => v.trim() !== "");

  const handleApplyFilters = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setApplied(draft);
    setPage(1);
  };

  const handleClearFilters = () => {
    setDraft(EMPTY_DRAFT);
    setApplied(EMPTY_DRAFT);
    setPage(1);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-5">
      <PageHeader
        title="Tìm gia sư trực tiếp"
        description="Hiển thị gia sư đang hoạt động & mở tự kết nối. SĐT, Zalo, Email chỉ mở khóa sau khi gia sư đồng ý."
        actions={
          <Link
            href="/gia-dinh/ket-noi"
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-[8px] border px-3.5 text-sm font-semibold tabular-nums transition-colors",
              pendingCount >= pendingLimit
                ? "border-[#c93b3b]/40 bg-[#fdeeee] text-[#9f2424] hover:bg-[#fbdada]"
                : "border-[#116f7c]/35 bg-[#ddf2f4]/60 text-[#116f7c] hover:bg-[#ddf2f4]",
            )}
          >
            <span>
              Lời mời đang chờ: {pendingCount} / {pendingLimit}
            </span>
          </Link>
        }
      />

      {successNotice && (
        <Notice tone="success" title="Đã gửi lời mời kết nối thành công">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{successNotice}</span>
            <Link
              href="/gia-dinh/ket-noi"
              className="font-semibold text-[#166534] underline underline-offset-4"
            >
              Xem lời mời đã gửi →
            </Link>
          </div>
        </Notice>
      )}

      {/* Filter bar */}
      <form
        onSubmit={handleApplyFilters}
        aria-label="Bộ lọc tìm gia sư"
        className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4"
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <select
            aria-label="Lọc theo môn học"
            value={draft.monHocId}
            onChange={(e) => setDraft((prev) => ({ ...prev, monHocId: e.target.value }))}
            className={controlCls("dialog")}
          >
            <option value="">Môn học: Tất cả</option>
            {subjects.map((sub) => (
              <option key={sub.id} value={String(sub.id)}>
                {sub.tenMon}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo cấp lớp"
            value={draft.capLop}
            onChange={(e) => setDraft((prev) => ({ ...prev, capLop: e.target.value }))}
            className={controlCls("dialog")}
          >
            <option value="">Cấp lớp: Tất cả</option>
            {CAP_LOP_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo hình thức dạy"
            value={draft.hinhThucDay}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, hinhThucDay: e.target.value }))
            }
            className={controlCls("dialog")}
          >
            <option value="">Hình thức: Tất cả</option>
            <option value={HinhThucDay.TAI_NHA}>Tại nhà</option>
            <option value={HinhThucDay.ONLINE}>Trực tuyến (Online)</option>
            <option value={HinhThucDay.CA_HAI}>Tại nhà & Online</option>
          </select>

          <select
            aria-label="Lọc theo khu vực"
            value={draft.khuVuc}
            onChange={(e) => setDraft((prev) => ({ ...prev, khuVuc: e.target.value }))}
            className={controlCls("dialog")}
          >
            <option value="">Khu vực: Tất cả</option>
            {KHU_VUC_SUGGESTIONS.map((kv) => (
              <option key={kv} value={kv}>
                {kv}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo trạng thái xác minh hồ sơ"
            value={draft.daXacMinh}
            onChange={(e) => setDraft((prev) => ({ ...prev, daXacMinh: e.target.value }))}
            className={controlCls("dialog")}
          >
            <option value="">Xác minh: Tất cả</option>
            <option value="true">Chỉ gia sư đã xác minh</option>
          </select>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52677d]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Tìm kiếm theo tên gia sư, trường đại học, chuyên ngành"
              placeholder="Tìm theo tên gia sư, trường đại học, chuyên ngành..."
              value={draft.tuKhoa}
              onChange={(e) => setDraft((prev) => ({ ...prev, tuKhoa: e.target.value }))}
              className={cn(controlCls("dialog"), "pl-9")}
            />
          </div>

          <select
            aria-label="Mức phí tối đa"
            value={draft.thuLaoToiDa}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, thuLaoToiDa: e.target.value }))
            }
            className={cn(controlCls("dialog"), "sm:w-[210px] shrink-0")}
          >
            <option value="">Mức phí tối đa: Tất cả</option>
            {MAX_FEE_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={String(opt.value)}>
                Mức phí: {opt.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="secondary"
              onClick={handleClearFilters}
              className="flex-1 sm:flex-none"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Xóa bộ lọc
            </Button>
            <Button type="submit" variant="default" className="flex-1 sm:flex-none">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Áp dụng
            </Button>
          </div>
        </div>
      </form>

      {/* Content States */}
      {isLoading ? (
        <div
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
          aria-busy="true"
          aria-label="Đang tải danh sách gia sư"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="flex h-[218px] animate-pulse flex-col justify-between rounded-[12px] border border-[#dce4eb] bg-white p-5"
            >
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-full bg-[#eaf0f5]" />
                <div className="flex flex-1 flex-col gap-2">
                  <div className="h-4 w-2/3 rounded bg-[#eaf0f5]" />
                  <div className="h-3 w-1/2 rounded bg-[#eaf0f5]" />
                </div>
              </div>
              <div className="flex gap-2">
                <div className="h-5 w-20 rounded bg-[#eaf0f5]" />
                <div className="h-5 w-24 rounded bg-[#eaf0f5]" />
              </div>
              <div className="flex items-center justify-between border-t border-[#eef2f6] pt-3">
                <div className="h-8 w-24 rounded-[8px] bg-[#eaf0f5]" />
                <div className="h-8 w-32 rounded-[8px] bg-[#eaf0f5]" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <Notice tone="error" title="Không thể tải danh sách gia sư">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{extractApiError(error).message}</span>
            <Button variant="secondary" size="sm" onClick={() => void refetch()}>
              Thử lại
            </Button>
          </div>
        </Notice>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[12px] border border-[#dce4eb] bg-white px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f5f8fa] text-[#52677d]">
            <Search className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-semibold text-[#172b4d]">
              Không tìm thấy gia sư phù hợp
            </h2>
            <p className="max-w-md text-sm text-[#52677d]">
              {hasActiveFilters
                ? "Thử nới lỏng bộ lọc môn học, cấp lớp, khu vực hoặc mức phí tối đa."
                : "Hiện chưa có gia sư nào đang mở nhận lời mời kết nối trực tiếp."}
            </p>
          </div>
          {hasActiveFilters && (
            <Button variant="secondary" onClick={handleClearFilters}>
              Xóa bộ lọc
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((tutor) => (
              <DirectTutorCard
                key={tutor.id}
                tutor={tutor}
                onViewDetail={(t) => setDetailTutor(t)}
                onSendInvite={(t) => setInviteTutor(t)}
              />
            ))}
          </div>

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
            <p className="text-xs text-[#52677d] tabular-nums">
              Hiển thị {startItem}–{endItem} trên {total} gia sư phù hợp
            </p>
            {totalPages > 1 && (
              <nav aria-label="Phân trang danh sách gia sư" className="flex items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Trước
                </Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(
                    (p) =>
                      p === 1 ||
                      p === totalPages ||
                      Math.abs(p - page) <= 1,
                  )
                  .map((p, idx, arr) => {
                    const prev = arr[idx - 1];
                    const showEllipsis = prev !== undefined && p - prev > 1;
                    return (
                      <span key={p} className="flex items-center gap-1.5">
                        {showEllipsis && (
                          <span className="px-1 text-xs text-[#52677d]">…</span>
                        )}
                        <Button
                          variant={p === page ? "default" : "secondary"}
                          size="sm"
                          onClick={() => setPage(p)}
                          aria-current={p === page ? "page" : undefined}
                          className="min-w-[36px] tabular-nums"
                        >
                          {p}
                        </Button>
                      </span>
                    );
                  })}
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Sau
                </Button>
              </nav>
            )}
          </div>
        </>
      )}

      {/* Detail Modal */}
      {detailTutor && (
        <DirectTutorDetailModal
          tutorSummary={detailTutor}
          onClose={() => setDetailTutor(null)}
          onSendInvite={(t) => {
            setDetailTutor(null);
            setInviteTutor(t);
          }}
        />
      )}

      {/* Send Connection Modal */}
      {inviteTutor && (
        <SendConnectionModal
          tutor={inviteTutor}
          pendingCount={pendingCount}
          pendingLimit={pendingLimit}
          onClose={() => setInviteTutor(null)}
          onSuccess={(tutorName) => {
            setInviteTutor(null);
            setSuccessNotice(
              `Đã gửi lời mời kết nối tới gia sư ${tutorName}. Gia sư có 48 giờ để phản hồi.`,
            );
          }}
        />
      )}
    </div>
  );
}
