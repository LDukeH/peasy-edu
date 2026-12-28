"use client";

/**
 * S06 · Tài chính · Phiếu học phí (kế toán): danh sách + công nợ + ghi nhận thanh toán (B07).
 * → BE: GET /api/billing/invoices (`billing_findAll`) — phân trang, lọc kyThang / trangThai / search;
 *   `tongHop` cộng dồn mọi trang (không tính phiếu DA_HUY). `QUA_HAN` được BE cập nhật mỗi lần gọi (không cron).
 */
import { keepPreviousData } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Plus, Wallet } from "lucide-react";
import {
  TrangThaiPhieuHocPhi,
  type InvoiceSummaryDto,
} from "@/api/generated/model";
import { useBillingFindAll } from "@/api/generated/peasyApi";
import { DataTable, type ColumnDef } from "@/components/common/data-table";
import { TableFilterBar, type TableFilterTab } from "@/components/common/table-filter-bar";
import { Button, buttonClasses } from "@/components/ui/button";
import { MoneyText } from "@/components/ui/money-text";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { extractApiError } from "@/lib/api-error";
import {
  ALL_TRANG_THAI_PHIEU_HOC_PHI,
  TRANG_THAI_PHIEU_HOC_PHI,
  coTheGhiNhanThanhToan,
  danhSachKyThang,
  formatKyThang,
  formatNgay,
} from "@/lib/tai-chinh/data";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { formatVND } from "@/lib/utils";
import { KpiCard, PhieuHocPhiBadge } from "./ui";
import { GhiNhanThanhToanModal } from "./ghi-nhan-thanh-toan-modal";
import { PhieuXemNhanh } from "./phieu-xem-nhanh";

const PAGE_SIZE = 20;
const KY_REGEX = /^\d{4}-\d{2}$/;

const INVOICE_TABS: TableFilterTab[] = [
  { value: "", label: "Tất cả" },
  ...ALL_TRANG_THAI_PHIEU_HOC_PHI.map((tt) => ({
    value: tt,
    label: TRANG_THAI_PHIEU_HOC_PHI[tt].label,
  })),
];

