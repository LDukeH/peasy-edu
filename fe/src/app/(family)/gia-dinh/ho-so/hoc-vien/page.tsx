"use client";

import React, { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { HoSoHocVienView } from "@/components/ho-so/ho-so-hoc-vien-view";

export default function GiaDinhHoSoHocVienPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="detail" />}>
      <HoSoHocVienView />
    </Suspense>
  );
}
