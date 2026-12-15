import * as React from "react";
import { TrangThaiLoiMoiKetNoi } from "@/api/generated/model";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const CONNECTION_STATUS_CONFIG: Record<
  TrangThaiLoiMoiKetNoi,
  { label: string; variant: BadgeVariant; dot: string; className?: string }
> = {
  [TrangThaiLoiMoiKetNoi.DA_GUI]: {
    label: "Chờ phản hồi (48h)",
    variant: "warning",
    dot: "bg-[#b2730d]",
  },
  [TrangThaiLoiMoiKetNoi.DONG_Y]: {
    label: "Đã đồng ý · Mở khóa",
    variant: "success",
    dot: "bg-[#166534]",
  },
  [TrangThaiLoiMoiKetNoi.TU_CHOI]: {
    label: "Đã từ chối",
    variant: "destructive",
    dot: "bg-[#c93b3b]",
  },
  [TrangThaiLoiMoiKetNoi.HET_HAN]: {
    label: "Hết hạn 48h",
    variant: "neutral",
    dot: "bg-[#52677d]",
    className: "bg-[#eef2f6] text-[#52677d]",
  },
  [TrangThaiLoiMoiKetNoi.DA_HUY]: {
    label: "Đã hủy",
    variant: "neutral",
    dot: "bg-[#52677d]",
    className: "bg-[#eef2f6] text-[#52677d]",
  },
};

export function ConnectionStatusBadge({
  status,
  className,
}: {
  status: TrangThaiLoiMoiKetNoi;
  className?: string;
}) {
  const cfg = CONNECTION_STATUS_CONFIG[status];
  return (
    <Badge
      variant={cfg.variant}
      className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", cfg.className, className)}
    >
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", cfg.dot)}
      />
      {cfg.label}
    </Badge>
  );
}

export function VerificationBadge({
  verified,
  verifiedCount,
  className,
}: {
  verified: boolean;
  verifiedCount?: number;
  className?: string;
}) {
  const title = verified
    ? verifiedCount && verifiedCount > 0
      ? `Đã xác minh ${verifiedCount} hồ sơ năng lực`
      : "Đã xác minh hồ sơ năng lực"
    : "Gia sư chưa xác minh hồ sơ năng lực";

  return (
    <Badge
      variant={verified ? "success" : "neutral"}
      title={title}
      className={cn(
        "rounded-full px-2.5 py-0.5 text-xs font-semibold",
        !verified && "bg-[#eef2f6] text-[#52677d]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "h-1.5 w-1.5 shrink-0 rounded-full",
          verified ? "bg-[#166534]" : "bg-[#52677d]",
        )}
      />
      {verified ? "Đã xác minh" : "Chưa xác minh"}
    </Badge>
  );
}
