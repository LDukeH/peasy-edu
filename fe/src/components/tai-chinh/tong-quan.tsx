"use client";

/**
 * Kế toán · Tổng quan (Figma "Kế toán · Tổng quan").
 * Gom số liệu từ các list có sẵn: GET /api/billing/invoices, /api/payrolls, /api/payments.
 * Không có endpoint tổng hợp riêng nên mỗi khối là một truy vấn pageSize nhỏ lấy `total`/`tongHop`.
 */
import { keepPreviousData } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Download, Printer } from "lucide-react";
import { TrangThaiBangThuLao, TrangThaiPhieuHocPhi } from "@/api/generated/model";
import {
  useBillingFindAll,
  usePaymentsFindAll,
  usePayrollsFindAll,
} from "@/api/generated/peasyApi";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import {
  formatKyThang,
  formatNgay,
  kyThangTruoc,
} from "@/lib/tai-chinh/data";
import { taiCsv } from "@/lib/tai-chinh/export";
import { formatGioNgay, useDaGanKet, useDemoStore } from "@/lib/tai-chinh/demo-store";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { formatVND } from "@/lib/utils";
import {
  ApiErrorNotice,
  BangThuLaoBadge,
  Card,
  KpiCard,
  KyThangSelect,
  TableScroll,
  tdCls,
  thCls,
} from "./ui";

const NHOM_PHIEU = [
  {
    nhan: "Nháp chờ rà soát",
    trangThai: TrangThaiPhieuHocPhi.NHAP,
    theoKy: true,
    tien: "tongTien",
  },
  {
    nhan: "Đã phát hành · chờ thanh toán",
    trangThai: TrangThaiPhieuHocPhi.DA_PHAT_HANH,
    theoKy: true,
    tien: "conNo",
  },
  {
    nhan: "Thanh toán một phần",
    trangThai: TrangThaiPhieuHocPhi.THANH_TOAN_MOT_PHAN,
    theoKy: true,
    tien: "conNo",
  },
  {
    nhan: "Quá hạn cần nhắc (mọi kỳ)",
    trangThai: TrangThaiPhieuHocPhi.QUA_HAN,
    theoKy: false,
    tien: "conNo",
  },
] as const;

function useNhomPhieu(trangThai: TrangThaiPhieuHocPhi, kyThang: string | undefined, san: boolean) {
  return useBillingFindAll(
    { page: 1, pageSize: 1, trangThai, kyThang },
    { query: { enabled: san, placeholderData: keepPreviousData } },
  );
}

