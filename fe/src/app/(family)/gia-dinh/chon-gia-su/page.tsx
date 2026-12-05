import { Suspense } from "react";
import { ChonGiaSuWorkspace } from "@/components/yeu-cau/chon-gia-su";

export default function GiaDinhChonGiaSuPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1180px] rounded-[12px] border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
          Đang tải danh sách gia sư đề xuất...
        </div>
      }
    >
      <ChonGiaSuWorkspace />
    </Suspense>
  );
}
