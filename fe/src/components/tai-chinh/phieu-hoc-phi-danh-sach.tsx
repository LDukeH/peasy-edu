"use client";

/**
 * S06 · Tài chính · Phiếu học phí (kế toán): danh sách + công nợ + ghi nhận thanh toán (B07).
 * → BE: GET /api/billing/invoices (`billing_findAll`) — phân trang, lọc kyThang / trangThai / search;
 *   `tongHop` cộng dồn mọi trang (không tính phiếu DA_HUY). `QUA_HAN` được BE cập nhật mỗi lần gọi (không cron).
 */
import { keepPreviousData } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { Plus, RotateCcw, Search, Wallet } from "lucide-react";
import {
  TrangThaiPhieuHocPhi,
  type InvoiceSummaryDto,
} from "@/api/generated/model";
import { useBillingFindAll } from "@/api/generated/peasyApi";
import { DataTable, type ColumnDef } from "@/components/common/data-table";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import {
  ALL_TRANG_THAI_PHIEU_HOC_PHI,
  TRANG_THAI_PHIEU_HOC_PHI,
  coTheGhiNhanThanhToan,
  formatKyThang,
  formatNgay,
} from "@/lib/tai-chinh/data";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { cn, formatVND } from "@/lib/utils";
import { ApiErrorNotice, KpiCard, KyThangSelect, PhieuHocPhiBadge } from "./ui";
import { GhiNhanThanhToanModal } from "./ghi-nhan-thanh-toan-modal";
import { PhieuXemNhanh } from "./phieu-xem-nhanh";

