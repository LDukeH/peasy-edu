import * as React from "react";
import { cn } from "@/lib/utils";
import type { TrangThaiTaiKhoan } from "@/api/generated/model";
import { TRANG_THAI_TAI_KHOAN_LABEL } from "@/lib/auth-labels";
import {
  TRANG_THAI_HO_SO_LABEL,
  TRANG_THAI_YEU_CAU_LABEL,
  type TrangThaiHoSo,
  type TrangThaiYeuCau,
} from "@/lib/yeu-cau/data";

export type BadgeVariant =
  | "default"
  | "secondary"
  | "neutral"
  | "outline"
  | "destructive"
  | "success"
  | "warning"
  | "info"
  | "trial"
  | "accent";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  default: "border-transparent bg-[#116f7c] text-white",
  secondary: "border-transparent bg-[#eaf0f5] text-[#33465c]",
  neutral: "border-transparent bg-[#eaf0f5] text-[#33465c]",
  outline: "text-[#33465c] border-[#dce4eb] bg-white",
  destructive: "border-transparent bg-[#fdeeee] text-[#9f2424]",
  success: "border-transparent bg-[#ecfdf3] text-[#166534]",
  warning: "border-transparent bg-[#fff7de] text-[#7a440a]",
  info: "border-transparent bg-[#eaf7fa] text-[#155e75]",
  trial: "border-transparent bg-[#eef2ff] text-[#4338ca]",
  accent: "border-[#77c5cf]/50 bg-[#ddf2f4] text-[#116f7c]",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-semibold leading-[18px] whitespace-nowrap transition-colors",
        BADGE_VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}

const ACCOUNT_STATUS_TONES: Record<TrangThaiTaiKhoan, BadgeVariant> = {
  HOAT_DONG: "success",
  BI_KHOA: "destructive",
};

export function StatusBadge({ status }: { status: TrangThaiTaiKhoan }) {
  return (
    <Badge variant={ACCOUNT_STATUS_TONES[status]}>
      {TRANG_THAI_TAI_KHOAN_LABEL[status]}
    </Badge>
  );
}

const REQUEST_STATUS_CONFIG: Record<
  TrangThaiYeuCau,
  { variant: BadgeVariant; dot: string }
> = {
  MOI: { variant: "info", dot: "bg-[#0891b2]" },
  DA_TU_VAN: { variant: "neutral", dot: "bg-[#52677d]" },
  DANG_TIM_GS: { variant: "warning", dot: "bg-[#b2730d]" },
  DA_DE_XUAT: { variant: "accent", dot: "bg-[#116f7c]" },
  DANG_HOC_THU: { variant: "trial", dot: "bg-[#4338ca]" },
  THANH_CONG: { variant: "success", dot: "bg-[#166534]" },
  HUY: { variant: "destructive", dot: "bg-[#c93b3b]" },
};

export function RequestStatusBadge({
  status,
  className,
}: {
  status: TrangThaiYeuCau;
  className?: string;
}) {
  const cfg = REQUEST_STATUS_CONFIG[status];
  return (
    <Badge variant={cfg.variant} className={className}>
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", cfg.dot)}
      />
      {TRANG_THAI_YEU_CAU_LABEL[status]}
    </Badge>
  );
}

const PROFILE_STATUS_TONES: Record<TrangThaiHoSo, BadgeVariant> = {
  DANG_HOC: "success",
  TIEM_NANG: "info",
  TAM_NGHI: "warning",
  DA_NGHI: "neutral",
};

export function ProfileStatusBadge({
  status,
  className,
}: {
  status: TrangThaiHoSo;
  className?: string;
}) {
  return (
    <Badge variant={PROFILE_STATUS_TONES[status]} className={className}>
      {TRANG_THAI_HO_SO_LABEL[status]}
    </Badge>
  );
}

export function UrgencyBadge({
  label = "Cần xử lý gấp",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <Badge
      variant="warning"
      className={cn(
        "border border-[#b2730d]/25 px-2 py-0.5 text-[11px] leading-4",
        className,
      )}
    >
      {label}
    </Badge>
  );
}
