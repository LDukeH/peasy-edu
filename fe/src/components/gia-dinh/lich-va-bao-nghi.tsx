"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useSessionsReportLeave } from "@/api/generated/peasyApi";
import { BenNghi, TrangThaiBuoiHoc, TrangThaiXacNhanBuoiHoc } from "@/api/generated/model";
import { useAuthSession } from "@/hooks/use-auth-session";
import { isMockingEnabled } from "@/mocks/init";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { getApiErrorInfo } from "@/lib/matching-helpers";
import { cn } from "@/lib/utils";
import {
  calcHoursUntilSession,
  invalidateSessionRelatedQueries,
  useBuoiHocApiList,
  type BuoiHocApiRecord,
} from "@/lib/buoi-hoc/api";
import {
  NGUONG_BAO_NGHI_GIA_DINH_GIO,
  TRANG_THAI_XAC_NHAN_LABEL,
  formatGioBaoTruoc,
  tinhKetQuaBaoNghiGiaDinh,
  vnd,
} from "@/lib/buoi-hoc/data";
import {
  giaDinhBaoNghiBuoi,
  resetBuoiHocData,
  useYeuCauBaoNghiList,
} from "@/lib/buoi-hoc/store";
import {
  FamilySessionConfirmModal,
  type FamilySessionDialogMode,
} from "./xac-nhan-buoi-dialogs";

