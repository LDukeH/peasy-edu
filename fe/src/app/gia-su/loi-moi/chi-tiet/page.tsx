import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { LoiMoiDetailView } from "@/components/gia-su/loi-moi-detail-view";

export default function TutorInvitationDetailPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="detail" className="max-w-7xl" />}>
      <LoiMoiDetailView />
    </Suspense>
  );
}
