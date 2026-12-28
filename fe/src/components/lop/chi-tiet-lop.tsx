"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, Check, FolderPlus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { VaiTro } from "@/api/generated/model";
import {
  getClassesFindOneQueryKey,
  getClassSchedulesFindSchedulesQueryKey,
  getReportsGetDashboardQueryKey,
  getSessionsFindAllQueryKey,
  useClassSchedulesGenerateSessions,
  useClassSchedulesReplaceSchedules,
} from "@/api/generated/peasyApi";
import { useCalendarSessions } from "@/components/dieu-phoi/lich-hoc/use-calendar-sessions";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { useAuthSession } from "@/hooks/use-auth-session";
import { extractApiError } from "@/lib/api-error";
import { cn, formatKhoiLop } from "@/lib/utils";
import {
  Card,
  Chip,
  ChuThich,
  Dong,
  Fact,
  KhongTimThay,
} from "@/components/lop/ui";
import {
  extractScheduleConflict,
  formatScheduleConflictMessage,
  formatTravelWarning,
  mapSessionSummaryToBuoiHoc,
  saveApiConflictContext,
  useLopDetailByMa,
  type LopApiRecord,
} from "@/lib/lop/api";
import {
  THU_LABEL,
  TRANG_THAI_BUOI_LABEL,
  TRANG_THAI_LOP_LABEL,
  congPhut,
  formatTien,
  khungGio,
  laNgayHopLe,
  ngayNgan,
  ngayVN,
  phutTuGio,
  type BuoiHoc,
} from "@/lib/lop/data";
import { sinhBuoi4Tuan, useLopState } from "@/lib/lop/store";
import { useStoreReady } from "@/lib/yeu-cau/store";
import { isMockingEnabled } from "@/mocks/init";

const TABS = [
  "Tổng quan",
  "Lịch học",
  "Báo cáo buổi học",
  "Học liệu",
  "Học phí",
] as const;

const TRANG_THAI_BUOI_TONE: Record<
  BuoiHoc["trangThai"],
  "success" | "info" | "danger"
> = {
  DA_HOC: "success",
  SAP_TOI: "info",
  CHO_XAC_NHAN: "info",
  NGHI_CO_PHEP: "info",
  NGHI_KHONG_PHEP: "danger",
  HUY: "danger",
};

export function ChiTietLopTheoMa({ ma }: { ma: string }) {
  const ready = useStoreReady();
  const { lop, trialSession, isLoading } = useLopDetailByMa(ma);
  if (isMockingEnabled && !ready) return null;
  if (!isMockingEnabled && isLoading) {
    return (
      <div className="mx-auto max-w-[1180px] rounded-[12px] border border-[#dce4eb] bg-white p-8 text-sm text-[#52677d]">
        Đang tải thông tin lớp {ma}...
      </div>
    );
  }
  if (!lop) {
    return (
      <KhongTimThay
        tieuDe={`Không tìm thấy lớp ${ma}`}
        href="/dieu-phoi/lop"
        nhanLienKet="Về danh sách lớp học"
      />
    );
  }
  return <NoiDung key={lop.ma} lop={lop} trialSession={trialSession} />;
}

type KetQuaSinh = {
  tone: "success" | "warning" | "error";
  tieuDe: string;
  noiDung: string;
  canhBao?: string[];
  hasConflict?: boolean;
};

const ALL_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

