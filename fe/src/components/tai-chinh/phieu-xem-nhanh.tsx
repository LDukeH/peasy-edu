"use client";

/**
 * Khung chi tiết nhanh của một phiếu học phí (cột phải trong Figma "Tài chính · Phiếu học phí"
 * và "Tài chính · Học phí"). → BE: GET /api/billing/invoices/:id (`billing_findOne`).
 */
import Link from "next/link";
import { ExternalLink, Wallet } from "lucide-react";
import { TrangThaiPhieuHocPhi, type InvoiceDetailDto } from "@/api/generated/model";
import { useBillingFindOne } from "@/api/generated/peasyApi";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { Button, buttonClasses } from "@/components/ui/button";
import { MoneyText } from "@/components/ui/money-text";
import {
  TRANG_THAI_DIEM_DANH_LABEL,
  coTheGhiNhanThanhToan,
  formatHeSo,
  formatKhungGioBuoi,
  formatKyThang,
  formatNgay,
  ngayVNTuISO,
} from "@/lib/tai-chinh/data";
import { formatVND } from "@/lib/utils";
import { ApiErrorNotice, Card, PhieuHocPhiBadge, TableScroll, tdCls, thCls } from "./ui";

export function PhieuXemNhanh({
  id,
  chiTietBuoi = false,
  onGhiNhan,
}: {
  id: number;
  /** true: liệt kê từng buổi (màn Học phí); false: chỉ công thức theo lớp (màn Phiếu học phí). */
  chiTietBuoi?: boolean;
  onGhiNhan?: (phieu: InvoiceDetailDto) => void;
}) {
  const { data, isPending, isError, error, refetch } = useBillingFindOne(id, {
    query: { retry: false },
  });

  if (isPending) return <LoadingSkeleton variant="detail" />;
  if (isError || !data) {
    return (
      <ApiErrorNotice
        error={error}
        fallback="Không tải được chi tiết phiếu."
        onRetry={() => refetch()}
      />
    );
  }
  const phieu = data;
  const hocVien = [...new Set(phieu.chiTiet.map((d) => d.hocVien.hoTen))].join(", ");

  return (
    <Card
      title={`${phieu.ma} · ${phieu.nguoiThanhToan.hoTen}`}
      description={hocVien || undefined}
      className="lg:sticky lg:top-24"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PhieuHocPhiBadge trangThai={phieu.trangThai} />
          <span className="text-xs font-medium text-[#52677d]">
            {formatKyThang(phieu.kyThang)}
          </span>
        </div>

        <dl className="grid grid-cols-2 gap-2.5 rounded-[8px] border border-[#e3e8f0] bg-[#f8fafc] px-3 py-2.5 text-xs">
          <div>
            <dt className="text-[#52677d]">Ngày phát hành</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-[#172b4d]">
              {phieu.thoiDiemPhatHanh
                ? formatNgay(ngayVNTuISO(phieu.thoiDiemPhatHanh))
                : "Chưa phát hành"}
            </dd>
          </div>
          <div>
            <dt className="text-[#52677d]">Hạn thanh toán</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-[#172b4d]">
              {formatNgay(phieu.hanThanhToan)}
            </dd>
          </div>
        </dl>

        {phieu.chiTiet.length === 0 ? (
          <p className="text-sm text-[#52677d]">Phiếu chưa có dòng học phí nào.</p>
        ) : (
          <ul className="flex flex-col gap-3 text-sm leading-[22px] text-[#172b4d]">
            {phieu.chiTiet.map((d) => {
              const congThuc =
                d.soBuoiVangKhongPhep > 0
                  ? `${d.soBuoiCoMat} buổi (100%) + ${d.soBuoiVangKhongPhep} vắng KP (50%)${
                      d.donGia !== null ? ` · đơn giá ${formatVND(d.donGia)}` : ""
                    }`
                  : `${d.soBuoiCoMat} buổi${d.donGia !== null ? ` × ${formatVND(d.donGia)}` : ""}`;
              return (
                <li
                  key={`${d.lopHoc.id}-${d.hocVien.id}`}
                  className="flex flex-col gap-1.5 rounded-[8px] border border-[#e3e8f0] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#172b4d]">
                        {d.lopHoc.tenMonHoc}{" "}
                        <span className="font-mono text-xs font-medium text-[#52677d]">
                          ({d.lopHoc.ma})
                        </span>
                      </p>
                      <p className="text-xs text-[#52677d]">
                        {d.hocVien.hoTen} · {congThuc}
                        {d.soBuoiKhongTinhPhi > 0 && ` (${d.soBuoiKhongTinhPhi} không tính phí)`}
                      </p>
                    </div>
                    <MoneyText amount={d.thanhTien} size="sm" tone="ink" />
                  </div>
                  {chiTietBuoi && (
                    <TableScroll>
                      <table className="w-full min-w-[420px] border-collapse text-left">
                        <thead>
                          <tr>
                            <th className={thCls}>Buổi học</th>
                            <th className={thCls}>Điểm danh</th>
                            <th className={`${thCls} text-right`}>Hệ số</th>
                            <th className={`${thCls} text-right`}>Thành tiền</th>
                          </tr>
                        </thead>
                        <tbody>
                          {d.buoi.map((b) => (
                            <tr key={b.chiTietId}>
                              <td className={`${tdCls} tabular-nums`}>
                                {formatKhungGioBuoi(b.buoiHoc.thoiGianBatDau, b.buoiHoc.thoiGianKetThuc)}
                              </td>
                              <td className={tdCls}>{TRANG_THAI_DIEM_DANH_LABEL[b.trangThaiDiemDanh]}</td>
                              <td className={`${tdCls} text-right tabular-nums`}>{formatHeSo(b.heSoTinhPhi)}</td>
                              <td className={`${tdCls} text-right`}>
                                <MoneyText amount={b.thanhTien} size="sm" tone="ink" />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </TableScroll>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <dl className="flex flex-col gap-2 border-t border-[#dce4eb] pt-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-[#52677d]">Điều chỉnh</dt>
            <dd>
              <MoneyText
                amount={phieu.dieuChinh ?? 0}
                sign="auto"
                size="sm"
                tone={
                  phieu.dieuChinh && phieu.dieuChinh < 0
                    ? "paid"
                    : phieu.dieuChinh && phieu.dieuChinh > 0
                      ? "overdue"
                      : "muted"
                }
              />
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-[8px] border border-[#77c5cf]/50 bg-[#eef8f9] px-3 py-2.5">
            <dt className="text-sm font-semibold text-[#172b4d]">Tổng thanh toán</dt>
            <dd className="font-display text-xl font-bold leading-7 text-[#116f7c] tabular-nums">
              {formatVND(phieu.tongTien)}
            </dd>
          </div>
          {phieu.trangThai !== TrangThaiPhieuHocPhi.NHAP && (
            <>
              <div className="flex justify-between gap-3">
                <dt className="text-[#52677d]">Đã thanh toán</dt>
                <dd>
                  <MoneyText amount={phieu.daThanhToan} size="sm" tone="paid" />
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#52677d]">Còn nợ</dt>
                <dd>
                  <MoneyText
                    amount={phieu.conNo}
                    size="sm"
                    tone={phieu.conNo > 0 ? "overdue" : "muted"}
                  />
                </dd>
              </div>
            </>
          )}
        </dl>

        <div className="flex flex-wrap gap-2.5">
          {onGhiNhan && coTheGhiNhanThanhToan(phieu.trangThai) && (
            <Button onClick={() => onGhiNhan(phieu)}>
              <Wallet className="h-4 w-4" aria-hidden="true" />
              Ghi nhận thanh toán
            </Button>
          )}
          <Link href={`/admin/tai-chinh/phieu-hoc-phi/${phieu.id}`} className={buttonClasses("secondary")}>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            Mở chi tiết phiếu
          </Link>
        </div>
        {onGhiNhan && !coTheGhiNhanThanhToan(phieu.trangThai) && (
          <p className="text-xs leading-[18px] text-[#52677d]">
            Ghi nhận thanh toán dành cho phiếu đã phát hành còn dư nợ. Phiếu nháp hoặc đã thanh toán đủ
            không ghi nhận thêm.
          </p>
        )}
      </div>
    </Card>
  );
}
