"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Briefcase, Clock, MapPin } from "lucide-react";
import {
  useDirectConnectionsListReceived,
  useProposalsFindMyInvitations,
} from "@/api/generated/peasyApi";
import {
  PhanHoiDeXuatGiaSu,
  TrangThaiLoiMoiKetNoi,
  type TutorInvitationDto,
} from "@/api/generated/model";
import { isMockingEnabled } from "@/mocks/init";
import { buttonClasses } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { cn } from "@/lib/utils";
import {
  CAP_HOC_LABEL,
  HINH_THUC_HOC_LABEL,
  PHAN_HOI_GS_LABEL,
  formatDateTimeVN,
  formatKhungGioList,
  getApiErrorInfo,
} from "@/lib/matching-helpers";
import { gopKhungGio } from "@/lib/yeu-cau/data";
import { useLoiMoiGiaSuList, useStoreReady, type MockLoiMoiItem } from "@/lib/yeu-cau/store";
import { LoiMoiTrucTiepTab } from "./loi-moi-truc-tiep-tab";

type SourceKey = "TRUNG_TAM" | "TRUC_TIEP";
type TabKey = "ALL" | "CHUA_PHAN_HOI" | "NHAN" | "DA_DONG";

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "CHUA_PHAN_HOI", label: "Chờ phản hồi" },
  { key: "NHAN", label: "Đã đồng ý" },
  { key: "DA_DONG", label: "Đã từ chối / Quá hạn" },
];

const STATUS_STYLE: Record<string, string> = {
  CHUA_PHAN_HOI: "bg-[#fff7de] text-[#7a440a]",
  NHAN: "bg-[#ecfdf3] text-[#166534]",
  TU_CHOI: "bg-[#fdeeee] text-[#9f2424]",
  QUA_HAN: "bg-[#eef2f6] text-[#52677d]",
};

export function LoiMoiListView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const initialSource: SourceKey =
    searchParams.get("nguon") === "truc-tiep" ? "TRUC_TIEP" : "TRUNG_TAM";
  const [source, setSource] = useState<SourceKey>(initialSource);
  const [tab, setTab] = useState<TabKey>("ALL");

  const { data: pendingDirectData } = useDirectConnectionsListReceived(
    { trangThai: TrangThaiLoiMoiKetNoi.DA_GUI, page: 1, pageSize: 1 },
    { query: { enabled: !isMockingEnabled } },
  );
  const pendingDirectCount = pendingDirectData?.total ?? 0;

  const handleSourceChange = (next: SourceKey) => {
    setSource(next);
    const params = new URLSearchParams(searchParams.toString());
    if (next === "TRUC_TIEP") {
      params.set("nguon", "truc-tiep");
    } else {
      params.delete("nguon");
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#10213a] sm:text-3xl">
            Lời mời nhận lớp &amp; Kết nối trực tiếp
          </h1>
          <p className="mt-1 text-sm text-[#52677d]">
            Quản lý riêng đề xuất từ Trung tâm và lời mời tự kết nối từ Phụ huynh / Học viên.
          </p>
        </div>
        <Link href="/gia-su" className={buttonClasses("outline")}>
          ← Về tổng quan
        </Link>
      </div>

      {/* Top-level 2-source switcher */}
      <div
        role="tablist"
        aria-label="Nguồn lời mời"
        className="inline-flex w-full flex-wrap items-center gap-1.5 self-start rounded-[10px] border border-[#dce4eb] bg-white p-1 sm:w-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={source === "TRUNG_TAM"}
          onClick={() => handleSourceChange("TRUNG_TAM")}
          className={cn(
            "flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-[8px] border px-4 py-2 text-sm transition-colors sm:flex-initial",
            source === "TRUNG_TAM"
              ? "border-[#116f7c] bg-[#eef8f9] font-semibold text-[#116f7c]"
              : "border-transparent font-medium text-[#52677d] hover:bg-[#f5f8fa] hover:text-[#172b4d]",
          )}
        >
          <span>Từ Trung tâm</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={source === "TRUC_TIEP"}
          onClick={() => handleSourceChange("TRUC_TIEP")}
          className={cn(
            "flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-[8px] border px-4 py-2 text-sm transition-colors sm:flex-initial",
            source === "TRUC_TIEP"
              ? "border-[#116f7c] bg-[#eef8f9] font-semibold text-[#116f7c]"
              : "border-transparent font-medium text-[#52677d] hover:bg-[#f5f8fa] hover:text-[#172b4d]",
          )}
        >
          <span>Kết nối trực tiếp</span>
          {pendingDirectCount > 0 && (
            <span className="rounded-full bg-[#fff7de] px-2 py-0.5 text-xs font-semibold text-[#7a440a] tabular-nums">
              {pendingDirectCount} chờ phản hồi
            </span>
          )}
        </button>
      </div>

      {source === "TRUC_TIEP" ? (
        <LoiMoiTrucTiepTab />
      ) : isMockingEnabled ? (
        <MockLoiMoiList tab={tab} onTabChange={setTab} />
      ) : (
        <ApiLoiMoiList tab={tab} onTabChange={setTab} />
      )}
    </div>
  );
}

