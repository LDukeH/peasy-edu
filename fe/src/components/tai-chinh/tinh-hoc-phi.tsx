"use client";

/**
 * Tài chính · Tính học phí (kế toán).
 * → BE: POST /api/billing/calculate (`billing_calculate`) — idempotent, bấm lại được:
 *   tính lại phiếu/bảng NHAP của kỳ (giữ điều chỉnh, khấu trừ); phiếu đã phát hành / bảng đã chốt bị khóa.
 *   400: kỳ sai định dạng hoặc ở tương lai · 409: điều chỉnh/khấu trừ đã nhập làm tổng bị âm.
 * Hiện trạng kỳ: GET /api/billing/invoices & GET /api/payrolls (lọc kyThang, pageSize 1 chỉ để lấy total/tongHop).
 */
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { PhieuXemNhanh } from "./phieu-xem-nhanh";
import { Calculator, ChevronRight, Download, TriangleAlert } from "lucide-react";
import {
  TrangThaiBangThuLao,
  TrangThaiPhieuHocPhi,
  type MonthlyCalculationResultDto,
} from "@/api/generated/model";
import {
  useBillingCalculate,
  useBillingFindAll,
  usePayrollsFindAll,
} from "@/api/generated/peasyApi";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { extractApiError } from "@/lib/api-error";
import {
  QUY_TAC_HE_SO,
  formatKyThang,
  invalidateTaiChinh,
  kyThangTruoc,
} from "@/lib/tai-chinh/data";
import { taiCsv } from "@/lib/tai-chinh/export";
import { formatNgay } from "@/lib/tai-chinh/data";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { cn, formatDateTimeVN, formatVND } from "@/lib/utils";
import {
  Card,
  KpiCard,
  KyThangSelect,
  PhieuHocPhiBadge,
  TableScroll,
  tdCls,
  thCls,
} from "./ui";

