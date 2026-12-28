"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ClipboardCheck,
  Plus,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  LoaiBuoiHoc,
  TrangThaiBuoiHoc,
  TrangThaiGiaSu,
  TrangThaiXacNhanBuoiHoc,
  VaiTro,
  type DashboardDirectConnectionsDto,
} from "@/api/generated/model";
import {
  useReportsGetDashboard,
  useSessionsFindAll,
  useTutorsFindAll,
} from "@/api/generated/peasyApi";
import {
  DateRangePicker,
  computePresetRange,
  formatIsoDateVN,
  type DateRangeValue,
} from "@/components/common/date-range-picker";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { useAuthSession } from "@/hooks/use-auth-session";
import { extractApiError } from "@/lib/api-error";
import { splitIsoDateTimeVN } from "@/lib/lop/api";
import { formatKyThang } from "@/lib/tai-chinh/data";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { isMockingEnabled } from "@/mocks/init";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";

const WEEKLY_DATA = [
  { week: "T34", requests: 6, classes: 2 },
  { week: "T35", requests: 8, classes: 3 },
  { week: "T36", requests: 7, classes: 2 },
  { week: "T37", requests: 9, classes: 4 },
  { week: "T38", requests: 8, classes: 3 },
  { week: "T39", requests: 11, classes: 4 },
  { week: "T40", requests: 9, classes: 3 },
  { week: "T41", requests: 12, classes: 5 },
  { week: "T42", requests: 10, classes: 4 },
  { week: "T43", requests: 6, classes: 2 },
];

const RECENT_ACTIVITIES = [
  {
    title: "Đã gửi 3 gia sư cho YC01024",
    detail: "Toán 8 · Lê Hoàng Nam · 10:12 hôm nay",
  },
  {
    title: "Phụ huynh xác nhận buổi học",
    detail: "Trần Thu Hà · Buổi 7 (LP00816) · 09:45",
  },
  {
    title: "Hồ sơ GS00018 được cập nhật",
    detail: "Nguyễn Minh Anh · Bổ sung lịch khả dụng · 09:20 hôm nay",
  },
];

