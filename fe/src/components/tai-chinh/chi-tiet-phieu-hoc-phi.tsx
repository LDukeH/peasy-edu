"use client";

/**
 * Tài chính · Chi tiết phiếu học phí — dùng chung cho hai vai trò:
 *   - `ke-toan`  (QUAN_LY gộp Kế toán): xem + điều chỉnh / phát hành / hủy / ghi nhận thanh toán / hủy phiếu thu.
 *   - `gia-dinh` (PHU_HUYNH): "Gia đình · Chi tiết phiếu học phí", chỉ đọc; BE chỉ trả phiếu của mình và
 *     đã từng phát hành (phiếu NHAP hoặc không thuộc mình → 403, ID không tồn tại cũng 403).
 * → BE: GET /api/billing/invoices/:id (`billing_findOne`)
 *       PATCH /api/billing/invoices/:id/adjustment (`billing_adjust`, chỉ NHAP, lý do bắt buộc khi ≠ 0)
 *       POST  /api/billing/invoices/:id/issue (`billing_issue`, 400 hạn trước hôm nay, 409 phiếu 0đ)
 *       POST  /api/billing/invoices/:id/cancel (`billing_cancel`, NHAP/DA_PHAT_HANH chưa có phiếu thu HOP_LE)
 *       POST  /api/payments/:id/cancel (`payments_cancel`)
 */
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Ban,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pencil,
  Printer,
  Send,
  Wallet,
} from "lucide-react";
import {
  TrangThaiDiemDanh,
  TrangThaiPhieuHocPhi,
  TrangThaiPhieuThu,
  type InvoiceDetailDto,
  type PaymentSummaryDto,
} from "@/api/generated/model";
import {
  useBillingAdjust,
  useBillingCancel,
  useBillingFindOne,
  useBillingIssue,
  usePaymentsCancel,
} from "@/api/generated/peasyApi";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { PaymentQRBox } from "@/components/common/payment-qr-box";
import { Badge, StatusBadge, type StatusTone } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { DateField, Field, TextareaField } from "@/components/ui/field";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { MoneyText } from "@/components/ui/money-text";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { extractApiError } from "@/lib/api-error";
import {
  LOAI_BUOI_LABEL,
  PHUONG_THUC_LABEL,
  TRANG_THAI_DIEM_DANH_LABEL,
  coTheGhiNhanThanhToan,
  coTheHuyPhieuHocPhi,
  formatHeSo,
  formatKhungGioBuoi,
  formatKyThang,
  formatNgay,
  formatSignedVND,
  invalidateTaiChinh,
  ngayVNTuISO,
  noiDungChuyenKhoan,
  parseIdParam,
} from "@/lib/tai-chinh/data";
import { formatGioNgay, useDaGanKet, useDemoStore } from "@/lib/tai-chinh/demo-store";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { cn, formatDateTimeVN, formatVND } from "@/lib/utils";
import { GhiNhanThanhToanModal } from "./ghi-nhan-thanh-toan-modal";
import {
  Card,
  InfoRow,
  KpiCard,
  PhieuHocPhiBadge,
  PhieuThuBadge,
  TableScroll,
  tdCls,
  thCls,
} from "./ui";

export type VaiTroXemPhieu = "ke-toan" | "gia-dinh";

const DUONG_VE: Record<VaiTroXemPhieu, { href: string; label: string }> = {
  "ke-toan": { href: "/admin/tai-chinh/phieu-hoc-phi", label: "Trở về danh sách phiếu" },
  "gia-dinh": { href: "/gia-dinh/hoc-phi", label: "Về học phí" },
};

type Dialog =
  | { type: "thu" }
  | { type: "dieu-chinh" }
  | { type: "phat-hanh" }
  | { type: "huy" }
  | { type: "huy-thu"; phieuThu: PaymentSummaryDto }
  | { type: "xem-thu"; phieuThu: PaymentSummaryDto }
  | null;

const DIEM_DANH_TONE: Record<TrangThaiDiemDanh, StatusTone> = {
  CO_MAT: "success",
  VANG_CO_PHEP: "neutral",
  VANG_KHONG_PHEP: "warning",
};

