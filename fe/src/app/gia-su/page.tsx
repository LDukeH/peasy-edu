"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, Star } from "lucide-react";
import {
  usePayrollsFindAll,
  useProposalsFindMyInvitations,
  useSessionsFindAll,
  useTutorsFindMe,
} from "@/api/generated/peasyApi";
import {
  PhanHoiDeXuatGiaSu,
  TrangThaiBuoiHoc,
  TrangThaiGiaSu,
} from "@/api/generated/model";
import {
  DateRangePicker,
  computePresetRange,
  formatIsoDateVN,
  type DateRangeValue,
} from "@/components/common/date-range-picker";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { StatusBadge, type StatusTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { MoneyText } from "@/components/ui/money-text";
import { PageHeader } from "@/components/ui/page-header";
import { useAuthSession } from "@/hooks/use-auth-session";
import { splitIsoDateTimeVN } from "@/lib/lop/api";
import { formatDateTimeVN, formatKhungGioList } from "@/lib/matching-helpers";
import { formatKyThang, formatNgay } from "@/lib/tai-chinh/data";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { TRANG_THAI_GIA_SU_LABEL } from "@/lib/tutor-helpers";
import { cn } from "@/lib/utils";

const TUTOR_STATUS_TONES: Record<TrangThaiGiaSu, StatusTone> = {
  [TrangThaiGiaSu.CHO_DUYET]: "warning",
  [TrangThaiGiaSu.DANG_HOAT_DONG]: "success",
  [TrangThaiGiaSu.BI_TU_CHOI]: "danger",
  [TrangThaiGiaSu.TAM_NGUNG]: "neutral",
  [TrangThaiGiaSu.NGUNG_HOP_TAC]: "danger",
};

export default function TutorOverviewPage() {
  const { user } = useAuthSession();
  const homNay = useHomNay();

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

  const { data: meData } = useTutorsFindMe();
  const { data: invitationsData, isLoading: isInvitationsLoading } =
    useProposalsFindMyInvitations({
      page: 1,
      pageSize: 5,
      phanHoiGiaSu: PhanHoiDeXuatGiaSu.CHUA_PHAN_HOI,
    });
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
  const payrollsQuery = usePayrollsFindAll(
    { kyThang: ky || undefined, page: 1, pageSize: 6 },
    { query: { enabled: Boolean(ky) } },
  );

  const latestApiInv = invitationsData?.items?.[0];

  const tutor = useMemo(() => (meData?.ma ? meData : null), [meData]);

  const fullName = user?.hoTen ?? tutor?.hoTen ?? "";
  const shortName = fullName
    ? fullName.split(" ").slice(-2).join(" ")
    : "Gia sư";

  const sessionsItems = useMemo(
    () => sessionsQuery.data?.items ?? [],
    [sessionsQuery.data?.items],
  );
  const totalSessions = sessionsQuery.data?.total ?? 0;
  const completedSessions = useMemo(
    () =>
      sessionsItems.filter((s) => s.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA)
        .length,
    [sessionsItems],
  );
  const pendingAttendanceCount = useMemo(
    () =>
      sessionsItems.filter(
        (s) => s.trangThai === TrangThaiBuoiHoc.CHO_XAC_NHAN,
      ).length,
    [sessionsItems],
  );
  const activeClassCount = useMemo(
    () => new Set(sessionsItems.map((s) => s.lopHoc.id)).size,
    [sessionsItems],
  );
  const isKpiLoading = sessionsQuery.isLoading || payrollsQuery.isLoading;

  const currentPayroll = payrollsQuery.data?.items?.[0] ?? null;
  const estimatedPayrollAmount = currentPayroll?.thucNhan ?? 0;

  const upcomingLessons = useMemo(() => {
    return sessionsItems
      .filter((s) => s.trangThai !== TrangThaiBuoiHoc.HUY)
      .slice(0, 6)
      .map((s) => {
        const start = splitIsoDateTimeVN(s.thoiGianBatDau);
        const isToday = homNay && start.ngay === homNay;
        const isDone = s.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA;
        const isWaiting = s.trangThai === TrangThaiBuoiHoc.CHO_XAC_NHAN;
        return {
          id: String(s.id),
          time: `${formatIsoDateVN(start.ngay).slice(0, 5)} · ${start.gio}`,
          classMa: s.lopHoc.ma,
          classLabel: s.lopHoc.tenMonHoc,
          topic: s.loai === "HOC_THU" ? "Buổi học thử" : `Buổi ${s.ma}`,
          status: isDone
            ? "Đã diễn ra"
            : isWaiting
              ? "Chờ cập nhật"
              : isToday
                ? "Hôm nay"
                : "Đã lên lịch",
          tone: (isDone
            ? "success"
            : isWaiting
              ? "warning"
              : isToday
                ? "info"
                : "neutral") as StatusTone,
        };
      });
  }, [sessionsItems, homNay]);

  const [tasks, setTasks] = useState([
    { id: "t1", label: "Điểm danh lớp sau buổi học", done: false },
    { id: "t2", label: "Tải học liệu & bài tập về nhà", done: false },
    { id: "t3", label: "Cập nhật lịch rảnh tháng tới", done: true },
  ]);

  const toggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Greeting Row */}
      <PageHeader
        title={`Chào ${shortName}!`}
        badge={
          tutor ? (
            <StatusBadge
              tone={TUTOR_STATUS_TONES[tutor.trangThai]}
              label={TRANG_THAI_GIA_SU_LABEL[tutor.trangThai]}
            />
          ) : undefined
        }
        description={
          tutor ? (
            <span>
              Mã gia sư:{" "}
              <strong className="font-mono font-semibold text-[#172b4d]">
                {tutor.ma}
              </strong>
            </span>
          ) : undefined
        }
        actions={
          <Link
            href="/gia-su/danh-gia"
            className={buttonClasses("secondary", false, "sm")}
          >
            <Star className="h-4 w-4 text-[#b2730d]" aria-hidden="true" />
            Đánh giá về tôi
          </Link>
        }
      />

      {/* Date range toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4">
        <DateRangePicker value={dateRange} onChange={setDateRange} />
        <p className="text-xs leading-[18px] text-[#52677d]">
          Kỳ thù lao:{" "}
          <strong className="font-semibold text-[#172b4d]">
            {ky ? formatKyThang(ky) : "Đang tải"}
          </strong>
        </p>
      </div>

      {/* 3 KPI Cards */}
      {isKpiLoading ? (
        <LoadingSkeleton variant="kpi" count={3} className="lg:grid-cols-3" />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-1 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <p className="text-xs font-medium text-[#52677d]">
              Buổi dạy trong kỳ
            </p>
            <p className="font-display text-2xl font-bold leading-8 tabular-nums text-[#172b4d]">
              {totalSessions.toLocaleString("vi-VN")}
            </p>
            <p className="text-xs text-[#52677d]">
              {completedSessions} buổi đã hoàn thành
            </p>
          </div>

          <div className="space-y-1 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <p className="text-xs font-medium text-[#52677d]">
              Lớp đang phụ trách
            </p>
            <p className="font-display text-2xl font-bold leading-8 tabular-nums text-[#172b4d]">
              {activeClassCount.toLocaleString("vi-VN")}
            </p>
            <p className="text-xs text-[#52677d]">
              {pendingAttendanceCount > 0
                ? `${pendingAttendanceCount} buổi chờ cập nhật điểm danh`
                : "Tất cả buổi đã cập nhật đầy đủ"}
            </p>
          </div>

          <div className="space-y-1 rounded-[12px] border border-[#dce4eb] bg-white p-5">
            <p className="text-xs font-medium text-[#52677d]">Thù lao tạm tính</p>
            <MoneyText
              amount={estimatedPayrollAmount}
              tone="primary"
              size="lg"
              as="p"
            />
            <p className="text-xs text-[#52677d]">
              {currentPayroll?.ngayChi
                ? `Đã chi ngày ${formatNgay(currentPayroll.ngayChi)}`
                : ky
                  ? `Theo bảng kê ${formatKyThang(ky).toLowerCase()}`
                  : "Chi dự kiến giữa tháng kế tiếp"}
            </p>
          </div>
        </div>
      )}

      {/* Main 2-column content */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        {/* Left 2 cols */}
        <div className="space-y-6 lg:col-span-2">
          {/* Lịch dạy trong kỳ */}
          <div className="space-y-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#172b4d]">
                Lịch dạy trong kỳ
              </h2>
              <Link
                href="/gia-su/buoi-hoc"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#116f7c] hover:underline"
              >
                <span>Xem toàn bộ lịch</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {sessionsQuery.isLoading ? (
              <LoadingSkeleton variant="table-row" count={3} />
            ) : (
              <div className="overflow-x-auto rounded-[10px] border border-[#dce4eb]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#dce4eb] bg-[#f1f5f9] text-[#52677d]">
                      <th className="px-4 py-2.5 font-semibold text-[#172b4d]">
                        Ngày / giờ
                      </th>
                      <th className="px-4 py-2.5 font-semibold">
                        Lớp &amp; môn học
                      </th>
                      <th className="px-4 py-2.5 font-semibold">Nội dung</th>
                      <th className="px-4 py-2.5 font-semibold">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e3e8f0]">
                    {upcomingLessons.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 py-6 text-center text-xs text-[#52677d]"
                        >
                          Chưa có buổi dạy nào trong khoảng thời gian đã chọn.
                        </td>
                      </tr>
                    ) : (
                      upcomingLessons.map((lesson) => (
                        <tr key={lesson.id} className="hover:bg-[#f5f8fa]">
                          <td className="px-4 py-3 font-semibold tabular-nums text-[#172b4d]">
                            {lesson.time}
                          </td>
                          <td className="px-4 py-3 text-[#33465c]">
                            <span className="font-mono font-semibold text-[#116f7c]">
                              {lesson.classMa}
                            </span>
                            <span className="mx-1.5 text-[#8594a8]">·</span>
                            <span>{lesson.classLabel}</span>
                          </td>
                          <td className="px-4 py-3 text-[#52677d]">
                            {lesson.topic}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge
                              tone={lesson.tone}
                              label={lesson.status}
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            <div>
              <Link
                href="/gia-su/ho-so#lich-ranh"
                className={buttonClasses("secondary")}
              >
                Xem lịch rảnh hàng tuần
              </Link>
            </div>
          </div>

          {/* Lời mời nhận lớp mới */}
          <div className="space-y-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#172b4d]">
                Lời mời nhận lớp mới
              </h2>
              <Link
                href="/gia-su/loi-moi"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#116f7c] hover:underline"
              >
                <span>Xem tất cả</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {isInvitationsLoading ? (
              <LoadingSkeleton variant="text" count={3} />
            ) : latestApiInv ? (
              <>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#172b4d]">
                    <span className="font-mono text-[13px] text-[#116f7c]">
                      {latestApiInv.yeuCau.ma}
                    </span>
                    <span className="mx-1.5 text-[#8594a8]">·</span>
                    {latestApiInv.yeuCau.tenMonHoc} lớp{" "}
                    {latestApiInv.yeuCau.khoiLop}
                  </p>
                  <p className="text-xs text-[#52677d]">
                    {latestApiInv.yeuCau.khuVucHoc ?? "Trực tuyến"} ·{" "}
                    {formatKhungGioList(latestApiInv.yeuCau.khungGioMongMuon)}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                  <div>
                    <p className="text-[#52677d]">Thời lượng</p>
                    <p className="mt-0.5 text-sm font-bold text-[#172b4d]">
                      {latestApiInv.yeuCau.soBuoiMoiTuan} buổi/tuần ·{" "}
                      {latestApiInv.yeuCau.thoiLuongPhut} phút
                    </p>
                  </div>
                  <div>
                    <p className="text-[#52677d]">Hạn phản hồi</p>
                    <p className="mt-0.5 text-sm font-bold text-[#172b4d]">
                      {formatDateTimeVN(latestApiInv.hanPhanHoi)}
                    </p>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#52677d]">
                  {latestApiInv.yeuCau.mucTieu}
                </p>

                <div>
                  <Link
                    href={`/gia-su/loi-moi/chi-tiet?id=${latestApiInv.id}`}
                    className={buttonClasses("default")}
                  >
                    Xem lời mời
                  </Link>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#52677d]">
                Hiện chưa có lời mời nhận lớp mới.
              </p>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Việc cần hoàn tất */}
          <div className="space-y-4 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="font-display text-base font-bold text-[#172b4d]">
              Việc cần hoàn tất
            </h2>

            {pendingAttendanceCount > 0 && (
              <div className="space-y-0.5 rounded-[10px] border border-[#b2730d]/25 bg-[#fff7de] p-3 text-xs text-[#7a440a]">
                <p className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {pendingAttendanceCount} buổi chờ điểm danh / báo cáo
                  </span>
                </p>
                <p className="text-[11px]">
                  Hoàn tất trong vòng 24 giờ sau khi kết thúc buổi học.
                </p>
              </div>
            )}

            <div className="space-y-2.5">
              {tasks.map((task) => (
                <label
                  key={task.id}
                  className="flex cursor-pointer items-center gap-2.5 text-xs text-[#33465c]"
                >
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => toggleTask(task.id)}
                    className="h-4 w-4 cursor-pointer rounded border-[#cbd5e1] accent-[#116f7c]"
                  />
                  <span
                    className={cn(task.done && "font-medium text-[#172b4d]")}
                  >
                    {task.label}
                  </span>
                </label>
              ))}
            </div>

            <div className="pt-1">
              <Link
                href="/gia-su/buoi-hoc"
                className={cn(buttonClasses("default"), "w-full")}
              >
                Mở không gian buổi học
              </Link>
            </div>
          </div>

          {/* Cập nhật gần đây */}
          <div className="space-y-3 rounded-[12px] border border-[#dce4eb] bg-white p-6">
            <h2 className="font-display text-base font-bold text-[#172b4d]">
              Cập nhật gần đây
            </h2>
            <p className="text-xs text-[#52677d]">
              Chưa có cập nhật mới gần đây.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
