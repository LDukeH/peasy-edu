"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, ChevronDown, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TaoHoSoModal } from "@/components/ho-so/tao-ho-so-modal";
import { cn } from "@/lib/utils";
import {
  TRANG_THAI_HO_SO_LABEL,
  TRANG_THAI_HO_SO_TONE,
  normalizePhone,
  type TrangThaiHoSo,
} from "@/lib/yeu-cau/data";
import { demHoSoTheoTab, timHoSoTheoSdt, useHoSoList } from "@/lib/yeu-cau/store";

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

const COLUMNS: Array<{ label: string; sort?: Sort }> = [
  { label: "Mã PH", sort: "CODE" },
  { label: "Họ tên phụ huynh", sort: "NAME" },
  { label: "Số điện thoại" },
  { label: "Học viên" },
  { label: "Số lớp" },
  { label: "Kênh biết đến" },
  { label: "Trạng thái", sort: "STATUS" },
];

const PAGE_SIZE = 8;

export default function HoSoPhuHuynhPage() {
  const [tab, setTab] = useState<Tab>("ALL");
  const [keyword, setKeyword] = useState("");
  const [applied, setApplied] = useState("");
  const [sort, setSort] = useState<Sort>("NEWEST");
  const [page, setPage] = useState(1);
  const [phoneCheck, setPhoneCheck] = useState("090 123 4567");
  const [checked, setChecked] = useState(true);
  const [taoMo, setTaoMo] = useState<{ phone: string } | null>(null);
  // → BE: GET /parents (useParentsFindAll) + GET /students để dựng cột Học viên
  const hoSo = useHoSoList();
  const tongTab = (k: Tab) => demHoSoTheoTab(hoSo, k);

  const rows = useMemo(() => {
    const kw = applied.trim().toLowerCase();
    const kwDigits = normalizePhone(kw);
    const list = hoSo.filter((r) => {
      if (tab !== "ALL" && r.trangThai !== tab) return false;
      if (!kw) return true;
      return (
        r.ma.toLowerCase().includes(kw) ||
        r.hoTen.toLowerCase().includes(kw) ||
        r.hocVienTen.toLowerCase().includes(kw) ||
        (kwDigits.length > 0 && normalizePhone(r.soDienThoai).includes(kwDigits))
      );
    });
    if (sort === "NAME") list.sort((a, b) => a.hoTen.localeCompare(b.hoTen, "vi"));
    if (sort === "CODE") list.sort((a, b) => a.ma.localeCompare(b.ma));
    if (sort === "STATUS") list.sort((a, b) => TRANG_THAI_HO_SO_LABEL[a.trangThai].localeCompare(TRANG_THAI_HO_SO_LABEL[b.trangThai], "vi"));
    // NEWEST: giữ thứ tự dữ liệu (đã là mới nhất trước, khớp Figma).
    return list;
  }, [hoSo, tab, applied, sort]);

  const isFiltering = tab !== "ALL" || !!applied.trim();
  const total = isFiltering ? rows.length : tongTab("ALL");
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const from = total === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const to = Math.min(total, (safePage - 1) * PAGE_SIZE + visible.length);

  const duplicate = useMemo(() => {
    const d = normalizePhone(phoneCheck);
    if (d.length < 9) return null;
    return timHoSoTheoSdt(phoneCheck, { yeuCau: [], hoSo }) ?? null;
  }, [phoneCheck, hoSo]);

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-[32px] font-semibold leading-[44px] text-[#172b4d]">Hồ sơ phụ huynh và học viên</h1>
          <span className="rounded-md bg-[#eaf7fa] px-2.5 py-1 text-xs font-semibold text-[#155e75]">{tongTab("ALL")} hồ sơ</span>
        </div>
        <Button className="gap-1.5" onClick={() => setTaoMo({ phone: "" })}>
          <Plus className="h-4 w-4" aria-hidden /> Tạo hồ sơ
        </Button>
      </div>

      <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
        <form
          role="search"
          className="flex flex-wrap items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setApplied(keyword);
            setPage(1);
          }}
        >
          <div className="relative min-w-[260px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52677d]" aria-hidden />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm theo SĐT, họ tên phụ huynh, mã PHxxxxx hoặc HVxxxxx..."
              aria-label="Tìm hồ sơ"
              className="h-11 w-full rounded-[8px] border border-[#dce4eb] bg-white pl-9 pr-3 text-[13px] text-[#172b4d] placeholder:text-[#52677d] focus:border-[#116f7c] focus:outline-none"
            />
          </div>
          <Button type="submit" variant="ghost" className="bg-[#eaf0f5]">Tìm kiếm</Button>
          <label className="relative inline-flex items-center">
            <span className="sr-only">Sắp xếp</span>
            <ArrowUpDown className="pointer-events-none absolute left-3 h-4 w-4 text-[#33465c]" aria-hidden />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="h-11 cursor-pointer appearance-none rounded-[8px] border border-[#dce4eb] bg-white pl-9 pr-9 text-[13px] text-[#33465c]"
            >
              {(Object.keys(SORT_LABEL) as Sort[]).map((k) => (
                <option key={k} value={k}>{SORT_LABEL[k]}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 h-4 w-4 text-[#33465c]" aria-hidden />
          </label>
        </form>

        <div role="tablist" aria-label="Lọc theo trạng thái" className="flex flex-wrap gap-2">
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
                  setPage(1);
                }}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 text-xs",
                  active ? "border-[#116f7c] bg-[#116f7c] font-semibold text-white" : "border-[#dce4eb] bg-[#f5f8fa] text-[#33465c] hover:bg-[#eaf0f5]",
                )}
              >
                {t.label} ({tongTab(t.key)})
              </button>
            );
          })}
        </div>

        <div className="overflow-x-auto rounded-[8px] border border-[#dce4eb]">
          <table className="w-full min-w-[820px] text-left text-[13px]">
            <thead className="bg-[#f5f8fa] text-xs text-[#52677d]">
              <tr>
                {COLUMNS.map((c) => (
                  <th key={c.label} className="px-4 py-3 font-semibold">
                    {c.sort ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSort(c.sort!);
                          setPage(1);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 font-semibold hover:text-[#172b4d]"
                      >
                        {c.label}
                        <ArrowUpDown className="h-3 w-3" aria-hidden />
                      </button>
                    ) : (
                      c.label
                    )}
                  </th>
                ))}
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#52677d]">
                    {total > 0 && !isFiltering ? "Trang này chưa có dữ liệu mẫu — sẽ hiển thị khi nối API." : "Không tìm thấy hồ sơ phù hợp."}
                  </td>
                </tr>
              )}
              {visible.map((r) => (
                <tr key={r.ma} className="border-t border-[#eaf0f5] hover:bg-[#f5f8fa]">
                  <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[#172b4d]">{r.ma}</td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-[#172b4d]">{r.hoTen}</p>
                    {r.soHocVien > 0 && r.hocVienTen && <p className="text-[11px] text-[#52677d]">HV: {r.hocVienTen}</p>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-[#33465c]">{r.soDienThoai}</td>
                  <td className="px-4 py-3.5 text-[#33465c]">{r.soHocVien}</td>
                  <td className="px-4 py-3.5 text-[#33465c]">{r.soLop}</td>
                  <td className="px-4 py-3.5 text-[#33465c]">{r.kenh}</td>
                  <td className="px-4 py-3.5">
                    <span className={cn("inline-flex rounded-[6px] px-2.5 py-1 text-xs font-semibold", TRANG_THAI_HO_SO_TONE[r.trangThai])}>
                      {TRANG_THAI_HO_SO_LABEL[r.trangThai]}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Link href={`/dieu-phoi/ho-so/${r.ma}`} className="text-xs font-semibold text-[#116f7c] hover:underline">
                      Xem chi tiết →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#52677d]">
          <p>Hiển thị {from}–{to} trong {total} hồ sơ</p>
          <nav aria-label="Phân trang" className="flex items-center gap-2">
            <button type="button" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} className="cursor-pointer rounded-md border border-[#dce4eb] px-3 py-1.5 disabled:cursor-default disabled:bg-[#eaf0f5] disabled:opacity-60">‹ Trước</button>
            {Array.from({ length: Math.min(pageCount, 3) }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" onClick={() => setPage(n)} aria-current={n === safePage ? "page" : undefined} className={cn("min-w-8 cursor-pointer rounded-md border px-2.5 py-1.5", n === safePage ? "border-[#116f7c] bg-[#116f7c] font-semibold text-white" : "border-[#dce4eb] text-[#33465c] hover:bg-[#eaf0f5]")}>{n}</button>
            ))}
            <button type="button" disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)} className="cursor-pointer rounded-md border border-[#dce4eb] px-3 py-1.5 disabled:cursor-default disabled:opacity-60">Sau ›</button>
          </nav>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
        <h2 className="text-base font-semibold text-[#172b4d]">Tạo hồ sơ · Kiểm tra trùng SĐT</h2>
        <form
          className="flex max-w-[420px] flex-col gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            setChecked(true);
          }}
        >
          <label htmlFor="check-phone" className="text-xs text-[#52677d]">Số điện thoại phụ huynh</label>
          <div className="flex gap-2">
            <input
              id="check-phone"
              type="tel"
              inputMode="tel"
              value={phoneCheck}
              onChange={(e) => {
                setPhoneCheck(e.target.value);
                setChecked(false);
              }}
              className="h-11 flex-1 rounded-[8px] border border-[#bac7d6] px-3 text-sm text-[#172b4d] focus:border-[#116f7c] focus:outline-none"
            />
            <Button type="submit" variant="outline">Kiểm tra</Button>
          </div>
        </form>

        {checked && duplicate && (
          <div role="alert" className="rounded-[8px] bg-[#ddf2f4] px-4 py-3 text-xs leading-[18px] text-[#1e4b56]">
            <p>Cảnh báo: SĐT đã có hồ sơ {duplicate.ma}</p>
            <p>{duplicate.soDienThoai} · {duplicate.hoTen}. Không tạo hồ sơ trùng số điện thoại.</p>
          </div>
        )}
        {checked && !duplicate && normalizePhone(phoneCheck).length >= 9 && (
          <p role="status" className="rounded-[8px] bg-[#ecfdf3] px-4 py-3 text-xs text-[#166534]">
            Số điện thoại chưa có hồ sơ. Bạn có thể tạo hồ sơ mới.
          </p>
        )}
        {checked && duplicate && (
          <Link href={`/dieu-phoi/ho-so/${duplicate.ma}`} className="inline-flex h-11 items-center self-start rounded-[8px] border border-[#dce4eb] bg-white px-4 text-sm font-semibold text-[#33465c] hover:bg-[#f5f8fa]">
            Mở hồ sơ cũ
          </Link>
        )}
        {checked && !duplicate && normalizePhone(phoneCheck).length >= 9 && (
          <Button className="self-start" onClick={() => setTaoMo({ phone: phoneCheck })}>Tạo hồ sơ với SĐT này</Button>
        )}
      </section>

      {taoMo && <TaoHoSoModal soDienThoaiBanDau={taoMo.phone} onClose={() => setTaoMo(null)} />}
    </div>
  );
}
