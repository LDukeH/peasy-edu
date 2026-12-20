"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  HinhThucHoc,
  type DirectTutorDetailDto,
  type DirectTutorSummaryDto,
} from "@/api/generated/model";
import {
  getDirectConnectionsGetTutorDetailQueryKey,
  getDirectConnectionsListSentQueryKey,
  getDirectConnectionsListTutorsQueryKey,
  useDirectConnectionsCreate,
} from "@/api/generated/peasyApi";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, SelectField, TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { extractApiError } from "@/lib/api-error";
import { KHOI_LOP_THEO_CAP } from "@/lib/subject-catalog";
import { cn } from "@/lib/utils";
import {
  HINH_THUC_HOC_LABEL,
  formatMonDayChip,
  getAvailableLearningModes,
} from "./helpers";
import { VerificationBadge } from "./status-badges";

const MAX_CAP_LOP = 50;
const MAX_KHUNG_GIO = 300;
const MAX_LOI_NHAN = 1000;

export function SendConnectionModal({
  tutor,
  pendingCount,
  pendingLimit = 5,
  onClose,
  onSuccess,
}: {
  tutor: DirectTutorSummaryDto | DirectTutorDetailDto;
  pendingCount: number;
  pendingLimit?: number;
  onClose: () => void;
  onSuccess: (tutorName: string) => void;
}) {
  const queryClient = useQueryClient();
  const availableModes = getAvailableLearningModes(tutor.hinhThucDay);

  const [monHocId, setMonHocId] = useState<string>(
    tutor.monDay[0] ? String(tutor.monDay[0].monHocId) : "",
  );
  const [capLop, setCapLop] = useState("");
  const [hinhThuc, setHinhThuc] = useState<HinhThucHoc>(availableModes[0] ?? HinhThucHoc.TAI_NHA);
  const [khungGioMongMuon, setKhungGioMongMuon] = useState("");
  const [loiNhan, setLoiNhan] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    monHocId?: string;
    capLop?: string;
    khungGioMongMuon?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isQuotaReached = pendingCount >= pendingLimit;

  const selectedMon = tutor.monDay.find((m) => String(m.monHocId) === monHocId);
  const suggestedGrades = selectedMon
    ? Array.from(
        new Set(selectedMon.capHoc.flatMap((cap) => KHOI_LOP_THEO_CAP[cap] ?? [])),
      ).slice(0, 6)
    : [];

  const createMutation = useDirectConnectionsCreate({
    mutation: {
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: getDirectConnectionsListTutorsQueryKey(),
        });
        void queryClient.invalidateQueries({
          queryKey: getDirectConnectionsGetTutorDetailQueryKey(tutor.id),
        });
        void queryClient.invalidateQueries({
          queryKey: getDirectConnectionsListSentQueryKey(),
        });
        onSuccess(tutor.hoTen);
      },
      onError: (err) => {
        setSubmitError(extractApiError(err, "Không thể gửi lời mời kết nối.").message);
      },
    },
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const nextErrors: typeof fieldErrors = {};
    const parsedMonHocId = Number(monHocId);
    if (!monHocId || Number.isNaN(parsedMonHocId) || parsedMonHocId < 1) {
      nextErrors.monHocId = "Vui lòng chọn môn học.";
    }
    const trimmedCapLop = capLop.trim();
    if (!trimmedCapLop) {
      nextErrors.capLop = "Vui lòng nhập cấp lớp hoặc mục tiêu lớp học.";
    } else if (trimmedCapLop.length > MAX_CAP_LOP) {
      nextErrors.capLop = `Cấp lớp tối đa ${MAX_CAP_LOP} ký tự.`;
    }
    const trimmedKhungGio = khungGioMongMuon.trim();
    if (!trimmedKhungGio) {
      nextErrors.khungGioMongMuon = "Vui lòng nhập khung giờ học mong muốn.";
    } else if (trimmedKhungGio.length > MAX_KHUNG_GIO) {
      nextErrors.khungGioMongMuon = `Khung giờ tối đa ${MAX_KHUNG_GIO} ký tự.`;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    createMutation.mutate({
      data: {
        giaSuId: tutor.id,
        monHocId: parsedMonHocId,
        capLop: trimmedCapLop,
        hinhThuc,
        khungGioMongMuon: trimmedKhungGio,
        loiNhan: loiNhan.trim() ? loiNhan.trim() : undefined,
      },
    });
  };

  return (
    <Modal
      title="Gửi lời mời kết nối trực tiếp"
      onClose={onClose}
      disableClose={createMutation.isPending}
      maxWidth="max-w-[540px]"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {/* Recipient & Quota bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa] px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-xs text-[#52677d]">Gia sư nhận:</span>
            <span className="truncate text-sm font-semibold text-[#172b4d]">
              {tutor.hoTen} ({tutor.ma})
            </span>
            <VerificationBadge verified={tutor.daXacMinhHoSo} />
          </div>
          <Badge
            variant={isQuotaReached ? "destructive" : "accent"}
            className="rounded-full px-2.5 py-0.5 text-xs tabular-nums"
          >
            {pendingCount} / {pendingLimit} đang chờ
          </Badge>
        </div>

        {/* Quota reached warning */}
        {isQuotaReached && (
          <Notice tone="error" title={`Đã đạt giới hạn ${pendingLimit} lời mời đang chờ`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Bạn chỉ được giữ tối đa {pendingLimit} lời mời kết nối đang chờ phản hồi cùng
                lúc. Vui lòng hủy bớt hoặc chờ gia sư phản hồi.
              </span>
              <Link
                href="/gia-dinh/ket-noi"
                className="font-semibold text-[#9f2424] underline underline-offset-4"
              >
                Quản lý lời mời →
              </Link>
            </div>
          </Notice>
        )}

        {/* Subject select */}
        <SelectField
          label="Môn học *"
          variant="dialog"
          value={monHocId}
          onChange={(e) => {
            setMonHocId(e.target.value);
            if (fieldErrors.monHocId) {
              setFieldErrors((prev) => ({ ...prev, monHocId: undefined }));
            }
          }}
          error={fieldErrors.monHocId}
          disabled={createMutation.isPending || isQuotaReached || tutor.monDay.length === 0}
        >
          {tutor.monDay.length === 0 ? (
            <option value="">Gia sư chưa khai báo môn dạy</option>
          ) : (
            tutor.monDay.map((m) => (
              <option key={m.id} value={String(m.monHocId)}>
                {formatMonDayChip(m)}
              </option>
            ))
          )}
        </SelectField>

        {/* Grade / capLop */}
        <div className="flex flex-col gap-1.5">
          <Field
            label="Cấp lớp / Mục tiêu *"
            variant="dialog"
            placeholder="Ví dụ: Lớp 8, Luyện thi vào 10, THPT..."
            maxLength={MAX_CAP_LOP}
            value={capLop}
            onChange={(e) => {
              setCapLop(e.target.value);
              if (fieldErrors.capLop) {
                setFieldErrors((prev) => ({ ...prev, capLop: undefined }));
              }
            }}
            error={fieldErrors.capLop}
            hint={`Tối đa ${MAX_CAP_LOP} ký tự (${capLop.length}/${MAX_CAP_LOP})`}
            disabled={createMutation.isPending || isQuotaReached}
          />
          {suggestedGrades.length > 0 && !isQuotaReached && (
            <div className="flex flex-wrap gap-1.5">
              {suggestedGrades.map((grade) => (
                <button
                  key={grade}
                  type="button"
                  onClick={() => {
                    setCapLop(grade);
                    setFieldErrors((prev) => ({ ...prev, capLop: undefined }));
                  }}
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer",
                    capLop === grade
                      ? "border-[#116f7c] bg-[#ddf2f4] text-[#116f7c]"
                      : "border-[#dce4eb] bg-white text-[#52677d] hover:bg-[#f5f8fa]",
                  )}
                >
                  {grade}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Learning mode */}
        <fieldset className="flex flex-col gap-1.5" disabled={createMutation.isPending || isQuotaReached}>
          <legend className="text-[13px] font-semibold leading-5 text-[#172b4d]">
            Hình thức học *
          </legend>
          <div className="grid grid-cols-2 gap-2.5">
            {[HinhThucHoc.TAI_NHA, HinhThucHoc.ONLINE].map((mode) => {
              const supported = availableModes.includes(mode);
              const selected = hinhThuc === mode;
              return (
                <label
                  key={mode}
                  className={cn(
                    "flex items-center gap-2.5 rounded-[8px] border px-3.5 py-2.5 text-sm font-medium transition-colors",
                    !supported
                      ? "cursor-not-allowed border-[#dce4eb] bg-[#eaf0f5]/70 text-[#8594a8]"
                      : selected
                        ? "cursor-pointer border-[#116f7c] bg-[#eaf7fa] text-[#116f7c]"
                        : "cursor-pointer border-[#bac7d6] bg-white text-[#33465c] hover:bg-[#f5f8fa]",
                  )}
                >
                  <input
                    type="radio"
                    name="hinhThuc"
                    value={mode}
                    checked={selected}
                    disabled={!supported || createMutation.isPending || isQuotaReached}
                    onChange={() => setHinhThuc(mode)}
                    className="h-4 w-4 accent-[#116f7c]"
                  />
                  <span>{HINH_THUC_HOC_LABEL[mode]}</span>
                </label>
              );
            })}
          </div>
          {availableModes.length === 1 && (
            <p className="text-xs text-[#52677d]">
              Gia sư hiện chỉ nhận dạy hình thức {HINH_THUC_HOC_LABEL[availableModes[0]!]}.
            </p>
          )}
        </fieldset>

        {/* Preferred time */}
        <Field
          label="Khung giờ mong muốn *"
          variant="dialog"
          placeholder="Ví dụ: Tối Thứ 2, Thứ 4, Thứ 6 (18:30–20:00)"
          maxLength={MAX_KHUNG_GIO}
          value={khungGioMongMuon}
          onChange={(e) => {
            setKhungGioMongMuon(e.target.value);
            if (fieldErrors.khungGioMongMuon) {
              setFieldErrors((prev) => ({ ...prev, khungGioMongMuon: undefined }));
            }
          }}
          error={fieldErrors.khungGioMongMuon}
          disabled={createMutation.isPending || isQuotaReached}
        />

        {/* Message */}
        <div className="flex flex-col gap-1">
          <TextareaField
            label="Lời nhắn gửi gia sư (tùy chọn)"
            variant="dialog"
            placeholder="Giới thiệu ngắn về trình độ hiện tại và mục tiêu học tập của học viên..."
            rows={3}
            maxLength={MAX_LOI_NHAN}
            value={loiNhan}
            onChange={(e) => setLoiNhan(e.target.value)}
            disabled={createMutation.isPending || isQuotaReached}
          />
          <p className="self-end text-xs tabular-nums text-[#52677d]">
            {loiNhan.length}/{MAX_LOI_NHAN} ký tự
          </p>
        </div>

        {/* Free + 48h note */}
        <Notice tone="brand" small title="Miễn phí mở khóa (0đ) · Hạn phản hồi 48 giờ">
          Liên hệ SĐT/Zalo/Email chỉ được chia sẻ 2 chiều khi gia sư đồng ý. Không tạo lớp trên hệ thống.
        </Notice>

        {submitError && (
          <Notice tone="error" small>
            {submitError}
          </Notice>
        )}

        <div className="flex flex-wrap justify-end gap-2.5 pt-1">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={createMutation.isPending}
          >
            Hủy
          </Button>
          <Button
            type="submit"
            variant="default"
            disabled={isQuotaReached || tutor.monDay.length === 0}
            isLoading={createMutation.isPending}
          >
            Gửi lời mời kết nối
          </Button>
        </div>
      </form>
    </Modal>
  );
}
