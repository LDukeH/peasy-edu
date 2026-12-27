import React, { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import TutorDetailView from "@/components/dieu-phoi/tutor-detail-view";

export default function CoordinatorTutorDetailPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="detail" className="max-w-7xl" />}>
      <TutorDetailView />
    </Suspense>
  );
}
