import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { TaiKhoanNhanThuLao } from "@/components/tai-chinh/tai-khoan-nhan-thu-lao";

export default function TaiKhoanNhanThuLaoPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[720px]">
          <LoadingSkeleton variant="detail" />
        </div>
      }
    >
      <TaiKhoanNhanThuLao />
    </Suspense>
  );
}
