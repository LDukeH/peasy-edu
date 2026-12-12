"use client";

import { Check } from "lucide-react";
import type { ReactNode } from "react";
import type {
  TrangThaiBangThuLao,
  TrangThaiPhieuHocPhi,
  TrangThaiPhieuThu,
} from "@/api/generated/model";
import { Badge } from "@/components/ui/badge";
import { SelectField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { extractApiError } from "@/lib/api-error";
import {
  TRANG_THAI_BANG_THU_LAO,
  TRANG_THAI_PHIEU_HOC_PHI,
  TRANG_THAI_PHIEU_THU,
  danhSachKyThang,
  formatKyThang,
} from "@/lib/tai-chinh/data";
import { cn } from "@/lib/utils";

/* ----------------------------- Badges ----------------------------- */

export function PhieuHocPhiBadge({
  trangThai,
  className,
}: {
  trangThai: TrangThaiPhieuHocPhi;
  className?: string;
}) {
  const cfg = TRANG_THAI_PHIEU_HOC_PHI[trangThai];
  return (
    <Badge variant={cfg.variant} className={className}>
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", cfg.dot)}
      />
      {cfg.label}
    </Badge>
  );
}

export function BangThuLaoBadge({
  trangThai,
  className,
}: {
  trangThai: TrangThaiBangThuLao;
  className?: string;
}) {
  const cfg = TRANG_THAI_BANG_THU_LAO[trangThai];
  return (
    <Badge variant={cfg.variant} className={className}>
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", cfg.dot)}
      />
      {cfg.label}
    </Badge>
  );
}

export function PhieuThuBadge({ trangThai }: { trangThai: TrangThaiPhieuThu }) {
  const cfg = TRANG_THAI_PHIEU_THU[trangThai];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

/* ------------------------------ Cards ----------------------------- */

export function KpiCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "danger" | "success";
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-[12px] border border-[#dce4eb] bg-white p-4">
      <p className="text-xs font-semibold leading-[18px] text-[#52677d]">{label}</p>
      <p
        className={cn(
          "font-display text-xl font-semibold tabular-nums leading-7 sm:text-2xl sm:leading-8",
          tone === "danger" && "text-[#9f2424]",
          tone === "success" && "text-[#166534]",
          tone === "default" && "text-[#172b4d]",
        )}
      >
        {value}
      </p>
      {hint && <p className="text-xs leading-[18px] text-[#52677d]">{hint}</p>}
    </div>
  );
}

export function Card({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-[12px] border border-[#dce4eb] bg-white",
        className,
      )}
    >
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e3e8f0] px-5 py-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            {title && (
              <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-xs leading-[18px] text-[#52677d]">{description}</p>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Cặp nhãn – giá trị trong khối thông tin. */
export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-medium leading-[18px] text-[#52677d]">{label}</dt>
      <dd className="text-sm font-medium leading-[22px] text-[#172b4d]">{children}</dd>
    </div>
  );
}

export function ApiErrorNotice({
  error,
  fallback,
  className,
}: {
  error: unknown;
  fallback: string;
  className?: string;
}) {
  return (
    <Notice tone="error" className={className}>
      {extractApiError(error, fallback).message}
    </Notice>
  );
}

/* ----------------------------- Kỳ tháng --------------------------- */

/**
 * Chọn kỳ `YYYY-MM` từ danh sách các kỳ gần nhất (không có kỳ tương lai).
 * `homNay` rỗng (chưa có đồng hồ client) → chỉ hiển thị kỳ đang chọn.
 */
export function KyThangSelect({
  value,
  onChange,
  homNay,
  label = "Kỳ",
  allowAll = false,
  className,
  variant = "dialog",
}: {
  value: string;
  onChange: (next: string) => void;
  homNay: string;
  label?: string;
  allowAll?: boolean;
  className?: string;
  variant?: "auth" | "dialog";
}) {
  const options = danhSachKyThang(homNay);
  if (value && !options.includes(value)) options.push(value);

  return (
    <SelectField
      label={label}
      variant={variant}
      className={className}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {allowAll && <option value="">Tất cả kỳ</option>}
      {!allowAll && !value && (
        <option value="" disabled>
          Chọn kỳ…
        </option>
      )}
      {options.map((ky) => (
        <option key={ky} value={ky}>
          {formatKyThang(ky)}
        </option>
      ))}
    </SelectField>
  );
}

/* ------------------------- Tiến trình thù lao ---------------------- */

const BUOC_THU_LAO: { key: TrangThaiBangThuLao; label: string }[] = [
  { key: "NHAP", label: "1. Nháp" },
  { key: "DA_CHOT", label: "2. Đã chốt" },
  { key: "DA_CHI_TRA", label: "3. Đã chi trả" },
];

/** Ba bước Nháp → Đã chốt → Đã chi trả (Figma · Tổng kết kỳ). */
export function TienTrinhThuLao({ trangThai }: { trangThai: TrangThaiBangThuLao }) {
  const hienTai = BUOC_THU_LAO.findIndex((b) => b.key === trangThai);
  return (
    <ol aria-label="Tiến trình bảng thù lao" className="flex flex-wrap gap-2">
      {BUOC_THU_LAO.map((b, i) => {
        const xong = i < hienTai;
        const dangO = i === hienTai;
        return (
          <li
            key={b.key}
            aria-current={dangO ? "step" : undefined}
            className={cn(
              "inline-flex h-7 items-center gap-1 rounded-full border px-3 text-xs font-semibold",
              dangO && "border-[#116f7c] bg-[#ddf2f4] text-[#116f7c]",
              xong && "border-[#77c5cf] bg-white text-[#116f7c]",
              !dangO && !xong && "border-transparent bg-[#eaf0f5] text-[#52677d]",
            )}
          >
            {xong && <Check className="h-3 w-3" aria-hidden="true" />}
            {b.label}
          </li>
        );
      })}
    </ol>
  );
}

/* --------------------------- Bảng thô cuộn ngang ------------------- */

export function TableScroll({ children }: { children: ReactNode }) {
  return <div className="w-full overflow-x-auto">{children}</div>;
}

export const thCls =
  "h-10 whitespace-nowrap border-b border-[#dce4eb] bg-[#f1f5f9] px-3 text-left text-xs font-semibold text-[#52677d]";
export const tdCls = "border-b border-[#e3e8f0] px-3 py-2.5 align-middle text-[13px] text-[#172b4d]";
