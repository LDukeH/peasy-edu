import React from "react";
import { Ban, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { QUY_TRINH_BUOC, buocHienTai, type TrangThaiYeuCau } from "@/lib/yeu-cau/data";

/**
 * Thanh tiến độ 5 bước quy trình yêu cầu:
 * - Ánh xạ chính xác cả 7 trạng thái TrangThaiYeuCau (ISS-026)
 * - Khi trạng thái = HUY: hiển thị dải trạng thái Đã hủy kèm lý do thay vì giữ kẹt ở Bước 1
 * - Trên màn hình di động (< 640px): thu gọn thành thanh tiến độ gọn gàng không tràn chiều ngang
 */
export function QuyTrinhStepper({
  status,
  step: legacyStep,
  lyDoHuy,
}: {
  status?: TrangThaiYeuCau;
  step?: number;
  lyDoHuy?: string;
}) {
  if (status === "HUY") {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-[12px] border border-[#c93b3b]/30 bg-[#fdeeee] px-4 py-3.5 text-sm text-[#9f2424]"
      >
        <Ban className="mt-0.5 h-4 w-4 shrink-0 text-[#c93b3b]" aria-hidden="true" />
        <div className="flex flex-col gap-0.5">
          <p className="font-semibold">Yêu cầu này đã được hủy và đóng quy trình</p>
          {lyDoHuy && <p className="text-xs leading-5 text-[#9f2424]/90">Lý do: {lyDoHuy}</p>}
        </div>
      </div>
    );
  }

  const activeStep =
    status !== undefined ? buocHienTai(status) : Math.max(0, legacyStep ?? 0);
  const currentLabel = QUY_TRINH_BUOC[activeStep] ?? QUY_TRINH_BUOC[0];

  return (
    <div className="rounded-[12px] border border-[#dce4eb] bg-white px-4 py-3.5">
      {/* Compact mobile progress (< sm) */}
      <div className="flex flex-col gap-2 sm:hidden" aria-label="Tiến độ yêu cầu">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#172b4d]">
            Bước {activeStep + 1}/{QUY_TRINH_BUOC.length}: {currentLabel}
          </span>
          <span className="tabular-nums text-[#52677d]">
            {Math.round(((activeStep + 1) / QUY_TRINH_BUOC.length) * 100)}%
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
          {QUY_TRINH_BUOC.map((label, i) => (
            <span
              key={label}
              className={cn(
                "h-1.5 rounded-full",
                i <= activeStep ? "bg-[#116f7c]" : "bg-[#eaf0f5]",
              )}
            />
          ))}
        </div>
      </div>

      {/* Full horizontal stepper (>= sm) */}
      <ol
        aria-label="Tiến độ yêu cầu"
        className="hidden sm:flex sm:items-center sm:gap-2.5 text-xs lg:text-sm"
      >
        {QUY_TRINH_BUOC.map((label, i) => {
          const isCompleted = status === "THANH_CONG" ? true : i < activeStep;
          const isCurrent = status !== "THANH_CONG" && i === activeStep;
          return (
            <React.Fragment key={label}>
              <li
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full py-1 pl-1.5 pr-3 transition-colors",
                  isCurrent
                    ? "border border-[#116f7c] bg-[#eef8f9] font-semibold text-[#172b4d]"
                    : isCompleted
                      ? "font-medium text-[#172b4d]"
                      : "text-[#52677d]",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                    isCurrent || isCompleted
                      ? "bg-[#116f7c] text-white"
                      : "bg-[#eaf0f5] text-[#52677d]",
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    i + 1
                  )}
                </span>
                <span>{label}</span>
              </li>
              {i < QUY_TRINH_BUOC.length - 1 && (
                <li
                  aria-hidden="true"
                  className={cn(
                    "h-px flex-1 list-none",
                    i < activeStep ? "bg-[#116f7c]" : "bg-[#dce4eb]",
                  )}
                />
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </div>
  );
}
