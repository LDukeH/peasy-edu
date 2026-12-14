"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Clock, Link2, Settings } from "lucide-react";
import {
  HanhDongPhanHoiKetNoi,
  LoaiNguoiGuiKetNoi,
  TrangThaiLoiMoiKetNoi,
  type DirectConnectionTutorItemDto,
} from "@/api/generated/model";
import {
  getDirectConnectionsListReceivedQueryKey,
  useDirectConnectionsListReceived,
  useDirectConnectionsRespond,
} from "@/api/generated/peasyApi";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { DisclaimerCallout } from "@/components/ket-noi/disclaimer-callout";
import {
  HINH_THUC_HOC_LABEL,
  formatDateTimeVN,
  formatDateVN,
  formatRemaining48h,
} from "@/components/ket-noi/helpers";
import { LockedContactBox } from "@/components/ket-noi/locked-contact-box";
import { ConnectionStatusBadge } from "@/components/ket-noi/status-badges";
import { UnlockedContactBox } from "@/components/ket-noi/unlocked-contact-box";
import { extractApiError } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { isMockingEnabled } from "@/mocks/init";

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

const SENDER_TYPE_LABEL: Record<LoaiNguoiGuiKetNoi, string> = {
  [LoaiNguoiGuiKetNoi.PHU_HUYNH]: "Phụ huynh",
  [LoaiNguoiGuiKetNoi.HOC_VIEN]: "Học viên",
};

