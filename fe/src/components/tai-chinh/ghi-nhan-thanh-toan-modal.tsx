"use client";

/**
 * B07 · Tài chính · Ghi nhận thanh toán (kế toán lập phiếu thu PTxxxxx).
 * → BE: POST /api/payments (`payments_create`).
 *   soTien > 0 và ≤ conNo; ngayThanhToan không ở tương lai và không trước ngày phát hành;
 *   CHUYEN_KHOAN bắt buộc maGiaoDich (≤ 100 ký tự). Phiếu phải DA_PHAT_HANH | THANH_TOAN_MOT_PHAN | QUA_HAN.
 */
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  PhuongThucThanhToan,
  type InvoiceSummaryDto,
} from "@/api/generated/model";
import { usePaymentsCreate } from "@/api/generated/peasyApi";
import { Button } from "@/components/ui/button";
import { CurrencyField, DateField, Field } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/notice";
import { useAuthSession } from "@/hooks/use-auth-session";
import { extractApiError } from "@/lib/api-error";
import {
  PHUONG_THUC_LABEL,
  TRANG_THAI_PHIEU_HOC_PHI,
  formatKyThang,
  formatNgay,
  invalidateTaiChinh,
  ngayVNTuISO,
} from "@/lib/tai-chinh/data";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { cn, formatVND } from "@/lib/utils";

export type PhieuCanThu = Pick<
  InvoiceSummaryDto,
  | "id"
  | "ma"
  | "trangThai"
  | "kyThang"
  | "tongTien"
  | "daThanhToan"
  | "conNo"
  | "nguoiThanhToan"
  | "thoiDiemPhatHanh"
  | "hanThanhToan"
>;

const MA_GIAO_DICH_TOI_DA = 100;
const PHUONG_THUC: PhuongThucThanhToan[] = [
  PhuongThucThanhToan.CHUYEN_KHOAN,
  PhuongThucThanhToan.TIEN_MAT,
];

type Errors = Partial<Record<"soTien" | "ngay" | "maGiaoDich", string>>;

