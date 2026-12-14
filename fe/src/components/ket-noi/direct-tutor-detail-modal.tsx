"use client";

import Link from "next/link";
import {
  TrangThaiLoiMoiKetNoi,
  type DirectTutorDetailDto,
  type DirectTutorSummaryDto,
  type LichRanhDto,
} from "@/api/generated/model";
import { useDirectConnectionsGetTutorDetail } from "@/api/generated/peasyApi";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { extractApiError } from "@/lib/api-error";
import { initials } from "@/lib/auth-labels";
import {
  DAY_COLUMNS,
  GIOI_TINH_LABEL,
  STANDARD_TIME_SLOTS,
} from "@/lib/tutor-helpers";
import { cn } from "@/lib/utils";
import {
  HINH_THUC_DAY_SHORT_LABEL,
  formatCurrencyPerSession,
  formatMonDayChip,
} from "./helpers";
import { LockedContactBox } from "./locked-contact-box";
import { ConnectionStatusBadge, VerificationBadge } from "./status-badges";

function hasSlot(lichRanh: LichRanhDto[], thu: number, start: string, end: string): boolean {
  return lichRanh.some(
    (s) => s.thu === thu && s.gioBatDau === start && s.gioKetThuc === end,
  );
}

function getExtraSlots(lichRanh: LichRanhDto[]): LichRanhDto[] {
  return lichRanh.filter(
    (s) =>
      !STANDARD_TIME_SLOTS.some(
        (std) => std.gioBatDau === s.gioBatDau && std.gioKetThuc === s.gioKetThuc,
      ),
  );
}

