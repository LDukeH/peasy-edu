"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Star } from "lucide-react";
import type { PendingTutorReviewDto, TutorReviewDto } from "@/api/generated/model";
import {
  getTutorReviewsFindMineQueryKey,
  getTutorReviewsFindPendingQueryKey,
  useTutorReviewsFindMine,
  useTutorReviewsFindPending,
} from "@/api/generated/peasyApi";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { extractApiError } from "@/lib/api-error";
import { formatDateTimeVN, formatDateVN } from "@/components/ket-noi/helpers";
import { DanhGiaModal } from "./danh-gia-modal";
import { BangDiem } from "./diem-danh-gia";

const PAGE_SIZE = 10;

type ModalState =
  | { mode: "create"; pending: PendingTutorReviewDto; kyThang: string }
  | { mode: "edit"; review: TutorReviewDto }
  | null;

/** "2026-11" → "tháng 11/2026" */
function formatKyThang(ky: string): string {
  const [yyyy, mm] = ky.split("-");
  if (!yyyy || !mm) return ky;
  return `tháng ${Number(mm)}/${yyyy}`;
}

export function DanhGiaCuaToiView() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [modal, setModal] = useState<ModalState>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const {
    data: pendingData,
    isLoading: pendingLoading,
    isError: pendingIsError,
    error: pendingErr,
    refetch: pendingRefetch,
  } = useTutorReviewsFindPending();

  const {
    data: mineData,
    isLoading: mineLoading,
    isError: mineIsError,
    error: mineErr,
    refetch: mineRefetch,
  } = useTutorReviewsFindMine({ page, pageSize: PAGE_SIZE });

  const pendingItems = pendingData?.items ?? [];
  const kyThang = pendingData?.kyThang ?? "";

  const mineItems = mineData?.items ?? [];
  const total = mineData?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handleSuccess = () => {
    setModal(null);
    void queryClient.invalidateQueries({ queryKey: getTutorReviewsFindPendingQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getTutorReviewsFindMineQueryKey() });
  };

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-6">
      <PageHeader
        title="Đánh giá gia sư"
        description="Chấm điểm gia sư hằng tháng và theo dõi lịch sử đánh giá đã gửi."
      />

      {/* ── Chờ đánh giá ── */}
      <section aria-labelledby="cho-danh-gia-heading">
        <h2
          id="cho-danh-gia-heading"
          className="mb-3 text-base font-semibold text-[#172b4d]"
        >
          Chờ đánh giá
          {kyThang && (
            <span className="ml-2 text-sm font-normal text-[#52677d]">
              ({formatKyThang(kyThang)})
            </span>
          )}
        </h2>

        {pendingLoading ? (
          <div
            className="flex flex-col gap-3"
            aria-busy="true"
            aria-label="Đang tải danh sách chờ đánh giá"
          >
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="h-[72px] animate-pulse rounded-[12px] border border-[#dce4eb] bg-white"
              />
            ))}
          </div>
        ) : pendingIsError ? (
          <Notice tone="error" title="Không thể tải danh sách chờ đánh giá">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{extractApiError(pendingErr).message}</span>
              <Button variant="secondary" size="sm" onClick={() => void pendingRefetch()}>
                Thử lại
              </Button>
            </div>
          </Notice>
        ) : pendingItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-[12px] border border-[#dce4eb] bg-white px-6 py-8 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f5f8fa] text-[#52677d]">
              <Star className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-sm text-[#52677d]">
              Không có lớp nào cần đánh giá trong kỳ này.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {pendingItems.map((item) => (
              <div
                key={`${item.lopHocId}-${item.giaSuId}`}
                className="flex flex-col gap-2 rounded-[12px] border border-[#dce4eb] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-col gap-0.5">
                  <p className="text-sm font-semibold text-[#172b4d]">
                    {item.tenGiaSu}
                    <span className="ml-2 font-normal text-[#52677d]">
                      · {item.maLop} · {item.tenMon}
                    </span>
                  </p>
                  <p className="text-xs text-[#52677d]">
                    Học viên: {item.tenHocVien.join(", ")}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => setModal({ mode: "create", pending: item, kyThang })}
                >
                  Đánh giá
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Đã gửi ── */}
      <section aria-labelledby="da-gui-heading">
        <h2
          id="da-gui-heading"
          className="mb-3 text-base font-semibold text-[#172b4d]"
        >
          Đã gửi
        </h2>

        {mineLoading ? (
          <div
            className="flex flex-col gap-3"
            aria-busy="true"
            aria-label="Đang tải đánh giá đã gửi"
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-[140px] animate-pulse rounded-[12px] border border-[#dce4eb] bg-white"
              />
            ))}
          </div>
        ) : mineIsError ? (
          <Notice tone="error" title="Không thể tải đánh giá đã gửi">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{extractApiError(mineErr).message}</span>
              <Button variant="secondary" size="sm" onClick={() => void mineRefetch()}>
                Thử lại
              </Button>
            </div>
          </Notice>
        ) : mineItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-[12px] border border-[#dce4eb] bg-white px-6 py-8 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f5f8fa] text-[#52677d]">
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
            </div>
            {page > 1 ? (
              <>
                <p className="text-sm text-[#52677d]">Trang này không còn dữ liệu.</p>
                <Button variant="secondary" size="sm" onClick={() => setPage(1)}>
                  Về trang 1
                </Button>
              </>
            ) : (
              <p className="text-sm text-[#52677d]">Chưa có đánh giá nào được gửi.</p>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              {mineItems.map((review) => {
                const canEdit = nowMs <= new Date(review.hanSua).getTime();
                return (
                  <article
                    key={review.id}
                    className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4"
                  >
                    {/* Header */}
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex flex-col gap-0.5">
                        <p className="text-sm font-semibold text-[#172b4d]">
                          {review.tenGiaSu}
                          <span className="ml-2 font-normal text-[#52677d]">
                            · {review.maLop} · {review.tenMon}
                          </span>
                        </p>
                        <p className="text-xs text-[#52677d]">
                          Kỳ:{" "}
                          <span className="font-medium text-[#33465c]">
                            {formatKyThang(review.kyThang)}
                          </span>
                          {" · "}Gửi lúc {formatDateTimeVN(review.thoiDiemGui)}
                        </p>
                        <p className="text-xs text-[#52677d]">
                          Hạn sửa:{" "}
                          <span
                            className={
                              canEdit ? "font-medium text-[#33465c]" : "text-[#52677d]"
                            }
                          >
                            {formatDateVN(review.hanSua)}
                          </span>
                          {!canEdit && " (đã hết hạn)"}
                        </p>
                      </div>
                      {canEdit && (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="shrink-0"
                          onClick={() => setModal({ mode: "edit", review })}
                        >
                          Sửa
                        </Button>
                      )}
                    </div>

                    {/* Scores */}
                    <BangDiem danhGia={review} />

                    {/* Nhận xét */}
                    {review.nhanXet && (
                      <p className="rounded-[8px] bg-[#f5f8fa] px-3.5 py-2 text-xs leading-5 text-[#33465c]">
                        <span className="font-semibold text-[#52677d]">Nhận xét: </span>
                        {review.nhanXet}
                      </p>
                    )}

                    {/* Phản hồi gia sư */}
                    {review.phanHoi && (
                      <div className="rounded-[8px] bg-[#eaf7fa] px-3.5 py-2 text-xs leading-5 text-[#116f7c]">
                        <p className="font-semibold">
                          Phản hồi của gia sư
                          {review.thoiDiemPhanHoi && (
                            <span className="ml-1 font-normal text-[#52677d]">
                              · {formatDateTimeVN(review.thoiDiemPhanHoi)}
                            </span>
                          )}
                          :
                        </p>
                        <p className="mt-0.5 text-[#33465c]">{review.phanHoi}</p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="mt-3 flex flex-col items-center justify-between gap-3 sm:flex-row">
                <p className="text-xs tabular-nums text-[#52677d]">
                  Trang {page} / {totalPages} · Tổng {total} đánh giá
                </p>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Trước
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Sau
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Modal */}
      {modal !== null &&
        (modal.mode === "create" ? (
          <DanhGiaModal
            mode="create"
            pending={modal.pending}
            kyThang={modal.kyThang}
            onClose={() => setModal(null)}
            onSuccess={handleSuccess}
          />
        ) : (
          <DanhGiaModal
            mode="edit"
            review={modal.review}
            onClose={() => setModal(null)}
            onSuccess={handleSuccess}
          />
        ))}
    </div>
  );
}