export default function DieuPhoiOverviewPage() {
  const { user } = useAuthSession();
  const homNay = useHomNay();
  const isReadOnlyManager = user?.vaiTro === VaiTro.QUAN_LY;
  const shortName = user?.hoTen?.trim() || "Điều phối viên";

  const [dateRange, setDateRange] = useState<DateRangeValue>({
    preset: "month",
    from: "",
    to: "",
  });

  const fallbackRange = homNay
    ? computePresetRange(
        dateRange.preset === "custom" ? "month" : dateRange.preset,
        homNay,
      )
    : { from: "", to: "" };
  const effectiveFrom = dateRange.from || fallbackRange.from;
  const effectiveTo = dateRange.to || fallbackRange.to;

  const currentKy = homNay ? homNay.slice(0, 7) : "";
  const rawKy = (effectiveTo || effectiveFrom).slice(0, 7);
  const ky =
    rawKy && currentKy && rawKy > currentKy ? currentKy : rawKy || currentKy;

  const {
    data: dashboardData,
    isLoading: isDashboardLoading,
    isError: isDashboardError,
    error: dashboardError,
    refetch: refetchDashboard,
  } = useReportsGetDashboard(
    { kyThang: ky || undefined, soThang: 6 },
    { query: { enabled: Boolean(ky) } },
  );

  const sessionsQuery = useSessionsFindAll(
    {
      tuNgay: effectiveFrom || undefined,
      denNgay: effectiveTo || undefined,
      page: 1,
      pageSize: 50,
    },
    {
      query: {
        enabled: Boolean(effectiveFrom && effectiveTo),
      },
    },
  );

  const pendingTutorsQuery = useTutorsFindAll({
    trangThai: TrangThaiGiaSu.CHO_DUYET,
    page: 1,
    pageSize: 1,
  });

  const ops = dashboardData?.nghiepVu;
  const directConnections: DashboardDirectConnectionsDto | null =
    ops?.ketNoiTrucTiep ?? null;

  const sessionsItems = useMemo(
    () => sessionsQuery.data?.items ?? [],
    [sessionsQuery.data?.items],
  );
  const totalSessionsInRange = sessionsQuery.data?.total ?? 0;
  const confirmedSessionsCount = useMemo(
    () =>
      sessionsItems.filter(
        (s) =>
          s.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA &&
          s.trangThaiXacNhanTongHop !== TrangThaiXacNhanBuoiHoc.PHAN_DOI,
      ).length,
    [sessionsItems],
  );
  const confirmedRate =
    sessionsItems.length > 0
      ? Math.round((confirmedSessionsCount / sessionsItems.length) * 1000) / 10
      : 0;

  const pendingTutorsCount = pendingTutorsQuery.data?.total ?? 0;
  const activeRequestsCount = ops?.soYeuCauDangXuLy ?? 0;
  const activeClassesCount = ops?.soLopDangHoc ?? 0;
  const trialClassesCount = ops?.soLopHocThu ?? 0;
  const activeTutorsCount = ops?.soGiaSuDangHoatDong ?? 0;
  const pendingConfirmCount = ops?.soBuoiChoPhuHuynhXacNhan ?? 0;
  const pendingTutorUpdateCount = ops?.soBuoiChoGiaSuCapNhat ?? 0;
  const openDisputesCount = ops?.soBuoiPhanDoi ?? 0;

  const upcomingTrials = useMemo(() => {
    const trialSessions = sessionsItems
      .filter((s) => s.loai === LoaiBuoiHoc.HOC_THU)
      .slice(0, 5);
    return trialSessions.map((s) => {
      const start = splitIsoDateTimeVN(s.thoiGianBatDau);
      const isConfirmed =
        s.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA ||
        s.trangThaiXacNhanTongHop === TrangThaiXacNhanBuoiHoc.DA_XAC_NHAN;
      return {
        id: String(s.id),
        studentSubject: `${s.lopHoc.ma} · ${s.lopHoc.tenMonHoc}`,
        tutor: s.giaSuThucDay.hoTen,
        time: `${formatIsoDateVN(start.ngay).slice(0, 5)} · ${start.gio}`,
        status: isConfirmed ? "Đã xác nhận" : "Đã lên lịch",
        confirmed: isConfirmed,
      };
    });
  }, [sessionsItems]);

  const kpiCards = [
    {
      label: "Yêu cầu đang xử lý",
      value: activeRequestsCount.toLocaleString("vi-VN"),
      note: `${trialClassesCount} lớp đang học thử`,
      trending: true,
    },
    {
      label: "Lớp đang hoạt động",
      value: activeClassesCount.toLocaleString("vi-VN"),
      note: `${(ops?.soHocVienDangHoc ?? 0).toLocaleString("vi-VN")} học viên đang học`,
      trending: true,
    },
    {
      label: "Buổi học trong kỳ",
      value: totalSessionsInRange.toLocaleString("vi-VN"),
      note: `${confirmedRate.toFixed(1).replace(".", ",")}% đúng lịch / xác nhận`,
      trending: false,
    },
    {
      label: "Gia sư đang hoạt động",
      value: activeTutorsCount.toLocaleString("vi-VN"),
      note: `${pendingTutorsCount} hồ sơ chờ xác minh`,
      trending: false,
    },
  ];

  const monthlyTarget = 40;
  const targetDone = Math.min(monthlyTarget, Math.max(activeClassesCount > 0 ? Math.min(32, activeClassesCount) : 0, 0));
  const targetPct = Math.round((targetDone / monthlyTarget) * 100);

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Page heading */}
      <PageHeader
        title={`Chào buổi sáng, ${shortName}`}
        badge={
          homNay ? (
            <StatusBadge
              tone="neutral"
              showDot={false}
              label={`Hôm nay ${formatIsoDateVN(homNay)}`}
            />
          ) : undefined
        }
        actions={
          !isReadOnlyManager ? (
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

      {/* Date range toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4">
        <DateRangePicker value={dateRange} onChange={setDateRange} />
        <p className="text-xs leading-[18px] text-[#52677d]">
          Kỳ theo dõi:{" "}
          <strong className="font-semibold text-[#172b4d]">
            {ky ? formatKyThang(ky) : "Đang tải"}
          </strong>
        </p>
      </div>

      {/* 2. KPI row */}
      {isDashboardLoading ? (
        <LoadingSkeleton variant="kpi" count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map((card) => (
            <div
              key={card.label}
              className="flex flex-col gap-1.5 rounded-[12px] border border-[#dce4eb] bg-white px-5 py-4"
            >
              <p className="text-xs font-medium leading-[18px] text-[#52677d]">
                {card.label}
              </p>
              <p className="font-display text-2xl font-bold leading-8 tracking-tight tabular-nums text-[#172b4d]">
                {card.value}
              </p>
              <p className="inline-flex items-center gap-1 text-xs leading-[18px] text-[#52677d]">
                {card.trending && (
                  <TrendingUp
                    className="h-3.5 w-3.5 shrink-0 text-[#116f7c]"
                    aria-hidden="true"
                  />
                )}
                <span>{card.note}</span>
              </p>
            </div>
          ))}
        </div>
      )}

      {/* 3. Separate KPI card: Lượt kết nối trực tiếp */}
      <section
        aria-label="Lượt kết nối trực tiếp"
        className="flex flex-col gap-2"
      >
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#116f7c]">
          Theo dõi tách biệt — Kết nối trực tiếp (không gộp vào lớp học / doanh
          thu)
        </p>

        {isDashboardLoading ? (
          <div
            aria-busy="true"
            aria-label="Đang tải số liệu kết nối trực tiếp"
            className="flex animate-pulse flex-col justify-between gap-4 rounded-[12px] border-[1.5px] border-[#116f7c]/40 bg-[#eef8f9]/60 p-5 lg:flex-row lg:items-center"
          >
            <div className="flex flex-col gap-2">
              <div className="h-5 w-56 rounded bg-[#dce4eb]" />
              <div className="h-4 w-80 max-w-full rounded bg-[#dce4eb]" />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:w-[440px]">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[74px] rounded-[10px] border border-[#dce4eb] bg-white p-3.5"
                />
              ))}
            </div>
          </div>
        ) : isDashboardError ? (
          <Notice
            tone="error"
            small
            title="Không thể tải số liệu tổng quan điều phối"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{extractApiError(dashboardError).message}</span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void refetchDashboard()}
              >
                Thử lại
              </Button>
            </div>
          </Notice>
        ) : (
          <div className="flex flex-col justify-between gap-4 rounded-[12px] border-[1.5px] border-[#116f7c] bg-[#eef8f9]/60 p-5 sm:px-6 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
                  Lượt kết nối trực tiếp
                </h2>
                <StatusBadge
                  tone="info"
                  showDot={false}
                  label="Ngoài hệ thống lớp học"
                />
              </div>
              <p className="text-xs leading-[18px] text-[#52677d]">
                Số lượt mở khóa liên hệ 2 chiều giữa Phụ huynh/Học viên và Gia
                sư. Tách biệt hoàn toàn khỏi doanh thu, công nợ và lớp học.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:shrink-0">
              <div className="flex min-w-[132px] flex-col gap-0.5 rounded-[10px] border border-[#dce4eb] bg-white px-4 py-3">
                <p className="font-display text-2xl font-bold leading-8 tabular-nums text-[#116f7c]">
                  {(directConnections?.daMoKhoaTrongKy ?? 0).toLocaleString(
                    "vi-VN",
                  )}
                </p>
                <p className="text-xs font-medium leading-[18px] text-[#52677d]">
                  Mở khóa trong kỳ
                </p>
              </div>
              <div className="flex min-w-[132px] flex-col gap-0.5 rounded-[10px] border border-[#dce4eb] bg-white px-4 py-3">
                <p className="font-display text-2xl font-bold leading-8 tabular-nums text-[#172b4d]">
                  {(directConnections?.tongDaMoKhoa ?? 0).toLocaleString(
                    "vi-VN",
                  )}
                </p>
                <p className="text-xs font-medium leading-[18px] text-[#52677d]">
                  Lũy kế tổng
                </p>
              </div>
              <div className="flex min-w-[132px] flex-col gap-0.5 rounded-[10px] border border-[#dce4eb] bg-white px-4 py-3">
                <p className="font-display text-2xl font-bold leading-8 tabular-nums text-[#7a440a]">
                  {(directConnections?.dangChoPhanHoi ?? 0).toLocaleString(
                    "vi-VN",
                  )}
                </p>
                <p className="text-xs font-medium leading-[18px] text-[#52677d]">
                  Chờ phản hồi (48h)
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 4. Middle row */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          {/* Yêu cầu & lớp mới */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <div>
              <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
                Yêu cầu &amp; lớp mới
              </h2>
              <p className="text-xs leading-[18px] text-[#52677d]">
                {isMockingEnabled
                  ? "Yêu cầu mới · Lớp đã mở · 10 tuần gần nhất"
                  : "Thống kê tổng hợp theo dữ liệu hiện tại"}
              </p>
            </div>

            {isMockingEnabled ? (
              <>
                <div className="flex items-baseline justify-between gap-4">
                  <p className="font-display text-2xl font-bold leading-8 tabular-nums text-[#172b4d]">
                    86 yêu cầu
                  </p>
                  <p className="inline-flex items-center gap-1 text-xs font-semibold leading-[18px] text-[#116f7c]">
                    <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>+18,2% so với kỳ trước</span>
                  </p>
                </div>

                <div
                  className="h-[210px] w-full"
                  role="img"
                  aria-label="Biểu đồ yêu cầu mới và lớp đã mở theo tuần"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={WEEKLY_DATA}
                      margin={{ top: 18, right: 8, left: 0, bottom: 0 }}
                      barGap={4}
                    >
                      <CartesianGrid
                        vertical={false}
                        stroke="#d9e0e8"
                        strokeDasharray="0"
                      />
                      <XAxis
                        dataKey="week"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#52677d", fontSize: 12 }}
                        dy={6}
                      />
                      <YAxis
                        width={32}
                        domain={[0, 15]}
                        ticks={[0, 5, 10, 15]}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#52677d", fontSize: 12 }}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(234, 240, 245, 0.5)" }}
                        contentStyle={{
                          borderRadius: 8,
                          borderColor: "#dce4eb",
                          fontSize: 12,
                        }}
                      />
                      <Bar
                        dataKey="requests"
                        name="Yêu cầu mới"
                        fill="#6ba6b2"
                        barSize={14}
                        radius={[3, 3, 0, 0]}
                        isAnimationActive={false}
                      />
                      <Bar
                        dataKey="classes"
                        name="Lớp đã mở"
                        fill="#172b4d"
                        barSize={14}
                        radius={[3, 3, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex items-center gap-6 text-xs leading-[18px]">
                  <span className="inline-flex items-center gap-1.5 text-[#52677d]">
                    <span
                      className="h-2.5 w-2.5 rounded-full bg-[#6ba6b2]"
                      aria-hidden="true"
                    />
                    <span>Yêu cầu mới</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#172b4d]">
                    <span
                      className="h-2.5 w-2.5 rounded-full bg-[#172b4d]"
                      aria-hidden="true"
                    />
                    <span>Lớp đã mở</span>
                  </span>
                </div>
              </>
            ) : (
              <p className="rounded-[8px] border border-dashed border-[#dce4eb] bg-[#f8fafc] px-4 py-8 text-center text-xs text-[#52677d]">
                Chưa có dữ liệu biểu đồ theo tuần từ hệ thống.
              </p>
            )}
          </section>

          {/* Lịch học thử sắp tới */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
                Lịch học thử trong kỳ
              </h2>
              <Link
                href="/dieu-phoi/lich-hoc"
                className="text-xs font-semibold text-[#116f7c] hover:underline"
              >
                Mở lịch học
              </Link>
            </div>

            <div className="overflow-x-auto rounded-[10px] border border-[#dce4eb]">
              <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#dce4eb] bg-[#f1f5f9] text-[#52677d]">
                    <th
                      scope="col"
                      className="h-10 px-3.5 font-semibold text-[#172b4d]"
                    >
                      Lớp / Môn học
                    </th>
                    <th scope="col" className="h-10 px-3.5 font-semibold">
                      Gia sư
                    </th>
                    <th scope="col" className="h-10 px-3.5 font-semibold">
                      Thời gian
                    </th>
                    <th scope="col" className="h-10 px-3.5 font-semibold">
                      Trạng thái
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3e8f0]">
                  {upcomingTrials.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-3.5 py-6 text-center text-xs text-[#52677d]"
                      >
                        Không có buổi học thử nào trong khoảng thời gian đã
                        chọn.
                      </td>
                    </tr>
                  ) : (
                    upcomingTrials.map((row) => (
                      <tr key={row.id} className="hover:bg-[#f5f8fa]">
                        <td className="px-3.5 py-2.5 font-semibold text-[#172b4d]">
                          {row.studentSubject}
                        </td>
                        <td className="px-3.5 py-2.5 text-[#33465c]">
                          {row.tutor}
                        </td>
                        <td className="px-3.5 py-2.5 tabular-nums text-[#52677d]">
                          {row.time}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <StatusBadge
                            tone={row.confirmed ? "success" : "warning"}
                            label={row.status}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-5">
          {/* Cần bạn xử lý */}
          <section className="flex flex-col gap-4 rounded-[12px] border-[1.5px] border-[#116f7c] bg-[#eef8f9] p-6">
            <div>
              <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
                Cần bạn xử lý
              </h2>
              <p className="text-xs leading-[18px] text-[#52677d]">
                Ưu tiên hôm nay
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <ClipboardCheck
                  className="h-[18px] w-[18px] shrink-0 text-[#116f7c]"
                  aria-hidden="true"
                />
                <p className="flex-1 text-sm font-semibold leading-5 text-[#172b4d]">
                  {pendingTutorsCount} hồ sơ chờ xác minh
                </p>
                <StatusBadge
                  tone="info"
                  showDot={false}
                  label={String(pendingTutorsCount)}
                />
              </div>
              <p className="text-xs leading-[18px] text-[#52677d]">
                Ưu tiên kiểm tra bằng cấp, định danh và lịch khả dụng.
              </p>
              <Link
                href="/dieu-phoi/gia-su?tab=CHO_DUYET"
                className="w-fit text-xs font-semibold leading-[18px] text-[#116f7c] hover:underline"
              >
                Mở hàng đợi xác minh
              </Link>
            </div>

            <div className="h-px w-full bg-[#dce4eb]" />

            <div className="flex flex-col gap-1.5">
              <p className="text-sm font-semibold leading-5 text-[#172b4d]">
                {activeRequestsCount} yêu cầu đang xử lý
              </p>
              <p className="text-xs leading-[18px] text-[#52677d]">
                Mở danh sách yêu cầu để ghép gia sư và chốt lịch học thử.
              </p>
              <Link
                href="/dieu-phoi/yeu-cau"
                className="w-fit text-xs font-semibold leading-[18px] text-[#116f7c] hover:underline"
              >
                Mở danh sách yêu cầu
              </Link>
            </div>

            <div className="h-px w-full bg-[#dce4eb]" />

            <div className="flex flex-col gap-1.5">
              <p className="text-sm font-semibold leading-5 text-[#7a440a]">
                {pendingConfirmCount} buổi chờ PH xác nhận ·{" "}
                {pendingTutorUpdateCount} chờ gia sư cập nhật
              </p>
              <p className="text-xs leading-[18px] text-[#52677d]">
                {openDisputesCount > 0
                  ? `Có ${openDisputesCount} phản đối điểm danh cần xử lý ngay.`
                  : "Nhắc hoàn tất điểm danh trước khi chốt kỳ học phí."}
              </p>
            </div>
          </section>

          {/* Tiến độ kỳ */}
          <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
              Tiến độ {ky ? formatKyThang(ky).toLowerCase() : "tháng"}
            </h2>
            <div className="flex items-center justify-between">
              <span className="text-xs leading-[18px] text-[#52677d]">
                Lớp mới / mục tiêu
              </span>
              <span className="text-sm font-semibold tabular-nums leading-[22px] text-[#172b4d]">
                {targetDone} / {monthlyTarget}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-[4px] bg-[#ddf2f4]">
              <div
                className="h-full rounded-[4px] bg-[#116f7c]"
                style={{ width: `${targetPct}%` }}
              />
            </div>
            <p className="text-sm leading-[22px] text-[#33465c]">
              Đạt {targetPct}% · Còn {Math.max(0, monthlyTarget - targetDone)}{" "}
              lớp để hoàn thành mục tiêu.
            </p>
          </section>
        </div>
      </div>

      {/* 5. Bottom row */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1fr_340px]">
        <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
          <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
            Hoạt động gần đây
          </h2>
          {isMockingEnabled ? (
            <div className="flex flex-col gap-3.5 text-xs leading-[18px] text-[#52677d]">
              {RECENT_ACTIVITIES.map((act) => (
                <div key={act.title} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#116f7c]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-[#172b4d]">{act.title}</p>
                    <p>{act.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs leading-[18px] text-[#52677d]">
              Chưa có nhật ký hoạt động gần đây.
            </p>
          )}
        </section>

        <section className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
          <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
            Chất lượng vận hành
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <p className="font-display text-2xl font-bold leading-8 tabular-nums text-[#172b4d]">
                {isMockingEnabled ? "4,9/5" : "—"}
              </p>
              <p className="text-xs leading-[18px] text-[#52677d]">
                Hài lòng của gia đình
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <p className="font-display text-2xl font-bold leading-8 tabular-nums text-[#166534]">
                {confirmedRate.toFixed(0)}%
              </p>
              <p className="text-xs leading-[18px] text-[#52677d]">
                Buổi học đúng lịch
              </p>
            </div>
          </div>
          <div className="h-px w-full bg-[#dce4eb]" />
          <p className="text-xs leading-[18px] text-[#33465c]">
            {openDisputesCount > 0
              ? `${openDisputesCount} phản đối điểm danh đang mở cần theo dõi.`
              : "Không có phản đối điểm danh nghiêm trọng đang mở."}
          </p>
        </section>
      </div>
    </div>
  );
}
