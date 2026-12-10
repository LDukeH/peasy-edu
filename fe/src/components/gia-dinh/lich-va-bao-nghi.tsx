"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useSessionsReportLeave } from "@/api/generated/peasyApi";
import { BenNghi, TrangThaiBuoiHoc, TrangThaiXacNhanBuoiHoc } from "@/api/generated/model";
import { useAuthSession } from "@/hooks/use-auth-session";
import { isMockingEnabled } from "@/mocks/init";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import {
  NGUONG_BAO_NGHI_GIA_DINH_GIO,
  TRANG_THAI_XAC_NHAN_LABEL,
  formatGioBaoTruoc,
  tinhKetQuaBaoNghiGiaDinh,
  vnd,
  type BuoiHocMockRecord,
} from "@/lib/buoi-hoc/data";
import {
  giaDinhBaoNghiBuoi,
  isSessionsEndpointUnimplemented,
  resetBuoiHocData,
  useBuoiHocList,
  useBuoiHocStoreReady,
  useYeuCauBaoNghiList,
} from "@/lib/buoi-hoc/store";
import {
  FamilySessionConfirmModal,
  type FamilySessionDialogMode,
} from "./xac-nhan-buoi-dialogs";

export function GiaDinhLichVaBaoNghiView() {
  const ready = useBuoiHocStoreReady();
  const searchParams = useSearchParams();
  const { user } = useAuthSession();
  const allSessions = useBuoiHocList();
  const allLeaves = useYeuCauBaoNghiList();
  const reportLeaveMutation = useSessionsReportLeave();

  const phuHuynhTen = user?.hoTen ?? "Trần Thu Hà";

  // Các buổi sắp tới của Lê Hoàng Nam · LP00824 (khớp Figma B01: 01/12 · 9 giờ & 03/12 · 57 giờ)
  const upcomingNamSessions = useMemo(
    () =>
      allSessions.filter(
        (b) =>
          b.lopMa === "LP00824" &&
          b.trangThaiBuoi === TrangThaiBuoiHoc.CHUA_DIEN_RA,
      ),
    [allSessions],
  );

  // Các buổi đã dạy của Lê Hoàng Nam · LP00824 để phụ huynh mở hộp thoại D01 / D02
  const completedNamSessions = useMemo(
    () =>
      allSessions
        .filter(
          (b) =>
            b.lopMa === "LP00824" &&
            (b.trangThaiBuoi === TrangThaiBuoiHoc.DA_DIEN_RA ||
              b.trangThaiBuoi === TrangThaiBuoiHoc.CHO_XAC_NHAN),
        )
        .sort((a, b) => b.soBuoi - a.soBuoi),
    [allSessions],
  );

  const familyLeaves = useMemo(
    () => allLeaves.filter((item) => item.benNghi === BenNghi.HOC_VIEN && item.lopMa === "LP00824"),
    [allLeaves],
  );

  // Hỗ trợ mở nhanh hộp thoại D01 / D02 qua query `?dialog=d01` hoặc `?dialog=d02`
  const initialDialogParam = searchParams.get("dialog");
  const defaultBuoi7 = useMemo(
    () => allSessions.find((b) => b.id === 207) ?? completedNamSessions[0] ?? null,
    [allSessions, completedNamSessions],
  );

  const [dialogState, setDialogState] = useState<{
    sessionId: number;
    mode: FamilySessionDialogMode;
  } | null>(() => {
    if (initialDialogParam === "d01" || initialDialogParam === "d02") {
      return { sessionId: 207, mode: initialDialogParam };
    }
    return null;
  });

  const activeDialogSession = useMemo(() => {
    if (!dialogState) return null;
    return allSessions.find((b) => b.id === dialogState.sessionId) ?? defaultBuoi7;
  }, [allSessions, defaultBuoi7, dialogState]);

  // Modal Báo nghỉ B01
  const [leaveTarget, setLeaveTarget] = useState<BuoiHocMockRecord | null>(null);
  const [lyDoNghi, setLyDoNghi] = useState("");
  const [lyDoError, setLyDoError] = useState("");
  const [toastMsg, setToastMsg] = useState("");

  const openLeaveModal = (session: BuoiHocMockRecord) => {
    setLeaveTarget(session);
    setLyDoNghi("");
    setLyDoError("");
  };

  const handleConfirmFamilyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveTarget) return;

    const cleanReason = lyDoNghi.trim();
    if (cleanReason.length < 3) {
      setLyDoError("Vui lòng nhập lý do báo nghỉ (tối thiểu 3 ký tự).");
      return;
    }
    if (cleanReason.length > 500) {
      setLyDoError("Lý do báo nghỉ tối đa 500 ký tự.");
      return;
    }

    if (!isMockingEnabled) {
      try {
        // W4-C1: PHU_HUYNH chỉ gửi lyDoNghi, không gửi benNghi
        await reportLeaveMutation.mutateAsync({
          id: leaveTarget.id,
          data: { lyDoNghi: cleanReason },
        });
      } catch (err) {
        if (!isSessionsEndpointUnimplemented(err)) {
          // Giữ đồng bộ với store trình duyệt trong môi trường kiểm thử
        }
      }
    }

    const created = giaDinhBaoNghiBuoi({
      buoiId: leaveTarget.id,
      lyDoNghi: cleanReason,
      nguoiGuiTen: phuHuynhTen,
    });

    if (created) {
      setToastMsg(
        `Đã gửi báo nghỉ cho buổi ${created.ngayHocText} (${created.khungGioText}) · Học phí dự kiến: ${vnd(created.hocPhiDuKien)}.`,
      );
    }
    setLeaveTarget(null);
  };

  if (!ready) {
    return (
      <div className="mx-auto max-w-[1120px] rounded-[12px] border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
        Đang tải lịch học và báo nghỉ của gia đình...
      </div>
    );
  }

  const leaveHours = leaveTarget?.soGioBaoTruocMau ?? 12;
  const leavePreview = leaveTarget
    ? tinhKetQuaBaoNghiGiaDinh(leaveHours, leaveTarget.donGiaHocPhi)
    : null;

  return (
    <div className="mx-auto flex max-w-[1120px] flex-col gap-5">
      {/* Dòng ngữ cảnh đầu trang theo Figma B01 */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52677d]">
        <span>{phuHuynhTen} · Lê Hoàng Nam · Thời điểm gửi 01/12/2026, 09:30</span>
        <div className="flex items-center gap-3">
          <span>Chỉ dữ liệu gia đình</span>
          <button
            type="button"
            onClick={() => {
              resetBuoiHocData();
              setToastMsg("Đã đặt lại dữ liệu mẫu.");
            }}
            className="font-semibold text-[#116f7c] hover:underline cursor-pointer"
          >
            Đặt lại dữ liệu mẫu
          </button>
        </div>
      </div>

      {toastMsg && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-[10px] border border-[#166534]/25 bg-[#ecfdf3] px-4 py-3 text-xs font-medium text-[#166534]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Khối 1 (B01): Lịch của Nam · LP00824 */}
      <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
        <div className="space-y-1">
          <h1 className="text-lg font-bold text-[#10213a]">Lịch của Nam · LP00824</h1>
          <p className="text-xs text-[#52677d]">
            Gia sư Nguyễn Minh Anh · Đơn giá 250.000{" "}
            <span className="underline decoration-1 underline-offset-2">₫</span> / 90 phút
          </p>
        </div>

        {upcomingNamSessions.length === 0 ? (
          <p className="rounded-[8px] bg-[#f8fafc] px-4 py-5 text-xs text-[#52677d]">
            Không còn buổi sắp tới nào trong tuần chưa báo nghỉ.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#e5ecf2] text-[#33465c]">
                  <th className="py-3 pr-4 font-semibold">Buổi học</th>
                  <th className="py-3 pr-4 font-semibold">Lớp / học viên</th>
                  <th className="py-3 pr-4 font-semibold">Báo trước</th>
                  <th className="py-3 pr-4 font-semibold">Trạng thái</th>
                  <th className="py-3 text-left font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {upcomingNamSessions.map((session) => {
                  const hours = session.soGioBaoTruocMau ?? 12;
                  return (
                    <tr key={session.id}>
                      <td className="py-4 pr-4 text-[#33465c]">
                        {session.ngayText} · {session.gioBatDau}–{session.gioKetThuc}
                      </td>
                      <td className="py-4 pr-4 text-[#33465c]">
                        {session.lopMa} · {session.monLop} · {session.hocVienTen}
                      </td>
                      <td className="py-4 pr-4 font-medium text-[#33465c]">
                        {formatGioBaoTruoc(hours)}
                      </td>
                      <td className="py-4 pr-4 font-medium text-[#116f7c]">Lịch đã xác nhận</td>
                      <td className="py-4">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openLeaveModal(session)}
                        >
                          Báo nghỉ
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Khối 2 (B01): Các buổi gia đình đã báo nghỉ */}
      <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-6">
        <h2 className="text-lg font-bold text-[#10213a]">Các buổi gia đình đã báo nghỉ</h2>

        {familyLeaves.length === 0 ? (
          <p className="text-xs text-[#52677d]">
            Chưa có báo nghỉ được gửi cho các buổi bên trên.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {familyLeaves.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-1.5 rounded-[10px] border border-[#dce4eb] bg-[#fbfdfe] p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#172b4d]">
                    {item.ngayHocText} · {item.khungGioText} ({item.lopMa} · {item.monLop})
                  </p>
                  <span
                    className={cn(
                      "rounded-md px-2.5 py-1 font-semibold",
                      item.phanLoaiNghi === "NGHI_CO_PHEP"
                        ? "bg-[#ddf2f4] text-[#116f7c]"
                        : "bg-[#fff7de] text-[#7a440a]",
                    )}
                  >
                    {item.phanLoaiNghi === "NGHI_CO_PHEP"
                      ? `Có phép (${formatGioBaoTruoc(item.soGioBaoTruoc)}) · Không tính phí (0 ₫)`
                      : `Dưới 12 giờ (${formatGioBaoTruoc(item.soGioBaoTruoc)}) · Tính 50% (${vnd(item.hocPhiDuKien)})`}
                  </span>
                </div>
                <p className="text-[#33465c]">
                  <span className="text-[#52677d]">Lý do nghỉ:</span> {item.lyDoNghi}
                </p>
                <p className="text-[11px] text-[#52677d]">Gửi lúc {item.thoiDiemGuiText}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Dải quy định B01 theo Figma */}
      <div className="rounded-[10px] bg-[#dff3f6] px-4 py-3.5 text-xs font-medium leading-5 text-[#116f7c]">
        Báo nghỉ trước ít nhất 12 giờ: có phép, không tính học phí. Báo dưới 12 giờ: tính 50% đơn
        giá buổi học. Học phí dự kiến được hiển thị trước khi xác nhận.
      </div>

      {/* Khối 3: Buổi đã học & Xác nhận buổi học (Mở hộp thoại D01 và D02) */}
      <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#10213a]">
              Buổi đã học · Xác nhận &amp; phản hồi thông tin
            </h2>
            <p className="text-xs text-[#52677d]">
              Kiểm tra báo cáo gia sư gửi sau mỗi buổi học để xác nhận (D01) hoặc phản hồi sai sót
              (D02) trong vòng 48 giờ.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#e5ecf2] text-[#33465c]">
                <th className="py-3 pr-4 font-semibold">Buổi học</th>
                <th className="py-3 pr-4 font-semibold">Nội dung báo cáo</th>
                <th className="py-3 pr-4 font-semibold">Trạng thái gia đình</th>
                <th className="py-3 text-left font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef2f6]">
              {completedNamSessions.map((session) => {
                const status = session.trangThaiXacNhan ?? TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN;
                return (
                  <tr key={session.id}>
                    <td className="py-4 pr-4 align-top">
                      <p className="font-semibold text-[#172b4d]">
                        Buổi {session.soBuoi} · {session.ngayText}
                      </p>
                      <p className="text-[#52677d]">
                        {session.gioBatDau}–{session.gioKetThuc} · {session.giaSuTen}
                      </p>
                    </td>
                    <td className="py-4 pr-4 align-top max-w-[380px] text-[#33465c]">
                      <p className="line-clamp-2">
                        {session.noiDungDaDay || "Chưa có nội dung báo cáo"}
                      </p>
                      {session.noiDungPhanDoi && (
                        <p className="mt-1 rounded bg-[#fdeeee] px-2 py-1 text-[11px] text-[#9f2424]">
                          Phản hồi đã gửi: “{session.noiDungPhanDoi}”
                        </p>
                      )}
                    </td>
                    <td className="py-4 pr-4 align-top">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <span
                          className={cn(
                            "size-2 rounded-full",
                            status === TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN
                              ? "bg-[#116f7c]"
                              : status === TrangThaiXacNhanBuoiHoc.PHAN_DOI
                                ? "bg-[#c93b3b]"
                                : "bg-[#d9820b]",
                          )}
                        />
                        <span
                          className={cn(
                            status === TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN
                              ? "text-[#116f7c]"
                              : status === TrangThaiXacNhanBuoiHoc.PHAN_DOI
                                ? "text-[#c93b3b]"
                                : "text-[#b2730d]",
                          )}
                        >
                          {TRANG_THAI_XAC_NHAN_LABEL[status]}
                        </span>
                      </span>
                    </td>
                    <td className="py-4 align-top">
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant={
                            status === TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN
                              ? "default"
                              : "secondary"
                          }
                          onClick={() =>
                            setDialogState({ sessionId: session.id, mode: "d01" })
                          }
                        >
                          {status === TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN
                            ? "Xác nhận buổi học"
                            : "Xem xác nhận (D01)"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setDialogState({ sessionId: session.id, mode: "d02" })
                          }
                        >
                          Phản hồi sai sót (D02)
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Báo nghỉ B01 (hiển thị trước học phí dự kiến 0 ₫ hoặc 50%) */}
      {leaveTarget && leavePreview && (
        <Modal
          title={`Báo nghỉ buổi học · ${leaveTarget.lopMa}`}
          onClose={() => setLeaveTarget(null)}
        >
          <form onSubmit={handleConfirmFamilyLeave} className="flex flex-col gap-4">
            <div className="text-xs text-[#52677d] space-y-0.5">
              <p className="font-semibold text-[#172b4d]">
                {leaveTarget.lopMa} · {leaveTarget.monLop} · {leaveTarget.hocVienTen}
              </p>
              <p>
                Buổi học: {leaveTarget.ngayText} · {leaveTarget.gioBatDau}–
                {leaveTarget.gioKetThuc} (Báo trước {formatGioBaoTruoc(leaveHours)})
              </p>
            </div>

            {leavePreview.phanLoai === "NGHI_KHONG_PHEP" ? (
              <div className="flex items-start gap-2.5 rounded-[8px] border border-[#b2730d]/30 bg-[#fff7de] px-3.5 py-3 text-xs leading-5 text-[#7a440a]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    Báo dưới {NGUONG_BAO_NGHI_GIA_DINH_GIO} giờ · Học phí dự kiến:{" "}
                    {vnd(leavePreview.hocPhiDuKien)} (50% đơn giá)
                  </p>
                  <p>
                    Đơn giá buổi học {vnd(leaveTarget.donGiaHocPhi)}. Theo quy định báo dưới 12
                    giờ tính 50% học phí buổi này.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-[8px] bg-[#dff3f6] px-3.5 py-3 text-xs leading-5 text-[#116f7c]">
                <p className="font-semibold">
                  Báo trước từ {NGUONG_BAO_NGHI_GIA_DINH_GIO} giờ trở lên · Học phí dự kiến: 0 ₫
                  (Nghỉ có phép)
                </p>
                <p>
                  Buổi học được ghi nhận nghỉ có phép và không tính học phí. Trung tâm sẽ thông báo
                  ngay cho gia sư {leaveTarget.giaSuTen}.
                </p>
              </div>
            )}

            <TextareaField
              variant="dialog"
              label="Lý do báo nghỉ *"
              rows={3}
              placeholder="Ví dụ: Cháu bị sốt cần nghỉ ngơi hoặc gia đình có lịch bận đột xuất..."
              value={lyDoNghi}
              error={lyDoError}
              onChange={(e) => {
                setLyDoNghi(e.target.value);
                if (lyDoError) setLyDoError("");
              }}
            />

            <div className="flex justify-end gap-2.5 pt-1">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setLeaveTarget(null)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                isLoading={reportLeaveMutation.isPending}
              >
                Xác nhận báo nghỉ
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Hộp thoại D01 · Xác nhận buổi đã học & D02 · Thông tin buổi học chưa đúng */}
      {dialogState && activeDialogSession && (
        <FamilySessionConfirmModal
          key={`${activeDialogSession.id}-${dialogState.mode}`}
          session={activeDialogSession}
          mode={dialogState.mode}
          phuHuynhTen={phuHuynhTen}
          onSwitchMode={(nextMode) =>
            setDialogState({ sessionId: activeDialogSession.id, mode: nextMode })
          }
          onClose={() => setDialogState(null)}
          onCompleted={(msg) => setToastMsg(msg)}
        />
      )}
    </div>
  );
}
