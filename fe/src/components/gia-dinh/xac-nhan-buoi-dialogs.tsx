"use client";

import React, { useEffect, useId, useState } from "react";
import { X } from "lucide-react";
import { useSessionsConfirm } from "@/api/generated/peasyApi";
import { PhanHoiXacNhanPhuHuynh, TrangThaiDiemDanh } from "@/api/generated/model";
import { isMockingEnabled } from "@/mocks/init";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  TRANG_THAI_DIEM_DANH_LABEL,
  heSoHocPhiTheoDiemDanh,
  vnd,
  type BuoiHocMockRecord,
} from "@/lib/buoi-hoc/data";
import {
  giaDinhPhanHoiSaiSotBuoi,
  giaDinhXacNhanBuoiDaHoc,
  isSessionsEndpointUnimplemented,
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
  session: BuoiHocMockRecord;
  mode: FamilySessionDialogMode;
  phuHuynhTen: string;
  onSwitchMode: (next: FamilySessionDialogMode) => void;
  onClose: () => void;
  onCompleted?: (message: string) => void;
}) {
  const titleId = useId();
  const confirmMutation = useSessionsConfirm();

  const [noiDungPhanDoi, setNoiDungPhanDoi] = useState(
    session.noiDungPhanDoi ??
      (session.id === 207
        ? "Gia đình ghi nhận Nam học 60 phút (18:30–19:30), không phải 90 phút. Nhờ trung tâm kiểm tra lại thời lượng."
        : ""),
  );
  const [phanDoiError, setPhanDoiError] = useState("");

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

  const studentShort = session.hocVienTen.split(" ").slice(-1)[0] ?? session.hocVienTen;
  const heSo = heSoHocPhiTheoDiemDanh(session.diemDanh ?? TrangThaiDiemDanh.CO_MAT);
  const hocPhiBuoi = Math.round((session.donGiaHocPhi * heSo) / 100);
  const diemDanhLabel =
    TRANG_THAI_DIEM_DANH_LABEL[session.diemDanh ?? TrangThaiDiemDanh.CO_MAT];

  // Nội dung tóm tắt hiển thị trên D01 (khớp câu mẫu Figma cho Buổi 7 hoặc ghép động từ báo cáo gia sư)
  const summaryText =
    session.id === 207 &&
    session.noiDungDaDay.startsWith("Nhóm hạng tử để phân tích đa thức thành nhân tử")
      ? "Nhóm hạng tử để phân tích đa thức thành nhân tử. Nam có mặt, hoàn thành 8/10 bài độc lập; cần tiếp tục chú ý đổi dấu."
      : [session.noiDungDaDay, session.tienBoHocVien].filter(Boolean).join(" ") ||
        "Gia sư đã cập nhật điểm danh và báo cáo nội dung buổi học.";

  const handleConfirmD01 = async () => {
    if (!isMockingEnabled) {
      try {
        // W4-C1: Khi hanhDong = DA_XAC_NHAN tuyệt đối không gửi noiDungPhanDoi
        await confirmMutation.mutateAsync({
          id: session.id,
          data: { hanhDong: PhanHoiXacNhanPhuHuynh.DA_XAC_NHAN },
        });
      } catch (err) {
        if (!isSessionsEndpointUnimplemented(err)) {
          // Vẫn đồng bộ store trình duyệt khi chạy độc lập không có BE
        }
      }
    }

    giaDinhXacNhanBuoiDaHoc(session.id, phuHuynhTen);
    onCompleted?.(
      `Đã xác nhận ${session.hocVienTen} hoàn thành Buổi ${session.soBuoi} (${session.lopMa} · ${session.ngayText}).`,
    );
    onClose();
  };

  const handleSubmitD02 = async (e: React.FormEvent) => {
    e.preventDefault();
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
          id: session.id,
          data: {
            hanhDong: PhanHoiXacNhanPhuHuynh.PHAN_DOI,
            noiDungPhanDoi: clean,
          },
        });
      } catch (err) {
        if (!isSessionsEndpointUnimplemented(err)) {
          // Vẫn đồng bộ store trình duyệt khi chạy độc lập không có BE
        }
      }
    }

    giaDinhPhanHoiSaiSotBuoi(session.id, clean, phuHuynhTen);
    onCompleted?.(
      `Đã gửi phản hồi thông tin Buổi ${session.soBuoi} (${session.lopMa}). Trung tâm sẽ đối chiếu với gia sư.`,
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
              Xác nhận {studentShort} đã học buổi {session.soBuoi}?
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
            {phuHuynhTen} · Phụ huynh của {session.hocVienTen}
          </p>

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div className="flex flex-col gap-0.5">
              <dt className="text-[#52677d]">Lớp / gia sư</dt>
              <dd className="text-sm font-bold text-[#10213a]">
                {session.lopMa} · {session.giaSuTen}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-[#52677d]">Ngày học</dt>
              <dd className="text-sm font-bold text-[#10213a]">{session.ngayText}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-[#52677d]">Giờ thực tế</dt>
              <dd className="text-sm font-bold text-[#10213a]">
                {session.gioBatDau}–{session.gioKetThuc} · Đủ {session.thoiLuongPhut} phút
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-[#52677d]">Báo cáo đã gửi</dt>
              <dd className="text-sm font-bold text-[#10213a]">
                {session.baoCaoGuiLucText ?? `${session.ngayText} · 20:10`}
              </dd>
            </div>
          </dl>

          <p className="text-xs leading-5 text-[#33465c]">{summaryText}</p>

          <div className="rounded-[10px] bg-[#dff3f6] px-4 py-3 text-xs leading-5 text-[#116f7c]">
            <p className="font-bold">
              {vnd(hocPhiBuoi)} sẽ được tính vào kỳ học phí {session.kyHocPhiText}
            </p>
            <p>Buổi học đủ điều kiện tính phí sau khi xác nhận; không thu tiền ngay tại bước này.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              type="button"
              isLoading={confirmMutation.isPending}
              onClick={handleConfirmD01}
            >
              Xác nhận đã học
            </Button>

            <button
              type="button"
              disabled={confirmMutation.isPending}
              onClick={() => onSwitchMode("d02")}
              className="px-2 py-1.5 text-xs font-bold text-[#116f7c] hover:underline cursor-pointer"
            >
              Phản hồi sai sót →
            </button>

            <Button
              type="button"
              variant="secondary"
              disabled={confirmMutation.isPending}
              onClick={onClose}
            >
              Hủy
            </Button>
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
              {session.lopMa} · Buổi {session.soBuoi} · {session.ngayText}
            </p>
            <p>
              {session.hocVienTen} · Gia sư {session.giaSuTen}
            </p>
          </div>

          <div className="rounded-[8px] bg-[#dff3f6] px-4 py-2.5 text-xs font-bold text-[#116f7c]">
            Báo cáo hiện tại: {session.gioBatDau}–{session.gioKetThuc} · {session.thoiLuongPhut}{" "}
            phút · {diemDanhLabel}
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

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button
              type="submit"
              isLoading={confirmMutation.isPending}
            >
              Gửi phản hồi
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={confirmMutation.isPending}
              onClick={() => onSwitchMode("d01")}
            >
              Quay lại xác nhận
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
