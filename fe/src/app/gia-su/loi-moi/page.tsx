import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { LoiMoiListView } from "@/components/gia-su/loi-moi-list-view";

export default function TutorInvitationsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl space-y-4">
          <LoadingSkeleton variant="table-row" count={4} />
        </div>
      }
    >
      <LoiMoiListView />
    </Suspense>
  );
}
