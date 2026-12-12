"use client";

/**
 * Kế toán · Báo cáo (Figma "Kế toán · Báo cáo").
 * Số liệu dựng từ GET /api/billing/invoices (tongHop theo từng kỳ) và /api/payrolls.
 * Chưa có endpoint doanh thu theo môn học → khối "Theo môn học" của Figma chưa làm.
 */
import { keepPreviousData, useQueries } from "@tanstack/react-query";
import { useState } from "react";
import { Download, Printer } from "lucide-react";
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
import { TrangThaiBangThuLao, TrangThaiPhieuHocPhi } from "@/api/generated/model";
import {
  getBillingFindAllQueryOptions,
  getBillingFindOneQueryOptions,
  useBillingFindAll,
  usePayrollsFindAll,
} from "@/api/generated/peasyApi";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import {
  NHOM_TUOI_NO,
  formatKyThang,
  kyThangLui,
  kyThangTruoc,
  nhomTuoiNo,
  soNgayQuaHan,
} from "@/lib/tai-chinh/data";
import { taiCsv } from "@/lib/tai-chinh/export";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { formatVND } from "@/lib/utils";
import {
  ApiErrorNotice,
  Card,
  KpiCard,
  KyThangSelect,
  TableScroll,
  tdCls,
  thCls,
} from "./ui";

const SO_KY = 10;
const SO_PHIEU_MON = 30;
const trieu = (v: number) => Math.round((v / 1_000_000) * 10) / 10;

