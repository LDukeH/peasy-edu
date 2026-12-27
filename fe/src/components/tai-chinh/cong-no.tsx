"use client";

/**
 * Kế toán · Công nợ phụ huynh (Figma "Tài chính · Công nợ phụ huynh").
 * → BE: GET /api/billing/invoices?trangThai=QUA_HAN (tuổi nợ tính ở client từ hanThanhToan).
 * Chưa có endpoint lưu lịch sử nhắc nợ / đề nghị xóa nợ → các cột "Đã nhắc", "Phụ trách" và nút
 * "Đề nghị xóa nợ" của Figma chưa làm; "Nhắc nợ" tạo sẵn nội dung để sao chép gửi phụ huynh.
 */
import { keepPreviousData } from "@tanstack/react-query";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, Copy, Phone, Wallet } from "lucide-react";
import { TrangThaiPhieuHocPhi, type InvoiceSummaryDto } from "@/api/generated/model";
import { useBillingFindAll } from "@/api/generated/peasyApi";
import { DataTable, type ColumnDef } from "@/components/common/data-table";
import { TableFilterBar } from "@/components/common/table-filter-bar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { MoneyText } from "@/components/ui/money-text";
import { useAuthSession } from "@/hooks/use-auth-session";
import { formatGioNgay, useDaGanKet, useDemoStore } from "@/lib/tai-chinh/demo-store";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import {
  NHOM_TUOI_NO,
  formatNgay,
  nhomTuoiNo,
  soNgayQuaHan,
  type NhomTuoiNo,
} from "@/lib/tai-chinh/data";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { formatVND } from "@/lib/utils";
import { GhiNhanThanhToanModal } from "./ghi-nhan-thanh-toan-modal";
import { ApiErrorNotice, Card, KpiCard } from "./ui";

const PAGE_SIZE = 10;
const NGUONG_GOI_DIEN = 15;
const NGUONG_TAM_DUNG_LOP = 30;

type Dong = InvoiceSummaryDto & { soNgay: number };

function noiDungNhacNo(p: Dong): string {
  return (
    `Kính gửi ${p.nguoiThanhToan.hoTen}, trung tâm PeasyEdu xin nhắc phiếu học phí ${p.ma} ` +
    `còn nợ ${formatVND(p.conNo)}, hạn thanh toán ${formatNgay(p.hanThanhToan)} (đã quá ${p.soNgay} ngày). ` +
    `Phụ huynh vui lòng thanh toán sớm hoặc liên hệ trung tâm nếu cần hỗ trợ. Trân trọng cảm ơn.`
  );
}

