import React, { Suspense } from "react";
import TutorDetailView from "@/components/dieu-phoi/tutor-detail-view";

export default function CoordinatorTutorDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl py-10 text-sm text-[#52677d]">
          Đang tải chi tiết hồ sơ gia sư...
        </div>
      }
    >
      <TutorDetailView />
    </Suspense>
  );
}
