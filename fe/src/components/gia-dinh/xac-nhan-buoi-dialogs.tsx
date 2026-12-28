"use client";

import React, { useEffect, useId, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useSessionsConfirm } from "@/api/generated/peasyApi";
import {
  PhanHoiXacNhanPhuHuynh,
  TrangThaiBuoiHoc,
  TrangThaiDiemDanh,
  TrangThaiXacNhanBuoiHoc,
} from "@/api/generated/model";
import { isMockingEnabled } from "@/mocks/init";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { getApiErrorInfo } from "@/lib/matching-helpers";
import { cn } from "@/lib/utils";
import {
  invalidateSessionRelatedQueries,
  useBuoiHocApiDetail,
  type BuoiHocApiRecord,
} from "@/lib/buoi-hoc/api";
import {
  TRANG_THAI_DIEM_DANH_LABEL,
  heSoHocPhiTheoDiemDanh,
  vnd,
} from "@/lib/buoi-hoc/data";
import {
  giaDinhPhanHoiSaiSotBuoi,
  giaDinhXacNhanBuoiDaHoc,
} from "@/lib/buoi-hoc/store";

export type FamilySessionDialogMode = "d01" | "d02";

export function FamilySessionConfirmModal({
  session,
  mode,
  phuHuynhTen,
  onSwitchMode,
  onClose,
  onCompleted,
}: {
  session: BuoiHocApiRecord;
  mode: FamilySessionDialogMode;
  phuHuynhTen: string;
  onSwitchMode: (next: FamilySessionDialogMode) => void;
  onClose: () => void;
  onCompleted?: (message: string) => void;
}) {
  const titleId = useId();
  const queryClient = useQueryClient();
  const confirmMutation = useSessionsConfirm();
  const { session: hydrated } = useBuoiHocApiDetail(session);
  const activeSession = hydrated ?? session;

  const [noiDungPhanDoi, setNoiDungPhanDoi] = useState(
    activeSession.noiDungPhanDoi ??
      (isMockingEnabled && activeSession.id === 207
        ? "Gia đình ghi nhận Nam học 60 phút (18:30–19:30), không phải 90 phút. Nhờ trung tâm kiểm tra lại thời lượng."
        : ""),
  );
  const [phanDoiError, setPhanDoiError] = useState("");
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !confirmMutation.isPending) {
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [confirmMutation.isPending, onClose]);

  const studentShort =
    activeSession.hocVienTen.split(" ").slice(-1)[0] ?? activeSession.hocVienTen;
  const firstStudent = activeSession.students[0];
  const heSo =
    firstStudent?.heSoTinhPhi ??
    heSoHocPhiTheoDiemDanh(activeSession.diemDanh ?? TrangThaiDiemDanh.CO_MAT);
  const donGia = firstStudent?.donGiaSnapshot ?? activeSession.donGiaHocPhi;
  const hocPhiBuoi = Math.round((donGia * heSo) / 100);
  const diemDanhLabel =
    TRANG_THAI_DIEM_DANH_LABEL[activeSession.diemDanh ?? TrangThaiDiemDanh.CO_MAT];
  const isAwaitingTutorAttendance =
    !isMockingEnabled &&
    activeSession.trangThaiBuoi !== TrangThaiBuoiHoc.DA_DIEN_RA;
  const canSubmitAction =
    isMockingEnabled ||
    (activeSession.trangThaiBuoi === TrangThaiBuoiHoc.DA_DIEN_RA &&
      (activeSession.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN ||
        activeSession.trangThaiXacNhan === null));

  const summaryText =
    isMockingEnabled &&
    activeSession.id === 207 &&
    activeSession.noiDungDaDay.startsWith("Nhóm hạng tử để phân tích đa thức thành nhân tử")
      ? "Nhóm hạng tử để phân tích đa thức thành nhân tử. Nam có mặt, hoàn thành 8/10 bài độc lập; cần tiếp tục chú ý đổi dấu."
      : [activeSession.mucTieuBuoiHoc, activeSession.noiDungDaDay, activeSession.tienBoHocVien]
          .filter(Boolean)
          .join(" ") ||
        "Gia sư đã cập nhật điểm danh và báo cáo nội dung buổi học.";

  const handleConfirmD01 = async () => {
    setApiError(null);
    if (!isMockingEnabled) {
      try {
        // W4-C1: Khi hanhDong = DA_XAC_NHAN tuyệt đối không gửi noiDungPhanDoi
        await confirmMutation.mutateAsync({
          id: activeSession.id,
          data: { hanhDong: PhanHoiXacNhanPhuHuynh.DA_XAC_NHAN },
        });
        await invalidateSessionRelatedQueries(queryClient, {
          sessionId: activeSession.id,
          classId: activeSession.lopId,
        });
        onCompleted?.(
          `Đã xác nhận ${activeSession.hocVienTen} hoàn thành Buổi ${activeSession.soBuoi} (${activeSession.lopMa} · ${activeSession.ngayText}).`,
        );
        onClose();
      } catch (err) {
        setApiError(getApiErrorInfo(err).message);
      }
      return;
    }

    giaDinhXacNhanBuoiDaHoc(activeSession.id, phuHuynhTen);
    onCompleted?.(
      `Đã xác nhận ${activeSession.hocVienTen} hoàn thành Buổi ${activeSession.soBuoi} (${activeSession.lopMa} · ${activeSession.ngayText}).`,
    );
    onClose();
  };

  const handleSubmitD02 = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    const clean = noiDungPhanDoi.trim();
    if (clean.length < 5) {
      setPhanDoiError("Vui lòng nhập nội dung cần điều chỉnh (tối thiểu 5 ký tự).");
      return;
    }
    if (clean.length > 1000) {
      setPhanDoiError("Nội dung phản hồi tối đa 1000 ký tự.");
      return;
    }

    if (!isMockingEnabled) {
      try {
        await confirmMutation.mutateAsync({
          id: activeSession.id,
          data: {
            hanhDong: PhanHoiXacNhanPhuHuynh.PHAN_DOI,
            noiDungPhanDoi: clean,
          },
        });
        await invalidateSessionRelatedQueries(queryClient, {
          sessionId: activeSession.id,
          classId: activeSession.lopId,
        });
        onCompleted?.(
          `Đã gửi phản hồi thông tin Buổi ${activeSession.soBuoi} (${activeSession.lopMa}). Trung tâm sẽ đối chiếu với gia sư.`,
        );
        onClose();
      } catch (err) {
        setApiError(getApiErrorInfo(err).message);
      }
      return;
    }

    giaDinhPhanHoiSaiSotBuoi(activeSession.id, clean, phuHuynhTen);
    onCompleted?.(
      `Đã gửi phản hồi thông tin Buổi ${activeSession.soBuoi} (${activeSession.lopMa}). Trung tâm sẽ đối chiếu với gia sư.`,
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#102544]/80 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !confirmMutation.isPending) onClose();
      }}
    >
      {mode === "d01" ? (
        /* ======================== D01 · Gia đình · Xác nhận buổi đã học ======================== */
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="flex w-full max-w-[540px] flex-col gap-4 rounded-[14px] bg-white p-6 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <h2 id={titleId} className="text-lg font-bold leading-7 text-[#10213a]">
              Xác nhận {studentShort} đã học buổi {activeSession.soBuoi}?
            </h2>
            <button
              type="button"
              disabled={confirmMutation.isPending}
              onClick={onClose}
              aria-label="Đóng hộp thoại"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-[#52677d] hover:bg-[#eaf0f5] hover:text-[#172b4d] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="border-b border-[#e5ecf2] pb-3.5 text-xs text-[#52677d]">
            {phuHuynhTen} · Phụ huynh của {activeSession.hocVienTen}
          </p>

          {apiError && (
            <Notice tone="error" title="Không thể xác nhận buổi học">
              {apiError}
            </Notice>
          )}
          {isAwaitingTutorAttendance && (
            <Notice tone="info" small title="Chờ gia sư điểm danh">
              Buổi học cần gia sư hoàn tất điểm danh trước khi gia đình xác nhận.
            </Notice>
          )}

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div className="flex flex-col gap-0.5">
              <dt className="text-[#52677d]">Lớp / gia sư</dt>
              <dd className="text-sm font-bold text-[#10213a]">
                {activeSession.lopMa} · {activeSession.giaSuTen}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-[#52677d]">Ngày học</dt>
              <dd className="text-sm font-bold text-[#10213a]">{activeSession.ngayText}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-[#52677d]">Giờ thực tế</dt>
              <dd className="text-sm font-bold text-[#10213a]">
                {activeSession.gioBatDau}–{activeSession.gioKetThuc} · Đủ{" "}
                {activeSession.thoiLuongPhut} phút
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-[#52677d]">Điểm danh</dt>
              <dd className="text-sm font-bold text-[#10213a]">{diemDanhLabel}</dd>
            </div>
          </dl>

          <p className="text-xs leading-5 text-[#33465c]">{summaryText}</p>

          <div className="rounded-[10px] bg-[#dff3f6] px-4 py-3 text-xs leading-5 text-[#116f7c]">
            <p className="font-bold">
              {donGia > 0
                ? `${vnd(hocPhiBuoi)} sẽ được tính vào kỳ học phí ${activeSession.kyHocPhiText}`
                : `Buổi học được tính vào kỳ học phí ${activeSession.kyHocPhiText}`}
            </p>
            <p>Buổi học đủ điều kiện tính phí sau khi xác nhận; không thu tiền ngay tại bước này.</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {canSubmitAction ? (
              <button
                type="button"
                disabled={confirmMutation.isPending}
                onClick={() => onSwitchMode("d02")}
                className="px-1 py-1.5 text-xs font-bold text-[#116f7c] hover:underline cursor-pointer"
              >
                Phản hồi sai sót
              </button>
            ) : (
              <span />
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <Button
                type="button"
                variant="secondary"
                disabled={confirmMutation.isPending}
                onClick={onClose}
              >
                {canSubmitAction ? "Hủy" : "Đóng"}
              </Button>
              {canSubmitAction && (
                <Button
                  type="button"
                  isLoading={confirmMutation.isPending}
                  onClick={handleConfirmD01}
                >
                  Xác nhận đã học
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* =================== D02 · Gia đình · Thông tin buổi học chưa đúng =================== */
        <form
          onSubmit={handleSubmitD02}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="flex w-full max-w-[540px] flex-col gap-4 rounded-[14px] bg-white p-6 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id={titleId} className="text-lg font-bold leading-7 text-[#10213a]">
              Phản hồi thông tin buổi học
            </h2>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={confirmMutation.isPending}
              onClick={onClose}
            >
              Đóng
            </Button>
          </div>

          <div className="flex flex-col gap-0.5 text-xs text-[#52677d]">
            <p>
              {activeSession.lopMa} · Buổi {activeSession.soBuoi} · {activeSession.ngayText}
            </p>
            <p>
              {activeSession.hocVienTen} · Gia sư {activeSession.giaSuTen}
            </p>
          </div>

          {apiError && (
            <Notice tone="error" title="Không thể gửi phản hồi">
              {apiError}
            </Notice>
          )}

          <div className="rounded-[8px] bg-[#dff3f6] px-4 py-2.5 text-xs font-bold text-[#116f7c]">
            Báo cáo hiện tại: {activeSession.gioBatDau}–{activeSession.gioKetThuc} ·{" "}
            {activeSession.thoiLuongPhut} phút · {diemDanhLabel}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="d02-noi-dung-phan-doi"
              className="text-xs font-bold text-[#10213a]"
            >
              Nội dung cần điều chỉnh *
            </label>
            <textarea
              id="d02-noi-dung-phan-doi"
              rows={3}
              value={noiDungPhanDoi}
              aria-invalid={!!phanDoiError}
              placeholder="Ví dụ: Gia đình ghi nhận Nam học 60 phút (18:30–19:30), không phải 90 phút. Nhờ trung tâm kiểm tra lại thời lượng."
              onChange={(e) => {
                setNoiDungPhanDoi(e.target.value);
                if (phanDoiError) setPhanDoiError("");
              }}
              className={cn(
                "w-full rounded-[8px] bg-white p-3.5 text-xs leading-5 text-[#172b4d] placeholder:text-[#8594a8] focus:outline-none",
                phanDoiError
                  ? "border-[1.5px] border-[#c93b3b] focus:border-[#c93b3b]"
                  : "border border-[#dce4eb] focus:border-[#116f7c]",
              )}
            />
            {phanDoiError && (
              <p role="alert" className="text-xs font-medium text-[#c93b3b]">
                {phanDoiError}
              </p>
            )}
          </div>

          <p className="text-xs text-[#52677d]">
            Phản hồi này chưa xác nhận buổi học. Trung tâm sẽ đối chiếu với gia sư.
          </p>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <Button
              type="button"
              variant="secondary"
              disabled={confirmMutation.isPending}
              onClick={() => onSwitchMode("d01")}
            >
              Quay lại xác nhận
            </Button>
            <Button
              type="submit"
              isLoading={confirmMutation.isPending}
            >
              Gửi phản hồi
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
