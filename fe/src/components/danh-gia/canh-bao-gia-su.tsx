"use client";

import type { TutorWarningDto } from "@/api/generated/model";
import { useTutorReviewsFindWarnings } from "@/api/generated/peasyApi";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { extractApiError } from "@/lib/api-error";

/** Inline warning badge for a row on the coordinator tutor list. */
export function NhanCanhBao({ canhBao }: { canhBao: TutorWarningDto }) {
  const title = canhBao.lyDo.join("; ");
  return (
    <span
      title={title}
      className="relative inline-flex items-center rounded-[6px] border border-[#b2730d]/30 bg-[#fff7de] px-2 py-0.5 text-[11px] font-semibold leading-4 text-[#7a440a]"
    >
      Cảnh báo
      <span className="sr-only">: {title}</span>
    </span>
  );
}

/**
 * Warning / stats block for the tutor profile page.
 * Only render when apiTutor is confirmed loaded (not from mock fallback).
 */
export function KhungCanhBao({ giaSuId }: { giaSuId: number }) {
  const { data, isLoading, isError, error, refetch } = useTutorReviewsFindWarnings({ giaSuId });

  // Brief: loading needs no indicator on the profile
  if (isLoading) return null;

  if (isError) {
    return (
      <Notice tone="error" title="Không thể tải dữ liệu cảnh báo">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>{extractApiError(error).message}</span>
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Thử lại
          </Button>
        </div>
      </Notice>
    );
  }

  const item = data?.items.find((w) => w.giaSuId === giaSuId);

  if (!item) {
    if (!data) return null;
    return (
      <p className="text-sm text-[#52677d]">Chưa có đánh giá trong {data.cacKy.length} kỳ gần nhất.</p>
    );
  }

  // Server already truncated to 2 decimal places; toFixed formats without re-rounding valid values
  const diemHienThi = item.diemTrungBinh.toFixed(2).replace(".", ",");
  const stats = `Điểm trung bình: ${diemHienThi} · Số đánh giá: ${item.soDanhGia} · Số không tốt: ${item.soDanhGiaKhongTot}`;

  if (item.coCanhBao) {
    return (
      <Notice tone="warning" title="Cảnh báo đánh giá">
        <p>{stats}</p>
        {item.lyDo.length > 0 && (
          <ul className="mt-1 list-disc list-inside">
            {item.lyDo.map((ly) => (
              <li key={ly}>{ly}</li>
            ))}
          </ul>
        )}
      </Notice>
    );
  }

  return <p className="text-sm text-[#52677d]">{stats}</p>;
}
