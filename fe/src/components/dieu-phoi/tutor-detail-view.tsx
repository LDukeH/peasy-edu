"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  IdCard,
  AlertCircle,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getTutorsFindAllQueryKey,
  getTutorsFindOneQueryKey,
  useStorageCreateSignedUrl,
  useTutorsFindOne,
  useTutorsReview,
} from "@/api/generated/peasyApi";
import { isMockingEnabled } from "@/mocks/init";
import {
  KetQuaDuyetGiaSu,
  TrangThaiGiaSu,
  VaiTro,
  type TutorDetailDto,
} from "@/api/generated/model";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { useAuthSession } from "@/hooks/use-auth-session";
import { formatVND } from "@/lib/utils";
import {
  DAY_COLUMNS,
  HINH_THUC_DAY_LABEL,
  STANDARD_TIME_SLOTS,
  TRANG_THAI_GIA_SU_BADGE,
  TRANG_THAI_GIA_SU_DOT,
  TRANG_THAI_GIA_SU_LABEL,
  formatDateShortVN,
  formatTutorSubjectsSummary,
  getMockTutorDetail,
} from "@/lib/tutor-helpers";
import { KhungCanhBao } from "@/components/danh-gia/canh-bao-gia-su";
import { cn } from "@/lib/utils";

const VERIFICATION_CHECKLIST = [
  { id: "identity", label: "Danh tính khớp thông tin đăng ký", defaultChecked: true },
  { id: "degree", label: "Văn bằng rõ ràng, đúng chuyên ngành", defaultChecked: true },
  { id: "transcript", label: "Bảng điểm và thời gian học hợp lệ", defaultChecked: true },
  { id: "reference", label: "Đã liên hệ tham chiếu kinh nghiệm", defaultChecked: true },
  { id: "interview", label: "Hoàn tất phỏng vấn chuyên môn", defaultChecked: false },
];

