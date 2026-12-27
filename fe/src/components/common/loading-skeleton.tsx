import React from "react";
import { cn } from "@/lib/utils";

export type LoadingSkeletonVariant =
  | "text"
  | "card"
  | "table-row"
  | "avatar"
  | "detail"
  | "kpi";

export interface LoadingSkeletonProps {
  variant?: LoadingSkeletonVariant;
  count?: number;
  className?: string;
}

export function LoadingSkeleton({
  variant = "text",
  count,
  className,
}: LoadingSkeletonProps) {
  const resolvedCount = count ?? (variant === "kpi" ? 4 : 1);
  const items = Array.from({ length: resolvedCount }, (_, i) => i);

  if (variant === "kpi") {
    return (
      <div
        role="status"
        aria-label="Đang tải chỉ số tổng quan"
        className={cn(
          "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4",
          className,
        )}
      >
        {items.map((i) => (
          <div
            key={i}
            className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-5 animate-pulse"
          >
            <div className="h-3.5 w-28 rounded bg-[#eaf0f5]" />
            <div className="h-8 w-36 rounded-[6px] bg-[#eaf0f5]" />
            <div className="h-3 w-24 rounded bg-[#eaf0f5]" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "detail") {
    return (
      <div
        role="status"
        aria-label="Đang tải dữ liệu"
        className={cn("mx-auto flex max-w-[1180px] flex-col gap-5", className)}
      >
        <div className="h-9 w-64 animate-pulse rounded-[8px] bg-[#eaf0f5]" />
        <div className="h-14 w-full animate-pulse rounded-[12px] border border-[#dce4eb] bg-white" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px]">
          <div className="flex flex-col gap-4">
            <div className="h-48 animate-pulse rounded-[12px] border border-[#dce4eb] bg-white" />
            <div className="h-48 animate-pulse rounded-[12px] border border-[#dce4eb] bg-white" />
          </div>
          <div className="flex flex-col gap-4">
            <div className="h-36 animate-pulse rounded-[12px] border border-[#dce4eb] bg-white" />
            <div className="h-48 animate-pulse rounded-[12px] border border-[#dce4eb] bg-white" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div
        role="status"
        aria-label="Đang tải dữ liệu"
        className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}
      >
        {items.map((i) => (
          <div
            key={i}
            className="flex flex-col space-y-3 rounded-[12px] border border-[#dce4eb] bg-white p-5 animate-pulse"
          >
            <div className="h-24 w-full rounded-[8px] bg-[#eaf0f5]" />
            <div className="space-y-2">
              <div className="h-4 w-3/4 rounded bg-[#eaf0f5]" />
              <div className="h-3 w-1/2 rounded bg-[#eaf0f5]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === "table-row") {
    return (
      <div
        role="status"
        aria-label="Đang tải danh sách"
        className={cn("w-full space-y-2", className)}
      >
        {items.map((i) => (
          <div
            key={i}
            className="flex items-center space-x-4 rounded-[8px] border border-[#e3e8f0] bg-white p-4 animate-pulse"
          >
            <div className="h-4 w-16 rounded bg-[#eaf0f5]" />
            <div className="h-4 flex-1 rounded bg-[#eaf0f5]" />
            <div className="h-4 w-28 rounded bg-[#eaf0f5]" />
            <div className="h-6 w-20 rounded-full bg-[#eaf0f5]" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "avatar") {
    return (
      <div className={cn("flex items-center space-x-3", className)}>
        {items.map((i) => (
          <div
            key={i}
            className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-[#eaf0f5]"
          />
        ))}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label="Đang tải"
      className={cn("space-y-2.5", className)}
    >
      {items.map((i) => (
        <div
          key={i}
          className="h-4 w-full animate-pulse rounded bg-[#eaf0f5]"
          style={{
            width: i === resolvedCount - 1 && resolvedCount > 1 ? "60%" : "100%",
          }}
        />
      ))}
    </div>
  );
}
