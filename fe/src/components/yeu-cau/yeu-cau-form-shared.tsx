"use client";

import React from "react";
import { CheckCircle2, Circle, Minus, Plus } from "lucide-react";
import {
  timeToMinutes,
  type KhungGioSlot,
} from "@/components/common/availability-picker";
import { Button } from "@/components/ui/button";
import { CurrencyField } from "@/components/ui/field";
import { cn } from "@/lib/utils";

export const BUDGET_PRESETS = [200_000, 250_000, 300_000, 400_000] as const;
export const BUDGET_STEP = 50_000;

export const GOAL_PRESETS = [
  "Củng cố kiến thức nền tảng",
  "Nâng cao điểm số trên lớp",
  "Ôn thi học kỳ / chuyển cấp",
  "Rèn phương pháp tự học",
  "Luyện thi học sinh giỏi / chứng chỉ",
] as const;

export const KHU_VUC_OPTIONS = [
  "Quận 1",
  "Quận 3",
  "Quận 4",
  "Quận 5",
  "Quận 6",
  "Quận 7",
  "Quận 8",
  "Quận 10",
  "Quận 11",
  "Quận 12",
  "Bình Thạnh",
  "Phú Nhuận",
  "Tân Bình",
  "Tân Phú",
  "Gò Vấp",
  "Bình Tân",
  "TP. Thủ Đức",
  "Huyện Bình Chánh",
  "Huyện Nhà Bè",
  "Huyện Hóc Môn",
  "Huyện Củ Chi",
  "Khu vực khác",
] as const;

export interface ScheduleMetrics {
  soBuoiMoiTuan: number;
  thoiLuongPhut: number;
  minDuration: number;
  maxDuration: number;
}

/** Tính số buổi/tuần và thời lượng phổ biến từ các khung giờ học mong muốn */
export function computeScheduleMetrics(slots: KhungGioSlot[]): ScheduleMetrics {
  const durations = slots
    .map((s) => timeToMinutes(s.gioKetThuc) - timeToMinutes(s.gioBatDau))
    .filter((d) => d > 0);
  if (durations.length === 0) {
    return {
      soBuoiMoiTuan: 0,
      thoiLuongPhut: 90,
      minDuration: 0,
      maxDuration: 0,
    };
  }
  const counts = new Map<number, number>();
  let modeDuration = durations[0]!;
  let bestCount = 0;
  for (const d of durations) {
    const nextCount = (counts.get(d) ?? 0) + 1;
    counts.set(d, nextCount);
    if (nextCount > bestCount) {
      bestCount = nextCount;
      modeDuration = d;
    }
  }
  return {
    soBuoiMoiTuan: Math.min(7, Math.max(1, slots.length)),
    thoiLuongPhut: Math.min(1440, Math.max(1, modeDuration)),
    minDuration: Math.min(...durations),
    maxDuration: Math.max(...durations),
  };
}

/** Tách chuỗi địa chỉ lưu trong hồ sơ (ví dụ: "12 Nguyễn Huệ, Quận 1") thành { diaChi, khuVuc } */
export function parseAddressIntoParts(rawAddress: string | null | undefined): {
  diaChi: string;
  khuVuc: string;
} {
  const clean = rawAddress?.trim() ?? "";
  if (!clean) return { diaChi: "", khuVuc: "" };
  const matchedDistrict = KHU_VUC_OPTIONS.find(
    (q) => q !== "Khu vực khác" && clean.toLowerCase().includes(q.toLowerCase()),
  );
  if (!matchedDistrict) return { diaChi: clean, khuVuc: "" };
  const stripped = clean
    .replace(new RegExp(`,?\\s*${matchedDistrict}$`, "i"), "")
    .trim();
  return {
    diaChi: stripped || clean,
    khuVuc: matchedDistrict,
  };
}

/** Cuộn mượt tới trường lỗi đầu tiên và focus input nếu có */
export function scrollToFirstFormError(
  formEl: HTMLFormElement | null,
  errorKeys: string[],
): void {
  if (!formEl || errorKeys.length === 0) return;
  for (const key of errorKeys) {
    const target = formEl.querySelector<HTMLElement>(`[data-field="${key}"]`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      const focusable = target.querySelector<HTMLElement>(
        "input, select, textarea, button",
      );
      focusable?.focus({ preventScroll: true });
      return;
    }
  }
  const fallback = formEl.querySelector<HTMLElement>(
    '[aria-invalid="true"], [role="alert"]',
  );
  fallback?.scrollIntoView({ behavior: "smooth", block: "center" });
}

