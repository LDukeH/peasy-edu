import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { ThuLaoDanhSach } from "@/components/tai-chinh/thu-lao-danh-sach";

export default function GiaSuThuLaoPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="table-row" count={4} />}>
      <ThuLaoDanhSach mode="gia-su" />
    </Suspense>
  );
}
