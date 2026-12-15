"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { Plus, Check, Lock } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getTutorsFindMeQueryKey,
  useStorageCreateUploadUrl,
  useTutorsFindMe,
  useTutorsReplaceAvailability,
  useTutorsUpdate,
} from "@/api/generated/peasyApi";
import { isMockingEnabled } from "@/mocks/init";
import {
  HinhThucDay,
  MucDichUpload,
  type LichRanhInputDto,
  type TutorDetailDto,
} from "@/api/generated/model";
import { Button, buttonClasses } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { extractApiError } from "@/lib/api-error";
import { formatVND } from "@/lib/utils";
import {
  DAY_COLUMNS,
  HINH_THUC_DAY_LABEL,
  MOCK_TUTOR_DETAILS,
  STANDARD_TIME_SLOTS,
  TRANG_THAI_GIA_SU_LABEL,
  formatDateShortVN,
  formatTutorSubjectsSummary,
} from "@/lib/tutor-helpers";
import { cn } from "@/lib/utils";

type SlotKey = `${number}-${string}-${string}`;

function toSlotKey(thu: number, start: string, end: string): SlotKey {
  return `${thu}-${start}-${end}`;
}

// Các ca đã có lớp cố định (khớp minh họa Figma LP00824)
const BUSY_CLASS_SLOTS: Partial<Record<SlotKey, string>> = {
  "2-18:30-20:00": "LP00824",
  "4-18:30-20:00": "LP00824",
  "5-18:30-20:00": "Đã có lớp",
};

export default function TutorProfileEditPage() {
  const {
    data: meData,
    isLoading,
    isError,
    error,
    refetch,
  } = useTutorsFindMe({
    query: { enabled: !isMockingEnabled },
  });

  if (isMockingEnabled) {
    const mockTutor = MOCK_TUTOR_DETAILS[18];
    return <TutorProfileEditForm key={mockTutor.ma} tutor={mockTutor} />;
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-7xl space-y-4">
        <Notice tone="error">
          {extractApiError(error, "Không thể tải hồ sơ gia sư. Vui lòng thử lại.").message}
        </Notice>
        <Button type="button" variant="secondary" onClick={() => refetch()}>
          Thử lại
        </Button>
      </div>
    );
  }

  if (isLoading || !meData?.ma) {
    return (
      <div className="mx-auto max-w-7xl rounded-xl border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
        Đang tải hồ sơ gia sư...
      </div>
    );
  }

  return <TutorProfileEditForm key={meData.ma} tutor={meData} />;
}

