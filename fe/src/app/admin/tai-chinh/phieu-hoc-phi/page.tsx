import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { PhieuHocPhiDanhSach } from "@/components/tai-chinh/phieu-hoc-phi-danh-sach";

// useSearchParams (lọc ?ky=) cần Suspense khi bật Cache Components.
export default function PhieuHocPhiPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="table-row" count={5} />}>
      <PhieuHocPhiDanhSach />
    </Suspense>
  );
}
