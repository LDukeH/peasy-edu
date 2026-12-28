"use client";

/**
 * Tài chính · Thù lao gia sư — danh sách bảng thù lao, dùng chung hai vai trò:
 *   - `ke-toan` (QUAN_LY gộp Kế toán): mọi gia sư, lọc kỳ / trạng thái / từ khóa.
 *   - `gia-su`  (GIA_SU): chỉ bảng của chính mình — gồm cả bảng NHAP để đối chiếu trước khi chốt.
 * → BE: GET /api/payrolls (`payrolls_findAll`); `tongHop` cộng dồn mọi trang; `giaSuId` bị bỏ qua với GIA_SU.
 */
import { keepPreviousData } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import {
  TrangThaiBangThuLao,
  type PayrollSummaryDto,
} from "@/api/generated/model";
import { usePayrollsFindAll } from "@/api/generated/peasyApi";
import { DataTable, type ColumnDef } from "@/components/common/data-table";
import {
  DateRangePicker,
  type DateRangeValue,
} from "@/components/common/date-range-picker";
import { TableFilterBar } from "@/components/common/table-filter-bar";
import { Button } from "@/components/ui/button";
import { MoneyText } from "@/components/ui/money-text";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import {
  ALL_TRANG_THAI_BANG_THU_LAO,
  TRANG_THAI_BANG_THU_LAO,
  formatKyThang,
  formatNgay,
  formatSignedVND,
} from "@/lib/tai-chinh/data";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { cn, formatVND } from "@/lib/utils";
import { ApiErrorNotice, BangThuLaoBadge, KpiCard } from "./ui";

export type VaiTroXemBang = "ke-toan" | "gia-su";

const BASE: Record<VaiTroXemBang, string> = {
  "ke-toan": "/admin/tai-chinh/thu-lao",
  "gia-su": "/gia-su/thu-lao",
};

const KY_REGEX = /^\d{4}-\d{2}$/;

