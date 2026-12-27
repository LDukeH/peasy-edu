import React from "react";
import Link from "next/link";
import { FolderOpen, RotateCcw, SearchX } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type EmptyStateVariant = "default" | "no-filter-match";

export interface EmptyStateProps {
  variant?: EmptyStateVariant;
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
  /** Shortcut cho `variant="no-filter-match"` khi người dùng cần xóa bộ lọc */
  onResetFilters?: () => void;
  resetLabel?: string;
  className?: string;
}

export function EmptyState({
  variant = "default",
  title,
  description,
  icon,
  action,
  onResetFilters,
  resetLabel = "Xóa bộ lọc",
  className,
}: EmptyStateProps) {
  const isNoFilterMatch = variant === "no-filter-match";
  const resolvedTitle =
    title ??
    (isNoFilterMatch ? "Không tìm thấy kết quả phù hợp" : "Không có dữ liệu");
  const resolvedDescription =
    description ??
    (isNoFilterMatch
      ? "Thử thay đổi từ khóa hoặc xóa bớt bộ lọc đang áp dụng."
      : undefined);

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[12px] border border-[#dce4eb] bg-white p-10 text-center",
        className,
      )}
    >
      <div
        className={cn(
          "mb-3.5 flex h-12 w-12 items-center justify-center rounded-full",
          isNoFilterMatch
            ? "bg-[#eaf0f5] text-[#52677d]"
            : "bg-[#eaf7fa] text-[#116f7c]",
        )}
      >
        {icon ||
          (isNoFilterMatch ? (
            <SearchX className="h-6 w-6 text-[#52677d]" aria-hidden="true" />
          ) : (
            <FolderOpen className="h-6 w-6 text-[#116f7c]" aria-hidden="true" />
          ))}
      </div>

      <h3 className="mb-1 text-base font-semibold text-[#172b4d]">
        {resolvedTitle}
      </h3>

      {resolvedDescription && (
        <p className="mb-5 max-w-md text-sm leading-relaxed text-[#52677d]">
          {resolvedDescription}
        </p>
      )}

      {action ? (
        <div className={!resolvedDescription ? "mt-4" : undefined}>
          {action.href ? (
            <Link
              href={action.href}
              className={buttonClasses("default", false, "default")}
            >
              {action.label}
            </Link>
          ) : (
            <Button variant="default" onClick={action.onClick}>
              {action.label}
            </Button>
          )}
        </div>
      ) : onResetFilters ? (
        <div className={!resolvedDescription ? "mt-4" : undefined}>
          <Button variant="secondary" onClick={onResetFilters}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {resetLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
