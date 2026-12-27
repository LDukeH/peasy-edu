"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, ChevronDown, Plus, RotateCcw, User } from "lucide-react";
import { DataTable, type ColumnDef } from "@/components/common/data-table";
import {
  TableFilterBar,
  type TableFilterTab,
} from "@/components/common/table-filter-bar";
import { StatusBadge, type StatusTone } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { MoneyText } from "@/components/ui/money-text";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { cn, formatKhoiLop } from "@/lib/utils";
import {
  TRANG_THAI_LOP_LABEL,
  demLopTheoTab,
  khopLopTab,
  laLopSapKhaiGiang,
  lichNgan,
  ngayNgan,
  ngayVN,
  type LopTab,
  type TrangThaiLop,
} from "@/lib/lop/data";
import { useLopApiList, type LopApiRecord } from "@/lib/lop/api";
import { resetLopData } from "@/lib/lop/store";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { resetMockData } from "@/lib/yeu-cau/store";
import { isMockingEnabled } from "@/mocks/init";

const TABS: Array<{ key: LopTab; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "DANG_HOC", label: "Đang học" },
  { key: "SAP_KHAI_GIANG", label: "Sắp khai giảng" },
  { key: "HOC_THU", label: "Học thử" },
  { key: "TAM_DUNG", label: "Tạm dừng" },
  { key: "KET_THUC", label: "Đã kết thúc / hủy" },
];

const uniq = (values: string[]) =>
  Array.from(new Set(values.filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, "vi"),
  );

function lopStatusBadgeProps(
  lop: Pick<LopApiRecord, "trangThai" | "ngayBatDau">,
  homNay: string,
): { tone: StatusTone; label: string } {
  if (laLopSapKhaiGiang(lop, homNay)) {
    return { tone: "info", label: "Sắp khai giảng" };
  }
  switch (lop.trangThai) {
    case "DANG_HOC":
      return { tone: "success", label: TRANG_THAI_LOP_LABEL.DANG_HOC };
    case "HOC_THU":
      return { tone: "trial", label: TRANG_THAI_LOP_LABEL.HOC_THU };
    case "TAM_DUNG":
      return { tone: "warning", label: TRANG_THAI_LOP_LABEL.TAM_DUNG };
    case "KET_THUC":
      return { tone: "neutral", label: TRANG_THAI_LOP_LABEL.KET_THUC };
    case "HUY":
      return { tone: "danger", label: TRANG_THAI_LOP_LABEL.HUY };
  }
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
  fullWidth = false,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (v: string) => void;
  fullWidth?: boolean;
}) {
  return (
    <label
      className={cn(
        "relative inline-flex items-center",
        fullWidth && "w-full",
      )}
    >
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className={cn(
          "h-10 cursor-pointer appearance-none rounded-[8px] border border-[#bac7d6] bg-white pl-3 pr-8 text-sm font-medium text-[#172b4d] transition-colors hover:border-[#116f7c]/60 focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20",
          fullWidth ? "w-full" : "min-w-[148px]",
        )}
      >
        <option value="">{label}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#52677d]"
        aria-hidden="true"
      />
    </label>
  );
}

