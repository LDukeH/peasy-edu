"use client";

/**
 * Tài chính · Chi tiết bảng thù lao — dùng chung hai vai trò:
 *   - `gia-su`  (GIA_SU): "Gia sư · Bảng kê thù lao", chỉ đọc, thấy cả bảng NHAP của mình
 *     (BE trả 403 cho bảng không thuộc mình, kể cả ID không tồn tại).
 *   - `ke-toan` (QUAN_LY gộp Kế toán): điều chỉnh / khấu trừ (NHAP) → chốt → ghi nhận chi trả.
 * → BE: GET   /api/payrolls/:id (`payrolls_findOne`)
 *       PATCH /api/payrolls/:id/adjustment (`payrolls_adjust`, chỉ NHAP; lý do bắt buộc khi dieuChinh ≠ 0; thucNhan không âm)
 *       POST  /api/payrolls/:id/finalize (`payrolls_finalize`, NHAP → DA_CHOT; 409 nếu thucNhan ≤ 0)
 *       POST  /api/payrolls/:id/pay (`payrolls_pay`, DA_CHOT → DA_CHI_TRA; maGiaoDich bắt buộc, ngayChi không ở tương lai)
 */
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Banknote, Lock, Pencil } from "lucide-react";
import {
  TrangThaiBangThuLao,
  type PayrollDetailDto,
} from "@/api/generated/model";
import {
  usePayrollsAdjust,
  usePayrollsFinalize,
  usePayrollsFindOne,
  usePayrollsPay,
} from "@/api/generated/peasyApi";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { Button, buttonClasses } from "@/components/ui/button";
import { DateField, Field, TextareaField } from "@/components/ui/field";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { extractApiError } from "@/lib/api-error";
import {
  KET_QUA_HOC_THU_LABEL,
  LOAI_BUOI_LABEL,
  formatHeSo,
  formatKhungGioBuoi,
  formatKyThang,
  formatNgay,
  formatSignedVND,
  invalidateTaiChinh,
  parseIdParam,
} from "@/lib/tai-chinh/data";
import { formatGioNgay, useDaGanKet, useDemoStore } from "@/lib/tai-chinh/demo-store";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { cn, formatVND } from "@/lib/utils";
import type { VaiTroXemBang } from "./thu-lao-danh-sach";
import {
  BangThuLaoBadge,
  Card,
  InfoRow,
  KpiCard,
  TableScroll,
  TienTrinhThuLao,
  tdCls,
  thCls,
} from "./ui";

const DUONG_VE: Record<VaiTroXemBang, { href: string; label: string }> = {
  "ke-toan": { href: "/admin/tai-chinh/thu-lao", label: "Về danh sách bảng thù lao" },
  "gia-su": { href: "/gia-su/thu-lao", label: "Về thù lao của tôi" },
};

type Dialog = "dieu-chinh" | "chot" | "chi-tra" | "sai-lech" | "doi-soat" | null;

