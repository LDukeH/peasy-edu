import { Suspense } from "react";
import { GiaDinhLichVaBaoNghiView } from "@/components/gia-dinh/lich-va-bao-nghi";

export default function GiaDinhBaoNghiPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1120px] rounded-[12px] border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
          Đang tải lịch học và báo nghỉ của gia đình...
        </div>
      }
    >
      <GiaDinhLichVaBaoNghiView />
    </Suspense>
  );
}