export function TinhHocPhi() {
  const queryClient = useQueryClient();
  const homNay = useHomNay();
  const calculate = useBillingCalculate();

  const [kyChon, setKyChon] = useState<string | null>(null);
  const ky = kyChon ?? (homNay ? kyThangTruoc(homNay) : "");

  const [ketQua, setKetQua] = useState<MonthlyCalculationResultDto | null>(null);
  const [loi, setLoi] = useState<string | null>(null);

  const hocPhiKy = useBillingFindAll(
    { kyThang: ky, page: 1, pageSize: 1 },
    { query: { enabled: ky !== "" } },
  );
  const thuLaoKy = usePayrollsFindAll(
    { kyThang: ky, page: 1, pageSize: 1 },
    { query: { enabled: ky !== "" } },
  );
  // Tách phần nháp để số liệu khớp các trang khác (Phiếu học phí, Tổng quan, Công nợ không tính phiếu nháp).
  const nhapKy = useBillingFindAll(
    { kyThang: ky, trangThai: TrangThaiPhieuHocPhi.NHAP, page: 1, pageSize: 1 },
    { query: { enabled: ky !== "" } },
  );
  const thuLaoNhapKy = usePayrollsFindAll(
    { kyThang: ky, trangThai: TrangThaiBangThuLao.NHAP, page: 1, pageSize: 1 },
    { query: { enabled: ky !== "" } },
  );
  const hocPhiSynced = !hocPhiKy.isFetching && !nhapKy.isFetching;
  const thuLaoSynced = !thuLaoKy.isFetching && !thuLaoNhapKy.isFetching;
  const soPhieuPhatHanh =
    hocPhiSynced && hocPhiKy.data && nhapKy.data
      ? Math.max(0, hocPhiKy.data.total - nhapKy.data.total)
      : null;
  const phaiThuPhatHanh =
    hocPhiSynced && hocPhiKy.data && nhapKy.data
      ? Math.max(0, hocPhiKy.data.tongHop.tongTien - nhapKy.data.tongHop.tongTien)
      : null;
  const soBangChot =
    thuLaoSynced && thuLaoKy.data && thuLaoNhapKy.data
      ? Math.max(0, thuLaoKy.data.total - thuLaoNhapKy.data.total)
      : null;
  const thucNhanChot =
    thuLaoSynced && thuLaoKy.data && thuLaoNhapKy.data
      ? Math.max(0, thuLaoKy.data.tongHop.thucNhan - thuLaoNhapKy.data.tongHop.thucNhan)
      : null;

  const doiKy = (next: string) => {
    setKyChon(next);
    setKetQua(null);
    setLoi(null);
  };

  const tinh = async () => {
    if (!ky) return;
    setLoi(null);
    try {
      const res = await calculate.mutateAsync({ data: { kyThang: ky } });
      setKetQua(res);
      await invalidateTaiChinh(queryClient);
    } catch (err) {
      setKetQua(null);
      setLoi(
        extractApiError(err, "Không thể tính học phí và thù lao tháng này.").message,
      );
    }
  };

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader title="Học phí" />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
      <Card
        title="Tính học phí & thù lao tháng"
        description="Có thể bấm lại nhiều lần: phiếu và bảng nháp được tính lại, khoản điều chỉnh và khấu trừ đã nhập được giữ nguyên."
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <KyThangSelect
            label="Kỳ cần tính"
            value={ky}
            onChange={doiKy}
            homNay={homNay}
            className="sm:w-[240px]"
          />
          <Button
            onClick={tinh}
            isLoading={calculate.isPending}
            disabled={!ky}
            className="sm:mb-px"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            Tính học phí & thù lao tháng
          </Button>
        </div>

        {loi && (
          <Notice tone="error" className="mt-4" title="Chưa tính được">
            {loi}
          </Notice>
        )}
      </Card>

      <ChotKy ky={ky} ketQua={ketQua} coLoi={loi !== null} />
      </div>

      {ketQua && <KetQuaTinh ketQua={ketQua} />}

      <section aria-label={`Hiện trạng ${formatKyThang(ky)}`} className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-[#172b4d]">
          {ky ? `Hiện trạng ${formatKyThang(ky)}` : "Hiện trạng kỳ"}
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiCard
            label="Phiếu học phí"
            value={soPhieuPhatHanh !== null ? soPhieuPhatHanh : "—"}
            hint={nhapKy.data ? `Đã phát hành · ${nhapKy.data.total} phiếu nháp chưa tính` : undefined}
          />
          <KpiCard
            label="Tổng phải thu"
            value={phaiThuPhatHanh !== null ? formatVND(phaiThuPhatHanh) : "—"}
            hint={
              hocPhiKy.data
                ? `Đã thu ${formatVND(hocPhiKy.data.tongHop.daThanhToan)} · không tính phiếu nháp và phiếu đã hủy`
                : undefined
            }
          />
          <KpiCard
            label="Bảng thù lao"
            value={soBangChot !== null ? soBangChot : "—"}
            hint={thuLaoNhapKy.data ? `Đã chốt · ${thuLaoNhapKy.data.total} bảng nháp chưa tính` : undefined}
          />
          <KpiCard
            label="Tổng thực nhận"
            value={thucNhanChot !== null ? formatVND(thucNhanChot) : "—"}
            hint="Các bảng đã chốt, không tính bảng nháp"
          />
        </div>
      </section>

      <XemTruocPhieuNhap key={ky} ky={ky} />

      <Card
        title="Quy tắc tính tiền"
        description="Chỉ buổi đã được phụ huynh xác nhận (hoặc tự xác nhận sau 48 giờ) mới đủ điều kiện được tính."
        bodyClassName="p-0"
      >
        <TableScroll>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className={thCls}>Trường hợp</th>
                <th className={`${thCls} text-right`}>Học phí</th>
                <th className={`${thCls} text-right`}>Thù lao gia sư</th>
              </tr>
            </thead>
            <tbody>
              {QUY_TAC_HE_SO.map((r) => (
                <tr key={r.ten}>
                  <td className={tdCls}>{r.ten}</td>
                  <td className={`${tdCls} text-right tabular-nums`}>{r.hocPhi}</td>
                  <td className={`${tdCls} text-right tabular-nums`}>{r.thuLao}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      </Card>
    </div>
  );
}

/**
 * Figma · "Chốt kỳ học phí": trạng thái đủ điều kiện chốt + lối đi sang rà soát/phát hành.
 * Chốt ở đây = phiếu nháp đã sẵn sàng rà soát; phát hành từng phiếu làm ở màn Phiếu học phí.
 */
function ChotKy({
  ky,
  ketQua,
  coLoi,
}: {
  ky: string;
  ketQua: MonthlyCalculationResultDto | null;
  coLoi: boolean;
}) {
  const chuaTinh = ketQua === null;
  const conVuong = ketQua !== null && ketQua.soBuoiChuaDuDieuKien > 0;
  const duDieuKien = ketQua !== null && !conVuong;

  let dot = "bg-[#8594a8]";
  let nhan = "Chưa tính kỳ này";
  let tone = "text-[#52677d]";
  let mota = "Bấm \u201cTính học phí & thù lao tháng\u201d để kiểm tra các buổi đã đủ điều kiện chốt.";
  if (coLoi) {
    dot = "bg-[#c93b3b]";
    nhan = "Chưa tính được";
    tone = "text-[#9f2424]";
    mota = "Xem thông báo lỗi ở khung bên trái, xử lý rồi tính lại.";
  } else if (conVuong) {
    dot = "bg-[#b2730d]";
    nhan = "Chưa đủ điều kiện chốt";
    tone = "text-[#7a440a]";
    mota = `Còn ${ketQua.soBuoiChuaDuDieuKien} buổi chưa tính được. Xử lý rồi tính lại trước khi phát hành phiếu.`;
  } else if (duDieuKien) {
    dot = "bg-[#116f7c]";
    nhan = "Đủ điều kiện chốt";
    tone = "text-[#116f7c]";
    mota = "Mọi buổi đã kết thúc đều được xác nhận. Phiếu vẫn là nháp cho đến khi bạn phát hành.";
  }

  const q = ky ? `?ky=${ky}` : "";
  return (
    <Card title="Chốt kỳ học phí" className="lg:sticky lg:top-24">
      <div className="flex flex-col gap-4">
        <p className={`inline-flex items-center gap-2 text-xs font-semibold ${tone}`}>
          <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dot}`} />
          {nhan}
        </p>
        <p className="text-sm leading-[22px] text-[#33465c]">{mota}</p>
        <div className="flex flex-col gap-2.5">
          <Link
            href={`/admin/tai-chinh/phieu-hoc-phi${q}`}
            className={buttonClasses("default", chuaTinh && !ky)}
          >
            Rà soát & phát hành phiếu
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href={`/admin/tai-chinh/thu-lao${q}`} className={buttonClasses("secondary")}>
            Xem bảng thù lao gia sư
          </Link>
        </div>
      </div>
    </Card>
  );
}

function KetQuaTinh({ ketQua }: { ketQua: MonthlyCalculationResultDto }) {
  return (
    <section
      aria-label="Kết quả tính"
      className="flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-[#172b4d]">
          Kết quả tính {formatKyThang(ketQua.kyThang)}
        </h2>
        <span className="text-xs tabular-nums text-[#52677d]">
          Lúc {formatDateTimeVN(ketQua.thoiDiemTinh)}
        </span>
      </div>

      {ketQua.soBuoiChuaDuDieuKien > 0 && (
        <Notice tone="warning" title="Còn buổi chưa đủ điều kiện tính tiền">
          <span className="inline-flex items-start gap-2">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Có {ketQua.soBuoiChuaDuDieuKien} buổi đã kết thúc nhưng chưa tính được
              (chưa điểm danh, chưa được phụ huynh xác nhận, đang phản đối hoặc thiếu
              giá/phân công). Nên xử lý rồi bấm tính lại trước khi phát hành phiếu.
            </span>
          </span>
        </Notice>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-[8px] bg-[#f5f8fa] p-4">
          <h3 className="text-sm font-semibold text-[#172b4d]">Phiếu học phí (nháp)</h3>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <Num label="Tạo mới" value={ketQua.hocPhi.soPhieuTaoMoi} />
            <Num label="Tính lại" value={ketQua.hocPhi.soPhieuTinhLai} />
            <Num label="Đã khóa (bỏ qua)" value={ketQua.hocPhi.soPhieuDaKhoa} />
            <Num label="Tổng tiền nháp" value={formatVND(ketQua.hocPhi.tongTienNhap)} />
          </dl>
        </div>
        <div className="flex flex-col gap-3 rounded-[8px] bg-[#f5f8fa] p-4">
          <h3 className="text-sm font-semibold text-[#172b4d]">Bảng thù lao gia sư (nháp)</h3>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <Num label="Tạo mới" value={ketQua.thuLao.soBangTaoMoi} />
            <Num label="Tính lại" value={ketQua.thuLao.soBangTinhLai} />
            <Num label="Đã khóa (bỏ qua)" value={ketQua.thuLao.soBangDaKhoa} />
            <Num label="Tổng thực nhận" value={formatVND(ketQua.thuLao.tongThucNhanNhap)} />
          </dl>
        </div>
      </div>

      <p className="text-xs leading-[18px] text-[#52677d]">
        {ketQua.soBuoiTuDongXacNhan > 0
          ? `${ketQua.soBuoiTuDongXacNhan} buổi quá 48 giờ phụ huynh chưa phản hồi đã được tự động xác nhận trước khi tính.`
          : "Không có buổi nào cần tự động xác nhận."}{" "}
        Phiếu học phí vẫn ở trạng thái nháp cho đến khi bạn phát hành.
      </p>
    </section>
  );
}

function Num({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-[#52677d]">{label}</dt>
      <dd className="font-semibold tabular-nums text-[#172b4d]">{value}</dd>
    </div>
  );
}

/**
 * Figma "Tài chính · Học phí": danh sách phiếu nháp của kỳ + chi tiết tính phí theo từng buổi.
 * → BE: GET /api/billing/invoices (trangThai=NHAP) và GET /api/billing/invoices/:id.
 */
function XemTruocPhieuNhap({ ky }: { ky: string }) {
  const [searchInput, setSearchInput] = useState("");
  const [chonId, setChonId] = useState<number | null>(null);

  const nhap = useBillingFindAll(
    { kyThang: ky, trangThai: TrangThaiPhieuHocPhi.NHAP, page: 1, pageSize: 100 },
    { query: { enabled: ky !== "", placeholderData: keepPreviousData } },
  );
  const tuKhoa = searchInput.trim().toLowerCase();
  const ds = (nhap.data?.items ?? []).filter(
    (p) =>
      tuKhoa === "" ||
      p.ma.toLowerCase().includes(tuKhoa) ||
      p.nguoiThanhToan.hoTen.toLowerCase().includes(tuKhoa) ||
      p.nguoiThanhToan.ma.toLowerCase().includes(tuKhoa),
  );

  const xuat = () =>
    taiCsv(
      `bang-doi-soat-hoc-phi-${ky}`,
      ["Mã phiếu", "Mã phụ huynh", "Phụ huynh", "Kỳ", "Tổng tiền", "Hạn thanh toán"],
      (nhap.data?.items ?? []).map((p) => [
        p.ma,
        p.nguoiThanhToan.ma,
        p.nguoiThanhToan.hoTen,
        formatKyThang(p.kyThang),
        p.tongTien,
        formatNgay(p.hanThanhToan),
      ]),
    );

  return (
    <Card
      title={`Phiếu nháp ${ky ? formatKyThang(ky) : ""}`.trim()}
      actions={
        <Button variant="secondary" size="sm" onClick={xuat} disabled={!nhap.data || nhap.data.items.length === 0}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Xuất bảng đối soát
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <Field
          variant="dialog"
          label="Tìm phiếu nháp"
          placeholder="Tìm theo tên, mã hồ sơ…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        {nhap.isError ? (
          <Notice tone="error">Không tải được danh sách phiếu nháp.</Notice>
        ) : nhap.isPending ? (
          <p className="text-sm text-[#52677d]">Đang tải phiếu nháp…</p>
        ) : ds.length === 0 ? (
          <p className="text-sm text-[#52677d]">
            {nhap.data && nhap.data.items.length > 0
              ? "Không có phiếu nháp khớp từ khóa."
              : "Chưa có phiếu nháp cho kỳ này. Bấm tính học phí để lập phiếu."}
          </p>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <TableScroll>
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr>
                    <th className={thCls}>Phiếu / phụ huynh</th>
                    <th className={`${thCls} text-right`}>Tạm tính</th>
                    <th className={thCls}>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {ds.map((p) => (
                    <tr
                      key={p.id}
                      onClick={() => setChonId(p.id)}
                      className={cn(
                        "cursor-pointer hover:bg-[#f5f8fa]",
                        chonId === p.id && "bg-[#eaf7fa]",
                      )}
                      aria-selected={chonId === p.id}
                    >
                      <td className={tdCls}>
                        <button
                          type="button"
                          className="text-left font-semibold text-[#172b4d] cursor-pointer"
                          onClick={() => setChonId(p.id)}
                        >
                          {p.ma} · {p.nguoiThanhToan.hoTen}
                        </button>
                      </td>
                      <td className={`${tdCls} text-right tabular-nums`}>{formatVND(p.tongTien)}</td>
                      <td className={tdCls}>
                        <PhieuHocPhiBadge trangThai={p.trangThai} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
            {chonId !== null ? (
              <PhieuXemNhanh id={chonId} chiTietBuoi />
            ) : (
              <p className="rounded-[8px] border border-dashed border-[#bac7d6] p-4 text-sm text-[#52677d]">
                Chọn một phiếu để xem chi tiết tính phí theo từng buổi.
              </p>
            )}
          </div>
        )}
        {nhap.data && nhap.data.total > nhap.data.items.length && (
          <p className="text-xs text-[#9f2424]">
            Chỉ hiển thị {nhap.data.items.length}/{nhap.data.total} phiếu nháp đầu tiên; xem đủ ở mục Phiếu
            học phí.
          </p>
        )}
      </div>
    </Card>
  );
}
