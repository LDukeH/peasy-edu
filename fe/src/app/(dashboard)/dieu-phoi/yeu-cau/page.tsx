"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Plus, RotateCcw, Search } from "lucide-react";
import { VaiTro } from "@/api/generated/model";
import { DataTable, type ColumnDef } from "@/components/common/data-table";
import { Badge, RequestStatusBadge, UrgencyBadge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { useAuthSession } from "@/hooks/use-auth-session";
import { cn } from "@/lib/utils";
import {
  formatBudgetPerSession,
  tenDieuPhoiVien,
  tinhNhanKhanCap,
  type TrangThaiYeuCau,
} from "@/lib/yeu-cau/data";
import { useRequestsApiList } from "@/lib/yeu-cau/api";
import {
  demYeuCauTheoTab,
  fmtIsoDate,
  useStoreReady,
  type YeuCauRecord,
} from "@/lib/yeu-cau/store";
import { isMockingEnabled } from "@/mocks/init";

type TabKey = "ALL" | TrangThaiYeuCau;

/** Đầy đủ cả 7 trạng thái TrangThaiYeuCau + Tất cả (ISS-010) */
const STATUS_TABS: Array<{ key: TabKey; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "MOI", label: "Mới" },
  { key: "DA_TU_VAN", label: "Đã tư vấn" },
  { key: "DANG_TIM_GS", label: "Đang tìm gia sư" },
  { key: "DA_DE_XUAT", label: "Đã đề xuất" },
  { key: "DANG_HOC_THU", label: "Đang học thử" },
  { key: "THANH_CONG", label: "Thành công" },
  { key: "HUY", label: "Đã hủy" },
];

const UNASSIGNED_FILTER = "__UNASSIGNED__";
const PAGE_SIZE = 8;

function uniqSorted(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, "vi"),
  );
}