export function TongQuanTaiChinh() {
  const homNay = useHomNay();
  const [kyChon, setKyChon] = useState<string | null>(null);
  const ky = kyChon ?? (homNay ? kyThangTruoc(homNay) : "");
  const san = ky !== "";

  const nhom = [
    useNhomPhieu(NHOM_PHIEU[0].trangThai, NHOM_PHIEU[0].theoKy ? ky : undefined, san),
    useNhomPhieu(NHOM_PHIEU[1].trangThai, NHOM_PHIEU[1].theoKy ? ky : undefined, san),
    useNhomPhieu(NHOM_PHIEU[2].trangThai, NHOM_PHIEU[2].theoKy ? ky : undefined, san),
    useNhomPhieu(NHOM_PHIEU[3].trangThai, NHOM_PHIEU[3].theoKy ? ky : undefined, san),
  ];

  const thuLaoNhap = usePayrollsFindAll(
    { page: 1, pageSize: 5, kyThang: ky, trangThai: TrangThaiBangThuLao.NHAP },
    { query: { enabled: san, placeholderData: keepPreviousData } },
  );
  const thuLaoKy = usePayrollsFindAll(
    { page: 1, pageSize: 5, kyThang: ky },
    { query: { enabled: san, placeholderData: keepPreviousData } },
  );
  const phieuThu = usePaymentsFindAll(
    { page: 1, pageSize: 5 },
    { query: { placeholderData: keepPreviousData } },
  );

  const daGanKet = useDaGanKet();
  const chuyenKhoan = useDemoStore((s) => s.chuyenKhoan);
  const dsChuyenKhoan = daGanKet
    ? Object.entries(chuyenKhoan)
        .map(([id, v]) => ({ id: Number(id), ...v }))
        .sort((a, b) => b.at.localeCompare(a.at))
    : [];

  const loi = nhom.find((n) => n.isError)?.error ?? thuLaoKy.error ?? phieuThu.error;

  const xuat = () => {
    taiCsv(
      `tong-quan-tai-chinh-${ky}`,
      ["Nhóm phiếu", "Số phiếu", "Số tiền"],
      NHOM_PHIEU.map((n, i) => {
        const d = nhom[i]?.data;
        return [n.nhan, d?.total ?? "", d ? d.tongHop[n.tien] : ""];
      }),
    );
  };

  const [nhap, , , quaHan] = nhom;

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <PageHeader
        title="Tổng quan tài chính"
        description={`Việc cần xử lý của kế toán · ${ky ? formatKyThang(ky) : "đang tải kỳ"}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              Tải báo cáo PDF
            </Button>
            <Button variant="secondary" onClick={xuat} disabled={!nhom.every((n) => n.data)}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Xuất dữ liệu Excel
            </Button>
          </>
        }
      />

      <div className="grid gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-4 sm:grid-cols-[220px_1fr] sm:items-end print:hidden">
        <KyThangSelect label="Kỳ" value={ky} onChange={setKyChon} homNay={homNay} />
        <p className="text-xs leading-[18px] text-[#52677d]">
          Phiếu nháp, chờ thanh toán và thanh toán một phần tính theo kỳ đang chọn; công nợ quá hạn tính
          trên mọi kỳ.
        </p>
      </div>

      {loi ? <ApiErrorNotice error={loi} fallback="Không tải được số liệu tổng quan." /> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Phiếu nháp chờ rà soát"
          value={nhap.data ? nhap.data.total : "—"}
          hint={nhap.data ? formatVND(nhap.data.tongHop.tongTien) : undefined}
        />
        <KpiCard
          label="Chờ thanh toán"
          value={
            nhom[1].data && nhom[2].data ? nhom[1].data.total + nhom[2].data.total : "—"
          }
          hint={
            nhom[1].data && nhom[2].data
              ? `${formatVND(nhom[1].data.tongHop.conNo + nhom[2].data.tongHop.conNo)} còn nợ trong kỳ`
              : undefined
          }
        />
        <KpiCard
          label="Công nợ quá hạn"
          tone={quaHan.data && quaHan.data.total > 0 ? "danger" : "default"}
          value={quaHan.data ? `${quaHan.data.total} phiếu` : "—"}
          hint={quaHan.data ? formatVND(quaHan.data.tongHop.conNo) : undefined}
        />
        <KpiCard
          label="Bảng thù lao đang rà soát"
          value={thuLaoNhap.data ? thuLaoNhap.data.total : "—"}
          hint={thuLaoNhap.data ? "Chờ kế toán chốt" : undefined}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Phiếu học phí cần xử lý" bodyClassName="p-0">
          <TableScroll>
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className={thCls}>Nhóm phiếu</th>
                  <th className={`${thCls} text-right`}>Số phiếu</th>
                  <th className={`${thCls} text-right`}>Số tiền</th>
                </tr>
              </thead>
              <tbody>
                {NHOM_PHIEU.map((n, i) => {
                  const d = nhom[i]?.data;
                  const href = `/admin/tai-chinh/phieu-hoc-phi?${n.theoKy && ky ? `ky=${ky}&` : ""}trangThai=${n.trangThai}`;
                  return (
                    <tr key={n.trangThai} className="hover:bg-[#f5f8fa]">
                      <td className={`${tdCls} font-semibold`}>
                        <Link href={href} className="text-[#116f7c] hover:underline">
                          {n.nhan}
                        </Link>
                      </td>
                      <td className={`${tdCls} text-right tabular-nums`}>{d ? d.total : "—"}</td>
                      <td className={`${tdCls} text-right tabular-nums`}>
                        {d ? formatVND(d.tongHop[n.tien]) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableScroll>
        </Card>

        <Card
          title="Phiếu thu gần đây"
          description="Các lần ghi nhận thanh toán mới nhất"
          bodyClassName="p-0"
        >
          <TableScroll>
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className={thCls}>Phụ huynh</th>
                  <th className={thCls}>Phiếu</th>
                  <th className={`${thCls} text-right`}>Số tiền</th>
                  <th className={thCls}>Ngày</th>
                </tr>
              </thead>
              <tbody>
                {(phieuThu.data?.items ?? []).map((t) => (
                  <tr key={t.id} className="hover:bg-[#f5f8fa]">
                    <td className={`${tdCls} font-semibold`}>{t.nguoiThanhToan.hoTen}</td>
                    <td className={tdCls}>
                      <Link
                        href={`/admin/tai-chinh/phieu-hoc-phi/${t.phieuHocPhi.id}`}
                        className="tabular-nums text-[#116f7c] hover:underline"
                      >
                        {t.phieuHocPhi.ma}
                      </Link>
                    </td>
                    <td className={`${tdCls} text-right tabular-nums`}>{formatVND(t.soTien)}</td>
                    <td className={`${tdCls} tabular-nums`}>{formatNgay(t.ngayThanhToan)}</td>
                  </tr>
                ))}
                {phieuThu.data && phieuThu.data.items.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-6 text-sm text-[#52677d]">
                      Chưa có phiếu thu nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </TableScroll>
        </Card>
      </div>

      <Card
        title="Chuyển khoản chờ đối chiếu"
        description="Thông báo chuyển tiền do phụ huynh gửi (dữ liệu demo lưu trong trình duyệt này)"
        bodyClassName="p-0"
      >
        <TableScroll>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className={thCls}>Phiếu</th>
                <th className={`${thCls} text-right`}>Số tiền</th>
                <th className={thCls}>Mã giao dịch</th>
                <th className={thCls}>Ngày báo</th>
              </tr>
            </thead>
            <tbody>
              {dsChuyenKhoan.map((c) => (
                <tr key={c.id} className="hover:bg-[#f5f8fa]">
                  <td className={tdCls}>
                    <Link
                      href={`/admin/tai-chinh/phieu-hoc-phi/${c.id}`}
                      className="font-semibold text-[#116f7c] hover:underline"
                    >
                      Phiếu #{c.id}
                    </Link>
                  </td>
                  <td className={`${tdCls} text-right tabular-nums`}>{formatVND(c.soTien)}</td>
                  <td className={`${tdCls} tabular-nums`}>{c.maGiaoDich}</td>
                  <td className={`${tdCls} tabular-nums`}>{formatGioNgay(c.at)}</td>
                </tr>
              ))}
              {dsChuyenKhoan.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-6 text-sm text-[#52677d]">
                    Chưa có thông báo chuyển tiền nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </TableScroll>
      </Card>

      <Card
        title="Thù lao gia sư cần chốt"
        description={ky ? formatKyThang(ky) : undefined}
        actions={
          <Link
            href={ky ? `/admin/tai-chinh/thu-lao?ky=${ky}` : "/admin/tai-chinh/thu-lao"}
            className="text-sm font-semibold text-[#116f7c] hover:underline"
          >
            Xem tất cả
          </Link>
        }
        bodyClassName="p-0"
      >
        <TableScroll>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className={thCls}>Gia sư</th>
                <th className={`${thCls} text-right`}>Buổi</th>
                <th className={`${thCls} text-right`}>Thực nhận</th>
                <th className={thCls}>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {(thuLaoKy.data?.items ?? []).map((b) => (
                <tr key={b.id} className="hover:bg-[#f5f8fa]">
                  <td className={`${tdCls} font-semibold`}>
                    <Link
                      href={`/admin/tai-chinh/thu-lao/${b.id}`}
                      className="text-[#116f7c] hover:underline"
                    >
                      {b.giaSu.hoTen}
                    </Link>
                  </td>
                  <td className={`${tdCls} text-right tabular-nums`}>{b.soBuoiDaDay}</td>
                  <td className={`${tdCls} text-right tabular-nums`}>{formatVND(b.thucNhan)}</td>
                  <td className={tdCls}>
                    <BangThuLaoBadge trangThai={b.trangThai} />
                  </td>
                </tr>
              ))}
              {thuLaoKy.data && thuLaoKy.data.items.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-6 text-sm text-[#52677d]">
                    Chưa có bảng thù lao cho kỳ này. Vào mục Học phí để tính.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </TableScroll>
      </Card>
    </div>
  );
}
