"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Search } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { ChuThich } from "@/components/lop/ui";
import { cn } from "@/lib/utils";
import { cuaSoTrang } from "@/lib/yeu-cau/data";
import {
  TRANG_THAI_LOP_DOT,
  TRANG_THAI_LOP_LABEL,
  demLopTheoTab,
  khopTab,
  formatTien,
  lichNgan,
  ngayNgan,
  type LopTab,
  type TrangThaiLop,
} from "@/lib/lop/data";
import { useLopApiList } from "@/lib/lop/api";
import { resetLopData } from "@/lib/lop/store";
import { resetMockData } from "@/lib/yeu-cau/store";
import { isMockingEnabled } from "@/mocks/init";

const TABS: Array<{ key: LopTab; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "DANG_HOC", label: "Đang học" },
  { key: "HOC_THU", label: "Học thử" },
  { key: "TAM_DUNG", label: "Tạm dừng" },
  { key: "KET_THUC", label: "Đã kết thúc / hủy" },
];

const PAGE_SIZE = 8;

const uniq = (values: string[]) => Array.from(new Set(values)).sort((a, b) => a.localeCompare(b, "vi"));

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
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
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 h-4 w-4 text-[#52677d]" aria-hidden />
    </label>
  );
}

/** Điều phối · Danh sách lớp học. */
export function DanhSachLop() {
  const { lop: all } = useLopApiList();
  const [tab, setTab] = useState<LopTab>("ALL");
  const [q, setQ] = useState("");
  const [mon, setMon] = useState("");
  const [giaSu, setGiaSu] = useState("");
  const [trangThai, setTrangThai] = useState("");
  const [page, setPage] = useState(1);

  const sorted = useMemo(() => [...all].sort((a, b) => b.ma.localeCompare(a.ma)), [all]);
  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return sorted.filter((l) => {
      if (!khopTab(l.trangThai, tab)) return false;
      if (mon && l.mon !== mon) return false;
      if (giaSu && l.giaSuTen !== giaSu) return false;
      if (trangThai && l.trangThai !== trangThai) return false;
      if (!kw) return true;
      return [l.ma, l.hocVienTen, l.giaSuTen].some((v) => v.toLowerCase().includes(kw));
    });
  }, [sorted, tab, q, mon, giaSu, trangThai]);

  // Phân trang theo đúng số dòng đang có. Số liệu Figma (254, 198, …) chỉ hiển thị ở KPI và nhãn tab;
  // dùng chúng làm `total` sẽ tạo ra các trang trống vì mock chỉ có vài dòng. Khi nối API thì `total` lấy từ response.
  const total = filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const from = total === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const to = Math.min(total, (safePage - 1) * PAGE_SIZE + visible.length);
  const resetPage = () => setPage(1);

  const moiNhat = sorted.find((l) => l.nguonYeuCau);

  const countTab = (t: LopTab) => {
    if (isMockingEnabled) return demLopTheoTab(all, t);
    return all.filter((l) => khopTab(l.trangThai, t)).length;
  };

  const kpi = [
    { label: "Đang hoạt động", value: countTab("DANG_HOC"), note: "32 lớp mới trong tháng", accent: true },
    { label: "Học thử", value: countTab("HOC_THU"), note: "Chờ kết quả học thử" },
    { label: "Tạm dừng", value: countTab("TAM_DUNG"), note: "4 lớp có ngày học lại" },
    { label: "Đã kết thúc / hủy", value: countTab("KET_THUC"), note: "Trong năm học 2026–2027", accent: true },
  ];

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <h1 className="sr-only">Danh sách lớp học</h1>

      <div className="flex flex-wrap items-center gap-3">
        <Link href="/dieu-phoi/lop/tao" className={buttonClasses("default")}>
          + Tạo lớp
        </Link>
        <ChuThich title="Màn Chi tiết lớp nhóm thuộc task khác — sắp có">
          <Button variant="outline" disabled>
            Xem chi tiết lớp nhóm
          </Button>
        </ChuThich>
        <Button
          variant="ghost"
          className="ml-auto"
          title="Xoá mọi thay đổi demo (lớp, buổi học, học thử, yêu cầu, hồ sơ) và về dữ liệu mẫu ban đầu"
          onClick={() => {
            resetLopData();
            resetMockData();
            setPage(1);
          }}
        >
          Đặt lại dữ liệu mẫu
        </Button>
      </div>

      <section aria-label="Chỉ số lớp học" className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        {kpi.map((k) => (
          <div key={k.label} className="flex flex-col gap-1 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <p className="text-[13px] text-[#52677d]">{k.label}</p>
            <p className="text-2xl font-semibold leading-8 text-[#172b4d]">{k.value}</p>
            <p className={cn("text-xs", k.accent ? "text-[#116f7c]" : "text-[#52677d]")}>{k.note}</p>
          </div>
        ))}
      </section>

      <div role="tablist" aria-label="Lọc theo trạng thái" className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[#dce4eb] pb-3">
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
              className={cn("flex cursor-pointer items-center gap-2 text-sm", active ? "font-semibold text-[#116f7c]" : "text-[#52677d] hover:text-[#172b4d]")}
            >
              {active && <span className="size-2 rounded-full bg-[#116f7c]" />}
              {t.label} ({demLopTheoTab(all, t.key)})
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
          placeholder="Tìm mã lớp, học viên hoặc gia sư..."
          aria-label="Tìm lớp học"
          className="h-9 min-w-[200px] flex-1 bg-transparent px-2 text-[13px] text-[#172b4d] placeholder:text-[#52677d] focus:outline-none"
        />
        <FilterSelect label="Môn học" value={mon} options={uniq(all.map((l) => l.mon)).map((v) => ({ value: v, label: v }))} onChange={(v) => { setMon(v); resetPage(); }} />
        <FilterSelect label="Gia sư" value={giaSu} options={uniq(all.map((l) => l.giaSuTen)).map((v) => ({ value: v, label: v }))} onChange={(v) => { setGiaSu(v); resetPage(); }} />
        <FilterSelect
          label="Trạng thái"
          value={trangThai}
          options={(Object.keys(TRANG_THAI_LOP_LABEL) as TrangThaiLop[]).map((k) => ({ value: k, label: TRANG_THAI_LOP_LABEL[k] }))}
          onChange={(v) => { setTrangThai(v); resetPage(); }}
        />
      </div>

      <div className="overflow-x-auto rounded-[12px] border border-[#dce4eb] bg-white">
        <table className="w-full min-w-[960px] border-separate border-spacing-0 text-[13px]">
          <thead>
            <tr className="text-left text-[#52677d]">
              <th className="sticky left-0 z-10 whitespace-nowrap border-b border-r border-[#dce4eb] bg-[#eaf0f5] px-4 py-3 font-semibold text-[#172b4d]">Lớp / học viên</th>
              <th className="border-b border-[#dce4eb] bg-[#eaf0f5] px-3 py-3 font-normal">Môn học</th>
              <th className="border-b border-[#dce4eb] bg-[#eaf0f5] px-3 py-3 font-normal">Gia sư</th>
              <th className="border-b border-[#dce4eb] bg-[#eaf0f5] px-3 py-3 font-normal">Lịch định kỳ</th>
              <th className="border-b border-[#dce4eb] bg-[#eaf0f5] px-3 py-3 text-right font-normal">Học phí / buổi</th>
              <th className="sticky right-0 z-10 border-b border-l border-[#dce4eb] bg-[#eaf0f5] px-3 py-3 font-normal">Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[#52677d]">
                  Không có lớp nào khớp bộ lọc.
                </td>
              </tr>
            )}
            {visible.map((l) => (
              <tr key={l.ma} className="group">
                <td className="sticky left-0 z-10 whitespace-nowrap border-b border-r border-[#eaf0f5] bg-white px-4 py-3 font-semibold text-[#172b4d] group-hover:bg-[#f5f8fa]">
                  <Link href={`/dieu-phoi/lop/${l.ma}`} className="hover:text-[#116f7c] hover:underline">
                    {l.ma} · {l.hocVienTen}
                  </Link>
                </td>
                <td className="whitespace-nowrap border-b border-[#eaf0f5] px-3 py-3 text-[#33465c] group-hover:bg-[#f5f8fa]">{l.mon} · {l.khoi}</td>
                <td className="whitespace-nowrap border-b border-[#eaf0f5] px-3 py-3 text-[#33465c] group-hover:bg-[#f5f8fa]">{l.giaSuTen}</td>
                <td className="whitespace-nowrap border-b border-[#eaf0f5] px-3 py-3 text-[#33465c] group-hover:bg-[#f5f8fa]">{lichNgan(l.lich)}</td>
                <td className="whitespace-nowrap border-b border-[#eaf0f5] px-3 py-3 text-right text-[#33465c] group-hover:bg-[#f5f8fa]">{formatTien(l.hocPhiBuoi)}</td>
                <td className="sticky right-0 z-10 whitespace-nowrap border-b border-l border-[#eaf0f5] bg-white px-3 py-3 text-[#33465c] group-hover:bg-[#f5f8fa]">
                  <span className="inline-flex items-center gap-2">
                    <span className={cn("size-2 rounded-full", TRANG_THAI_LOP_DOT[l.trangThai])} />
                    {TRANG_THAI_LOP_LABEL[l.trangThai]}
                  </span>
                </td>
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
          {cuaSoTrang(pageCount, safePage).map((n) => (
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

      {moiNhat && (
        <Notice tone="success" small title={`✓ Lớp ${moiNhat.ma} sẵn sàng bắt đầu ngày ${ngayNgan(moiNhat.ngayBatDau)}`}>
          Được tạo từ {moiNhat.nguonYeuCau} sau buổi học thử {moiNhat.nguonHocThu}. Lịch định kỳ đã được gia đình và gia sư xác nhận.
        </Notice>
      )}
    </div>
  );
}