/** Điều phối · Quản lý lớp học (6 tab vòng đời theo OQ-4A). */
export function DanhSachLop() {
  const router = useRouter();
  const homNay = useHomNay();
  const { lop: all, isLoading, error } = useLopApiList();

  const [tab, setTab] = useState<LopTab>("ALL");
  const [q, setQ] = useState("");
  const [mon, setMon] = useState("");
  const [giaSu, setGiaSu] = useState("");
  const [trangThai, setTrangThai] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const sorted = useMemo(
    () => [...all].sort((a, b) => b.ma.localeCompare(a.ma)),
    [all],
  );

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return sorted.filter((l) => {
      if (!khopLopTab(l, tab, homNay)) return false;
      if (mon && l.mon !== mon) return false;
      if (giaSu && l.giaSuTen !== giaSu) return false;
      if (trangThai && l.trangThai !== trangThai) return false;
      if (!kw) return true;
      return [l.ma, l.hocVienTen, l.giaSuTen, l.mon].some((v) =>
        v.toLowerCase().includes(kw),
      );
    });
  }, [sorted, tab, homNay, q, mon, giaSu, trangThai]);

  const pagedData = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const countTab = (t: LopTab) => {
    if (isMockingEnabled) return demLopTheoTab(all, t, homNay);
    return all.filter((l) => khopLopTab(l, t, homNay)).length;
  };

  const tabItems: TableFilterTab[] = TABS.map((t) => ({
    value: t.key,
    label: t.label,
    count: countTab(t.key),
  }));

  const activeFilterCount =
    (mon ? 1 : 0) + (giaSu ? 1 : 0) + (trangThai ? 1 : 0);
  const hasAnyFilter =
    activeFilterCount > 0 || q.trim().length > 0 || tab !== "ALL";

  const handleResetFilters = () => {
    setMon("");
    setGiaSu("");
    setTrangThai("");
    setQ("");
    setTab("ALL");
    setPage(1);
  };

  const monOptions = useMemo(
    () => uniq(all.map((l) => l.mon)).map((v) => ({ value: v, label: v })),
    [all],
  );
  const giaSuOptions = useMemo(
    () => uniq(all.map((l) => l.giaSuTen)).map((v) => ({ value: v, label: v })),
    [all],
  );
  const trangThaiOptions = useMemo(
    () =>
      (Object.keys(TRANG_THAI_LOP_LABEL) as TrangThaiLop[]).map((k) => ({
        value: k,
        label: TRANG_THAI_LOP_LABEL[k],
      })),
    [],
  );

  const moiNhat = sorted.find((l) => l.nguonYeuCau);

  const kpi = [
    {
      label: "Đang học",
      value: countTab("DANG_HOC"),
      note: "Đang diễn ra theo lịch",
      accent: true,
    },
    {
      label: "Sắp khai giảng",
      value: countTab("SAP_KHAI_GIANG"),
      note: "Chờ ngày học đầu tiên",
      accent: false,
    },
    {
      label: "Học thử",
      value: countTab("HOC_THU"),
      note: "Chờ kết quả đánh giá",
      accent: false,
    },
    {
      label: "Tạm dừng / Kết thúc",
      value: countTab("TAM_DUNG") + countTab("KET_THUC"),
      note: `${countTab("TAM_DUNG")} tạm dừng · ${countTab("KET_THUC")} kết thúc/hủy`,
      accent: false,
    },
  ];

  const columns: ColumnDef<LopApiRecord>[] = [
    {
      header: "Lớp / Học viên",
      cell: (l) => (
        <div className="flex flex-col">
          <Link
            href={`/dieu-phoi/lop/${l.ma}`}
            className="font-semibold text-[#172b4d] hover:text-[#116f7c] hover:underline"
          >
            <span className="font-mono text-[13px] font-semibold text-[#116f7c]">
              {l.ma}
            </span>
            <span className="mx-1.5 text-[#8594a8]">·</span>
            <span>{l.hocVienTen}</span>
          </Link>
          {l.phuHuynhTen && (
            <span className="text-xs font-normal text-[#52677d]">
              PH: {l.phuHuynhTen}
            </span>
          )}
        </div>
      ),
    },
    {
      header: "Môn học",
      cell: (l) => (
        <span className="whitespace-nowrap text-[#33465c]">
          {l.mon}
          {l.khoi ? ` · ${formatKhoiLop(l.khoi)}` : ""}
        </span>
      ),
    },
    {
      header: "Gia sư",
      cell: (l) => (
        <div className="flex flex-col">
          <span className="whitespace-nowrap font-medium text-[#172b4d]">
            {l.giaSuTen || "Chưa gán"}
          </span>
          {l.giaSuMa && (
            <span className="font-mono text-xs font-normal text-[#52677d]">
              {l.giaSuMa}
            </span>
          )}
        </div>
      ),
    },
    {
      header: "Lịch định kỳ",
      cell: (l) => {
        const lichText =
          lichNgan(l.lich) ||
          (l.trangThai !== "HOC_THU" && l.soBuoiMoiTuan
            ? `${l.soBuoiMoiTuan} buổi/tuần · ${l.thoiLuongPhut} phút`
            : "Chưa thiết lập");
        return (
          <div className="flex flex-col">
            <span className="whitespace-nowrap text-[#33465c]">
              {lichText}
            </span>
            {laLopSapKhaiGiang(l, homNay) && l.ngayBatDau && (
              <span className="text-xs font-normal text-[#155e75]">
                Khai giảng {ngayVN(l.ngayBatDau)}
              </span>
            )}
          </div>
        );
      },
    },
    {
      header: "Học phí / buổi",
      headerClassName: "text-right",
      className: "text-right",
      cell: (l) => (
        <MoneyText amount={l.hocPhiBuoi} tone="ink" size="table" align="right" />
      ),
    },
    {
      header: "Trạng thái",
      cell: (l) => {
        const badge = lopStatusBadgeProps(l, homNay);
        return <StatusBadge tone={badge.tone} label={badge.label} />;
      },
    },
  ];

  const filterSelects = (mobile = false) => (
    <>
      <FilterSelect
        label="Môn học"
        value={mon}
        options={monOptions}
        onChange={(v) => {
          setMon(v);
          setPage(1);
        }}
        fullWidth={mobile}
      />
      <FilterSelect
        label="Gia sư"
        value={giaSu}
        options={giaSuOptions}
        onChange={(v) => {
          setGiaSu(v);
          setPage(1);
        }}
        fullWidth={mobile}
      />
      <FilterSelect
        label="Trạng thái"
        value={trangThai}
        options={trangThaiOptions}
        onChange={(v) => {
          setTrangThai(v);
          setPage(1);
        }}
        fullWidth={mobile}
      />
    </>
  );

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Quản lý lớp học"
        actions={
          <>
            {isMockingEnabled && (
              <Button
                variant="ghost"
                size="sm"
                title="Đặt lại dữ liệu mẫu ban đầu"
                onClick={() => {
                  resetLopData();
                  resetMockData();
                  setPage(1);
                }}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Đặt lại mẫu
              </Button>
            )}
            <Link
              href="/dieu-phoi/lop/tao"
              className={buttonClasses("default")}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tạo lớp
            </Link>
          </>
        }
      />

      <section
        aria-label="Chỉ số lớp học"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        {kpi.map((k) => (
          <div
            key={k.label}
            className="flex flex-col gap-1 rounded-[12px] border border-[#dce4eb] bg-white p-5"
          >
            <p className="text-[13px] font-medium text-[#52677d]">{k.label}</p>
            <p className="font-display text-2xl font-bold leading-8 tracking-tight tabular-nums text-[#172b4d]">
              {k.value.toLocaleString("vi-VN")}
            </p>
            <p
              className={cn(
                "text-xs",
                k.accent ? "font-medium text-[#116f7c]" : "text-[#52677d]",
              )}
            >
              {k.note}
            </p>
          </div>
        ))}
      </section>

      <TableFilterBar
        tabs={tabItems}
        activeTab={tab}
        onTabChange={(next) => {
          setTab(next as LopTab);
          setPage(1);
        }}
        searchValue={q}
        onSearchChange={(next) => {
          setQ(next);
          setPage(1);
        }}
        searchPlaceholder="Tìm mã lớp, học viên hoặc gia sư..."
        searchAriaLabel="Tìm lớp học"
        filters={filterSelects(false)}
        mobileFilters={filterSelects(true)}
        mobileDrawerTitle="Lọc danh sách lớp học"
        activeFilterCount={activeFilterCount}
        onResetFilters={handleResetFilters}
      />

      <DataTable
        columns={columns}
        data={pagedData}
        isLoading={isLoading}
        error={error instanceof Error ? error : error ? String(error) : null}
        keyExtractor={(l) => l.ma}
        page={page}
        pageSize={pageSize}
        total={filtered.length}
        onPageChange={setPage}
        onPageSizeChange={(next) => {
          setPageSize(next);
          setPage(1);
        }}
        onRowClick={(l) => router.push(`/dieu-phoi/lop/${l.ma}`)}
        hasActiveFilters={hasAnyFilter}
        onResetFilters={handleResetFilters}
        emptyTitle="Chưa có lớp học nào"
        unitLabel="lớp học"
        renderMobileCard={(l) => {
          const badge = lopStatusBadgeProps(l, homNay);
          return (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    href={`/dieu-phoi/lop/${l.ma}`}
                    className="font-semibold text-[#172b4d] hover:text-[#116f7c]"
                  >
                    <span className="font-mono text-xs font-semibold text-[#116f7c]">
                      {l.ma}
                    </span>
                    <span className="mx-1.5 text-[#8594a8]">·</span>
                    <span>{l.hocVienTen}</span>
                  </Link>
                  <p className="mt-0.5 text-xs text-[#52677d]">
                    {l.mon}
                    {l.khoi ? ` · ${formatKhoiLop(l.khoi)}` : ""}
                  </p>
                </div>
                <StatusBadge tone={badge.tone} label={badge.label} />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#33465c]">
                <span className="inline-flex items-center gap-1.5">
                  <User
                    className="h-3.5 w-3.5 text-[#52677d]"
                    aria-hidden="true"
                  />
                  {l.giaSuTen || "Chưa gán"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar
                    className="h-3.5 w-3.5 text-[#52677d]"
                    aria-hidden="true"
                  />
                  {lichNgan(l.lich) || "Chưa có lịch"}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-[#eaf0f5] pt-2">
                <span className="text-xs text-[#52677d]">Học phí / buổi</span>
                <MoneyText amount={l.hocPhiBuoi} tone="ink" size="table" />
              </div>
            </div>
          );
        }}
      />

      {moiNhat && (
        <Notice
          tone="success"
          small
          title={`Lớp ${moiNhat.ma} sẵn sàng bắt đầu ngày ${ngayNgan(moiNhat.ngayBatDau)}`}
        >
          Được tạo từ {moiNhat.nguonYeuCau} sau buổi học thử{" "}
          {moiNhat.nguonHocThu}. Lịch định kỳ đã được gia đình và gia sư xác
          nhận.
        </Notice>
      )}
    </div>
  );
}
