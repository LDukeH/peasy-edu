"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Clock, Link2, Plus } from "lucide-react";
import {
  TrangThaiLoiMoiKetNoi,
  type DirectConnectionSenderItemDto,
} from "@/api/generated/model";
import {
  getDirectConnectionsListSentQueryKey,
  getDirectConnectionsListTutorsQueryKey,
  useDirectConnectionsCancel,
  useDirectConnectionsListSent,
} from "@/api/generated/peasyApi";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { extractApiError } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { DisclaimerCallout } from "./disclaimer-callout";
import {
  HINH_THUC_HOC_LABEL,
  formatDateTimeVN,
  formatDateVN,
  formatRemaining48h,
} from "./helpers";
import { LockedContactBox } from "./locked-contact-box";
import { ConnectionStatusBadge, VerificationBadge } from "./status-badges";
import { UnlockedContactBox } from "./unlocked-contact-box";

const PAGE_SIZE = 10;

type StatusTabValue = "ALL" | TrangThaiLoiMoiKetNoi;

const STATUS_TABS: { value: StatusTabValue; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: TrangThaiLoiMoiKetNoi.DA_GUI, label: "Chờ phản hồi" },
  { value: TrangThaiLoiMoiKetNoi.DONG_Y, label: "Đã đồng ý" },
  { value: TrangThaiLoiMoiKetNoi.TU_CHOI, label: "Từ chối" },
  { value: TrangThaiLoiMoiKetNoi.HET_HAN, label: "Hết hạn 48h" },
  { value: TrangThaiLoiMoiKetNoi.DA_HUY, label: "Đã hủy" },
];

