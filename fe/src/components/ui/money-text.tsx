import * as React from "react";
import { cn, formatVND } from "@/lib/utils";

export type MoneyTone =
  | "primary"
  | "ink"
  | "paid"
  | "overdue"
  | "pending"
  | "muted";

export type MoneySize = "lg" | "md" | "table" | "sm";

export interface MoneyTextProps extends React.HTMLAttributes<HTMLElement> {
  amount: number | null | undefined;
  tone?: MoneyTone;
  size?: MoneySize;
  /** Căn phải cho cột tiền trong bảng dữ liệu */
  align?: "left" | "right";
  /** Hiển thị dấu +/- phía trước số tiền dương/âm */
  sign?: "none" | "plus" | "auto";
  /** Hậu tố tùy chọn, ví dụ "/ buổi" */
  suffix?: string;
  as?: "span" | "p" | "div";
}

const MONEY_TONE_CLASSES: Record<MoneyTone, string> = {
  primary: "text-[var(--color-money-primary,#116f7c)]",
  ink: "text-[var(--color-money-ink,#172b4d)]",
  paid: "text-[var(--color-money-paid,#166534)]",
  overdue: "text-[var(--color-money-overdue,#9f2424)]",
  pending: "text-[var(--color-money-pending,#7a440a)]",
  muted: "text-[var(--color-text-muted,#52677d)]",
};

const MONEY_SIZE_CLASSES: Record<MoneySize, string> = {
  lg: "font-display text-2xl font-bold leading-8 tracking-[-0.3px]",
  md: "font-sans text-base font-semibold leading-6",
  table: "font-sans text-sm font-semibold leading-5",
  sm: "font-sans text-xs font-semibold leading-[18px]",
};

export function MoneyText({
  amount,
  tone = "ink",
  size = "table",
  align,
  sign = "none",
  suffix,
  as: Component = "span",
  className,
  ...props
}: MoneyTextProps) {
  const numeric = amount ?? 0;
  const isNegative = numeric < 0;
  const formatted = formatVND(Math.abs(numeric));

  let prefix = "";
  if (isNegative) {
    prefix = "-";
  } else if ((sign === "plus" || sign === "auto") && numeric > 0) {
    prefix = "+";
  }

  return (
    <Component
      className={cn(
        "tabular-nums whitespace-nowrap",
        MONEY_SIZE_CLASSES[size],
        MONEY_TONE_CLASSES[tone],
        align === "right" && "block text-right",
        align === "left" && "text-left",
        className,
      )}
      {...props}
    >
      {prefix}
      {formatted}
      {suffix ? (
        <span className="ml-1 font-sans text-xs font-normal text-[#52677d]">
          {suffix}
        </span>
      ) : null}
    </Component>
  );
}