function ApiLoiMoiList({
  tab,
  onTabChange,
}: {
  tab: TabKey;
  onTabChange: (t: TabKey) => void;
}) {
  const { data, isLoading, error } = useProposalsFindMyInvitations(
    { page: 1, pageSize: 50 },
    { query: { enabled: !isMockingEnabled } },
  );

  const items = useMemo(() => {
    const all = data?.items ?? [];
    if (tab === "ALL") return all;
    if (tab === "DA_DONG") {
      return all.filter(
        (i) =>
          i.phanHoiGiaSu === PhanHoiDeXuatGiaSu.TU_CHOI ||
          i.phanHoiGiaSu === PhanHoiDeXuatGiaSu.QUA_HAN,
      );
    }
    return all.filter((i) => i.phanHoiGiaSu === tab);
  }, [data, tab]);

  const counts = useMemo(() => {
    const all = data?.items ?? [];
    return {
      ALL: all.length,
      CHUA_PHAN_HOI: all.filter((i) => i.phanHoiGiaSu === PhanHoiDeXuatGiaSu.CHUA_PHAN_HOI).length,
      NHAN: all.filter((i) => i.phanHoiGiaSu === PhanHoiDeXuatGiaSu.NHAN).length,
      DA_DONG: all.filter(
        (i) =>
          i.phanHoiGiaSu === PhanHoiDeXuatGiaSu.TU_CHOI ||
          i.phanHoiGiaSu === PhanHoiDeXuatGiaSu.QUA_HAN,
      ).length,
    };
  }, [data]);

  return (
    <div className="flex flex-col gap-6">
      {error && <Notice tone="error">{getApiErrorInfo(error).message}</Notice>}

      <div className="flex flex-wrap gap-6 border-b border-[#dce4eb]">
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => onTabChange(t.key)}
              className={cn(
                "cursor-pointer pb-3 text-sm transition-colors border-b-2 -mb-px",
                active
                  ? "border-[#116f7c] font-semibold text-[#172b4d]"
                  : "border-transparent text-[#52677d] hover:text-[#172b4d]",
              )}
            >
              {t.label} ({counts[t.key]})
            </button>
          );
        })}
      </div>

      {isLoading && (
        <div className="rounded-[12px] border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
          Đang tải danh sách lời mời...
        </div>
      )}

      {!isLoading && items.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-10 text-center">
          <Briefcase className="h-8 w-8 text-[#52677d]" aria-hidden />
          <p className="text-base font-semibold text-[#172b4d]">Chưa có lời mời nào ở mục này</p>
          <p className="text-sm text-[#52677d]">
            Khi phụ huynh chọn hồ sơ của bạn từ đợt đề xuất, lời mời nhận lớp sẽ hiển thị tại đây.
          </p>
        </div>
      )}

      <ul className="flex flex-col gap-4">
        {items.map((item) => (
          <ApiInvitationCard key={item.id} item={item} />
        ))}
      </ul>
    </div>
  );
}

