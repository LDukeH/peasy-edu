"use client";

import React from "react";
import { ArrowRight, Calendar } from "lucide-react";
import { useHomNay } from "@/lib/tai-chinh/use-thoi-gian";
import { cn } from "@/lib/utils";

export type DateRangePreset = "day" | "month" | "quarter" | "custom";

export interface DateRangeValue {
  preset: DateRangePreset;
  /** `YYYY-MM-DD` */
  from: string;
  /** `YYYY-MM-DD` */
  to: string;
}

const PRESET_LABELS: Record<DateRangePreset, string> = {
  day: "Ngày",
  month: "Tháng",
  quarter: "Quý",
  custom: "Tùy chọn",
};

const DEFAULT_PRESETS: DateRangePreset[] = [
  "day",
  "month",
  "quarter",
  "custom",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function lastDayOfMonth(year: number, month1Based: number): number {
  return new Date(year, month1Based, 0).getDate();
}

/** Tính khoảng `YYYY-MM-DD` theo preset `day | month | quarter` dựa trên ngày hôm nay */
export function computePresetRange(
  preset: Exclude<DateRangePreset, "custom">,
  todayIso: string,
): { from: string; to: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(todayIso)) {
    return { from: "", to: "" };
  }
  const [yStr, mStr] = todayIso.split("-");
  const year = Number(yStr);
  const month = Number(mStr);

  if (preset === "day") {
    return { from: todayIso, to: todayIso };
  }

  if (preset === "month") {
    const endDay = lastDayOfMonth(year, month);
    return {
      from: `${year}-${pad2(month)}-01`,
      to: `${year}-${pad2(month)}-${pad2(endDay)}`,
    };
  }

  // quarter
  const qStartMonth = Math.floor((month - 1) / 3) * 3 + 1;
  const qEndMonth = qStartMonth + 2;
  const endDay = lastDayOfMonth(year, qEndMonth);
  return {
    from: `${year}-${pad2(qStartMonth)}-01`,
    to: `${year}-${pad2(qEndMonth)}-${pad2(endDay)}`,
  };
}

/** Định dạng chuỗi `YYYY-MM-DD` sang `DD/MM/YYYY` */
export function formatIsoDateVN(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "--/--/----";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export interface DateRangePickerProps {
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
  presets?: DateRangePreset[];
  disabled?: boolean;
  className?: string;
}

export function DateRangePicker({
  value,
  onChange,
  presets = DEFAULT_PRESETS,
  disabled = false,
  className,
}: DateRangePickerProps) {
  const homNay = useHomNay();
  const isCustom = value.preset === "custom";

  const presetFallback =
    value.preset !== "custom" && homNay
      ? computePresetRange(value.preset, homNay)
      : null;

  const resolvedFrom = value.from || presetFallback?.from || "";
  const resolvedTo = value.to || presetFallback?.to || "";

  const handleSelectPreset = (nextPreset: DateRangePreset) => {
    if (disabled) return;
    if (nextPreset === "custom") {
      onChange({
        preset: "custom",
        from: resolvedFrom || homNay,
        to: resolvedTo || homNay,
      });
      return;
    }
    const range = computePresetRange(nextPreset, homNay);
    onChange({
      preset: nextPreset,
      from: range.from || value.from,
      to: range.to || value.to,
    });
  };

  const handleFromChange = (nextFrom: string) => {
    const nextTo = resolvedTo && nextFrom && nextFrom > resolvedTo ? nextFrom : resolvedTo;
    onChange({ preset: "custom", from: nextFrom, to: nextTo });
  };

  const handleToChange = (nextTo: string) => {
    const nextFrom = resolvedFrom && nextTo && nextTo < resolvedFrom ? nextTo : resolvedFrom;
    onChange({ preset: "custom", from: nextFrom, to: nextTo });
  };

  return (
    <div
      className={cn(
        "inline-flex max-w-full flex-wrap items-center gap-3 rounded-[12px] border border-[#dce4eb] bg-white px-3 py-2",
        disabled && "opacity-60",
        className,
      )}
    >
      <div
        role="group"
        aria-label="Chọn khoảng thời gian"
        className="flex flex-wrap items-center gap-1 rounded-[8px] bg-[#f5f8fa] p-1"
      >
        {presets.map((preset) => {
          const active = value.preset === preset;
          return (
            <button
              key={preset}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => handleSelectPreset(preset)}
              className={cn(
                "flex h-8 items-center justify-center rounded-[6px] px-3 text-[13px] font-semibold leading-[18px] transition-colors cursor-pointer whitespace-nowrap disabled:pointer-events-none",
                active
                  ? "bg-[#116f7c] text-white"
                  : "text-[#52677d] hover:bg-white/70 hover:text-[#172b4d]",
              )}
            >
              {PRESET_LABELS[preset]}
            </button>
          );
        })}
      </div>

      {isCustom ? (
        <div
          className={cn(
            "flex min-h-10 flex-wrap items-center gap-2 rounded-[8px] border-[1.5px] border-[#116f7c] bg-white px-3 py-1",
          )}
        >
          <Calendar
            className="h-4 w-4 shrink-0 text-[#116f7c]"
            aria-hidden="true"
          />
          <input
            type="date"
            aria-label="Từ ngày"
            disabled={disabled}
            value={resolvedFrom}
            max={resolvedTo || undefined}
            onChange={(e) => handleFromChange(e.target.value)}
            className="bg-transparent text-sm font-medium leading-[22px] tabular-nums text-[#172b4d] focus:outline-none"
          />
          <ArrowRight
            className="h-3.5 w-3.5 shrink-0 text-[#52677d]"
            aria-hidden="true"
          />
          <input
            type="date"
            aria-label="Đến ngày"
            disabled={disabled}
            value={resolvedTo}
            min={resolvedFrom || undefined}
            onChange={(e) => handleToChange(e.target.value)}
            className="bg-transparent text-sm font-medium leading-[22px] tabular-nums text-[#172b4d] focus:outline-none"
          />
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => handleSelectPreset("custom")}
          title="Chuyển sang chọn khoảng ngày tùy chỉnh"
          className="flex h-10 items-center gap-2 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-sm font-medium leading-[22px] tabular-nums text-[#172b4d] hover:border-[#116f7c] transition-colors cursor-pointer disabled:pointer-events-none"
        >
          <Calendar
            className="h-4 w-4 shrink-0 text-[#52677d]"
            aria-hidden="true"
          />
          <span>{formatIsoDateVN(resolvedFrom)}</span>
          <ArrowRight
            className="h-3.5 w-3.5 shrink-0 text-[#52677d]"
            aria-hidden="true"
          />
          <span>{formatIsoDateVN(resolvedTo)}</span>
        </button>
      )}
    </div>
  );
}