function rangeFromKy(ky: string): DateRangeValue {
  if (!KY_REGEX.test(ky)) return { preset: "month", from: "", to: "" };
  const [y, m] = ky.split("-").map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  return {
    preset: "custom",
    from: `${ky}-01`,
    to: `${ky}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function ThuLaoDanhSach({ mode }: { mode: VaiTroXemBang }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const homNay = useHomNay();
  const laKeToan = mode === "ke-toan";
  const base = BASE[mode];

  const kyTuUrl = (() => {
    const v = searchParams.get("ky") ?? "";
    return KY_REGEX.test(v) ? v : "";
  })();

  const [dateFilterEnabled, setDateFilterEnabled] = useState(Boolean(kyTuUrl));
  const [dateRange, setDateRange] = useState<DateRangeValue>(() =>
    kyTuUrl ? rangeFromKy(kyTuUrl) : { preset: "month", from: "", to: "" },
  );
  const [trangThai, setTrangThai] = useState<"" | TrangThaiBangThuLao>("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const currentKy = homNay ? homNay.slice(0, 7) : "";
  const ky = useMemo(() => {
    if (!dateFilterEnabled) return "";
    const raw = (dateRange.to || dateRange.from).slice(0, 7);
    if (!raw) return currentKy;
    if (currentKy && raw > currentKy) return currentKy;
    return raw;
  }, [dateFilterEnabled, dateRange.from, dateRange.to, currentKy]);

  const trimmedSearch = search.trim();

  const { data, isPending, isError, error, refetch } = usePayrollsFindAll(
    {
      page,
      pageSize,
      kyThang: ky || undefined,
      trangThai: trangThai || undefined,
      search: laKeToan && trimmedSearch ? trimmedSearch : undefined,
    },
    { query: { placeholderData: keepPreviousData } },
  );

  const tongKy = usePayrollsFindAll(
    {
      page: 1,
      pageSize: 1,
      kyThang: ky || undefined,
      search: trimmedSearch || undefined,
    },
    { query: { enabled: laKeToan, placeholderData: keepPreviousData } },
  );
  const nhapKy = usePayrollsFindAll(
    {
      page: 1,
      pageSize: 1,
      kyThang: ky || undefined,
      search: trimmedSearch || undefined,
      trangThai: TrangThaiBangThuLao.NHAP,
    },
    { query: { enabled: laKeToan, placeholderData: keepPreviousData } },
  );

  const lichSu = usePayrollsFindAll(
    { page: 1, pageSize: 12 },
    { query: { enabled: !laKeToan } },
  );
  const bangMoiNhat = lichSu.data?.items.reduce<PayrollSummaryDto | null>(
    (best, b) => (best === null || b.kyThang > best.kyThang ? b : best),
    null,
  );
  const bangDaNhan = lichSu.data?.items
    .filter(
      (b) =>
        b.trangThai === TrangThaiBangThuLao.DA_CHI_TRA &&
        b.id !== bangMoiNhat?.id,
    )
    .reduce<PayrollSummaryDto | null>(
      (best, b) => (best === null || b.kyThang > best.kyThang ? b : best),
      null,
    );

  const activeFilterCount =
    (trangThai ? 1 : 0) + (dateFilterEnabled ? 1 : 0);
  const coLoc = activeFilterCount > 0 || trimmedSearch !== "";

  const xoaLoc = () => {
    setDateFilterEnabled(false);
    setDateRange({ preset: "month", from: "", to: "" });
    setTrangThai("");
    setSearch("");
    setPage(1);
  };

  const handleDateRangeChange = (next: DateRangeValue) => {
    setDateRange(next);
    setDateFilterEnabled(true);
    setPage(1);
  };

  const columns: ColumnDef<PayrollSummaryDto>[] = useMemo(() => {
    const cols: ColumnDef<PayrollSummaryDto>[] = [
      {
        header: "Mã bảng",
        cell: (b) => (
          <Link
            href={`${base}/${b.id}`}
            className="font-mono text-[13px] font-semibold text-[#116f7c] hover:underline"
          >
            {b.ma}
          </Link>
        ),
      },
    ];
    if (laKeToan) {
      cols.push({
        header: "Gia sư",
        cell: (b) => (
          <div className="flex min-w-0 flex-col">
            <span className="font-semibold text-[#172b4d]">
              {b.giaSu.hoTen}
            </span>
            <span className="font-mono text-xs text-[#52677d]">
              {b.giaSu.ma}
            </span>
          </div>
        ),
      });
    }
    cols.push(
      {
        header: "Kỳ",
        className: "whitespace-nowrap",
        cell: (b) => formatKyThang(b.kyThang),
      },
      {
        header: "Buổi đã dạy",
        headerClassName: "text-right",
        className: "text-right tabular-nums",
        cell: (b) => b.soBuoiDaDay,
      },
      {
        header: "HV nghỉ KP",
        headerClassName: "text-right",
        className: "text-right tabular-nums",
        cell: (b) => b.soBuoiHvNghiKhongPhep,
      },
      {
        header: "Tổng thù lao",
        headerClassName: "text-right",
        className: "text-right",
        cell: (b) => (
          <MoneyText amount={b.tongThuLao} tone="ink" size="table" align="right" />
        ),
      },
      {
        header: "Điều chỉnh",
        headerClassName: "text-right",
        className: "text-right tabular-nums text-[#52677d]",
        cell: (b) => (b.dieuChinh ? formatSignedVND(b.dieuChinh) : "—"),
      },
      {
        header: "Khấu trừ",
        headerClassName: "text-right",
        className: "text-right",
        cell: (b) =>
          b.khauTru ? (
            <MoneyText
              amount={b.khauTru}
              tone="overdue"
              size="table"
              align="right"
            />
          ) : (
            <span className="text-[#52677d]">—</span>
          ),
      },
      {
        header: "Thực nhận",
        headerClassName: "text-right",
        className: "text-right",
        cell: (b) => (
          <MoneyText
            amount={b.thucNhan}
            tone={
              b.trangThai === TrangThaiBangThuLao.DA_CHI_TRA
                ? "paid"
                : "primary"
            }
            size="table"
            align="right"
          />
        ),
      },
      {
        header: "Trạng thái",
        cell: (b) => <BangThuLaoBadge trangThai={b.trangThai} />,
      },
      {
        header: "Ngày chi",
        className: "whitespace-nowrap tabular-nums text-[#52677d]",
        cell: (b) => formatNgay(b.ngayChi),
      },
    );
    return cols;
  }, [base, laKeToan]);

  const renderStatusSelect = (mobile = false) => (
    <label
      className={cn("relative inline-flex items-center", mobile && "w-full")}
    >
      <span className="sr-only">Lọc theo trạng thái</span>
      <select
        aria-label="Lọc theo trạng thái"
        value={trangThai}
        onChange={(e) => {
          setTrangThai(e.target.value as "" | TrangThaiBangThuLao);
          setPage(1);
        }}
        className={cn(
          "h-10 cursor-pointer appearance-none rounded-[8px] border border-[#bac7d6] bg-white pl-3 pr-8 text-sm font-medium text-[#172b4d] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20",
          mobile ? "w-full" : "min-w-[176px]",
        )}
      >
        <option value="">Tất cả trạng thái</option>
        {ALL_TRANG_THAI_BANG_THU_LAO.map((tt) => (
          <option key={tt} value={tt}>
            {TRANG_THAI_BANG_THU_LAO[tt].label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#52677d]"
        aria-hidden="true"
      />
    </label>
  );

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader title={laKeToan ? "Thù lao gia sư" : "Thù lao của tôi"} />

      {!laKeToan && (
        <Notice tone="info" small>
          Bảng ở trạng thái <b>Nháp</b> có thể thay đổi khi kế toán tính lại
          hoặc điều chỉnh. Nếu thấy sai lệch so với các buổi đã dạy, hãy báo kế
          toán trước khi bảng được chốt.
        </Notice>
      )}

      {/* Thanh chọn thời gian chuẩn DateRangePicker */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <DateRangePicker
            value={dateRange}
            onChange={handleDateRangeChange}
          />
          {dateFilterEnabled && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDateFilterEnabled(false);
                setPage(1);
              }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Xem tất cả kỳ
            </Button>
          )}
        </div>
        <p className="text-xs leading-[18px] text-[#52677d]">
          Phạm vi hiển thị:{" "}
          <strong className="font-semibold text-[#172b4d]">
            {ky ? formatKyThang(ky) : "Tất cả kỳ"}
          </strong>
        </p>
      </div>

      {laKeToan ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiCard
            label="Tổng thù lao"
            tone="primary"
            value={tongKy.data ? formatVND(tongKy.data.tongHop.thucNhan) : "—"}
            hint={
              tongKy.data
                ? `${tongKy.data.total} bảng kê · thực nhận sau điều chỉnh`
                : undefined
            }
          />
          <KpiCard
            label="Đã chốt"
            tone="success"
            value={
              tongKy.data && nhapKy.data
                ? formatVND(
                    tongKy.data.tongHop.thucNhan - nhapKy.data.tongHop.thucNhan,
                  )
                : "—"
            }
            hint={
              tongKy.data && nhapKy.data
                ? `${tongKy.data.total - nhapKy.data.total} bảng kê đã chốt hoặc đã chi`
                : undefined
            }
          />
          <KpiCard
            label="Còn nháp"
            tone={nhapKy.data && nhapKy.data.total > 0 ? "pending" : "default"}
            value={nhapKy.data ? formatVND(nhapKy.data.tongHop.thucNhan) : "—"}
            hint={
              nhapKy.data
                ? `${nhapKy.data.total} bảng kê chờ duyệt điều chỉnh`
                : undefined
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiCard
            label="Buổi đủ điều kiện"
            value={bangMoiNhat ? bangMoiNhat.soBuoiDaDay : "—"}
            hint={
              bangMoiNhat
                ? `${formatKyThang(bangMoiNhat.kyThang)} · đã dạy & gia đình xác nhận`
                : undefined
            }
          />
          <KpiCard
            label="Thù lao kỳ này"
            tone="primary"
            value={bangMoiNhat ? formatVND(bangMoiNhat.thucNhan) : "—"}
            hint={
              bangMoiNhat
                ? bangMoiNhat.dieuChinh
                  ? `Điều chỉnh ${formatSignedVND(bangMoiNhat.dieuChinh)}`
                  : "Không có điều chỉnh"
                : undefined
            }
          />
          <KpiCard
            label={
              bangDaNhan
                ? `Đã nhận ${formatKyThang(bangDaNhan.kyThang).toLowerCase()}`
                : "Đã nhận kỳ trước"
            }
            tone="success"
            value={bangDaNhan ? formatVND(bangDaNhan.thucNhan) : "—"}
            hint={
              bangDaNhan?.ngayChi
                ? `Chi ngày ${formatNgay(bangDaNhan.ngayChi)}`
                : undefined
            }
          />
        </div>
      )}

      <TableFilterBar
        searchValue={laKeToan ? search : undefined}
        onSearchChange={
          laKeToan
            ? (next) => {
                setSearch(next);
                setPage(1);
              }
            : undefined
        }
        searchPlaceholder="Tìm mã bảng, mã hoặc tên gia sư..."
        searchAriaLabel="Tìm kiếm bảng thù lao"
        filters={renderStatusSelect(false)}
        mobileFilters={renderStatusSelect(true)}
        mobileDrawerTitle="Lọc bảng thù lao"
        activeFilterCount={activeFilterCount}
        onResetFilters={xoaLoc}
      />

      {isError ? (
        <ApiErrorNotice
          error={error}
          fallback="Không tải được danh sách bảng thù lao."
          onRetry={() => {
            void refetch();
          }}
        />
      ) : (
        <DataTable
          columns={columns}
          data={data?.items ?? []}
          isLoading={isPending}
          keyExtractor={(b) => b.id}
          pageSize={pageSize}
          page={page}
          total={data?.total ?? 0}
          onPageChange={setPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setPage(1);
          }}
          hasActiveFilters={coLoc}
          onResetFilters={xoaLoc}
          unitLabel="bảng"
          onRowClick={(b) => router.push(`${base}/${b.id}`)}
          emptyTitle="Chưa có bảng thù lao"
          emptyDescription={
            laKeToan
              ? "Vào mục Tính học phí để lập bảng nháp cho một kỳ."
              : "Bảng thù lao xuất hiện sau khi kế toán tính học phí và thù lao tháng."
          }
          emptyAction={
            !coLoc && laKeToan
              ? { label: "Tính học phí", href: "/admin/tai-chinh/tinh-hoc-phi" }
              : undefined
          }
          renderMobileCard={(b) => (
            <div className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col">
                  <Link
                    href={`${base}/${b.id}`}
                    className="font-mono text-sm font-semibold text-[#116f7c]"
                  >
                    {b.ma}
                  </Link>
                  {laKeToan && (
                    <span className="truncate text-sm font-semibold text-[#172b4d]">
                      {b.giaSu.hoTen}
                    </span>
                  )}
                  <span className="text-xs text-[#52677d]">
                    {formatKyThang(b.kyThang)} · {b.soBuoiDaDay} buổi đã dạy
                  </span>
                </div>
                <BangThuLaoBadge trangThai={b.trangThai} />
              </div>
              <div className="flex items-center justify-between border-t border-[#eaf0f5] pt-2">
                <span className="text-xs text-[#52677d]">Thực nhận</span>
                <MoneyText
                  amount={b.thucNhan}
                  tone={
                    b.trangThai === TrangThaiBangThuLao.DA_CHI_TRA
                      ? "paid"
                      : "primary"
                  }
                  size="table"
                />
              </div>
            </div>
          )}
        />
      )}
    </div>
  );
}
