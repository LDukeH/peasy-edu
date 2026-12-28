"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  IdCard,
  Info,
  Lock,
  UserRound,
  XCircle,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getTutorsFindAllQueryKey,
  getTutorsFindOneQueryKey,
  useStorageCreateSignedUrl,
  useTutorsFindOne,
  useTutorsReview,
} from "@/api/generated/peasyApi";
import {
  KetQuaDuyetGiaSu,
  TrangThaiGiaSu,
  VaiTro,
  type TutorDetailDto,
} from "@/api/generated/model";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { StatusBadge, type StatusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { MoneyText } from "@/components/ui/money-text";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { useAuthSession } from "@/hooks/use-auth-session";
import { extractApiError } from "@/lib/api-error";
import {
  DAY_COLUMNS,
  HINH_THUC_DAY_LABEL,
  TRANG_THAI_GIA_SU_LABEL,
  formatDateShortVN,
  formatTutorSubjectsSummary,
} from "@/lib/tutor-helpers";
import { KhungCanhBao } from "@/components/danh-gia/canh-bao-gia-su";
import { cn } from "@/lib/utils";

const LOAI_HO_SO_LABEL: Record<string, string> = {
  BANG_TOT_NGHIEP: "Bằng tốt nghiệp",
  THE_SINH_VIEN: "Thẻ sinh viên",
  BANG_DIEM: "Bảng điểm",
  CHUNG_CHI_NGOAI_NGU: "Chứng chỉ ngoại ngữ",
  CHUNG_CHI_SU_PHAM: "Chứng chỉ sư phạm",
  CHUNG_CHI_KHAC: "Chứng chỉ khác",
};

function getFileNameFromPath(path: string): string {
  const parts = path.split("/").filter(Boolean);
  return parts[parts.length - 1] ?? path;
}

function getFileExtLabel(path: string): string {
  const ext = path.split(".").pop()?.trim().toUpperCase();
  if (!ext || ext.length > 5 || ext.includes("/")) return "TỆP";
  return ext === "JPEG" ? "JPG" : ext;
}

function isImagePath(path: string): boolean {
  return /\.(png|jpe?g|webp)$/i.test(path);
}

function isPdfPath(path: string): boolean {
  return /\.pdf$/i.test(path);
}

const VERIFICATION_CHECKLIST = [
  {
    id: "identity",
    label: "Danh tính khớp thông tin đăng ký",
    shortLabel: "xác minh danh tính",
    required: true,
    defaultChecked: false,
  },
  {
    id: "degree",
    label: "Văn bằng rõ ràng, đúng chuyên ngành",
    shortLabel: "kiểm tra văn bằng",
    required: true,
    defaultChecked: false,
  },
  {
    id: "transcript",
    label: "Bảng điểm và thời gian học hợp lệ",
    shortLabel: "kiểm tra bảng điểm",
    required: true,
    defaultChecked: false,
  },
  {
    id: "reference",
    label: "Đã liên hệ tham chiếu kinh nghiệm",
    shortLabel: "liên hệ tham chiếu",
    required: true,
    defaultChecked: false,
  },
  {
    id: "interview",
    label: "Hoàn tất phỏng vấn chuyên môn",
    shortLabel: "phỏng vấn chuyên môn",
    required: true,
    defaultChecked: false,
  },
] as const;

const TUTOR_STATUS_TONES: Record<TrangThaiGiaSu, StatusTone> = {
  [TrangThaiGiaSu.CHO_DUYET]: "warning",
  [TrangThaiGiaSu.DANG_HOAT_DONG]: "success",
  [TrangThaiGiaSu.BI_TU_CHOI]: "danger",
  [TrangThaiGiaSu.TAM_NGUNG]: "neutral",
  [TrangThaiGiaSu.NGUNG_HOP_TAC]: "danger",
};

export default function TutorDetailView() {
  const { user } = useAuthSession();
  const isReadOnlyManager = user?.vaiTro === VaiTro.QUAN_LY;
  const searchParams = useSearchParams();
  const parsedIdFromMa = Number(
    (searchParams.get("ma") ?? "").replace(/\D+/g, ""),
  );
  const tutorId = Number(searchParams.get("id")) || parsedIdFromMa || 36;
  const queryClient = useQueryClient();

  const {
    data: apiTutor,
    isLoading,
    isError,
    error,
    refetch,
  } = useTutorsFindOne(tutorId);
  const reviewMutation = useTutorsReview();
  const signedUrlMutation = useStorageCreateSignedUrl();

  const tutor: TutorDetailDto | null = useMemo(
    () => (apiTutor?.ma ? apiTutor : null),
    [apiTutor],
  );

  const [localStatusOverride, setLocalStatusOverride] =
    useState<TrangThaiGiaSu | null>(null);
  const [localRejectReason, setLocalRejectReason] = useState<string | null>(
    null,
  );

  const currentStatus =
    localStatusOverride ?? tutor?.trangThai ?? TrangThaiGiaSu.CHO_DUYET;

  const [checklist, setChecklist] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      VERIFICATION_CHECKLIST.map((c) => [c.id, c.defaultChecked]),
    ),
  );
  const [internalNote, setInternalNote] = useState("");

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [supplementModalOpen, setSupplementModalOpen] = useState(false);
  const [rejectReasonInput, setRejectReasonInput] = useState("");
  const [supplementNoteInput, setSupplementNoteInput] = useState("");
  const [feedbackNotice, setFeedbackNotice] = useState<{
    tone: "success" | "error" | "warning" | "info";
    message: string;
  } | null>(null);

  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    path: string;
    signedUrl: string | null;
    error: string | null;
  } | null>(null);

  const totalRequired = VERIFICATION_CHECKLIST.length;
  const missingItems = VERIFICATION_CHECKLIST.filter((c) => !checklist[c.id]);
  const checkedCount = totalRequired - missingItems.length;
  const isApproveBlocked = missingItems.length > 0;

  const missingReasonText = useMemo(() => {
    if (missingItems.length === 0) return "";
    if (missingItems.length <= 2) {
      return `Chưa thể phê duyệt: còn thiếu ${missingItems.map((i) => i.shortLabel).join(" và ")}.`;
    }
    return `Chưa thể phê duyệt: còn thiếu ${missingItems.length}/${totalRequired} bước bắt buộc (${missingItems[0].shortLabel}, ...).`;
  }, [missingItems, totalRequired]);

  const toggleChecklist = (id: string) => {
    setChecklist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleOpenDocument = async (title: string, path: string) => {
    setPreviewDoc({ title, path, signedUrl: null, error: null });
    try {
      const res = await signedUrlMutation.mutateAsync({ data: { path } });
      setPreviewDoc({
        title,
        path,
        signedUrl: res.url ?? null,
        error: res.url ? null : "Không nhận được liên kết xem tệp từ máy chủ.",
      });
    } catch (err) {
      setPreviewDoc({
        title,
        path,
        signedUrl: null,
        error: extractApiError(
          err,
          "Không tìm thấy hoặc không thể tải tệp từ hệ thống lưu trữ.",
        ).message,
      });
    }
  };

  const handleApprove = async () => {
    if (isApproveBlocked || !tutor || currentStatus !== TrangThaiGiaSu.CHO_DUYET) return;
    setFeedbackNotice(null);
    try {
      await reviewMutation.mutateAsync({
        id: tutor.id,
        data: { ketQua: KetQuaDuyetGiaSu.DUYET },
      });
      await queryClient.invalidateQueries({
        queryKey: getTutorsFindOneQueryKey(tutor.id),
      });
      await queryClient.invalidateQueries({
        queryKey: getTutorsFindAllQueryKey(),
      });
      setLocalStatusOverride(TrangThaiGiaSu.DANG_HOAT_DONG);
      setLocalRejectReason(null);
      setFeedbackNotice({
        tone: "success",
        message: `Đã phê duyệt hồ sơ ${tutor.ma} (${tutor.hoTen}). Gia sư đã chuyển sang trạng thái Đang hoạt động và sẵn sàng nhận lớp.`,
      });
    } catch (err) {
      setFeedbackNotice({
        tone: "error",
        message: extractApiError(err, "Không thể phê duyệt hồ sơ gia sư.").message,
      });
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const reason = rejectReasonInput.trim();
    if (!reason || !tutor || currentStatus !== TrangThaiGiaSu.CHO_DUYET) return;

    try {
      await reviewMutation.mutateAsync({
        id: tutor.id,
        data: { ketQua: KetQuaDuyetGiaSu.TU_CHOI, lyDo: reason },
      });
      await queryClient.invalidateQueries({
        queryKey: getTutorsFindOneQueryKey(tutor.id),
      });
      await queryClient.invalidateQueries({
        queryKey: getTutorsFindAllQueryKey(),
      });
      setLocalStatusOverride(TrangThaiGiaSu.BI_TU_CHOI);
      setLocalRejectReason(reason);
      setRejectModalOpen(false);
      setRejectReasonInput("");
      setFeedbackNotice({
        tone: "error",
        message: `Đã từ chối hồ sơ ${tutor.ma}. Lý do đã được ghi nhận để thông báo cho ứng viên.`,
      });
    } catch (err) {
      setFeedbackNotice({
        tone: "error",
        message: extractApiError(err, "Không thể từ chối hồ sơ gia sư.").message,
      });
    }
  };

  const handleSupplementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplementNoteInput.trim() || !tutor) return;
    setSupplementModalOpen(false);
    setFeedbackNotice({
      tone: "warning",
      message: `Đã ghi nhận yêu cầu bổ sung (tạm lưu trên trình duyệt — chưa có API máy chủ) cho ${tutor.hoTen}: "${supplementNoteInput.trim()}"`,
    });
    setSupplementNoteInput("");
  };

  const registeredTimeSlots = useMemo(() => {
    const map = new Map<string, { gioBatDau: string; gioKetThuc: string }>();
    for (const item of tutor?.lichRanh ?? []) {
      const key = `${item.gioBatDau}-${item.gioKetThuc}`;
      if (!map.has(key)) {
        map.set(key, {
          gioBatDau: item.gioBatDau,
          gioKetThuc: item.gioKetThuc,
        });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) =>
        a.gioBatDau.localeCompare(b.gioBatDau) ||
        a.gioKetThuc.localeCompare(b.gioKetThuc),
    );
  }, [tutor?.lichRanh]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <Link
          href="/dieu-phoi/gia-su"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#33465c] transition-colors hover:text-[#116f7c]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Quay lại danh sách</span>
        </Link>
        <LoadingSkeleton variant="detail" className="max-w-7xl" />
      </div>
    );
  }

  if (!tutor || isError) {
    return (
      <div className="mx-auto max-w-7xl space-y-4">
        <Link
          href="/dieu-phoi/gia-su"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#33465c] transition-colors hover:text-[#116f7c]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Quay lại danh sách</span>
        </Link>
        <Notice tone="error">
          {extractApiError(error, "Không thể tải hồ sơ gia sư.").message}
        </Notice>
        <Button type="button" variant="secondary" onClick={() => refetch()}>
          Thử lại
        </Button>
      </div>
    );
  }

  const evidenceCards = [
    ...tutor.hoSoNangLuc
      .filter((doc) => Boolean(doc.tep))
      .map((doc) => ({
        key: `hs-${doc.id}`,
        fileName: doc.ten || getFileNameFromPath(doc.tep),
        label: LOAI_HO_SO_LABEL[doc.loai] ?? "Giấy tờ năng lực",
        tag:
          doc.trangThai === "DA_XAC_MINH"
            ? "ĐÃ ĐỐI CHIẾU"
            : "BẢN SAO ĐỐI CHIẾU",
        path: doc.tep,
        icon: FileText,
      })),
    ...(tutor.anhCccdMatTruoc
      ? [
          {
            key: "cccd-truoc",
            fileName: getFileNameFromPath(tutor.anhCccdMatTruoc),
            label: "CCCD mặt trước",
            tag: "GIẤY TỜ ĐỊNH DANH",
            path: tutor.anhCccdMatTruoc,
            icon: IdCard,
          },
        ]
      : []),
    ...(tutor.anhCccdMatSau
      ? [
          {
            key: "cccd-sau",
            fileName: getFileNameFromPath(tutor.anhCccdMatSau),
            label: "CCCD mặt sau",
            tag: "GIẤY TỜ ĐỊNH DANH",
            path: tutor.anhCccdMatSau,
            icon: IdCard,
          },
        ]
      : []),
    ...(tutor.anhChanDung
      ? [
          {
            key: "anh-chan-dung",
            fileName: getFileNameFromPath(tutor.anhChanDung),
            label: "Ảnh chân dung",
            tag: "ẢNH CHÂN DUNG",
            path: tutor.anhChanDung,
            icon: UserRound,
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <Link
          href="/dieu-phoi/gia-su"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#33465c] transition-colors hover:text-[#116f7c]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Quay lại danh sách</span>
        </Link>
      </div>

      <PageHeader
        title={`Xác minh hồ sơ ${tutor.ma}`}
        badge={
          <StatusBadge
            tone={TUTOR_STATUS_TONES[currentStatus]}
            label={TRANG_THAI_GIA_SU_LABEL[currentStatus]}
          />
        }
        actions={
          <StatusBadge
            tone="info"
            showDot={false}
            label={`Tiếp nhận ${formatDateShortVN(tutor.ngayUngTuyen)}`}
          />
        }
      />

      {feedbackNotice && (
        <Notice tone={feedbackNotice.tone}>{feedbackNotice.message}</Notice>
      )}

      {(localRejectReason || tutor.lyDoTuChoi) &&
        currentStatus === TrangThaiGiaSu.BI_TU_CHOI && (
          <Notice tone="error" title="Lý do từ chối gần nhất">
            {localRejectReason ?? tutor.lyDoTuChoi}
          </Notice>
        )}

      {apiTutor?.ma && <KhungCanhBao giaSuId={apiTutor.id} />}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        {/* Left 2 Columns */}
        <div className="space-y-6 lg:col-span-2">
            {/* 1. Candidate Info Card */}
            <div className="space-y-5 rounded-[12px] border border-[#dce4eb] bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <h2 className="font-display text-lg font-bold text-[#172b4d]">
                    {tutor.hoTen}
                  </h2>
                  <p className="text-xs text-[#52677d]">
                    {tutor.email} · {tutor.soDienThoai} · CCCD:{" "}
                    <span className="font-mono">{tutor.soCccdDaChe}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <StatusBadge
                      tone={TUTOR_STATUS_TONES[currentStatus]}
                      label={TRANG_THAI_GIA_SU_LABEL[currentStatus]}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-[#e3e8f0] pt-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#52677d]">Chuyên môn</p>
                  <p className="mt-0.5 font-semibold text-[#172b4d]">
                    {formatTutorSubjectsSummary(tutor)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#52677d]">Kinh nghiệm</p>
                  <p className="mt-0.5 font-semibold text-[#172b4d]">
                    {tutor.kinhNghiem ?? "Chưa cập nhật"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#52677d]">Học vấn</p>
                  <p className="mt-0.5 font-semibold text-[#172b4d]">
                    {tutor.truongDaoTao} · {tutor.chuyenNganh} ({tutor.nienKhoa})
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#52677d]">
                    Khu vực &amp; Hình thức
                  </p>
                  <p className="mt-0.5 font-semibold text-[#172b4d]">
                    {tutor.khuVucNhanDay.join(", ") || "Toàn TP.HCM"} ·{" "}
                    {HINH_THUC_DAY_LABEL[tutor.hinhThucDay]}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#52677d]">Thù lao mong muốn</p>
                  <div className="mt-0.5">
                    {tutor.thuLaoMongMuon ? (
                      <MoneyText
                        amount={tutor.thuLaoMongMuon}
                        tone="primary"
                        size="table"
                        suffix="/ buổi"
                      />
                    ) : (
                      <span className="font-semibold text-[#172b4d]">
                        Thỏa thuận
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-[#52677d]">Địa chỉ hiện tại</p>
                  <p className="mt-0.5 font-semibold text-[#172b4d]">
                    {tutor.diaChi}
                  </p>
                </div>
              </div>

              {tutor.gioiThieu && (
                <p className="border-t border-[#e3e8f0] pt-4 text-sm leading-relaxed text-[#33465c]">
                  {tutor.gioiThieu}
                </p>
              )}
            </div>

            {/* 2. Tài liệu minh chứng Card */}
            <div className="space-y-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
              <div>
                <h2 className="font-display text-base font-bold text-[#172b4d]">
                  Tài liệu minh chứng
                </h2>
                <p className="mt-0.5 text-xs text-[#52677d]">
                  Tệp riêng tư · Chỉ nhân sự được cấp quyền xem qua liên kết tạm
                </p>
              </div>

              {evidenceCards.length === 0 ? (
                <p className="rounded-[10px] border border-dashed border-[#dce4eb] bg-[#f8fafc] px-4 py-6 text-center text-xs text-[#52677d]">
                  Chưa có tài liệu minh chứng đính kèm.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {evidenceCards.map((doc) => {
                    const Icon = doc.icon;
                    return (
                      <div key={doc.key} className="space-y-2">
                        <div className="space-y-2.5 rounded-[10px] border border-[#dce4eb] bg-[#f1f5f9] p-4">
                          <Icon
                            className="h-5 w-5 text-[#116f7c]"
                            aria-hidden="true"
                          />
                          <p className="text-[11px] font-bold tracking-wider text-[#172b4d] uppercase">
                            {doc.tag}
                          </p>
                          <p
                            title={doc.fileName}
                            className="truncate text-xs font-medium text-[#33465c]"
                          >
                            {doc.fileName}
                          </p>
                          <p className="inline-flex items-center gap-1.5 pt-0.5 text-[11px] font-medium text-[#52677d]">
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-[#116f7c]"
                              aria-hidden="true"
                            />
                            <span>{getFileExtLabel(doc.path)}</span>
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#172b4d]">
                            {doc.label}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleOpenDocument(doc.label, doc.path)}
                            className="mt-0.5 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#116f7c] hover:underline"
                          >
                            <span>Xem bản gốc</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3. Lịch khả dụng Card */}
            <div className="space-y-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
              <h2 className="font-display text-base font-bold text-[#172b4d]">
                Lịch khả dụng đăng ký
              </h2>
              {registeredTimeSlots.length === 0 ? (
                <p className="rounded-[10px] border border-dashed border-[#dce4eb] bg-[#f8fafc] px-4 py-6 text-center text-xs text-[#52677d]">
                  Chưa đăng ký khung giờ rảnh.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-[10px] border border-[#dce4eb]">
                  <table className="w-full border-collapse text-center text-xs">
                    <thead>
                      <tr className="border-b border-[#dce4eb] bg-[#f1f5f9] text-[#52677d]">
                        <th className="px-3 py-2.5 text-left font-semibold text-[#172b4d]">
                          Thời gian
                        </th>
                        {DAY_COLUMNS.map((day) => (
                          <th key={day.thu} className="px-2 py-2.5 font-semibold">
                            {day.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e3e8f0]">
                      {registeredTimeSlots.map((slot) => {
                        const label = `${slot.gioBatDau}–${slot.gioKetThuc}`;
                        return (
                          <tr key={label}>
                            <td className="whitespace-nowrap px-3 py-2.5 text-left font-semibold tabular-nums text-[#172b4d]">
                              {label}
                            </td>
                            {DAY_COLUMNS.map((day) => {
                              const isAvailable = tutor.lichRanh.some(
                                (l) =>
                                  l.thu === day.thu &&
                                  l.gioBatDau === slot.gioBatDau &&
                                  l.gioKetThuc === slot.gioKetThuc,
                              );
                              return (
                                <td key={day.thu} className="px-2 py-2.5">
                                  {isAvailable ? (
                                    <span className="inline-flex items-center justify-center gap-1 font-semibold text-[#116f7c]">
                                      <Check
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      <span>Rảnh</span>
                                    </span>
                                  ) : (
                                    <span className="text-[#94a3b8]">—</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 4. Lịch sử xét duyệt Card */}
            <div className="space-y-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
              <h2 className="font-display text-base font-bold text-[#172b4d]">
                Lịch sử xét duyệt
              </h2>
              <div className="space-y-3 text-xs">
                {currentStatus === TrangThaiGiaSu.DANG_HOAT_DONG && (
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]"
                      aria-hidden="true"
                    />
                    <div className="space-y-0.5">
                      <p className="font-semibold text-[#166534]">
                        Đã phê duyệt hồ sơ
                      </p>
                      <p className="text-[#52677d]">
                        {tutor.nguoiDuyet ? `${tutor.nguoiDuyet} xác nhận đạt chuẩn` : "Đã xác nhận đạt chuẩn"}
                        {tutor.ngayDuyet ? ` · ${formatDateShortVN(tutor.ngayDuyet)}` : ""}
                      </p>
                    </div>
                  </div>
                )}
                {currentStatus === TrangThaiGiaSu.BI_TU_CHOI && (
                  <div className="flex items-start gap-2.5">
                    <XCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#c93b3b]"
                      aria-hidden="true"
                    />
                    <div className="space-y-0.5">
                      <p className="font-semibold text-[#9f2424]">
                        Đã từ chối hồ sơ
                      </p>
                      <p className="text-[#52677d]">
                        Lý do:{" "}
                        {localRejectReason ??
                          tutor.lyDoTuChoi ??
                          "Không đạt yêu cầu"}
                      </p>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#116f7c]"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <p className="font-semibold text-[#172b4d]">Đã gửi hồ sơ</p>
                    <p className="text-[#52677d]">
                      {tutor.hoTen} · {formatDateShortVN(tutor.ngayUngTuyen)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            {/* 1. Danh sách kiểm tra Card */}
            <div className="space-y-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#172b4d]">
                  Danh sách kiểm tra
                </h2>
                <StatusBadge
                  tone={isApproveBlocked ? "warning" : "success"}
                  showDot={false}
                  label={`${checkedCount}/${totalRequired} bắt buộc`}
                />
              </div>

              <div className="space-y-3">
                {VERIFICATION_CHECKLIST.map((item) => {
                  const checked = Boolean(checklist[item.id]);
                  return (
                    <label
                      key={item.id}
                      className="flex cursor-pointer select-none items-start gap-2.5 text-xs text-[#33465c]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isReadOnlyManager}
                        onChange={() => toggleChecklist(item.id)}
                        className="mt-0.5 h-4 w-4 cursor-pointer rounded border-[#cbd5e1] accent-[#116f7c] disabled:cursor-not-allowed"
                      />
                      <span
                        className={cn(
                          "leading-[18px]",
                          checked
                            ? "font-medium text-[#172b4d]"
                            : "text-[#52677d]",
                        )}
                      >
                        {item.label}
                        {item.required && (
                          <span
                            className="ml-0.5 font-bold text-[#c93b3b]"
                            aria-hidden="true"
                          >
                            *
                          </span>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>

              {isApproveBlocked ? (
                <div className="space-y-1 rounded-[10px] border border-[#b2730d]/25 bg-[#fff7de] p-3 text-xs text-[#7a440a]">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <AlertCircle
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Còn {missingItems.length} bước bắt buộc trước khi duyệt</span>
                  </p>
                  <p className="text-[11px] leading-[16px]">
                    Hoàn tất toàn bộ {totalRequired} mục đánh dấu * để mở khóa
                    nút Phê duyệt hồ sơ.
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 rounded-[10px] border border-[#166534]/20 bg-[#ecfdf3] p-3 text-xs font-semibold text-[#166534]">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Đã hoàn tất {totalRequired}/{totalRequired} bước bắt buộc.</span>
                </div>
              )}
            </div>

            {/* 2. Kết luận của người duyệt Card */}
            <div className="space-y-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
              <h2 className="font-display text-base font-bold text-[#172b4d]">
                Kết luận của người duyệt
              </h2>

              <div className="space-y-1.5">
                <label
                  htmlFor="tutor-internal-note"
                  className="text-xs font-semibold text-[#52677d]"
                >
                  Ghi chú nội bộ
                </label>
                <textarea
                  id="tutor-internal-note"
                  rows={3}
                  value={internalNote}
                  readOnly={isReadOnlyManager}
                  onChange={(e) => setInternalNote(e.target.value)}
                  className="w-full rounded-[8px] border border-[#bac7d6] p-3 text-xs text-[#172b4d] read-only:bg-[#f5f8fa] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20"
                />
              </div>

              {isReadOnlyManager ? (
                <p className="rounded-[10px] border border-[#dce4eb] bg-[#f5f8fa] p-3 text-xs text-[#52677d]">
                  Chế độ Chủ trung tâm (chỉ xem): Thao tác phê duyệt, yêu cầu bổ
                  sung và từ chối hồ sơ do Điều phối viên thực hiện.
                </p>
              ) : currentStatus !== TrangThaiGiaSu.CHO_DUYET ? (
                <p className="rounded-[10px] border border-[#dce4eb] bg-[#f5f8fa] p-3 text-xs text-[#52677d]">
                  Hồ sơ đang ở trạng thái{" "}
                  <strong className="text-[#172b4d]">
                    {TRANG_THAI_GIA_SU_LABEL[currentStatus]}
                  </strong>
                  , không thể thao tác phê duyệt hoặc từ chối lại.
                </p>
              ) : (
                <div className="space-y-2.5 pt-1">
                  <div className="space-y-1.5">
                    <Button
                      type="button"
                      variant="default"
                      disabled={isApproveBlocked || reviewMutation.isPending}
                      isLoading={reviewMutation.isPending}
                      onClick={handleApprove}
                      aria-describedby={
                        isApproveBlocked ? "approve-blocked-reason" : undefined
                      }
                      className="w-full"
                    >
                      {!reviewMutation.isPending &&
                        (isApproveBlocked ? (
                          <Lock className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ))}
                      <span>Phê duyệt hồ sơ</span>
                    </Button>

                    {isApproveBlocked && (
                      <p
                        id="approve-blocked-reason"
                        role="status"
                        className="flex items-start gap-1.5 text-xs font-medium leading-[18px] text-[#9f2424]"
                      >
                        <AlertCircle
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c93b3b]"
                          aria-hidden="true"
                        />
                        <span>{missingReasonText}</span>
                      </p>
                    )}
                  </div>

                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setSupplementModalOpen(true)}
                    className="w-full"
                  >
                    Yêu cầu bổ sung
                  </Button>

                  <Button
                    type="button"
                    variant="destructive-outline"
                    onClick={() => setRejectModalOpen(true)}
                    className="w-full"
                  >
                    Từ chối hồ sơ
                  </Button>
                </div>
              )}

              <p className="text-[11px] leading-relaxed text-[#52677d]">
                Gia sư chỉ xuất hiện trong danh sách ghép lớp sau khi được phê
                duyệt.
              </p>
            </div>
          </div>
        </div>

      {/* Modal: Nhập lý do từ chối */}
      {rejectModalOpen && (
        <Modal
          title={`Từ chối hồ sơ ${tutor.ma}`}
          onClose={() => setRejectModalOpen(false)}
        >
          <form onSubmit={handleRejectSubmit} className="space-y-4">
            <p className="text-sm text-[#52677d]">
              Nhập lý do từ chối để ghi nhận và thông báo cho ứng viên{" "}
              <strong className="text-[#172b4d]">{tutor.hoTen}</strong>.
            </p>
            <textarea
              required
              rows={4}
              maxLength={500}
              value={rejectReasonInput}
              onChange={(e) => setRejectReasonInput(e.target.value)}
              placeholder="Ví dụ: Ảnh bằng tốt nghiệp bị mờ, không đọc được thông tin..."
              className="w-full rounded-[8px] border border-[#bac7d6] p-3 text-sm text-[#172b4d] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20"
            />
            <div className="flex justify-end gap-2.5">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setRejectModalOpen(false)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={!rejectReasonInput.trim() || reviewMutation.isPending}
                isLoading={reviewMutation.isPending}
              >
                Xác nhận từ chối
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Yêu cầu bổ sung */}
      {supplementModalOpen && (
        <Modal
          title={`Yêu cầu bổ sung hồ sơ ${tutor.ma}`}
          onClose={() => setSupplementModalOpen(false)}
        >
          <form onSubmit={handleSupplementSubmit} className="space-y-4">
            <div className="flex items-start gap-2 rounded-[8px] border border-[#0891b2]/25 bg-[#eaf7fa] px-3 py-2.5 text-xs text-[#155e75]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Lưu ý: Trạng thái yêu cầu bổ sung hiện chỉ lưu tạm trên phiên
                làm việc (chưa có endpoint máy chủ).
              </span>
            </div>
            <textarea
              required
              rows={4}
              value={supplementNoteInput}
              onChange={(e) => setSupplementNoteInput(e.target.value)}
              placeholder="Ví dụ: Bổ sung bảng điểm học kỳ gần nhất hoặc ảnh chân dung rõ nét..."
              className="w-full rounded-[8px] border border-[#bac7d6] p-3 text-sm text-[#172b4d] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20"
            />
            <div className="flex justify-end gap-2.5">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setSupplementModalOpen(false)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                variant="default"
                disabled={!supplementNoteInput.trim()}
              >
                Gửi yêu cầu bổ sung
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Xem bản gốc tài liệu (Signed URL) */}
      {previewDoc && (
        <Modal title={previewDoc.title} onClose={() => setPreviewDoc(null)}>
          <div className="space-y-4">
            {signedUrlMutation.isPending ? (
              <div className="py-10 text-center text-sm text-[#52677d]">
                Đang tạo liên kết bảo mật từ Storage...
              </div>
            ) : previewDoc.signedUrl ? (
              <div className="space-y-3">
                {isImagePath(previewDoc.path) ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={previewDoc.signedUrl}
                    alt={previewDoc.title}
                    className="max-h-[65vh] w-full rounded-[8px] border border-[#dce4eb] bg-[#f8fafc] object-contain"
                  />
                ) : isPdfPath(previewDoc.path) ? (
                  <iframe
                    src={previewDoc.signedUrl}
                    title={previewDoc.title}
                    className="h-[65vh] w-full rounded-[8px] border border-[#dce4eb] bg-white"
                  />
                ) : null}
                <div className="flex items-center justify-between text-xs text-[#52677d]">
                  <span>Liên kết tạm hết hạn sau 5 phút.</span>
                  <a
                    href={previewDoc.signedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#116f7c] hover:underline"
                  >
                    <span>Mở tệp trong tab mới</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="space-y-2 rounded-[10px] border border-dashed border-[#dce4eb] p-8 text-center">
                <FileText
                  className="mx-auto h-10 w-10 text-[#116f7c]"
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold text-[#172b4d]">
                  Không thể hiển thị tệp ({previewDoc.title})
                </p>
                <p className="text-xs text-[#52677d]">
                  {previewDoc.error ??
                    "Tệp chưa tồn tại trên Storage hoặc liên kết đã hết hạn."}
                </p>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
