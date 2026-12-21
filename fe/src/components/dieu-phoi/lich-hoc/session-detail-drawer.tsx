"use client";

import React, { useEffect, useId, useRef } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  ExternalLink,
  Lock,
  MapPin,
  User,
  Users,
  Video,
  X,
} from "lucide-react";
import { useSessionsFindOne } from "@/api/generated/peasyApi";
import {
  HinhThucHoc,
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiXacNhanBuoiHoc,
  type SessionSummaryDto,
} from "@/api/generated/model";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import {
  BEN_NGHI_LABEL,
  HINH_THUC_LABEL,
  LOAI_BUOI_LABEL,
  TRANG_THAI_BUOI_LABEL,
  TRANG_THAI_DIEM_DANH_LABEL,
  TRANG_THAI_XAC_NHAN_LABEL,
  formatDateVN,
  formatTimeVN,
} from "./calendar-utils";

interface SessionDetailDrawerProps {
  session: SessionSummaryDto | null;
  onClose: () => void;
}

function statusBadgeVariant(status: TrangThaiBuoiHoc): BadgeVariant {
  switch (status) {
    case TrangThaiBuoiHoc.DA_DIEN_RA:
      return "success";
    case TrangThaiBuoiHoc.CHUA_DIEN_RA:
      return "info";
    case TrangThaiBuoiHoc.CHO_XAC_NHAN:
      return "warning";
    case TrangThaiBuoiHoc.NGHI_CO_PHEP:
    case TrangThaiBuoiHoc.NGHI_KHONG_PHEP:
      return "neutral";
    case TrangThaiBuoiHoc.HUY:
      return "destructive";
  }
}

function confirmBadgeVariant(status: TrangThaiXacNhanBuoiHoc): BadgeVariant {
  switch (status) {
    case TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN:
    case TrangThaiXacNhanBuoiHoc.TU_DONG_XAC_NHAN:
      return "success";
    case TrangThaiXacNhanBuoiHoc.PHAN_DOI:
      return "destructive";
    case TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN:
      return "warning";
  }
}

function loaiBadgeVariant(loai: LoaiBuoiHoc): BadgeVariant {
  if (loai === LoaiBuoiHoc.HOC_THU) return "warning";
  if (loai === LoaiBuoiHoc.HOC_BU) return "trial";
  return "accent";
}

