import { Suspense } from "react";
import { LoiMoiDetailView } from "@/components/gia-su/loi-moi-detail-view";

export default function TutorInvitationDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-[12px] border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
          Đang tải chi tiết lời mời...
        </div>
      }
    >
      <LoiMoiDetailView />
    </Suspense>
  );
}
