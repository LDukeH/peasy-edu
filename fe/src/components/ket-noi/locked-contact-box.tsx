import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export function LockedContactBox({
  title = "Thông tin liên hệ đang được bảo vệ",
  description = "SĐT, Zalo và Email sẽ mở khóa sau khi gia sư đồng ý lời mời kết nối.",
  className,
}: {
  title?: string;
  description?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa] px-4 py-3.5",
        className,
      )}
    >
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-white border border-[#dce4eb] text-[#52677d]">
        <Lock className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-5 text-[#172b4d]">{title}</p>
        <p className="mt-0.5 text-xs leading-[18px] text-[#52677d]">{description}</p>
      </div>
    </div>
  );
}
