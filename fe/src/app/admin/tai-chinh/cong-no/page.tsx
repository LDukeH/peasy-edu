import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { CongNoPhuHuynh } from "@/components/tai-chinh/cong-no";

export default function CongNoPhuHuynhPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="table-row" count={5} />}>
      <CongNoPhuHuynh />
    </Suspense>
  );
}
