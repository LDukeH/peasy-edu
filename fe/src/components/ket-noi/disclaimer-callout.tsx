import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { DEFAULT_DISCLAIMER_TEXT } from "./helpers";

/**
 * Thông báo miễn trừ trách nhiệm bắt buộc khi mở khóa liên hệ (DONG_Y).
 * Cố ý KHÔNG có nút đóng / ẩn theo yêu cầu nghiệp vụ.
 */
export function DisclaimerCallout({
  text,
  className,
}: {
  text?: string | null;
  className?: string;
}) {
  const content = text?.trim() ? text : DEFAULT_DISCLAIMER_TEXT;

  return (
    <div
      role="note"
      aria-label="Thông báo miễn trừ trách nhiệm"
      className={cn(
        "flex items-start gap-2.5 rounded-[8px] border border-[#b2730d] bg-[#fff7de] px-4 py-3 text-xs leading-5 text-[#7a440a]",
        className,
      )}
    >
      <AlertTriangle
        className="mt-0.5 h-4 w-4 shrink-0 text-[#b2730d]"
        aria-hidden="true"
      />
      <p className="min-w-0">
        <span className="font-semibold">Miễn trừ trách nhiệm: </span>
        {content}
      </p>
    </div>
  );
}
