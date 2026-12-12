"use client";

/**
 * Gia đình · Học phí — công nợ và lịch sử thanh toán (phụ huynh), cổng vào của
 * "Gia đình · Chi tiết phiếu học phí" (`/gia-dinh/hoc-phi/[id]`).
 * → BE: GET /api/billing/invoices (`billing_findAll`) — PH chỉ thấy phiếu của mình và đã từng phát hành;
 *       GET /api/payments (`payments_findAll`) — chỉ phiếu thu của người thanh toán thuộc mình.
 */
import { keepPreviousData } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  TrangThaiPhieuHocPhi,
  TrangThaiPhieuThu,
  type InvoiceSummaryDto,
  type PaymentDto,
} from "@/api/generated/model";
import { useBillingFindAll, usePaymentsFindAll } from "@/api/generated/peasyApi";
import { DataTable, type ColumnDef } from "@/components/common/data-table";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import {
  PHUONG_THUC_LABEL,
  formatKyThang,
  formatNgay,
} from "@/lib/tai-chinh/data";
import { cn, formatVND } from "@/lib/utils";
import { ApiErrorNotice, KpiCard, PhieuHocPhiBadge, PhieuThuBadge } from "./ui";

const PHIEU_PAGE_SIZE = 10;
const THU_PAGE_SIZE = 10;

