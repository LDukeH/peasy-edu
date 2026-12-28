"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Check, FileText, Trash2, Upload } from "lucide-react";
import { useSessionsRecordAttendance } from "@/api/generated/peasyApi";
import {
  HinhThucHoc,
  TrangThaiBuoiHoc,
  TrangThaiDiemDanh,
  TrangThaiXacNhanBuoiHoc,
} from "@/api/generated/model";
import { useAuthSession } from "@/hooks/use-auth-session";
import { isMockingEnabled } from "@/mocks/init";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { Button, buttonClasses } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { getApiErrorInfo } from "@/lib/matching-helpers";
import { cn } from "@/lib/utils";
import {
  invalidateSessionRelatedQueries,
  useBuoiHocApiDetail,
  useBuoiHocApiList,
  type BuoiHocApiRecord,
} from "@/lib/buoi-hoc/api";
import {
  DUNG_LUONG_HOC_LIEU_TOI_DA_MB,
  TRANG_THAI_BUOI_HOC_LABEL,
  TRANG_THAI_XAC_NHAN_LABEL,
  type TepHocLieu,
} from "@/lib/buoi-hoc/data";
import {
  guiBaoCaoBuoiChoGiaDinh,
  luuNhapBaoCaoBuoi,
} from "@/lib/buoi-hoc/store";

const DIEM_DANH_OPTIONS: Array<{ value: TrangThaiDiemDanh; label: string }> = [
  { value: TrangThaiDiemDanh.CO_MAT, label: "Có mặt" },
  { value: TrangThaiDiemDanh.VANG_CO_PHEP, label: "Vắng có phép" },
  { value: TrangThaiDiemDanh.VANG_KHONG_PHEP, label: "Vắng không phép" },
];