function ApiInvitationCard({ item }: { item: TutorInvitationDto }) {
  const yc = item.yeuCau;
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-base font-semibold text-[#172b4d]">
            {yc.ma} · {yc.tenMonHoc} lớp {yc.khoiLop}
          </span>
          <span className="rounded bg-[#eef2f6] px-2 py-0.5 text-xs text-[#3d5266]">
            {CAP_HOC_LABEL[yc.capHoc]}
          </span>
          <span
            className={cn(
              "rounded px-2.5 py-0.5 text-xs font-semibold",
              STATUS_STYLE[item.phanHoiGiaSu] ?? "bg-[#eef2f6] text-[#3d5266]",
            )}
          >
            {PHAN_HOI_GS_LABEL[item.phanHoiGiaSu]}
          </span>
        </div>

        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#52677d]">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {HINH_THUC_HOC_LABEL[yc.hinhThuc]}
            {yc.khuVucHoc ? ` · ${yc.khuVucHoc}` : ""}
          </span>
          <span>
            {yc.soBuoiMoiTuan} buổi/tuần · {yc.thoiLuongPhut} phút · {formatKhungGioList(yc.khungGioMongMuon)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden /> Hạn phản hồi: {formatDateTimeVN(item.hanPhanHoi)}
          </span>
        </p>

        <p className="line-clamp-1 text-xs text-[#33465c]">{yc.mucTieu}</p>
      </div>

      <Link
        href={`/gia-su/loi-moi/chi-tiet?id=${item.id}`}
        className={buttonClasses(
          item.phanHoiGiaSu === PhanHoiDeXuatGiaSu.CHUA_PHAN_HOI ? "default" : "outline",
        )}
      >
        Xem chi tiết →
      </Link>
    </li>
  );
}

function MockLoiMoiList({
  tab,
  onTabChange,
}: {
  tab: TabKey;
  onTabChange: (t: TabKey) => void;
}) {
  const ready = useStoreReady();
  const list = useLoiMoiGiaSuList("GS-001");

  const filtered = useMemo(() => {
    if (tab === "ALL") return list;
    if (tab === "DA_DONG") {
      return list.filter(
        (i) => i.proposal.phanHoiGiaSu === "TU_CHOI" || i.proposal.phanHoiGiaSu === "QUA_HAN",
      );
    }
    return list.filter((i) => i.proposal.phanHoiGiaSu === tab);
  }, [list, tab]);

  const counts = useMemo(
    () => ({
      ALL: list.length,
      CHUA_PHAN_HOI: list.filter((i) => i.proposal.phanHoiGiaSu === "CHUA_PHAN_HOI").length,
      NHAN: list.filter((i) => i.proposal.phanHoiGiaSu === "NHAN").length,
      DA_DONG: list.filter(
        (i) => i.proposal.phanHoiGiaSu === "TU_CHOI" || i.proposal.phanHoiGiaSu === "QUA_HAN",
      ).length,
    }),
    [list],
  );

  if (!ready) return null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-6 border-b border-[#dce4eb]">
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => onTabChange(t.key)}
              className={cn(
                "cursor-pointer pb-3 text-sm transition-colors border-b-2 -mb-px",
                active
                  ? "border-[#116f7c] font-semibold text-[#172b4d]"
                  : "border-transparent text-[#52677d] hover:text-[#172b4d]",
              )}
            >
              {t.label} ({counts[t.key]})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-10 text-center">
          <Briefcase className="h-8 w-8 text-[#52677d]" aria-hidden />
          <p className="text-base font-semibold text-[#172b4d]">Chưa có lời mời nào ở mục này</p>
          <p className="text-sm text-[#52677d]">
            Khi phụ huynh chọn bạn ở màn A02 (Gia đình · Chọn gia sư), lời mời mới sẽ xuất hiện tại đây.
          </p>
        </div>
      )}

      <ul className="flex flex-col gap-4">
        {filtered.map((item) => (
          <MockInvitationCard key={item.proposal.id} item={item} />
        ))}
      </ul>
    </div>
  );
}

function MockInvitationCard({ item }: { item: MockLoiMoiItem }) {
  const { proposal, yeuCau } = item;
  const schedule = yeuCau.form?.khungGio?.length
    ? gopKhungGio(yeuCau.form.khungGio)
    : "Thứ 2, 6 · 18:30–20:00";

  return (
    <li className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-base font-semibold text-[#172b4d]">
            {yeuCau.ma} · {yeuCau.mon} lớp {yeuCau.lop}
          </span>
          <span className="rounded bg-[#eef2f6] px-2 py-0.5 text-xs text-[#3d5266]">
            {proposal.ma}
          </span>
          <span
            className={cn(
              "rounded px-2.5 py-0.5 text-xs font-semibold",
              STATUS_STYLE[proposal.phanHoiGiaSu] ?? "bg-[#eef2f6] text-[#3d5266]",
            )}
          >
            {PHAN_HOI_GS_LABEL[proposal.phanHoiGiaSu]}
          </span>
        </div>

        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#52677d]">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {yeuCau.form?.hinhThuc === "ONLINE" ? "Trực tuyến" : `Tại nhà · ${yeuCau.khuVuc}`}
          </span>
          <span>{schedule}</span>
          {proposal.hanPhanHoiGiaSu && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden /> Hạn phản hồi: {proposal.hanPhanHoiGiaSu}
            </span>
          )}
        </p>

        <p className="line-clamp-1 text-xs text-[#33465c]">
          {yeuCau.form?.mucTieu ?? "Củng cố kiến thức nền tảng và luyện tập theo mục tiêu."}
        </p>
      </div>

      <Link
        href={`/gia-su/loi-moi/chi-tiet?id=${proposal.id}`}
        className={buttonClasses(proposal.phanHoiGiaSu === "CHUA_PHAN_HOI" ? "default" : "outline")}
      >
        Xem lời mời →
      </Link>
    </li>
  );
}