export function GiaDinhHocPhi() {
  const router = useRouter();
  const [pagePhieu, setPagePhieu] = useState(1);
  const [pageThu, setPageThu] = useState(1);

  const phieu = useBillingFindAll(
    { page: pagePhieu, pageSize: PHIEU_PAGE_SIZE },
    { query: { placeholderData: keepPreviousData } },
  );
  const quaHan = useBillingFindAll({
    trangThai: TrangThaiPhieuHocPhi.QUA_HAN,
    page: 1,
    pageSize: 1,
  });
  const thu = usePaymentsFindAll(
    { page: pageThu, pageSize: THU_PAGE_SIZE },
    { query: { placeholderData: keepPreviousData } },
  );

  const cotPhieu: ColumnDef<InvoiceSummaryDto>[] = useMemo(
    () => [
      {
        header: "Mã phiếu",
        cell: (p) => (
          <Link
            href={`/gia-dinh/hoc-phi/${p.id}`}
            className="font-semibold tabular-nums text-[#116f7c] hover:underline"
          >
            {p.ma}
          </Link>
        ),
      },
      {
        header: "Kỳ",
        className: "whitespace-nowrap",
        cell: (p) => (
          <div className="flex flex-col">
            <span>{formatKyThang(p.kyThang)}</span>
            <span className="text-xs text-[#52677d]">{p.nguoiThanhToan.hoTen}</span>
          </div>
        ),
      },
      {
        header: "Tổng tiền",
        headerClassName: "text-right",
        className: "text-right tabular-nums",
        cell: (p) => formatVND(p.tongTien),
      },
      {
        header: "Đã thanh toán",
        headerClassName: "text-right",
        className: "text-right tabular-nums",
        cell: (p) => formatVND(p.daThanhToan),
      },
      {
        header: "Còn nợ",
        headerClassName: "text-right",
        className: "text-right tabular-nums",
        cell: (p) => (
          <span className={cn(p.conNo > 0 && "font-semibold text-[#9f2424]")}>
            {formatVND(p.conNo)}
          </span>
        ),
      },
      {
        header: "Hạn thanh toán",
        className: "whitespace-nowrap tabular-nums",
        cell: (p) => formatNgay(p.hanThanhToan),
      },
      { header: "Trạng thái", cell: (p) => <PhieuHocPhiBadge trangThai={p.trangThai} /> },
    ],
    [],
  );

  const cotThu: ColumnDef<PaymentDto>[] = useMemo(
    () => [
      {
        header: "Phiếu thu",
        cell: (t) => <span className="font-semibold tabular-nums">{t.ma}</span>,
      },
      {
        header: "Phiếu học phí",
        cell: (t) => (
          <Link
            href={`/gia-dinh/hoc-phi/${t.phieuHocPhi.id}`}
            className="tabular-nums text-[#116f7c] hover:underline"
          >
            {t.phieuHocPhi.ma}
          </Link>
        ),
      },
      { header: "Ngày", className: "whitespace-nowrap tabular-nums", cell: (t) => formatNgay(t.ngayThanhToan) },
      {
        header: "Phương thức",
        cell: (t) => <Badge variant="outline">{PHUONG_THUC_LABEL[t.phuongThuc]}</Badge>,
      },
      {
        header: "Số tiền",
        headerClassName: "text-right",
        className: "text-right tabular-nums",
        cell: (t) => (
          <span className={cn(t.trangThai === TrangThaiPhieuThu.DA_HUY && "text-[#8594a8] line-through")}>
            {formatVND(t.soTien)}
          </span>
        ),
      },
      { header: "Trạng thái", cell: (t) => <PhieuThuBadge trangThai={t.trangThai} /> },
    ],
    [],
  );

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Học phí"
        description="Công nợ, phiếu học phí và lịch sử thanh toán của gia đình"
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Còn nợ"
          tone={phieu.data && phieu.data.tongHop.conNo > 0 ? "danger" : "default"}
          value={phieu.data ? formatVND(phieu.data.tongHop.conNo) : "—"}
        />
        <KpiCard
          label="Đã thanh toán"
          tone="success"
          value={phieu.data ? formatVND(phieu.data.tongHop.daThanhToan) : "—"}
        />
        <KpiCard
          label="Tổng các phiếu"
          value={phieu.data ? formatVND(phieu.data.tongHop.tongTien) : "—"}
          hint="Không tính phiếu đã hủy"
        />
        <KpiCard
          label="Phiếu quá hạn"
          tone={quaHan.data && quaHan.data.total > 0 ? "danger" : "default"}
          value={quaHan.data ? quaHan.data.total : "—"}
        />
      </div>

      <section className="flex flex-col gap-3" aria-label="Phiếu học phí">
        <h2 className="text-base font-semibold text-[#172b4d]">Phiếu học phí</h2>
        {phieu.isError ? (
          <ApiErrorNotice error={phieu.error} fallback="Không tải được phiếu học phí." />
        ) : (
          <DataTable
            columns={cotPhieu}
            data={phieu.data?.items ?? []}
            isLoading={phieu.isPending}
            keyExtractor={(p) => p.id}
            pageSize={PHIEU_PAGE_SIZE}
            page={pagePhieu}
            total={phieu.data?.total ?? 0}
            onPageChange={setPagePhieu}
            unitLabel="phiếu"
            onRowClick={(p) => router.push(`/gia-dinh/hoc-phi/${p.id}`)}
            emptyTitle="Chưa có phiếu học phí"
            emptyDescription="Phiếu học phí xuất hiện sau khi trung tâm tính học phí cuối tháng và phát hành cho gia đình."
            renderMobileCard={(p) => (
              <Link href={`/gia-dinh/hoc-phi/${p.id}`} className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold tabular-nums text-[#116f7c]">{p.ma}</span>
                    <span className="text-xs text-[#52677d]">
                      {formatKyThang(p.kyThang)} · hạn {formatNgay(p.hanThanhToan)}
                    </span>
                  </div>
                  <PhieuHocPhiBadge trangThai={p.trangThai} />
                </div>
                <p className="text-sm tabular-nums text-[#172b4d]">
                  Tổng {formatVND(p.tongTien)} · còn nợ{" "}
                  <b className={cn(p.conNo > 0 && "text-[#9f2424]")}>{formatVND(p.conNo)}</b>
                </p>
              </Link>
            )}
          />
        )}
      </section>

      <section className="flex flex-col gap-3" aria-label="Lịch sử thanh toán">
        <h2 className="text-base font-semibold text-[#172b4d]">Lịch sử thanh toán</h2>
        {thu.isError ? (
          <ApiErrorNotice error={thu.error} fallback="Không tải được lịch sử thanh toán." />
        ) : (
          <DataTable
            columns={cotThu}
            data={thu.data?.items ?? []}
            isLoading={thu.isPending}
            keyExtractor={(t) => t.id}
            pageSize={THU_PAGE_SIZE}
            page={pageThu}
            total={thu.data?.total ?? 0}
            onPageChange={setPageThu}
            unitLabel="phiếu thu"
            emptyTitle="Chưa có thanh toán nào"
            emptyDescription="Mỗi lần kế toán ghi nhận bạn đã thanh toán sẽ hiện tại đây."
            renderMobileCard={(t) => (
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col">
                  <span className="text-sm font-semibold tabular-nums text-[#172b4d]">{t.ma}</span>
                  <span className="text-xs text-[#52677d]">
                    {formatNgay(t.ngayThanhToan)} · {PHUONG_THUC_LABEL[t.phuongThuc]} · {t.phieuHocPhi.ma}
                  </span>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="text-sm font-semibold tabular-nums">{formatVND(t.soTien)}</span>
                  <PhieuThuBadge trangThai={t.trangThai} />
                </div>
              </div>
            )}
          />
        )}
      </section>
    </div>
  );
}
