"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Star } from "lucide-react";
import type { TutorReviewDto } from "@/api/generated/model";
import {
  getTutorReviewsFindReceivedQueryKey,
  useTutorReviewsFindReceived,
  useTutorReviewsRespond,
} from "@/api/generated/peasyApi";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { extractApiError } from "@/lib/api-error";
import { formatDateTimeVN } from "@/components/ket-noi/helpers";
import { formatKyThang } from "@/lib/tai-chinh/data";
import { BangDiem } from "./diem-danh-gia";

const PAGE_SIZE = 10;

function PhanHoiModal({
  review,
  onClose,
}: {
  review: TutorReviewDto;
  /** Parent always refetches on close (success or dismiss after error). */
  onClose: () => void;
}) {
  const [phanHoi, setPhanHoi] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const respondMutation = useTutorReviewsRespond({
    mutation: {
      onSuccess: onClose,
      onError: (err) => {
        // Keep typed text; show server message (409 included)
        setSubmitError(
          extractApiError(err, "Không thể gửi phản hồi. Vui lòng thử lại.").message,
        );
      },
    },
  });

  const isPending = respondMutation.isPending;

  const handleSubmit = () => {
    if (!phanHoi.trim()) {
      setFieldError("Vui lòng nhập phản hồi.");
      return;
    }
    setFieldError(null);
    setSubmitError(null);
    respondMutation.mutate({ id: review.id, data: { phanHoi: phanHoi.trim() } });
  };

  return (
    <Modal
      title={`Phản hồi đánh giá – ${formatKyThang(review.kyThang)}`}
      onClose={onClose}
      disableClose={isPending}
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-[#52677d]">
          Lớp: <span className="font-medium text-[#33465c]">{review.maLop}</span>
          {" · "}Môn: <span className="font-medium text-[#33465c]">{review.tenMon}</span>
          {" · "}Kỳ:{" "}
          <span className="font-medium text-[#33465c]">{formatKyThang(review.kyThang).toLowerCase()}</span>
        </p>

        <p className="rounded-[8px] border border-[#b2730d]/25 bg-[#fff7de] px-3 py-2 text-xs font-medium text-[#7a440a]">
          Phản hồi không thể chỉnh sửa sau khi gửi.
        </p>

        <div className="flex flex-col gap-1">
          <TextareaField
            variant="dialog"
            label="Phản hồi"
            placeholder="Nhập phản hồi của bạn…"
            rows={4}
            maxLength={1000}
            value={phanHoi}
            onChange={(e) => {
              setPhanHoi(e.target.value);
              if (fieldError) setFieldError(null);
            }}
            error={fieldError ?? undefined}
            disabled={isPending}
          />
          <p className="self-end text-xs tabular-nums text-[#52677d]">
            {phanHoi.length}/1000 ký tự
          </p>
        </div>

        {submitError && (
          <p
            role="alert"
            className="rounded-[8px] border border-[#c93b3b]/30 bg-[#fdeeee] px-3 py-2 text-xs font-medium text-[#9f2424]"
          >
            {submitError}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2.5 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Hủy
          </Button>
          <Button onClick={handleSubmit} isLoading={isPending}>
            Gửi phản hồi
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function DanhGiaNhanDuocView() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [modalReview, setModalReview] = useState<TutorReviewDto | null>(null);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useTutorReviewsFindReceived({ page, pageSize: PAGE_SIZE });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Always refetch when modal closes (handles 409 "already responded elsewhere" case)
  const handleModalClose = () => {
    setModalReview(null);
    void queryClient.invalidateQueries({
      queryKey: getTutorReviewsFindReceivedQueryKey(),
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-6">
      <PageHeader
        title="Đánh giá của tôi"
        description="Xem và phản hồi các đánh giá phụ huynh gửi về bạn."
      />

      {isLoading ? (
        <div
          className="flex flex-col gap-3"
          aria-busy="true"
          aria-label="Đang tải đánh giá nhận được"
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-[160px] animate-pulse rounded-[12px] border border-[#dce4eb] bg-white"
            />
          ))}
        </div>
      ) : isError ? (
        <Notice tone="error" title="Không thể tải đánh giá nhận được">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{extractApiError(error).message}</span>
            <Button variant="secondary" size="sm" onClick={() => void refetch()}>
              Thử lại
            </Button>
          </div>
        </Notice>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-[12px] border border-[#dce4eb] bg-white px-6 py-8 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f5f8fa] text-[#52677d]">
            <Star className="h-5 w-5" aria-hidden="true" />
          </div>
          {page > 1 ? (
            <>
              <p className="text-sm text-[#52677d]">Trang này không còn dữ liệu.</p>
              <Button variant="secondary" size="sm" onClick={() => setPage(1)}>
                Về trang 1
              </Button>
            </>
          ) : (
            <p className="text-sm text-[#52677d]">Chưa có đánh giá nào được gửi cho bạn.</p>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            {items.map((review) => (
              <article
                key={review.id}
                className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4"
              >
                {/* Header */}
                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex flex-col gap-0.5">
                    <p className="text-sm font-semibold text-[#172b4d]">
                      {review.maLop}
                      <span className="ml-2 font-normal text-[#52677d]">
                        · {review.tenMon}
                      </span>
                    </p>
                    <p className="text-xs text-[#52677d]">
                      Kỳ:{" "}
                      <span className="font-medium text-[#33465c]">
                        {formatKyThang(review.kyThang).toLowerCase()}
                      </span>
                      {" · "}Nhận lúc {formatDateTimeVN(review.thoiDiemGui)}
                    </p>
                  </div>
                  {review.phanHoi === null && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="shrink-0"
                      onClick={() => setModalReview(review)}
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      Phản hồi
                    </Button>
                  )}
                </div>

                {/* Scores */}
                <BangDiem danhGia={review} />

                {/* Nhận xét */}
                {review.nhanXet && (
                  <p className="whitespace-pre-wrap break-words rounded-[8px] bg-[#f5f8fa] px-3.5 py-2 text-xs leading-5 text-[#33465c]">
                    <span className="font-semibold text-[#52677d]">Nhận xét: </span>
                    {review.nhanXet}
                  </p>
                )}

                {/* Phản hồi */}
                {review.phanHoi && (
                  <div className="rounded-[8px] bg-[#eaf7fa] px-3.5 py-2 text-xs leading-5 text-[#116f7c]">
                    <p className="font-semibold">
                      Phản hồi của bạn
                      {review.thoiDiemPhanHoi && (
                        <span className="ml-1 font-normal text-[#52677d]">
                          · {formatDateTimeVN(review.thoiDiemPhanHoi)}
                        </span>
                      )}
                      :
                    </p>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-[#33465c]">
                      {review.phanHoi}
                    </p>
                  </div>
                )}
              </article>
            ))}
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

      {modalReview !== null && (
        <PhanHoiModal review={modalReview} onClose={handleModalClose} />
      )}
    </div>
  );
}