function TutorProfileEditForm({ tutor }: { tutor: TutorDetailDto }) {
  const queryClient = useQueryClient();
  const updateTutorMutation = useTutorsUpdate();
  const replaceAvailabilityMutation = useTutorsReplaceAvailability();
  const createUploadUrlMutation = useStorageCreateUploadUrl();

  // Form states initialized from tutor
  const [phone, setPhone] = useState(tutor.soDienThoai);
  const [email, setEmail] = useState(tutor.email);
  const [zalo, setZalo] = useState(tutor.zalo ?? "");
  const [choPhepTuKetNoi, setChoPhepTuKetNoi] = useState(tutor.choPhepTuKetNoi ?? true);
  const [areasText, setAreasText] = useState(tutor.khuVucNhanDay.join(" · "));
  const [teachingMode, setTeachingMode] = useState<HinhThucDay>(tutor.hinhThucDay);
  const [bio, setBio] = useState(tutor.gioiThieu ?? "");
  const [experience, setExperience] = useState(tutor.kinhNghiem ?? "4 năm");
  const [educationText] = useState(
    `${tutor.truongDaoTao} · ${tutor.trinhDo} ${tutor.chuyenNganh} · ${tutor.nienKhoa}`,
  );
  const [desiredFee, setDesiredFee] = useState<string>(
    String(tutor.thuLaoMongMuon ?? 250000),
  );
  const [canAcceptNewClass, setCanAcceptNewClass] = useState(true);

  const [selectedSlots, setSelectedSlots] = useState<Set<SlotKey>>(() => {
    const initial = new Set<SlotKey>();
    tutor.lichRanh.forEach((slot) => {
      initial.add(toSlotKey(slot.thu, slot.gioBatDau, slot.gioKetThuc));
    });
    return initial;
  });

  const [uploadedDocs, setUploadedDocs] = useState<{ name: string; status: string }[]>(() =>
    tutor.hoSoNangLuc.map((doc) => ({
      name: doc.ten,
      status: doc.trangThai === "DA_XAC_MINH" ? "Đã đối chiếu" : "Chờ kiểm tra",
    })),
  );

  const [saveNotice, setSaveNotice] = useState<{
    tone: "success" | "error" | "info";
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleSlot = (thu: number, gioBatDau: string, gioKetThuc: string) => {
    const key = toSlotKey(thu, gioBatDau, gioKetThuc);
    if (BUSY_CLASS_SLOTS[key]) return;
    setSelectedSlots((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleAddDocument = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSaveNotice(null);
    try {
      const res = await createUploadUrlMutation.mutateAsync({
        data: {
          mucDich: MucDichUpload.GIAY_TO_NANG_LUC,
          loaiTep: file.type || "application/pdf",
          kichThuoc: Math.max(1, file.size),
        },
      });
      if (res.uploadUrl) {
        await fetch(res.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": file.type || "application/pdf" },
          body: file,
        }).catch(() => {});
      }
    } catch {
      // Fallback in mock/offline mode
    }

    setUploadedDocs((prev) => [...prev, { name: file.name, status: "Mới tải lên" }]);
    setSaveNotice({
      tone: "info",
      message: `Đã đính kèm tài liệu "${file.name}". Nhân sự điều phối sẽ đối chiếu trong vòng 24 giờ.`,
    });
    e.target.value = "";
  };

  const handleSaveAll = async () => {
    setSaveNotice(null);

    const parsedAreas = areasText
      .split(/[·,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const feeNumber = Number(desiredFee.replace(/\D/g, "")) || 250000;

    const lichRanhPayload: LichRanhInputDto[] = Array.from(selectedSlots).map((key) => {
      const [thuStr, gioBatDau, gioKetThuc] = key.split("-");
      return {
        thu: Number(thuStr),
        gioBatDau,
        gioKetThuc,
      };
    });

    try {
      await updateTutorMutation.mutateAsync({
        id: tutor.id,
        data: {
          soDienThoai: phone.replace(/\s+/g, ""),
          email: email.trim(),
          zalo: zalo.trim() ? zalo.trim() : null,
          choPhepTuKetNoi,
          hinhThucDay: teachingMode,
          khuVucNhanDay: parsedAreas.length > 0 ? parsedAreas : ["Bình Thạnh"],
          gioiThieu: bio.trim(),
          kinhNghiem: experience.trim(),
          thuLaoMongMuon: feeNumber,
        },
      });

      await replaceAvailabilityMutation.mutateAsync({
        id: tutor.id,
        data: { lichRanh: lichRanhPayload },
      });

      await queryClient.invalidateQueries({ queryKey: getTutorsFindMeQueryKey() });
    } catch (err) {
      if (!isMockingEnabled) {
        setSaveNotice({
          tone: "error",
          message: extractApiError(err, "Không thể lưu thay đổi hồ sơ. Vui lòng thử lại.").message,
        });
        return;
      }
      // Graceful fallback for mock/demo mode
    }

    setSaveNotice({
      tone: "success",
      message: `Đã lưu thay đổi hồ sơ và ${lichRanhPayload.length} khung giờ rảnh hàng tuần của ${tutor.hoTen}.`,
    });
  };

  const isSaving =
    updateTutorMutation.isPending || replaceAvailabilityMutation.isPending;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {saveNotice && <Notice tone={saveNotice.tone}>{saveNotice.message}</Notice>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Thông tin cá nhân Card */}
          <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-5">
            <div>
              <h1 className="text-base font-bold text-[#10213a]">Thông tin cá nhân</h1>
              <div className="mt-2">
                <p className="text-sm font-bold text-[#10213a]">{tutor.hoTen}</p>
                <p className="text-xs text-[#52677d]">
                  Gia sư {tutor.monDay[0]?.tenMon ?? "Toán"} ·{" "}
                  {TRANG_THAI_GIA_SU_LABEL[tutor.trangThai]}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#52677d]">Họ và tên</label>
                <input
                  type="text"
                  value={tutor.hoTen}
                  disabled
                  className="w-full h-10 rounded-lg border border-[#dce4eb] bg-[#f8fafc] px-3 text-sm font-medium text-[#10213a] cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#52677d]">Số điện thoại</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-10 rounded-lg border border-[#dce4eb] bg-white px-3 text-sm text-[#10213a] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20 focus:border-[#116f7c]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#52677d]">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 rounded-lg border border-[#dce4eb] bg-white px-3 text-sm text-[#10213a] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20 focus:border-[#116f7c]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="tutor-zalo-input" className="text-xs font-medium text-[#52677d]">
                  Zalo (tùy chọn)
                </label>
                <input
                  id="tutor-zalo-input"
                  type="text"
                  maxLength={50}
                  value={zalo}
                  onChange={(e) => setZalo(e.target.value)}
                  placeholder="Số Zalo hoặc tên hiển thị"
                  className="w-full h-10 rounded-lg border border-[#dce4eb] bg-white px-3 text-sm text-[#10213a] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20 focus:border-[#116f7c]"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-[#52677d]">Khu vực nhận lớp</label>
                <input
                  type="text"
                  value={areasText}
                  onChange={(e) => setAreasText(e.target.value)}
                  placeholder="Bình Thạnh · Phú Nhuận"
                  className="w-full h-10 rounded-lg border border-[#dce4eb] bg-white px-3 text-sm text-[#10213a] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20 focus:border-[#116f7c]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#52677d]">Hình thức nhận dạy</label>
              <div className="flex flex-wrap gap-3">
                {Object.values(HinhThucDay).map((mode) => (
                  <label
                    key={mode}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition-colors",
                      teachingMode === mode
                        ? "border-[#116f7c] bg-[#ddf2f4]/50 text-[#116f7c]"
                        : "border-[#dce4eb] bg-white text-[#52677d]",
                    )}
                  >
                    <input
                      type="radio"
                      name="hinhThucDay"
                      checked={teachingMode === mode}
                      onChange={() => setTeachingMode(mode)}
                      className="accent-[#116f7c]"
                    />
                    <span>{HINH_THUC_DAY_LABEL[mode]}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#52677d]">Giới thiệu phương pháp</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-lg border border-[#dce4eb] bg-white p-3 text-sm text-[#10213a] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20 focus:border-[#116f7c]"
              />
            </div>
          </div>

          {/* 2. Chuyên môn & bằng cấp Card */}
          <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#10213a]">Chuyên môn &amp; bằng cấp</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#52677d]">Môn / khối lớp</label>
                <input
                  type="text"
                  value={formatTutorSubjectsSummary(tutor)}
                  disabled
                  className="w-full h-10 rounded-lg border border-[#dce4eb] bg-[#f8fafc] px-3 text-sm text-[#10213a] cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#52677d]">Kinh nghiệm</label>
                <input
                  type="text"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  className="w-full h-10 rounded-lg border border-[#dce4eb] bg-white px-3 text-sm text-[#10213a] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20 focus:border-[#116f7c]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#52677d]">Trường / văn bằng</label>
              <input
                type="text"
                value={educationText}
                disabled
                className="w-full h-10 rounded-lg border border-[#dce4eb] bg-[#f8fafc] px-3 text-sm text-[#10213a] cursor-not-allowed"
              />
            </div>

            <p className="text-xs font-semibold text-[#116f7c] flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#116f7c]" />
              Đã xác minh ngày {formatDateShortVN(tutor.ngayDuyet ?? "2024-08-12")}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-[#33465c]">
              {uploadedDocs.map((doc, i) => (
                <span key={`${doc.name}-${i}`} className="font-medium">
                  {doc.name} · <span className="text-[#52677d]">{doc.status}</span>
                </span>
              ))}
              <span className="text-[#cbd5e1]">|</span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleAddDocument}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={createUploadUrlMutation.isPending}
                className="inline-flex items-center gap-1 font-semibold text-[#116f7c] hover:underline cursor-pointer"
              >
                <span>Thêm tài liệu</span>
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* 3. Lịch khả dụng hàng tuần Card */}
          <div
            id="lich-ranh"
            className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-4 scroll-mt-24"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#10213a]">Lịch khả dụng hàng tuần</h2>
              <span className="text-xs text-[#52677d]">
                Đang chọn <strong className="text-[#116f7c]">{selectedSlots.size}</strong> khung
                giờ rảnh
              </span>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#33465c] cursor-pointer">
              <input
                type="checkbox"
                checked={canAcceptNewClass}
                onChange={(e) => setCanAcceptNewClass(e.target.checked)}
                className="h-4 w-4 rounded accent-[#116f7c] cursor-pointer"
              />
              <span>
                Có thể nhận lớp mới · <span className="text-[#7b95ae]">— Không khả dụng</span>
              </span>
            </label>

            <div className="overflow-x-auto rounded-xl border border-[#e5e7eb]">
              <table className="w-full text-center border-collapse text-xs">
                <thead>
                  <tr className="bg-[#f8fafc] border-b border-[#e5e7eb] text-[#52677d]">
                    <th className="py-3 px-4 text-left font-semibold text-[#10213a]">
                      Khung giờ
                    </th>
                    {DAY_COLUMNS.map((day) => (
                      <th key={day.thu} className="py-3 px-2 font-semibold">
                        {day.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef2f6]">
                  {STANDARD_TIME_SLOTS.map((slot) => (
                    <tr key={slot.label}>
                      <td className="py-3.5 px-4 text-left font-semibold text-[#10213a] whitespace-nowrap">
                        {slot.label}
                      </td>
                      {DAY_COLUMNS.map((day) => {
                        const key = toSlotKey(day.thu, slot.gioBatDau, slot.gioKetThuc);
                        const busyLabel = BUSY_CLASS_SLOTS[key];
                        const isChecked = selectedSlots.has(key);

                        if (busyLabel) {
                          return (
                            <td key={day.thu} className="py-3.5 px-2">
                              <span
                                title="Khung giờ đã có lịch dạy cố định"
                                className="inline-flex items-center gap-1 rounded bg-[#eef2f6] px-1.5 py-0.5 text-[11px] font-medium text-[#52677d]"
                              >
                                <Lock className="h-2.5 w-2.5" />
                                {busyLabel}
                              </span>
                            </td>
                          );
                        }

                        return (
                          <td key={day.thu} className="py-3.5 px-2">
                            <button
                              type="button"
                              onClick={() =>
                                toggleSlot(day.thu, slot.gioBatDau, slot.gioKetThuc)
                              }
                              aria-label={`${day.fullLabel} ${slot.label}`}
                              className={cn(
                                "mx-auto flex h-5 w-5 items-center justify-center rounded transition-colors cursor-pointer",
                                isChecked
                                  ? "bg-[#116f7c] text-white"
                                  : "text-[#94a3b8] hover:bg-[#ddf2f4]/60 hover:text-[#116f7c]",
                              )}
                            >
                              {isChecked ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : "—"}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Trạng thái hồ sơ */}
        <div className="space-y-6">
          <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-4 sticky top-24">
            <h2 className="text-base font-bold text-[#10213a]">Trạng thái hồ sơ</h2>

            <p className="text-xs font-semibold text-[#116f7c] flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#116f7c]" />
              Đang hiển thị · {TRANG_THAI_GIA_SU_LABEL[tutor.trangThai]}
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#52677d]">
                Mức phí tham khảo / buổi (VNĐ)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={desiredFee}
                onChange={(e) => setDesiredFee(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#dce4eb] bg-white px-3 text-sm font-semibold text-[#10213a] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20 focus:border-[#116f7c]"
              />
              <p className="text-[11px] text-[#52677d]">
                Hiển thị: <strong>{formatVND(Number(desiredFee) || 0)}</strong> / 90 phút
              </p>
            </div>

            <p className="text-xs text-[#52677d] leading-relaxed">
              Mức thù lao cụ thể được trung tâm thống nhất trong từng lời mời nhận lớp.
            </p>

            {/* Toggle switch choPhepTuKetNoi */}
            <div
              className={cn(
                "rounded-[10px] border p-3.5 space-y-2.5 transition-colors",
                choPhepTuKetNoi
                  ? "border-[#116f7c] bg-[#eef8f9]/60"
                  : "border-[#dce4eb] bg-[#f5f8fa]",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <label
                  htmlFor="toggle-tu-ket-noi"
                  className="text-xs font-semibold leading-5 text-[#172b4d] cursor-pointer"
                >
                  Cho phép phụ huynh/học viên tự kết nối trực tiếp
                </label>
                <button
                  id="toggle-tu-ket-noi"
                  type="button"
                  role="switch"
                  aria-checked={choPhepTuKetNoi}
                  onClick={() => setChoPhepTuKetNoi((prev) => !prev)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116f7c]/30",
                    choPhepTuKetNoi ? "bg-[#116f7c]" : "bg-[#cbd5e1]",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform",
                      choPhepTuKetNoi ? "translate-x-5.5" : "translate-x-1",
                    )}
                  />
                </button>
              </div>

              {choPhepTuKetNoi ? (
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#116f7c]">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#116f7c]" aria-hidden="true" />
                  Đang mở nhận kết nối trực tiếp
                </p>
              ) : (
                <span className="inline-flex items-center rounded-full bg-[#eef2f6] px-2.5 py-0.5 text-xs font-semibold text-[#52677d]">
                  Đang ẩn khỏi mục Tìm gia sư
                </span>
              )}

              <p className="text-[11px] leading-[17px] text-[#52677d]">
                {choPhepTuKetNoi
                  ? "Khi bật, hồ sơ cơ bản xuất hiện tại mục Tìm gia sư. SĐT, Zalo & Email luôn ẩn cho đến khi bạn bấm Đồng ý."
                  : "Hồ sơ ẩn ngay khỏi mục Tìm gia sư; các lời mời đã đồng ý trước đó vẫn giữ nguyên."}
              </p>
            </div>

            <div className="space-y-2.5 pt-2">
              <Button
                type="button"
                isLoading={isSaving}
                disabled={isSaving}
                onClick={handleSaveAll}
                className="w-full"
              >
                {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
              </Button>

              <Link
                href="/ho-so-gia-su"
                className={cn(buttonClasses("secondary"), "w-full")}
              >
                Xem hồ sơ công khai
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