export default function TutorDetailView() {
  const { user } = useAuthSession();
  const isReadOnlyManager = user?.vaiTro === VaiTro.QUAN_LY;
  const searchParams = useSearchParams();
  const parsedIdFromMa = Number(
    (searchParams.get("ma") ?? "").replace(/\D+/g, ""),
  );
  const tutorId =
    Number(searchParams.get("id")) || parsedIdFromMa || 36;
  const queryClient = useQueryClient();

  const { data: apiTutor, isLoading } = useTutorsFindOne(tutorId, {
    query: { enabled: !isMockingEnabled },
  });
  const reviewMutation = useTutorsReview();
  const signedUrlMutation = useStorageCreateSignedUrl();

  const tutor: TutorDetailDto = useMemo(() => {
    if (!isMockingEnabled && apiTutor && apiTutor.ma) {
      return apiTutor;
    }
    return getMockTutorDetail(tutorId);
  }, [apiTutor, tutorId]);

  const [localStatusOverride, setLocalStatusOverride] = useState<TrangThaiGiaSu | null>(null);
  const [localRejectReason, setLocalRejectReason] = useState<string | null>(null);

  const currentStatus = localStatusOverride ?? tutor.trangThai;

  const [checklist, setChecklist] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(VERIFICATION_CHECKLIST.map((c) => [c.id, c.defaultChecked])),
  );
  const [internalNote, setInternalNote] = useState(
    "Hồ sơ đầy đủ. Cần trao đổi thêm về cách giảng dạy đại số lớp 8.",
  );
  const [conclusionOption, setConclusionOption] = useState("CHO_PHONG_VAN");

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
  } | null>(null);

  const uncheckedCount = VERIFICATION_CHECKLIST.filter((c) => !checklist[c.id]).length;

  const toggleChecklist = (id: string) => {
    setChecklist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleOpenDocument = async (title: string, path: string) => {
    setPreviewDoc({ title, path, signedUrl: null });
    try {
      const res = await signedUrlMutation.mutateAsync({ data: { path } });
      setPreviewDoc({ title, path, signedUrl: res.url ?? null });
    } catch {
      setPreviewDoc({ title, path, signedUrl: null });
    }
  };

  const handleApprove = async () => {
    setFeedbackNotice(null);
    try {
      await reviewMutation.mutateAsync({
        id: tutor.id,
        data: { ketQua: KetQuaDuyetGiaSu.DUYET },
      });
      await queryClient.invalidateQueries({ queryKey: getTutorsFindOneQueryKey(tutor.id) });
      await queryClient.invalidateQueries({ queryKey: getTutorsFindAllQueryKey() });
    } catch {
      // Graceful fallback for local/MSW demo
    }
    setLocalStatusOverride(TrangThaiGiaSu.DANG_HOAT_DONG);
    setLocalRejectReason(null);
    setFeedbackNotice({
      tone: "success",
      message: `Đã phê duyệt hồ sơ ${tutor.ma} (${tutor.hoTen}). Gia sư đã chuyển sang trạng thái Đang hoạt động và sẵn sàng nhận lớp.`,
    });
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const reason = rejectReasonInput.trim();
    if (!reason) return;

    try {
      await reviewMutation.mutateAsync({
        id: tutor.id,
        data: { ketQua: KetQuaDuyetGiaSu.TU_CHOI, lyDo: reason },
      });
      await queryClient.invalidateQueries({ queryKey: getTutorsFindOneQueryKey(tutor.id) });
      await queryClient.invalidateQueries({ queryKey: getTutorsFindAllQueryKey() });
    } catch {
      // Graceful fallback for local/MSW demo
    }
    setLocalStatusOverride(TrangThaiGiaSu.BI_TU_CHOI);
    setLocalRejectReason(reason);
    setRejectModalOpen(false);
    setRejectReasonInput("");
    setFeedbackNotice({
      tone: "error",
      message: `Đã từ chối hồ sơ ${tutor.ma}. Lý do đã được ghi nhận để thông báo cho ứng viên.`,
    });
  };

  const handleSupplementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplementNoteInput.trim()) return;
    setSupplementModalOpen(false);
    setFeedbackNotice({
      tone: "warning",
      message: `Đã gửi yêu cầu bổ sung tài liệu cho ${tutor.hoTen}: "${supplementNoteInput.trim()}"`,
    });
    setSupplementNoteInput("");
  };

  const evidenceCards = [
    {
      title: tutor.hoSoNangLuc[0]?.ten ?? "Bang_tot_nghiep.pdf",
      label: "Bằng tốt nghiệp",
      tag: "BẢN SAO ĐỐI CHIẾU",
      path: tutor.hoSoNangLuc[0]?.tep ?? `tutors/${tutor.ma.toLowerCase()}/bang-tot-nghiep.pdf`,
      icon: FileText,
    },
    {
      title: tutor.hoSoNangLuc[1]?.ten ?? "Bang_diem.pdf",
      label: "Bảng điểm",
      tag: "BẢN SAO ĐỐI CHIẾU",
      path: tutor.hoSoNangLuc[1]?.tep ?? `tutors/${tutor.ma.toLowerCase()}/bang-diem.pdf`,
      icon: FileText,
    },
    {
      title: "Giấy tờ định danh (CCCD)",
      label: "Giấy tờ định danh",
      tag: "THÔNG TIN ĐÃ CHE",
      path: tutor.anhCccdMatTruoc,
      icon: IdCard,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Back link */}
      <div>
        <Link
          href="/dieu-phoi/gia-su"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#33465c] hover:text-[#116f7c] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại danh sách</span>
        </Link>
      </div>

      {/* Header Row matching Figma */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#10213a] tracking-tight">
          Xác minh hồ sơ {tutor.ma}
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
              TRANG_THAI_GIA_SU_BADGE[currentStatus],
            )}
          >
            <span className={cn("h-2 w-2 rounded-full", TRANG_THAI_GIA_SU_DOT[currentStatus])} />
            {TRANG_THAI_GIA_SU_LABEL[currentStatus]}
          </span>
          <span className="rounded-full border border-[#bce8ee] bg-[#ddf2f4]/70 px-3 py-1 text-xs font-semibold text-[#116f7c]">
            Tiếp nhận {formatDateShortVN(tutor.ngayUngTuyen)}
          </span>
        </div>
      </div>

      {feedbackNotice && <Notice tone={feedbackNotice.tone}>{feedbackNotice.message}</Notice>}

      {(localRejectReason || tutor.lyDoTuChoi) && currentStatus === TrangThaiGiaSu.BI_TU_CHOI && (
        <Notice tone="error" title="Lý do từ chối gần nhất">
          {localRejectReason ?? tutor.lyDoTuChoi}
        </Notice>
      )}

      {/* Only show when real API data is loaded; page falls back to mock on API error */}
      {apiTutor?.ma && <KhungCanhBao giaSuId={apiTutor.id} />}

      {isLoading && !apiTutor ? (
        <div className="rounded-xl border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
          Đang tải chi tiết hồ sơ gia sư...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left 2 Columns */}
          <div className="lg:col-span-2 space-y-6">
            {/* 1. Candidate Info Card */}
            <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-[#10213a]">{tutor.hoTen}</h2>
                  <p className="text-xs text-[#52677d]">
                    {tutor.email} · {tutor.soDienThoai} · CCCD: {tutor.soCccdDaChe}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-1.5 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-[#80520b]">
                      <span
                        className={cn("h-2 w-2 rounded-full", TRANG_THAI_GIA_SU_DOT[currentStatus])}
                      />
                      {TRANG_THAI_GIA_SU_LABEL[currentStatus]}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#116f7c]">
                      <span className="h-2 w-2 rounded-full bg-[#116f7c]" />
                      Đủ 4/4 tài liệu
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#eef2f6] text-sm">
                <div>
                  <p className="text-xs text-[#52677d]">Chuyên môn</p>
                  <p className="font-semibold text-[#10213a] mt-0.5">
                    {formatTutorSubjectsSummary(tutor)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#52677d]">Kinh nghiệm</p>
                  <p className="font-semibold text-[#10213a] mt-0.5">
                    {tutor.kinhNghiem ?? "Chưa cập nhật"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#52677d]">Học vấn</p>
                  <p className="font-semibold text-[#10213a] mt-0.5">
                    {tutor.truongDaoTao} · {tutor.chuyenNganh} ({tutor.nienKhoa})
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#52677d]">Khu vực &amp; Hình thức</p>
                  <p className="font-semibold text-[#10213a] mt-0.5">
                    {tutor.khuVucNhanDay.join(", ") || "Toàn TP.HCM"} ·{" "}
                    {HINH_THUC_DAY_LABEL[tutor.hinhThucDay]}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#52677d]">Thù lao mong muốn</p>
                  <p className="font-semibold text-[#116f7c] mt-0.5">
                    {tutor.thuLaoMongMuon ? `${formatVND(tutor.thuLaoMongMuon)} / buổi` : "Thỏa thuận"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#52677d]">Địa chỉ hiện tại</p>
                  <p className="font-semibold text-[#10213a] mt-0.5">{tutor.diaChi}</p>
                </div>
              </div>

              {tutor.gioiThieu && (
                <p className="text-sm text-[#33465c] leading-relaxed pt-2 border-t border-[#eef2f6]">
                  {tutor.gioiThieu}
                </p>
              )}
            </div>

            {/* 2. Tài liệu minh chứng Card */}
            <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#10213a]">Tài liệu minh chứng</h2>
                <p className="text-xs text-[#52677d] mt-0.5">
                  Tệp riêng tư · Chỉ nhân sự được cấp quyền xem
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {evidenceCards.map((doc) => {
                  const Icon = doc.icon;
                  return (
                    <div key={doc.label} className="space-y-2">
                      <div className="rounded-xl border border-[#dce4eb] bg-[#eef2f6]/80 p-4 space-y-3">
                        <Icon className="h-5 w-5 text-[#116f7c]" />
                        <p className="text-[11px] font-bold tracking-wider text-[#10213a] uppercase">
                          {doc.tag}
                        </p>
                        <div className="space-y-1.5">
                          <div className="h-1.5 w-full rounded-full bg-[#cbd5e1]" />
                          <div className="h-1.5 w-3/4 rounded-full bg-[#cbd5e1]" />
                        </div>
                        <p className="text-[11px] font-medium text-[#52677d] pt-1">
                          ● PDF · 1,2 MB
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#10213a]">{doc.label}</p>
                        <button
                          type="button"
                          onClick={() => handleOpenDocument(doc.label, doc.path)}
                          className="text-xs font-semibold text-[#116f7c] hover:underline inline-flex items-center gap-1 mt-0.5 cursor-pointer"
                        >
                          <span>Xem bản gốc</span>
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[#eef2f6] flex items-center justify-between text-xs">
                <span className="text-[#33465c] font-medium">
                  Ảnh chân dung · <span className="text-[#116f7c] font-semibold">✓ Chan_dung.jpg</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleOpenDocument("Ảnh chân dung", tutor.anhChanDung)}
                  className="font-semibold text-[#116f7c] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Xem ảnh</span>
                  <ExternalLink className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* 3. Lịch khả dụng Card */}
            <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-[#10213a]">Lịch khả dụng đăng ký</h2>
              <div className="overflow-x-auto rounded-lg border border-[#e5e7eb]">
                <table className="w-full text-center border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#f8fafc] border-b border-[#e5e7eb] text-[#52677d]">
                      <th className="py-2.5 px-3 text-left font-semibold text-[#10213a]">
                        Thời gian
                      </th>
                      {DAY_COLUMNS.slice(0, 6).map((day) => (
                        <th key={day.thu} className="py-2.5 px-2 font-semibold">
                          {day.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2f6]">
                    {STANDARD_TIME_SLOTS.map((slot) => (
                      <tr key={slot.label}>
                        <td className="py-2.5 px-3 text-left font-semibold text-[#10213a]">
                          {slot.label}
                        </td>
                        {DAY_COLUMNS.slice(0, 6).map((day) => {
                          const isAvailable = tutor.lichRanh.some(
                            (l) =>
                              l.thu === day.thu &&
                              l.gioBatDau === slot.gioBatDau &&
                              l.gioKetThuc === slot.gioKetThuc,
                          );
                          return (
                            <td key={day.thu} className="py-2.5 px-2">
                              {isAvailable ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#116f7c]">
                                  Rảnh ✓
                                </span>
                              ) : (
                                <span className="text-[#94a3b8]">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 4. Lịch sử xét duyệt Card */}
            <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-[#10213a]">Lịch sử xét duyệt</h2>
              <div className="space-y-3 text-xs">
                {currentStatus === TrangThaiGiaSu.DANG_HOAT_DONG && (
                  <div className="space-y-0.5">
                    <p className="font-semibold text-[#116f7c]">✓ Đã phê duyệt hồ sơ</p>
                    <p className="text-[#52677d]">
                      {tutor.nguoiDuyet ?? "Phạm Ngọc Linh"} xác nhận đạt chuẩn ·{" "}
                      {formatDateShortVN(tutor.ngayDuyet ?? tutor.ngayUngTuyen)}
                    </p>
                  </div>
                )}
                {currentStatus === TrangThaiGiaSu.BI_TU_CHOI && (
                  <div className="space-y-0.5">
                    <p className="font-semibold text-[#c63636]">✕ Đã từ chối hồ sơ</p>
                    <p className="text-[#52677d]">
                      Lý do: {localRejectReason ?? tutor.lyDoTuChoi ?? "Không đạt yêu cầu"}
                    </p>
                  </div>
                )}
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#10213a]">✓ Được phân công kiểm tra</p>
                  <p className="text-[#52677d]">
                    Phạm Ngọc Linh tiếp nhận · {formatDateShortVN(tutor.ngayUngTuyen)}
                  </p>
                </div>
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#10213a]">✓ Đã gửi hồ sơ</p>
                  <p className="text-[#52677d]">
                    {tutor.hoTen} tải lên 4 tài liệu · {formatDateShortVN(tutor.ngayUngTuyen)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            {/* 1. Danh sách kiểm tra Card */}
            <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-[#10213a]">Danh sách kiểm tra</h2>

              <div className="space-y-3">
                {VERIFICATION_CHECKLIST.map((item) => {
                  const checked = Boolean(checklist[item.id]);
                  return (
                    <label
                      key={item.id}
                      className="flex items-start gap-2.5 text-xs text-[#33465c] cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isReadOnlyManager}
                        onChange={() => toggleChecklist(item.id)}
                        className="mt-0.5 h-4 w-4 rounded border-[#cbd5e1] accent-[#116f7c] cursor-pointer disabled:cursor-not-allowed"
                      />
                      <span className={cn(checked ? "font-medium text-[#10213a]" : "text-[#52677d]")}>
                        {item.label}
                      </span>
                    </label>
                  );
                })}
              </div>

              {uncheckedCount > 0 ? (
                <div className="rounded-lg bg-[#fff7de] border border-[#f3dfa2] p-3 text-xs text-[#80520b] space-y-0.5">
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    Còn {uncheckedCount} bước trước khi duyệt
                  </p>
                  <p className="text-[11px]">Lịch phỏng vấn: 28/10 · 10:00 qua điện thoại.</p>
                </div>
              ) : (
                <div className="rounded-lg bg-[#ecfdf3] border border-[#bbf7d0] p-3 text-xs text-[#166534] font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Đã hoàn tất toàn bộ danh sách kiểm tra.
                </div>
              )}
            </div>

            {/* 2. Kết luận của người duyệt Card */}
            <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-[#10213a]">Kết luận của người duyệt</h2>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#52677d]">Ghi chú nội bộ</label>
                <textarea
                  rows={3}
                  value={internalNote}
                  readOnly={isReadOnlyManager}
                  onChange={(e) => setInternalNote(e.target.value)}
                  className="w-full rounded-lg border border-[#dce4eb] p-3 text-xs text-[#10213a] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20 focus:border-[#116f7c] read-only:bg-[#f5f8fa]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#52677d]">Kết quả</label>
                <select
                  value={conclusionOption}
                  disabled={isReadOnlyManager}
                  onChange={(e) => setConclusionOption(e.target.value)}
                  className="w-full h-10 rounded-lg border border-[#dce4eb] bg-white px-3 text-xs font-medium text-[#10213a] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20 focus:border-[#116f7c] disabled:bg-[#f5f8fa] disabled:cursor-not-allowed"
                >
                  <option value="CHO_PHONG_VAN">Chờ hoàn tất phỏng vấn</option>
                  <option value="DU_DIEU_KIEN">Đủ điều kiện phê duyệt</option>
                  <option value="CAN_BO_SUNG">Cần bổ sung giấy tờ</option>
                  <option value="TU_CHOI">Không đạt tiêu chuẩn</option>
                </select>
              </div>

              {isReadOnlyManager ? (
                <p className="rounded-lg bg-[#f5f8fa] border border-[#dce4eb] p-3 text-xs text-[#52677d]">
                  Chế độ Chủ trung tâm (chỉ xem): Thao tác phê duyệt, yêu cầu bổ sung và từ chối hồ sơ do Điều phối viên thực hiện.
                </p>
              ) : (
                <div className="space-y-2.5 pt-1">
                  <Button
                    type="button"
                    disabled={reviewMutation.isPending}
                    onClick={handleApprove}
                    className="w-full"
                  >
                    <Check className="h-4 w-4" />
                    <span>Phê duyệt hồ sơ</span>
                  </Button>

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

              <p className="text-[11px] text-[#52677d] leading-relaxed">
                Gia sư chỉ xuất hiện trong danh sách ghép lớp sau khi được phê duyệt.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Nhập lý do từ chối */}
      {rejectModalOpen && (
        <Modal
          title={`Từ chối hồ sơ ${tutor.ma}`}
          onClose={() => setRejectModalOpen(false)}
        >
          <form onSubmit={handleRejectSubmit} className="space-y-4">
            <p className="text-sm text-[#52677d]">
              Vui lòng nhập lý do từ chối để hệ thống ghi nhận và thông báo minh bạch cho
              ứng viên <strong>{tutor.hoTen}</strong>.
            </p>
            <textarea
              required
              rows={4}
              maxLength={500}
              value={rejectReasonInput}
              onChange={(e) => setRejectReasonInput(e.target.value)}
              placeholder="Ví dụ: Ảnh bằng tốt nghiệp bị mờ, không đọc được thông tin..."
              className="w-full rounded-lg border border-[#dce4eb] p-3 text-sm text-[#10213a] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20 focus:border-[#116f7c]"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectModalOpen(false)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={!rejectReasonInput.trim() || reviewMutation.isPending}
                className="bg-[#c63636] hover:bg-[#a62828] text-white"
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
            <p className="text-sm text-[#52677d]">
              Nhập nội dung giấy tờ hoặc thông tin ứng viên cần bổ sung thêm:
            </p>
            <textarea
              required
              rows={4}
              value={supplementNoteInput}
              onChange={(e) => setSupplementNoteInput(e.target.value)}
              placeholder="Ví dụ: Vui lòng bổ sung bảng điểm học kỳ gần nhất hoặc ảnh chân dung rõ nét..."
              className="w-full rounded-lg border border-[#dce4eb] p-3 text-sm text-[#10213a] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20 focus:border-[#116f7c]"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSupplementModalOpen(false)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={!supplementNoteInput.trim()}
                className="bg-[#116f7c] hover:bg-[#0e5c66] text-white"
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
            <div className="rounded-lg bg-[#f5f8fa] border border-[#dce4eb] p-4 space-y-2 text-xs text-[#33465c]">
              <p>
                <strong>Đường dẫn lưu trữ:</strong>{" "}
                <code className="bg-white px-1.5 py-0.5 rounded border border-[#dce4eb]">
                  {previewDoc.path}
                </code>
              </p>
              <p>
                <strong>Quyền truy cập:</strong> Tệp riêng tư · Signed URL hết hạn sau 5
                phút.
              </p>
            </div>

            {signedUrlMutation.isPending ? (
              <div className="py-10 text-center text-sm text-[#52677d]">
                Đang tạo liên kết bảo mật từ Storage...
              </div>
            ) : previewDoc.signedUrl ? (
              <div className="space-y-3">
                <a
                  href={previewDoc.signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#116f7c] hover:underline"
                >
                  <span>Mở tệp trong tab mới</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[#dce4eb] p-8 text-center space-y-2">
                <FileText className="h-10 w-10 text-[#116f7c] mx-auto" />
                <p className="text-sm font-semibold text-[#10213a]">
                  Bản xem trước minh chứng ({previewDoc.title})
                </p>
                <p className="text-xs text-[#52677d]">
                  Khi kết nối Supabase Storage thật, tệp PDF/ảnh gốc sẽ hiển thị trực tiếp
                  tại đây qua Signed URL.
                </p>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