function formatDdMmHhMm(iso: string): string {
  const d = new Date(iso);
  const part = (o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", ...o }).format(d);
  return `${part({ day: "2-digit", month: "2-digit" })} · ${part({
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })}`;
}

export function ChiTietPhieuHocPhi({
  idParam,
  mode,
}: {
  idParam: string;
  mode: VaiTroXemPhieu;
}) {
  const id = parseIdParam(idParam);
  const ve = DUONG_VE[mode];

  const { data, isPending, isError, error, refetch } = useBillingFindOne(id ?? 0, {
    query: { enabled: id !== null, retry: false },
  });
  const [dialog, setDialog] = useState<Dialog>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);

  if (id === null) {
    return <KhongTimThay mode={mode} />;
  }
  if (isPending) return <LoadingSkeleton variant="detail" />;
  if (isError || !data) {
    const { statusCode, message } = extractApiError(
      error,
      "Không tải được phiếu học phí.",
    );
    if (statusCode === 403 || statusCode === 404) {
      return <KhongTimThay mode={mode} />;
    }
    return (
      <div className="mx-auto flex max-w-[1180px] flex-col gap-4">
        <ErrorState
          variant="retry"
          title="Không tải được phiếu học phí"
          message={message}
          onRetry={() => refetch()}
        />
        <Link href={ve.href} className={cn(buttonClasses("secondary", false, "sm"), "w-fit")}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {ve.label}
        </Link>
      </div>
    );
  }

  const phieu = data;
  const laKeToan = mode === "ke-toan";
  const hienHuongDanThanhToan =
    !laKeToan && phieu.conNo > 0 && phieu.trangThai !== TrangThaiPhieuHocPhi.DA_HUY;
  const dong = (message: string) => {
    setDialog(null);
    setThongBao(message);
  };

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <Link
        href={ve.href}
        className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-[#52677d] hover:text-[#116f7c]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {ve.label}
      </Link>

      <PageHeader
        title={`Phiếu học phí ${phieu.ma}`}
        badge={
          <>
            <PhieuHocPhiBadge trangThai={phieu.trangThai} />
            <Badge variant="accent">Phiếu nội bộ</Badge>
          </>
        }
        description={`${formatKyThang(phieu.kyThang)} · ${phieu.nguoiThanhToan.hoTen}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              Tải phiếu học phí (PDF)
            </Button>
            {laKeToan && <HanhDongKeToan phieu={phieu} onOpen={setDialog} />}
          </>
        }
      />

      {thongBao && (
        <Notice tone="success" title="Đã cập nhật">
          {thongBao}
        </Notice>
      )}

      <GhiChuTrangThai phieu={phieu} mode={mode} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Tổng tiền" tone="primary" value={formatVND(phieu.tongTien)} />
        <KpiCard label="Đã thanh toán" tone="success" value={formatVND(phieu.daThanhToan)} />
        <KpiCard
          label="Còn nợ"
          tone={phieu.conNo > 0 ? "danger" : "default"}
          value={formatVND(phieu.conNo)}
        />
        <KpiCard label="Hạn thanh toán" value={formatNgay(phieu.hanThanhToan)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          <ChiTietTheoLop phieu={phieu} />
          {hienHuongDanThanhToan && <HuongDanThanhToan phieu={phieu} />}
          <LichSuThanhToan
            phieu={phieu}
            laKeToan={laKeToan}
            onXem={(p) => setDialog({ type: "xem-thu", phieuThu: p })}
            onHuyPhieuThu={(p) => setDialog({ type: "huy-thu", phieuThu: p })}
          />
          {laKeToan && phieu.trangThai === TrangThaiPhieuHocPhi.QUA_HAN && <QuyTacCongNo />}
          {laKeToan && <QuyDinhPhatHanh />}
        </div>

        <aside className="flex min-w-0 flex-col gap-6">
          {laKeToan && phieu.trangThai === TrangThaiPhieuHocPhi.NHAP && (
            <ChecklistPhatHanh phieu={phieu} onPhatHanh={() => setDialog({ type: "phat-hanh" })} />
          )}
          <Card title="Thông tin phiếu">
            <dl className="flex flex-col gap-3.5">
              <InfoRow label="Người thanh toán">
                {phieu.nguoiThanhToan.hoTen}
                <span className="block font-mono text-xs font-normal text-[#52677d]">
                  {phieu.nguoiThanhToan.ma}
                  {phieu.nguoiThanhToan.soDienThoai ? ` · ${phieu.nguoiThanhToan.soDienThoai}` : ""}
                </span>
              </InfoRow>
              <InfoRow label="Kỳ học phí">{formatKyThang(phieu.kyThang)}</InfoRow>
              <InfoRow label="Ngày lập">{formatDateTimeVN(phieu.ngayLap)}</InfoRow>
              <InfoRow label="Ngày phát hành">
                {phieu.thoiDiemPhatHanh
                  ? formatNgay(ngayVNTuISO(phieu.thoiDiemPhatHanh))
                  : "Chưa phát hành"}
              </InfoRow>
              <InfoRow label="Hạn thanh toán">
                <span
                  className={cn(
                    "tabular-nums",
                    phieu.trangThai === TrangThaiPhieuHocPhi.QUA_HAN && "font-semibold text-[#9f2424]",
                  )}
                >
                  {formatNgay(phieu.hanThanhToan)}
                </span>
              </InfoRow>
              {laKeToan && (
                <InfoRow label="Người lập">
                  {phieu.nguoiLap.hoTen}
                  <span className="block font-mono text-xs font-normal text-[#52677d]">
                    {phieu.nguoiLap.ma}
                  </span>
                </InfoRow>
              )}
            </dl>
          </Card>
          {laKeToan && phieu.conNo > 0 && phieu.trangThai !== TrangThaiPhieuHocPhi.NHAP && (
            <Notice tone="brand" title="Dư nợ được tính lại từ bằng chứng">
              Dư nợ = tổng phiếu − phiếu thu hợp lệ.
            </Notice>
          )}
          {laKeToan && <MocKeHoach phieu={phieu} />}
        </aside>
      </div>

      {dialog?.type === "xem-thu" && (
        <PhieuThuDoiChieuDialog
          phieu={phieu}
          phieuThu={dialog.phieuThu}
          hienKeToan={laKeToan}
          onClose={() => setDialog(null)}
        />
      )}
      {laKeToan && dialog?.type === "thu" && (
        <GhiNhanThanhToanModal phieu={phieu} onClose={() => setDialog(null)} onDone={dong} />
      )}
      {laKeToan && dialog?.type === "dieu-chinh" && (
        <DieuChinhDialog phieu={phieu} onClose={() => setDialog(null)} onDone={dong} />
      )}
      {laKeToan && dialog?.type === "phat-hanh" && (
        <PhatHanhDialog phieu={phieu} onClose={() => setDialog(null)} onDone={dong} />
      )}
      {laKeToan && dialog?.type === "huy" && (
        <HuyPhieuDialog phieu={phieu} onClose={() => setDialog(null)} onDone={dong} />
      )}
      {laKeToan && dialog?.type === "huy-thu" && (
        <HuyPhieuThuDialog
          phieuThu={dialog.phieuThu}
          onClose={() => setDialog(null)}
          onDone={dong}
        />
      )}
    </div>
  );
}

/* --------------------------- Khối hiển thị -------------------------- */

function KhongTimThay({ mode }: { mode: VaiTroXemPhieu }) {
  const ve = DUONG_VE[mode];
  return (
    <div className="mx-auto max-w-[720px]">
      <EmptyState
        title="Không tìm thấy phiếu học phí"
        description={
          mode === "gia-dinh"
            ? "Phiếu không tồn tại, chưa được phát hành hoặc không thuộc tài khoản của bạn."
            : "Phiếu không tồn tại hoặc đã bị xóa khi tính lại (phiếu nháp không còn dòng nào)."
        }
        action={{ label: ve.label, href: ve.href }}
      />
    </div>
  );
}

function GhiChuTrangThai({
  phieu,
  mode,
}: {
  phieu: InvoiceDetailDto;
  mode: VaiTroXemPhieu;
}) {
  if (phieu.trangThai === TrangThaiPhieuHocPhi.DA_HUY) {
    return (
      <Notice tone="warning" title="Phiếu đã hủy">
        {phieu.thoiDiemHuy ? `Hủy lúc ${formatDateTimeVN(phieu.thoiDiemHuy)}. ` : ""}
        {phieu.lyDoHuy ? `Lý do: ${phieu.lyDoHuy}` : ""}
      </Notice>
    );
  }
  if (mode === "ke-toan" && phieu.trangThai === TrangThaiPhieuHocPhi.NHAP) {
    return (
      <Notice tone="info" title="Phiếu nháp">
        Phụ huynh chưa nhìn thấy phiếu này. Rà soát từng buổi, điều chỉnh nếu cần rồi phát
        hành. Tính lại học phí tháng sẽ ghi đè chi tiết nhưng giữ khoản điều chỉnh.
      </Notice>
    );
  }
  if (mode === "ke-toan" && phieu.conNo > 0 && phieu.trangThai !== TrangThaiPhieuHocPhi.NHAP) {
    return <ThongBaoChuyenKhoanKeToan phieuId={phieu.id} />;
  }
  if (mode === "gia-dinh" && phieu.conNo > 0 && phieu.trangThai === TrangThaiPhieuHocPhi.QUA_HAN) {
    return (
      <Notice tone="error" title="Phiếu đã quá hạn thanh toán">
        Hạn thanh toán {formatNgay(phieu.hanThanhToan)}. Vui lòng thanh toán theo thông tin bên dưới hoặc liên hệ trung tâm nếu cần đối soát buổi học.
      </Notice>
    );
  }
  return null;
}

function ThongBaoChuyenKhoanKeToan({ phieuId }: { phieuId: number }) {
  const daGanKet = useDaGanKet();
  const tb = useDemoStore((s) => s.chuyenKhoan[phieuId]);
  if (!daGanKet || !tb) return null;
  return (
    <Notice tone="brand" title="Phụ huynh đã báo chuyển khoản (chờ đối chiếu)">
      {formatVND(tb.soTien)} ngày {formatNgay(tb.ngay)} · mã GD {tb.maGiaoDich} · gửi lúc{" "}
      {formatGioNgay(tb.at)}. Đối chiếu sao kê rồi bấm Ghi nhận thanh toán. (Dữ liệu demo.)
    </Notice>
  );
}

function HanhDongKeToan({
  phieu,
  onOpen,
}: {
  phieu: InvoiceDetailDto;
  onOpen: (d: Dialog) => void;
}) {
  const laNhap = phieu.trangThai === TrangThaiPhieuHocPhi.NHAP;
  return (
    <>
      {laNhap && (
        <Button variant="secondary" onClick={() => onOpen({ type: "dieu-chinh" })}>
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Điều chỉnh
        </Button>
      )}
      {coTheHuyPhieuHocPhi(phieu.trangThai, phieu.phieuThu) && (
        <Button variant="destructive-outline" onClick={() => onOpen({ type: "huy" })}>
          <Ban className="h-4 w-4" aria-hidden="true" />
          Hủy phiếu
        </Button>
      )}
      {coTheGhiNhanThanhToan(phieu.trangThai) && (
        <Button onClick={() => onOpen({ type: "thu" })}>
          <Wallet className="h-4 w-4" aria-hidden="true" />
          Ghi nhận thanh toán
        </Button>
      )}
    </>
  );
}

function ChiTietTheoLop({ phieu }: { phieu: InvoiceDetailDto }) {
  const [moRong, setMoRong] = useState<Set<string>>(() => new Set());
  const toggle = (key: string) =>
    setMoRong((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <Card title="Chi tiết học phí theo môn / lớp" bodyClassName="flex flex-col gap-4 p-5">
      {phieu.chiTiet.length === 0 ? (
        <p className="text-sm text-[#52677d]">Phiếu chưa có dòng học phí nào.</p>
      ) : (
        <div className="flex flex-col gap-3.5">
          {phieu.chiTiet.map((dong) => {
            const key = `${dong.lopHoc.id}-${dong.hocVien.id}`;
            const mo = moRong.has(key);
            const bodyId = `buoi-${key}`;
            const tongBuoi = dong.buoi.length;
            return (
              <div
                key={key}
                className="overflow-hidden rounded-[12px] border border-[#dce4eb] bg-white transition-colors"
              >
                <div className="flex flex-col gap-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#eef8f9] text-[#116f7c]">
                        <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold leading-6 text-[#172b4d]">
                            {dong.lopHoc.tenMonHoc}
                          </h3>
                          <span className="rounded-[6px] bg-[#eaf0f5] px-2 py-0.5 font-mono text-xs font-semibold text-[#33465c]">
                            {dong.lopHoc.ma}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#52677d]">
                          Học viên:{" "}
                          <span className="font-semibold text-[#172b4d]">
                            {dong.hocVien.hoTen}
                          </span>{" "}
                          <span className="font-mono">({dong.hocVien.ma})</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-0.5 text-right">
                      <MoneyText amount={dong.thanhTien} tone="ink" size="md" />
                      <span className="text-xs text-[#52677d] tabular-nums">
                        {dong.donGia === null
                          ? "Nhiều mức giá"
                          : `${formatVND(dong.donGia)} / buổi`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#e3e8f0] pt-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#33465c] tabular-nums">
                      <span className="rounded-full bg-[#ecfdf3] px-2.5 py-0.5 font-semibold text-[#166534]">
                        {dong.soBuoiCoMat} buổi có mặt
                      </span>
                      {dong.soBuoiVangKhongPhep > 0 && (
                        <span className="rounded-full bg-[#fff7de] px-2.5 py-0.5 font-semibold text-[#7a440a]">
                          {dong.soBuoiVangKhongPhep} vắng KP (50%)
                        </span>
                      )}
                      {dong.soBuoiKhongTinhPhi > 0 && (
                        <span className="rounded-full bg-[#eaf0f5] px-2.5 py-0.5 font-medium text-[#52677d]">
                          {dong.soBuoiKhongTinhPhi} không tính phí
                        </span>
                      )}
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      aria-expanded={mo}
                      aria-controls={mo ? bodyId : undefined}
                      onClick={() => toggle(key)}
                      className="text-[#116f7c] hover:bg-[#eef8f9] hover:text-[#116f7c]"
                    >
                      <span>
                        {mo
                          ? `Thu gọn chi tiết buổi (${tongBuoi} buổi)`
                          : `Xem chi tiết từng buổi (${tongBuoi} buổi)`}
                      </span>
                      {mo ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </Button>
                  </div>
                </div>

                {mo && (
                  <div
                    id={bodyId}
                    className="border-t border-[#dce4eb] bg-[#f8fafc] px-4 py-3"
                  >
                    <TableScroll>
                      <table className="w-full min-w-[560px] border-collapse text-left">
                        <thead>
                          <tr>
                            <th className={thCls}>Buổi học</th>
                            <th className={thCls}>Loại</th>
                            <th className={thCls}>Điểm danh</th>
                            <th className={`${thCls} text-right`}>Đơn giá</th>
                            <th className={`${thCls} text-right`}>Hệ số</th>
                            <th className={`${thCls} text-right`}>Thành tiền</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dong.buoi.map((b) => (
                            <tr key={b.chiTietId}>
                              <td className={tdCls}>
                                <span className="tabular-nums">
                                  {formatKhungGioBuoi(
                                    b.buoiHoc.thoiGianBatDau,
                                    b.buoiHoc.thoiGianKetThuc,
                                  )}
                                </span>
                                <span className="block font-mono text-xs text-[#52677d]">
                                  {b.buoiHoc.ma}
                                </span>
                              </td>
                              <td className={tdCls}>{LOAI_BUOI_LABEL[b.buoiHoc.loai]}</td>
                              <td className={tdCls}>
                                <StatusBadge
                                  tone={DIEM_DANH_TONE[b.trangThaiDiemDanh]}
                                  label={TRANG_THAI_DIEM_DANH_LABEL[b.trangThaiDiemDanh]}
                                />
                              </td>
                              <td className={`${tdCls} text-right`}>
                                <MoneyText amount={b.donGiaSnapshot} size="sm" tone="ink" />
                              </td>
                              <td className={`${tdCls} text-right tabular-nums`}>
                                {formatHeSo(b.heSoTinhPhi)}
                              </td>
                              <td className={`${tdCls} text-right`}>
                                <MoneyText amount={b.thanhTien} size="sm" tone="ink" />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </TableScroll>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <dl className="flex flex-col gap-2.5 border-t border-[#dce4eb] pt-4 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-[#52677d]">Cộng các lớp</dt>
          <dd>
            <MoneyText amount={phieu.tongThanhTienLop} size="table" tone="ink" />
          </dd>
        </div>
        {phieu.dieuChinh !== null && phieu.dieuChinh !== 0 && (
          <div className="flex items-start justify-between gap-4">
            <dt className="text-[#52677d]">
              Điều chỉnh
              {phieu.lyDoDieuChinh && (
                <span className="block text-xs">{phieu.lyDoDieuChinh}</span>
              )}
            </dt>
            <dd>
              <MoneyText
                amount={phieu.dieuChinh}
                sign="auto"
                size="table"
                tone={phieu.dieuChinh < 0 ? "paid" : "overdue"}
              />
            </dd>
          </div>
        )}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#77c5cf]/50 bg-[#eef8f9] px-4 py-3.5">
          <div className="flex flex-col gap-0.5">
            <dt className="text-sm font-semibold text-[#172b4d]">Tổng thanh toán</dt>
            {phieu.daThanhToan > 0 && (
              <span className="text-xs text-[#52677d] tabular-nums">
                Đã thanh toán {formatVND(phieu.daThanhToan)} · Còn nợ {formatVND(phieu.conNo)}
              </span>
            )}
          </div>
          <dd className="font-display text-[28px] font-bold leading-9 tracking-tight text-[#116f7c] tabular-nums">
            {formatVND(phieu.tongTien)}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

function LichSuThanhToan({
  phieu,
  laKeToan,
  onXem,
  onHuyPhieuThu,
}: {
  phieu: InvoiceDetailDto;
  laKeToan: boolean;
  onXem: (p: PaymentSummaryDto) => void;
  onHuyPhieuThu: (p: PaymentSummaryDto) => void;
}) {
  return (
    <Card
      title="Lịch sử thanh toán"
      description="Mỗi lần thanh toán là một phiếu thu; phiếu thu ghi sai được hủy kèm lý do, không xóa"
      bodyClassName="p-0"
    >
      {phieu.phieuThu.length === 0 ? (
        <p className="p-5 text-sm text-[#52677d]">Chưa có khoản thanh toán nào.</p>
      ) : (
        <ul className="divide-y divide-[#e3e8f0]">
          {phieu.phieuThu.map((p) => {
            const huy = p.trangThai === TrangThaiPhieuThu.DA_HUY;
            return (
              <li key={p.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onXem(p)}
                      aria-label={`Xem phiếu thu ${p.ma}`}
                      className="cursor-pointer text-sm font-semibold tabular-nums text-[#116f7c] hover:underline"
                    >
                      {p.ma}
                    </button>
                    <PhieuThuBadge trangThai={p.trangThai} />
                    <Badge variant="outline">{PHUONG_THUC_LABEL[p.phuongThuc]}</Badge>
                  </div>
                  <p className="text-xs leading-[18px] text-[#52677d]">
                    Ngày {formatNgay(p.ngayThanhToan)}
                    {p.maGiaoDich ? ` · Mã GD ${p.maGiaoDich}` : ""}
                    {laKeToan ? ` · Ghi nhận bởi ${p.nguoiGhiNhan.hoTen}` : ""}
                  </p>
                  {huy && p.lyDoHuy && (
                    <p className="text-xs leading-[18px] text-[#9f2424]">Lý do hủy: {p.lyDoHuy}</p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <span
                    className={cn(
                      "text-sm font-semibold tabular-nums",
                      huy ? "text-[#8594a8] line-through" : "text-[#172b4d]",
                    )}
                  >
                    {formatVND(p.soTien)}
                  </span>
                  {laKeToan && !huy && (
                    <Button size="sm" variant="ghost" onClick={() => onHuyPhieuThu(p)}>
                      Hủy phiếu thu
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/** Figma S07 · "Quy tắc công nợ" cho phiếu quá hạn. */
function QuyTacCongNo() {
  const dong = [
    ["Ngày 11 và 15 theo lịch", "Nhắc ngày 11 và 15 · Ghi lại khi đã gửi."],
    ["Phiếu đã phát hành", "Không sửa; sai thì hủy và lập phiếu thay thế."],
    ["Thanh toán nhiều lần", "Số tiền > 0 và không vượt số còn nợ."],
    ["Phần trả thừa", "Ghi vào số dư trả trước của phụ huynh."],
  ] as const;
  return (
    <Card title="Quy tắc công nợ" bodyClassName="p-0">
      <TableScroll>
        <table className="w-full border-collapse text-left">
          <thead>
            <tr>
              <th className={thCls}>Điều kiện</th>
              <th className={thCls}>Vai trò / xử lý cần có</th>
            </tr>
          </thead>
          <tbody>
            {dong.map(([dk, xl]) => (
              <tr key={dk}>
                <td className={`${tdCls} font-semibold`}>{dk}</td>
                <td className={tdCls}>{xl}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </Card>
  );
}

/** Figma S06 · "Kiểm tra phiếu đã phát hành". */
function QuyDinhPhatHanh() {
  return (
    <Card title="Kiểm tra phiếu đã phát hành">
      <ul className="flex flex-col gap-1.5 text-sm leading-[22px] text-[#33465c]">
        <li>Phiếu đã phát hành: sai thì hủy và lập phiếu thay thế.</li>
        <li>
          Kế toán không sửa bản ghi buổi học; điều phối viên xử lý có lý do và nhật ký trước chốt kỳ.
        </li>
        <li>
          Sau ngày 03 tháng kế tiếp, kỳ đã đóng không sửa; điều chỉnh ở kỳ sau. Phiếu đã phát hành
          không quay lại Nháp.
        </li>
      </ul>
    </Card>
  );
}

/** Figma S06 · "Checklist phát hành" — các điều kiện BE kiểm tra khi phát hành phiếu NHAP. */
function ChecklistPhatHanh({
  phieu,
  onPhatHanh,
}: {
  phieu: InvoiceDetailDto;
  onPhatHanh: () => void;
}) {
  const homNay = useHomNay();
  const muc: { ok: boolean; chan?: boolean; text: string }[] = [
    {
      ok: phieu.chiTiet.length > 0,
      text: `Phiếu có dòng học phí (${phieu.chiTiet.length} lớp – học viên)`,
    },
    { ok: phieu.tongTien > 0, text: `Tổng phải thu lớn hơn 0 ₫ (${formatVND(phieu.tongTien)})` },
    {
      // Chỉ nhắc: hạn đã qua thì chọn hạn mới trong hộp thoại Phát hành, không chặn nút.
      ok: !homNay || phieu.hanThanhToan >= homNay,
      chan: false,
      text:
        !homNay || phieu.hanThanhToan >= homNay
          ? `Hạn thanh toán ${formatNgay(phieu.hanThanhToan)} chưa qua`
          : `Hạn thanh toán ${formatNgay(phieu.hanThanhToan)} đã qua – chọn hạn mới khi phát hành`,
    },
    {
      ok: !phieu.dieuChinh || Boolean(phieu.lyDoDieuChinh?.trim()),
      text: "Khoản điều chỉnh (nếu có) đã ghi lý do",
    },
  ];
  const xong = muc.filter((m) => m.ok).length;
  const chan = muc.filter((m) => !m.ok && m.chan !== false).length;
  const canhBaoHan = muc.some((m) => !m.ok && m.chan === false);

  return (
    <Card title="Tình trạng đối soát & Phát hành">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2 rounded-[8px] bg-[#fff7de] p-3.5 text-xs leading-[18px] text-[#7a440a]">
          <p className="font-semibold">
            Checklist phát hành ({xong}/{muc.length} đã xong
            {chan > 0
              ? ` · Còn ${chan} mục chặn`
              : canhBaoHan
                ? " · Sẵn sàng phát hành, cần chọn hạn mới"
                : " · Sẵn sàng phát hành"}):
          </p>
          <ul className="flex flex-col gap-1.5">
            {muc.map((m) => (
              <li key={m.text} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-px flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border",
                    m.ok ? "border-[#116f7c] bg-[#116f7c] text-white" : "border-[#52677d] bg-white",
                  )}
                >
                  {m.ok && <Check className="h-3 w-3" />}
                </span>
                <span className="sr-only">{m.ok ? "Đã xong: " : "Chưa xong: "}</span>
                {m.text}
              </li>
            ))}
          </ul>
        </div>
        <Button onClick={onPhatHanh} disabled={chan > 0} className="self-start">
          <Send className="h-4 w-4" aria-hidden="true" />
          Phát hành phiếu
        </Button>
      </div>
    </Card>
  );
}

/** Figma S06 · "Mốc kế hoạch". */
function MocKeHoach({ phieu }: { phieu: InvoiceDetailDto }) {
  const ngayLap = phieu.ngayLap ? formatNgay(ngayVNTuISO(phieu.ngayLap)) : "—";
  return (
    <Card title="Mốc kế hoạch">
      <ol className="flex flex-col gap-1.5 text-sm font-semibold text-[#172b4d]">
        <li>
          {ngayLap} · Lập phiếu {formatKyThang(phieu.kyThang).toLowerCase()}
        </li>
        <li>
          {phieu.thoiDiemPhatHanh
            ? `${formatNgay(ngayVNTuISO(phieu.thoiDiemPhatHanh))} · Đã phát hành`
            : "Chưa phát hành · Rà soát / phát hành"}
        </li>
        <li>{formatNgay(phieu.hanThanhToan)} · Hạn học phí</li>
      </ol>
      {phieu.trangThai === TrangThaiPhieuHocPhi.NHAP && (
        <p className="mt-4 text-xs text-[#52677d]">Dự kiến · Chưa phát hành hoặc thu tiền.</p>
      )}
    </Card>
  );
}

/** Figma · Gia đình · Thanh toán chuyển khoản VietQR + xác nhận đã chuyển (OQ-5A). */
function HuongDanThanhToan({ phieu }: { phieu: InvoiceDetailDto }) {
  const homNay = useHomNay();
  const daGanKet = useDaGanKet();
  const daGui = useDemoStore((s) => s.chuyenKhoan[phieu.id]);
  const guiChuyenKhoan = useDemoStore((s) => s.guiChuyenKhoan);
  const [ngay, setNgay] = useState("");
  const [soTien, setSoTien] = useState(String(phieu.conNo));
  const [maGd, setMaGd] = useState("");
  const [loiGui, setLoiGui] = useState<string | null>(null);
  const noiDung = noiDungChuyenKhoan(phieu.ma, phieu.chiTiet[0]?.hocVien.hoTen);

  const daGuiThongBao = daGanKet && Boolean(daGui);

  return (
    <div className="flex flex-col gap-4">
      <PaymentQRBox
        amount={phieu.conNo}
        transferContent={noiDung}
        note={
          <>
            Hạn thanh toán <strong className="font-semibold">{formatNgay(phieu.hanThanhToan)}</strong>.
            Không hỗ trợ cổng thanh toán trực tuyến; sau khi chuyển khoản hoặc nộp tiền mặt tại trung tâm, kế toán đối chiếu sao kê và cập nhật trạng thái phiếu.
          </>
        }
      />

      <Card title="Báo đã chuyển khoản">
        <div className="flex flex-col gap-4">
          {daGuiThongBao && daGui ? (
            <>
              <Notice tone="success" small>
                Đã gửi thông báo chuyển khoản lúc {formatGioNgay(daGui.at)} ·{" "}
                {formatVND(daGui.soTien)} · mã GD <span className="font-mono">{daGui.maGiaoDich}</span>.
                Kế toán sẽ đối chiếu sao kê và ghi nhận thanh toán.
              </Notice>
              <Button disabled className="w-full sm:w-auto self-start">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Đã gửi thông báo ({formatDdMmHhMm(daGui.at)})
              </Button>
            </>
          ) : (
            <form
              noValidate
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                const tien = Number(soTien);
                const ngayGui = ngay || homNay;
                if (!Number.isInteger(tien) || tien <= 0)
                  return setLoiGui("Nhập số tiền lớn hơn 0.");
                if (!maGd.trim()) return setLoiGui("Nhập mã giao dịch ngân hàng.");
                if (!ngayGui) return setLoiGui("Chọn ngày chuyển.");
                setLoiGui(null);
                guiChuyenKhoan(phieu.id, {
                  ngay: ngayGui,
                  soTien: tien,
                  maGiaoDich: maGd.trim(),
                });
              }}
            >
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <DateField
                  variant="dialog"
                  label="Ngày chuyển"
                  value={ngay || homNay}
                  max={homNay || undefined}
                  onChange={(e) => setNgay(e.target.value)}
                />
                <Field
                  variant="dialog"
                  label="Số tiền đã chuyển (₫)"
                  inputMode="numeric"
                  value={soTien}
                  onChange={(e) => setSoTien(e.target.value.replace(/\D/g, ""))}
                />
                <Field
                  variant="dialog"
                  label="Mã giao dịch"
                  value={maGd}
                  maxLength={100}
                  onChange={(e) => setMaGd(e.target.value)}
                  placeholder="Ví dụ: 051226-042"
                />
              </div>
              {loiGui && <ErrorState variant="inline" message={loiGui} />}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs leading-[18px] text-[#52677d]">
                  Thông báo chuyển khoản lưu tạm trên trình duyệt đến khi trung tâm đối chiếu.
                </p>
                <Button type="submit">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Xác nhận đã chuyển khoản
                </Button>
              </div>
            </form>
          )}
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------ Hộp thoại --------------------------- */

interface DialogProps {
  phieu: InvoiceDetailDto;
  onClose: () => void;
  onDone: (message: string) => void;
}

/** Figma B07 · "Phiếu thu đã đối chiếu" (chỉ đọc). */
function PhieuThuDoiChieuDialog({
  phieu,
  phieuThu,
  hienKeToan,
  onClose,
}: {
  phieu: InvoiceDetailDto;
  phieuThu: PaymentSummaryDto;
  hienKeToan: boolean;
  onClose: () => void;
}) {
  const huy = phieuThu.trangThai === TrangThaiPhieuThu.DA_HUY;
  const hocVien = phieu.chiTiet[0]?.hocVien.hoTen;
  const box = "rounded-[8px] border border-[#bac7d6] bg-white px-3.5 py-3 text-sm text-[#33465c]";
  return (
    <Modal title="Phiếu thu đã đối chiếu" onClose={onClose} maxWidth="max-w-[620px]">
      <div className="flex flex-col gap-4">
        <p className="text-sm font-semibold tabular-nums text-[#116f7c]">
          {phieuThu.ma} · {formatNgay(phieuThu.ngayThanhToan)}
        </p>
        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] font-semibold text-[#172b4d]">Người thanh toán</p>
          <p className={box}>
            {phieu.nguoiThanhToan.hoTen}
            {hocVien ? ` · Học viên ${hocVien}` : ""}
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] font-semibold text-[#172b4d]">Phiếu học phí liên quan</p>
          <p className={box}>
            {phieu.ma} · Học phí {formatKyThang(phieu.kyThang).toLowerCase()}
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] font-semibold text-[#172b4d]">Số tiền đã ghi nhận</p>
          <p className={cn(box, "tabular-nums", huy && "text-[#8594a8] line-through")}>
            {formatVND(phieuThu.soTien)}
          </p>
        </div>
        <div className="flex flex-col gap-0.5 text-sm text-[#33465c]">
          <p>
            Phương thức: {PHUONG_THUC_LABEL[phieuThu.phuongThuc]}
            {phieuThu.maGiaoDich ? ` · Mã GD ${phieuThu.maGiaoDich}` : ""}
          </p>
          {hienKeToan && <p>Kế toán ghi nhận: {phieuThu.nguoiGhiNhan.hoTen}</p>}
          <p>
            Trạng thái:{" "}
            {huy
              ? `Đã hủy${phieuThu.lyDoHuy ? ` · ${phieuThu.lyDoHuy}` : ""}`
              : phieu.conNo === 0
                ? "Đã thanh toán đủ."
                : `Hợp lệ · phiếu còn nợ ${formatVND(phieu.conNo)}.`}
          </p>
        </div>
        <Notice tone="brand" small>
          Đây là phiếu thu đã đối chiếu của kỳ {formatKyThang(phieu.kyThang).toLowerCase()}. Không phải
          thông báo chuyển tiền đang chờ xử lý.
        </Notice>
        <div>
          <Button onClick={onClose}>Đóng phiếu thu</Button>
        </div>
      </div>
    </Modal>
  );
}

function DieuChinhDialog({ phieu, onClose, onDone }: DialogProps) {
  const queryClient = useQueryClient();
  const mutation = useBillingAdjust();
  const [giaTri, setGiaTri] = useState(String(phieu.dieuChinh ?? 0));
  const [lyDo, setLyDo] = useState(phieu.lyDoDieuChinh ?? "");
  const [loi, setLoi] = useState<string | null>(null);

  const soTien = giaTri.trim() === "" ? 0 : Number(giaTri);
  const hopLe = Number.isInteger(soTien) && Math.abs(soTien) <= 1_000_000_000;
  const tongMoi = phieu.tongThanhTienLop + (hopLe ? soTien : 0);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoi(null);
    if (!hopLe) return setLoi("Khoản điều chỉnh phải là số nguyên (₫), tối đa ±1.000.000.000.");
    if (soTien !== 0 && !lyDo.trim()) return setLoi("Cần nhập lý do khi điều chỉnh khác 0.");
    if (tongMoi < 0) return setLoi("Tổng tiền sau điều chỉnh không được âm.");
    try {
      await mutation.mutateAsync({
        id: phieu.id,
        data: {
          dieuChinh: soTien,
          lyDoDieuChinh: soTien !== 0 ? lyDo.trim() : undefined,
        },
      });
      await invalidateTaiChinh(queryClient);
      onDone(
        soTien === 0
          ? "Đã bỏ khoản điều chỉnh."
          : `Đã ghi điều chỉnh ${formatSignedVND(soTien)}. Tổng phải thu mới: ${formatVND(tongMoi)}.`,
      );
    } catch (err) {
      setLoi(extractApiError(err, "Không thể lưu điều chỉnh.").message);
    }
  };

  return (
    <Modal title="Điều chỉnh phiếu nháp" onClose={onClose} disableClose={mutation.isPending}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field
          variant="dialog"
          label="Khoản điều chỉnh (₫)"
          type="number"
          inputMode="numeric"
          step={1000}
          value={giaTri}
          onChange={(e) => setGiaTri(e.target.value)}
          hint="Âm = giảm trừ, dương = truy thu, 0 = bỏ điều chỉnh."
          disabled={mutation.isPending}
        />
        <TextareaField
          variant="dialog"
          label="Lý do"
          rows={3}
          maxLength={500}
          placeholder="Ví dụ: Giảm trừ phần trả thừa kỳ trước"
          value={lyDo}
          onChange={(e) => setLyDo(e.target.value)}
          disabled={mutation.isPending || soTien === 0}
        />
        <p className="text-sm text-[#33465c]">
          Tổng phải thu sau điều chỉnh:{" "}
          <b className={cn("tabular-nums", tongMoi < 0 && "text-[#9f2424]")}>{formatVND(tongMoi)}</b>
        </p>
        {loi && (
          <p role="alert" className="rounded-[8px] border border-[#c93b3b]/30 bg-[#fdeeee] px-3 py-2 text-xs font-medium text-[#9f2424]">
            {loi}
          </p>
        )}
        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            Lưu điều chỉnh
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function PhatHanhDialog({ phieu, onClose, onDone }: DialogProps) {
  const queryClient = useQueryClient();
  const mutation = useBillingIssue();
  const homNay = useHomNay();
  const [han, setHan] = useState(phieu.hanThanhToan);
  const [loi, setLoi] = useState<string | null>(null);

  const phieuKhong = phieu.tongTien <= 0;
  const hanDaQua = Boolean(homNay) && Boolean(han) && han < homNay;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoi(null);
    if (!han) return setLoi("Chọn hạn thanh toán.");
    if (homNay && han < homNay) return setLoi("Hạn thanh toán không được trước hôm nay.");
    try {
      await mutation.mutateAsync({
        id: phieu.id,
        data: { hanThanhToan: han !== phieu.hanThanhToan ? han : undefined },
      });
      await invalidateTaiChinh(queryClient);
      onDone(`Đã phát hành phiếu ${phieu.ma}. Hạn thanh toán ${formatNgay(han)}; phụ huynh đã có thể xem phiếu.`);
    } catch (err) {
      setLoi(extractApiError(err, "Không thể phát hành phiếu.").message);
    }
  };

  return (
    <Modal title="Phát hành phiếu học phí" onClose={onClose} disableClose={mutation.isPending}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <p className="text-sm leading-6 text-[#33465c]">
          Phiếu <b>{phieu.ma}</b> · {phieu.nguoiThanhToan.hoTen} · tổng{" "}
          <b className="tabular-nums">{formatVND(phieu.tongTien)}</b>. Sau khi phát hành, các buổi trong
          phiếu bị khóa và không còn chỉnh sửa trực tiếp được (sai sót xử lý bằng điều chỉnh ở kỳ sau).
        </p>
        {phieuKhong && (
          <Notice tone="warning" small>
            Phiếu có tổng 0 ₫ nên hệ thống sẽ không cho phát hành.
          </Notice>
        )}
        {hanDaQua && (
          <Notice tone="warning" small>
            Hạn thanh toán {formatNgay(han)} đã qua. Hãy chọn ngày từ hôm nay trở đi để phát hành.
          </Notice>
        )}
        <DateField
          variant="dialog"
          label="Hạn thanh toán"
          value={han}
          min={homNay || undefined}
          onChange={(e) => setHan(e.target.value)}
          hint="Mặc định là ngày 10 tháng sau kỳ."
          disabled={mutation.isPending}
        />
        {loi && (
          <p role="alert" className="rounded-[8px] border border-[#c93b3b]/30 bg-[#fdeeee] px-3 py-2 text-xs font-medium text-[#9f2424]">
            {loi}
          </p>
        )}
        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Quay lại
          </Button>
          <Button type="submit" isLoading={mutation.isPending} disabled={phieuKhong || hanDaQua}>
            Phát hành
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function HuyPhieuDialog({ phieu, onClose, onDone }: DialogProps) {
  const queryClient = useQueryClient();
  const mutation = useBillingCancel();
  const [lyDo, setLyDo] = useState("");
  const [loi, setLoi] = useState<string | null>(null);
  const [loiLyDo, setLoiLyDo] = useState<string | undefined>();

  const xacNhan = async () => {
    setLoi(null);
    if (!lyDo.trim()) return setLoiLyDo("Cần nhập lý do hủy phiếu.");
    setLoiLyDo(undefined);
    try {
      await mutation.mutateAsync({ id: phieu.id, data: { lyDoHuy: lyDo.trim() } });
      await invalidateTaiChinh(queryClient);
      onDone(`Đã hủy phiếu ${phieu.ma}. Công nợ của phiếu về 0.`);
    } catch (err) {
      setLoi(extractApiError(err, "Không thể hủy phiếu.").message);
    }
  };

  return (
    <ConfirmDialog
      title="Hủy phiếu học phí"
      description={
        <>
          Hủy phiếu <b>{phieu.ma}</b> của {phieu.nguoiThanhToan.hoTen}? Phiếu chuyển sang trạng thái
          đã hủy và công nợ về 0. Không thể hoàn tác.
        </>
      }
      confirmLabel="Hủy phiếu"
      cancelLabel="Quay lại"
      isLoading={mutation.isPending}
      errorMessage={loi ?? undefined}
      reasonField={{
        label: "Lý do hủy",
        placeholder: "Ví dụ: Miễn học phí tháng này theo quyết định của chủ trung tâm",
        value: lyDo,
        onChange: setLyDo,
        error: loiLyDo,
      }}
      onConfirm={xacNhan}
      onClose={onClose}
    />
  );
}

function HuyPhieuThuDialog({
  phieuThu,
  onClose,
  onDone,
}: {
  phieuThu: PaymentSummaryDto;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const queryClient = useQueryClient();
  const mutation = usePaymentsCancel();
  const [lyDo, setLyDo] = useState("");
  const [loi, setLoi] = useState<string | null>(null);
  const [loiLyDo, setLoiLyDo] = useState<string | undefined>();

  const xacNhan = async () => {
    setLoi(null);
    if (!lyDo.trim()) return setLoiLyDo("Cần nhập lý do hủy phiếu thu.");
    setLoiLyDo(undefined);
    try {
      const res = await mutation.mutateAsync({ id: phieuThu.id, data: { lyDoHuy: lyDo.trim() } });
      await invalidateTaiChinh(queryClient);
      onDone(
        `Đã hủy phiếu thu ${phieuThu.ma}. Phiếu ${res.phieuHocPhi.ma} tính lại: đã thanh toán ${formatVND(res.phieuHocPhi.daThanhToan)}, còn nợ ${formatVND(res.phieuHocPhi.conNo)}.`,
      );
    } catch (err) {
      setLoi(extractApiError(err, "Không thể hủy phiếu thu.").message);
    }
  };

  return (
    <ConfirmDialog
      title="Hủy phiếu thu"
      description={
        <>
          Hủy phiếu thu <b>{phieuThu.ma}</b> ({formatVND(phieuThu.soTien)})? Phiếu học phí sẽ tự tính lại
          số đã thanh toán, còn nợ và trạng thái. Phiếu thu không bị xóa, chỉ chuyển sang đã hủy.
        </>
      }
      confirmLabel="Hủy phiếu thu"
      cancelLabel="Quay lại"
      isLoading={mutation.isPending}
      errorMessage={loi ?? undefined}
      reasonField={{
        label: "Lý do hủy",
        placeholder: "Ví dụ: Ghi nhầm số tiền, sẽ lập lại phiếu thu đúng",
        value: lyDo,
        onChange: setLyDo,
        error: loiLyDo,
      }}
      onConfirm={xacNhan}
      onClose={onClose}
    />
  );
}
