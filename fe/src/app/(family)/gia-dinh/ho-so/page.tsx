"use client";

import React, { Suspense } from "react";
import { useParentsFindMe } from "@/api/generated/peasyApi";
import { ErrorState } from "@/components/common/error-state";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { HoSoHocVienView } from "@/components/ho-so/ho-so-hoc-vien-view";
import { HoSoPhuHuynhView } from "@/components/ho-so/ho-so-phu-huynh-view";
import { extractApiError } from "@/lib/api-error";

/**
 * OQ-2A: Tự nhận diện Phụ huynh (GET /api/parents/me -> 200)
 * vs Học viên tự đại diện 18+ (GET /api/parents/me -> 404).
 */
export default function GiaDinhHoSoPage() {
  const { data, isPending, isError, error, refetch } = useParentsFindMe({
    query: { retry: false },
  });

  if (isPending) {
    return <LoadingSkeleton variant="detail" />;
  }

  if (isError) {
    const parsed = extractApiError(error, "Không thể tải hồ sơ cá nhân.");
    if (parsed.statusCode === 404) {
      return (
        <Suspense fallback={<LoadingSkeleton variant="detail" />}>
          <HoSoHocVienView isSelfRepresented />
        </Suspense>
      );
    }
    return (
      <div className="mx-auto max-w-[1180px]">
        <ErrorState
          variant="retry"
          title="Không thể tải hồ sơ cá nhân"
          message={parsed.message}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!data) {
    return <LoadingSkeleton variant="detail" />;
  }

  return <HoSoPhuHuynhView parent={data} onReload={() => refetch()} />;
}
