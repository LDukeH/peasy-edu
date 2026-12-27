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

/** 6 semantic tones chuẩn Figma StatusBadge v2 (`2672:51`), `purple` là alias của `trial` */
export type StatusTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "trial"
  | "purple"
  | "neutral";

export const STATUS_TONE_STYLES: Record<
  StatusTone,
  { container: string; dot: string }
> = {
  success: {
    container: "border-[#166534]/15 bg-[#ecfdf3] text-[#166534]",
    dot: "bg-[#166534]",
  },
  warning: {
    container: "border-[#b2730d]/20 bg-[#fff7de] text-[#7a440a]",
    dot: "bg-[#b2730d]",
  },
  danger: {
    container: "border-[#c93b3b]/20 bg-[#fdeeee] text-[#9f2424]",
    dot: "bg-[#c93b3b]",
  },
  info: {
    container: "border-[#0891b2]/20 bg-[#eaf7fa] text-[#155e75]",
    dot: "bg-[#0891b2]",
  },
  trial: {
    container: "border-[#4338ca]/15 bg-[#eef2ff] text-[#4338ca]",
    dot: "bg-[#4338ca]",
  },
  purple: {
    container: "border-[#4338ca]/15 bg-[#eef2ff] text-[#4338ca]",
    dot: "bg-[#4338ca]",
  },
  neutral: {
    container: "border-[#52677d]/15 bg-[#eaf0f5] text-[#33465c]",
    dot: "bg-[#52677d]",
  },
};

const ACCOUNT_STATUS_TONES: Record<TrangThaiTaiKhoan, StatusTone> = {
  HOAT_DONG: "success",
  BI_KHOA: "danger",
};

interface StatusBadgeCommonProps extends React.HTMLAttributes<HTMLSpanElement> {
  label?: React.ReactNode;
  showDot?: boolean;
}

export type StatusBadgeProps =
  | (StatusBadgeCommonProps & {
      tone: StatusTone;
      status?: never;
    })
  | (StatusBadgeCommonProps & {
      /** Giữ tương thích ngược cho trạng thái tài khoản (`TrangThaiTaiKhoan`) */
      status: TrangThaiTaiKhoan;
      tone?: never;
    });

export function StatusBadge({
  tone,
  status,
  label,
  showDot = true,
  className,
  children,
  ...props
}: StatusBadgeProps) {
  const resolvedTone: StatusTone =
    tone ?? (status ? ACCOUNT_STATUS_TONES[status] : "neutral");
  const styles = STATUS_TONE_STYLES[resolvedTone];
  const content =
    label ?? children ?? (status ? TRANG_THAI_TAI_KHOAN_LABEL[status] : null);

  return (
    <span
      className={cn(
        "inline-flex h-[26px] items-center justify-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold leading-[18px] whitespace-nowrap transition-colors",
        styles.container,
        className,
      )}
      {...props}
    >
      {showDot && (
        <span
          aria-hidden="true"
          className={cn("h-1.5 w-1.5 shrink-0 rounded-full", styles.dot)}
        />
      )}
      {content}
    </span>
  );
}

const REQUEST_STATUS_TONES: Record<TrangThaiYeuCau, StatusTone> = {
  MOI: "info",
  DA_TU_VAN: "neutral",
  DANG_TIM_GS: "warning",
  DA_DE_XUAT: "info",
  DANG_HOC_THU: "trial",
  THANH_CONG: "success",
  HUY: "danger",
};

export function RequestStatusBadge({
  status,
  className,
}: {
  status: TrangThaiYeuCau;
  className?: string;
}) {
  return (
    <StatusBadge
      tone={REQUEST_STATUS_TONES[status]}
      label={TRANG_THAI_YEU_CAU_LABEL[status]}
      className={className}
    />
  );
}

const PROFILE_STATUS_TONES: Record<TrangThaiHoSo, StatusTone> = {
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
    <StatusBadge
      tone={PROFILE_STATUS_TONES[status]}
      label={TRANG_THAI_HO_SO_LABEL[status]}
      className={className}
    />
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
    <StatusBadge
      tone="warning"
      label={label}
      showDot={false}
      className={cn(
        "h-auto border-[#b2730d]/25 px-2 py-0.5 text-[11px] leading-4",
        className,
      )}
    />
  );
}
