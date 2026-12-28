import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { GiaDinhLichVaBaoNghiView } from "@/components/gia-dinh/lich-va-bao-nghi";

export default function GiaDinhBaoNghiPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl space-y-4">
          <LoadingSkeleton variant="table-row" count={4} />
        </div>
      }
    >
      <GiaDinhLichVaBaoNghiView />
    </Suspense>
  );
}
