"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Info, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  TRANG_THAI_DOT,
  TRANG_THAI_YEU_CAU_LABEL,
  formatBudgetRange,
  type TrangThaiYeuCau,
} from "@/lib/yeu-cau/data";
import { demYeuCauTheoTab, useYeuCauList } from "@/lib/yeu-cau/store";

type Tab = "ALL" | "MOI" | "DA_DE_XUAT" | "DANG_HOC_THU" | "THANH_CONG";

const TABS: Array<{ key: Tab; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "MOI", label: "Mới" },
  { key: "DA_DE_XUAT", label: "Đã đề xuất" },
  { key: "DANG_HOC_THU", label: "Đang học thử" },
  { key: "THANH_CONG", label: "Thành công" },
];

const KPI = [
  { label: "Đang xử lý", value: 24, note: "12 yêu cầu cần đề xuất" },
  { label: "Phụ huynh đang chọn", value: 7, note: "3 bộ đề xuất gửi hôm nay" },
  { label: "Đang học thử", value: 5, note: "3 buổi trong 48 giờ tới" },
  { label: "Thành công tháng này", value: 32, note: "Tỷ lệ chuyển đổi 78%" },
];

const PAGE_SIZE = 8;

function uniq(values: string[]) {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b, "vi"));
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 cursor-pointer appearance-none rounded-[8px] bg-transparent pl-3 pr-8 text-[13px] text-[#33465c] hover:bg-[#f5f8fa] focus-visible:outline-2 focus-visible:outline-[#116f7c]"
      >
        <option value="">{label}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 h-4 w-4 text-[#52677d]" />
    </label>
  );
}

