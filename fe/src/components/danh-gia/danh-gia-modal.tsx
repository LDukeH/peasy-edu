"use client";

import { useState } from "react";
import type { PendingTutorReviewDto, TutorReviewDto } from "@/api/generated/model";
import {
  useTutorReviewsCreate,
  useTutorReviewsUpdate,
} from "@/api/generated/peasyApi";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { extractApiError } from "@/lib/api-error";
import { ChonDiem } from "./diem-danh-gia";

type Scores = {
  diemChuyenMon: number | null;
  diemPhuongPhap: number | null;
  diemDungGio: number | null;
  diemThaiDo: number | null;
};

type FieldErrors = Partial<Record<keyof Scores, string>>;

type Props =
  | {
      mode: "create";
      pending: PendingTutorReviewDto;
      /** Kỳ từ pendingData tại thời điểm mở modal; không tính lại trên client. */
      kyThang: string;
      onClose: () => void;
      onSuccess: () => void;
    }
  | {
      mode: "edit";
      review: TutorReviewDto;
      onClose: () => void;
      onSuccess: () => void;
    };

/** format "2026-11" → "tháng 11/2026" */
function formatKy(ky: string): string {
  const [yyyy, mm] = ky.split("-");
  if (!yyyy || !mm) return ky;
  return `tháng ${Number(mm)}/${yyyy}`;
}

function validate(s: Scores): FieldErrors {
  return {
    diemChuyenMon: s.diemChuyenMon === null ? "Vui lòng chọn điểm" : undefined,
    diemPhuongPhap: s.diemPhuongPhap === null ? "Vui lòng chọn điểm" : undefined,
    diemDungGio: s.diemDungGio === null ? "Vui lòng chọn điểm" : undefined,
    diemThaiDo: s.diemThaiDo === null ? "Vui lòng chọn điểm" : undefined,
  };
}

export function DanhGiaModal(props: Props) {
  const [scores, setScores] = useState<Scores>(() => {
    if (props.mode === "edit") {
      return {
        diemChuyenMon: props.review.diemChuyenMon,
        diemPhuongPhap: props.review.diemPhuongPhap,
        diemDungGio: props.review.diemDungGio,
        diemThaiDo: props.review.diemThaiDo,
      };
    }
    return {
      diemChuyenMon: null,
      diemPhuongPhap: null,
      diemDungGio: null,
      diemThaiDo: null,
    };
  });

  const [nhanXet, setNhanXet] = useState(() =>
    props.mode === "edit" ? (props.review.nhanXet ?? "") : "",
  );

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleScoreChange = (key: keyof Scores, v: number) => {
    setScores((prev) => ({ ...prev, [key]: v }));
    // clear error for this criterion when user picks a score
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const createMutation = useTutorReviewsCreate({
    mutation: {
      onSuccess: () => props.onSuccess(),
      onError: (err) =>
        setSubmitError(extractApiError(err, "Không thể gửi đánh giá. Vui lòng thử lại.").message),
    },
  });

  const updateMutation = useTutorReviewsUpdate({
    mutation: {
      onSuccess: () => props.onSuccess(),
      onError: (err) =>
        setSubmitError(
          extractApiError(err, "Không thể cập nhật đánh giá. Vui lòng thử lại.").message,
        ),
    },
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = () => {
    const errs = validate(scores);
    if (Object.values(errs).some(Boolean)) {
      setFieldErrors(errs);
      return;
    }
    setSubmitError(null);
    const payload = {
      diemChuyenMon: scores.diemChuyenMon!,
      diemPhuongPhap: scores.diemPhuongPhap!,
      diemDungGio: scores.diemDungGio!,
      diemThaiDo: scores.diemThaiDo!,
      ...(nhanXet.trim() ? { nhanXet: nhanXet.trim() } : {}),
    };

    if (props.mode === "create") {
      createMutation.mutate({
        data: {
          ...payload,
          lopHocId: props.pending.lopHocId,
          giaSuId: props.pending.giaSuId,
          kyThang: props.kyThang,
        },
      });
    } else {
      updateMutation.mutate({ id: props.review.id, data: payload });
    }
  };

  const title =
    props.mode === "edit"
      ? `Sửa đánh giá – ${props.review.tenGiaSu}`
      : `Đánh giá gia sư – ${props.pending.tenGiaSu}`;

  const ky = props.mode === "edit" ? props.review.kyThang : props.kyThang;

  return (
    <Modal title={title} onClose={props.onClose} disableClose={isPending}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-[#52677d]">
          Kỳ: <span className="font-medium text-[#33465c]">{formatKy(ky)}</span>
          {props.mode === "create" && (
            <>
              {" · "}Lớp: <span className="font-medium text-[#33465c]">{props.pending.maLop}</span>
              {" · "}Môn: <span className="font-medium text-[#33465c]">{props.pending.tenMon}</span>
            </>
          )}
          {props.mode === "edit" && (
            <>
              {" · "}Lớp: <span className="font-medium text-[#33465c]">{props.review.maLop}</span>
            </>
          )}
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ChonDiem
            label="Chuyên môn"
            value={scores.diemChuyenMon}
            onChange={(v) => handleScoreChange("diemChuyenMon", v)}
            error={fieldErrors.diemChuyenMon}
            disabled={isPending}
          />
          <ChonDiem
            label="Phương pháp"
            value={scores.diemPhuongPhap}
            onChange={(v) => handleScoreChange("diemPhuongPhap", v)}
            error={fieldErrors.diemPhuongPhap}
            disabled={isPending}
          />
          <ChonDiem
            label="Đúng giờ"
            value={scores.diemDungGio}
            onChange={(v) => handleScoreChange("diemDungGio", v)}
            error={fieldErrors.diemDungGio}
            disabled={isPending}
          />
          <ChonDiem
            label="Thái độ"
            value={scores.diemThaiDo}
            onChange={(v) => handleScoreChange("diemThaiDo", v)}
            error={fieldErrors.diemThaiDo}
            disabled={isPending}
          />
        </div>

        <div className="flex flex-col gap-1">
          <TextareaField
            variant="dialog"
            label="Nhận xét (không bắt buộc)"
            placeholder="Nhận xét về gia sư trong kỳ này…"
            rows={3}
            maxLength={1000}
            value={nhanXet}
            onChange={(e) => setNhanXet(e.target.value)}
            disabled={isPending}
          />
          <p className="self-end text-xs tabular-nums text-[#52677d]">
            {nhanXet.length}/1000 ký tự
          </p>
        </div>

        {submitError && (
          <p
            role="alert"
            className="rounded-[8px] border border-[#c93b3b]/30 bg-[#fdeeee] px-3 py-2 text-xs font-medium text-[#9f2424]"
          >
            {submitError}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2.5 pt-1">
          <Button variant="secondary" onClick={props.onClose} disabled={isPending}>
            Hủy
          </Button>
          <Button onClick={handleSubmit} isLoading={isPending}>
            {props.mode === "edit" ? "Lưu thay đổi" : "Gửi đánh giá"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
