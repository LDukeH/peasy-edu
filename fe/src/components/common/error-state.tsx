import * as React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ErrorStateProps {
  variant?: "retry" | "inline";
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  isRetrying?: boolean;
  className?: string;
}

export function ErrorState({
  variant = "retry",
  title = "Không thể tải dữ liệu từ máy chủ",
  message,
  onRetry,
  retryLabel = "Thử lại",
  isRetrying = false,
  className,
}: ErrorStateProps) {
  if (variant === "inline") {
    const inlineMessage = message ?? title;
    return (
      <div
        role="alert"
        className={cn(
          "flex items-start gap-1.5 text-xs font-semibold leading-[18px] text-[#9f2424]",
          className,
        )}
      >
        <AlertCircle
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c93b3b]"
          aria-hidden="true"
        />
        <span>{inlineMessage}</span>
      </div>
    );
  }

  const description =
    message ??
    "Kết nối bị gián đoạn hoặc phiên làm việc đã hết hạn. Vui lòng thử lại.";

  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col gap-4 rounded-[12px] border border-[#c93b3b] bg-[#fdeeee] p-5 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
        <AlertCircle
          className="h-7 w-7 shrink-0 text-[#c93b3b]"
          aria-hidden="true"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-sm font-semibold leading-5 text-[#9f2424]">
            {title}
          </p>
          {description && (
            <p className="text-xs leading-[18px] text-[#9f2424]/90">
              {description}
            </p>
          )}
        </div>
      </div>

      {onRetry && (
        <Button
          variant="destructive"
          size="sm"
          onClick={onRetry}
          isLoading={isRetrying}
          className="h-9 shrink-0 px-3.5"
        >
          {!isRetrying && (
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