export default function DieuPhoiYeuCauPage() {
  const router = useRouter();
  const ready = useStoreReady();
  const { user } = useAuthSession();
  const isManagerReadOnly = user?.vaiTro === VaiTro.QUAN_LY;

  const [tab, setTab] = useState<TabKey>("ALL");
  const [q, setQ] = useState("");
  const [mon, setMon] = useState("");
  const [khuVuc, setKhuVuc] = useState("");
  const [phuTrach, setPhuTrach] = useState("");
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [page, setPage] = useState(1);
  const { yeuCau: rowsAll, isLoading } = useRequestsApiList({ isStaff: true });

  const kpiStats = useMemo(() => {
    const canTuVan = rowsAll.filter(
      (r) => r.trangThai === "MOI" || r.trangThai === "DA_TU_VAN",
    ).length;
    const dangTimGs = rowsAll.filter((r) => r.trangThai === "DANG_TIM_GS").length;
    const dangDeXuatHocThu = rowsAll.filter(
      (r) => r.trangThai === "DA_DE_XUAT" || r.trangThai === "DANG_HOC_THU",
    ).length;
    const thanhCong = rowsAll.filter((r) => r.trangThai === "THANH_CONG").length;
    return [
      {
        label: "Cần tiếp nhận / tư vấn",
        value: canTuVan,
        targetTab: "MOI" as TabKey,
      },
      {
        label: "Đang tìm gia sư",
        value: dangTimGs,
        targetTab: "DANG_TIM_GS" as TabKey,
      },
      {
        label: "Đã đề xuất / học thử",
        value: dangDeXuatHocThu,
        targetTab: "DA_DE_XUAT" as TabKey,
      },
      {
        label: "Thành công",
        value: thanhCong,
        targetTab: "THANH_CONG" as TabKey,
      },
    ];
  }, [rowsAll]);

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return rowsAll.filter((r) => {
      if (tab !== "ALL" && r.trangThai !== tab) return false;
      if (mon && r.mon !== mon) return false;
      if (khuVuc && r.khuVuc !== khuVuc) return false;
      if (phuTrach === UNASSIGNED_FILTER && r.phuTrach !== "") return false;
      if (phuTrach && phuTrach !== UNASSIGNED_FILTER && r.phuTrach !== phuTrach) {
        return false;
      }
      if (urgentOnly && !tinhNhanKhanCap(r)) return false;
      if (!kw) return true;
      return [r.ma, r.phuHuynh, r.hocVien, r.phuHuynhMa].some((v) =>
        v.toLowerCase().includes(kw),
      );
    });
  }, [rowsAll, tab, q, mon, khuVuc, phuTrach, urgentOnly]);

  const hasActiveFilters =
    tab !== "ALL" || !!q.trim() || !!mon || !!khuVuc || !!phuTrach || urgentOnly;

  const resetFilters = () => {
    setTab("ALL");
    setQ("");
    setMon("");
    setKhuVuc("");
    setPhuTrach("");
    setUrgentOnly(false);
    setPage(1);
  };

  const columns: ColumnDef<YeuCauRecord>[] = useMemo(
    () => [
      {
        header: "Mã yêu cầu",
        cell: (r) => {
          const urgency = tinhNhanKhanCap(r);
          return (
            <div className="flex flex-col items-start gap-1">
              <Link
                href={`/dieu-phoi/yeu-cau/${r.ma}`}
                className="font-semibold tabular-nums text-[#116f7c] hover:underline"
              >
                {r.ma}
              </Link>
              {urgency && <UrgencyBadge label={urgency} />}
            </div>
          );
        },
      },
      {
        header: "Phụ huynh & học viên",
        cell: (r) => (
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold text-[#172b4d]">{r.phuHuynh}</span>
            <span className="text-xs text-[#52677d]">HV: {r.hocVien}</span>
          </div>
        ),
      },
      {
        header: "Môn & lớp",
        cell: (r) => (
          <div className="flex flex-col gap-0.5 whitespace-nowrap">
            <span className="font-medium text-[#172b4d]">{r.mon}</span>
            <span className="text-xs text-[#52677d]">Lớp {r.lop}</span>
          </div>
        ),
      },
      {
        header: "Hình thức & khu vực",
        cell: (r) => {
          const isOnline =
            r.form?.hinhThuc === "ONLINE" || r.hinhThucHoc === "ONLINE";
          return (
            <span className="text-[#33465c]">
              {isOnline ? "Trực tuyến" : `Tại nhà — ${r.khuVuc}`}
            </span>
          );
        },
      },
      {
        header: "Bắt đầu / Ngân sách",
        cell: (r) => (
          <div className="flex flex-col gap-0.5 tabular-nums">
            <span className="text-[#172b4d]">
              {r.ngayMuonBatDauIso ? fmtIsoDate(r.ngayMuonBatDauIso) : "Linh hoạt"}
            </span>
            <span className="text-xs text-[#52677d]">
              {formatBudgetPerSession(r.nganSachMoiBuoi)}
            </span>
          </div>
        ),
      },
      {
        header: "Trạng thái",
        cell: (r) => <RequestStatusBadge status={r.trangThai} />,
      },
      {
        header: "Phụ trách",
        cell: (r) =>
          r.phuTrach ? (
            <span className="text-[#33465c]">{tenDieuPhoiVien(r.phuTrach)}</span>
          ) : (
            <span className="text-xs font-medium text-[#7a440a]">
              Chưa phân công
            </span>
          ),
      },
      {
        header: "Thao tác",
        headerClassName: "text-right",
        className: "text-right whitespace-nowrap",
        cell: (r) => (
          <Link
            href={`/dieu-phoi/yeu-cau/${r.ma}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#116f7c] hover:underline"
          >
            Chi tiết
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ),
      },
    ],
    [],
  );

  const pageSlice = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Yêu cầu tìm gia sư"
        badge={
          <Badge variant="neutral" className="tabular-nums">
            {rowsAll.length} yêu cầu
          </Badge>
        }
        description="Tiếp nhận, tư vấn xác nhận nhu cầu và ghép gia sư theo quy trình điều phối"
        actions={
          !isManagerReadOnly ? (
            <Link
              href="/dieu-phoi/yeu-cau/tao"
              className={buttonClasses("default")}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tạo yêu cầu
            </Link>
          ) : undefined
        }
      />

      {/* Chỉ số thực tế tính trực tiếp từ danh sách */}
      <section
        aria-label="Tổng quan trạng thái yêu cầu"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        {kpiStats.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => {
              setTab(k.targetTab);
              setPage(1);
            }}
            className="flex flex-col items-start gap-1 rounded-[12px] border border-[#dce4eb] bg-white p-4 sm:p-5 text-left transition-colors hover:border-[#116f7c]/50 hover:bg-[#f8fbfc] cursor-pointer"
          >
            <span className="text-xs font-medium text-[#52677d]">{k.label}</span>
            <span className="text-2xl font-semibold tabular-nums leading-8 text-[#172b4d]">
              {k.value}
            </span>
          </button>
        ))}
      </section>

      {/* Đầy đủ 8 tab lọc theo trạng thái */}
      <div
        role="tablist"
        aria-label="Lọc theo trạng thái yêu cầu"
        className="flex items-center gap-1 overflow-x-auto border-b border-[#dce4eb] pb-px"
      >
        {STATUS_TABS.map((t) => {
          const active = tab === t.key;
          const count = isMockingEnabled
            ? demYeuCauTheoTab(rowsAll, t.key)
            : t.key === "ALL"
              ? rowsAll.length
              : rowsAll.filter((r) => r.trangThai === t.key).length;
          return (
            <button
              key={t.key}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => {
                setTab(t.key);
                setPage(1);
              }}
              className={cn(
                "flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-[13px] transition-colors cursor-pointer whitespace-nowrap",
                active
                  ? "border-[#116f7c] font-semibold text-[#116f7c]"
                  : "border-transparent font-medium text-[#52677d] hover:text-[#172b4d]",
              )}
            >
              <span>{t.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[11px] tabular-nums",
                  active
                    ? "bg-[#ddf2f4] text-[#116f7c]"
                    : "bg-[#eaf0f5] text-[#52677d]",
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Thanh tìm kiếm & lọc */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-[12px] border border-[#dce4eb] bg-white p-3">
        <div className="relative flex min-w-[220px] flex-1 items-center">
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-[#52677d]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm mã YC, tên phụ huynh hoặc học viên"
            aria-label="Tìm kiếm yêu cầu"
            className="h-9 w-full rounded-[8px] border border-[#bac7d6] bg-white pl-9 pr-3 text-[13px] text-[#172b4d] placeholder:text-[#8594a8] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20"
          />
        </div>

        <select
          aria-label="Lọc theo môn học"
          value={mon}
          onChange={(e) => {
            setMon(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-[13px] text-[#33465c] focus:border-[#116f7c] focus:outline-none"
        >
          <option value="">Tất cả môn học</option>
          {uniqSorted(rowsAll.map((r) => r.mon)).map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          aria-label="Lọc theo khu vực"
          value={khuVuc}
          onChange={(e) => {
            setKhuVuc(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-[13px] text-[#33465c] focus:border-[#116f7c] focus:outline-none"
        >
          <option value="">Tất cả khu vực</option>
          {uniqSorted(rowsAll.map((r) => r.khuVuc)).map((kv) => (
            <option key={kv} value={kv}>
              {kv}
            </option>
          ))}
        </select>

        <select
          aria-label="Lọc theo điều phối viên phụ trách"
          value={phuTrach}
          onChange={(e) => {
            setPhuTrach(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-[13px] text-[#33465c] focus:border-[#116f7c] focus:outline-none"
        >
          <option value="">Mọi người phụ trách</option>
          <option value={UNASSIGNED_FILTER}>Chưa phân công</option>
          {uniqSorted(rowsAll.map((r) => r.phuTrach)).map((pt) => (
            <option key={pt} value={pt}>
              {tenDieuPhoiVien(pt)}
            </option>
          ))}
        </select>

        <button
          type="button"
          aria-pressed={urgentOnly}
          onClick={() => {
            setUrgentOnly((v) => !v);
            setPage(1);
          }}
          className={cn(
            "h-9 rounded-[8px] px-3 text-xs font-semibold transition-colors cursor-pointer",
            urgentOnly
              ? "bg-[#fff7de] border border-[#b2730d] text-[#7a440a]"
              : "border border-[#bac7d6] bg-white text-[#33465c] hover:bg-[#f5f8fa]",
          )}
        >
          Cần xử lý gấp
        </button>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Đặt lại
          </Button>
        )}
      </div>

      {/* Bảng tương tác chuẩn — click toàn dòng, phân trang chỉ hiện khi > 8 bản ghi, KHÔNG có thanh cuộn giả */}
      <DataTable
        columns={columns}
        data={pageSlice}
        isLoading={isMockingEnabled ? !ready : isLoading}
        pageSize={PAGE_SIZE}
        page={page}
        total={filtered.length}
        onPageChange={setPage}
        unitLabel="yêu cầu"
        keyExtractor={(r) => r.ma}
        onRowClick={(r) => router.push(`/dieu-phoi/yeu-cau/${r.ma}`)}
        emptyTitle={
          hasActiveFilters
            ? "Không có yêu cầu nào khớp bộ lọc"
            : "Chưa có yêu cầu tìm gia sư nào"
        }
        emptyDescription={
          hasActiveFilters
            ? "Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc trạng thái"
            : "Tạo yêu cầu mới khi phụ huynh liên hệ trung tâm"
        }
        emptyAction={
          hasActiveFilters
            ? { label: "Đặt lại bộ lọc", onClick: resetFilters }
            : !isManagerReadOnly
              ? { label: "Tạo yêu cầu", href: "/dieu-phoi/yeu-cau/tao" }
              : undefined
        }
        renderMobileCard={(r) => {
          const urgency = tinhNhanKhanCap(r);
          const isOnline =
            r.form?.hinhThuc === "ONLINE" || r.hinhThucHoc === "ONLINE";
          return (
            <Link
              href={`/dieu-phoi/yeu-cau/${r.ma}`}
              className="flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold tabular-nums text-[#116f7c]">
                    {r.ma}
                  </span>
                  {urgency && <UrgencyBadge label={urgency} />}
                </div>
                <RequestStatusBadge status={r.trangThai} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#172b4d]">
                  {r.mon} — Lớp {r.lop} ({r.hocVien})
                </p>
                <p className="text-xs text-[#52677d]">
                  PH: {r.phuHuynh} — {isOnline ? "Trực tuyến" : r.khuVuc}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs text-[#52677d]">
                <span>Phụ trách: {tenDieuPhoiVien(r.phuTrach)}</span>
                <span className="font-semibold text-[#116f7c]">Chi tiết</span>
              </div>
            </Link>
          );
        }}
      />
    </div>
  );
}