export function PhieuHocPhiDanhSach() {
  const searchParams = useSearchParams();
  const homNay = useHomNay();

  const kyTuUrl = (() => {
    const v = searchParams.get("ky") ?? "";
    return KY_REGEX.test(v) ? v : "";
  })();

  const [kyChon, setKyChon] = useState<string | null>(null);
  const trangThaiTuUrl = (() => {
    const v = searchParams.get("trangThai") ?? "";
    return (ALL_TRANG_THAI_PHIEU_HOC_PHI as string[]).includes(v) ? (v as TrangThaiPhieuHocPhi) : "";
  })();
  const [trangThaiChon, setTrangThaiChon] = useState<"" | TrangThaiPhieuHocPhi | null>(null);
  const trangThai = trangThaiChon ?? trangThaiTuUrl;
  const setTrangThai = (v: "" | TrangThaiPhieuHocPhi) => setTrangThaiChon(v);
  const [chonId, setChonId] = useState<number | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [thuTien, setThuTien] = useState<InvoiceSummaryDto | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const ky = kyChon ?? kyTuUrl;
  const kyOptions = useMemo(() => {
    const opts = danhSachKyThang(homNay);
    if (ky && !opts.includes(ky)) opts.push(ky);
    return opts;
  }, [homNay, ky]);

  const { data, isPending, isError, error, refetch } = useBillingFindAll(
    {
      page,
      pageSize: PAGE_SIZE,
      kyThang: ky || undefined,
      trangThai: trangThai || undefined,
      search: search || undefined,
    },
    { query: { placeholderData: keepPreviousData } },
  );

  // KPI theo kỳ + từ khóa, không co lại khi lọc theo trạng thái.
  const tongKy = useBillingFindAll(
    { page: 1, pageSize: 1, kyThang: ky || undefined, search: search || undefined },
    { query: { placeholderData: keepPreviousData } },
  );
  const quaHanKy = useBillingFindAll(
    {
      page: 1,
      pageSize: 1,
      kyThang: ky || undefined,
      search: search || undefined,
      trangThai: TrangThaiPhieuHocPhi.QUA_HAN,
    },
    { query: { placeholderData: keepPreviousData } },
  );
  // Phiếu NHAP chưa phát hành: không tính vào Tổng phát hành / Chờ thanh toán.
  const nhapKy = useBillingFindAll(
    {
      page: 1,
      pageSize: 1,
      kyThang: ky || undefined,
      search: search || undefined,
      trangThai: TrangThaiPhieuHocPhi.NHAP,
    },
    { query: { placeholderData: keepPreviousData } },
  );
  const tongHopGoc = tongKy.data?.tongHop;
  const tongHop =
    tongHopGoc && nhapKy.data
      ? {
          ...tongHopGoc,
          tongTien: tongHopGoc.tongTien - nhapKy.data.tongHop.tongTien,
          conNo: tongHopGoc.conNo - nhapKy.data.tongHop.conNo,
        }
      : undefined;
  const soPhieuPhatHanh = tongKy.data && nhapKy.data ? tongKy.data.total - nhapKy.data.total : undefined;
  const conNoQuaHan = quaHanKy.data?.tongHop.conNo;
  const choThanhToan =
    tongHop && conNoQuaHan !== undefined ? Math.max(0, tongHop.conNo - conNoQuaHan) : null;

  const coLoc = ky !== "" || trangThai !== "" || search !== "";
  const activeFilterCount = (ky ? 1 : 0) + (trangThai ? 1 : 0) + (search ? 1 : 0);

  const xoaLoc = () => {
    setKyChon("");
    setTrangThaiChon("");
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  const columns: ColumnDef<InvoiceSummaryDto>[] = useMemo(
    () => [
      {
        header: "Mã phiếu",
        cell: (p) => (
          <Link
            href={`/admin/tai-chinh/phieu-hoc-phi/${p.id}`}
            className="font-mono text-[13px] font-semibold text-[#116f7c] hover:underline"
          >
            {p.ma}
          </Link>
        ),
      },
      {
        header: "Người thanh toán",
        cell: (p) => (
          <div className="flex min-w-0 flex-col">
            <span className="font-semibold text-[#172b4d]">{p.nguoiThanhToan.hoTen}</span>
            <span className="font-mono text-xs text-[#52677d]">
              {p.nguoiThanhToan.ma}
            </span>
          </div>
        ),
      },
      { header: "Kỳ", cell: (p) => formatKyThang(p.kyThang), className: "whitespace-nowrap" },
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
      {
        header: "",
        className: "text-right",
        cell: (p) =>
          coTheGhiNhanThanhToan(p.trangThai) ? (
            <Button size="sm" variant="secondary" onClick={() => setThuTien(p)}>
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              Ghi nhận
            </Button>
          ) : null,
      },
    ],
    [],
  );

  const kySelectControl = (
    <select
      aria-label="Lọc theo kỳ học phí"
      value={ky}
      onChange={(e) => {
        setKyChon(e.target.value);
        setPage(1);
      }}
      className="h-10 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-sm text-[#172b4d] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20"
    >
      <option value="">Tất cả kỳ</option>
      {kyOptions.map((opt) => (
        <option key={opt} value={opt}>
          {formatKyThang(opt)}
        </option>
      ))}
    </select>
  );

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Phiếu học phí"
        description="Chứng từ nội bộ của trung tâm, không phải hóa đơn điện tử."
        actions={
          <Link href="/admin/tai-chinh/tinh-hoc-phi" className={buttonClasses("default")}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tạo phiếu học phí
          </Link>
        }
      />

      {thongBao && (
        <Notice tone="success" title="Đã ghi nhận thanh toán">
          {thongBao}
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Tổng phát hành"
          tone="primary"
          value={tongHop ? formatVND(tongHop.tongTien) : "—"}
          hint={
            soPhieuPhatHanh !== undefined
              ? `${soPhieuPhatHanh} phiếu${ky ? ` · ${formatKyThang(ky)}` : ""} · trừ nháp và đã hủy`
              : undefined
          }
        />
        <KpiCard
          label="Đã thanh toán"
          tone="success"
          value={tongHop ? formatVND(tongHop.daThanhToan) : "—"}
          hint="Tổng các phiếu thu hợp lệ"
        />
        <KpiCard
          label="Chờ thanh toán"
          tone="pending"
          value={choThanhToan !== null ? formatVND(choThanhToan) : "—"}
          hint="Còn nợ, chưa quá hạn"
        />
        <KpiCard
          label="Quá hạn"
          tone={conNoQuaHan ? "danger" : "default"}
          value={conNoQuaHan !== undefined ? formatVND(conNoQuaHan) : "—"}
          hint={quaHanKy.data ? `${quaHanKy.data.total} phiếu cần nhắc` : undefined}
        />
      </div>

      <TableFilterBar
        tabs={INVOICE_TABS}
        activeTab={trangThai}
        onTabChange={(v) => {
          setTrangThai(v as "" | TrangThaiPhieuHocPhi);
          setPage(1);
        }}
        searchValue={searchInput}
        onSearchChange={(v) => {
          setSearchInput(v);
          if (!v) {
            setSearch("");
            setPage(1);
          }
        }}
        searchPlaceholder="Mã phiếu, mã/tên/SĐT người thanh toán..."
        searchAriaLabel="Tìm kiếm phiếu học phí"
        filters={kySelectControl}
        activeFilterCount={activeFilterCount}
        onResetFilters={xoaLoc}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <DataTable
            columns={columns}
            data={data?.items ?? []}
            isLoading={isPending}
            error={
              isError
                ? extractApiError(error, "Không tải được danh sách phiếu học phí.").message
                : null
            }
            onRetry={() => refetch()}
            hasActiveFilters={coLoc}
            onResetFilters={xoaLoc}
            keyExtractor={(p) => p.id}
            pageSize={PAGE_SIZE}
            page={page}
            total={data?.total ?? 0}
            onPageChange={setPage}
            unitLabel="phiếu"
            onRowClick={(p) => setChonId(p.id)}
            rowClassName={(p) =>
              p.id === chonId ? "bg-[#eef8f9]/70" : ""
            }
            emptyTitle={coLoc ? "Không có phiếu khớp bộ lọc" : "Chưa có phiếu học phí"}
            emptyDescription={
              coLoc
                ? "Thử đổi kỳ, trạng thái hoặc từ khóa tìm kiếm."
                : "Vào mục Tính học phí để lập phiếu nháp cho một kỳ."
            }
            emptyAction={
              coLoc
                ? undefined
                : { label: "Tính học phí", href: "/admin/tai-chinh/tinh-hoc-phi" }
            }
            renderMobileCard={(p) => (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-col">
                    <Link
                      href={`/admin/tai-chinh/phieu-hoc-phi/${p.id}`}
                      className="font-mono text-sm font-semibold text-[#116f7c]"
                    >
                      {p.ma}
                    </Link>
                    <span className="truncate text-sm font-semibold text-[#172b4d]">
                      {p.nguoiThanhToan.hoTen}
                    </span>
                    <span className="text-xs text-[#52677d]">
                      {formatKyThang(p.kyThang)} · Hạn {formatNgay(p.hanThanhToan)}
                    </span>
                  </div>
                  <PhieuHocPhiBadge trangThai={p.trangThai} />
                </div>
                <div className="flex items-end justify-between gap-2 text-xs text-[#52677d]">
                  <span className="flex flex-wrap items-center gap-2">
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
                  </span>
                  {coTheGhiNhanThanhToan(p.trangThai) && (
                    <Button size="sm" variant="secondary" onClick={() => setThuTien(p)}>
                      Ghi nhận
                    </Button>
                  )}
                </div>
              </div>
            )}
          />
        </div>
        {chonId !== null ? (
          <PhieuXemNhanh id={chonId} onGhiNhan={(p) => setThuTien(p)} />
        ) : (
          <p className="rounded-[12px] border border-dashed border-[#bac7d6] bg-white p-5 text-sm text-[#52677d] print:hidden">
            Chọn một phiếu trong danh sách để xem chi tiết tính phí và ghi nhận thanh toán nhanh.
          </p>
        )}
      </div>

      {thuTien && (
        <GhiNhanThanhToanModal
          phieu={thuTien}
          onClose={() => setThuTien(null)}
          onDone={(message) => {
            setThuTien(null);
            setThongBao(message);
          }}
        />
      )}
    </div>
  );
}