export function DirectTutorDetailModal({
  tutorSummary,
  onClose,
  onSendInvite,
}: {
  tutorSummary: DirectTutorSummaryDto;
  onClose: () => void;
  onSendInvite: (tutor: DirectTutorSummaryDto | DirectTutorDetailDto) => void;
}) {
  const { data, isLoading, isError, error, refetch } =
    useDirectConnectionsGetTutorDetail(tutorSummary.id);

  const detail = data;
  const displayName = detail?.hoTen ?? tutorSummary.hoTen;
  const displayMa = detail?.ma ?? tutorSummary.ma;
  const isPending =
    (detail?.trangThaiLoiMoiHienTai ?? tutorSummary.trangThaiLoiMoiHienTai) ===
      TrangThaiLoiMoiKetNoi.DA_GUI || Boolean(detail?.loiMoiDangChoId);
  const isConnected =
    (detail?.trangThaiLoiMoiHienTai ?? tutorSummary.trangThaiLoiMoiHienTai) ===
    TrangThaiLoiMoiKetNoi.DONG_Y;

  const extraSlots = detail ? getExtraSlots(detail.lichRanh) : [];

  return (
    <Modal
      title={`Hồ sơ gia sư · ${displayName}`}
      onClose={onClose}
      maxWidth="max-w-[680px]"
    >
      <div className="flex max-h-[75vh] flex-col gap-4 overflow-y-auto pr-1">
        {/* Header summary */}
        <div className="flex items-start gap-3.5">
          <div
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#ddf2f4] text-base font-bold text-[#116f7c]"
          >
            {initials(displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-base font-semibold leading-6 text-[#172b4d]">
                {displayName}
              </p>
              <VerificationBadge
                verified={detail?.daXacMinhHoSo ?? tutorSummary.daXacMinhHoSo}
                verifiedCount={detail?.soHoSoDaXacMinh ?? tutorSummary.soHoSoDaXacMinh}
              />
              {detail?.laGiaoVienCongLap && (
                <Badge variant="info" className="rounded-full px-2.5 py-0.5 text-xs">
                  Giáo viên công lập
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs leading-[18px] text-[#52677d]">
              {[
                displayMa,
                GIOI_TINH_LABEL[detail?.gioiTinh ?? tutorSummary.gioiTinh],
                detail?.trinhDo ?? tutorSummary.trinhDo,
                detail?.truongDaoTao ?? tutorSummary.truongDaoTao,
                detail?.nienKhoa ? `Khóa ${detail.nienKhoa}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {(detail?.donViCongTac || detail?.chuyenNganh || tutorSummary.chuyenNganh) && (
              <p className="mt-0.5 text-xs leading-[18px] text-[#52677d]">
                {[
                  detail?.chuyenNganh ?? tutorSummary.chuyenNganh,
                  detail?.donViCongTac ? `Công tác: ${detail.donViCongTac}` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
          </div>
        </div>

        {/* Contact protection / unlocked shortcut */}
        {isConnected ? (
          <Notice tone="success" title="Bạn đã kết nối với gia sư này">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>Thông tin liên hệ SĐT, Zalo, Email đã được mở khóa trong mục Kết nối trực tiếp.</span>
              <Link
                href="/gia-dinh/ket-noi"
                className="font-semibold text-[#166534] underline underline-offset-4"
              >
                Xem liên hệ →
              </Link>
            </div>
          </Notice>
        ) : (
          <LockedContactBox />
        )}

        {isLoading && (
          <div className="flex flex-col gap-3" aria-busy="true" aria-label="Đang tải chi tiết gia sư">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-[68px] animate-pulse rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa]"
                />
              ))}
            </div>
            <div className="h-24 animate-pulse rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa]" />
          </div>
        )}

        {isError && (
          <Notice tone="error" title="Không tải được đầy đủ hồ sơ gia sư">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{extractApiError(error).message}</span>
              <Button variant="secondary" size="sm" onClick={() => void refetch()}>
                Thử lại
              </Button>
            </div>
          </Notice>
        )}

        {!isLoading && !isError && detail && (
          <>
            {/* 2x2 Key Metrics */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa]/60 p-3">
                <p className="text-[11px] font-medium leading-4 text-[#52677d]">
                  Mức phí tham khảo
                </p>
                <p className="mt-1 text-sm font-semibold text-[#172b4d] tabular-nums">
                  {formatCurrencyPerSession(detail.thuLaoMongMuon)}
                </p>
              </div>
              <div className="rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa]/60 p-3">
                <p className="text-[11px] font-medium leading-4 text-[#52677d]">
                  Kinh nghiệm giảng dạy
                </p>
                <p className="mt-1 text-sm font-semibold text-[#172b4d]">
                  {detail.kinhNghiem?.trim() || "Chưa cập nhật"}
                </p>
              </div>
              <div className="rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa]/60 p-3">
                <p className="text-[11px] font-medium leading-4 text-[#52677d]">
                  Hình thức nhận dạy
                </p>
                <p className="mt-1 text-sm font-semibold text-[#172b4d]">
                  {HINH_THUC_DAY_SHORT_LABEL[detail.hinhThucDay]}
                </p>
              </div>
              <div className="rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa]/60 p-3">
                <p className="text-[11px] font-medium leading-4 text-[#52677d]">
                  Khu vực nhận dạy
                </p>
                <p className="mt-1 text-sm font-semibold text-[#172b4d]">
                  {detail.khuVucNhanDay.length > 0
                    ? detail.khuVucNhanDay.join(", ")
                    : "Toàn quốc / Online"}
                </p>
              </div>
            </div>

            {/* Bio */}
            {detail.gioiThieu?.trim() && (
              <section className="flex flex-col gap-1.5">
                <h3 className="text-sm font-semibold leading-5 text-[#172b4d]">
                  Giới thiệu & Phương pháp
                </h3>
                <p className="whitespace-pre-line text-sm leading-6 text-[#33465c]">
                  {detail.gioiThieu}
                </p>
              </section>
            )}

            {/* Subjects */}
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold leading-5 text-[#172b4d]">
                Môn dạy & Cấp lớp
              </h3>
              {detail.monDay.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {detail.monDay.map((mon) => (
                    <span
                      key={mon.id}
                      className="inline-flex items-center rounded-[6px] bg-[#ddf2f4] px-2.5 py-1 text-xs font-medium text-[#116f7c]"
                    >
                      {formatMonDayChip(mon)}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#52677d]">Chưa cập nhật môn dạy.</p>
              )}
            </section>

            {/* Weekly availability */}
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold leading-5 text-[#172b4d]">
                Lịch rảnh hàng tuần
              </h3>
              <div className="overflow-x-auto rounded-[8px] border border-[#dce4eb]">
                <table className="w-full min-w-[420px] border-collapse text-center text-xs">
                  <thead>
                    <tr className="bg-[#f1f5f9] text-[#52677d]">
                      <th className="border-b border-[#e3e8f0] px-3 py-2 text-left font-semibold">
                        Khung giờ
                      </th>
                      {DAY_COLUMNS.map((d) => (
                        <th
                          key={d.thu}
                          className="border-b border-[#e3e8f0] px-2 py-2 font-semibold"
                        >
                          {d.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {STANDARD_TIME_SLOTS.map((slot) => (
                      <tr key={slot.label} className="border-b last:border-b-0 border-[#e3e8f0]">
                        <td className="px-3 py-2 text-left font-medium text-[#33465c] tabular-nums whitespace-nowrap">
                          {slot.label}
                        </td>
                        {DAY_COLUMNS.map((d) => {
                          const available = hasSlot(
                            detail.lichRanh,
                            d.thu,
                            slot.gioBatDau,
                            slot.gioKetThuc,
                          );
                          return (
                            <td key={d.thu} className="px-2 py-2">
                              {available ? (
                                <span className="font-semibold text-[#166534]">Rảnh</span>
                              ) : (
                                <span className="text-[#8594a8]">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {extraSlots.length > 0 && (
                <p className="text-xs text-[#52677d]">
                  Khung giờ khác:{" "}
                  {extraSlots
                    .map((s) => {
                      const day = DAY_COLUMNS.find((d) => d.thu === s.thu)?.label ?? `T${s.thu}`;
                      return `${day} (${s.gioBatDau}–${s.gioKetThuc})`;
                    })
                    .join(", ")}
                </p>
              )}
            </section>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dce4eb] pt-4">
        <p className="text-xs text-[#52677d]">Miễn phí kết nối (0đ) · Hạn phản hồi 48h</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={onClose}>
            Đóng
          </Button>
          {isPending ? (
            <div className="flex items-center gap-2">
              <ConnectionStatusBadge status={TrangThaiLoiMoiKetNoi.DA_GUI} />
              <Link
                href="/gia-dinh/ket-noi"
                className={cn(buttonClasses("secondary", false, "sm"))}
              >
                Quản lý lời mời
              </Link>
            </div>
          ) : isConnected ? (
            <Link
              href="/gia-dinh/ket-noi"
              className={cn(buttonClasses("default", false, "default"))}
            >
              Xem liên hệ đã mở khóa
            </Link>
          ) : (
            <Button
              variant="default"
              onClick={() => onSendInvite(detail ?? tutorSummary)}
            >
              Gửi lời mời kết nối
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