const PAGE_SIZE = 20;
const KY_REGEX = /^\d{4}-\d{2}$/;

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

  const ky = kyChon ?? kyTuUrl;

  const { data, isPending, isError, error } = useBillingFindAll(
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

  const xoaLoc = () => {
    setKyChon("");
    setTrangThaiChon("");
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  const timKiem = (e: FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const columns: ColumnDef<InvoiceSummaryDto>[] = useMemo(
    () => [
      {
        header: "Mã phiếu",
        cell: (p) => (
          <Link
            href={`/admin/tai-chinh/phieu-hoc-phi/${p.id}`}
            className="font-semibold tabular-nums text-[#116f7c] hover:underline"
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
            <span className="text-xs tabular-nums text-[#52677d]">
              {p.nguoiThanhToan.ma}
            </span>
          </div>
        ),
      },
      { header: "Kỳ", cell: (p) => formatKyThang(p.kyThang), className: "whitespace-nowrap" },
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

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Phiếu học phí"
        description="Theo dõi phiếu học phí, công nợ và ghi nhận từng lần phụ huynh thanh toán"
        actions={
          <Link href="/admin/tai-chinh/tinh-hoc-phi" className={buttonClasses("default")}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tạo phiếu học phí
          </Link>
        }
      />

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant={trangThai === TrangThaiPhieuHocPhi.NHAP ? "default" : "secondary"}
            onClick={() => {
              setTrangThai(TrangThaiPhieuHocPhi.NHAP);
              setPage(1);
            }}
          >
            Rà soát phiếu nháp
          </Button>
          <Button
            variant={trangThai === TrangThaiPhieuHocPhi.QUA_HAN ? "default" : "secondary"}
            onClick={() => {
              setTrangThai(TrangThaiPhieuHocPhi.QUA_HAN);
              setPage(1);
            }}
          >
            Xem phiếu quá hạn
          </Button>
        </div>
        <p className="text-xs leading-[18px] text-[#33465c]">
          Phiếu học phí là chứng từ nội bộ, không phải hóa đơn điện tử.
        </p>
      </div>

      {thongBao && (
        <Notice tone="success" title="Đã ghi nhận thanh toán">
          {thongBao}
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Tổng phát hành"
          value={tongHop ? formatVND(tongHop.tongTien) : "—"}
          hint={
            soPhieuPhatHanh !== undefined
              ? `${soPhieuPhatHanh} phiếu${ky ? ` · ${formatKyThang(ky)}` : ""} · không tính phiếu nháp và phiếu đã hủy`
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

      <form
        onSubmit={timKiem}
        className="grid gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1fr_200px_220px_auto] lg:items-end"
      >
        <Field
          variant="dialog"
          label="Tìm kiếm"
          placeholder="Mã phiếu, mã/tên/SĐT người thanh toán"
          maxLength={100}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <KyThangSelect
          label="Kỳ"
          allowAll
          homNay={homNay}
          value={ky}
          onChange={(v) => {
            setKyChon(v);
            setPage(1);
          }}
        />
        <SelectField
          label="Trạng thái"
          value={trangThai}
          onChange={(e) => {
            setTrangThai(e.target.value as "" | TrangThaiPhieuHocPhi);
            setPage(1);
          }}
        >
          <option value="">Tất cả trạng thái</option>
          {ALL_TRANG_THAI_PHIEU_HOC_PHI.map((tt) => (
            <option key={tt} value={tt}>
              {TRANG_THAI_PHIEU_HOC_PHI[tt].label}
            </option>
          ))}
        </SelectField>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
          <Button type="submit">
            <Search className="h-4 w-4" aria-hidden="true" />
            Tìm
          </Button>
          {coLoc && (
            <Button variant="secondary" onClick={xoaLoc}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Xóa lọc
            </Button>
          )}
        </div>
      </form>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
      {isError ? (
          <ApiErrorNotice error={error} fallback="Không tải được danh sách phiếu học phí." />
        ) : (
          <DataTable
            columns={columns}
            data={data?.items ?? []}
            isLoading={isPending}
            keyExtractor={(p) => p.id}
            pageSize={PAGE_SIZE}
            page={page}
            total={data?.total ?? 0}
            onPageChange={setPage}
            unitLabel="phiếu"
            onRowClick={(p) => setChonId(p.id)}
            emptyTitle={coLoc ? "Không có phiếu khớp bộ lọc" : "Chưa có phiếu học phí"}
            emptyDescription={
              coLoc
                ? "Thử đổi kỳ, trạng thái hoặc từ khóa tìm kiếm."
                : "Vào tab Tính học phí để lập phiếu nháp cho một kỳ."
            }
            emptyAction={
              coLoc
                ? { label: "Xóa bộ lọc", onClick: xoaLoc }
                : { label: "Tính học phí", href: "/admin/tai-chinh/tinh-hoc-phi" }
            }
            renderMobileCard={(p) => (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-col">
                    <Link
                      href={`/admin/tai-chinh/phieu-hoc-phi/${p.id}`}
                      className="text-sm font-semibold tabular-nums text-[#116f7c]"
                    >
                      {p.ma}
                    </Link>
                    <span className="truncate text-sm font-semibold text-[#172b4d]">
                      {p.nguoiThanhToan.hoTen}
                    </span>
                    <span className="text-xs text-[#52677d]">
                      {formatKyThang(p.kyThang)} · hạn {formatNgay(p.hanThanhToan)}
                    </span>
                  </div>
                  <PhieuHocPhiBadge trangThai={p.trangThai} />
                </div>
                <div className="flex items-end justify-between gap-2 text-xs text-[#52677d]">
                  <span className="tabular-nums">
                    Tổng {formatVND(p.tongTien)} · còn nợ{" "}
                    <b className={cn(p.conNo > 0 ? "text-[#9f2424]" : "text-[#172b4d]")}>
                      {formatVND(p.conNo)}
                    </b>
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
        )}
        </div>
        {chonId !== null ? (
          <PhieuXemNhanh id={chonId} onGhiNhan={(p) => setThuTien(p)} />
        ) : (
          <p className="rounded-[12px] border border-dashed border-[#bac7d6] bg-white p-5 text-sm text-[#52677d] print:hidden">
            Chọn một phiếu trong danh sách để xem công thức tính, điều chỉnh và ghi nhận thanh toán ngay
            tại đây.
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
