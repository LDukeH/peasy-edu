"use client";

import Link from "next/link";
import { Calendar, ChevronRight, Plus } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { Badge, RequestStatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { useAuthSession } from "@/hooks/use-auth-session";
import { useRequestsApiList } from "@/lib/yeu-cau/api";
import {
  formatBudgetPerSession,
  formatKhungGioFromSlotsOrStrings,
} from "@/lib/yeu-cau/data";
import { TAI_KHOAN_GIA_DINH, useStoreReady } from "@/lib/yeu-cau/store";
import { isMockingEnabled } from "@/mocks/init";

export default function GiaDinhDanhSachYeuCauPage() {
  const ready = useStoreReady();
  const { user } = useAuthSession();
  const parentCode = user?.maDoiTuong ?? TAI_KHOAN_GIA_DINH.ma;
  const { yeuCau, isLoading } = useRequestsApiList({ isStaff: false });

  const list = isMockingEnabled
    ? yeuCau.filter((r) => r.phuHuynhMa === parentCode)
    : yeuCau;

  if (isMockingEnabled ? !ready : isLoading) {
    return <LoadingSkeleton variant="table-row" count={3} />;
  }

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Yêu cầu tìm gia sư"
        badge={
          list.length > 0 ? (
            <Badge variant="neutral" className="tabular-nums">
              {list.length} yêu cầu
            </Badge>
          ) : undefined
        }
        description="Theo dõi trạng thái xử lý yêu cầu tìm gia sư đã gửi của gia đình"
        actions={
          <Link
            href="/gia-dinh/yeu-cau/tao"
            className={buttonClasses("default", false, "default")}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tạo yêu cầu mới
          </Link>
        }
      />

      {list.length === 0 ? (
        <EmptyState
          title="Chưa có yêu cầu tìm gia sư nào"
          description="Tạo yêu cầu mới để điều phối viên tư vấn và giới thiệu tối đa 3 gia sư phù hợp với lịch học của con"
          action={{ label: "Tạo yêu cầu mới", href: "/gia-dinh/yeu-cau/tao" }}
        />
      ) : (
        <ul className="flex flex-col gap-3.5">
          {list.map((r) => {
            const scheduleText = formatKhungGioFromSlotsOrStrings(
              r.form?.khungGioSlots,
              r.form?.khungGio,
            );
            const isOnline =
              r.form?.hinhThuc === "ONLINE" || r.hinhThucHoc === "ONLINE";

            return (
              <li key={r.ma}>
                <Link
                  href={`/gia-dinh/yeu-cau/${r.ma}`}
                  className="group flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-5 transition-colors hover:border-[#116f7c]/50 hover:bg-[#f8fbfc] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-sm font-semibold tabular-nums text-[#116f7c] group-hover:underline">
                        {r.ma}
                      </span>
                      <span className="text-base font-semibold text-[#172b4d]">
                        {r.mon} — Lớp {r.lop}
                      </span>
                      <span className="text-sm text-[#52677d]">
                        ({r.hocVien})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#52677d]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {scheduleText}
                      </span>
                      <span>{isOnline ? "Trực tuyến" : `Tại nhà (${r.khuVuc})`}</span>
                      <span className="tabular-nums">
                        {formatBudgetPerSession(r.nganSachMoiBuoi)}
                      </span>
                      <span className="tabular-nums">
                        Gửi ngày {r.ngayTiepNhan}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                    <RequestStatusBadge status={r.trangThai} />
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#116f7c]">
                      Chi tiết
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