function NoiDung({
  lop,
  trialSession,
}: {
  lop: LopApiRecord;
  trialSession: BuoiHoc | null;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthSession();
  const isManagerReadOnly = user?.vaiTro === VaiTro.QUAN_LY;
  const generateSessions = useClassSchedulesGenerateSessions();
  const replaceSchedules = useClassSchedulesReplaceSchedules();
  const { buoi: tatCaBuoi } = useLopState();
  const [ketQua, setKetQua] = useState<KetQuaSinh | null>(null);
  const sessions = useCalendarSessions(
    { lopHocId: lop.apiId },
    !isMockingEnabled && !!lop.apiId,
  );
  const buoiTheoMa = useMemo(
    () => new Map(sessions.data?.sessions.map((b) => [b.ma, b])),
    [sessions.data],
  );

  // Modal thiết lập / cập nhật lịch định kỳ (PUT /api/classes/:id/schedules)
  const [moLichModal, setMoLichModal] = useState(false);
  const [lichThu, setLichThu] = useState<number[]>(() => lop.lich.map((l) => l.thu));
  const [lichGioBd, setLichGioBd] = useState(() => lop.lich[0]?.gioBd ?? "18:30");
  const [lichHieuLucTu, setLichHieuLucTu] = useState(() => lop.ngayBatDau || "");
  const [lichErr, setLichErr] = useState("");

  const buoi = useMemo(() => {
    if (!isMockingEnabled) {
      const merged = (sessions.data?.sessions ?? []).map((b, idx) => {
        const item = mapSessionSummaryToBuoiHoc(b, lop.ma, idx + 1);
        const xn = b.trangThaiXacNhanTongHop;
        item.diemDanh =
          xn === "DA_XAC_NHAN" || xn === "TU_DONG_XAC_NHAN"
            ? "Đã xác nhận"
            : xn === "PHAN_DOI"
              ? "Phản đối"
              : b.trangThai === "CHUA_DIEN_RA"
                ? "Chưa diễn ra"
                : "Chưa xác nhận";
        item.baoCao = "KHONG";
        return item;
      });
      if (trialSession && !merged.some((b) => b.ma === trialSession.ma)) {
        merged.push(trialSession);
      }
      return merged.sort((a, b) =>
        a.ngay === b.ngay ? b.so - a.so : b.ngay.localeCompare(a.ngay),
      );
    }
    return tatCaBuoi
      .filter((b) => b.lopMa === lop.ma)
      .sort((a, b) =>
        a.ngay === b.ngay ? b.so - a.so : b.ngay.localeCompare(a.ngay),
      );
  }, [tatCaBuoi, lop.ma, sessions.data, trialSession]);

  const daHoc = buoi.filter((b) => b.trangThai === "DA_HOC");
  const sapToi = buoi
    .filter((b) => b.trangThai === "SAP_TOI")
    .sort((a, b) => a.ngay.localeCompare(b.ngay));
  const buoiTiepTheo = sapToi[0];
  const thangGanNhat = daHoc[0]?.ngay.slice(0, 7);
  const trongThang = thangGanNhat
    ? buoi.filter(
        (b) => b.ngay.startsWith(thangGanNhat) && b.trangThai !== "HUY",
      )
    : [];
  const daHocTrongThang = trongThang.filter(
    (b) => b.trangThai === "DA_HOC",
  ).length;
  const daXacNhan = daHoc.filter((b) =>
    b.diemDanh.includes("Đã xác nhận"),
  ).length;
  const online = lop.hinhThuc === "ONLINE";
  // BE: chỉ sinh buổi cho lớp DANG_HOC (409 TRANG_THAI_KHONG_HOP_LE nếu khác).
  const choPhepSinh = lop.trangThai === "DANG_HOC";

  const sinh = async () => {
    if (!isMockingEnabled && lop.apiId) {
      try {
        const res = await generateSessions.mutateAsync({
          id: lop.apiId,
          data: { soTuan: 4 },
        });
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: getClassesFindOneQueryKey(lop.apiId),
          }),
          queryClient.invalidateQueries({
            queryKey: getClassSchedulesFindSchedulesQueryKey(lop.apiId),
          }),
          queryClient.invalidateQueries({
            queryKey: getSessionsFindAllQueryKey(),
          }),
          queryClient.invalidateQueries({
            queryKey: getReportsGetDashboardQueryKey(),
          }),
        ]);
        setKetQua({
          tone: res.canhBao.length > 0 ? "warning" : "success",
          tieuDe: `Đã sinh ${res.soBuoiTaoMoi} buổi mới cho 4 tuần tới (bỏ qua ${res.soBuoiDaTonTai} buổi đã có)`,
          noiDung: `Từ ${ngayVN(res.tuNgay)} đến ${ngayVN(res.denNgay)}.`,
          canhBao: res.canhBao.map(formatTravelWarning),
        });
      } catch (error) {
        const conflict = extractScheduleConflict(error);
        if (conflict) {
          saveApiConflictContext({
            conflict,
            sourceLabel: `Sinh buổi 4 tuần cho lớp ${lop.ma}`,
            backHref: `/dieu-phoi/lop/${lop.ma}`,
            backLabel: `Về chi tiết lớp ${lop.ma}`,
            lopMa: lop.ma,
            giaSuTen: lop.giaSuTen,
          });
          setKetQua({
            tone: "error",
            tieuDe: "Phát hiện trùng lịch",
            noiDung: formatScheduleConflictMessage(conflict),
            hasConflict: true,
          });
        } else {
          setKetQua({
            tone: "error",
            tieuDe: "Không sinh được buổi",
            noiDung: extractApiError(
              error,
              "Không thể sinh buổi học cho lớp này.",
            ).message,
          });
        }
      }
      return;
    }

    const r = sinhBuoi4Tuan(lop.ma);
    if (r.ok) {
      setKetQua({
        tone: "success",
        tieuDe: `Đã sinh ${r.soBuoi} buổi cho 4 tuần tới`,
        noiDung: `Từ ${ngayVN(r.tuNgay)} đến ${ngayVN(r.denNgay)} theo lịch định kỳ ${lop.lich.map((l) => THU_LABEL[l.thu]).join(", ")}.`,
        canhBao: r.canhBao,
      });
    } else if (r.reason === "TRUNG_LICH") {
      router.push("/dieu-phoi/lich-hoc/trung-lich");
    } else {
      setKetQua({
        tone: "error",
        tieuDe: "Không sinh được buổi",
        noiDung: "Lớp chưa có lịch định kỳ. Hãy thiết lập lịch định kỳ trước.",
      });
    }
  };

  const moModalLich = () => {
    setLichThu(lop.lich.length > 0 ? lop.lich.map((l) => l.thu) : [1, 3]);
    setLichGioBd(lop.lich[0]?.gioBd ?? "18:30");
    setLichHieuLucTu(lop.ngayBatDau || "");
    setLichErr("");
    setMoLichModal(true);
  };

  const luuLichCoDinh = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!lop.apiId) return;
    if (lichThu.length === 0) {
      setLichErr("Chọn ít nhất một ngày trong tuần.");
      return;
    }
    if (Number.isNaN(phutTuGio(lichGioBd))) {
      setLichErr("Giờ bắt đầu không hợp lệ (HH:mm).");
      return;
    }
    if (!laNgayHopLe(lichHieuLucTu)) {
      setLichErr("Chọn ngày hiệu lực hợp lệ (YYYY-MM-DD).");
      return;
    }
    const gioKt = congPhut(lichGioBd, lop.thoiLuongPhut || 90);
    setLichErr("");
    try {
      await replaceSchedules.mutateAsync({
        id: lop.apiId,
        data: {
          hieuLucTuNgay: lichHieuLucTu,
          lichHoc: lichThu.map((t) => ({ thu: t, gioBatDau: lichGioBd, gioKetThuc: gioKt })),
        },
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getClassesFindOneQueryKey(lop.apiId) }),
        queryClient.invalidateQueries({ queryKey: getClassSchedulesFindSchedulesQueryKey(lop.apiId) }),
        queryClient.invalidateQueries({ queryKey: getSessionsFindAllQueryKey() }),
      ]);
      setMoLichModal(false);
      setKetQua({
        tone: "success",
        tieuDe: "Đã cập nhật lịch định kỳ",
        noiDung: `Áp dụng từ ${ngayVN(lichHieuLucTu)} (${lichThu.map((t) => THU_LABEL[t]).join(", ")} · ${khungGio(lichGioBd, gioKt)}). Bạn có thể bấm “Sinh buổi 4 tuần” ngay bây giờ.`,
      });
    } catch (error) {
      setLichErr(extractApiError(error, "Không lưu được lịch định kỳ.").message);
    }
  };

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[32px] font-semibold leading-[44px] text-[#172b4d]">
          {lop.ma} · {lop.monLop} · {lop.hocVienTen}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <Chip>
            {online ? "Trực tuyến" : "1:1 tại nhà"} · {lop.khuVuc}
          </Chip>
          <Chip tone="info">Bắt đầu {ngayVN(lop.ngayBatDau)}</Chip>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <ChuThich title="Màn Thỏa thuận & phiếu giao lớp thuộc task khác — sắp có">
          <Button variant="outline" disabled>
            Thỏa thuận &amp; phiếu giao lớp
          </Button>
        </ChuThich>
      </div>

      <p className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs font-semibold text-[#116f7c]">
        <span className="inline-flex items-center gap-2">
          <span className="size-2 rounded-full bg-[#116f7c]" />
          {lop.trangThai === "DANG_HOC"
            ? "Đang hoạt động"
            : TRANG_THAI_LOP_LABEL[lop.trangThai]}
        </span>
        {lop.nguonYeuCau && (
          <span className="inline-flex items-center gap-2">
            <span className="size-2 rounded-full bg-[#116f7c]" />
            Nguồn:{" "}
            <Link
              href={`/dieu-phoi/yeu-cau/${lop.nguonYeuCau}`}
              className="hover:underline"
            >
              {lop.nguonYeuCau}
            </Link>
            {lop.nguonHocThu && <> · {lop.nguonHocThu}</>}
          </span>
        )}
      </p>

      <div
        role="tablist"
        aria-label="Nội dung lớp học"
        className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[#dce4eb] pb-3"
      >
        {TABS.map((t, i) => {
          const active = i === 0;
          return (
            <button
              key={t}
              role="tab"
              type="button"
              aria-selected={active}
              disabled={!active}
              title={active ? undefined : "Sắp có"}
              className={cn(
                "flex items-center gap-2 text-sm",
                active
                  ? "cursor-pointer font-semibold text-[#116f7c]"
                  : "cursor-not-allowed text-[#52677d]",
              )}
            >
              {active && <span className="size-2 rounded-full bg-[#116f7c]" />}
              {t}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_330px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card title="Lộ trình học tập">
            <p className="text-sm leading-6 text-[#33465c]">
              Mục tiêu học kỳ I: {lop.mucTieu || "Chưa cập nhật"}
            </p>
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <Fact
                label="Buổi đã học"
                value={
                  thangGanNhat
                    ? `${daHocTrongThang} / ${trongThang.length} buổi tháng ${Number(thangGanNhat.slice(5))}`
                    : "Chưa có buổi đã học"
                }
              />
              <Fact
                label="Gia đình xác nhận"
                value={
                  daHoc.length ? `${daXacNhan} / ${daHoc.length} buổi` : "—"
                }
              />
              <Fact
                label="Tiến độ mục tiêu"
                value={
                  daHoc.length
                    ? `${lop.tienDoMucTieu}% · Đúng kế hoạch`
                    : "Chưa bắt đầu"
                }
              />
            </dl>
          </Card>

          <Card
            title="Lịch định kỳ"
            actions={
              !isMockingEnabled && !isManagerReadOnly && choPhepSinh ? (
                <Button size="sm" variant="outline" onClick={moModalLich}>
                  <CalendarClock className="mr-1.5 h-4 w-4" aria-hidden />
                  {lop.lich.length === 0 ? "Thiết lập lịch" : "Cập nhật lịch"}
                </Button>
              ) : undefined
            }
          >
            <div className="overflow-x-auto rounded-[8px] border border-[#dce4eb]">
              <table className="w-full min-w-[520px] border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#eaf0f5] text-left font-normal text-[#52677d]">
                    <th className="px-3 py-2.5 font-semibold text-[#172b4d]">
                      Ngày trong tuần
                    </th>
                    <th className="px-3 py-2.5 font-normal">Thời gian</th>
                    <th className="px-3 py-2.5 font-normal">Thời lượng</th>
                    <th className="px-3 py-2.5 font-normal">Địa điểm</th>
                  </tr>
                </thead>
                <tbody>
                  {lop.lich.map((l) => (
                    <tr
                      key={l.thu}
                      className="border-t border-[#eaf0f5] text-[#33465c]"
                    >
                      <td className="px-3 py-2.5 font-semibold text-[#172b4d]">
                        {THU_LABEL[l.thu]}
                      </td>
                      <td className="px-3 py-2.5">
                        {khungGio(l.gioBd, l.gioKt)}
                      </td>
                      <td className="px-3 py-2.5">{lop.thoiLuongPhut} phút</td>
                      <td className="px-3 py-2.5">
                        {online ? "Trực tuyến" : "Tại nhà gia đình"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="text-sm leading-6 text-[#33465c]">
              <p>
                {buoiTiepTheo
                  ? `Buổi tiếp theo: ${ngayVN(buoiTiepTheo.ngay)} · Nội dung: ${buoiTiepTheo.noiDung}.`
                  : "Chưa có buổi sắp tới. Bấm “Sinh buổi 4 tuần” để tạo các buổi theo lịch định kỳ."}
              </p>
              <p>
                {online
                  ? "Đường dẫn học online do gia sư cung cấp trong không gian buổi học."
                  : "Đường dẫn học online: Không áp dụng (lớp học tại nhà). Lớp trực tuyến hiển thị đường dẫn tại đây."}
              </p>
            </div>
          </Card>

          <Card
            title={`Danh sách buổi học (${buoi.length})`}
            actions={
              !isManagerReadOnly ? (
                <ChuThich
                  title={
                    choPhepSinh ? undefined : "Chỉ sinh buổi cho lớp đang học"
                  }
                >
                  <Button
                    size="sm"
                    onClick={sinh}
                    disabled={!choPhepSinh || generateSessions.isPending}
                  >
                    <FolderPlus className="mr-1.5 h-4 w-4" aria-hidden />
                    {generateSessions.isPending
                      ? "Đang sinh buổi..."
                      : "Sinh buổi 4 tuần"}
                  </Button>
                </ChuThich>
              ) : undefined
            }
          >
            {ketQua && (
              <Notice tone={ketQua.tone} small title={ketQua.tieuDe}>
                <p>{ketQua.noiDung}</p>
                {ketQua.hasConflict && (
                  <div className="mt-2">
                    <Link
                      href="/dieu-phoi/lich-hoc/trung-lich"
                      className={buttonClasses("secondary")}
                    >
                      Mở màn xử lý trùng lịch
                    </Link>
                  </div>
                )}
                {ketQua.canhBao && ketQua.canhBao.length > 0 && (
                  <div className="mt-2 rounded-[6px] bg-[#fff7de] px-3 py-2 text-[#7a440a]">
                    <p className="font-semibold">
                      Cảnh báo di chuyển (không chặn lưu)
                    </p>
                    <ul className="list-disc pl-4">
                      {ketQua.canhBao.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </Notice>
            )}
            {sessions.data?.truncated && (
              <Notice>
                Chỉ hiển thị 500 buổi. Xem lịch tuần để tra cứu thêm.
              </Notice>
            )}
            {sessions.isLoading ? (
              <p role="status">Đang tải các buổi học…</p>
            ) : sessions.error ? (
              <Notice tone="error">
                {extractApiError(sessions.error).message}{" "}
                <button
                  type="button"
                  className="underline"
                  onClick={() => void sessions.refetch()}
                >
                  Thử lại
                </button>
              </Notice>
            ) : buoi.length === 0 ? (
              <p className="rounded-[8px] bg-[#f5f8fa] px-4 py-6 text-center text-sm text-[#52677d]">
                Lớp chưa có buổi học nào. Bấm “Sinh buổi 4 tuần” để tạo các buổi
                theo lịch định kỳ.
              </p>
            ) : (
              <div className="max-h-[440px] overflow-auto rounded-[8px] border border-[#dce4eb]">
                <table className="w-full min-w-[640px] border-separate border-spacing-0 text-[13px]">
                  <thead>
                    <tr className="text-left text-[#52677d]">
                      <th className="sticky top-0 z-10 bg-[#eaf0f5] px-3 py-2.5 font-semibold text-[#172b4d]">
                        Buổi học
                      </th>
                      <th className="sticky top-0 z-10 bg-[#eaf0f5] px-3 py-2.5 font-normal">
                        Giờ học
                      </th>
                      <th className="sticky top-0 z-10 bg-[#eaf0f5] px-3 py-2.5 font-normal">
                        Gia sư thực dạy
                      </th>
                      <th className="sticky top-0 z-10 bg-[#eaf0f5] px-3 py-2.5 font-normal">
                        Nội dung
                      </th>
                      <th className="sticky top-0 z-10 bg-[#eaf0f5] px-3 py-2.5 font-normal">
                        Điểm danh
                      </th>
                      <th className="sticky top-0 z-10 bg-[#eaf0f5] px-3 py-2.5 font-normal">
                        Báo cáo
                      </th>
                      <th className="sticky top-0 z-10 bg-[#eaf0f5] px-3 py-2.5 font-normal">
                        Trạng thái
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {buoi.map((b) => (
                      <tr key={b.ma} className="text-[#33465c]">
                        <td className="whitespace-nowrap border-t border-[#eaf0f5] px-3 py-2.5 font-semibold text-[#172b4d]">
                          {ngayNgan(b.ngay)} · Buổi {b.so}
                        </td>
                        <td className="whitespace-nowrap border-t border-[#eaf0f5] px-3 py-2.5">
                          {khungGio(b.gioBd, b.gioKt)}
                        </td>
                        <td className="border-t border-[#eaf0f5] px-3 py-2.5">
                          {isMockingEnabled
                            ? lop.doiGiaSu && b.ngay >= lop.doiGiaSu.ngay
                              ? lop.doiGiaSu.ten
                              : lop.giaSuTen
                            : (buoiTheoMa.get(b.ma)?.giaSuThucDay.hoTen ?? "—")}
                        </td>
                        <td className="border-t border-[#eaf0f5] px-3 py-2.5">
                          {b.noiDung}
                        </td>
                        <td className="whitespace-nowrap border-t border-[#eaf0f5] px-3 py-2.5">
                          {b.diemDanh}
                        </td>
                        <td className="whitespace-nowrap border-t border-[#eaf0f5] px-3 py-2.5">
                          {b.baoCao === "DA_GUI" ? (
                            <span className="inline-flex items-center gap-2">
                              <span className="size-2 rounded-full bg-[#116f7c]" />{" "}
                              Đã gửi
                            </span>
                          ) : b.baoCao === "CHUA_GUI" ? (
                            <span className="inline-flex items-center gap-2">
                              <span className="size-2 rounded-full bg-[#b2730d]" />{" "}
                              Chưa gửi
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="whitespace-nowrap border-t border-[#eaf0f5] px-3 py-2.5">
                          <Chip tone={TRANG_THAI_BUOI_TONE[b.trangThai]}>
                            {TRANG_THAI_BUOI_LABEL[b.trangThai]}
                          </Chip>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {lop.hocLieu && (
            <Card title="Học liệu được chia sẻ">
              <div className="flex flex-col gap-3 text-sm leading-6 text-[#33465c]">
                <p>{lop.hocLieu.ten}</p>
                <p>
                  {lop.hocLieu.nguoiGui} · {lop.hocLieu.ngay} · Gia sư, phụ
                  huynh và học viên được xem.
                </p>
                <p className="text-[#116f7c]">
                  Xem toàn bộ {lop.hocLieu.tong} học liệu
                </p>
              </div>
            </Card>
          )}
        </div>

        <aside className="flex flex-col gap-5">
          <Card title="Gia sư & gia đình">
            <dl className="flex flex-col gap-4">
              <div className="flex flex-col gap-0.5">
                <dd className="text-sm font-semibold text-[#172b4d]">
                  {lop.giaSuTen}
                </dd>
                <dt className="text-xs text-[#52677d]">
                  {lop.giaSuChuyenMon || "Gia sư · Đã xác minh"} · {lop.giaSuMa}
                </dt>
              </div>
              <div className="flex flex-col gap-0.5">
                <dd className="text-sm font-semibold text-[#172b4d]">
                  {lop.hocVienTen}
                </dd>
                <dt className="text-xs text-[#52677d]">
                  Học viên{lop.khoi ? ` · ${formatKhoiLop(lop.khoi)}` : ""}
                </dt>
              </div>
              <Dong
                nhan="Phụ huynh"
                giaTri={
                  <>
                    {lop.phuHuynhMa ? (
                      <Link
                        href={`/dieu-phoi/ho-so/${lop.phuHuynhMa}`}
                        className="hover:text-[#116f7c] hover:underline"
                      >
                        {lop.phuHuynhTen || lop.phuHuynhMa}
                      </Link>
                    ) : (
                      lop.phuHuynhTen || "—"
                    )}
                    {lop.soDienThoai && lop.soDienThoai !== "—" ? ` · ${lop.soDienThoai}` : ""}
                  </>
                }
              />
              <Dong
                nhan="Học phí / buổi"
                giaTri={`${formatTien(lop.hocPhiBuoi)} / ${lop.thoiLuongPhut} phút`}
              />
            </dl>
          </Card>

          <Card title="Từ yêu cầu đến lớp học">
            {!lop.nguonYeuCau && lop.lichSu.length === 0 ? (
              <p className="text-xs text-[#52677d]">
                Lớp không tạo từ yêu cầu trong hệ thống.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {lop.nguonYeuCau && (
                  <p className="text-xs text-[#33465c]">
                    Yêu cầu gốc:{" "}
                    <Link
                      href={`/dieu-phoi/yeu-cau/${lop.nguonYeuCau}`}
                      className="font-semibold text-[#116f7c] hover:underline"
                    >
                      {lop.nguonYeuCau}
                    </Link>
                  </p>
                )}
                {lop.lichSu.length > 0 && (
                  <ul className="flex flex-col gap-3">
                    {lop.lichSu.map((h) => (
                      <li
                        key={`${h.title}-${h.note}`}
                        className="flex gap-2 text-xs leading-[18px]"
                      >
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#52677d]"
                          aria-hidden
                        />
                        <div>
                          <p className="text-[#33465c]">{h.title}</p>
                          <p className="text-[#52677d]">{h.note}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </Card>

          <Card title="Thao tác lớp học">
            <div className="flex flex-col gap-3">
              {lop.doiGiaSu ? (
                <Notice small title="Phân công sắp tới">
                  {lop.doiGiaSu.ten} nhận lớp từ {ngayVN(lop.doiGiaSu.ngay)}.
                  {lop.doiGiaSu.soBuoi !== undefined &&
                    ` Đã chuyển ${lop.doiGiaSu.soBuoi} buổi.`}
                </Notice>
              ) : (
                user?.vaiTro === "DIEU_PHOI" &&
                (lop.trangThai === "DANG_HOC" &&
                (isMockingEnabled || lop.giaSuApiId) ? (
                  <Link
                    className={buttonClasses("outline")}
                    href={`/dieu-phoi/lop/${encodeURIComponent(lop.ma)}/doi-gia-su`}
                  >
                    Đổi gia sư
                  </Link>
                ) : (
                  <Button variant="outline" disabled>
                    Đổi gia sư
                  </Button>
                ))
              )}
              {!isMockingEnabled && !isManagerReadOnly && choPhepSinh ? (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={moModalLich}
                >
                  Điều chỉnh lịch định kỳ
                </Button>
              ) : (
                <ChuThich
                  title={
                    isManagerReadOnly
                      ? "Quản lý chỉ xem"
                      : "Chỉ điều chỉnh cho lớp đang học"
                  }
                >
                  <Button variant="outline" disabled className="w-full">
                    Điều chỉnh lịch định kỳ
                  </Button>
                </ChuThich>
              )}
              <ChuThich title="Thuộc task khác — sắp có">
                <Button variant="outline" disabled className="w-full">
                  Tạm dừng
                </Button>
              </ChuThich>
              <ChuThich title="Thuộc task khác — sắp có">
                <Button
                  variant="outline"
                  disabled
                  className="w-full border-[#e4b4b4] text-[#b33232]"
                >
                  Kết thúc / Hủy lớp
                </Button>
              </ChuThich>
            </div>
          </Card>
        </aside>
      </div>

      {moLichModal && (
        <Modal
          title={`Thiết lập lịch định kỳ · ${lop.ma}`}
          onClose={() => setMoLichModal(false)}
        >
          <form id="form-lich-co-dinh" onSubmit={luuLichCoDinh} className="flex flex-col gap-4">
            {lichErr && (
              <Notice tone="error" small>
                {lichErr}
              </Notice>
            )}
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-[#172b4d]">Ngày học trong tuần</p>
              <div className="flex flex-wrap gap-2">
                {ALL_WEEKDAYS.map((t) => {
                  const active = lichThu.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() =>
                        setLichThu((prev) =>
                          prev.includes(t)
                            ? prev.filter((x) => x !== t)
                            : [...prev, t].sort((a, b) => a - b),
                        )
                      }
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                        active
                          ? "border-[#116f7c] bg-[#ddf2f4] text-[#116f7c]"
                          : "border-[#dce4eb] bg-white text-[#52677d] hover:bg-[#f5f8fa]",
                      )}
                    >
                      {THU_LABEL[t]}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label={`Giờ bắt đầu (thời lượng ${lop.thoiLuongPhut || 90} phút)`}
                type="time"
                value={lichGioBd}
                onChange={(e) => setLichGioBd(e.target.value)}
                required
              />
              <Field
                label="Hiệu lực từ ngày"
                type="date"
                value={lichHieuLucTu}
                onChange={(e) => setLichHieuLucTu(e.target.value)}
                required
              />
            </div>
            <p className="text-xs text-[#52677d]">
              Giờ kết thúc dự kiến:{" "}
              <strong className="text-[#172b4d]">
                {Number.isNaN(phutTuGio(lichGioBd))
                  ? "—"
                  : congPhut(lichGioBd, lop.thoiLuongPhut || 90)}
              </strong>
              . Lưu ý: thay đổi lịch định kỳ chỉ áp dụng cho các buổi mới sinh sau ngày hiệu lực.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setMoLichModal(false)}>
                Hủy
              </Button>
              <Button type="submit" disabled={replaceSchedules.isPending}>
                {replaceSchedules.isPending ? "Đang lưu..." : "Lưu lịch định kỳ"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
