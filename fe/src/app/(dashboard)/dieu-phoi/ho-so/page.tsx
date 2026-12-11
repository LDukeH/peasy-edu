"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Plus, RotateCcw, Search } from "lucide-react";
import { VaiTro } from "@/api/generated/model";
import { DataTable, type ColumnDef } from "@/components/common/data-table";
import { TaoHoSoModal } from "@/components/ho-so/tao-ho-so-modal";
import { Badge, ProfileStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { useAuthSession } from "@/hooks/use-auth-session";
import { cn } from "@/lib/utils";
import {
  TRANG_THAI_HO_SO_LABEL,
  normalizePhone,
  type TrangThaiHoSo,
} from "@/lib/yeu-cau/data";
import { useHoSoApiList } from "@/lib/yeu-cau/api";
import {
  demHoSoTheoTab,
  useStoreReady,
  type HoSoRecord,
} from "@/lib/yeu-cau/store";
import { isMockingEnabled } from "@/mocks/init";

type Tab = "ALL" | TrangThaiHoSo;
type Sort = "NEWEST" | "NAME" | "CODE" | "STATUS";

const TABS: Array<{ key: Tab; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "DANG_HOC", label: "Đang học" },
  { key: "TIEM_NANG", label: "Tiềm năng" },
  { key: "TAM_NGHI", label: "Tạm nghỉ" },
  { key: "DA_NGHI", label: "Đã nghỉ" },
];

const SORT_LABEL: Record<Sort, string> = {
  NEWEST: "Sắp xếp: Mới nhất",
  NAME: "Sắp xếp: Họ tên A–Z",
  CODE: "Sắp xếp: Mã PH",
  STATUS: "Sắp xếp: Trạng thái",
};

const PAGE_SIZE = 8;

