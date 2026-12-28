import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { KhongGianBuoiHocWorkspace } from "@/components/gia-su/khong-gian-buoi-hoc";

export default function GiaSuBuoiHocPage() {
  return (
    <Suspense fallback={<LoadingSkeleton variant="detail" />}>
      <KhongGianBuoiHocWorkspace />
    </Suspense>
  );
}
