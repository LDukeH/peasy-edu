import React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { QUY_TRINH_BUOC } from "@/lib/yeu-cau/data";

/** Thanh 5 bước quy trình yêu cầu (Tiếp nhận → Mở lớp). `step` là chỉ số bước hiện tại, 0–4. */
export function QuyTrinhStepper({ step }: { step: number }) {
  return (
    <ol aria-label="Quy trình yêu cầu" className="flex items-center gap-3 rounded-[12px] border border-[#dce4eb] bg-white px-4 py-3.5 text-sm">
      {QUY_TRINH_BUOC.map((label, i) => {
        const done = i < step;
        const current = i === step;
        return (
          <React.Fragment key={label}>
            <li aria-current={current ? "step" : undefined} className={cn("flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4", current && "border border-[#116f7c] bg-[#eef8f9] font-semibold text-[#172b4d]", !current && "text-[#52677d]")}>
              <span className={cn("flex size-6 items-center justify-center rounded-full text-xs font-semibold", current || done ? "bg-[#116f7c] text-white" : "bg-[#eaf0f5] text-[#52677d]")}>
                {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
              </span>
              {label}
            </li>
            {i < QUY_TRINH_BUOC.length - 1 && <li aria-hidden className="h-px flex-1 list-none bg-[#dce4eb]" />}
          </React.Fragment>
        );
      })}
    </ol>
  );
}