export function GiaDinhLichVaBaoNghiView() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const { user } = useAuthSession();
  const { sessions: allSessions, ready, error: listError } = useBuoiHocApiList();
  const mockLeaves = useYeuCauBaoNghiList();
  const reportLeaveMutation = useSessionsReportLeave();

  const phuHuynhTen = user?.hoTen ?? (isMockingEnabled ? "Trần Thu Hà" : "Phụ huynh");
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    if (isMockingEnabled) return;
    const init = window.setTimeout(() => setNowMs(Date.now()), 0);
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(timer);
    };
  }, []);

  const upcomingSessions = useMemo(() => {
    if (isMockingEnabled) {
      return allSessions.filter(
        (b) =>
          b.lopMa === "LP00824" &&
          b.trangThaiBuoi === TrangThaiBuoiHoc.CHUA_DIEN_RA,
      );
    }
    return allSessions
      .filter((b) => b.trangThaiBuoi === TrangThaiBuoiHoc.CHUA_DIEN_RA)
      .sort((a, b) => a.thoiGianBatDauIso.localeCompare(b.thoiGianBatDauIso));
  }, [allSessions]);

  const completedSessions = useMemo(() => {
    if (isMockingEnabled) {
      return allSessions
        .filter(
          (b) =>
            b.lopMa === "LP00824" &&
            (b.trangThaiBuoi === TrangThaiBuoiHoc.DA_DIEN_RA ||
              b.trangThaiBuoi === TrangThaiBuoiHoc.CHO_XAC_NHAN),
        )
        .sort((a, b) => b.soBuoi - a.soBuoi);
    }
    return allSessions
      .filter(
        (b) =>
          b.trangThaiBuoi === TrangThaiBuoiHoc.DA_DIEN_RA ||
          b.trangThaiBuoi === TrangThaiBuoiHoc.CHO_XAC_NHAN,
      )
      .sort((a, b) => b.thoiGianBatDauIso.localeCompare(a.thoiGianBatDauIso));
  }, [allSessions]);

  const mockFamilyLeaves = useMemo(
    () => mockLeaves.filter((item) => item.benNghi === BenNghi.HOC_VIEN && item.lopMa === "LP00824"),
    [mockLeaves],
  );

  const apiReportedLeaves = useMemo(() => {
    if (isMockingEnabled) return [];
    return allSessions
      .filter(
        (b) =>
          b.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_CO_PHEP ||
          b.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_KHONG_PHEP,
      )
      .sort((a, b) => b.thoiGianBatDauIso.localeCompare(a.thoiGianBatDauIso));
  }, [allSessions]);

  // Hỗ trợ mở nhanh hộp thoại D01 / D02 qua query `?dialog=d01` hoặc `?dialog=d02`
  const initialDialogParam = searchParams.get("dialog");
  const defaultDialogSession = useMemo(() => {
    if (isMockingEnabled) {
      return allSessions.find((b) => b.id === 207) ?? completedSessions[0] ?? null;
    }
    return completedSessions[0] ?? null;
  }, [allSessions, completedSessions]);

  const [dialogState, setDialogState] = useState<{
    sessionId: number;
    mode: FamilySessionDialogMode;
  } | null>(() => {
    if (initialDialogParam === "d01" || initialDialogParam === "d02") {
      return { sessionId: isMockingEnabled ? 207 : 0, mode: initialDialogParam };
    }
    return null;
  });

  const activeDialogSession = useMemo(() => {
    if (!dialogState) return null;
    if (dialogState.sessionId > 0) {
      const found = allSessions.find((b) => b.id === dialogState.sessionId);
      if (found) return found;
    }
    return defaultDialogSession;
  }, [allSessions, defaultDialogSession, dialogState]);

  // Modal Báo nghỉ B01
  const [leaveTarget, setLeaveTarget] = useState<BuoiHocApiRecord | null>(null);
  const [leaveHoursSnapshot, setLeaveHoursSnapshot] = useState<number>(12);
  const [lyDoNghi, setLyDoNghi] = useState("");
  const [lyDoError, setLyDoError] = useState("");
  const [leaveApiError, setLeaveApiError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState("");

  const openLeaveModal = (session: BuoiHocApiRecord) => {
    setLeaveTarget(session);
    setLeaveHoursSnapshot(
      isMockingEnabled
        ? (session.soGioBaoTruocMau ?? 12)
        : nowMs !== null
          ? calcHoursUntilSession(session.thoiGianBatDauIso, nowMs)
          : 0,
    );
    setLyDoNghi("");
    setLyDoError("");
    setLeaveApiError(null);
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
      setLeaveApiError(null);
      try {
        // W4-C1: PHU_HUYNH chỉ gửi lyDoNghi, không gửi benNghi
        const res = await reportLeaveMutation.mutateAsync({
          id: leaveTarget.id,
          data: { lyDoNghi: cleanReason },
        });
        await invalidateSessionRelatedQueries(queryClient, {
          sessionId: leaveTarget.id,
          classId: leaveTarget.lopId,
        });
        const loaiLabel =
          res.trangThai === TrangThaiBuoiHoc.NGHI_CO_PHEP
            ? "Nghỉ có phép (0 ₫)"
            : "Nghỉ không phép (tính 50%)";
        setToastMsg(
          `Đã gửi báo nghỉ cho buổi ${leaveTarget.ngayText} (${leaveTarget.gioBatDau}–${leaveTarget.gioKetThuc}) · ${loaiLabel}.`,
        );
        setLeaveTarget(null);
      } catch (err) {
        setLeaveApiError(getApiErrorInfo(err).message);
      }
      return;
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
      <div className="mx-auto max-w-[1120px] space-y-4">
        <LoadingSkeleton variant="table-row" count={4} />
      </div>
    );
  }

  const leaveHours = leaveHoursSnapshot;
  const leavePreview = leaveTarget
    ? tinhKetQuaBaoNghiGiaDinh(leaveHours, leaveTarget.donGiaHocPhi)
    : null;

  return (
    <div className="mx-auto flex max-w-[1120px] flex-col gap-5">
      {/* Dòng ngữ cảnh đầu trang theo Figma B01 */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52677d]">
        <span>
          {isMockingEnabled
            ? `${phuHuynhTen} · Lê Hoàng Nam · Thời điểm gửi 01/12/2026, 09:30`
            : `${phuHuynhTen} · Lịch học & báo nghỉ`}
        </span>
        <div className="flex items-center gap-3">
          <span>Chỉ dữ liệu gia đình</span>
          {isMockingEnabled && (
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
          )}
        </div>
      </div>

      {listError && (
        <Notice tone="error" title="Không tải được danh sách buổi học">
          {getApiErrorInfo(listError).message}
        </Notice>
      )}

      {toastMsg && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-[10px] border border-[#166534]/25 bg-[#ecfdf3] px-4 py-3 text-xs font-medium text-[#166534]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Khối 1 (B01): Buổi học sắp tới */}
      <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
        <div className="space-y-1">
          <h1 className="text-lg font-bold text-[#10213a]">
            {isMockingEnabled ? "Lịch của Nam · LP00824" : "Lịch học sắp tới"}
          </h1>
          {isMockingEnabled && (
            <p className="text-xs text-[#52677d]">
              Gia sư Nguyễn Minh Anh · Đơn giá 250.000{" "}
              <span className="underline decoration-1 underline-offset-2">₫</span> / 90 phút
            </p>
          )}
        </div>

        {upcomingSessions.length === 0 ? (
          <p className="rounded-[8px] bg-[#f8fafc] px-4 py-5 text-xs text-[#52677d]">
            Không có buổi học sắp tới nào chưa báo nghỉ.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#e5ecf2] text-[#33465c]">
                  <th className="py-3 pr-4 font-semibold">Buổi học</th>
                  <th className="py-3 pr-4 font-semibold">Lớp / gia sư</th>
                  <th className="py-3 pr-4 font-semibold">Báo trước</th>
                  <th className="py-3 pr-4 font-semibold">Trạng thái</th>
                  <th className="py-3 text-left font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {upcomingSessions.map((session) => {
                  const hours = isMockingEnabled
                    ? (session.soGioBaoTruocMau ?? 12)
                    : nowMs !== null
                      ? calcHoursUntilSession(session.thoiGianBatDauIso, nowMs)
                      : null;
                  return (
                    <tr key={session.id}>
                      <td className="py-4 pr-4 text-[#33465c]">
                        {session.ngayText} · {session.gioBatDau}–{session.gioKetThuc}
                      </td>
                      <td className="py-4 pr-4 text-[#33465c]">
                        {session.lopMa} · {session.monLop} ·{" "}
                        {isMockingEnabled ? session.hocVienTen : session.giaSuTen}
                      </td>
                      <td className="py-4 pr-4 font-medium text-[#33465c]">
                        {hours !== null ? formatGioBaoTruoc(hours) : "—"}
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
        <h2 className="text-lg font-bold text-[#10213a]">Các buổi đã báo nghỉ</h2>

        {isMockingEnabled ? (
          mockFamilyLeaves.length === 0 ? (
            <p className="text-xs text-[#52677d]">
              Chưa có báo nghỉ được gửi cho các buổi bên trên.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {mockFamilyLeaves.map((item) => (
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
          )
        ) : apiReportedLeaves.length === 0 ? (
          <p className="text-xs text-[#52677d]">Chưa có buổi học nào được báo nghỉ.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {apiReportedLeaves.map((item) => {
              const isExcused = item.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_CO_PHEP;
              const isTutorLeave = item.benNghi === BenNghi.GIA_SU;
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-1.5 rounded-[10px] border border-[#dce4eb] bg-[#fbfdfe] p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#172b4d]">
                      {item.ngayText} · {item.gioBatDau}–{item.gioKetThuc} ({item.lopMa} ·{" "}
                      {item.monLop})
                    </p>
                    <span
                      className={cn(
                        "rounded-md px-2.5 py-1 font-semibold",
                        isExcused || isTutorLeave
                          ? "bg-[#ddf2f4] text-[#116f7c]"
                          : "bg-[#fff7de] text-[#7a440a]",
                      )}
                    >
                      {isTutorLeave
                        ? "Gia sư nghỉ · Không tính phí (0 ₫)"
                        : isExcused
                          ? "Nghỉ có phép · Không tính phí (0 ₫)"
                          : "Nghỉ không phép · Tính 50% học phí"}
                    </span>
                  </div>
                  {item.lyDoNghi && (
                    <p className="text-[#33465c]">
                      <span className="text-[#52677d]">Lý do nghỉ:</span> {item.lyDoNghi}
                    </p>
                  )}
                  {item.thoiDiemBaoNghiText && (
                    <p className="text-[11px] text-[#52677d]">
                      Báo lúc {item.thoiDiemBaoNghiText}
                    </p>
                  )}
                </div>
              );
            })}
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
              Kiểm tra báo cáo gia sư gửi sau mỗi buổi học để xác nhận hoặc phản hồi sai sót
              trong vòng 48 giờ.
            </p>
          </div>
        </div>

        {completedSessions.length === 0 ? (
          <p className="rounded-[8px] bg-[#f8fafc] px-4 py-5 text-xs text-[#52677d]">
            Chưa có buổi học nào đã diễn ra cần xác nhận.
          </p>
        ) : (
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
                {completedSessions.map((session) => {
                  const status = session.trangThaiXacNhan ?? TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN;
                  return (
                    <tr key={session.id}>
                      <td className="py-4 pr-4 align-top">
                        <p className="font-semibold text-[#172b4d]">
                          Buổi {session.soBuoi} · {session.lopMa} · {session.ngayText}
                        </p>
                        <p className="text-[#52677d]">
                          {session.gioBatDau}–{session.gioKetThuc} · {session.giaSuTen}
                        </p>
                      </td>
                      <td className="py-4 pr-4 align-top max-w-[380px] text-[#33465c]">
                        <p className="line-clamp-2">
                          {session.noiDungDaDay ||
                            (session.trangThaiBuoi === TrangThaiBuoiHoc.DA_DIEN_RA
                              ? "Mở xem xác nhận để đọc chi tiết báo cáo buổi học"
                              : "Chưa có nội dung báo cáo")}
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
                              status === TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN ||
                                status === TrangThaiXacNhanBuoiHoc.TU_DONG_XAC_NHAN
                                ? "bg-[#116f7c]"
                                : status === TrangThaiXacNhanBuoiHoc.PHAN_DOI
                                  ? "bg-[#c93b3b]"
                                  : "bg-[#d9820b]",
                            )}
                          />
                          <span
                            className={cn(
                              status === TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN ||
                                status === TrangThaiXacNhanBuoiHoc.TU_DONG_XAC_NHAN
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
                              : "Xem xác nhận"}
                          </Button>
                          {status === TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN && (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                setDialogState({ sessionId: session.id, mode: "d02" })
                              }
                            >
                              Phản hồi sai sót
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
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
                {leaveTarget.lopMa} · {leaveTarget.monLop} · {leaveTarget.giaSuTen}
              </p>
              <p>
                Buổi học: {leaveTarget.ngayText} · {leaveTarget.gioBatDau}–
                {leaveTarget.gioKetThuc} (Báo trước {formatGioBaoTruoc(leaveHours)})
              </p>
            </div>

            {leaveApiError && (
              <Notice tone="error" title="Không thể gửi báo nghỉ">
                {leaveApiError}
              </Notice>
            )}

            {leavePreview.phanLoai === "NGHI_KHONG_PHEP" ? (
              <div className="flex items-start gap-2.5 rounded-[8px] border border-[#b2730d]/30 bg-[#fff7de] px-3.5 py-3 text-xs leading-5 text-[#7a440a]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    Báo dưới {NGUONG_BAO_NGHI_GIA_DINH_GIO} giờ · Học phí dự kiến:{" "}
                    {leaveTarget.donGiaHocPhi > 0
                      ? `${vnd(leavePreview.hocPhiDuKien)} (50% đơn giá)`
                      : "50% đơn giá buổi học"}
                  </p>
                  <p>
                    {leaveTarget.donGiaHocPhi > 0
                      ? `Đơn giá buổi học ${vnd(leaveTarget.donGiaHocPhi)}. `
                      : ""}
                    Theo quy định báo dưới 12 giờ tính 50% học phí buổi này.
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