export function CongNoPhuHuynh() {
  const homNay = useHomNay();
  const [searchInput, setSearchInput] = useState("");
  const [tuoi, setTuoi] = useState<"" | NhomTuoiNo>("");
  const [page, setPage] = useState(1);
  const [chonId, setChonId] = useState<number | null>(null);
  const [thuTien, setThuTien] = useState<InvoiceSummaryDto | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);
  const [daChep, setDaChep] = useState<number | null>(null);
  const [xoaNoId, setXoaNoId] = useState<number | null>(null);
  const [lyDoXoa, setLyDoXoa] = useState("");
  const [loiXoa, setLoiXoa] = useState<string | undefined>();
  const { user } = useAuthSession();
  const tenToi = user?.hoTen ?? "Kế toán";
  const daGanKet = useDaGanKet();
  const nhacNo = useDemoStore((s) => s.nhacNo);
  const xoaNo = useDemoStore((s) => s.xoaNo);
  const ghiNhacNo = useDemoStore((s) => s.ghiNhacNo);
  const guiDeNghiXoaNo = useDemoStore((s) => s.guiDeNghiXoaNo);

  const quaHan = useBillingFindAll(
    { trangThai: TrangThaiPhieuHocPhi.QUA_HAN, page: 1, pageSize: 100 },
    { query: { placeholderData: keepPreviousData } },
  );
  const tatCa = useBillingFindAll(
    { page: 1, pageSize: 1 },
    { query: { placeholderData: keepPreviousData } },
  );
  // Phiếu NHAP chưa phát hành nên không phải công nợ: trừ ra khỏi "Chưa đến hạn".
  const nhap = useBillingFindAll(
    { trangThai: TrangThaiPhieuHocPhi.NHAP, page: 1, pageSize: 1 },
    { query: { placeholderData: keepPreviousData } },
  );

  const dong: Dong[] = useMemo(
    () =>
      (quaHan.data?.items ?? [])
        .map((p) => ({ ...p, soNgay: homNay ? soNgayQuaHan(p.hanThanhToan, homNay) : 0 }))
        .sort((a, b) => b.soNgay - a.soNgay),
    [quaHan.data, homNay],
  );

  const nhom = NHOM_TUOI_NO.map((n) => {
    const ds = dong.filter((d) => nhomTuoiNo(d.soNgay) === n.key);
    return { ...n, soPhieu: ds.length, soTien: ds.reduce((t, d) => t + d.conNo, 0) };
  });
  const tongQuaHan = quaHan.data?.tongHop.conNo ?? 0;
  const chuaDenHan =
    tatCa.data && quaHan.data && nhap.data
      ? Math.max(0, tatCa.data.tongHop.conNo - tongQuaHan - nhap.data.tongHop.conNo)
      : null;

  const tuKhoa = searchInput.trim().toLowerCase();
  const loc = dong.filter(
    (d) =>
      (tuoi === "" || nhomTuoiNo(d.soNgay) === tuoi) &&
      (tuKhoa === "" ||
        d.ma.toLowerCase().includes(tuKhoa) ||
        d.nguoiThanhToan.hoTen.toLowerCase().includes(tuKhoa) ||
        d.nguoiThanhToan.ma.toLowerCase().includes(tuKhoa)),
  );
  const trang = loc.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const dangChon = dong.find((d) => d.id === chonId) ?? null;

  const chepNhac = async (p: Dong) => {
    ghiNhacNo(p.id, tenToi);
    try {
      await navigator.clipboard.writeText(noiDungNhacNo(p));
      setDaChep(p.id);
      window.setTimeout(() => setDaChep((id) => (id === p.id ? null : id)), 2000);
    } catch {
      // Clipboard bị chặn: người dùng có thể mở phiếu để lấy thông tin.
    }
  };

  const cot: ColumnDef<Dong>[] = [
    {
      header: "Phiếu / phụ huynh",
      cell: (p) => (
        <div className="flex min-w-0 flex-col">
          <Link
            href={`/admin/tai-chinh/phieu-hoc-phi/${p.id}`}
            className="font-mono font-semibold tabular-nums text-[#116f7c] hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            {p.ma}
          </Link>
          <span className="text-[#172b4d]">{p.nguoiThanhToan.hoTen}</span>
        </div>
      ),
    },
    {
      header: "Còn nợ",
      headerClassName: "text-right",
      className: "text-right",
      cell: (p) => <MoneyText amount={p.conNo} tone="overdue" size="table" />,
    },
    {
      header: "Hạn / Quá hạn",
      className: "whitespace-nowrap tabular-nums",
      cell: (p) => (
        <div className="flex flex-col">
          <span>{formatNgay(p.hanThanhToan)}</span>
          <span className="text-xs text-[#52677d]">{p.soNgay} ngày</span>
        </div>
      ),
    },
    {
      header: "Đã nhắc",
      className: "whitespace-nowrap tabular-nums text-xs",
      cell: (p) => {
        const ds = daGanKet ? (nhacNo[p.id] ?? []) : [];
        return ds.length === 0 ? (
          <span className="text-[#8594a8]">Chưa nhắc</span>
        ) : (
          <div className="flex flex-col">
            <span>{formatGioNgay(ds[ds.length - 1]!.at)}</span>
            <span className="text-[#52677d]">{ds.length} lần</span>
          </div>
        );
      },
    },
    {
      header: "Phụ trách",
      className: "text-xs",
      cell: (p) => {
        const ds = daGanKet ? (nhacNo[p.id] ?? []) : [];
        return ds.length ? ds[ds.length - 1]!.by : <span className="text-[#8594a8]">—</span>;
      },
    },
    {
      header: "Cảnh báo",
      cell: (p) =>
        daGanKet && xoaNo[p.id] ? (
          <StatusBadge tone="info" label="Đề nghị xóa nợ · chờ duyệt" />
        ) : p.soNgay > NGUONG_TAM_DUNG_LOP ? (
          <StatusBadge tone="danger" label="Sẽ tạm dừng lớp sau 3 ngày" />
        ) : p.soNgay >= NGUONG_GOI_DIEN ? (
          <StatusBadge tone="warning" label="Cần gọi điện" />
        ) : (
          <StatusBadge tone="neutral" label="Nhắc nợ" />
        ),
    },
    {
      header: "",
      className: "text-right",
      cell: (p) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={(e) => {
            e.stopPropagation();
            setChonId(p.id);
          }}
        >
          Xử lý
        </Button>
      ),
    },
  ];

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Công nợ phụ huynh"
        actions={<Badge variant="neutral">Không tính lãi phạt</Badge>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Chưa đến hạn"
          value={chuaDenHan !== null ? formatVND(chuaDenHan) : "—"}
          hint="Còn nợ, trong hạn thanh toán"
        />
        {nhom.map((n) => (
          <KpiCard
            key={n.key}
            label={n.label}
            tone={n.soTien > 0 ? "danger" : "default"}
            value={quaHan.data ? formatVND(n.soTien) : "—"}
            hint={quaHan.data ? `${n.soPhieu} phiếu` : undefined}
          />
        ))}
      </div>

      <Notice tone="brand">
        Không tính lãi phạt; không mở lớp mới cho phụ huynh nợ quá hạn.
        <br />
        Tổng quá hạn: {formatVND(tongQuaHan)} / {quaHan.data?.total ?? 0} phiếu · Gọi điện từ ngày quá hạn thứ{" "}
        {NGUONG_GOI_DIEN}.
      </Notice>

      {thongBao && (
        <Notice tone="success" title="Đã ghi nhận thanh toán">
          {thongBao}
        </Notice>
      )}

      <Card title="Danh sách công nợ">
        <TableFilterBar
          className="mb-4 border-0 p-0"
          searchValue={searchInput}
          onSearchChange={(v) => {
            setSearchInput(v);
            setPage(1);
          }}
          searchPlaceholder="Tìm mã phiếu hoặc phụ huynh…"
          searchAriaLabel="Tìm kiếm công nợ"
          activeFilterCount={tuoi ? 1 : 0}
          onResetFilters={() => {
            setSearchInput("");
            setTuoi("");
            setPage(1);
          }}
          filters={
            <select
              aria-label="Tuổi nợ"
              value={tuoi}
              onChange={(e) => {
                setTuoi(e.target.value as "" | NhomTuoiNo);
                setPage(1);
              }}
              className="h-10 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-[13px] text-[#33465c] focus:border-[#116f7c] focus:outline-none"
            >
              <option value="">Tất cả quá hạn</option>
              {NHOM_TUOI_NO.map((n) => (
                <option key={n.key} value={n.key}>
                  {n.label.replace("Quá hạn ", "")}
                </option>
              ))}
            </select>
          }
        />

        {quaHan.isError ? (
          <ApiErrorNotice error={quaHan.error} fallback="Không tải được công nợ: vui lòng thử lại." />
        ) : (
          <DataTable
            columns={cot}
            data={trang}
            isLoading={quaHan.isPending}
            keyExtractor={(p) => p.id}
            pageSize={PAGE_SIZE}
            page={page}
            total={loc.length}
            onPageChange={setPage}
            unitLabel="phiếu quá hạn"
            onRowClick={(p) => setChonId(p.id)}
            emptyTitle={
              dong.length === 0 ? "Không có công nợ quá hạn" : "Không có phiếu khớp bộ lọc"
            }
            emptyDescription={
              dong.length === 0
                ? "Không có phiếu quá hạn: không có công nợ cần xử lý."
                : "Thử đổi tuổi nợ hoặc từ khóa tìm kiếm."
            }
            renderMobileCard={(p) => (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#116f7c]">{p.ma}</span>
                  <MoneyText amount={p.conNo} tone="overdue" size="table" />
                </div>
                <span className="text-sm text-[#172b4d]">{p.nguoiThanhToan.hoTen}</span>
                <span className="text-xs text-[#52677d]">
                  Hạn {formatNgay(p.hanThanhToan)} · quá {p.soNgay} ngày
                </span>
              </div>
            )}
          />
        )}
        {quaHan.data && (
          <p className="mt-3 text-xs text-[#52677d]">
            Hiển thị {loc.length} phiếu quá hạn / {tatCa.data?.total ?? "—"} phiếu trong hệ thống.
          </p>
        )}
      </Card>

      {dangChon && (
        <Card title={`Xử lý ${dangChon.ma} · ${dangChon.nguoiThanhToan.hoTen}`}>
          <div className="flex flex-col gap-4">
            <p className="text-sm leading-6 text-[#172b4d]">
              Còn nợ <b className="tabular-nums">{formatVND(dangChon.conNo)}</b> · Hạn{" "}
              {formatNgay(dangChon.hanThanhToan)} · Quá hạn {dangChon.soNgay} ngày.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button onClick={() => chepNhac(dangChon)}>
                {daChep === dangChon.id ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" /> Đã chép nội dung
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" /> Nhắc nợ (chép nội dung)
                  </>
                )}
              </Button>
              {dangChon.soNgay >= NGUONG_GOI_DIEN && dangChon.nguoiThanhToan.soDienThoai ? (
                <a
                  href={`tel:${dangChon.nguoiThanhToan.soDienThoai}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[8px] border border-[#dce4eb] bg-white px-4 text-sm font-semibold text-[#33465c] hover:bg-[#f5f8fa]"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Gọi điện {dangChon.nguoiThanhToan.soDienThoai}
                </a>
              ) : (
                <Button variant="secondary" disabled>
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Gọi điện
                </Button>
              )}
              <Button
                variant="secondary"
                disabled={daGanKet && Boolean(xoaNo[dangChon.id])}
                onClick={() => {
                  setLyDoXoa("");
                  setLoiXoa(undefined);
                  setXoaNoId(dangChon.id);
                }}
              >
                Đề nghị xóa nợ
              </Button>
              <Button variant="secondary" onClick={() => setThuTien(dangChon)}>
                <Wallet className="h-4 w-4" aria-hidden="true" />
                Ghi nhận thanh toán
              </Button>
              <Link
                href={`/admin/tai-chinh/phieu-hoc-phi/${dangChon.id}`}
                className="inline-flex h-10 items-center justify-center rounded-[8px] px-3 text-sm font-semibold text-[#116f7c] hover:underline"
              >
                Mở phiếu
              </Link>
            </div>
            <p className="text-xs leading-[18px] text-[#52677d]">
              {daGanKet && nhacNo[dangChon.id]?.length
                ? `Đã nhắc ${nhacNo[dangChon.id]!.map((n) => formatGioNgay(n.at)).join(", ")}. `
                : ""}
              {daGanKet && xoaNo[dangChon.id]
                ? `Đã đề nghị xóa nợ (${xoaNo[dangChon.id]!.lyDo}) — chờ Chủ trung tâm duyệt. `
                : ""}
              Gọi điện mở khi quá hạn ≥ {NGUONG_GOI_DIEN} ngày và có số điện thoại. Xóa nợ cần Chủ trung
              tâm duyệt; chưa duyệt thì vẫn giữ công nợ.
              {dangChon.soNgay > NGUONG_TAM_DUNG_LOP &&
                " Quá hạn trên 30 ngày: lớp sẽ tạm dừng sau 3 ngày thông báo."}
            </p>
          </div>
        </Card>
      )}

      <p className="text-xs text-[#52677d]">
        Lịch sử nhắc nợ và đề nghị xóa nợ đang là dữ liệu demo lưu trong trình duyệt này (chưa có API).
      </p>

      {xoaNoId !== null && (
        <Modal title="Đề nghị xóa nợ" onClose={() => setXoaNoId(null)}>
          <div className="flex flex-col gap-4">
            <TextareaField
              variant="dialog"
              label="Lý do xóa nợ *"
              rows={3}
              maxLength={500}
              value={lyDoXoa}
              onChange={(e) => setLyDoXoa(e.target.value)}
              error={loiXoa}
              placeholder="Nhập lý do trước khi gửi đề nghị…"
            />
            <p className="text-xs text-[#52677d]">
              Xóa nợ cần Chủ trung tâm duyệt; chưa duyệt thì vẫn giữ công nợ.
            </p>
            <div className="flex justify-end gap-2.5">
              <Button variant="secondary" onClick={() => setXoaNoId(null)}>
                Hủy
              </Button>
              <Button
                onClick={() => {
                  if (!lyDoXoa.trim()) return setLoiXoa("Thiếu lý do · chưa thể gửi đề nghị.");
                  guiDeNghiXoaNo(xoaNoId, lyDoXoa.trim(), tenToi);
                  setXoaNoId(null);
                }}
              >
                Gửi đề nghị
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {thuTien && (
        <GhiNhanThanhToanModal
          phieu={thuTien}
          onClose={() => setThuTien(null)}
          onDone={(message) => {
            setThuTien(null);
            setThongBao(message);
          }}
        />
      )}
    </div>
  );
}
