import { Suspense } from "react";
import { KhongGianBuoiHocWorkspace } from "@/components/gia-su/khong-gian-buoi-hoc";

export default function GiaSuBuoiHocPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1180px] rounded-[12px] border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
          Đang tải không gian buổi học...
        </div>
      }
    >
      <KhongGianBuoiHocWorkspace />
    </Suspense>
  );
}
