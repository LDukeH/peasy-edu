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
import { useEffect, useMemo, useState } from "react";
import {
  TrangThaiPhieuHocPhi,
  TrangThaiPhieuThu,
  type InvoiceSummaryDto,
  type PaymentDto,
} from "@/api/generated/model";
import { useBillingFindAll, usePaymentsFindAll } from "@/api/generated/peasyApi";
import { DataTable, type ColumnDef } from "@/components/common/data-table";
import { TableFilterBar, type TableFilterTab } from "@/components/common/table-filter-bar";
import { Badge } from "@/components/ui/badge";
import { MoneyText } from "@/components/ui/money-text";
import { PageHeader } from "@/components/ui/page-header";
import { extractApiError } from "@/lib/api-error";
import {
  PHUONG_THUC_LABEL,
  formatKyThang,
  formatNgay,
} from "@/lib/tai-chinh/data";
import { formatVND } from "@/lib/utils";
import { KpiCard, PhieuHocPhiBadge, PhieuThuBadge } from "./ui";

const PHIEU_PAGE_SIZE = 10;
const THU_PAGE_SIZE = 10;

const FAMILY_INVOICE_TABS: TableFilterTab[] = [
  { value: "", label: "Tất cả" },
  { value: TrangThaiPhieuHocPhi.DA_PHAT_HANH, label: "Chờ thanh toán" },
  { value: TrangThaiPhieuHocPhi.THANH_TOAN_MOT_PHAN, label: "Thanh toán một phần" },
  { value: TrangThaiPhieuHocPhi.QUA_HAN, label: "Quá hạn" },
  { value: TrangThaiPhieuHocPhi.DA_THANH_TOAN, label: "Đã thanh toán" },
];