export default function HoSoPhuHuynhPage() {
  const router = useRouter();
  const ready = useStoreReady();
  const { user } = useAuthSession();
  const isManagerReadOnly = user?.vaiTro === VaiTro.QUAN_LY;

  const [tab, setTab] = useState<Tab>("ALL");
  const [keyword, setKeyword] = useState("");
  const [sort, setSort] = useState<Sort>("NEWEST");
  const [page, setPage] = useState(1);
  const [taoMo, setTaoMo] = useState(false);

  const { hoSo, isLoading } = useHoSoApiList();
  const tongTab = (k: Tab) =>
    isMockingEnabled
      ? demHoSoTheoTab(hoSo, k)
      : k === "ALL"
        ? hoSo.length
        : hoSo.filter((r) => r.trangThai === k).length;

  const rows = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    const kwDigits = normalizePhone(kw);
    const list = hoSo.filter((r) => {
      if (tab !== "ALL" && r.trangThai !== tab) return false;
      if (!kw) return true;
      // ISS-037: Hỗ trợ tìm theo cả mã PHxxxxx VÀ mã học viên HVxxxxx
      return (
        r.ma.toLowerCase().includes(kw) ||
        r.hocVien.ma.toLowerCase().includes(kw) ||
        r.hoTen.toLowerCase().includes(kw) ||
        r.hocVienTen.toLowerCase().includes(kw) ||
        r.hocVien.ten.toLowerCase().includes(kw) ||
        (kwDigits.length > 0 &&
          normalizePhone(r.soDienThoai).includes(kwDigits))
      );
    });
    if (sort === "NAME") list.sort((a, b) => a.hoTen.localeCompare(b.hoTen, "vi"));
    if (sort === "CODE") list.sort((a, b) => a.ma.localeCompare(b.ma));
    if (sort === "STATUS") {
      list.sort((a, b) =>
        TRANG_THAI_HO_SO_LABEL[a.trangThai].localeCompare(
          TRANG_THAI_HO_SO_LABEL[b.trangThai],
          "vi",
        ),
      );
    }
    return list;
  }, [hoSo, tab, keyword, sort]);

  const hasFilters = tab !== "ALL" || !!keyword.trim();

  const columns: ColumnDef<HoSoRecord>[] = useMemo(
    () => [
      {
        header: "Mã hồ sơ",
        cell: (r) => (
          <Link
            href={`/dieu-phoi/ho-so/${r.ma}`}
            className="font-semibold tabular-nums text-[#116f7c] hover:underline"
          >
            {r.ma}
          </Link>
        ),
      },
      {
        header: "Phụ huynh & học viên",
        cell: (r) => (
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold text-[#172b4d]">{r.hoTen}</span>
            <span className="text-xs text-[#52677d]">
              HV: {r.hocVien.ten} ({r.hocVien.ma})
            </span>
          </div>
        ),
      },
      {
        header: "Số điện thoại",
        className: "tabular-nums text-[#33465c] whitespace-nowrap",
        cell: (r) => r.soDienThoai,
      },
      {
        header: "Khối / lớp",
        cell: (r) => (
          <span className="text-[#33465c]">{r.hocVien.lop}</span>
        ),
      },
      {
        header: "Số lớp",
        className: "tabular-nums text-[#33465c]",
        cell: (r) => r.soLop,
      },
      {
        header: "Kênh biết đến",
        cell: (r) => <span className="text-[#33465c]">{r.kenh}</span>,
      },
      {
        header: "Trạng thái",
        cell: (r) => <ProfileStatusBadge status={r.trangThai} />,
      },
      {
        header: "Thao tác",
        headerClassName: "text-right",
        className: "text-right whitespace-nowrap",
        cell: (r) => (
          <Link
            href={`/dieu-phoi/ho-so/${r.ma}`}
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
    return rows.slice(start, start + PAGE_SIZE);
  }, [rows, page]);

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Phụ huynh & học viên"
        badge={
          <Badge variant="neutral" className="tabular-nums">
            {hoSo.length} hồ sơ
          </Badge>
        }
        description="Quản lý thông tin liên hệ phụ huynh, hồ sơ học viên và lịch sử lớp học"
        actions={
          !isManagerReadOnly ? (
            <Button onClick={() => setTaoMo(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tạo hồ sơ
            </Button>
          ) : undefined
        }
      />

      <div
        role="tablist"
        aria-label="Lọc theo trạng thái hồ sơ"
        className="flex items-center gap-1 overflow-x-auto border-b border-[#dce4eb] pb-px"
      >
        {TABS.map((t) => {
          const active = tab === t.key;
          const count = tongTab(t.key);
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

      <div className="flex flex-wrap items-center gap-2.5 rounded-[12px] border border-[#dce4eb] bg-white p-3">
        <div className="relative flex min-w-[240px] flex-1 items-center">
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-[#52677d]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm theo SĐT, tên phụ huynh/học viên, mã PHxxxxx hoặc HVxxxxx"
            aria-label="Tìm kiếm hồ sơ"
            className="h-9 w-full rounded-[8px] border border-[#bac7d6] bg-white pl-9 pr-3 text-[13px] text-[#172b4d] placeholder:text-[#8594a8] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20"
          />
        </div>

        <select
          aria-label="Sắp xếp danh sách"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as Sort);
            setPage(1);
          }}
          className="h-9 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-[13px] text-[#33465c] focus:border-[#116f7c] focus:outline-none"
        >
          {(Object.keys(SORT_LABEL) as Sort[]).map((k) => (
            <option key={k} value={k}>
              {SORT_LABEL[k]}
            </option>
          ))}
        </select>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setTab("ALL");
              setKeyword("");
              setPage(1);
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Đặt lại
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={pageSlice}
        isLoading={isMockingEnabled ? !ready : isLoading}
        pageSize={PAGE_SIZE}
        page={page}
        total={rows.length}
        onPageChange={setPage}
        unitLabel="hồ sơ"
        keyExtractor={(r) => r.ma}
        onRowClick={(r) => router.push(`/dieu-phoi/ho-so/${r.ma}`)}
        emptyTitle={
          hasFilters
            ? "Không tìm thấy hồ sơ khớp từ khóa"
            : "Chưa có hồ sơ phụ huynh nào"
        }
        emptyDescription={
          hasFilters
            ? "Kiểm tra lại mã PHxxxxx, mã HVxxxxx hoặc số điện thoại"
            : "Tạo hồ sơ mới để lưu thông tin phụ huynh và học viên"
        }
        emptyAction={
          hasFilters
            ? {
                label: "Đặt lại bộ lọc",
                onClick: () => {
                  setTab("ALL");
                  setKeyword("");
                  setPage(1);
                },
              }
            : !isManagerReadOnly
              ? { label: "Tạo hồ sơ", onClick: () => setTaoMo(true) }
              : undefined
        }
        renderMobileCard={(r) => (
          <Link href={`/dieu-phoi/ho-so/${r.ma}`} className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold tabular-nums text-[#116f7c]">
                {r.ma}
              </span>
              <ProfileStatusBadge status={r.trangThai} />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#172b4d]">{r.hoTen}</p>
              <p className="text-xs text-[#52677d]">
                HV: {r.hocVien.ten} ({r.hocVien.ma}) — {r.soDienThoai}
              </p>
            </div>
          </Link>
        )}
      />

      {taoMo && (
        <TaoHoSoModal soDienThoaiBanDau="" onClose={() => setTaoMo(false)} />
      )}
    </div>
  );
}