export function KhongGianBuoiHocWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const maParam = searchParams.get("ma") ?? "";
  const idParam = Number(searchParams.get("id"));
  const { sessions: allSessions, ready, error: listError } = useBuoiHocApiList();
  const [classFilter, setClassFilter] = useState<string>("ALL");

  const tutorSessions = useMemo(() => {
    if (isMockingEnabled) {
      return allSessions.filter(
        (b) =>
          b.giaSuMa === "GS00018" &&
          (b.ma === "BH000207" || b.ma === "BH000208" || b.trangThaiBaoCao !== "CHUA_LUU"),
      );
    }
    return [...allSessions].sort((a, b) =>
      b.thoiGianBatDauIso.localeCompare(a.thoiGianBatDauIso),
    );
  }, [allSessions]);

  const classOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of tutorSessions) {
      if (!map.has(b.lopMa)) {
        map.set(b.lopMa, `${b.lopMa} · ${b.monLop}`);
      }
    }
    return Array.from(map.entries()).map(([lopMa, label]) => ({ lopMa, label }));
  }, [tutorSessions]);

  const visibleSessions = useMemo(() => {
    if (classFilter === "ALL") return tutorSessions;
    return tutorSessions.filter((b) => b.lopMa === classFilter);
  }, [tutorSessions, classFilter]);

  const groupedSessions = useMemo(() => {
    const pendingOrUpcoming: BuoiHocApiRecord[] = [];
    const completed: BuoiHocApiRecord[] = [];
    const other: BuoiHocApiRecord[] = [];
    for (const b of visibleSessions) {
      if (
        b.trangThaiBuoi === TrangThaiBuoiHoc.CHO_XAC_NHAN ||
        b.trangThaiBuoi === TrangThaiBuoiHoc.CHUA_DIEN_RA
      ) {
        pendingOrUpcoming.push(b);
      } else if (b.trangThaiBuoi === TrangThaiBuoiHoc.DA_DIEN_RA) {
        completed.push(b);
      } else {
        other.push(b);
      }
    }
    return { pendingOrUpcoming, completed, other };
  }, [visibleSessions]);

  const selectedSummary = useMemo(() => {
    if (maParam) {
      const matched = allSessions.find((b) => b.ma.toUpperCase() === maParam.toUpperCase());
      if (matched) return matched;
    }
    if (Number.isFinite(idParam) && idParam > 0) {
      const matched = allSessions.find((b) => b.id === idParam);
      if (matched) return matched;
    }
    if (isMockingEnabled) {
      return visibleSessions.find((b) => b.ma === "BH000207") ?? visibleSessions[0] ?? allSessions[0] ?? null;
    }
    const active = visibleSessions.find(
      (b) =>
        b.trangThaiBuoi === TrangThaiBuoiHoc.CHO_XAC_NHAN ||
        b.trangThaiBuoi === TrangThaiBuoiHoc.CHUA_DIEN_RA ||
        b.trangThaiBuoi === TrangThaiBuoiHoc.DA_DIEN_RA,
    );
    return active ?? visibleSessions[0] ?? null;
  }, [allSessions, visibleSessions, maParam, idParam]);

  const { session: selectedSession, isLoading: isDetailLoading } =
    useBuoiHocApiDetail(selectedSummary);

  const handleClassChange = (nextClass: string) => {
    setClassFilter(nextClass);
    const pool =
      nextClass === "ALL"
        ? tutorSessions
        : tutorSessions.filter((b) => b.lopMa === nextClass);
    const first = pool[0];
    if (first && first.ma !== selectedSummary?.ma) {
      router.replace(`/gia-su/buoi-hoc?ma=${first.ma}`);
    }
  };

  const handleSessionChange = (ma: string) => {
    router.replace(`/gia-su/buoi-hoc?ma=${ma}`);
  };

  if (!ready) {
    return <LoadingSkeleton variant="detail" />;
  }

  if (listError) {
    return (
      <div className="mx-auto max-w-[720px]">
        <Notice tone="error" title="Không tải được danh sách buổi học">
          {getApiErrorInfo(listError).message}
        </Notice>
      </div>
    );
  }

  if (!selectedSummary) {
    return (
      <div className="mx-auto max-w-[640px] rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
        <h1 className="text-lg font-semibold text-[#172b4d]">Chưa có buổi học nào cần cập nhật</h1>
        <p className="mt-1 text-sm text-[#52677d]">
          Khi lớp học có buổi diễn ra, bạn có thể điểm danh và gửi báo cáo buổi học tại đây.
        </p>
      </div>
    );
  }

  const formatSessionOption = (b: BuoiHocApiRecord) =>
    `Buổi ${b.soBuoi} · ${b.ngayText} (${b.gioBatDau}–${b.gioKetThuc}) · ${b.lopMa} · ${TRANG_THAI_BUOI_HOC_LABEL[b.trangThaiBuoi]}`;

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-5">
      {/* Thanh chọn lớp & buổi học gọn, hỗ trợ nhiều lớp / nhiều buổi */}
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4">
        <div className="flex flex-wrap items-end gap-3 flex-1 min-w-[260px]">
          {classOptions.length > 1 && (
            <div className="flex flex-col gap-1 min-w-[190px]">
              <label
                htmlFor="tutor-session-class-filter"
                className="text-xs font-medium text-[#52677d]"
              >
                Lớp học
              </label>
              <select
                id="tutor-session-class-filter"
                value={classFilter}
                onChange={(e) => handleClassChange(e.target.value)}
                className="h-10 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-xs font-semibold text-[#172b4d] focus:border-[#116f7c] focus:outline-none"
              >
                <option value="ALL">Tất cả lớp ({classOptions.length})</option>
                {classOptions.map((c) => (
                  <option key={c.lopMa} value={c.lopMa}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col gap-1 flex-1 min-w-[260px] max-w-[520px]">
            <label
              htmlFor="tutor-session-select"
              className="text-xs font-medium text-[#52677d]"
            >
              Buổi học ({visibleSessions.length})
            </label>
            <select
              id="tutor-session-select"
              value={selectedSummary.ma}
              onChange={(e) => handleSessionChange(e.target.value)}
              className="h-10 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-xs font-semibold text-[#172b4d] focus:border-[#116f7c] focus:outline-none"
            >
              {groupedSessions.pendingOrUpcoming.length > 0 && (
                <optgroup label="Chờ điểm danh / Sắp tới">
                  {groupedSessions.pendingOrUpcoming.map((b) => (
                    <option key={b.id} value={b.ma}>
                      {formatSessionOption(b)}
                    </option>
                  ))}
                </optgroup>
              )}
              {groupedSessions.completed.length > 0 && (
                <optgroup label="Đã diễn ra">
                  {groupedSessions.completed.map((b) => (
                    <option key={b.id} value={b.ma}>
                      {formatSessionOption(b)}
                    </option>
                  ))}
                </optgroup>
              )}
              {groupedSessions.other.length > 0 && (
                <optgroup label="Nghỉ / Đã hủy">
                  {groupedSessions.other.map((b) => (
                    <option key={b.id} value={b.ma}>
                      {formatSessionOption(b)}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
        </div>

        <Link href="/gia-su/lich-day" className={buttonClasses("outline")}>
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          Xem lịch giảng dạy
        </Link>
      </div>

      {!isMockingEnabled && isDetailLoading ? (
        <LoadingSkeleton variant="detail" />
      ) : (
        selectedSession && (
          <SessionEditorForm key={selectedSession.id} session={selectedSession} />
        )
      )}
    </div>
  );
}

function SessionEditorForm({ session }: { session: BuoiHocApiRecord }) {
  const queryClient = useQueryClient();
  const { user } = useAuthSession();
  const tutorName = user?.hoTen ?? session.giaSuTen;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recordAttendanceMutation = useSessionsRecordAttendance();

  const [diemDanh, setDiemDanh] = useState<TrangThaiDiemDanh>(
    session.diemDanh ?? TrangThaiDiemDanh.CO_MAT,
  );
  const [mucTieu, setMucTieu] = useState(session.mucTieuBuoiHoc);
  const [noiDung, setNoiDung] = useState(session.noiDungDaDay);
  const [tienBo, setTienBo] = useState(session.tienBoHocVien);
  const [keHoachTiep, setKeHoachTiep] = useState(session.keHoachBuoiTiep);
  const [baiTap, setBaiTap] = useState(session.baiTapDuocGiao);
  const [hanHoanThanh, setHanHoanThanh] = useState(session.hanHoanThanhBaiTap);
  const [hocLieu, setHocLieu] = useState<TepHocLieu[]>(session.hocLieu);

  // Chỉ hiện cảnh báo mẫu sẵn ở chế độ mock Figma
  const [attemptedSubmit, setAttemptedSubmit] = useState(
    isMockingEnabled && session.trangThaiBaoCao === "NHAP" && !session.mucTieuBuoiHoc.trim(),
  );
  const [fileError, setFileError] = useState("");
  const [apiError, setApiError] = useState<string | null>(null);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState<{
    diemDanh: TrangThaiDiemDanh;
    mucTieu: string;
    noiDung: string;
    tienBo: string;
    keHoachTiep: string;
    baiTap: string;
    hanHoanThanh: string;
  } | null>(() =>
    session.trangThaiBaoCao === "DA_GUI"
      ? {
          diemDanh: session.diemDanh ?? TrangThaiDiemDanh.CO_MAT,
          mucTieu: session.mucTieuBuoiHoc,
          noiDung: session.noiDungDaDay,
          tienBo: session.tienBoHocVien,
          keHoachTiep: session.keHoachBuoiTiep,
          baiTap: session.baiTapDuocGiao,
          hanHoanThanh: session.hanHoanThanhBaiTap,
        }
      : null,
  );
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

  const isNotStartedYet =
    !isMockingEnabled &&
    session.trangThaiBuoi === TrangThaiBuoiHoc.CHUA_DIEN_RA &&
    nowMs !== null &&
    new Date(session.thoiGianBatDauIso).getTime() > nowMs;

  // Theo contract W4-C1: khóa khi chưa tới giờ học, đã khóa tài chính, buổi nghỉ/hủy, hoặc đã có XacNhanBuoiHoc rời CHUA_XAC_NHAN
  const isLocked = isMockingEnabled
    ? session.daKhoaTaiChinh ||
      (session.trangThaiBaoCao === "DA_GUI" &&
        session.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN)
    : isNotStartedYet ||
      session.daKhoaTaiChinh ||
      session.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_CO_PHEP ||
      session.trangThaiBuoi === TrangThaiBuoiHoc.NGHI_KHONG_PHEP ||
      session.trangThaiBuoi === TrangThaiBuoiHoc.HUY ||
      (session.trangThaiBuoi === TrangThaiBuoiHoc.DA_DIEN_RA &&
        session.confirmations.some(
          (c) => c.trangThai !== TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
        ));

  const missingFields: string[] = [];
  if (!mucTieu.trim()) missingFields.push("Mục tiêu buổi học *");
  if (!noiDung.trim()) missingFields.push("Nội dung đã dạy *");
  if (!tienBo.trim()) missingFields.push("Tiến bộ của học viên *");

  const mucTieuError =
    attemptedSubmit && !mucTieu.trim() ? "Cần nhập ít nhất một mục tiêu buổi học." : "";
  const noiDungError =
    attemptedSubmit && !noiDung.trim() ? "Cần nhập nội dung đã dạy trong buổi học." : "";
  const tienBoError =
    attemptedSubmit && !tienBo.trim() ? "Cần nhập nhận xét tiến bộ của học viên." : "";

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError("");
    const file = e.target.files?.[0];
    if (!file) return;

    const maxBytes = DUNG_LUONG_HOC_LIEU_TOI_DA_MB * 1024 * 1024;
    if (file.size > maxBytes) {
      setFileError(`Tệp "${file.name}" vượt quá giới hạn ${DUNG_LUONG_HOC_LIEU_TOI_DA_MB} MB.`);
      e.target.value = "";
      return;
    }

    const kb = Math.max(1, Math.round(file.size / 1024));
    const sizeLabel = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
    setHocLieu((prev) => [
      ...prev,
      {
        id: `hl-${Date.now()}`,
        tenTep: file.name,
        kichThuocText: sizeLabel,
        trangThaiText: "Đã tải lên",
      },
    ]);
    e.target.value = "";
  };

  const handleSaveDraft = () => {
    if (isLocked) return;
    setJustSubmitted(false);
    luuNhapBaoCaoBuoi(session.id, {
      diemDanh,
      thoiGianThucTeText: session.thoiGianThucTeText,
      mucTieuBuoiHoc: mucTieu,
      noiDungDaDay: noiDung,
      tienBoHocVien: tienBo,
      keHoachBuoiTiep: keHoachTiep,
      baiTapDuocGiao: baiTap,
      hanHoanThanhBaiTap: hanHoanThanh,
      hocLieu,
    });
  };

  const handleSubmitReport = async () => {
    if (isLocked) return;
    setAttemptedSubmit(true);
    setApiError(null);
    if (missingFields.length > 0) return;

    const payload = {
      diemDanh,
      thoiGianThucTeText: session.thoiGianThucTeText,
      mucTieuBuoiHoc: mucTieu,
      noiDungDaDay: noiDung,
      tienBoHocVien: tienBo,
      keHoachBuoiTiep: keHoachTiep,
      baiTapDuocGiao: baiTap,
      hanHoanThanhBaiTap: hanHoanThanh,
      hocLieu,
    };

    if (!isMockingEnabled) {
      if (session.students.length === 0) {
        setApiError("Chưa tải được danh sách học viên ghi danh của lớp này.");
        return;
      }
      try {
        const gopNoiDung = `[Mục tiêu] ${mucTieu.trim()}\n${noiDung.trim()}`.slice(0, 2000);
        const gopNhanXet = keHoachTiep.trim()
          ? `${tienBo.trim()}\n[Kế hoạch buổi tiếp] ${keHoachTiep.trim()}`.slice(0, 2000)
          : tienBo.trim().slice(0, 2000);
        const gopBaiTap = baiTap.trim()
          ? hanHoanThanh.trim()
            ? `${baiTap.trim()} (Hạn: ${hanHoanThanh.trim()})`.slice(0, 2000)
            : baiTap.trim().slice(0, 2000)
          : null;

        await recordAttendanceMutation.mutateAsync({
          id: session.id,
          data: {
            noiDungDaDay: gopNoiDung,
            baiTap: gopBaiTap,
            nhanXet: gopNhanXet,
            diemDanh: session.students.map((st, idx) => ({
              hocVienId: st.hocVienId,
              trangThai: idx === 0 ? diemDanh : st.trangThai,
              ghiChu: st.ghiChu.trim() || null,
            })),
          },
        });
        await invalidateSessionRelatedQueries(queryClient, {
          sessionId: session.id,
          classId: session.lopId,
        });
        setLastSubmitted({
          diemDanh,
          mucTieu,
          noiDung,
          tienBo,
          keHoachTiep,
          baiTap,
          hanHoanThanh,
        });
        setJustSubmitted(true);
      } catch (err) {
        setApiError(getApiErrorInfo(err).message);
      }
      return;
    }

    guiBaoCaoBuoiChoGiaDinh(session.id, payload, tutorName);
    setLastSubmitted({
      diemDanh,
      mucTieu,
      noiDung,
      tienBo,
      keHoachTiep,
      baiTap,
      hanHoanThanh,
    });
    setJustSubmitted(true);
  };

  const hasSubmittedReport = justSubmitted || session.trangThaiBaoCao === "DA_GUI";
  const isDirtySinceSubmit =
    lastSubmitted === null ||
    diemDanh !== lastSubmitted.diemDanh ||
    mucTieu !== lastSubmitted.mucTieu ||
    noiDung !== lastSubmitted.noiDung ||
    tienBo !== lastSubmitted.tienBo ||
    keHoachTiep !== lastSubmitted.keHoachTiep ||
    baiTap !== lastSubmitted.baiTap ||
    hanHoanThanh !== lastSubmitted.hanHoanThanh;
  const isSubmitDisabled =
    isLocked ||
    recordAttendanceMutation.isPending ||
    (hasSubmittedReport && !isDirtySinceSubmit);

  const studentLastName =
    session.hocVienTen && session.hocVienTen !== session.lopMa
      ? (session.hocVienTen.split(" ").slice(-1)[0] ?? "học viên")
      : "học viên";

  return (
    <div className="flex flex-col gap-5">
      {/* Tiêu đề buổi học + chip ngày giờ & hình thức */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#10213a]">
          Buổi {session.soBuoi} · {session.monLop} · {session.hocVienTen}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-md bg-[#ddf2f4] px-3 py-1.5 text-xs font-semibold text-[#116f7c]">
            {session.ngayText} · {session.gioBatDau}–{session.gioKetThuc}
          </span>
          <span className="inline-flex items-center rounded-md bg-[#eaf0f5] px-3 py-1.5 text-xs font-semibold text-[#3d5266]">
            {session.hinhThuc === HinhThucHoc.TAI_NHA ? "Tại nhà" : "Trực tuyến"}
          </span>
        </div>
      </div>

      {isNotStartedYet && (
        <Notice tone="info">
          Buổi học chưa đến giờ bắt đầu ({session.ngayText} · {session.gioBatDau}). Bạn có thể
          điểm danh và gửi báo cáo khi buổi học diễn ra.
        </Notice>
      )}

      {/* Lưới 2 cột theo Figma */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_320px]">
        {/* Cột trái: Điểm danh + Báo cáo buổi học + Bài tập về nhà & học liệu */}
        <div className="flex flex-col gap-5">
          {/* 1. Điểm danh */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-bold text-[#10213a]">Điểm danh</h2>

            <div className="flex flex-col gap-2 rounded-[10px] border border-[#dce4eb] bg-[#fbfdfe] px-4 py-3">
              <span className="text-xs font-medium text-[#52677d]">Trạng thái học viên</span>
              <div className="flex flex-wrap items-center gap-4">
                {DIEM_DANH_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={cn(
                      "inline-flex items-center gap-2 text-xs font-medium text-[#172b4d]",
                      isLocked ? "cursor-not-allowed opacity-60" : "cursor-pointer",
                    )}
                  >
                    <input
                      type="radio"
                      name={`diem-danh-${session.id}`}
                      value={opt.value}
                      checked={diemDanh === opt.value}
                      disabled={isLocked}
                      onChange={() => setDiemDanh(opt.value)}
                      className="size-4 accent-[#116f7c]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
              <p className="text-[11px] text-[#52677d]">
                Tính phí: có mặt 100% · có phép 0% · không phép 50%
              </p>
            </div>

            <p className="flex items-center gap-2 text-xs font-semibold text-[#b2730d]">
              <span className="size-2 shrink-0 rounded-full bg-[#d9820b]" aria-hidden="true" />
              <span>
                Gia đình có 48 giờ xác nhận sau khi gửi báo cáo; hết hạn hệ thống tự xác nhận.
              </span>
            </p>
          </section>

          {/* 2. Báo cáo buổi học */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-bold text-[#10213a]">Báo cáo buổi học</h2>

            {/* Mục tiêu buổi học * */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={`muc-tieu-${session.id}`}
                className="text-xs font-medium text-[#52677d]"
              >
                Mục tiêu buổi học *
              </label>
              <input
                id={`muc-tieu-${session.id}`}
                type="text"
                value={mucTieu}
                disabled={isLocked}
                placeholder="Nhập thông tin..."
                aria-invalid={!!mucTieuError}
                onChange={(e) => setMucTieu(e.target.value)}
                className={cn(
                  "h-[42px] w-full rounded-[8px] bg-white px-3.5 text-sm text-[#172b4d] placeholder:text-[#8594a8] focus:outline-none disabled:bg-[#f5f8fa]",
                  mucTieuError
                    ? "border-[1.5px] border-[#c93b3b] focus:border-[#c93b3b]"
                    : "border border-[#dce4eb] focus:border-[#116f7c]",
                )}
              />
              {mucTieuError && (
                <p role="alert" className="text-xs font-medium text-[#c93b3b]">
                  {mucTieuError}
                </p>
              )}
            </div>

            {/* Nội dung đã dạy * */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={`noi-dung-${session.id}`}
                className="text-xs font-medium text-[#52677d]"
              >
                Nội dung đã dạy *
              </label>
              <textarea
                id={`noi-dung-${session.id}`}
                rows={3}
                value={noiDung}
                disabled={isLocked}
                placeholder="Mô tả nội dung kiến thức và bài tập đã giảng dạy..."
                aria-invalid={!!noiDungError}
                onChange={(e) => setNoiDung(e.target.value)}
                className={cn(
                  "w-full rounded-[8px] bg-white p-3.5 text-sm leading-6 text-[#172b4d] placeholder:text-[#8594a8] focus:outline-none disabled:bg-[#f5f8fa]",
                  noiDungError
                    ? "border-[1.5px] border-[#c93b3b] focus:border-[#c93b3b]"
                    : "border border-[#dce4eb] focus:border-[#116f7c]",
                )}
              />
              {noiDungError && (
                <p role="alert" className="text-xs font-medium text-[#c93b3b]">
                  {noiDungError}
                </p>
              )}
            </div>

            {/* Tiến bộ của học viên * */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={`tien-bo-${session.id}`}
                className="text-xs font-medium text-[#52677d]"
              >
                Tiến bộ của học viên *
              </label>
              <textarea
                id={`tien-bo-${session.id}`}
                rows={3}
                value={tienBo}
                disabled={isLocked}
                placeholder="Ghi nhận mức độ hiểu bài, kết quả tự làm bài và điểm cần lưu ý..."
                aria-invalid={!!tienBoError}
                onChange={(e) => setTienBo(e.target.value)}
                className={cn(
                  "w-full rounded-[8px] bg-white p-3.5 text-sm leading-6 text-[#172b4d] placeholder:text-[#8594a8] focus:outline-none disabled:bg-[#f5f8fa]",
                  tienBoError
                    ? "border-[1.5px] border-[#c93b3b] focus:border-[#c93b3b]"
                    : "border border-[#dce4eb] focus:border-[#116f7c]",
                )}
              />
              {tienBoError && (
                <p role="alert" className="text-xs font-medium text-[#c93b3b]">
                  {tienBoError}
                </p>
              )}
            </div>

            {/* Kế hoạch buổi tiếp theo */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={`ke-hoach-${session.id}`}
                className="text-xs font-medium text-[#52677d]"
              >
                Kế hoạch buổi tiếp theo
              </label>
              <input
                id={`ke-hoach-${session.id}`}
                type="text"
                value={keHoachTiep}
                disabled={isLocked}
                placeholder="Dự kiến chuyên đề hoặc kiểm tra ngắn buổi tới..."
                onChange={(e) => setKeHoachTiep(e.target.value)}
                className="h-[42px] w-full rounded-[8px] border border-[#dce4eb] bg-white px-3.5 text-sm text-[#172b4d] placeholder:text-[#8594a8] focus:border-[#116f7c] focus:outline-none disabled:bg-[#f5f8fa]"
              />
            </div>
          </section>

          {/* 3. Bài tập về nhà & học liệu */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-bold text-[#10213a]">Bài tập về nhà &amp; học liệu</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor={`bai-tap-${session.id}`}
                  className="text-xs font-medium text-[#52677d]"
                >
                  Bài tập được giao
                </label>
                <input
                  id={`bai-tap-${session.id}`}
                  type="text"
                  value={baiTap}
                  disabled={isLocked}
                  onChange={(e) => setBaiTap(e.target.value)}
                  className="h-[42px] w-full rounded-[8px] border border-[#dce4eb] bg-white px-3.5 text-sm text-[#172b4d] focus:border-[#116f7c] focus:outline-none disabled:bg-[#f5f8fa]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor={`han-bai-tap-${session.id}`}
                  className="text-xs font-medium text-[#52677d]"
                >
                  Hạn hoàn thành
                </label>
                <input
                  id={`han-bai-tap-${session.id}`}
                  type="text"
                  value={hanHoanThanh}
                  disabled={isLocked}
                  onChange={(e) => setHanHoanThanh(e.target.value)}
                  className="h-[42px] w-full rounded-[8px] border border-[#dce4eb] bg-white px-3.5 text-sm text-[#172b4d] focus:border-[#116f7c] focus:outline-none disabled:bg-[#f5f8fa]"
                />
              </div>
            </div>

            {hocLieu.length > 0 && (
              <ul className="flex flex-col gap-2">
                {hocLieu.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-xs text-[#33465c]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-[#116f7c]" aria-hidden="true" />
                      <span>
                        {item.tenTep} · {item.kichThuocText} · {item.trangThaiText}
                      </span>
                    </span>
                    {!isLocked && (
                      <button
                        type="button"
                        onClick={() => setHocLieu((prev) => prev.filter((f) => f.id !== item.id))}
                        aria-label={`Xóa tệp ${item.tenTep}`}
                        className="rounded p-1 text-[#52677d] hover:bg-[#f5f8fa] hover:text-[#c93b3b] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              onChange={handleUploadFile}
              className="hidden"
            />

            <div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isLocked}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Tải thêm tài liệu
              </Button>
            </div>

            {fileError && (
              <p role="alert" className="text-xs font-medium text-[#c93b3b]">
                {fileError}
              </p>
            )}

            <p className="text-xs text-[#52677d]">
              PDF, DOCX, JPG · Tối đa 10 MB / tệp. Học liệu được chia sẻ trong lớp này.
            </p>
          </section>
        </div>

        {/* Cột phải: Bối cảnh lớp học + Bài nộp của học viên */}
        <aside className="flex flex-col gap-5">
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-bold text-[#10213a]">Bối cảnh lớp học</h2>

            <dl className="flex flex-col gap-3.5 text-xs">
              <div className="flex flex-col gap-0.5">
                <dt className="text-[#52677d]">Mục tiêu học kỳ</dt>
                <dd className="text-sm font-medium text-[#172b4d]">{session.mucTieuHocKy}</dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-[#52677d]">Phụ huynh</dt>
                <dd className="text-sm font-medium text-[#172b4d]">{session.phuHuynhTen}</dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-[#52677d]">{isMockingEnabled ? "Buổi trước · 19/11" : "Buổi trước"}</dt>
                <dd className="text-sm font-medium text-[#172b4d]">{session.buoiTruocTomTat}</dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-[#52677d]">Buổi tiếp theo</dt>
                <dd className="text-sm font-medium text-[#172b4d]">{session.buoiTiepTheoText}</dd>
              </div>
            </dl>

            {session.trangThaiXacNhan && (
              <div className="border-t border-[#eef2f6] pt-3 text-xs">
                <span className="text-[#52677d]">Phản hồi gia đình: </span>
                <strong
                  className={cn(
                    session.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN
                      ? "text-[#166534]"
                      : session.trangThaiXacNhan === TrangThaiXacNhanBuoiHoc.PHAN_DOI
                        ? "text-[#c93b3b]"
                        : "text-[#b2730d]",
                  )}
                >
                  {TRANG_THAI_XAC_NHAN_LABEL[session.trangThaiXacNhan]}
                </strong>
                {session.noiDungPhanDoi && (
                  <p className="mt-1 rounded-[8px] bg-[#fdeeee] px-2.5 py-2 text-[#9f2424]">
                    “{session.noiDungPhanDoi}”
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-bold text-[#10213a]">Bài nộp của học viên</h2>

            <div className="flex flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed border-[#dce4eb] bg-[#fbfdfe] px-4 py-6 text-center text-xs text-[#52677d]">
              <p className="font-medium text-[#33465c]">Chưa có bài nộp mới</p>
              <p className="leading-5">
                Khi {studentLastName} tải bài tập, tệp sẽ hiển thị tại đây để bạn nhận xét.
              </p>
            </div>
          </section>
        </aside>
      </div>

      {apiError && (
        <Notice tone="error" title="Không thể gửi báo cáo buổi học">
          {apiError}
        </Notice>
      )}

      {/* Thanh hành động cuối trang theo Figma */}
      {!isNotStartedYet && (
        <div className="flex flex-wrap items-center gap-3 rounded-[12px] border border-[#dce4eb] bg-white px-5 py-3.5">
          <Button
            type="button"
            disabled={isSubmitDisabled}
            isLoading={recordAttendanceMutation.isPending}
            onClick={handleSubmitReport}
          >
            {hasSubmittedReport
              ? isDirtySinceSubmit
                ? "Cập nhật báo cáo"
                : "Đã gửi báo cáo"
              : "Gửi báo cáo cho gia đình"}
          </Button>

          {isMockingEnabled && (
            <Button
              type="button"
              variant="secondary"
              disabled={isLocked}
              onClick={handleSaveDraft}
            >
              Lưu bản nháp
            </Button>
          )}

          {isLocked ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Buổi học này đã khóa chỉnh sửa (chế độ chỉ xem).
            </span>
          ) : justSubmitted || session.trangThaiBaoCao === "DA_GUI" ? (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534]"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Đã gửi báo cáo cho gia đình ({session.baoCaoGuiLucText ?? "vừa xong"}) · Chờ gia đình
              xác nhận trong 48 giờ.
            </span>
          ) : session.luuNhapLucText ? (
            <span
              role="status"
              className={cn(
                "inline-flex items-center gap-1.5 text-xs font-medium",
                missingFields.length > 0 ? "text-[#c93b3b]" : "text-[#166534]",
              )}
            >
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Đã lưu nháp lúc {session.luuNhapLucText}
              {missingFields.length > 0
                ? ` · Còn ${missingFields.length} trường bắt buộc: ${missingFields[0]}`
                : " · Đã đủ thông tin để gửi cho gia đình"}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}
