"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { useProposalsFindMyInvitations, useTutorsFindMe } from "@/api/generated/peasyApi";
import { PhanHoiDeXuatGiaSu } from "@/api/generated/model";
import { useAuthSession } from "@/hooks/use-auth-session";
import { isMockingEnabled } from "@/mocks/init";
import { Button } from "@/components/ui/button";
import { formatDateTimeVN, formatKhungGioList } from "@/lib/matching-helpers";
import { MOCK_TUTOR_DETAILS, TRANG_THAI_GIA_SU_LABEL } from "@/lib/tutor-helpers";
import { gopKhungGio } from "@/lib/yeu-cau/data";
import { useLoiMoiGiaSuList } from "@/lib/yeu-cau/store";
import { cn } from "@/lib/utils";

const UPCOMING_LESSONS = [
  {
    time: "24/11 · 18:30",
    classStudent: "LP00824 · Hoàng Nam",
    topic: "Nhóm hạng tử",
    status: "Hôm nay",
    isToday: true,
  },
  {
    time: "25/11 · 17:00",
    classStudent: "LP00792 · Gia Bảo",
    topic: "Ôn tập phân số",
    status: "Đã xác nhận",
    isToday: false,
  },
  {
    time: "26/11 · 18:30",
    classStudent: "LP00824 · Hoàng Nam",
    topic: "Bài tập tổng hợp",
    status: "Đã xác nhận",
    isToday: false,
  },
  {
    time: "27/11 · 19:00",
    classStudent: "LP00771 · Minh Châu",
    topic: "Phương trình bậc nhất",
    status: "Đã xác nhận",
    isToday: false,
  },
];

