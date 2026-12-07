import React from "react";
import Link from "next/link";
import { FolderOpen } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[12px] border border-[#dce4eb] bg-white p-10 text-center",
        className,
      )}
    >
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-full bg-[#eaf7fa] text-[#116f7c]">
        {icon || <FolderOpen className="h-6 w-6 text-[#116f7c]" aria-hidden="true" />}
      </div>
      <h3 className="mb-1 text-base font-semibold text-[#172b4d]">{title}</h3>
      {description && (
        <p className="mb-5 max-w-md text-sm leading-relaxed text-[#52677d]">
          {description}
        </p>
      )}
      {action && (
        <div>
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
      )}
    </div>
  );
}
