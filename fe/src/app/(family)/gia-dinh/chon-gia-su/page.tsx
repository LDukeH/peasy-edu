import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { ChonGiaSuWorkspace } from "@/components/yeu-cau/chon-gia-su";

export default function GiaDinhChonGiaSuPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1180px] space-y-4">
          <LoadingSkeleton variant="card" count={3} />
        </div>
      }
    >
      <ChonGiaSuWorkspace />
    </Suspense>
  );
}