export function ChiTietBangThuLao({
  idParam,
  mode,
}: {
  idParam: string;
  mode: VaiTroXemBang;
}) {
  const id = parseIdParam(idParam);
  const ve = DUONG_VE[mode];
  const laKeToan = mode === "ke-toan";

  const { data, isPending, isError, error } = usePayrollsFindOne(id ?? 0, {
    query: { enabled: id !== null, retry: false },
  });
  const [dialog, setDialog] = useState<Dialog>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);

  if (id === null) return <KhongTimThay mode={mode} />;
  if (isPending) return <LoadingSkeleton variant="detail" />;
  if (isError || !data) {
    const { statusCode, message } = extractApiError(error, "Không tải được bảng thù lao.");
    if (statusCode === 403 || statusCode === 404) return <KhongTimThay mode={mode} />;
    return (
      <div className="mx-auto flex max-w-[1180px] flex-col gap-4">
        <Notice tone="error">{message}</Notice>
        <Link href={ve.href} className={buttonClasses("secondary", false, "sm")}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {ve.label}
        </Link>
      </div>
    );
  }

  const bang = data;
  const laNhap = bang.trangThai === TrangThaiBangThuLao.NHAP;
  const laChot = bang.trangThai === TrangThaiBangThuLao.DA_CHOT;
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
        title={laKeToan ? `Bảng thù lao ${bang.ma}` : `Bảng kê thù lao ${formatKyThang(bang.kyThang)}`}
        badge={<BangThuLaoBadge trangThai={bang.trangThai} />}
        description={
          laKeToan
            ? `${formatKyThang(bang.kyThang)} · ${bang.giaSu.hoTen} (${bang.giaSu.ma})`
            : `Mã bảng ${bang.ma}`
        }
        actions={
          laKeToan ? (
            <>
              {laNhap && (
                <>
                  <Button variant="secondary" onClick={() => setDialog("dieu-chinh")}>
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Điều chỉnh / khấu trừ
                  </Button>
                  <Button onClick={() => setDialog("chot")} disabled={bang.thucNhan <= 0}>
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    Chốt bảng
                  </Button>
                </>
              )}
              {laChot && (
                <Button onClick={() => setDialog("chi-tra")}>
                  <Banknote className="h-4 w-4" aria-hidden="true" />
                  Ghi nhận chi trả
                </Button>
              )}
            </>
          ) : undefined
        }
      />

      {thongBao && (
        <Notice tone="success" title="Đã cập nhật">
          {thongBao}
        </Notice>
      )}

      {laNhap && (
        <Notice tone="warning" title="Bảng nháp — chưa chốt">
          {laKeToan
            ? "Gia sư đang thấy bảng này để đối chiếu. Tính lại học phí tháng sẽ ghi đè chi tiết các buổi nhưng giữ khoản điều chỉnh và khấu trừ đã nhập. Bảng có thực nhận 0 ₫ không chốt được."
            : "Số liệu có thể thay đổi khi kế toán tính lại hoặc điều chỉnh. Nếu thấy sai lệch so với các buổi bạn đã dạy, hãy báo kế toán trước khi bảng được chốt."}
        </Notice>
      )}
      {laChot && !laKeToan && (
        <Notice tone="info" title="Bảng đã chốt">
          Thù lao sẽ được chuyển khoản vào tài khoản ngân hàng đã đăng ký trong hồ sơ của bạn.
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Tổng thù lao" value={formatVND(bang.tongThuLao)} hint="Σ các buổi, trước điều chỉnh" />
        <KpiCard
          label="Điều chỉnh"
          value={bang.dieuChinh ? formatSignedVND(bang.dieuChinh) : "0 ₫"}
          hint={bang.lyDoDieuChinh ?? undefined}
        />
        <KpiCard label="Khấu trừ" value={bang.khauTru ? formatVND(bang.khauTru) : "0 ₫"} />
        <KpiCard label="Thực nhận" tone="success" value={formatVND(bang.thucNhan)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <BangKe bang={bang} />

        <aside className="flex min-w-0 flex-col gap-6">
          <Card title={`Tổng kết kỳ ${bang.kyThang.slice(5, 7)}`}>
            <dl className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-2">
                <BangThuLaoBadge trangThai={bang.trangThai} className="w-fit" />
                <TienTrinhThuLao trangThai={bang.trangThai} />
              </div>
              <InfoRow label="Gia sư">
                {bang.giaSu.hoTen}
                <span className="block text-xs font-normal text-[#52677d]">{bang.giaSu.ma}</span>
              </InfoRow>
              <InfoRow label="Buổi đã dạy (100%)">{bang.soBuoiDaDay}</InfoRow>
              <InfoRow label="Học viên nghỉ không phép (50%)">{bang.soBuoiHvNghiKhongPhep}</InfoRow>
              <InfoRow label="Học thử không đạt (50%)">{bang.soBuoiHocThuKhongDat}</InfoRow>
            </dl>
          </Card>

          <PhanHoiSaiLechCard
            bang={bang}
            laKeToan={laKeToan}
            onMo={(d) => setDialog(d)}
          />

          <Card title="Chi trả">
            {bang.trangThai === TrangThaiBangThuLao.DA_CHI_TRA ? (
              <dl className="flex flex-col gap-3.5">
                <InfoRow label="Ngày chi">{formatNgay(bang.ngayChi)}</InfoRow>
                <InfoRow label="Mã giao dịch">{bang.maGiaoDich ?? "—"}</InfoRow>
                <InfoRow label="Người chi">{bang.nguoiChi?.hoTen ?? "—"}</InfoRow>
              </dl>
            ) : (
              <p className="text-sm leading-[22px] text-[#52677d]">
                Chưa chi trả.{" "}
                {laChot
                  ? "Bảng đã chốt, đang chờ chuyển khoản."
                  : "Thù lao được chi sau khi bảng được chốt."}
              </p>
            )}
          </Card>
        </aside>
      </div>

      {!laKeToan && dialog === "sai-lech" && (
        <SaiLechDialog bang={bang} onClose={() => setDialog(null)} onDone={dong} />
      )}
      {laKeToan && dialog === "doi-soat" && (
        <DoiSoatDialog bang={bang} onClose={() => setDialog(null)} onDone={dong} />
      )}
      {laKeToan && dialog === "dieu-chinh" && (
        <DieuChinhBangDialog bang={bang} onClose={() => setDialog(null)} onDone={dong} />
      )}
      {laKeToan && dialog === "chot" && (
        <ChotBangDialog bang={bang} onClose={() => setDialog(null)} onDone={dong} />
      )}
      {laKeToan && dialog === "chi-tra" && (
        <ChiTraDialog bang={bang} onClose={() => setDialog(null)} onDone={dong} />
      )}
    </div>
  );
}

/* --------------------------- Khối hiển thị -------------------------- */

function KhongTimThay({ mode }: { mode: VaiTroXemBang }) {
  const ve = DUONG_VE[mode];
  return (
    <div className="mx-auto max-w-[720px]">
      <EmptyState
        title="Không tìm thấy bảng thù lao"
        description={
          mode === "gia-su"
            ? "Bảng không tồn tại hoặc không thuộc tài khoản của bạn."
            : "Bảng không tồn tại hoặc đã bị xóa khi tính lại (bảng nháp không còn buổi nào)."
        }
        action={{ label: ve.label, href: ve.href }}
      />
    </div>
  );
}

function BangKe({ bang }: { bang: PayrollDetailDto }) {
  return (
    <Card
      title="Bảng kê từng buổi"
      description="Thù lao/buổi × hệ số theo Bảng 18 (làm tròn xuống từng buổi)"
      bodyClassName="p-0"
      className="min-w-0"
    >
      {bang.chiTiet.length === 0 ? (
        <p className="p-5 text-sm text-[#52677d]">Bảng chưa có buổi nào.</p>
      ) : (
        <TableScroll>
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr>
                <th className={thCls}>Buổi học</th>
                <th className={thCls}>Lớp</th>
                <th className={thCls}>Loại</th>
                <th className={`${thCls} text-right`}>Thù lao/buổi</th>
                <th className={`${thCls} text-right`}>Hệ số</th>
                <th className={`${thCls} text-right`}>Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              {bang.chiTiet.map((b) => (
                <tr key={b.chiTietId} className="hover:bg-[#f5f8fa]">
                  <td className={tdCls}>
                    <span className="tabular-nums">
                      {formatKhungGioBuoi(b.buoiHoc.thoiGianBatDau, b.buoiHoc.thoiGianKetThuc)}
                    </span>
                    <span className="block text-xs tabular-nums text-[#52677d]">{b.buoiHoc.ma}</span>
                  </td>
                  <td className={tdCls}>
                    {b.lopHoc.tenMonHoc}
                    <span className="block text-xs tabular-nums text-[#52677d]">{b.lopHoc.ma}</span>
                  </td>
                  <td className={tdCls}>
                    {LOAI_BUOI_LABEL[b.buoiHoc.loai]}
                    {b.ketQuaHocThu && (
                      <span className="block text-xs text-[#52677d]">
                        Kết quả: {KET_QUA_HOC_THU_LABEL[b.ketQuaHocThu]}
                      </span>
                    )}
                  </td>
                  <td className={`${tdCls} text-right tabular-nums`}>{formatVND(b.thuLaoSnapshot)}</td>
                  <td className={`${tdCls} text-right tabular-nums`}>{formatHeSo(b.heSoThuLao)}</td>
                  <td className={`${tdCls} text-right font-medium tabular-nums`}>{formatVND(b.thanhTien)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}

      <dl className="flex flex-col gap-2 border-t border-[#dce4eb] bg-[#f8fafc] px-5 py-4 text-sm">
        <Dong label="Tổng thù lao các buổi" value={formatVND(bang.tongThuLao)} />
        {!!bang.dieuChinh && (
          <Dong
            label="Điều chỉnh"
            note={bang.lyDoDieuChinh}
            value={formatSignedVND(bang.dieuChinh)}
            className={bang.dieuChinh < 0 ? "text-[#9f2424]" : "text-[#166534]"}
          />
        )}
        {!!bang.khauTru && (
          <Dong label="Khấu trừ" value={`\u2212${formatVND(bang.khauTru)}`} className="text-[#9f2424]" />
        )}
        <div className="flex items-center justify-between gap-4 border-t border-[#dce4eb] pt-2 text-base font-semibold">
          <dt>Thực nhận</dt>
          <dd className="tabular-nums">{formatVND(bang.thucNhan)}</dd>
        </div>
      </dl>
    </Card>
  );
}

/** Figma S08/S09 — DEMO (localStorage): gia sư báo sai lệch số buổi, kế toán đối soát phản hồi. */
function PhanHoiSaiLechCard({
  bang,
  laKeToan,
  onMo,
}: {
  bang: PayrollDetailDto;
  laKeToan: boolean;
  onMo: (d: "sai-lech" | "doi-soat") => void;
}) {
  const daGanKet = useDaGanKet();
  const ph = useDemoStore((s) => s.saiLech[bang.id]);
  if (!daGanKet) return null;
  const choPhep = bang.trangThai === TrangThaiBangThuLao.NHAP;
  if (!laKeToan && !ph && !choPhep) return null;
  if (laKeToan && !ph) return null;

  return (
    <Card title={laKeToan ? "Đối soát phản hồi thù lao" : "Cần đối chiếu số buổi?"}>
      {ph ? (
        <div className="flex flex-col gap-3 text-sm leading-[22px] text-[#33465c]">
          <p className="text-xs text-[#52677d]">
            Gửi lúc {formatGioNgay(ph.at)} ·{" "}
            <b className={ph.trangThai === "DA_DOI_SOAT" ? "text-[#166534]" : "text-[#7a440a]"}>
              {ph.trangThai === "DA_DOI_SOAT" ? "Đã đối soát" : "Chờ kế toán đối soát"}
            </b>
          </p>
          <p>{ph.noiDung}</p>
          {ph.soBuoiDeNghi !== null && (
            <p>
              Gia sư đề nghị <b>{ph.soBuoiDeNghi}</b> buổi (hệ thống đang tính {bang.soBuoiDaDay}).
            </p>
          )}
          {ph.ghiChuKeToan && <p className="text-xs">Kế toán: {ph.ghiChuKeToan}</p>}
          {laKeToan && ph.trangThai === "CHO_DOI_SOAT" && (
            <Button className="self-start" onClick={() => onMo("doi-soat")}>
              Đánh dấu đã đối soát
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-xs leading-[18px] text-[#52677d]">
            Báo sai lệch trước khi kế toán chốt bảng. Bản demo lưu trong trình duyệt này.
          </p>
          <Button variant="secondary" className="self-start" onClick={() => onMo("sai-lech")}>
            Báo sai lệch số buổi
          </Button>
        </div>
      )}
    </Card>
  );
}

function SaiLechDialog({ bang, onClose, onDone }: DialogProps) {
  const gui = useDemoStore((s) => s.guiSaiLech);
  const [noiDung, setNoiDung] = useState("");
  const [soBuoi, setSoBuoi] = useState("");
  const [loi, setLoi] = useState<string | null>(null);
  return (
    <Modal title="Báo sai lệch số buổi" onClose={onClose}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!noiDung.trim()) return setLoi("Mô tả sai lệch để kế toán đối soát.");
          const n = soBuoi.trim() === "" ? null : Number(soBuoi);
          if (n !== null && (!Number.isInteger(n) || n < 0)) return setLoi("Số buổi là số nguyên không âm.");
          gui(bang.id, { noiDung: noiDung.trim(), soBuoiDeNghi: n });
          onDone("Đã gửi báo sai lệch. Kế toán sẽ đối soát trước khi chốt.");
        }}
      >
        <TextareaField variant="dialog" label="Nội dung sai lệch *" rows={3} maxLength={500}
          value={noiDung} onChange={(e) => setNoiDung(e.target.value)}
          placeholder="Ví dụ: Thiếu buổi 12/11 của lớp LP00824" />
        <Field variant="dialog" label={`Số buổi bạn đề nghị (đang tính ${bang.soBuoiDaDay})`}
          inputMode="numeric" value={soBuoi} onChange={(e) => setSoBuoi(e.target.value)} />
        {loi && <p role="alert" className="text-xs font-medium text-[#9f2424]">{loi}</p>}
        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>Hủy</Button>
          <Button type="submit">Gửi báo sai lệch</Button>
        </div>
      </form>
    </Modal>
  );
}

function DoiSoatDialog({ bang, onClose, onDone }: DialogProps) {
  const doiSoat = useDemoStore((s) => s.doiSoatSaiLech);
  const [ghiChu, setGhiChu] = useState("");
  return (
    <Modal title="Đánh dấu đã đối soát" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <TextareaField variant="dialog" label="Ghi chú kết quả đối soát" rows={3} maxLength={500}
          value={ghiChu} onChange={(e) => setGhiChu(e.target.value)}
          placeholder="Ví dụ: Đã kiểm tra điểm danh, điều chỉnh +1 buổi" />
        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>Hủy</Button>
          <Button onClick={() => { doiSoat(bang.id, ghiChu.trim()); onDone("Đã đánh dấu đối soát phản hồi của gia sư."); }}>
            Xác nhận
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function Dong({
  label,
  value,
  note,
  className,
}: {
  label: string;
  value: string;
  note?: string | null;
  className?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-[#52677d]">
        {label}
        {note && <span className="block text-xs">{note}</span>}
      </dt>
      <dd className={cn("tabular-nums", className)}>{value}</dd>
    </div>
  );
}

/* ------------------------------ Hộp thoại --------------------------- */

interface DialogProps {
  bang: PayrollDetailDto;
  onClose: () => void;
  onDone: (message: string) => void;
}

function DieuChinhBangDialog({ bang, onClose, onDone }: DialogProps) {
  const queryClient = useQueryClient();
  const mutation = usePayrollsAdjust();
  const [dieuChinhStr, setDieuChinhStr] = useState(String(bang.dieuChinh ?? 0));
  const [khauTruStr, setKhauTruStr] = useState(String(bang.khauTru ?? 0));
  const [lyDo, setLyDo] = useState(bang.lyDoDieuChinh ?? "");
  const [loi, setLoi] = useState<string | null>(null);

  const dieuChinh = dieuChinhStr.trim() === "" ? 0 : Number(dieuChinhStr);
  const khauTru = khauTruStr.trim() === "" ? 0 : Number(khauTruStr);
  const hopLe =
    Number.isInteger(dieuChinh) &&
    Number.isInteger(khauTru) &&
    Math.abs(dieuChinh) <= 1_000_000_000 &&
    khauTru >= 0 &&
    khauTru <= 1_000_000_000;
  const thucNhanMoi = bang.tongThuLao + (hopLe ? dieuChinh - khauTru : 0);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoi(null);
    if (!hopLe) {
      setLoi("Điều chỉnh và khấu trừ phải là số nguyên (₫); khấu trừ không âm.");
      return;
    }
    if (dieuChinh !== 0 && !lyDo.trim()) {
      setLoi("Cần nhập lý do khi điều chỉnh khác 0.");
      return;
    }
    if (thucNhanMoi < 0) {
      setLoi("Thực nhận sau điều chỉnh và khấu trừ không được âm.");
      return;
    }
    try {
      const res = await mutation.mutateAsync({
        id: bang.id,
        data: {
          dieuChinh,
          lyDoDieuChinh: dieuChinh !== 0 ? lyDo.trim() : undefined,
          khauTru,
        },
      });
      await invalidateTaiChinh(queryClient);
      onDone(`Đã cập nhật bảng ${res.ma}. Thực nhận mới: ${formatVND(res.thucNhan)}.`);
    } catch (err) {
      setLoi(extractApiError(err, "Không thể lưu điều chỉnh.").message);
    }
  };

  return (
    <Modal title="Điều chỉnh / khấu trừ bảng nháp" onClose={onClose} disableClose={mutation.isPending}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field
          variant="dialog"
          label="Điều chỉnh (₫)"
          type="number"
          inputMode="numeric"
          step={1000}
          value={dieuChinhStr}
          onChange={(e) => setDieuChinhStr(e.target.value)}
          hint="Âm = giảm, dương = cộng thêm, 0 = bỏ điều chỉnh."
          disabled={mutation.isPending}
        />
        <TextareaField
          variant="dialog"
          label="Lý do điều chỉnh"
          rows={3}
          maxLength={500}
          placeholder="Ví dụ: Bổ sung phụ cấp đi lại buổi học bù xa"
          value={lyDo}
          onChange={(e) => setLyDo(e.target.value)}
          disabled={mutation.isPending || dieuChinh === 0}
        />
        <Field
          variant="dialog"
          label="Khấu trừ (₫)"
          type="number"
          inputMode="numeric"
          min={0}
          step={1000}
          value={khauTruStr}
          onChange={(e) => setKhauTruStr(e.target.value)}
          hint="Ví dụ thuế TNCN. 0 = bỏ khấu trừ."
          disabled={mutation.isPending}
        />
        <p className="text-sm text-[#33465c]">
          Thực nhận sau cập nhật:{" "}
          <b className={cn("tabular-nums", thucNhanMoi < 0 && "text-[#9f2424]")}>{formatVND(thucNhanMoi)}</b>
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
            Lưu
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ChotBangDialog({ bang, onClose, onDone }: DialogProps) {
  const queryClient = useQueryClient();
  const mutation = usePayrollsFinalize();
  const [loi, setLoi] = useState<string | null>(null);

  const xacNhan = async () => {
    setLoi(null);
    try {
      await mutation.mutateAsync({ id: bang.id });
      await invalidateTaiChinh(queryClient);
      onDone(`Đã chốt bảng ${bang.ma}. Thực nhận ${formatVND(bang.thucNhan)} chờ chi trả.`);
    } catch (err) {
      setLoi(extractApiError(err, "Không thể chốt bảng thù lao.").message);
    }
  };

  return (
    <ConfirmDialog
      title="Chốt bảng thù lao"
      tone="primary"
      description={
        <>
          Chốt bảng <b>{bang.ma}</b> của {bang.giaSu.hoTen} với thực nhận{" "}
          <b className="tabular-nums">{formatVND(bang.thucNhan)}</b>? Sau khi chốt, các buổi trong
          bảng bị khóa và không còn điều chỉnh được.
        </>
      }
      confirmLabel="Chốt bảng"
      isLoading={mutation.isPending}
      errorMessage={loi ?? undefined}
      onConfirm={xacNhan}
      onClose={onClose}
    />
  );
}

function ChiTraDialog({ bang, onClose, onDone }: DialogProps) {
  const queryClient = useQueryClient();
  const mutation = usePayrollsPay();
  const homNay = useHomNay();
  const [ngayChon, setNgayChon] = useState<string | null>(null);
  const [maGiaoDich, setMaGiaoDich] = useState("");
  const [loi, setLoi] = useState<string | null>(null);

  const ngay = ngayChon ?? homNay;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoi(null);
    if (!ngay) {
      setLoi("Chọn ngày chi.");
      return;
    }
    if (homNay && ngay > homNay) {
      setLoi("Ngày chi không được ở tương lai.");
      return;
    }
    if (!maGiaoDich.trim()) {
      setLoi("Nhập mã giao dịch chuyển khoản.");
      return;
    }
    try {
      await mutation.mutateAsync({
        id: bang.id,
        data: { ngayChi: ngay, maGiaoDich: maGiaoDich.trim() },
      });
      await invalidateTaiChinh(queryClient);
      onDone(`Đã ghi nhận chi trả ${formatVND(bang.thucNhan)} cho ${bang.giaSu.hoTen} (bảng ${bang.ma}).`);
    } catch (err) {
      setLoi(extractApiError(err, "Không thể ghi nhận chi trả.").message);
    }
  };

  return (
    <Modal title="Ghi nhận chi trả thù lao" onClose={onClose} disableClose={mutation.isPending}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <p className="text-sm leading-6 text-[#33465c]">
          Bảng <b>{bang.ma}</b> · {bang.giaSu.hoTen} · thực nhận{" "}
          <b className="tabular-nums">{formatVND(bang.thucNhan)}</b>.
        </p>
        <DateField
          variant="dialog"
          label="Ngày chi"
          value={ngay}
          max={homNay || undefined}
          onChange={(e) => setNgayChon(e.target.value)}
          disabled={mutation.isPending}
        />
        <Field
          variant="dialog"
          label="Mã giao dịch chuyển khoản"
          placeholder="Ví dụ: FT26349876543"
          maxLength={100}
          value={maGiaoDich}
          onChange={(e) => setMaGiaoDich(e.target.value)}
          disabled={mutation.isPending}
        />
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
            Ghi nhận chi trả
          </Button>
        </div>
      </form>
    </Modal>
  );
}