export default function TutorOverviewPage() {
  const { user } = useAuthSession();
  const { data: meData } = useTutorsFindMe({
    query: { enabled: !isMockingEnabled },
  });
  const { data: invitationsData } = useProposalsFindMyInvitations(
    { page: 1, pageSize: 5, phanHoiGiaSu: PhanHoiDeXuatGiaSu.CHUA_PHAN_HOI },
    { query: { enabled: !isMockingEnabled } },
  );
  const mockInvitations = useLoiMoiGiaSuList("GS-001");

  const latestMockInv = useMemo(
    () => mockInvitations.find((i) => i.proposal.phanHoiGiaSu === "CHUA_PHAN_HOI") ?? mockInvitations[0],
    [mockInvitations],
  );
  const latestApiInv = invitationsData?.items?.[0];

  const tutor = useMemo(() => {
    if (!isMockingEnabled && meData && meData.ma) return meData;
    return MOCK_TUTOR_DETAILS[18];
  }, [meData]);

  const fullName = user?.hoTen ?? tutor.hoTen ?? "Nguyễn Minh Anh";
  const shortName = fullName.split(" ").slice(-2).join(" ");

  const [tasks, setTasks] = useState([
    { id: "t1", label: "Điểm danh LP00824 sau buổi học", done: false },
    { id: "t2", label: "Tải phiếu bài tập số 7", done: false },
    { id: "t3", label: "Cập nhật lịch rảnh tháng 12", done: true },
  ]);

  const toggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Breadcrumb */}
      <div className="text-xs font-medium text-[#52677d] flex items-center gap-1.5">
        <span>Gia sư</span>
        <span>/</span>
        <span className="font-semibold text-[#10213a]">Tổng quan</span>
      </div>

      {/* Greeting Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#10213a] tracking-tight">
            Chào {shortName}, một ngày dạy tốt!
          </h1>
          <p className="text-xs text-[#52677d]">
            Mã gia sư: <strong className="text-[#10213a]">{tutor.ma}</strong> · Trạng thái:{" "}
            <span className="font-semibold text-[#116f7c]">
              {TRANG_THAI_GIA_SU_LABEL[tutor.trangThai]}
            </span>
          </p>
        </div>

        <span className="rounded-lg border border-[#dce4eb] bg-white px-3.5 py-2 text-xs font-semibold text-[#33465c] shadow-xs">
          Thứ Ba, 24/11/2026
        </span>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-xl border border-[#dce4eb] bg-white p-5 shadow-xs space-y-1.5">
          <p className="text-xs font-medium text-[#52677d]">Buổi dạy tuần này</p>
          <p className="text-3xl font-extrabold text-[#10213a]">8</p>
          <p className="text-xs text-[#52677d]">6 buổi đã hoàn thành</p>
        </div>

        <div className="rounded-xl border border-[#dce4eb] bg-white p-5 shadow-xs space-y-1.5">
          <p className="text-xs font-medium text-[#52677d]">Lớp đang phụ trách</p>
          <p className="text-3xl font-extrabold text-[#10213a]">4</p>
          <p className="text-xs text-[#52677d]">32 buổi trong tháng 11</p>
        </div>

        <div className="rounded-xl border border-[#dce4eb] bg-white p-5 shadow-xs space-y-1.5">
          <p className="text-xs font-medium text-[#52677d]">Thù lao tạm tính</p>
          <p className="text-3xl font-extrabold text-[#10213a]">
            6.400.000 <span className="underline decoration-1 underline-offset-4">đ</span>
          </p>
          <p className="text-xs text-[#52677d]">Chi dự kiến 15/12/2026</p>
        </div>
      </div>

      {/* Main 2-column content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 cols */}
        <div className="lg:col-span-2 space-y-6">
          {/* Lịch dạy sắp tới */}
          <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#10213a]">Lịch dạy sắp tới</h2>

            <div className="overflow-x-auto rounded-lg border border-[#e5e7eb]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#f8fafc] border-b border-[#e5e7eb] text-[#52677d]">
                    <th className="py-2.5 px-4 font-semibold text-[#10213a]">Ngày / giờ</th>
                    <th className="py-2.5 px-4 font-semibold">Lớp &amp; học viên</th>
                    <th className="py-2.5 px-4 font-semibold">Nội dung</th>
                    <th className="py-2.5 px-4 font-semibold">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef2f6]">
                  {UPCOMING_LESSONS.map((lesson) => (
                    <tr key={`${lesson.time}-${lesson.classStudent}`}>
                      <td className="py-3 px-4 font-semibold text-[#10213a]">{lesson.time}</td>
                      <td className="py-3 px-4 text-[#33465c]">{lesson.classStudent}</td>
                      <td className="py-3 px-4 text-[#52677d]">{lesson.topic}</td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#33465c]">
                          <span
                            className={cn(
                              "h-2 w-2 rounded-full",
                              lesson.isToday ? "bg-[#116f7c]" : "bg-[#10b981]",
                            )}
                          />
                          {lesson.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <Link href="/gia-su/ho-so#lich-ranh">
                <Button variant="outline" className="border-[#dce4eb] text-[#33465c] font-semibold">
                  Xem lịch rảnh hàng tuần
                </Button>
              </Link>
            </div>
          </div>

          {/* Lời mời nhận lớp mới */}
          <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#10213a]">Lời mời nhận lớp mới</h2>
              <Link href="/gia-su/loi-moi" className="text-xs font-semibold text-[#116f7c] hover:underline">
                Xem tất cả →
              </Link>
            </div>

            {isMockingEnabled ? (
              latestMockInv ? (
                <>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-[#10213a]">
                      {latestMockInv.yeuCau.ma} · {latestMockInv.yeuCau.mon} lớp {latestMockInv.yeuCau.lop}
                    </p>
                    <p className="text-xs text-[#52677d]">
                      {latestMockInv.yeuCau.khuVuc} ·{" "}
                      {latestMockInv.yeuCau.form?.khungGio?.length
                        ? gopKhungGio(latestMockInv.yeuCau.form.khungGio)
                        : "Thứ 2, 6 · 18:30–20:00"}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="text-[#52677d]">Thù lao đề nghị</p>
                      <p className="text-sm font-bold text-[#10213a] mt-0.5">200.000 ₫ / 90 phút</p>
                    </div>
                    <div>
                      <p className="text-[#52677d]">Hạn phản hồi</p>
                      <p className="text-sm font-bold text-[#10213a] mt-0.5">
                        {latestMockInv.proposal.hanPhanHoiGiaSu ?? "24 giờ"}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#52677d] leading-relaxed">
                    {latestMockInv.yeuCau.form?.mucTieu ??
                      "Học viên cần củng cố kiến thức nền tảng. Kiểm tra kỹ lịch trước khi nhận."}
                  </p>

                  <div>
                    <Link href={`/gia-su/loi-moi/chi-tiet?id=${latestMockInv.proposal.id}`}>
                      <Button className="bg-[#116f7c] hover:bg-[#0e5c66] text-white font-semibold">
                        Xem lời mời
                      </Button>
                    </Link>
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#52677d]">Hiện chưa có lời mời nhận lớp mới.</p>
              )
            ) : latestApiInv ? (
              <>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#10213a]">
                    {latestApiInv.yeuCau.ma} · {latestApiInv.yeuCau.tenMonHoc} lớp {latestApiInv.yeuCau.khoiLop}
                  </p>
                  <p className="text-xs text-[#52677d]">
                    {latestApiInv.yeuCau.khuVucHoc ?? "Trực tuyến"} ·{" "}
                    {formatKhungGioList(latestApiInv.yeuCau.khungGioMongMuon)}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="text-[#52677d]">Thời lượng</p>
                    <p className="text-sm font-bold text-[#10213a] mt-0.5">
                      {latestApiInv.yeuCau.soBuoiMoiTuan} buổi/tuần · {latestApiInv.yeuCau.thoiLuongPhut} phút
                    </p>
                  </div>
                  <div>
                    <p className="text-[#52677d]">Hạn phản hồi</p>
                    <p className="text-sm font-bold text-[#10213a] mt-0.5">
                      {formatDateTimeVN(latestApiInv.hanPhanHoi)}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-[#52677d] leading-relaxed">{latestApiInv.yeuCau.mucTieu}</p>

                <div>
                  <Link href={`/gia-su/loi-moi/chi-tiet?id=${latestApiInv.id}`}>
                    <Button className="bg-[#116f7c] hover:bg-[#0e5c66] text-white font-semibold">
                      Xem lời mời
                    </Button>
                  </Link>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#52677d]">Hiện chưa có lời mời nhận lớp mới.</p>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Việc cần hoàn tất */}
          <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#10213a]">Việc cần hoàn tất</h2>

            <div className="rounded-lg bg-[#fff7de] border border-[#f3dfa2] p-3 text-xs text-[#80520b] space-y-0.5">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />1 báo cáo chưa gửi
              </p>
              <p className="text-[11px]">LP00824 · Buổi 7 · Hoàn tất trước 25/11.</p>
            </div>

            <div className="space-y-2.5">
              {tasks.map((task) => (
                <label
                  key={task.id}
                  className="flex items-center gap-2.5 text-xs text-[#33465c] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => toggleTask(task.id)}
                    className="h-4 w-4 rounded border-[#cbd5e1] accent-[#116f7c] cursor-pointer"
                  />
                  <span className={cn(task.done && "font-medium text-[#10213a]")}>
                    {task.label}
                  </span>
                </label>
              ))}
            </div>

            <Link href="/gia-su/ho-so#lich-ranh" className="block pt-1">
              <Button className="w-full bg-[#116f7c] hover:bg-[#0e5c66] text-white font-semibold">
                Cập nhật hồ sơ &amp; lịch rảnh
              </Button>
            </Link>
          </div>

          {/* Cập nhật gần đây */}
          <div className="rounded-xl border border-[#dce4eb] bg-white p-6 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-[#10213a]">Cập nhật gần đây</h2>
            <div className="space-y-3 text-xs">
              <div>
                <p className="font-semibold text-[#10213a]">✓ Gia đình đã xác nhận buổi 6</p>
                <p className="text-[#52677d]">Trần Thu Hà · LP00824 · 19/11</p>
              </div>
              <div>
                <p className="font-semibold text-[#10213a]">✓ Bảng kê tháng 10 đã chi</p>
                <p className="text-[#52677d]">6.000.000 ₫ · Đã đối chiếu · 15/11</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
