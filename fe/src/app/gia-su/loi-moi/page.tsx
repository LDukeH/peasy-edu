import { Suspense } from "react";
import { LoiMoiListView } from "@/components/gia-su/loi-moi-list-view";

export default function TutorInvitationsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-[12px] border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
          Đang tải danh sách lời mời...
        </div>
      }
    >
      <LoiMoiListView />
    </Suspense>
  );
}