export function GiaDinhHocPhi() {
  const router = useRouter();
  const [pagePhieu, setPagePhieu] = useState(1);
  const [pageThu, setPageThu] = useState(1);
  const [trangThai, setTrangThai] = useState<"" | TrangThaiPhieuHocPhi>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPagePhieu(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const phieuTong = useBillingFindAll(
    { page: 1, pageSize: 1 },
    { query: { placeholderData: keepPreviousData } },
  );
  const phieu = useBillingFindAll(
    {
      page: pagePhieu,
      pageSize: PHIEU_PAGE_SIZE,
      trangThai: trangThai || undefined,
      search: search || undefined,
    },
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

  const coLoc = trangThai !== "" || search !== "";
  const activeFilterCount = (trangThai ? 1 : 0) + (search ? 1 : 0);

  const xoaLoc = () => {
    setTrangThai("");
    setSearchInput("");
    setSearch("");
    setPagePhieu(1);
  };

  const cotPhieu: ColumnDef<InvoiceSummaryDto>[] = useMemo(
    () => [
      {
        header: "Mã phiếu",
        cell: (p) => (
          <Link
            href={`/gia-dinh/hoc-phi/${p.id}`}
            className="font-mono text-[13px] font-semibold text-[#116f7c] hover:underline"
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
            <span className="font-medium text-[#172b4d]">{formatKyThang(p.kyThang)}</span>
            <span className="text-xs text-[#52677d]">{p.nguoiThanhToan.hoTen}</span>
          </div>
        ),
      },
      {
        header: "Tổng tiền",
        headerClassName: "text-right",
        cell: (p) => <MoneyText amount={p.tongTien} tone="ink" align="right" />,
      },
      {
        header: "Đã thanh toán",
        headerClassName: "text-right",
        cell: (p) => <MoneyText amount={p.daThanhToan} tone="paid" align="right" />,
      },
      {
        header: "Còn nợ",
        headerClassName: "text-right",
        cell: (p) => (
          <MoneyText
            amount={p.conNo}
            tone={p.conNo > 0 ? "overdue" : "muted"}
            align="right"
          />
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
        cell: (t) => <span className="font-mono text-[13px] font-semibold">{t.ma}</span>,
      },
      {
        header: "Phiếu học phí",
        cell: (t) => (
          <Link
            href={`/gia-dinh/hoc-phi/${t.phieuHocPhi.id}`}
            className="font-mono text-[13px] font-semibold text-[#116f7c] hover:underline"
          >
            {t.phieuHocPhi.ma}
          </Link>
        ),
      },
      {
        header: "Ngày",
        className: "whitespace-nowrap tabular-nums",
        cell: (t) => formatNgay(t.ngayThanhToan),
      },
      {
        header: "Phương thức",
        cell: (t) => <Badge variant="outline">{PHUONG_THUC_LABEL[t.phuongThuc]}</Badge>,
      },
      {
        header: "Số tiền",
        headerClassName: "text-right",
        cell: (t) => (
          <MoneyText
            amount={t.soTien}
            tone={t.trangThai === TrangThaiPhieuThu.DA_HUY ? "muted" : "paid"}
            align="right"
            className={t.trangThai === TrangThaiPhieuThu.DA_HUY ? "line-through" : undefined}
          />
        ),
      },
      { header: "Trạng thái", cell: (t) => <PhieuThuBadge trangThai={t.trangThai} /> },
    ],
    [],
  );

  const tongHop = phieuTong.data?.tongHop ?? phieu.data?.tongHop;

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader title="Học phí" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Còn nợ"
          tone={tongHop && tongHop.conNo > 0 ? "danger" : "default"}
          value={tongHop ? formatVND(tongHop.conNo) : "—"}
        />
        <KpiCard
          label="Đã thanh toán"
          tone="success"
          value={tongHop ? formatVND(tongHop.daThanhToan) : "—"}
        />
        <KpiCard
          label="Tổng các phiếu"
          tone="primary"
          value={tongHop ? formatVND(tongHop.tongTien) : "—"}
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
        <TableFilterBar
          tabs={FAMILY_INVOICE_TABS}
          activeTab={trangThai}
          onTabChange={(v) => {
            setTrangThai(v as "" | TrangThaiPhieuHocPhi);
            setPagePhieu(1);
          }}
          searchValue={searchInput}
          onSearchChange={(v) => {
            setSearchInput(v);
            if (!v) {
              setSearch("");
              setPagePhieu(1);
            }
          }}
          searchPlaceholder="Tìm theo mã phiếu học phí..."
          searchAriaLabel="Tìm phiếu học phí"
          activeFilterCount={activeFilterCount}
          onResetFilters={xoaLoc}
        />

        <DataTable
          columns={cotPhieu}
          data={phieu.data?.items ?? []}
          isLoading={phieu.isPending}
          error={
            phieu.isError
              ? extractApiError(phieu.error, "Không tải được phiếu học phí.").message
              : null
          }
          onRetry={() => phieu.refetch()}
          hasActiveFilters={coLoc}
          onResetFilters={xoaLoc}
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
                  <span className="font-mono text-sm font-semibold text-[#116f7c]">{p.ma}</span>
                  <span className="text-xs text-[#52677d]">
                    {formatKyThang(p.kyThang)} · Hạn {formatNgay(p.hanThanhToan)}
                  </span>
                </div>
                <PhieuHocPhiBadge trangThai={p.trangThai} />
              </div>
              <div className="flex flex-wrap items-center gap-3 text-sm text-[#172b4d]">
                <span>
                  Tổng <MoneyText amount={p.tongTien} size="sm" tone="ink" />
                </span>
                <span>
                  Còn nợ{" "}
                  <MoneyText
                    amount={p.conNo}
                    size="sm"
                    tone={p.conNo > 0 ? "overdue" : "muted"}
                  />
                </span>
              </div>
            </Link>
          )}
        />
      </section>

      <section className="flex flex-col gap-3" aria-label="Lịch sử thanh toán">
        <h2 className="text-base font-semibold text-[#172b4d]">Lịch sử thanh toán</h2>
        <DataTable
          columns={cotThu}
          data={thu.data?.items ?? []}
          isLoading={thu.isPending}
          error={
            thu.isError
              ? extractApiError(thu.error, "Không tải được lịch sử thanh toán.").message
              : null
          }
          onRetry={() => thu.refetch()}
          keyExtractor={(t) => t.id}
          pageSize={THU_PAGE_SIZE}
          page={pageThu}
          total={thu.data?.total ?? 0}
          onPageChange={setPageThu}
          unitLabel="phiếu thu"
          emptyTitle="Chưa có thanh toán nào"
          emptyDescription="Mỗi lần kế toán ghi nhận thanh toán sẽ xuất hiện tại đây."
          renderMobileCard={(t) => (
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col">
                <span className="font-mono text-sm font-semibold text-[#172b4d]">{t.ma}</span>
                <span className="text-xs text-[#52677d]">
                  {formatNgay(t.ngayThanhToan)} · {PHUONG_THUC_LABEL[t.phuongThuc]} ·{" "}
                  <span className="font-mono">{t.phieuHocPhi.ma}</span>
                </span>
              </div>
              <div className="flex flex-col items-end gap-1">
                <MoneyText
                  amount={t.soTien}
                  size="sm"
                  tone={t.trangThai === TrangThaiPhieuThu.DA_HUY ? "muted" : "paid"}
                  className={t.trangThai === TrangThaiPhieuThu.DA_HUY ? "line-through" : undefined}
                />
                <PhieuThuBadge trangThai={t.trangThai} />
              </div>
            </div>
          )}
        />
      </section>
    </div>
  );
}
