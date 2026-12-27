"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { useTutorReviewsFindWarnings, useTutorsFindAll } from "@/api/generated/peasyApi";
import { TrangThaiGiaSu, type TutorDto } from "@/api/generated/model";
import { NhanCanhBao } from "@/components/danh-gia/canh-bao-gia-su";
import { Notice } from "@/components/ui/notice";
import { isMockingEnabled } from "@/mocks/init";
import {
  MOCK_TUTORS_LIST,
  TRANG_THAI_GIA_SU_DOT,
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
  const pageSize = 8;

  const apiTrangThai =
    activeTab !== "ALL" && activeTab !== "CAN_BO_SUNG"
      ? (activeTab as TrangThaiGiaSu)
      : undefined;

  const { data: apiData, isLoading } = useTutorsFindAll(
    {
      page,
      pageSize,
      q: searchQuery.trim() || undefined,
      trangThai: apiTrangThai,
    },
    { query: { enabled: !isMockingEnabled } },
  );

  // Khi bật MSW mock (hoặc API chưa trả dữ liệu thật), dùng danh sách chuẩn Figma + lọc client-side đầy đủ
  const isUsingFallback =
    isMockingEnabled || !(apiData?.items && apiData.items.length > 0 && apiData.items[0]?.ma);

  // One call for all warnings; skip when fallback ids could collide with real ids
  const {
    data: warningsData,
    isError: warningsIsError,
  } = useTutorReviewsFindWarnings(undefined, {
    query: { enabled: !isMockingEnabled && !isUsingFallback },
  });

  const warningsMap = useMemo(
    () => new Map((warningsData?.items ?? []).map((w) => [w.giaSuId, w])),
    [warningsData],
  );

  const allTutors: TutorDto[] = useMemo(() => {
    if (!isUsingFallback && apiData?.items) {
      return apiData.items;
    }
    return MOCK_TUTORS_LIST;
  }, [apiData, isUsingFallback]);

  const filteredTutors = useMemo(() => {
    let list = [...allTutors];

    if (isUsingFallback) {
      if (activeTab === "CAN_BO_SUNG") {
        // Trong Figma, UV-035 là hồ sơ chờ duyệt cần bổ sung
        list = list.filter((t) => t.id === 35);
      } else if (activeTab !== "ALL") {
        list = list.filter((t) => t.trangThai === activeTab);
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        list = list.filter(
          (t) =>
            t.hoTen.toLowerCase().includes(q) ||
            t.ma.toLowerCase().includes(q) ||
            t.email.toLowerCase().includes(q) ||
            t.soDienThoai.includes(q),
        );
      }
    }

    if (subjectFilter !== "ALL") {
      list = list.filter((t) =>
        t.monDay.some((m) => m.tenMon.toLowerCase() === subjectFilter.toLowerCase()),
      );
    }

    if (levelFilter !== "ALL") {
      list = list.filter((t) => t.trinhDo.toLowerCase() === levelFilter.toLowerCase());
    }

    if (sortOrder === "oldest") {
      list.sort(
        (a, b) =>
          new Date(a.ngayUngTuyen ?? 0).getTime() - new Date(b.ngayUngTuyen ?? 0).getTime(),
      );
    } else {
      list.sort(
        (a, b) =>
          new Date(b.ngayUngTuyen ?? 0).getTime() - new Date(a.ngayUngTuyen ?? 0).getTime(),
      );
    }

    return list;
  }, [allTutors, isUsingFallback, activeTab, searchQuery, subjectFilter, levelFilter, sortOrder]);

  const counts = useMemo(() => {
    const base = isUsingFallback ? MOCK_TUTORS_LIST : allTutors;
    return {
      ALL: apiData?.total ?? base.length,
      CHO_DUYET: base.filter((t) => t.trangThai === TrangThaiGiaSu.CHO_DUYET).length,
      CAN_BO_SUNG: 1,
      DANG_HOAT_DONG: base.filter((t) => t.trangThai === TrangThaiGiaSu.DANG_HOAT_DONG).length,
      BI_TU_CHOI: base.filter((t) => t.trangThai === TrangThaiGiaSu.BI_TU_CHOI).length,
      TAM_NGUNG: base.filter((t) => t.trangThai === TrangThaiGiaSu.TAM_NGUNG).length,
      NGUNG_HOP_TAC: base.filter((t) => t.trangThai === TrangThaiGiaSu.NGUNG_HOP_TAC).length,
    };
  }, [allTutors, apiData?.total, isUsingFallback]);

  const totalResults = isUsingFallback ? filteredTutors.length : (apiData?.total ?? filteredTutors.length);
  const totalPages = Math.max(1, Math.ceil(totalResults / pageSize));
  const pagedTutors = isUsingFallback
    ? filteredTutors.slice((page - 1) * pageSize, page * pageSize)
    : filteredTutors;

  const priorityCandidate =
    allTutors.find((t) => t.trangThai === TrangThaiGiaSu.CHO_DUYET) ?? allTutors[0];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* 4 KPI Cards matching Figma */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#dce4eb] bg-white p-5 shadow-xs space-y-1.5">
          <p className="text-xs font-medium text-[#52677d]">Hồ sơ tháng này</p>
          <p className="text-3xl font-extrabold text-[#10213a]">{counts.ALL}</p>
          <p className="text-xs text-[#52677d]">↑ 8 so với tháng trước</p>
        </div>

        <div className="rounded-xl border border-[#dce4eb] bg-white p-5 shadow-xs space-y-1.5">
          <p className="text-xs font-medium text-[#52677d]">Chờ duyệt</p>
          <p className="text-3xl font-extrabold text-[#10213a]">{counts.CHO_DUYET}</p>
          <p className="text-xs text-[#52677d]">Cần kiểm tra bằng cấp &amp; định danh</p>
        </div>

        <div className="rounded-xl border border-[#dce4eb] bg-white p-5 shadow-xs space-y-1.5">
          <p className="text-xs font-medium text-[#52677d]">Đang hoạt động</p>
          <p className="text-3xl font-extrabold text-[#10213a]">{counts.DANG_HOAT_DONG}</p>
          <p className="text-xs text-[#52677d]">Hồ sơ hợp lệ, sẵn sàng nhận lớp</p>
        </div>

        <div className="rounded-xl border border-[#dce4eb] bg-white p-5 shadow-xs space-y-1.5">
          <p className="text-xs font-medium text-[#52677d]">Bị từ chối / Bổ sung</p>
          <p className="text-3xl font-extrabold text-[#10213a]">
            {counts.BI_TU_CHOI + counts.CAN_BO_SUNG}
          </p>
          <p className="text-xs text-[#52677d]">Bước phụ của hồ sơ chờ duyệt</p>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-5 border-b border-[#dce4eb] pb-3 pt-1">
        {STATUS_TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          const countVal = counts[tab.key as keyof typeof counts];
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setPage(1);
              }}
              className={cn(
                "flex items-center gap-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer pb-1",
                isActive
                  ? "text-[#10213a] font-bold"
                  : "text-[#52677d] hover:text-[#116f7c]",
              )}
            >
              {isActive && <span className="h-2 w-2 rounded-full bg-[#116f7c]" />}
              <span>
                {tab.label}
                {typeof countVal === "number" && countVal > 0 ? ` (${countVal})` : ""}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Dropdown Filters */}
      <div className="rounded-xl border border-[#dce4eb] bg-white p-3 shadow-xs flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7b95ae]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm tên, email hoặc mã ứng tuyển..."
            className="w-full h-9 pl-9 pr-3 text-sm bg-transparent text-[#10213a] placeholder:text-[#7b95ae] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t md:border-t-0 md:border-l border-[#dce4eb] pt-2 md:pt-0 md:pl-3">
          <select
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-transparent hover:border-[#dce4eb] bg-transparent px-2.5 text-xs font-medium text-[#33465c] focus:outline-none cursor-pointer"
          >
            <option value="ALL">Môn: Tất cả</option>
            <option value="Toán">Môn: Toán</option>
            <option value="Vật lý">Môn: Vật lý</option>
            <option value="Tiếng Anh">Môn: Tiếng Anh</option>
            <option value="Ngữ văn">Môn: Ngữ văn</option>
          </select>

          <select
            value={levelFilter}
            onChange={(e) => {
              setLevelFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-transparent hover:border-[#dce4eb] bg-transparent px-2.5 text-xs font-medium text-[#33465c] focus:outline-none cursor-pointer"
          >
            <option value="ALL">Trình độ: Tất cả</option>
            <option value="Sinh viên">Sinh viên</option>
            <option value="Cử nhân">Cử nhân</option>
            <option value="Thạc sĩ">Thạc sĩ</option>
            <option value="Giáo viên">Giáo viên</option>
          </select>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest")}
            className="h-9 rounded-lg border border-transparent hover:border-[#dce4eb] bg-transparent px-2.5 text-xs font-medium text-[#33465c] focus:outline-none cursor-pointer"
          >
            <option value="newest">Mới nhất</option>
            <option value="oldest">Cũ nhất</option>
          </select>
        </div>
      </div>

      {/* Warning flags could not be loaded */}
      {warningsIsError && (
        <Notice tone="warning" small>
          Không thể tải dữ liệu cờ cảnh báo gia sư. Cờ sẽ không hiển thị cho đến khi tải lại trang.
        </Notice>
      )}

      {/* Table of Candidates & Tutors */}
      <div className="rounded-xl border border-[#dce4eb] bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#f8fafc] border-b border-[#dce4eb] text-xs font-semibold text-[#52677d]">
                <th className="py-3.5 px-5">Ứng viên</th>
                <th className="py-3.5 px-4">Chuyên môn</th>
                <th className="py-3.5 px-4">Khu vực</th>
                <th className="py-3.5 px-4">Ngày gửi</th>
                <th className="py-3.5 px-4">Trạng thái</th>
                <th className="py-3.5 px-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef2f6]">
              {isLoading && isUsingFallback === false ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#52677d]">
                    Đang tải danh sách hồ sơ gia sư...
                  </td>
                </tr>
              ) : pagedTutors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#52677d]">
                    Không tìm thấy hồ sơ gia sư phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                pagedTutors.map((tutor) => {
                  const statusLabel =
                    tutor.id === 35 && tutor.trangThai === TrangThaiGiaSu.CHO_DUYET
                      ? "Chờ duyệt · Cần bổ sung"
                      : TRANG_THAI_GIA_SU_LABEL[tutor.trangThai];

                  return (
                    <tr
                      key={tutor.id}
                      onClick={() => router.push(`/dieu-phoi/gia-su/chi-tiet?id=${tutor.id}`)}
                      className="hover:bg-[#f5f8fa] transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-5 font-semibold text-[#10213a]">
                        <span>{tutor.ma}</span>
                        <span className="mx-1.5 text-[#7b95ae]">·</span>
                        <span className="group-hover:text-[#116f7c] transition-colors">
                          {tutor.hoTen}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[#33465c]">
                        {formatTutorSubjectsSummary(tutor)}
                      </td>
                      <td className="py-3.5 px-4 text-[#52677d]">
                        {tutor.khuVucNhanDay.length > 0
                          ? tutor.khuVucNhanDay.join(", ")
                          : "Trực tuyến"}
                      </td>
                      <td className="py-3.5 px-4 text-[#52677d]">
                        {formatDateShortVN(tutor.ngayUngTuyen)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex flex-wrap items-center gap-2 text-xs font-medium text-[#33465c]">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className={cn(
                                "h-2 w-2 rounded-full",
                                TRANG_THAI_GIA_SU_DOT[tutor.trangThai],
                              )}
                            />
                            {statusLabel}
                          </span>
                          {!isUsingFallback && (() => {
                            const w = warningsMap.get(tutor.id);
                            return w?.coCanhBao ? <NhanCanhBao canhBao={w} /> : null;
                          })()}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <Link
                          href={`/dieu-phoi/gia-su/chi-tiet?id=${tutor.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs font-semibold text-[#116f7c] hover:underline inline-flex items-center gap-1"
                        >
                          <span>Xác minh</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Bar */}
      <div className="flex items-center justify-between text-xs text-[#52677d]">
        <p>
          Hiển thị {pagedTutors.length > 0 ? (page - 1) * pageSize + 1 : 0}–
          {(page - 1) * pageSize + pagedTutors.length} / {totalResults} kết quả
        </p>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-7 w-7 rounded-md border border-[#dce4eb] bg-white flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              aria-label="Trang trước"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={cn(
                  "h-7 min-w-7 px-2 rounded-md text-xs font-semibold cursor-pointer transition-colors",
                  p === page
                    ? "bg-[#116f7c] text-white"
                    : "border border-[#dce4eb] bg-white text-[#33465c] hover:bg-slate-50",
                )}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-7 w-7 rounded-md border border-[#dce4eb] bg-white flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              aria-label="Trang sau"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom 2 Cards matching Figma: Hàng đợi ưu tiên & Quy trình minh bạch */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
        <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-3">
          <h2 className="text-base font-bold text-[#10213a]">Hàng đợi ưu tiên</h2>
          {priorityCandidate ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#10213a]">
                {priorityCandidate.ma} · {priorityCandidate.hoTen}
              </p>
              <p className="text-xs text-[#52677d]">
                Đủ 4/4 tài liệu. Chờ kiểm tra từ{" "}
                {formatDateShortVN(priorityCandidate.ngayUngTuyen)}.
              </p>
              <div className="pt-1">
                <Link
                  href={`/dieu-phoi/gia-su/chi-tiet?id=${priorityCandidate.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#116f7c] hover:underline"
                >
                  <span>Xác minh hồ sơ</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#52677d]">Hiện không có hồ sơ nào đang chờ duyệt.</p>
          )}
        </div>

        <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-3">
          <h2 className="text-base font-bold text-[#10213a]">Quy trình minh bạch</h2>
          <p className="text-xs text-[#52677d] leading-relaxed">
            Trạng thái: Chờ duyệt → Đang hoạt động / Bị từ chối. Cần bổ sung là bước phụ
            khi thiếu giấy tờ. Chỉ hồ sơ đã xác minh mới được đề xuất; Tạm ngưng và Ngừng
            hợp tác có bộ lọc riêng.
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
        <div className="mx-auto max-w-7xl py-10 text-sm text-[#52677d]">
          Đang tải danh sách hồ sơ gia sư...
        </div>
      }
    >
      <CoordinatorTutorsContent />
    </Suspense>
  );
}
