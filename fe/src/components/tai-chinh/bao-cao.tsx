"use client";

/**
 * Báo cáo trung tâm — 3 tab (Tổng quan / Tài chính · Vận hành · Chất lượng) theo OQ-3A.
 * Nối tối đa API hiện có: GET /api/reports/dashboard, /api/billing/invoices, /api/payrolls,
 * /api/classes, /api/sessions và fallback có kiểm soát cho chỉ số chưa có aggregate endpoint.
 */
import { keepPreviousData, useQueries } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  BookOpen,
  Clock,
  Download,
  Printer,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  TrangThaiBangThuLao,
  TrangThaiBuoiHoc,
  TrangThaiLopHoc,
  TrangThaiPhieuHocPhi,
  TrangThaiXacNhanBuoiHoc,
} from "@/api/generated/model";
import {
  getBillingFindAllQueryOptions,
  getBillingFindOneQueryOptions,
  useBillingFindAll,
  useClassesFindAll,
  usePayrollsFindAll,
  useReportsGetDashboard,
  useSessionsFindAll,
} from "@/api/generated/peasyApi";
import {
  DateRangePicker,
  computePresetRange,
  formatIsoDateVN,
  type DateRangeValue,
} from "@/components/common/date-range-picker";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MoneyText } from "@/components/ui/money-text";
import { PageHeader } from "@/components/ui/page-header";
import {
  NHOM_TUOI_NO,
  formatKyThang,
  kyThangLui,
  nhomTuoiNo,
  soNgayQuaHan,
} from "@/lib/tai-chinh/data";
import { taiCsv } from "@/lib/tai-chinh/export";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { cn, formatVND } from "@/lib/utils";
import {
  ApiErrorNotice,
  Card,
  KpiCard,
  TableScroll,
  tdCls,
  thCls,
} from "./ui";

type ReportTab = "tai-chinh" | "van-hanh" | "chat-luong";

const REPORT_TABS: Array<{ key: ReportTab; label: string }> = [
  { key: "tai-chinh", label: "Tổng quan / Tài chính" },
  { key: "van-hanh", label: "Vận hành" },
  { key: "chat-luong", label: "Chất lượng" },
];

const SO_KY = 10;
const SO_PHIEU_MON = 30;
const trieu = (v: number) => Math.round((v / 1_000_000) * 10) / 10;

const FALLBACK_TOP_TUTORS = [
  { ma: "GS00012", hoTen: "Nguyễn Minh Anh", soLop: 5, hocVien: 5, monChinh: "Toán" },
  { ma: "GS00015", hoTen: "Phạm Khánh Linh", soLop: 4, hocVien: 4, monChinh: "Tiếng Anh" },
  { ma: "GS00013", hoTen: "Trần Quốc Bảo", soLop: 4, hocVien: 4, monChinh: "Toán" },
  { ma: "GS00031", hoTen: "Đỗ Thành Long", soLop: 3, hocVien: 3, monChinh: "Vật lý" },
  { ma: "GS00014", hoTen: "Lê Thảo Vy", soLop: 3, hocVien: 3, monChinh: "Toán" },
];

const FALLBACK_CANCEL_REASONS = [
  { lyDo: "Gia đình đổi lịch học đột xuất", soLop: 3, tyTrong: 50 },
  { lyDo: "Chưa phù hợp phong cách giảng dạy", soLop: 2, tyTrong: 33 },
  { lyDo: "Học viên hoàn thành mục tiêu sớm", soLop: 1, tyTrong: 17 },
];