export function SessionDetailDrawer({
  session,
  onClose,
}: SessionDetailDrawerProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!session) return;
    const prevActive = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      prevActive?.focus();
    };
  }, [session]);

  const detailQuery = useSessionsFindOne(session?.id ?? 0, {
    query: {
      enabled: Boolean(session?.id),
      staleTime: 15_000,
    },
  });

  if (!session) return null;

  const detail = detailQuery.data;
  const active = detail ?? session;
  const isOnline = active.lopHoc.hinhThuc === HinhThucHoc.ONLINE;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#172b4d]/40"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="flex h-full w-full max-w-[480px] flex-col bg-white shadow-2xl focus:outline-none"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#dce4eb] px-5 py-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-[#52677d]">
                {active.ma}
              </span>
              <Badge variant={loaiBadgeVariant(active.loai)}>
                {LOAI_BUOI_LABEL[active.loai]}
              </Badge>
              <Badge variant={statusBadgeVariant(active.trangThai)}>
                {TRANG_THAI_BUOI_LABEL[active.trangThai]}
              </Badge>
            </div>
            <h2
              id={titleId}
              className="text-lg font-semibold leading-6 text-[#172b4d]"
            >
              {active.lopHoc.tenMonHoc} · {active.lopHoc.ma}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết buổi học"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-[#52677d] hover:bg-[#eaf0f5] hover:text-[#172b4d] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="flex flex-col gap-4">
            {/* Thời gian & Địa điểm */}
            <section className="rounded-[10px] border border-[#dce4eb] bg-[#f5f8fa] p-3.5 text-sm text-[#172b4d]">
              <div className="flex items-center gap-2 font-semibold">
                <CalendarClock className="h-4 w-4 text-[#116f7c]" aria-hidden="true" />
                <span>
                  {formatTimeVN(active.thoiGianBatDau)} –{" "}
                  {formatTimeVN(active.thoiGianKetThuc)} ·{" "}
                  {formatDateVN(active.thoiGianBatDau)} (GMT+7)
                </span>
              </div>

              <div className="mt-2.5 flex items-start gap-2 text-xs text-[#33465c]">
                {isOnline ? (
                  <Video className="mt-0.5 h-4 w-4 shrink-0 text-[#116f7c]" aria-hidden="true" />
                ) : (
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#116f7c]" aria-hidden="true" />
                )}
                <div className="flex flex-col gap-1">
                  <span className="font-medium">
                    {HINH_THUC_LABEL[active.lopHoc.hinhThuc]}
                  </span>
                  {isOnline && active.lopHoc.urlHocOnline ? (
                    <a
                      href={active.lopHoc.urlHocOnline}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#116f7c] underline-offset-2 hover:underline break-all"
                    >
                      {active.lopHoc.urlHocOnline}
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-[#52677d]">
                      {active.lopHoc.diaDiem || "Chưa cập nhật địa điểm"}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-2.5 flex items-center gap-2 text-xs text-[#33465c]">
                <User className="h-4 w-4 shrink-0 text-[#116f7c]" aria-hidden="true" />
                <span>
                  Gia sư:{" "}
                  <strong className="font-semibold text-[#172b4d]">
                    {active.giaSuThucDay.hoTen}
                  </strong>{" "}
                  ({active.giaSuThucDay.ma})
                </span>
              </div>
            </section>

            {/* Thông tin nghỉ (nếu có) */}
            {(active.benNghi || active.lyDoNghi) && (
              <Notice tone="warning" small title="Thông tin báo nghỉ">
                <p>
                  {active.benNghi ? `Bên nghỉ: ${BEN_NGHI_LABEL[active.benNghi]}. ` : ""}
                  {active.lyDoNghi || "Không có lý do chi tiết."}
                </p>
              </Notice>
            )}

            {/* Chi tiết từ GET /api/sessions/:id */}
            {detailQuery.isLoading && (
              <div className="rounded-[10px] border border-[#dce4eb] p-4 text-xs text-[#52677d]">
                Đang tải chi tiết học viên, điểm danh và xác nhận...
              </div>
            )}

            {detailQuery.isError && (
              <Notice tone="error" small title="Không tải được chi tiết buổi học">
                Vui lòng thử mở lại hoặc xem trực tiếp tại trang Điểm danh.
              </Notice>
            )}

            {detail && (
              <>
                {detail.daKhoaTaiChinh && (
                  <div className="flex items-center gap-2 rounded-[8px] border border-[#dce4eb] bg-[#f1f5f9] px-3 py-2 text-xs font-medium text-[#33465c]">
                    <Lock className="h-3.5 w-3.5 text-[#52677d]" aria-hidden="true" />
                    Buổi học đã khóa tài chính (gắn phiếu học phí hoặc bảng thù lao).
                  </div>
                )}

                {/* Điểm danh học viên */}
                <section className="flex flex-col gap-2">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#52677d]">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    Học viên & Điểm danh ({detail.diemDanh.length})
                  </h3>
                  {detail.diemDanh.length === 0 ? (
                    <p className="rounded-[8px] border border-dashed border-[#dce4eb] px-3 py-2.5 text-xs text-[#52677d]">
                      Chưa ghi nhận điểm danh cho buổi học này.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {detail.diemDanh.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-start justify-between gap-2 rounded-[8px] border border-[#dce4eb] px-3 py-2 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[#172b4d]">
                              {item.hocVien.hoTen}{" "}
                              <span className="font-normal text-[#52677d]">
                                ({item.hocVien.ma})
                              </span>
                            </p>
                            {item.ghiChu && (
                              <p className="mt-0.5 text-[#52677d]">{item.ghiChu}</p>
                            )}
                          </div>
                          <Badge variant="outline">
                            {TRANG_THAI_DIEM_DANH_LABEL[item.trangThai]}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Xác nhận phụ huynh / người thanh toán */}
                {detail.xacNhan.length > 0 && (
                  <section className="flex flex-col gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#52677d]">
                      Xác nhận buổi học ({detail.xacNhan.length})
                    </h3>
                    <ul className="flex flex-col gap-2">
                      {detail.xacNhan.map((xn) => (
                        <li
                          key={xn.id}
                          className="rounded-[8px] border border-[#dce4eb] px-3 py-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#172b4d]">
                              {xn.nguoiThanhToan.hoTen} ({xn.nguoiThanhToan.ma})
                            </span>
                            <Badge variant={confirmBadgeVariant(xn.trangThai)}>
                              {TRANG_THAI_XAC_NHAN_LABEL[xn.trangThai]}
                            </Badge>
                          </div>
                          {xn.noiDungPhanDoi && (
                            <p className="mt-1.5 rounded bg-[#fdeeee] px-2 py-1.5 text-[#9f2424]">
                              Phản đối: {xn.noiDungPhanDoi}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Nội dung dạy / bài tập */}
                {(detail.noiDungDaDay || detail.baiTap || detail.nhanXet) && (
                  <section className="flex flex-col gap-1.5 rounded-[10px] border border-[#dce4eb] p-3 text-xs text-[#33465c]">
                    <h3 className="font-semibold text-[#172b4d]">
                      Nội dung buổi học
                    </h3>
                    {detail.noiDungDaDay && (
                      <p>
                        <strong>Đã dạy:</strong> {detail.noiDungDaDay}
                      </p>
                    )}
                    {detail.baiTap && (
                      <p>
                        <strong>Bài tập:</strong> {detail.baiTap}
                      </p>
                    )}
                    {detail.nhanXet && (
                      <p>
                        <strong>Nhận xét:</strong> {detail.nhanXet}
                      </p>
                    )}
                  </section>
                )}

                {/* Liên kết buổi gốc / buổi bù */}
                {(detail.buoiGoc || detail.cacBuoiHocBu.length > 0) && (
                  <section className="flex flex-col gap-1.5 rounded-[10px] border border-[#dce4eb] p-3 text-xs text-[#33465c]">
                    <h3 className="font-semibold text-[#172b4d]">
                      Liên kết học bù
                    </h3>
                    {detail.buoiGoc && (
                      <p>
                        Buổi gốc: <strong>{detail.buoiGoc.ma}</strong> (
                        {formatTimeVN(detail.buoiGoc.thoiGianBatDau)}{" "}
                        {formatDateVN(detail.buoiGoc.thoiGianBatDau)})
                      </p>
                    )}
                    {detail.cacBuoiHocBu.map((bu) => (
                      <p key={bu.id}>
                        Buổi bù: <strong>{bu.ma}</strong> (
                        {formatTimeVN(bu.thoiGianBatDau)}{" "}
                        {formatDateVN(bu.thoiGianBatDau)} ·{" "}
                        {TRANG_THAI_BUOI_LABEL[bu.trangThai]})
                      </p>
                    ))}
                  </section>
                )}
              </>
            )}
          </div>
        </div>

        {/* Footer: Điều hướng nhanh */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#dce4eb] bg-[#f5f8fa] px-5 py-3.5">
          <Link
            href="/dieu-phoi/lich-hoc/trung-lich"
            className={buttonClasses("secondary", false, "sm")}
          >
            <AlertTriangle className="h-3.5 w-3.5 text-[#b2730d]" aria-hidden="true" />
            Trùng lịch
          </Link>
          <Link
            href="/dieu-phoi/diem-danh"
            className={buttonClasses("secondary", false, "sm")}
          >
            <ClipboardCheck className="h-3.5 w-3.5 text-[#116f7c]" aria-hidden="true" />
            Điểm danh
          </Link>
          <Link
            href={`/dieu-phoi/lop/${encodeURIComponent(active.lopHoc.ma)}`}
            className={buttonClasses("default", false, "sm")}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Chi tiết lớp
          </Link>
        </div>
      </aside>
    </div>
  );
}