interface GoalPresetChipsProps {
  value: string;
  onChange: (next: string) => void;
}

export function GoalPresetChips({ value, onChange }: GoalPresetChipsProps) {
  const togglePreset = (preset: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      onChange(preset);
      return;
    }
    const lower = trimmed.toLowerCase();
    const presetLower = preset.toLowerCase();
    if (lower.includes(presetLower)) {
      const parts = trimmed
        .split(/[.;]\s*/)
        .map((p) => p.trim())
        .filter((p) => p && p.toLowerCase() !== presetLower);
      onChange(parts.join(". "));
      return;
    }
    const sep = trimmed.endsWith(".") || trimmed.endsWith(";") ? " " : ". ";
    onChange(`${trimmed}${sep}${preset}`);
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {GOAL_PRESETS.map((preset) => {
        const active = value.toLowerCase().includes(preset.toLowerCase());
        return (
          <button
            key={preset}
            type="button"
            aria-pressed={active}
            onClick={() => togglePreset(preset)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
              active
                ? "border-[#116f7c] bg-[#ddf2f4] text-[#116f7c]"
                : "border-[#dce4eb] bg-[#f8fafc] text-[#33465c] hover:bg-[#eaf0f5]",
            )}
          >
            {active ? `✓ ${preset}` : `+ ${preset}`}
          </button>
        );
      })}
    </div>
  );
}

interface BudgetInputSectionProps {
  value: number | null;
  onChange: (val: number | null) => void;
}

export function BudgetInputSection({ value, onChange }: BudgetInputSectionProps) {
  const stepBudget = (delta: number) => {
    const current = value ?? 0;
    const next = Math.max(0, current + delta);
    onChange(next > 0 ? next : null);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-1.5">
        <Button
          type="button"
          variant="secondary"
          size="icon"
          onClick={() => stepBudget(-BUDGET_STEP)}
          disabled={!value || value <= 0}
          aria-label="Giảm ngân sách 50.000 ₫"
          className="h-[42px] w-10 shrink-0"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </Button>
        <CurrencyField
          label="Ngân sách dự kiến / buổi (không bắt buộc)"
          value={value}
          onChange={onChange}
          suffix="₫ / buổi"
          className="flex-1"
        />
        <Button
          type="button"
          variant="secondary"
          size="icon"
          onClick={() => stepBudget(BUDGET_STEP)}
          aria-label="Tăng ngân sách 50.000 ₫"
          className="h-[42px] w-10 shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {BUDGET_PRESETS.map((amount) => {
          const active = value === amount;
          return (
            <button
              key={amount}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(amount)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                active
                  ? "border-[#116f7c] bg-[#ddf2f4] text-[#116f7c]"
                  : "border-[#dce4eb] bg-[#f5f8fa] text-[#33465c] hover:bg-[#eaf0f5]",
              )}
            >
              {amount.toLocaleString("vi-VN")} ₫
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={value === null}
          onClick={() => onChange(null)}
          className={cn(
            "rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
            value === null
              ? "border-[#116f7c] bg-[#ddf2f4] text-[#116f7c]"
              : "border-[#dce4eb] bg-[#f5f8fa] text-[#33465c] hover:bg-[#eaf0f5]",
          )}
        >
          Thỏa thuận
        </button>
      </div>
    </div>
  );
}

export interface ChecklistStepItem {
  id: string;
  label: string;
  done: boolean;
}

export function FormCompletionChecklist({
  items,
}: {
  items: ChecklistStepItem[];
}) {
  const completedCount = items.filter((i) => i.done).length;
  return (
    <section className="flex flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#172b4d]">Tiến độ điền</h3>
        <span className="text-xs font-semibold tabular-nums text-[#116f7c]">
          {completedCount}/{items.length} mục
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#eaf0f5]">
        <div
          className="h-full rounded-full bg-[#116f7c] transition-all duration-300"
          style={{
            width: `${items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0}%`,
          }}
        />
      </div>
      <ul className="flex flex-col gap-2 text-xs">
        {items.map((item) => (
          <li
            key={item.id}
            className={cn(
              "flex items-center gap-2",
              item.done ? "font-medium text-[#166534]" : "text-[#52677d]",
            )}
          >
            {item.done ? (
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0 text-[#166534]"
                aria-hidden="true"
              />
            ) : (
              <Circle
                className="h-3.5 w-3.5 shrink-0 text-[#bac7d6]"
                aria-hidden="true"
              />
            )}
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