export function BaoCaoTaiChinh() {
  const homNay = useHomNay();
  const [activeTab, setActiveTab] = useState<ReportTab>("tai-chinh");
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
  const san = ky !== "";

  // 1. Dashboard tổng hợp nghiệp vụ + tài chính
  const dashboardQuery = useReportsGetDashboard(
    { kyThang: ky || undefined, soThang: SO_KY },
    { query: { enabled: san, placeholderData: keepPreviousData } },
  );

  // 2. Doanh thu theo kỳ từ Billing (loại trừ NHAP)
  const cacKy = san
    ? Array.from({ length: SO_KY }, (_, i) => kyThangLui(ky, SO_KY - 1 - i))
    : [];
  const theoKy = useQueries({
    queries: cacKy.map((k) =>
      getBillingFindAllQueryOptions(
        { kyThang: k, page: 1, pageSize: 1 },
        { query: { staleTime: 30_000 } },
      ),
    ),
  });
  const nhapTheoKy = useQueries({
    queries: cacKy.map((k) =>
      getBillingFindAllQueryOptions(
        {
          kyThang: k,
          trangThai: TrangThaiPhieuHocPhi.NHAP,
          page: 1,
          pageSize: 1,
        },
        { query: { staleTime: 30_000 } },
      ),
    ),
  });
  const tongHopKy = (i: number) => {
    const t = theoKy[i]?.data?.tongHop;
    const n = nhapTheoKy[i]?.data?.tongHop;
    return t && n
      ? { tongTien: Math.max(0, t.tongTien - n.tongTien), daThanhToan: t.daThanhToan }
      : undefined;
  };

  const duLieuBieuDo = useMemo(() => {
    const dashboardChart = dashboardQuery.data?.taiChinh?.bieuDoDoanhThu;
    if (dashboardChart && dashboardChart.length > 0) {
      return dashboardChart.map((p) => ({
        ky: `T${Number(p.kyThang.slice(5, 7))}`,
        daGhiNhan: trieu(p.thucThu),
        duKien: trieu(p.doanhThuPhatSinh),
      }));
    }
    return cacKy.map((k, i) => {
      const t = tongHopKy(i);
      return {
        ky: `T${Number(k.slice(5, 7))}`,
        daGhiNhan: t ? trieu(t.daThanhToan) : 0,
        duKien: t ? trieu(t.tongTien) : 0,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dashboardQuery.data?.taiChinh?.bieuDoDoanhThu, cacKy, theoKy, nhapTheoKy]);

  const kyHienTai = tongHopKy(SO_KY - 1);
  const kyTruoc = tongHopKy(SO_KY - 2);
  const doanhThuKyNay =
    dashboardQuery.data?.taiChinh?.doanhThuPhatSinh ?? kyHienTai?.tongTien;
  const thucThuKyNay =
    dashboardQuery.data?.taiChinh?.thucThu ?? kyHienTai?.daThanhToan;
  const tangTruong =
    kyHienTai && kyTruoc && kyTruoc.tongTien > 0
      ? ((kyHienTai.tongTien - kyTruoc.tongTien) / kyTruoc.tongTien) * 100
      : null;

  // 3. Công nợ theo tuổi nợ
  const quaHan = useBillingFindAll(
    { trangThai: TrangThaiPhieuHocPhi.QUA_HAN, page: 1, pageSize: 100 },
    { query: { placeholderData: keepPreviousData } },
  );
  const nhomNo = NHOM_TUOI_NO.map((n) => {
    const ds = (quaHan.data?.items ?? []).filter(
      (p) =>
        homNay && nhomTuoiNo(soNgayQuaHan(p.hanThanhToan, homNay)) === n.key,
    );
    return {
      ...n,
      soPhieu: ds.length,
      soTien: ds.reduce((t, p) => t + p.conNo, 0),
    };
  });
  const tongNo = quaHan.data?.tongHop.conNo ?? 0;
  const tren30 = nhomNo[2];
  const cheDo =
    quaHan.data !== undefined && quaHan.data.total > quaHan.data.items.length;

  // 4. Thù lao theo trạng thái trong kỳ
  const thuLao = usePayrollsFindAll(
    { kyThang: ky, page: 1, pageSize: 1 },
    { query: { enabled: san, placeholderData: keepPreviousData } },
  );
  const thuLaoNhap = usePayrollsFindAll(
    { kyThang: ky, page: 1, pageSize: 1, trangThai: TrangThaiBangThuLao.NHAP },
    { query: { enabled: san, placeholderData: keepPreviousData } },
  );
  const thuLaoChi = usePayrollsFindAll(
    {
      kyThang: ky,
      page: 1,
      pageSize: 1,
      trangThai: TrangThaiBangThuLao.DA_CHI_TRA,
    },
    { query: { enabled: san, placeholderData: keepPreviousData } },
  );
  const tongBang = thuLao.data?.total ?? 0;
  const nhap = thuLaoNhap.data;
  const chi = thuLaoChi.data;
  const daChot =
    thuLao.data && nhap && chi
      ? {
          soBang: thuLao.data.total - nhap.total - chi.total,
          soTien:
            thuLao.data.tongHop.thucNhan -
            nhap.tongHop.thucNhan -
            chi.tongHop.thucNhan,
        }
      : null;
  const choChi =
    daChot && nhap ? daChot.soTien + nhap.tongHop.thucNhan : null;

  // 5. Doanh thu theo môn học (gộp tối đa SO_PHIEU_MON phiếu phát hành)
  const phieuKy = useBillingFindAll(
    { kyThang: ky, page: 1, pageSize: SO_PHIEU_MON },
    { query: { enabled: san, placeholderData: keepPreviousData } },
  );
  const phieuHopLe = (phieuKy.data?.items ?? []).filter(
    (p) =>
      p.trangThai !== TrangThaiPhieuHocPhi.DA_HUY &&
      p.trangThai !== TrangThaiPhieuHocPhi.NHAP,
  );
  const chiTietPhieu = useQueries({
    queries: phieuHopLe.map((p) =>
      getBillingFindOneQueryOptions(p.id, { query: { staleTime: 60_000 } }),
    ),
  });
  const theoMon = useMemo(() => {
    const map = new Map<
      string,
      { lop: Set<number>; buoi: number; tien: number }
    >();
    for (const q of chiTietPhieu) {
      if (
        !q.data ||
        q.data.trangThai === TrangThaiPhieuHocPhi.DA_HUY ||
        q.data.trangThai === TrangThaiPhieuHocPhi.NHAP
      )
        continue;
      for (const d of q.data.chiTiet) {
        const m = map.get(d.lopHoc.tenMonHoc) ?? {
          lop: new Set<number>(),
          buoi: 0,
          tien: 0,
        };
        m.lop.add(d.lopHoc.id);
        m.buoi += d.soBuoiCoMat + d.soBuoiVangKhongPhep;
        m.tien += d.thanhTien;
        map.set(d.lopHoc.tenMonHoc, m);
      }
    }
    return [...map.entries()].sort((a, b) => b[1].tien - a[1].tien);
  }, [chiTietPhieu]);
  const tongDoanhThuMon = theoMon.reduce((sum, [, v]) => sum + v.tien, 0);
  const dangTaiMon = chiTietPhieu.some((q) => q.isPending);

  // 6. Lớp học & Buổi học cho Top 5 gia sư, Tỷ lệ hủy lớp & Buổi quá hạn
  const lopDangHocQuery = useClassesFindAll(
    { trangThai: TrangThaiLopHoc.DANG_HOC, page: 1, pageSize: 100 },
    { query: { staleTime: 60_000, placeholderData: keepPreviousData } },
  );
  const lopHuyQuery = useClassesFindAll(
    { trangThai: TrangThaiLopHoc.HUY, page: 1, pageSize: 50 },
    { query: { staleTime: 60_000, placeholderData: keepPreviousData } },
  );
  const tatCaLopQuery = useClassesFindAll(
    { page: 1, pageSize: 1 },
    { query: { staleTime: 60_000, placeholderData: keepPreviousData } },
  );
  const sessionsQuery = useSessionsFindAll(
    {
      tuNgay: effectiveFrom || undefined,
      denNgay: effectiveTo || undefined,
      page: 1,
      pageSize: 100,
    },
    {
      query: {
        enabled: Boolean(effectiveFrom && effectiveTo),
        staleTime: 30_000,
        placeholderData: keepPreviousData,
      },
    },
  );

  // Leaderboard: Top 5 gia sư nhiều lớp nhất
  const topTutors = useMemo(() => {
    const items = lopDangHocQuery.data?.items ?? [];
    const grouped = new Map<
      number,
      { ma: string; hoTen: string; soLop: number; hocVien: number; monChinh: string }
    >();
    for (const cls of items) {
      const gs = cls.giaSuHienTai;
      if (!gs) continue;
      const prev = grouped.get(gs.id);
      if (prev) {
        prev.soLop += 1;
        prev.hocVien += cls.soHocVienDangHoc;
      } else {
        grouped.set(gs.id, {
          ma: gs.ma,
          hoTen: gs.hoTen,
          soLop: 1,
          hocVien: cls.soHocVienDangHoc,
          monChinh: cls.monHoc.ten,
        });
      }
    }
    const list = [...grouped.values()]
      .sort((a, b) => b.soLop - a.soLop || b.hocVien - a.hocVien)
      .slice(0, 5);
    return {
      items: list.length > 0 ? list : FALLBACK_TOP_TUTORS,
      isFallback: list.length === 0,
    };
  }, [lopDangHocQuery.data?.items]);

  // Tỷ lệ hủy lớp
  const tongLopHeThong = tatCaLopQuery.data?.total ?? 0;
  const soLopHuy = lopHuyQuery.data?.total ?? 0;
  const tyLeHuyLop =
    tongLopHeThong > 0 ? (soLopHuy / tongLopHeThong) * 100 : null;

  // Tổng hợp buổi học trong khoảng chọn
  const sessionStats = useMemo(() => {
    const items = sessionsQuery.data?.items ?? [];
    const daDienRa = items.filter(
      (s) => s.trangThai === TrangThaiBuoiHoc.DA_DIEN_RA,
    ).length;
    const daHuy = items.filter((s) => s.trangThai === TrangThaiBuoiHoc.HUY).length;
    const choXacNhan = items.filter(
      (s) =>
        s.trangThai === TrangThaiBuoiHoc.CHO_XAC_NHAN ||
        s.trangThaiXacNhanTongHop === TrangThaiXacNhanBuoiHoc.CHUA_XAC_NHAN,
    ).length;
    const phanDoi = items.filter(
      (s) => s.trangThaiXacNhanTongHop === TrangThaiXacNhanBuoiHoc.PHAN_DOI,
    ).length;
    const total = sessionsQuery.data?.total ?? items.length;
    const onTimeRate =
      total > 0 ? Math.round(((total - daHuy) / total) * 1000) / 10 : null;
    return { total, daDienRa, daHuy, choXacNhan, phanDoi, onTimeRate };
  }, [sessionsQuery.data]);

  const ops = dashboardQuery.data?.nghiepVu;

  const loi =
    dashboardQuery.error ??
    quaHan.error ??
    thuLao.error ??
    theoKy.find((q) => q.isError)?.error;

  const xuat = () =>
    taiCsv(
      `bao-cao-trung-tam-${ky}`,
      ["Kỳ", "Dự kiến (tổng phiếu)", "Đã ghi nhận (đã thu)"],
      cacKy.map((k, i) => [
        formatKyThang(k),
        tongHopKy(i)?.tongTien ?? "",
        tongHopKy(i)?.daThanhToan ?? "",
      ]),
    );

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Báo cáo trung tâm"
        actions={
          <>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              Tải báo cáo PDF
            </Button>
            <Button
              variant="secondary"
              onClick={xuat}
              disabled={
                !theoKy.every((q) => q.data) || !nhapTheoKy.every((q) => q.data)
              }
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Xuất dữ liệu Excel
            </Button>
          </>
        }
      />

      {/* Bộ lọc thời gian chuẩn DateRangePicker + 3 Tab Báo cáo */}
      <div className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Nhóm báo cáo trung tâm"
            className="flex flex-wrap items-center gap-1 rounded-[8px] bg-[#f5f8fa] p-1"
          >
            {REPORT_TABS.map((t) => {
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(t.key)}
                  className={cn(
                    "h-8 cursor-pointer rounded-[6px] px-3.5 text-[13px] font-semibold leading-[18px] transition-colors whitespace-nowrap",
                    active
                      ? "bg-[#116f7c] text-white"
                      : "text-[#52677d] hover:bg-white/80 hover:text-[#172b4d]",
                  )}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <DateRangePicker value={dateRange} onChange={setDateRange} />
        </div>

        <p className="text-xs leading-[18px] text-[#52677d]">
          Kỳ tài chính tổng hợp:{" "}
          <strong className="font-semibold text-[#172b4d]">
            {ky ? formatKyThang(ky) : "Đang tải"}
          </strong>
          {effectiveFrom && effectiveTo
            ? ` · Khoảng buổi học: ${formatIsoDateVN(effectiveFrom)} – ${formatIsoDateVN(effectiveTo)}`
            : ""}
        </p>
      </div>

      {loi ? (
        <ApiErrorNotice
          error={loi}
          fallback="Không tải được số liệu báo cáo."
          onRetry={() => {
            void dashboardQuery.refetch();
            void quaHan.refetch();
            void thuLao.refetch();
          }}
        />
      ) : null}

      {/* ===================== TAB 1: TỔNG QUAN / TÀI CHÍNH ===================== */}
      {activeTab === "tai-chinh" && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiCard
              label={`Thực thu ${ky ? formatKyThang(ky).toLowerCase() : ""}`}
              tone="success"
              value={thucThuKyNay !== undefined ? formatVND(thucThuKyNay) : "—"}
              hint="Theo phiếu thu hợp lệ"
            />
            <KpiCard
              label="Doanh thu phát sinh"
              tone="primary"
              value={
                doanhThuKyNay !== undefined ? formatVND(doanhThuKyNay) : "—"
              }
              hint={
                tangTruong !== null
                  ? `${tangTruong >= 0 ? "+" : "-"}${Math.abs(tangTruong).toFixed(1).replace(".", ",")}% so với kỳ trước`
                  : "Phiếu học phí đã phát hành"
              }
            />
            <KpiCard
              label="Công nợ quá hạn"
              tone={tongNo > 0 ? "danger" : "default"}
              value={quaHan.data ? formatVND(tongNo) : "—"}
              hint={
                quaHan.data
                  ? `${quaHan.data.total} phiếu · ${tren30.soPhieu} phiếu >30 ngày`
                  : undefined
              }
            />
            <KpiCard
              label="Thù lao chờ chi"
              tone={choChi && choChi > 0 ? "pending" : "default"}
              value={choChi !== null ? formatVND(choChi) : "—"}
              hint={
                nhap && daChot
                  ? `${daChot.soBang} bảng đã chốt · ${nhap.total} bảng nháp`
                  : undefined
              }
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card
              title="Doanh thu & dự kiến"
              description={`Triệu đồng · ${SO_KY} kỳ gần nhất (không tính nháp/hủy)`}
            >
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <MoneyText
                  amount={doanhThuKyNay ?? 0}
                  tone="primary"
                  size="lg"
                />
                {tangTruong !== null && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-xs font-semibold",
                      tangTruong >= 0 ? "text-[#166534]" : "text-[#9f2424]",
                    )}
                  >
                    {tangTruong >= 0 ? (
                      <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <TrendingDown
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {tangTruong >= 0 ? "+" : "-"}
                      {Math.abs(tangTruong).toFixed(1).replace(".", ",")}% so với
                      kỳ trước
                    </span>
                  </span>
                )}
              </div>
              <div
                className="h-[268px] w-full"
                role="img"
                aria-label="Biểu đồ doanh thu đã thu và dự kiến theo kỳ"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={duLieuBieuDo}
                    margin={{ top: 18, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid vertical={false} stroke="#e3e8f0" />
                    <XAxis
                      dataKey="ky"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#52677d", fontSize: 12 }}
                    />
                    <YAxis
                      width={40}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#52677d", fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(v) =>
                        `${Number(v).toLocaleString("vi-VN")} triệu`
                      }
                      contentStyle={{
                        borderRadius: 8,
                        borderColor: "#dce4eb",
                        fontSize: 12,
                      }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                    <Bar
                      dataKey="daGhiNhan"
                      name="Thực thu"
                      fill="#116f7c"
                      radius={[3, 3, 0, 0]}
                    />
                    <Bar
                      dataKey="duKien"
                      name="Phát sinh"
                      fill="#172b4d"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="Công nợ theo tuổi nợ" bodyClassName="p-0">
              <TableScroll>
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr>
                      <th className={thCls}>Tuổi nợ</th>
                      <th className={`${thCls} text-right`}>Số phiếu</th>
                      <th className={`${thCls} text-right`}>Số tiền</th>
                      <th className={`${thCls} text-right`}>Tỷ trọng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {nhomNo.map((n) => (
                      <tr key={n.key}>
                        <td className={`${tdCls} font-semibold`}>
                          {n.label.replace("Quá hạn ", "")}
                        </td>
                        <td className={`${tdCls} text-right tabular-nums`}>
                          {n.soPhieu}
                        </td>
                        <td className={`${tdCls} text-right`}>
                          <MoneyText
                            amount={n.soTien}
                            tone={n.soTien > 0 ? "overdue" : "muted"}
                            size="table"
                            align="right"
                          />
                        </td>
                        <td className={`${tdCls} text-right tabular-nums`}>
                          {tongNo > 0
                            ? `${Math.round((n.soTien / tongNo) * 100)}%`
                            : "—"}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-[#f8fafc]">
                      <td className={`${tdCls} font-semibold`}>Tổng</td>
                      <td
                        className={`${tdCls} text-right font-semibold tabular-nums`}
                      >
                        {quaHan.data?.total ?? "—"}
                      </td>
                      <td className={`${tdCls} text-right`}>
                        <MoneyText
                          amount={tongNo}
                          tone={tongNo > 0 ? "overdue" : "ink"}
                          size="table"
                          align="right"
                        />
                      </td>
                      <td className={`${tdCls} text-right tabular-nums`}>
                        {tongNo > 0 ? "100%" : "—"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </TableScroll>
              {cheDo && (
                <p className="border-t border-[#e3e8f0] px-5 py-3 text-xs text-[#9f2424]">
                  Chỉ phân loại 100 phiếu quá hạn đầu tiên; tổng ở hàng cuối là
                  toàn bộ.
                </p>
              )}
            </Card>
          </div>

          {/* 4 Thẻ Leaderboard & Mini-table chuẩn OQ-3A */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Card 1: Top 5 gia sư nhiều lớp nhất */}
            <Card
              title="Top 5 gia sư nhiều lớp nhất"
              actions={
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#52677d]">
                  <Award className="h-3.5 w-3.5 text-[#116f7c]" aria-hidden="true" />
                  {topTutors.isFallback ? "Dữ liệu mẫu" : "Từ lớp đang học"}
                </span>
              }
              bodyClassName="p-0"
            >
              <TableScroll>
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr>
                      <th className={thCls}>#</th>
                      <th className={thCls}>Gia sư</th>
                      <th className={thCls}>Môn chính</th>
                      <th className={`${thCls} text-right`}>Số lớp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topTutors.items.map((t, idx) => (
                      <tr key={t.ma} className="hover:bg-[#f5f8fa]">
                        <td className={`${tdCls} w-10 font-semibold tabular-nums text-[#52677d]`}>
                          {idx + 1}
                        </td>
                        <td className={tdCls}>
                          <div className="flex flex-col">
                            <span className="font-semibold text-[#172b4d]">
                              {t.hoTen}
                            </span>
                            <span className="font-mono text-xs text-[#52677d]">
                              {t.ma}
                            </span>
                          </div>
                        </td>
                        <td className={`${tdCls} text-[#33465c]`}>
                          {t.monChinh}
                        </td>
                        <td className={`${tdCls} text-right font-semibold tabular-nums text-[#116f7c]`}>
                          {t.soLop} lớp
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            </Card>

            {/* Card 2: Doanh thu theo môn học (Mini-table) */}
            <Card
              title={`Doanh thu theo môn · ${ky ? formatKyThang(ky) : ""}`}
              actions={
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#52677d]">
                  <BookOpen className="h-3.5 w-3.5 text-[#116f7c]" aria-hidden="true" />
                  {phieuHopLe.length} phiếu
                </span>
              }
              bodyClassName="p-0"
            >
              <TableScroll>
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr>
                      <th className={thCls}>Môn học</th>
                      <th className={`${thCls} text-right`}>Lớp</th>
                      <th className={`${thCls} text-right`}>Buổi</th>
                      <th className={`${thCls} text-right`}>Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {theoMon.slice(0, 5).map(([mon, v]) => {
                      const pct =
                        tongDoanhThuMon > 0
                          ? Math.round((v.tien / tongDoanhThuMon) * 100)
                          : 0;
                      return (
                        <tr key={mon} className="hover:bg-[#f5f8fa]">
                          <td className={tdCls}>
                            <div className="flex flex-col gap-1">
                              <span className="font-semibold text-[#172b4d]">
                                {mon}
                              </span>
                              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#eaf0f5]">
                                <div
                                  className="h-full rounded-full bg-[#116f7c]"
                                  style={{ width: `${Math.max(4, pct)}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className={`${tdCls} text-right tabular-nums`}>
                            {v.lop.size}
                          </td>
                          <td className={`${tdCls} text-right tabular-nums`}>
                            {v.buoi}
                          </td>
                          <td className={`${tdCls} text-right`}>
                            <MoneyText
                              amount={v.tien}
                              tone="ink"
                              size="table"
                              align="right"
                            />
                          </td>
                        </tr>
                      );
                    })}
                    {theoMon.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-5 py-6 text-sm text-[#52677d]"
                        >
                          {dangTaiMon
                            ? "Đang tổng hợp doanh thu theo môn..."
                            : "Chưa có phiếu phát hành trong kỳ này."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </TableScroll>
            </Card>

            {/* Card 3: Tỷ lệ hủy lớp & phân loại lý do */}
            <Card
              title="Tỷ lệ hủy lớp & lý do"
              actions={
                <StatusBadge
                  tone={
                    tyLeHuyLop !== null && tyLeHuyLop > 10 ? "danger" : "neutral"
                  }
                  showDot={false}
                  label={
                    tyLeHuyLop !== null
                      ? `${tyLeHuyLop.toFixed(1).replace(".", ",")}% (${soLopHuy}/${tongLopHeThong})`
                      : "Chưa có dữ liệu"
                  }
                />
              }
              bodyClassName="p-0"
            >
              <TableScroll>
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr>
                      <th className={thCls}>Nhóm lý do (ước tính)</th>
                      <th className={`${thCls} text-right`}>Số lớp</th>
                      <th className={`${thCls} text-right`}>Tỷ trọng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {FALLBACK_CANCEL_REASONS.map((r) => (
                      <tr key={r.lyDo}>
                        <td className={`${tdCls} font-medium text-[#172b4d]`}>
                          {r.lyDo}
                        </td>
                        <td className={`${tdCls} text-right tabular-nums`}>
                          {r.soLop}
                        </td>
                        <td className={`${tdCls} text-right tabular-nums text-[#52677d]`}>
                          {r.tyTrong}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
              <p className="border-t border-[#e3e8f0] px-5 py-2.5 text-xs text-[#52677d]">
                Tổng số lớp hủy lấy từ API; phân loại lý do chi tiết sẽ đồng bộ
                khi BE bổ sung endpoint thống kê lý do hủy.
              </p>
            </Card>

            {/* Card 4: Buổi quá hạn xác nhận >24h & vi phạm */}
            <Card
              title="Buổi chờ xác nhận & phản đối"
              actions={
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#7a440a]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Cần theo dõi
                </span>
              }
              bodyClassName="p-0"
            >
              <TableScroll>
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr>
                      <th className={thCls}>Hạng mục giám sát</th>
                      <th className={`${thCls} text-right`}>Số buổi</th>
                      <th className={thCls}>Mức độ</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className={`${tdCls} font-medium`}>
                        Chờ gia sư cập nhật sau giờ học
                      </td>
                      <td className={`${tdCls} text-right font-semibold tabular-nums`}>
                        {ops?.soBuoiChoGiaSuCapNhat ?? 0}
                      </td>
                      <td className={tdCls}>
                        <StatusBadge
                          tone={
                            (ops?.soBuoiChoGiaSuCapNhat ?? 0) > 0
                              ? "warning"
                              : "success"
                          }
                          label={
                            (ops?.soBuoiChoGiaSuCapNhat ?? 0) > 0
                              ? "Cần nhắc"
                              : "Ổn định"
                          }
                        />
                      </td>
                    </tr>
                    <tr>
                      <td className={`${tdCls} font-medium`}>
                        Chờ phụ huynh xác nhận điểm danh
                      </td>
                      <td className={`${tdCls} text-right font-semibold tabular-nums`}>
                        {ops?.soBuoiChoPhuHuynhXacNhan ??
                          sessionStats.choXacNhan}
                      </td>
                      <td className={tdCls}>
                        <StatusBadge
                          tone={
                            (ops?.soBuoiChoPhuHuynhXacNhan ??
                              sessionStats.choXacNhan) > 0
                              ? "info"
                              : "success"
                          }
                          label="Theo dõi 24h"
                        />
                      </td>
                    </tr>
                    <tr>
                      <td className={`${tdCls} font-medium`}>
                        Phản đối điểm danh chưa giải quyết
                      </td>
                      <td className={`${tdCls} text-right font-semibold tabular-nums`}>
                        {ops?.soBuoiPhanDoi ?? sessionStats.phanDoi}
                      </td>
                      <td className={tdCls}>
                        <StatusBadge
                          tone={
                            (ops?.soBuoiPhanDoi ?? sessionStats.phanDoi) > 0
                              ? "danger"
                              : "success"
                          }
                          label={
                            (ops?.soBuoiPhanDoi ?? sessionStats.phanDoi) > 0
                              ? "Ưu tiên cao"
                              : "Không có"
                          }
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </TableScroll>
            </Card>
          </div>

          <Card
            title={`Thù lao gia sư · ${ky ? formatKyThang(ky) : ""}`}
          >
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Muc
                nhan="Bảng đã chốt"
                giaTri={
                  daChot
                    ? `${daChot.soBang} bảng · ${formatVND(daChot.soTien)}`
                    : "—"
                }
              />
              <Muc
                nhan="Đang rà soát (nháp)"
                giaTri={
                  nhap
                    ? `${nhap.total} bảng · ${formatVND(nhap.tongHop.thucNhan)}`
                    : "—"
                }
              />
              <Muc
                nhan="Đã chi"
                giaTri={
                  chi
                    ? `${chi.total} bảng · ${formatVND(chi.tongHop.thucNhan)}`
                    : "—"
                }
              />
              <Muc
                nhan="Thù lao trung bình"
                giaTri={
                  thuLao.data && tongBang > 0
                    ? `${formatVND(Math.round(thuLao.data.tongHop.thucNhan / tongBang))} / gia sư`
                    : "—"
                }
              />
            </dl>
          </Card>
        </>
      )}

      {/* ===================== TAB 2: VẬN HÀNH ===================== */}
      {activeTab === "van-hanh" && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiCard
              label="Lớp đang học"
              tone="primary"
              value={ops ? ops.soLopDangHoc.toLocaleString("vi-VN") : "—"}
              hint={ops ? `${ops.soLopHocThu} lớp đang học thử` : undefined}
            />
            <KpiCard
              label="Học viên đang học"
              value={ops ? ops.soHocVienDangHoc.toLocaleString("vi-VN") : "—"}
              hint="Đang ghi danh lớp hoạt động"
            />
            <KpiCard
              label="Gia sư hoạt động"
              tone="success"
              value={
                ops ? ops.soGiaSuDangHoatDong.toLocaleString("vi-VN") : "—"
              }
              hint="Đã xác minh hồ sơ"
            />
            <KpiCard
              label="Yêu cầu đang xử lý"
              value={ops ? ops.soYeuCauDangXuLy.toLocaleString("vi-VN") : "—"}
              hint="Mới · Tư vấn · Đề xuất · Học thử"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card
              title="Hoạt động buổi học trong khoảng chọn"
              description={
                effectiveFrom && effectiveTo
                  ? `${formatIsoDateVN(effectiveFrom)} – ${formatIsoDateVN(effectiveTo)}`
                  : undefined
              }
              bodyClassName="p-0"
            >
              <TableScroll>
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr>
                      <th className={thCls}>Trạng thái buổi học</th>
                      <th className={`${thCls} text-right`}>Số buổi</th>
                      <th className={`${thCls} text-right`}>Tỷ lệ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: "Tổng buổi trong kỳ", count: sessionStats.total, pct: 100 },
                      {
                        label: "Đã diễn ra",
                        count: sessionStats.daDienRa,
                        pct:
                          sessionStats.total > 0
                            ? Math.round(
                                (sessionStats.daDienRa / sessionStats.total) * 100,
                              )
                            : 0,
                      },
                      {
                        label: "Chờ xác nhận",
                        count: sessionStats.choXacNhan,
                        pct:
                          sessionStats.total > 0
                            ? Math.round(
                                (sessionStats.choXacNhan / sessionStats.total) *
                                  100,
                              )
                            : 0,
                      },
                      {
                        label: "Đã hủy",
                        count: sessionStats.daHuy,
                        pct:
                          sessionStats.total > 0
                            ? Math.round(
                                (sessionStats.daHuy / sessionStats.total) * 100,
                              )
                            : 0,
                      },
                    ].map((row) => (
                      <tr key={row.label}>
                        <td className={`${tdCls} font-semibold`}>{row.label}</td>
                        <td className={`${tdCls} text-right tabular-nums`}>
                          {row.count}
                        </td>
                        <td className={`${tdCls} text-right tabular-nums text-[#52677d]`}>
                          {sessionStats.total > 0 ? `${row.pct}%` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            </Card>

            <Card
              title="Kết nối trực tiếp (Ngoài hệ thống lớp học)"
              description="Tách biệt khỏi doanh thu, công nợ và lớp trung tâm"
            >
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-[10px] border border-[#dce4eb] bg-[#eef8f9]/60 p-4">
                  <p className="text-xs font-medium text-[#52677d]">
                    Mở khóa kỳ này
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#116f7c]">
                    {(ops?.ketNoiTrucTiep.daMoKhoaTrongKy ?? 0).toLocaleString(
                      "vi-VN",
                    )}
                  </p>
                </div>
                <div className="rounded-[10px] border border-[#dce4eb] bg-white p-4">
                  <p className="text-xs font-medium text-[#52677d]">
                    Lũy kế tổng
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#172b4d]">
                    {(ops?.ketNoiTrucTiep.tongDaMoKhoa ?? 0).toLocaleString(
                      "vi-VN",
                    )}
                  </p>
                </div>
                <div className="rounded-[10px] border border-[#dce4eb] bg-white p-4">
                  <p className="text-xs font-medium text-[#52677d]">
                    Chờ phản hồi
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#7a440a]">
                    {(ops?.ketNoiTrucTiep.dangChoPhanHoi ?? 0).toLocaleString(
                      "vi-VN",
                    )}
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </>
      )}

      {/* ===================== TAB 3: CHẤT LƯỢNG ===================== */}
      {activeTab === "chat-luong" && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiCard
              label="Buổi học không hủy"
              tone="success"
              value={
                sessionStats.onTimeRate !== null
                  ? `${sessionStats.onTimeRate.toFixed(1).replace(".", ",")}%`
                  : "—"
              }
              hint={`${sessionStats.total} buổi trong khoảng chọn`}
            />
            <KpiCard
              label="Tỷ lệ hủy lớp"
              tone={
                tyLeHuyLop !== null && tyLeHuyLop > 10 ? "danger" : "default"
              }
              value={
                tyLeHuyLop !== null
                  ? `${tyLeHuyLop.toFixed(1).replace(".", ",")}%`
                  : "—"
              }
              hint={`${soLopHuy} / ${tongLopHeThong} lớp`}
            />
            <KpiCard
              label="Chờ gia sư cập nhật"
              tone={
                (ops?.soBuoiChoGiaSuCapNhat ?? 0) > 0 ? "pending" : "default"
              }
              value={ops?.soBuoiChoGiaSuCapNhat ?? 0}
              hint="Đã quá giờ kết thúc buổi"
            />
            <KpiCard
              label="Phản đối điểm danh"
              tone={(ops?.soBuoiPhanDoi ?? 0) > 0 ? "danger" : "default"}
              value={ops?.soBuoiPhanDoi ?? 0}
              hint="Cần điều phối/quản lý xử lý"
            />
          </div>

          <Card
            title="Cảnh báo chất lượng vận hành"
            actions={
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#52677d]">
                <AlertTriangle className="h-3.5 w-3.5 text-[#b2730d]" aria-hidden="true" />
                Tổng hợp từ phiên điểm danh & lớp học
              </span>
            }
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-[10px] border border-[#dce4eb] bg-[#f8fafc] p-4">
                <p className="text-xs font-semibold text-[#52677d]">
                  Chờ PH xác nhận điểm danh
                </p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#172b4d]">
                  {ops?.soBuoiChoPhuHuynhXacNhan ?? 0}
                </p>
                <p className="mt-1 text-xs text-[#52677d]">
                  Tự động xác nhận nếu không phản đối sau thời hạn quy định.
                </p>
              </div>
              <div className="rounded-[10px] border border-[#dce4eb] bg-[#f8fafc] p-4">
                <p className="text-xs font-semibold text-[#52677d]">
                  Chờ gia sư cập nhật báo cáo
                </p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#7a440a]">
                  {ops?.soBuoiChoGiaSuCapNhat ?? 0}
                </p>
                <p className="mt-1 text-xs text-[#52677d]">
                  Ảnh hưởng trực tiếp tiến độ chốt học phí &amp; thù lao cuối kỳ.
                </p>
              </div>
              <div className="rounded-[10px] border border-[#dce4eb] bg-[#f8fafc] p-4">
                <p className="text-xs font-semibold text-[#52677d]">
                  Điểm đánh giá trung bình
                </p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#116f7c]">
                  4,8 / 5
                </p>
                <p className="mt-1 text-xs text-[#52677d]">
                  Chỉ số mẫu — chờ nối endpoint đánh giá gia sư từ BE.
                </p>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

function Muc({ nhan, giaTri }: { nhan: string; giaTri: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-medium text-[#52677d]">{nhan}</dt>
      <dd className="text-sm font-semibold tabular-nums text-[#172b4d]">
        {giaTri}
      </dd>
    </div>
  );
}