export function GhiNhanThanhToanModal({
  phieu,
  onClose,
  onDone,
}: {
  phieu: PhieuCanThu;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const queryClient = useQueryClient();
  const mutation = usePaymentsCreate();
  const homNay = useHomNay();
  const { user } = useAuthSession();

  const [soTien, setSoTien] = useState<number | null>(phieu.conNo);
  const [ngayChon, setNgayChon] = useState<string | null>(null);
  const [phuongThuc, setPhuongThuc] = useState<PhuongThucThanhToan>(
    PhuongThucThanhToan.CHUYEN_KHOAN,
  );
  const [maGiaoDich, setMaGiaoDich] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const ngay = ngayChon ?? homNay;
  const ngayPhatHanh = phieu.thoiDiemPhatHanh
    ? ngayVNTuISO(phieu.thoiDiemPhatHanh)
    : undefined;
  const laChuyenKhoan = phuongThuc === PhuongThucThanhToan.CHUYEN_KHOAN;
  const conLaiSauKhiThu = Math.max(0, phieu.conNo - (soTien ?? 0));
  const daThuDu = Boolean(soTien) && (soTien ?? 0) >= phieu.conNo;
  const trangThaiHienTai = TRANG_THAI_PHIEU_HOC_PHI[phieu.trangThai].label;
  const trangThaiSauKhiThu = TRANG_THAI_PHIEU_HOC_PHI[
    daThuDu
      ? "DA_THANH_TOAN"
      : phieu.trangThai === "QUA_HAN"
        ? "QUA_HAN"
        : "THANH_TOAN_MOT_PHAN"
  ].label;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const next: Errors = {};
    if (!soTien || soTien <= 0) {
      next.soTien = "Nhập số tiền lớn hơn 0.";
    } else if (soTien > phieu.conNo) {
      next.soTien = `Không thể ghi nhận: ${formatVND(soTien)} vượt số còn nợ ${formatVND(phieu.conNo)}.`;
    }
    if (!ngay) {
      next.ngay = "Chọn ngày thanh toán.";
    } else if (homNay && ngay > homNay) {
      next.ngay = "Ngày thanh toán không được ở tương lai.";
    } else if (ngayPhatHanh && ngay < ngayPhatHanh) {
      next.ngay = `Không trước ngày phát hành phiếu (${formatNgay(ngayPhatHanh)}).`;
    }
    if (laChuyenKhoan && !maGiaoDich.trim()) {
      next.maGiaoDich = "Chuyển khoản cần mã giao dịch ngân hàng.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0 || !soTien) return;

    try {
      const res = await mutation.mutateAsync({
        data: {
          phieuHocPhiId: phieu.id,
          soTien,
          ngayThanhToan: ngay,
          phuongThuc,
          maGiaoDich: laChuyenKhoan ? maGiaoDich.trim() : undefined,
        },
      });
      await invalidateTaiChinh(queryClient);
      const tt = TRANG_THAI_PHIEU_HOC_PHI[res.phieuHocPhi.trangThai].label;
      onDone(
        `Đã lập phiếu thu ${res.phieuThu.ma} · ${formatVND(res.phieuThu.soTien)}. ` +
          `Phiếu ${res.phieuHocPhi.ma}: còn nợ ${formatVND(res.phieuHocPhi.conNo)} (${tt}).`,
      );
    } catch (err) {
      setSubmitError(
        extractApiError(err, "Không thể ghi nhận thanh toán. Vui lòng thử lại.")
          .message,
      );
    }
  };

  return (
    <Modal
      title="Ghi nhận thanh toán"
      onClose={onClose}
      disableClose={mutation.isPending}
      maxWidth="max-w-[560px]"
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3 rounded-[8px] bg-[#f5f8fa] p-4 text-sm sm:grid-cols-4">
          <div className="col-span-2 flex flex-col gap-0.5 sm:col-span-4">
            <span className="text-xs text-[#52677d]">
              {phieu.ma} · {formatKyThang(phieu.kyThang)}
            </span>
            <span className="font-semibold text-[#172b4d]">
              {phieu.nguoiThanhToan.hoTen}{" "}
              <span className="font-normal text-[#52677d]">
                ({phieu.nguoiThanhToan.ma})
              </span>
            </span>
          </div>
          <Summary label="Tổng phiếu" value={formatVND(phieu.tongTien)} />
          <Summary label="Đã thu hợp lệ" value={formatVND(phieu.daThanhToan)} />
          <Summary label="Còn nợ" value={formatVND(phieu.conNo)} strong />
          <Summary label="Hạn thanh toán" value={formatNgay(phieu.hanThanhToan)} />
        </div>

        <div className="flex flex-col gap-2">
          <CurrencyField
            variant="dialog"
            label="Số tiền thu"
            suffix="₫"
            placeholder="Ví dụ: 1.300.000"
            value={soTien}
            onChange={setSoTien}
            error={errors.soTien}
            hint={
              !errors.soTien && soTien
                ? `Sau khi thu, còn nợ ${formatVND(conLaiSauKhiThu)}.`
                : undefined
            }
            disabled={mutation.isPending}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setSoTien(phieu.conNo)}
              disabled={mutation.isPending}
            >
              Thu đủ {formatVND(phieu.conNo)}
            </Button>
          </div>
        </div>

        <DateField
          variant="dialog"
          label="Ngày thanh toán"
          value={ngay}
          min={ngayPhatHanh}
          max={homNay || undefined}
          onChange={(e) => setNgayChon(e.target.value)}
          error={errors.ngay}
          disabled={mutation.isPending}
        />

        <fieldset className="flex flex-col gap-1.5" disabled={mutation.isPending}>
          <legend className="mb-1.5 text-[13px] font-semibold leading-5 text-[#172b4d]">
            Phương thức
          </legend>
          <div role="radiogroup" className="grid grid-cols-2 gap-2.5">
            {PHUONG_THUC.map((pt) => {
              const checked = phuongThuc === pt;
              return (
                <label
                  key={pt}
                  className={cn(
                    "flex min-h-[42px] cursor-pointer items-center gap-2.5 rounded-[8px] border px-3.5 text-sm transition-colors",
                    checked
                      ? "border-[#116f7c] bg-[#eaf7fa] font-semibold text-[#116f7c]"
                      : "border-[#bac7d6] bg-white text-[#33465c] hover:bg-[#f5f8fa]",
                  )}
                >
                  <input
                    type="radio"
                    name="phuongThuc"
                    value={pt}
                    checked={checked}
                    onChange={() => setPhuongThuc(pt)}
                    className="h-4 w-4 accent-[#116f7c]"
                  />
                  {PHUONG_THUC_LABEL[pt]}
                </label>
              );
            })}
          </div>
        </fieldset>

        {laChuyenKhoan && (
          <Field
            variant="dialog"
            label="Mã giao dịch ngân hàng · Bắt buộc khi chuyển khoản"
            placeholder="Ví dụ: FT26339123456"
            maxLength={MA_GIAO_DICH_TOI_DA}
            value={maGiaoDich}
            onChange={(e) => setMaGiaoDich(e.target.value)}
            error={errors.maGiaoDich}
            disabled={mutation.isPending}
          />
        )}

        <Field
          variant="dialog"
          label="Người ghi nhận · Chỉ đọc"
          value={user ? user.hoTen : ""}
          readOnly
          tabIndex={-1}
          hint="Hệ thống tự ghi theo tài khoản đang đăng nhập."
        />

        <ul className="list-disc space-y-0.5 pl-5 text-xs leading-[18px] text-[#52677d]">
          <li>Số tiền phải &gt; 0 và ≤ số còn nợ.</li>
          <li>Tiền mặt: không bắt buộc mã giao dịch.</li>
          <li>Chuyển khoản: thiếu mã giao dịch thì không thể ghi nhận.</li>
        </ul>

        {soTien ? (
          <Notice tone="brand" small>
            Trạng thái phiếu tự đổi: {trangThaiHienTai} sang {trangThaiSauKhiThu}.{" "}
            {daThuDu
              ? "Sau khi ghi nhận, tổng thu hợp lệ bằng tổng phiếu và số còn nợ là 0 ₫."
              : `Sau khi ghi nhận, số còn nợ là ${formatVND(conLaiSauKhiThu)}.`}
          </Notice>
        ) : null}

        {submitError && (
          <p
            role="alert"
            className="rounded-[8px] border border-[#c93b3b]/30 bg-[#fdeeee] px-3 py-2 text-xs font-medium text-[#9f2424]"
          >
            {submitError}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2.5 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            Ghi nhận thanh toán
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function Summary({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-[#52677d]">{label}</span>
      <span
        className={cn(
          "tabular-nums",
          strong ? "font-semibold text-[#9f2424]" : "font-medium text-[#172b4d]",
        )}
      >
        {value}
      </span>
    </div>
  );
}
