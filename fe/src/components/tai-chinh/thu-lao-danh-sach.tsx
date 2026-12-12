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
import { useMemo, useState, type FormEvent } from "react";
import { RotateCcw, Search } from "lucide-react";
import {
  TrangThaiBangThuLao,
  type PayrollSummaryDto,
} from "@/api/generated/model";
import { usePayrollsFindAll } from "@/api/generated/peasyApi";
import { DataTable, type ColumnDef } from "@/components/common/data-table";
import { Button } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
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
import { formatVND } from "@/lib/utils";
import { ApiErrorNotice, BangThuLaoBadge, KpiCard, KyThangSelect } from "./ui";

export type VaiTroXemBang = "ke-toan" | "gia-su";

const BASE: Record<VaiTroXemBang, string> = {
  "ke-toan": "/admin/tai-chinh/thu-lao",
  "gia-su": "/gia-su/thu-lao",
};

const PAGE_SIZE = 20;
const KY_REGEX = /^\d{4}-\d{2}$/;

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

  const [kyChon, setKyChon] = useState<string | null>(null);
  const [trangThai, setTrangThai] = useState<"" | TrangThaiBangThuLao>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const ky = kyChon ?? kyTuUrl;

  const { data, isPending, isError, error } = usePayrollsFindAll(
    {
      page,
      pageSize: PAGE_SIZE,
      kyThang: ky || undefined,
      trangThai: trangThai || undefined,
      search: laKeToan && search ? search : undefined,
    },
    { query: { placeholderData: keepPreviousData } },
  );

  // KPI kế toán (Figma): tổng / đã chốt / còn nháp — không co lại theo bộ lọc trạng thái.
  const tongKy = usePayrollsFindAll(
    {
      page: 1,
      pageSize: 1,
      kyThang: ky || undefined,
      search: search || undefined,
    },
    { query: { enabled: laKeToan, placeholderData: keepPreviousData } },
  );
  const nhapKy = usePayrollsFindAll(
    {
      page: 1,
      pageSize: 1,
      kyThang: ky || undefined,
      search: search || undefined,
      trangThai: TrangThaiBangThuLao.NHAP,
    },
    { query: { enabled: laKeToan, placeholderData: keepPreviousData } },
  );
  // KPI gia sư (Figma): kỳ mới nhất + khoản đã nhận kỳ trước, không phụ thuộc bộ lọc.
  const lichSu = usePayrollsFindAll(
    { page: 1, pageSize: 12 },
    { query: { enabled: !laKeToan } },
  );
  const bangMoiNhat = lichSu.data?.items.reduce<PayrollSummaryDto | null>(
    (best, b) => (best === null || b.kyThang > best.kyThang ? b : best),
    null,
  );
  const bangDaNhan = lichSu.data?.items
    .filter((b) => b.trangThai === TrangThaiBangThuLao.DA_CHI_TRA && b.id !== bangMoiNhat?.id)
    .reduce<PayrollSummaryDto | null>(
      (best, b) => (best === null || b.kyThang > best.kyThang ? b : best),
      null,
    );

  const coLoc = ky !== "" || trangThai !== "" || search !== "";

  const xoaLoc = () => {
    setKyChon("");
    setTrangThai("");
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  const timKiem = (e: FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const columns: ColumnDef<PayrollSummaryDto>[] = useMemo(() => {
    const cols: ColumnDef<PayrollSummaryDto>[] = [
      {
        header: "Mã bảng",
        cell: (b) => (
          <Link
            href={`${base}/${b.id}`}
            className="font-semibold tabular-nums text-[#116f7c] hover:underline"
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
            <span className="font-semibold text-[#172b4d]">{b.giaSu.hoTen}</span>
            <span className="text-xs tabular-nums text-[#52677d]">{b.giaSu.ma}</span>
          </div>
        ),
      });
    }
    cols.push(
      { header: "Kỳ", className: "whitespace-nowrap", cell: (b) => formatKyThang(b.kyThang) },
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
        className: "text-right tabular-nums",
        cell: (b) => formatVND(b.tongThuLao),
      },
      {
        header: "Điều chỉnh",
        headerClassName: "text-right",
        className: "text-right tabular-nums",
        cell: (b) => (b.dieuChinh ? formatSignedVND(b.dieuChinh) : "—"),
      },
      {
        header: "Khấu trừ",
        headerClassName: "text-right",
        className: "text-right tabular-nums",
        cell: (b) => (b.khauTru ? formatVND(b.khauTru) : "—"),
      },
      {
        header: "Thực nhận",
        headerClassName: "text-right",
        className: "text-right font-semibold tabular-nums",
        cell: (b) => formatVND(b.thucNhan),
      },
      { header: "Trạng thái", cell: (b) => <BangThuLaoBadge trangThai={b.trangThai} /> },
      {
        header: "Ngày chi",
        className: "whitespace-nowrap tabular-nums",
        cell: (b) => formatNgay(b.ngayChi),
      },
    );
    return cols;
  }, [base, laKeToan]);

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title={laKeToan ? "Thù lao gia sư" : "Thù lao của tôi"}
        description={
          laKeToan
            ? "Rà soát bảng thù lao từng gia sư theo kỳ, điều chỉnh, chốt và ghi nhận chi trả"
            : "Bảng kê thù lao theo tháng — gồm cả bảng nháp để bạn đối chiếu trước khi chốt"
        }
      />

      {!laKeToan && (
        <Notice tone="info" small>
          Bảng ở trạng thái <b>Nháp</b> có thể thay đổi khi kế toán tính lại hoặc điều chỉnh. Nếu thấy
          sai lệch so với các buổi đã dạy, hãy báo kế toán trước khi bảng được chốt.
        </Notice>
      )}

      {laKeToan ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <KpiCard
            label="Tổng thù lao"
            value={tongKy.data ? formatVND(tongKy.data.tongHop.thucNhan) : "—"}
            hint={tongKy.data ? `${tongKy.data.total} bảng kê · thực nhận sau điều chỉnh` : undefined}
          />
          <KpiCard
            label="Đã chốt"
            tone="success"
            value={
              tongKy.data && nhapKy.data
                ? formatVND(tongKy.data.tongHop.thucNhan - nhapKy.data.tongHop.thucNhan)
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
            tone={nhapKy.data && nhapKy.data.total > 0 ? "danger" : "default"}
            value={nhapKy.data ? formatVND(nhapKy.data.tongHop.thucNhan) : "—"}
            hint={nhapKy.data ? `${nhapKy.data.total} bảng kê chờ phản hồi/duyệt điều chỉnh` : undefined}
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <KpiCard
            label="Buổi đủ điều kiện"
            value={bangMoiNhat ? bangMoiNhat.soBuoiDaDay : "—"}
            hint={bangMoiNhat ? `${formatKyThang(bangMoiNhat.kyThang)} · đã dạy & gia đình xác nhận` : undefined}
          />
          <KpiCard
            label="Thù lao kỳ này"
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
            label={bangDaNhan ? `Đã nhận ${formatKyThang(bangDaNhan.kyThang).toLowerCase()}` : "Đã nhận kỳ trước"}
            tone="success"
            value={bangDaNhan ? formatVND(bangDaNhan.thucNhan) : "—"}
            hint={bangDaNhan?.ngayChi ? `Chi ngày ${formatNgay(bangDaNhan.ngayChi)}` : undefined}
          />
        </div>
      )}

      <form
        onSubmit={timKiem}
        className={
          laKeToan
            ? "grid gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1fr_200px_220px_auto] lg:items-end"
            : "grid gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4 sm:grid-cols-2 lg:grid-cols-[200px_220px_auto] lg:items-end"
        }
      >
        {laKeToan && (
          <Field
            variant="dialog"
            label="Tìm kiếm"
            placeholder="Mã bảng, mã hoặc tên gia sư"
            maxLength={100}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        )}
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
            setTrangThai(e.target.value as "" | TrangThaiBangThuLao);
            setPage(1);
          }}
        >
          <option value="">Tất cả trạng thái</option>
          {ALL_TRANG_THAI_BANG_THU_LAO.map((tt) => (
            <option key={tt} value={tt}>
              {TRANG_THAI_BANG_THU_LAO[tt].label}
            </option>
          ))}
        </SelectField>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
          {laKeToan && (
            <Button type="submit">
              <Search className="h-4 w-4" aria-hidden="true" />
              Tìm
            </Button>
          )}
          {coLoc && (
            <Button variant="secondary" onClick={xoaLoc}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Xóa lọc
            </Button>
          )}
        </div>
      </form>

      {isError ? (
        <ApiErrorNotice error={error} fallback="Không tải được danh sách bảng thù lao." />
      ) : (
        <DataTable
          columns={columns}
          data={data?.items ?? []}
          isLoading={isPending}
          keyExtractor={(b) => b.id}
          pageSize={PAGE_SIZE}
          page={page}
          total={data?.total ?? 0}
          onPageChange={setPage}
          unitLabel="bảng"
          onRowClick={(b) => router.push(`${base}/${b.id}`)}
          emptyTitle={coLoc ? "Không có bảng khớp bộ lọc" : "Chưa có bảng thù lao"}
          emptyDescription={
            coLoc
              ? "Thử đổi kỳ hoặc trạng thái."
              : laKeToan
                ? "Vào mục Học phí & thanh toán → Tính học phí để lập bảng nháp cho một kỳ."
                : "Bảng thù lao xuất hiện sau khi kế toán tính học phí & thù lao tháng."
          }
          emptyAction={
            coLoc
              ? { label: "Xóa bộ lọc", onClick: xoaLoc }
              : laKeToan
                ? { label: "Tính học phí", href: "/admin/tai-chinh/tinh-hoc-phi" }
                : undefined
          }
          renderMobileCard={(b) => (
            <div className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col">
                  <Link href={`${base}/${b.id}`} className="text-sm font-semibold tabular-nums text-[#116f7c]">
                    {b.ma}
                  </Link>
                  {laKeToan && (
                    <span className="truncate text-sm font-semibold text-[#172b4d]">{b.giaSu.hoTen}</span>
                  )}
                  <span className="text-xs text-[#52677d]">
                    {formatKyThang(b.kyThang)} · {b.soBuoiDaDay} buổi đã dạy
                  </span>
                </div>
                <BangThuLaoBadge trangThai={b.trangThai} />
              </div>
              <p className="text-sm tabular-nums text-[#172b4d]">
                Thực nhận <b>{formatVND(b.thucNhan)}</b>
              </p>
            </div>
          )}
        />
      )}
    </div>
  );
}