export function KetNoiDaGuiView() {
  const queryClient = useQueryClient();
  const [statusTab, setStatusTab] = useState<StatusTabValue>("ALL");
  const [page, setPage] = useState(1);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [cancelTarget, setCancelTarget] = useState<DirectConnectionSenderItemDto | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const queryParams = {
    page,
    pageSize: PAGE_SIZE,
    ...(statusTab !== "ALL" ? { trangThai: statusTab } : {}),
  };

  const { data, isLoading, isError, error, refetch } =
    useDirectConnectionsListSent(queryParams);

  const cancelMutation = useDirectConnectionsCancel({
    mutation: {
      onSuccess: (updated) => {
        void queryClient.invalidateQueries({
          queryKey: getDirectConnectionsListSentQueryKey(),
        });
        void queryClient.invalidateQueries({
          queryKey: getDirectConnectionsListTutorsQueryKey(),
        });
        setCancelTarget(null);
        setCancelError(null);
        setActionNotice(
          `Đã hủy lời mời ${updated.ma} tới gia sư ${updated.giaSu.hoTen}. Hạn mức lời mời đang chờ đã được giải phóng.`,
        );
      },
      onError: (err) => {
        setCancelError(extractApiError(err, "Không thể hủy lời mời kết nối.").message);
      },
    },
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const pendingCount = data?.soDangCho ?? 0;
  const pendingLimit = data?.gioiHanDangCho ?? 5;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    setCancelError(null);
    cancelMutation.mutate({ id: cancelTarget.id });
  };

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-5">
      <PageHeader
        title="Lời mời kết nối đã gửi"
        description="Theo dõi trạng thái phản hồi (hạn 48h) và thông tin liên hệ đã mở khóa từ gia sư."
        actions={
          <>
            <Badge
              variant={
                pendingCount >= pendingLimit
                  ? "destructive"
                  : pendingCount > 0
                    ? "warning"
                    : "neutral"
              }
              className="h-10 rounded-[8px] px-3.5 text-xs font-semibold tabular-nums"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "h-1.5 w-1.5 shrink-0 rounded-full",
                  pendingCount >= pendingLimit
                    ? "bg-[#c93b3b]"
                    : pendingCount > 0
                      ? "bg-[#b2730d]"
                      : "bg-[#52677d]",
                )}
              />
              Đang chờ: {pendingCount} / {pendingLimit}
            </Badge>
            <Link
              href="/gia-dinh/tim-gia-su"
              className={cn(buttonClasses("default", false, "default"))}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tìm thêm gia sư
            </Link>
          </>
        }
      />

      {actionNotice && (
        <Notice tone="success" small>
          {actionNotice}
        </Notice>
      )}

      {/* Status filter tabs */}
      <div
        role="tablist"
        aria-label="Lọc lời mời theo trạng thái"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {STATUS_TABS.map((tab) => {
          const active = statusTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setStatusTab(tab.value);
                setPage(1);
              }}
              className={cn(
                "shrink-0 rounded-[8px] border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                active
                  ? "border-[#116f7c] bg-[#116f7c] text-white"
                  : "border-[#dce4eb] bg-white text-[#33465c] hover:bg-[#f5f8fa]",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Content states */}
      {isLoading ? (
        <div
          className="flex flex-col gap-4"
          aria-busy="true"
          aria-label="Đang tải danh sách lời mời đã gửi"
        >
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="flex h-[168px] animate-pulse flex-col justify-between rounded-[12px] border border-[#dce4eb] bg-white p-5"
            >
              <div className="flex items-center gap-3">
                <div className="h-5 w-48 rounded bg-[#eaf0f5]" />
                <div className="h-5 w-24 rounded-full bg-[#eaf0f5]" />
              </div>
              <div className="h-4 w-3/4 rounded bg-[#eaf0f5]" />
              <div className="h-14 w-full rounded-[8px] bg-[#f5f8fa]" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <Notice tone="error" title="Không thể tải danh sách lời mời đã gửi">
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
            <Link2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-semibold text-[#172b4d]">
              {statusTab === "ALL"
                ? "Chưa gửi lời mời kết nối nào"
                : "Không có lời mời nào ở trạng thái này"}
            </h2>
            <p className="max-w-md text-sm text-[#52677d]">
              {statusTab === "ALL"
                ? "Tìm kiếm gia sư phù hợp và gửi lời mời kết nối trực tiếp miễn phí."
                : "Thử chuyển sang tab trạng thái khác hoặc tìm thêm gia sư mới."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {statusTab !== "ALL" && (
              <Button
                variant="secondary"
                onClick={() => {
                  setStatusTab("ALL");
                  setPage(1);
                }}
              >
                Xem tất cả lời mời
              </Button>
            )}
            <Link
              href="/gia-dinh/tim-gia-su"
              className={cn(buttonClasses("default", false, "default"))}
            >
              Tìm gia sư ngay
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-4">
            {items.map((item) => {
              const countdown =
                item.trangThai === TrangThaiLoiMoiKetNoi.DA_GUI
                  ? formatRemaining48h(item.hanPhanHoi, nowMs)
                  : null;
              const rejectReason = item.lyDoTuChoi?.trim() || null;

              return (
                <article
                  key={item.id}
                  className="flex flex-col gap-3.5 rounded-[12px] border border-[#dce4eb] bg-white p-5"
                >
                  {/* Header */}
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[15px] font-semibold leading-5 text-[#172b4d]">
                          <span className="tabular-nums">{item.ma}</span> · {item.giaSu.hoTen}
                        </h2>
                        <VerificationBadge verified={item.giaSu.daXacMinhHoSo} />
                        <ConnectionStatusBadge status={item.trangThai} />
                      </div>

                      <p className="text-xs leading-[18px] text-[#52677d]">
                        Môn: <span className="font-medium text-[#33465c]">{item.monHoc.ten}</span>{" "}
                        ({item.capLop}) · Hình thức:{" "}
                        <span className="font-medium text-[#33465c]">
                          {HINH_THUC_HOC_LABEL[item.hinhThuc]}
                        </span>{" "}
                        · Khung giờ:{" "}
                        <span className="font-medium text-[#33465c]">
                          {item.khungGioMongMuon}
                        </span>
                      </p>

                      {/* Status-specific timestamp / countdown */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-[18px] text-[#52677d]">
                        {item.trangThai === TrangThaiLoiMoiKetNoi.DONG_Y && (
                          <span>
                            Mở khóa lúc{" "}
                            <span className="font-medium text-[#166534] tabular-nums">
                              {formatDateTimeVN(item.thoiDiemMoKhoa ?? item.thoiDiemPhanHoi)}
                            </span>
                          </span>
                        )}
                        {item.trangThai === TrangThaiLoiMoiKetNoi.DA_GUI && countdown && (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 font-medium tabular-nums",
                              countdown.isUrgent ? "text-[#7a440a]" : "text-[#33465c]",
                            )}
                          >
                            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            Hạn phản hồi: {countdown.label}
                          </span>
                        )}
                        {item.trangThai === TrangThaiLoiMoiKetNoi.TU_CHOI && (
                          <span>
                            Gửi ngày {formatDateVN(item.thoiDiemGui)}
                            {item.thoiDiemPhanHoi
                              ? ` · Từ chối lúc ${formatDateTimeVN(item.thoiDiemPhanHoi)}`
                              : ""}
                          </span>
                        )}
                        {item.trangThai === TrangThaiLoiMoiKetNoi.HET_HAN && (
                          <span>
                            Quá hạn 48 giờ chưa phản hồi (đã tự động giải phóng quota).
                          </span>
                        )}
                        {item.trangThai === TrangThaiLoiMoiKetNoi.DA_HUY && (
                          <span>
                            Đã hủy lúc {formatDateTimeVN(item.thoiDiemPhanHoi ?? item.thoiDiemGui)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action button for pending */}
                    {item.trangThai === TrangThaiLoiMoiKetNoi.DA_GUI && (
                      <div className="shrink-0">
                        <Button
                          variant="destructive-outline"
                          size="sm"
                          onClick={() => {
                            setCancelError(null);
                            setCancelTarget(item);
                          }}
                        >
                          Hủy lời mời
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Optional sender message */}
                  {item.loiNhan?.trim() && (
                    <p className="rounded-[8px] bg-[#f5f8fa] px-3.5 py-2 text-xs leading-5 text-[#33465c]">
                      <span className="font-semibold text-[#52677d]">Lời nhắn đã gửi: </span>
                      {item.loiNhan}
                    </p>
                  )}

                  {/* Body by status */}
                  {item.trangThai === TrangThaiLoiMoiKetNoi.DONG_Y && (
                    <div className="flex flex-col gap-3">
                      {item.lienHeGiaSu && (
                        <UnlockedContactBox contact={item.lienHeGiaSu} />
                      )}
                      <DisclaimerCallout text={item.mienTruTrachNhiem} />
                    </div>
                  )}

                  {item.trangThai === TrangThaiLoiMoiKetNoi.DA_GUI && (
                    <LockedContactBox />
                  )}

                  {item.trangThai === TrangThaiLoiMoiKetNoi.TU_CHOI && rejectReason && (
                    <div className="rounded-[8px] bg-[#fdeeee] px-3.5 py-2.5 text-xs leading-5 text-[#9f2424]">
                      <span className="font-semibold">Lý do từ chối: </span>
                      &ldquo;{rejectReason}&rdquo;
                    </div>
                  )}

                  {(item.trangThai === TrangThaiLoiMoiKetNoi.HET_HAN ||
                    item.trangThai === TrangThaiLoiMoiKetNoi.DA_HUY) && (
                    <div>
                      <Link
                        href="/gia-dinh/tim-gia-su"
                        className={cn(buttonClasses("secondary", false, "sm"))}
                      >
                        Tìm gia sư khác
                      </Link>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
              <p className="text-xs text-[#52677d] tabular-nums">
                Trang {page} / {totalPages} · Tổng {total} lời mời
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

      {/* Cancel confirm modal */}
      {cancelTarget && (
        <ConfirmDialog
          title="Hủy lời mời kết nối?"
          description={
            <>
              Bạn chắc chắn muốn hủy lời mời{" "}
              <strong className="text-[#172b4d]">{cancelTarget.ma}</strong> gửi tới gia sư{" "}
              <strong className="text-[#172b4d]">{cancelTarget.giaSu.hoTen}</strong>? Sau khi
              hủy, hạn mức lời mời đang chờ sẽ được giải phóng ngay.
            </>
          }
          confirmLabel="Xác nhận hủy lời mời"
          cancelLabel="Giữ lại"
          tone="destructive"
          isLoading={cancelMutation.isPending}
          errorMessage={cancelError ?? undefined}
          onConfirm={handleConfirmCancel}
          onClose={() => {
            if (!cancelMutation.isPending) {
              setCancelTarget(null);
              setCancelError(null);
            }
          }}
        />
      )}
    </div>
  );
}