export default function DieuPhoiYeuCauPage() {
  const [tab, setTab] = useState<Tab>("ALL");
  const [q, setQ] = useState("");
  const [mon, setMon] = useState("");
  const [khuVuc, setKhuVuc] = useState("");
  const [phuTrach, setPhuTrach] = useState("");
  const [page, setPage] = useState(1);
  // → BE: GET /requests (useRequestsFindAll) kèm tham số lọc/phân trang
  const rowsAll = useYeuCauList();

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return rowsAll.filter((r) => {
      if (tab !== "ALL" && r.trangThai !== tab) return false;
      if (mon && r.mon !== mon) return false;
      if (khuVuc && r.khuVuc !== khuVuc) return false;
      if (phuTrach && r.phuTrach !== phuTrach) return false;
      if (!kw) return true;
      return [r.ma, r.phuHuynh, r.hocVien].some((v) =>
        v.toLowerCase().includes(kw),
      );
    });
  }, [rowsAll, tab, q, mon, khuVuc, phuTrach]);

  // Khi đang lọc thì dùng số kết quả thật; mặc định hiển thị tổng hệ thống theo Figma.
  const isFiltering = tab !== "ALL" || !!q || !!mon || !!khuVuc || !!phuTrach;
  const total = isFiltering ? filtered.length : demYeuCauTheoTab(rowsAll, "ALL");
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const from = total === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const to = Math.min(total, (safePage - 1) * PAGE_SIZE + visible.length);

  const resetPage = () => setPage(1);
  const priority = rowsAll.find((r) => r.trangThai === "DANG_TIM_GS" || r.trangThai === "MOI") ?? rowsAll[0];

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      {/* Figma không có tiêu đề trong nội dung; nút "+ Tạo yêu cầu" nằm ở header (DashboardHeader). */}
      <h1 className="sr-only">Yêu cầu tìm gia sư</h1>

      <section
        aria-label="Chỉ số yêu cầu"
        className="grid grid-cols-2 gap-5 lg:grid-cols-4"
      >
        {KPI.map((k) => (
          <div
            key={k.label}
            className="flex flex-col gap-1 rounded-[12px] border border-[#dce4eb] bg-white p-5"
          >
            <p className="text-[13px] text-[#52677d]">{k.label}</p>
            <p className="text-2xl font-semibold leading-8 text-[#172b4d]">
              {k.value}
            </p>
            <p className="text-xs text-[#52677d]">{k.note}</p>
          </div>
        ))}
      </section>

      <div
        role="tablist"
        aria-label="Lọc theo trạng thái"
        className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[#dce4eb] pb-3"
      >
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => {
                setTab(t.key);
                resetPage();
              }}
              className={cn(
                "flex cursor-pointer items-center gap-2 text-sm",
                active ? "font-semibold text-[#116f7c]" : "text-[#52677d] hover:text-[#172b4d]",
              )}
            >
              {active && <span className="size-2 rounded-full bg-[#116f7c]" />}
              {t.label} ({demYeuCauTheoTab(rowsAll, t.key)})
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-[12px] border border-[#dce4eb] bg-white px-4 py-1.5">
        <Search className="h-4 w-4 text-[#52677d]" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            resetPage();
          }}
          placeholder="Tìm mã yêu cầu, phụ huynh, học viên..."
          aria-label="Tìm yêu cầu"
          className="h-9 min-w-[200px] flex-1 bg-transparent px-2 text-[13px] text-[#172b4d] placeholder:text-[#52677d] focus:outline-none"
        />
        <FilterSelect label="Môn học" value={mon} options={uniq(rowsAll.map((r) => r.mon))} onChange={(v) => { setMon(v); resetPage(); }} />
        <FilterSelect label="Khu vực" value={khuVuc} options={uniq(rowsAll.map((r) => r.khuVuc))} onChange={(v) => { setKhuVuc(v); resetPage(); }} />
        <FilterSelect label="Người phụ trách" value={phuTrach} options={uniq(rowsAll.map((r) => r.phuTrach))} onChange={(v) => { setPhuTrach(v); resetPage(); }} />
      </div>

      <div className="overflow-x-auto rounded-[12px] border border-[#dce4eb] bg-white">
        <table className="w-full min-w-[960px] border-separate border-spacing-0 text-[13px]">
          <thead>
            <tr className="text-left text-[#52677d]">
              <th className="sticky left-0 z-10 whitespace-nowrap border-b border-r border-[#dce4eb] bg-[#eaf0f5] px-4 py-3 font-semibold text-[#172b4d]">Mã / phụ huynh</th>
              <th className="border-b border-[#dce4eb] bg-[#eaf0f5] px-3 py-3 font-normal">Học viên</th>
              <th className="border-b border-[#dce4eb] bg-[#eaf0f5] px-3 py-3 font-normal">Môn / lớp</th>
              <th className="border-b border-[#dce4eb] bg-[#eaf0f5] px-3 py-3 font-normal">Khu vực</th>
              <th className="border-b border-[#dce4eb] bg-[#eaf0f5] px-3 py-3 text-right font-normal">Ngân sách / buổi</th>
              <th className="border-b border-[#dce4eb] bg-[#eaf0f5] px-3 py-3 font-normal">Trạng thái</th>
              <th className="sticky right-0 z-10 border-b border-l border-[#dce4eb] bg-[#eaf0f5] px-3 py-3 font-normal">Phụ trách</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-[#52677d]">
                  {total > 0 && !isFiltering ? "Trang này chưa có dữ liệu mẫu — sẽ hiển thị khi nối API." : "Không có yêu cầu nào khớp bộ lọc."}
                </td>
              </tr>
            )}
            {visible.map((r) => (
              <tr key={r.ma} className="group">
                <td className="sticky left-0 z-10 whitespace-nowrap border-b border-r border-[#eaf0f5] bg-white px-4 py-3 font-semibold text-[#172b4d] group-hover:bg-[#f5f8fa]">
                  <Link href={`/dieu-phoi/yeu-cau/${r.ma}`} className="hover:text-[#116f7c] hover:underline">
                    {r.ma} · {r.phuHuynh}
                  </Link>
                </td>
                <td className="border-b border-[#eaf0f5] px-3 py-3 text-[#33465c] group-hover:bg-[#f5f8fa]">{r.hocVien}</td>
                <td className="whitespace-nowrap border-b border-[#eaf0f5] px-3 py-3 text-[#33465c] group-hover:bg-[#f5f8fa]">{r.mon} · {r.lop}</td>
                <td className="border-b border-[#eaf0f5] px-3 py-3 text-[#33465c] group-hover:bg-[#f5f8fa]">{r.khuVuc}</td>
                <td className="whitespace-nowrap border-b border-[#eaf0f5] px-3 py-3 text-right text-[#33465c] group-hover:bg-[#f5f8fa]">{formatBudgetRange(r.nganSachMin, r.nganSachMax)}</td>
                <td className="whitespace-nowrap border-b border-[#eaf0f5] px-3 py-3 text-[#33465c] group-hover:bg-[#f5f8fa]">
                  <span className="inline-flex items-center gap-2">
                    <span className={cn("size-2 rounded-full", TRANG_THAI_DOT[r.trangThai as TrangThaiYeuCau])} />
                    {TRANG_THAI_YEU_CAU_LABEL[r.trangThai]}
                  </span>
                </td>
                <td className="sticky right-0 z-10 whitespace-nowrap border-b border-l border-[#eaf0f5] bg-white px-3 py-3 text-[#33465c] group-hover:bg-[#f5f8fa]">{r.phuTrach}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="rounded-[8px] border border-[#dce4eb] bg-white px-4 py-2.5 text-xs text-[#52677d]">
        ↔ Cuộn ngang (màn hình 13 inch) · Cột đầu (Mã ID) và cột cuối (Trạng thái / Thao tác) cố định (sticky)
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#52677d]">
        <p>
          Hiển thị {from}–{to} / {total} kết quả
        </p>
        <nav aria-label="Phân trang" className="flex items-center gap-1">
          <button type="button" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} className="cursor-pointer px-2 disabled:cursor-default disabled:opacity-40" aria-label="Trang trước">‹</button>
          {Array.from({ length: Math.min(pageCount, 3) }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setPage(n)}
              aria-current={n === safePage ? "page" : undefined}
              className={cn("min-w-7 cursor-pointer rounded-md px-2 py-1", n === safePage ? "font-semibold text-[#116f7c]" : "text-[#116f7c] hover:bg-[#eaf0f5]")}
            >
              {n}
            </button>
          ))}
          <button type="button" disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)} className="cursor-pointer px-2 disabled:cursor-default disabled:opacity-40" aria-label="Trang sau">›</button>
        </nav>
      </div>

      <div className="flex gap-2 rounded-[8px] bg-[#eaf7fa] px-4 py-3 text-[13px] leading-5 text-[#155e75]">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <div>
          <p>12 yêu cầu chưa có đề xuất</p>
          <p>
            {priority
              ? `Ưu tiên ${priority.ma}: ${priority.phuHuynh} đang chờ đề xuất gia sư. Sử dụng tiêu chí minh bạch để chọn tối đa 3 gia sư.`
              : "Chưa có yêu cầu nào cần ưu tiên."}
          </p>
        </div>
      </div>
    </div>
  );
}