export function BaoCaoTaiChinh() {
  const homNay = useHomNay();
  const [kyChon, setKyChon] = useState<string | null>(null);
  const ky = kyChon ?? (homNay ? kyThangTruoc(homNay) : "");
  const san = ky !== "";

  // Doanh thu theo kỳ: đã ghi nhận (daThanhToan) và dự kiến (tongTien) cho SO_KY kỳ gần nhất.
  const cacKy = san ? Array.from({ length: SO_KY }, (_, i) => kyThangLui(ky, SO_KY - 1 - i)) : [];
  const theoKy = useQueries({
    queries: cacKy.map((k) =>
      getBillingFindAllQueryOptions({ kyThang: k, page: 1, pageSize: 1 }, { query: { staleTime: 30_000 } }),
    ),
  });
  // Phiếu nháp chưa phát hành nên không phải doanh thu dự kiến: trừ ra khỏi tổng từng kỳ.
  const nhapTheoKy = useQueries({
    queries: cacKy.map((k) =>
      getBillingFindAllQueryOptions(
        { kyThang: k, trangThai: TrangThaiPhieuHocPhi.NHAP, page: 1, pageSize: 1 },
        { query: { staleTime: 30_000 } },
      ),
    ),
  });
  const tongHopKy = (i: number) => {
    const t = theoKy[i]?.data?.tongHop;
    const n = nhapTheoKy[i]?.data?.tongHop;
    return t && n ? { tongTien: t.tongTien - n.tongTien, daThanhToan: t.daThanhToan } : undefined;
  };
  const duLieuBieuDo = cacKy.map((k, i) => {
    const t = tongHopKy(i);
    return {
      ky: `T${Number(k.slice(5, 7))}`,
      daGhiNhan: t ? trieu(t.daThanhToan) : 0,
      duKien: t ? trieu(t.tongTien) : 0,
    };
  });
  const kyHienTai = tongHopKy(SO_KY - 1);
  const kyTruoc = tongHopKy(SO_KY - 2);
  const tangTruong =
    kyHienTai && kyTruoc && kyTruoc.tongTien > 0
      ? ((kyHienTai.tongTien - kyTruoc.tongTien) / kyTruoc.tongTien) * 100
      : null;

  // Công nợ theo tuổi nợ: mọi phiếu QUA_HAN (BE trả tối đa 100 phiếu mỗi trang).
  const quaHan = useBillingFindAll(
    { trangThai: TrangThaiPhieuHocPhi.QUA_HAN, page: 1, pageSize: 100 },
    { query: { placeholderData: keepPreviousData } },
  );
  const nhomNo = NHOM_TUOI_NO.map((n) => {
    const ds = (quaHan.data?.items ?? []).filter(
      (p) => homNay && nhomTuoiNo(soNgayQuaHan(p.hanThanhToan, homNay)) === n.key,
    );
    return { ...n, soPhieu: ds.length, soTien: ds.reduce((t, p) => t + p.conNo, 0) };
  });
  const tongNo = quaHan.data?.tongHop.conNo ?? 0;
  const tren30 = nhomNo[2];
  const cheDo = quaHan.data !== undefined && quaHan.data.total > quaHan.data.items.length;

  // Thù lao theo trạng thái trong kỳ.
  const thuLao = usePayrollsFindAll(
    { kyThang: ky, page: 1, pageSize: 1 },
    { query: { enabled: san, placeholderData: keepPreviousData } },
  );
  const thuLaoNhap = usePayrollsFindAll(
    { kyThang: ky, page: 1, pageSize: 1, trangThai: TrangThaiBangThuLao.NHAP },
    { query: { enabled: san, placeholderData: keepPreviousData } },
  );
  const thuLaoChi = usePayrollsFindAll(
    { kyThang: ky, page: 1, pageSize: 1, trangThai: TrangThaiBangThuLao.DA_CHI_TRA },
    { query: { enabled: san, placeholderData: keepPreviousData } },
  );
  const tongBang = thuLao.data?.total ?? 0;
  const nhap = thuLaoNhap.data;
  const chi = thuLaoChi.data;
  const daChot =
    thuLao.data && nhap && chi
      ? {
          soBang: thuLao.data.total - nhap.total - chi.total,
          soTien: thuLao.data.tongHop.thucNhan - nhap.tongHop.thucNhan - chi.tongHop.thucNhan,
        }
      : null;
  const choChi = daChot && nhap ? daChot.soTien + nhap.tongHop.thucNhan : null;

  // Theo môn học: gộp chi tiết của tối đa SO_PHIEU_MON phiếu đầu tiên trong kỳ (BE chưa có báo cáo riêng).
  const phieuKy = useBillingFindAll(
    { kyThang: ky, page: 1, pageSize: SO_PHIEU_MON },
    { query: { enabled: san, placeholderData: keepPreviousData } },
  );
  // Chỉ phiếu đã phát hành mới là doanh thu: bỏ phiếu nháp và phiếu đã hủy.
  const phieuHopLe = (phieuKy.data?.items ?? []).filter(
    (p) => p.trangThai !== TrangThaiPhieuHocPhi.DA_HUY && p.trangThai !== TrangThaiPhieuHocPhi.NHAP,
  );
  const chiTietPhieu = useQueries({
    queries: phieuHopLe.map((p) =>
      getBillingFindOneQueryOptions(p.id, { query: { staleTime: 60_000 } }),
    ),
  });
  const theoMon = (() => {
    const map = new Map<string, { lop: Set<number>; buoi: number; tien: number }>();
    for (const q of chiTietPhieu) {
      if (
        !q.data ||
        q.data.trangThai === TrangThaiPhieuHocPhi.DA_HUY ||
        q.data.trangThai === TrangThaiPhieuHocPhi.NHAP
      )
        continue;
      for (const d of q.data.chiTiet) {
        const m = map.get(d.lopHoc.tenMonHoc) ?? { lop: new Set<number>(), buoi: 0, tien: 0 };
        m.lop.add(d.lopHoc.id);
        m.buoi += d.soBuoiCoMat + d.soBuoiVangKhongPhep;
        m.tien += d.thanhTien;
        map.set(d.lopHoc.tenMonHoc, m);
      }
    }
    return [...map.entries()].sort((a, b) => b[1].tien - a[1].tien);
  })();
  const dangTaiMon = chiTietPhieu.some((q) => q.isPending);

  const loi = quaHan.error ?? thuLao.error ?? theoKy.find((q) => q.isError)?.error;

  const xuat = () =>
    taiCsv(
      `bao-cao-tai-chinh-${ky}`,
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
        title="Báo cáo tài chính"
        description={`Doanh thu, công nợ và thù lao · ${ky ? formatKyThang(ky) : "đang tải kỳ"}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              Tải báo cáo PDF
            </Button>
            <Button variant="secondary" onClick={xuat} disabled={!theoKy.every((q) => q.data) || !nhapTheoKy.every((q) => q.data)}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Xuất dữ liệu Excel
            </Button>
          </>
        }
      />

      <div className="grid gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4 sm:grid-cols-[220px_1fr] sm:items-end print:hidden">
        <KyThangSelect label="Kỳ báo cáo" value={ky} onChange={setKyChon} homNay={homNay} />
        <p className="text-xs leading-[18px] text-[#52677d]">
          Biểu đồ hiển thị {SO_KY} kỳ liên tiếp kết thúc ở kỳ đang chọn; không tính phiếu nháp và phiếu đã hủy.
        </p>
      </div>

      {loi ? <ApiErrorNotice error={loi} fallback="Không tải được số liệu báo cáo." /> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label={`Thực thu ${ky ? formatKyThang(ky).toLowerCase() : ""}`}
          tone="success"
          value={kyHienTai ? formatVND(kyHienTai.daThanhToan) : "—"}
          hint="Theo phiếu thu đã ghi nhận"
        />
        <KpiCard
          label="Công nợ quá hạn"
          tone={tongNo > 0 ? "danger" : "default"}
          value={quaHan.data ? formatVND(tongNo) : "—"}
          hint={quaHan.data ? `${quaHan.data.total} phiếu quá hạn` : undefined}
        />
        <KpiCard
          label="Quá hạn trên 30 ngày"
          tone={tren30.soTien > 0 ? "danger" : "default"}
          value={quaHan.data ? formatVND(tren30.soTien) : "—"}
          hint={quaHan.data ? `${tren30.soPhieu} phiếu · cân nhắc tạm dừng lớp` : undefined}
        />
        <KpiCard
          label="Thù lao chờ chi"
          value={choChi !== null ? formatVND(choChi) : "—"}
          hint={
            nhap && daChot ? `${daChot.soBang} bảng đã chốt · ${nhap.total} bảng đang rà soát` : undefined
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title="Doanh thu & dự kiến"
          description="Triệu đồng · đã thu so với tổng phiếu phát hành"
        >
          <p className="mb-3 flex items-baseline justify-between gap-3">
            <span className="font-display text-2xl font-semibold tabular-nums text-[#172b4d]">
              {kyHienTai ? formatVND(kyHienTai.tongTien) : "—"}
            </span>
            {tangTruong !== null && (
              <span className="text-xs font-semibold text-[#52677d]">
                {tangTruong >= 0 ? "+" : "−"}
                {Math.abs(tangTruong).toFixed(1).replace(".", ",")}% so với kỳ trước
              </span>
            )}
          </p>
          <div className="h-[260px] w-full" role="img" aria-label="Biểu đồ doanh thu đã thu và dự kiến theo kỳ">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={duLieuBieuDo} margin={{ top: 4, right: 4, left: -12, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#e3e8f0" />
                <XAxis dataKey="ky" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip formatter={(v) => `${Number(v).toLocaleString("vi-VN")} triệu`} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="daGhiNhan" name="Đã ghi nhận" fill="#116f7c" radius={[3, 3, 0, 0]} />
                <Bar dataKey="duKien" name="Dự kiến" fill="#172b4d" radius={[3, 3, 0, 0]} />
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
                    <td className={`${tdCls} font-semibold`}>{n.label.replace("Quá hạn ", "")}</td>
                    <td className={`${tdCls} text-right tabular-nums`}>{n.soPhieu}</td>
                    <td className={`${tdCls} text-right tabular-nums`}>{formatVND(n.soTien)}</td>
                    <td className={`${tdCls} text-right tabular-nums`}>
                      {tongNo > 0 ? `${Math.round((n.soTien / tongNo) * 100)}%` : "—"}
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#f8fafc]">
                  <td className={`${tdCls} font-semibold`}>Tổng</td>
                  <td className={`${tdCls} text-right font-semibold tabular-nums`}>
                    {quaHan.data?.total ?? "—"}
                  </td>
                  <td className={`${tdCls} text-right font-semibold tabular-nums`}>{formatVND(tongNo)}</td>
                  <td className={`${tdCls} text-right tabular-nums`}>{tongNo > 0 ? "100%" : "—"}</td>
                </tr>
              </tbody>
            </table>
          </TableScroll>
          {cheDo && (
            <p className="border-t border-[#e3e8f0] px-5 py-3 text-xs text-[#9f2424]">
              Chỉ phân loại 100 phiếu quá hạn đầu tiên; tổng ở hàng cuối là toàn bộ.
            </p>
          )}
        </Card>
      </div>

      <Card
        title={`Theo môn học · ${ky ? formatKyThang(ky) : ""}`}
        description={`Tổng hợp từ ${phieuHopLe.length} phiếu đầu tiên của kỳ${
          phieuKy.data && phieuKy.data.total > SO_PHIEU_MON ? ` (kỳ có ${phieuKy.data.total} phiếu)` : ""
        }`}
        bodyClassName="p-0"
      >
        <TableScroll>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className={thCls}>Môn học</th>
                <th className={`${thCls} text-right`}>Lớp</th>
                <th className={`${thCls} text-right`}>Buổi</th>
                <th className={`${thCls} text-right`}>Doanh thu thuần</th>
              </tr>
            </thead>
            <tbody>
              {theoMon.map(([mon, v]) => (
                <tr key={mon}>
                  <td className={`${tdCls} font-semibold`}>{mon}</td>
                  <td className={`${tdCls} text-right tabular-nums`}>{v.lop.size}</td>
                  <td className={`${tdCls} text-right tabular-nums`}>{v.buoi}</td>
                  <td className={`${tdCls} text-right tabular-nums`}>{formatVND(v.tien)}</td>
                </tr>
              ))}
              {theoMon.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-6 text-sm text-[#52677d]">
                    {dangTaiMon ? "Đang tổng hợp…" : "Chưa có phiếu học phí trong kỳ này."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </TableScroll>
      </Card>

      <Card title={`Thù lao gia sư ${ky ? formatKyThang(ky).toLowerCase() : ""}`}>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Muc
            nhan="Bảng đã chốt"
            giaTri={daChot ? `${daChot.soBang} bảng · ${formatVND(daChot.soTien)}` : "—"}
          />
          <Muc
            nhan="Đang rà soát (nháp)"
            giaTri={nhap ? `${nhap.total} bảng · ${formatVND(nhap.tongHop.thucNhan)}` : "—"}
          />
          <Muc
            nhan="Đã chi"
            giaTri={chi ? `${chi.total} bảng · ${formatVND(chi.tongHop.thucNhan)}` : "—"}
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
        <p className="mt-4 text-xs text-[#52677d]">
          Tổng chờ chi gồm bảng đã chốt và bảng đang rà soát.
        </p>
      </Card>
    </div>
  );
}

function Muc({ nhan, giaTri }: { nhan: string; giaTri: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-medium text-[#52677d]">{nhan}</dt>
      <dd className="text-sm font-semibold tabular-nums text-[#172b4d]">{giaTri}</dd>
    </div>
  );
}
