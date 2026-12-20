"use client";

import Link from "next/link";
import {
  TrangThaiLoiMoiKetNoi,
  type DirectTutorSummaryDto,
} from "@/api/generated/model";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { initials } from "@/lib/auth-labels";
import { cn } from "@/lib/utils";
import {
  HINH_THUC_DAY_SHORT_LABEL,
  formatCurrencyPerSession,
  formatMonDayChip,
} from "./helpers";
import { ConnectionStatusBadge, VerificationBadge } from "./status-badges";

export function DirectTutorCard({
  tutor,
  onViewDetail,
  onSendInvite,
}: {
  tutor: DirectTutorSummaryDto;
  onViewDetail: (tutor: DirectTutorSummaryDto) => void;
  onSendInvite: (tutor: DirectTutorSummaryDto) => void;
}) {
  const isPending = tutor.trangThaiLoiMoiHienTai === TrangThaiLoiMoiKetNoi.DA_GUI;
  const isConnected = tutor.trangThaiLoiMoiHienTai === TrangThaiLoiMoiKetNoi.DONG_Y;

  const visibleSubjects = tutor.monDay.slice(0, 2);
  const extraSubjects = Math.max(0, tutor.monDay.length - visibleSubjects.length);

  const areaSummary =
    tutor.khuVucNhanDay.length > 0
      ? tutor.khuVucNhanDay.slice(0, 2).join(", ") +
        (tutor.khuVucNhanDay.length > 2 ? ` (+${tutor.khuVucNhanDay.length - 2})` : "")
      : null;

  return (
    <article className="flex flex-col justify-between gap-3.5 rounded-[12px] border border-[#dce4eb] bg-white p-5 transition-colors hover:border-[#bac7d6]">
      <div className="flex flex-col gap-3">
        {/* Header: Avatar + Name + Verification */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#ddf2f4] text-sm font-bold text-[#116f7c]"
            >
              {initials(tutor.hoTen)}
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-semibold leading-5 text-[#172b4d]">
                {tutor.hoTen}
              </h3>
              <p className="mt-0.5 truncate text-xs leading-[18px] text-[#52677d]">
                {[tutor.truongDaoTao, tutor.chuyenNganh].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          <VerificationBadge
            verified={tutor.daXacMinhHoSo}
            verifiedCount={tutor.soHoSoDaXacMinh}
            className="shrink-0"
          />
        </div>

        {/* Subjects */}
        {visibleSubjects.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleSubjects.map((mon) => (
              <span
                key={mon.id}
                className="inline-flex items-center rounded-[6px] bg-[#ddf2f4] px-2.5 py-0.5 text-xs font-medium leading-[18px] text-[#116f7c]"
              >
                {formatMonDayChip(mon)}
              </span>
            ))}
            {extraSubjects > 0 && (
              <span className="inline-flex items-center rounded-[6px] bg-[#eaf0f5] px-2 py-0.5 text-xs font-medium leading-[18px] text-[#52677d]">
                +{extraSubjects}
              </span>
            )}
          </div>
        )}

        {/* Meta: mode, areas, fee, experience */}
        <div className="flex flex-col gap-1 text-xs leading-[18px]">
          <p className="truncate text-[#52677d]">
            {HINH_THUC_DAY_SHORT_LABEL[tutor.hinhThucDay]}
            {areaSummary ? ` · ${areaSummary}` : ""}
          </p>
          <p className="truncate font-semibold text-[#172b4d] tabular-nums">
            {formatCurrencyPerSession(tutor.thuLaoMongMuon)}
            {tutor.kinhNghiem ? (
              <span className="font-medium text-[#33465c]"> · {tutor.kinhNghiem}</span>
            ) : null}
          </p>
        </div>
      </div>

      {/* Footer actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eef2f6] pt-3.5">
        {isPending ? (
          <>
            <ConnectionStatusBadge status={TrangThaiLoiMoiKetNoi.DA_GUI} />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onViewDetail(tutor)}
            >
              Xem chi tiết
            </Button>
          </>
        ) : isConnected ? (
          <>
            <Badge
              variant="success"
              className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#166534]"
              />
              Đã kết nối
            </Badge>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onViewDetail(tutor)}
              >
                Chi tiết
              </Button>
              <Link
                href="/gia-dinh/ket-noi"
                className={cn(buttonClasses("default", false, "sm"))}
              >
                Xem liên hệ
              </Link>
            </div>
          </>
        ) : (
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onViewDetail(tutor)}
            >
              Xem chi tiết
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={() => onSendInvite(tutor)}
            >
              Gửi lời mời kết nối
            </Button>
          </>
        )}
      </div>
    </article>
  );
}
