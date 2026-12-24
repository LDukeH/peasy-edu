"use client";

import { useId } from "react";
import type { TutorReviewDto } from "@/api/generated/model";
import { cn } from "@/lib/utils";

/** "2026-11" → "tháng 11/2026" */
export function formatKyThang(ky: string): string {
  const [yyyy, mm] = ky.split("-");
  if (!yyyy || !mm) return ky;
  return `tháng ${Number(mm)}/${yyyy}`;
}

const CRITERIA: {
  key: "diemChuyenMon" | "diemPhuongPhap" | "diemDungGio" | "diemThaiDo";
  label: string;
}[] = [
  { key: "diemChuyenMon", label: "Chuyên môn" },
  { key: "diemPhuongPhap", label: "Phương pháp" },
  { key: "diemDungGio", label: "Đúng giờ" },
  { key: "diemThaiDo", label: "Thái độ" },
];

/** Radio group 1–5. Arrow keys navigate natively; focus ring shows on keyboard navigation. */
export function ChonDiem({
  label,
  value,
  onChange,
  error,
  disabled = false,
}: {
  label: string;
  value: number | null;
  onChange: (v: number) => void;
  error?: string;
  disabled?: boolean;
}) {
  const name = useId();
  const errId = useId();

  return (
    <fieldset
      aria-describedby={error ? errId : undefined}
      className="m-0 flex flex-col gap-1.5 border-0 p-0"
    >
      <legend className="w-full text-[13px] font-semibold leading-5 text-[#172b4d]">
        {label}
      </legend>
      <div className="flex items-center gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <label
            key={n}
            className={cn(
              "flex h-9 w-9 cursor-pointer select-none items-center justify-center rounded-[8px] border text-sm font-semibold transition-colors",
              // show focus ring when the hidden input is focused via keyboard
              "has-[:focus-visible]:border-[#116f7c] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#116f7c]/20",
              value === n
                ? "border-[#116f7c] bg-[#116f7c] text-white"
                : error
                  ? "border-[#b81c1c] bg-white text-[#33465c] hover:bg-[#f5f8fa]"
                  : "border-[#bac7d6] bg-white text-[#33465c] hover:bg-[#f5f8fa]",
              disabled && "pointer-events-none opacity-60",
            )}
          >
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              disabled={disabled}
              className="sr-only"
            />
            {n}
          </label>
        ))}
      </div>
      {error && (
        <p id={errId} role="alert" className="text-xs leading-[18px] text-[#b81c1c]">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/** Four-criteria score display (family and tutor side). */
export function BangDiem({ danhGia }: { danhGia: TutorReviewDto }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4">
      {CRITERIA.map(({ key, label }) => (
        <div key={key} className="flex flex-col gap-0.5">
          <span className="text-xs text-[#52677d]">{label}</span>
          <span className="tabular-nums text-sm font-semibold text-[#172b4d]">
            {danhGia[key]}
            <span className="font-normal text-[#52677d]">/5</span>
          </span>
        </div>
      ))}
    </div>
  );
}