export function LoiMoiTrucTiepTab() {
  const queryClient = useQueryClient();
  const [statusTab, setStatusTab] = useState<StatusTabValue>("ALL");
  const [page, setPage] = useState(1);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [acceptingId, setAcceptingId] = useState<number | null>(null);
  const [rejectTarget, setRejectTarget] = useState<DirectConnectionTutorItemDto | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const queryParams = {
    page,
    pageSize: PAGE_SIZE,
    ...(statusTab !== "ALL" ? { trangThai: statusTab } : {}),
  };

  const { data, isLoading, isError, error, refetch } = useDirectConnectionsListReceived(
    queryParams,
    { query: { enabled: !isMockingEnabled } },
  );

  const respondMutation = useDirectConnectionsRespond({
    mutation: {
      onSuccess: (updated, variables) => {
        void queryClient.invalidateQueries({
          queryKey: getDirectConnectionsListReceivedQueryKey(),
        });
        setAcceptingId(null);

        if (variables.data.hanhDong === HanhDongPhanHoiKetNoi.DONG_Y) {
          setActionNotice({
            tone: "success",
            message: `Đã đồng ý lời mời ${updated.ma} từ ${updated.nguoiGui.hoTen}. Thông tin liên hệ đã được mở khóa hai chiều.`,
          });
        } else {
          setRejectTarget(null);
          setRejectReason("");
          setRejectError(null);
          setActionNotice({
            tone: "success",
            message: `Đã từ chối lời mời ${updated.ma} từ ${updated.nguoiGui.hoTen}.`,
          });
        }
      },
      onError: (err, variables) => {
        const message = extractApiError(
          err,
          "Không thể phản hồi lời mời kết nối. Lời mời có thể đã quá hạn 48 giờ hoặc đã được xử lý.",
        ).message;
        setAcceptingId(null);

        if (variables.data.hanhDong === HanhDongPhanHoiKetNoi.TU_CHOI) {
          setRejectError(message);
        } else {
          setActionNotice({ tone: "error", message });
        }
      },
    },
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handleAccept = (item: DirectConnectionTutorItemDto) => {
    setActionNotice(null);
    setAcceptingId(item.id);
    respondMutation.mutate({
      id: item.id,
      data: { hanhDong: HanhDongPhanHoiKetNoi.DONG_Y },
    });
  };

  const handleOpenReject = (item: DirectConnectionTutorItemDto) => {
    setActionNotice(null);
    setRejectError(null);
    setRejectReason("");
    setRejectTarget(item);
  };

  const handleConfirmReject = () => {
    if (!rejectTarget) return;
    setRejectError(null);
    const trimmed = rejectReason.trim();
    respondMutation.mutate({
      id: rejectTarget.id,
      data: {
        hanhDong: HanhDongPhanHoiKetNoi.TU_CHOI,
        ...(trimmed ? { lyDoTuChoi: trimmed } : {}),
      },
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {actionNotice && (
        <Notice tone={actionNotice.tone} small>
          {actionNotice.message}
        </Notice>
      )}

      {/* Status sub-filters */}
      <div
        role="tablist"
        aria-label="Lọc lời mời kết nối trực tiếp theo trạng thái"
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
                "shrink-0 cursor-pointer whitespace-nowrap rounded-[8px] border px-3.5 py-2 text-xs font-semibold transition-colors",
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
          aria-label="Đang tải danh sách lời mời kết nối trực tiếp"
        >
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="flex h-[184px] animate-pulse flex-col justify-between rounded-[12px] border border-[#dce4eb] bg-white p-5"
            >
              <div className="flex flex-wrap items-center gap-3">
                <div className="h-5 w-52 rounded bg-[#eaf0f5]" />
                <div className="h-5 w-20 rounded-full bg-[#eaf0f5]" />
                <div className="h-5 w-28 rounded-full bg-[#eaf0f5]" />
              </div>
              <div className="h-4 w-3/4 rounded bg-[#eaf0f5]" />
              <div className="h-16 w-full rounded-[8px] bg-[#f5f8fa]" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <Notice tone="error" title="Không thể tải lời mời kết nối trực tiếp">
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
                ? "Chưa có lời mời kết nối trực tiếp"
                : "Không có lời mời nào ở trạng thái này"}
            </h2>
            <p className="max-w-md text-sm text-[#52677d]">
              {statusTab === "ALL"
                ? "Hãy kiểm tra công tắc Cho phép tự kết nối trực tiếp tại trang Hồ sơ của tôi để phụ huynh và học viên có thể tìm thấy bạn."
                : "Thử chuyển sang tab trạng thái khác hoặc kiểm tra cài đặt nhận kết nối tại Hồ sơ của tôi."}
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
                Xem tất cả
              </Button>
            )}
            <Link
              href="/gia-su/ho-so"
              className={cn(buttonClasses("outline", false, "default"))}
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              Kiểm tra cài đặt tại Hồ sơ
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-4">
            {items.map((item) => {
              const senderRoleLabel = SENDER_TYPE_LABEL[item.nguoiGui.loaiNguoiGui];
              const countdown =
                item.trangThai === TrangThaiLoiMoiKetNoi.DA_GUI
                  ? formatRemaining48h(item.hanPhanHoi, nowMs)
                  : null;
              const isAcceptingThis =
                respondMutation.isPending && acceptingId === item.id;
              const isBusy = respondMutation.isPending;
              const rejectReasonText = item.lyDoTuChoi?.trim() || null;

              return (
                <article
                  key={item.id}
                  className="flex flex-col gap-3.5 rounded-[12px] border border-[#dce4eb] bg-white p-4 sm:p-5"
                >
                  {/* Header row */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[15px] font-semibold leading-5 text-[#172b4d]">
                          <span className="tabular-nums">{item.ma}</span> · {senderRoleLabel}:{" "}
                          {item.nguoiGui.hoTen}
                        </h2>
                        <Badge
                          variant="info"
                          className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                        >
                          {senderRoleLabel}
                        </Badge>
                        <ConnectionStatusBadge status={item.trangThai} />
                      </div>

                      <p className="text-xs leading-[18px] text-[#52677d]">
                        Môn:{" "}
                        <span className="font-medium text-[#33465c]">{item.monHoc.ten}</span>{" "}
                        ({item.capLop}) · Hình thức:{" "}
                        <span className="font-medium text-[#33465c]">
                          {HINH_THUC_HOC_LABEL[item.hinhThuc]}
                        </span>{" "}
                        · Khung giờ:{" "}
                        <span className="font-medium text-[#33465c]">
                          {item.khungGioMongMuon}
                        </span>
                      </p>

                      {/* Status timestamp / countdown */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-[18px] text-[#52677d]">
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
                        {item.trangThai === TrangThaiLoiMoiKetNoi.DONG_Y && (
                          <span>
                            Đã mở khóa lúc{" "}
                            <span className="font-medium text-[#166534] tabular-nums">
                              {formatDateTimeVN(item.thoiDiemMoKhoa ?? item.thoiDiemPhanHoi)}
                            </span>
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
                          <span>Quá hạn 48 giờ chưa phản hồi.</span>
                        )}
                        {item.trangThai === TrangThaiLoiMoiKetNoi.DA_HUY && (
                          <span>
                            Người gửi đã hủy lúc{" "}
                            {formatDateTimeVN(item.thoiDiemPhanHoi ?? item.thoiDiemGui)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action buttons for pending invitations */}
                    {item.trangThai === TrangThaiLoiMoiKetNoi.DA_GUI && (
                      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:shrink-0">
                        <Button
                          variant="destructive-outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleOpenReject(item)}
                          className="w-full sm:w-auto"
                        >
                          Từ chối
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          disabled={isBusy}
                          isLoading={isAcceptingThis}
                          onClick={() => handleAccept(item)}
                          className="w-full sm:w-auto"
                        >
                          Đồng ý &amp; Mở khóa liên hệ
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Optional message from sender */}
                  {item.loiNhan?.trim() && (
                    <p className="rounded-[8px] bg-[#f5f8fa] px-3.5 py-2.5 text-xs leading-5 text-[#33465c]">
                      <span className="font-semibold text-[#52677d]">
                        Lời nhắn từ {senderRoleLabel.toLowerCase()}:{" "}
                      </span>
                      &ldquo;{item.loiNhan.trim()}&rdquo;
                    </p>
                  )}

                  {/* Body by status */}
                  {item.trangThai === TrangThaiLoiMoiKetNoi.DA_GUI && (
                    <LockedContactBox description="SĐT, Zalo và Email sẽ mở khóa sau khi bạn đồng ý lời mời kết nối." />
                  )}

                  {item.trangThai === TrangThaiLoiMoiKetNoi.DONG_Y && (
                    <div className="flex flex-col gap-3">
                      {item.lienHeNguoiGui && (
                        <UnlockedContactBox contact={item.lienHeNguoiGui} />
                      )}
                      <DisclaimerCallout text={item.mienTruTrachNhiem} />
                    </div>
                  )}

                  {item.trangThai === TrangThaiLoiMoiKetNoi.TU_CHOI && rejectReasonText && (
                    <div className="rounded-[8px] bg-[#fdeeee] px-3.5 py-2.5 text-xs leading-5 text-[#9f2424]">
                      <span className="font-semibold">Lý do từ chối: </span>
                      &ldquo;{rejectReasonText}&rdquo;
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

      {/* Reject modal with optional lyDoTuChoi (max 500 chars) */}
      {rejectTarget && (
        <ConfirmDialog
          title="Từ chối lời mời kết nối?"
          description={
            <>
              Bạn muốn từ chối lời mời{" "}
              <strong className="text-[#172b4d]">{rejectTarget.ma}</strong> từ{" "}
              <strong className="text-[#172b4d]">{rejectTarget.nguoiGui.hoTen}</strong> (môn{" "}
              {rejectTarget.monHoc.ten} · {rejectTarget.capLop})? Thông tin liên hệ của hai bên
              sẽ không được mở khóa.
            </>
          }
          confirmLabel="Xác nhận từ chối"
          cancelLabel="Quay lại"
          tone="destructive"
          isLoading={respondMutation.isPending}
          errorMessage={rejectError ?? undefined}
          reasonField={{
            label: "Lý do từ chối (tùy chọn)",
            placeholder: "Ví dụ: Hiện tại lịch dạy khung giờ này đã kín...",
            value: rejectReason,
            onChange: setRejectReason,
            maxLength: 500,
          }}
          onConfirm={handleConfirmReject}
          onClose={() => {
            if (!respondMutation.isPending) {
              setRejectTarget(null);
              setRejectError(null);
            }
          }}
        />
      )}
    </div>
  );
}
