"use client";

import React, { useId, useMemo, useState } from "react";
import { AlertTriangle, Clock, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface KhungGioSlot {
  /** ISO weekday: 1 = Thứ 2 ... 6 = Thứ 7, 7 = Chủ nhật */
  thu: number;
  /** HH:mm */
  gioBatDau: string;
  /** HH:mm */
  gioKetThuc: string;
}

export const THU_LABEL: Record<number, string> = {
  1: "Thứ 2",
  2: "Thứ 3",
  3: "Thứ 4",
  4: "Thứ 5",
  5: "Thứ 6",
  6: "Thứ 7",
  7: "Chủ nhật",
};

export const THU_SHORT: Record<number, string> = {
  1: "T2",
  2: "T3",
  3: "T4",
  4: "T5",
  5: "T6",
  6: "T7",
  7: "CN",
};

const TIME_OPTIONS: string[] = [];
for (let h = 6; h <= 22; h++) {
  for (const m of [0, 15, 30, 45]) {
    if (h === 22 && m > 30) continue;
    TIME_OPTIONS.push(
      `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
    );
  }
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function sortSlots(slots: KhungGioSlot[]): KhungGioSlot[] {
  return [...slots].sort((a, b) =>
    a.thu !== b.thu
      ? a.thu - b.thu
      : timeToMinutes(a.gioBatDau) - timeToMinutes(b.gioBatDau),
  );
}

export function findOverlappingSlot(
  existing: KhungGioSlot[],
  candidate: KhungGioSlot,
  ignoreIndex?: number,
): KhungGioSlot | undefined {
  const cStart = timeToMinutes(candidate.gioBatDau);
  const cEnd = timeToMinutes(candidate.gioKetThuc);
  return existing.find((s, idx) => {
    if (idx === ignoreIndex || s.thu !== candidate.thu) return false;
    const sStart = timeToMinutes(s.gioBatDau);
    const sEnd = timeToMinutes(s.gioKetThuc);
    // Half-open [start, end): touching edges (08:00-10:00 and 10:00-12:00) do NOT overlap
    return cStart < sEnd && sStart < cEnd;
  });
}

export function formatAvailabilitySummary(slots: KhungGioSlot[]): string {
  if (!slots || slots.length === 0) return "Chưa chọn khung giờ";
  const sorted = sortSlots(slots);
  // Group by identical time range when consecutive/shared, or group by weekday cleanly
  const byDay = new Map<number, string[]>();
  for (const s of sorted) {
    const arr = byDay.get(s.thu) ?? [];
    arr.push(`${s.gioBatDau}–${s.gioKetThuc}`);
    byDay.set(s.thu, arr);
  }
  // Merge weekdays that have the exact same single/multi time string
  const byTimeSig = new Map<string, number[]>();
  for (const [thu, ranges] of byDay.entries()) {
    const sig = ranges.join(", ");
    byTimeSig.set(sig, [...(byTimeSig.get(sig) ?? []), thu]);
  }
  return Array.from(byTimeSig.entries())
    .map(([sig, days]) => {
      const dayLabels =
        days.length === 1
          ? THU_LABEL[days[0]!]
          : days.every((d) => d <= 6)
            ? `Thứ ${days.map((d) => d + 1).join(", ")}`
            : days.map((d) => THU_LABEL[d]).join(", ");
      return `${dayLabels} (${sig})`;
    })
    .join("; ");
}

/** Convert legacy strings like "Thứ 3 18:30–20:00" or "Chủ nhật 08:00-10:00" to structured slots */
export function parseLegacyKhungGioStrings(items: string[]): KhungGioSlot[] {
  const result: KhungGioSlot[] = [];
  for (const raw of items) {
    const m = raw
      .trim()
      .match(/^(?:Thứ\s*([2-7])|(Chủ\s*nhật|CN))\s+(\d{2}:\d{2})\s*[–-]\s*(\d{2}:\d{2})$/i);
    if (!m) continue;
    const thu = m[1] ? Number(m[1]) - 1 : 7;
    result.push({ thu, gioBatDau: m[3]!, gioKetThuc: m[4]! });
  }
  return sortSlots(result);
}

export function slotsToLegacyStrings(slots: KhungGioSlot[]): string[] {
  return sortSlots(slots).map(
    (s) => `${THU_LABEL[s.thu]} ${s.gioBatDau}–${s.gioKetThuc}`,
  );
}

export interface AvailabilityIntervalPickerProps {
  label?: string;
  value: KhungGioSlot[];
  onChange: (next: KhungGioSlot[]) => void;
  /** Optional target session duration in minutes — triggers a non-blocking hint if a window is shorter */
  minDurationMinutes?: number;
  maxItems?: number;
  error?: string;
  hint?: string;
  disabled?: boolean;
  className?: string;
}

export function AvailabilityIntervalPicker({
  label = "Lịch học mong muốn *",
  value,
  onChange,
  minDurationMinutes,
  maxItems = 50,
  error,
  hint,
  disabled = false,
  className,
}: AvailabilityIntervalPickerProps) {
  const startId = useId();
  const endId = useId();
  const [selectedDays, setSelectedDays] = useState<number[]>([2]); // default Thứ 3 ready to add
  const [startTime, setStartTime] = useState("18:30");
  const [endTime, setEndTime] = useState("20:00");
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const sortedValue = useMemo(() => sortSlots(value), [value]);

  const toggleDay = (thu: number) => {
    setInlineError(null);
    setSelectedDays((prev) =>
      prev.includes(thu) ? prev.filter((d) => d !== thu) : [...prev, thu].sort((a, b) => a - b),
    );
  };

  const handleAddOrSave = () => {
    setInlineError(null);
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setInlineError("Giờ kết thúc phải sau giờ bắt đầu");
      return;
    }

    if (editingIndex !== null) {
      const target = sortedValue[editingIndex];
      if (!target) {
        setEditingIndex(null);
        return;
      }
      const updatedCandidate: KhungGioSlot = {
        thu: selectedDays[0] ?? target.thu,
        gioBatDau: startTime,
        gioKetThuc: endTime,
      };
      const conflict = findOverlappingSlot(sortedValue, updatedCandidate, editingIndex);
      if (conflict) {
        setInlineError(
          `Trùng với khung giờ ${THU_LABEL[conflict.thu]} (${conflict.gioBatDau}–${conflict.gioKetThuc})`,
        );
        return;
      }
      const next = sortedValue.map((s, i) => (i === editingIndex ? updatedCandidate : s));
      onChange(sortSlots(next));
      setEditingIndex(null);
      return;
    }

    if (selectedDays.length === 0) {
      setInlineError("Chọn ít nhất một thứ trong tuần trước khi thêm");
      return;
    }

    if (sortedValue.length + selectedDays.length > maxItems) {
      setInlineError(`Tối đa ${maxItems} khung giờ trong tuần`);
      return;
    }

    const next = [...sortedValue];
    for (const thu of selectedDays) {
      const candidate: KhungGioSlot = {
        thu,
        gioBatDau: startTime,
        gioKetThuc: endTime,
      };
      const conflict = findOverlappingSlot(next, candidate);
      if (conflict) {
        setInlineError(
          `Trùng với khung giờ ${THU_LABEL[conflict.thu]} (${conflict.gioBatDau}–${conflict.gioKetThuc})`,
        );
        return;
      }
      next.push(candidate);
    }

    onChange(sortSlots(next));
  };

  const startEdit = (idx: number) => {
    const slot = sortedValue[idx];
    if (!slot || disabled) return;
    setEditingIndex(idx);
    setSelectedDays([slot.thu]);
    setStartTime(slot.gioBatDau);
    setEndTime(slot.gioKetThuc);
    setInlineError(null);
  };

  const removeSlot = (idx: number) => {
    if (disabled) return;
    if (editingIndex === idx) setEditingIndex(null);
    setInlineError(null);
    onChange(sortedValue.filter((_, i) => i !== idx));
  };

  const shortSlots = useMemo(() => {
    if (!minDurationMinutes) return [];
    return sortedValue.filter(
      (s) => timeToMinutes(s.gioKetThuc) - timeToMinutes(s.gioBatDau) < minDurationMinutes,
    );
  }, [sortedValue, minDurationMinutes]);

  const groupedByDay = useMemo(() => {
    const map = new Map<number, Array<{ slot: KhungGioSlot; index: number }>>();
    sortedValue.forEach((slot, index) => {
      const list = map.get(slot.thu) ?? [];
      list.push({ slot, index });
      map.set(slot.thu, list);
    });
    return Array.from(map.entries());
  }, [sortedValue]);

  const activeError = inlineError || error;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {label && (
        <span className="text-[13px] font-medium leading-[18px] text-[#33465c]">
          {label}
        </span>
      )}

      <div
        className={cn(
          "flex flex-col gap-3.5 rounded-[12px] bg-[#f5f8fa] p-4 border transition-colors",
          activeError ? "border-[#c93b3b]" : "border-[#dce4eb]",
        )}
      >
        {/* Step 1: Weekday selector + time controls */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-[#52677d]">
              {editingIndex !== null
                ? "Đang chỉnh sửa khung giờ — chọn thứ và giờ mới:"
                : "Chọn một hoặc nhiều thứ có cùng khung giờ rảnh:"}
            </span>
            <div
              role="group"
              aria-label="Chọn thứ trong tuần"
              className="flex flex-wrap gap-1.5"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((thu) => {
                const pressed = selectedDays.includes(thu);
                return (
                  <button
                    key={thu}
                    type="button"
                    disabled={disabled}
                    aria-pressed={pressed}
                    onClick={() => {
                      if (editingIndex !== null) {
                        setSelectedDays([thu]);
                        setInlineError(null);
                      } else {
                        toggleDay(thu);
                      }
                    }}
                    className={cn(
                      "h-9 min-w-[44px] rounded-[8px] px-2.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#116f7c]/35",
                      pressed
                        ? "bg-[#116f7c] text-white"
                        : "border border-[#bac7d6] bg-white text-[#33465c] hover:bg-[#eaf0f5]",
                      disabled && "opacity-55 pointer-events-none",
                    )}
                  >
                    {THU_SHORT[thu]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[#52677d]" htmlFor={startId}>
                Giờ bắt đầu
              </label>
              <select
                id={startId}
                disabled={disabled}
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  setInlineError(null);
                }}
                className="h-10 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-sm tabular-nums text-[#172b4d] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20"
              >
                {TIME_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[#52677d]" htmlFor={endId}>
                Giờ kết thúc
              </label>
              <select
                id={endId}
                disabled={disabled}
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  setInlineError(null);
                }}
                className="h-10 rounded-[8px] border border-[#bac7d6] bg-white px-3 text-sm tabular-nums text-[#172b4d] focus:border-[#116f7c] focus:outline-none focus:ring-2 focus:ring-[#116f7c]/20"
              >
                {TIME_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              {editingIndex !== null && (
                <Button
                  variant="secondary"
                  size="default"
                  disabled={disabled}
                  onClick={() => {
                    setEditingIndex(null);
                    setInlineError(null);
                  }}
                >
                  Hủy sửa
                </Button>
              )}
              <Button
                variant="secondary"
                size="default"
                disabled={disabled}
                onClick={handleAddOrSave}
                className="w-full sm:w-auto border-[#116f7c] text-[#116f7c] hover:bg-[#ddf2f4]/50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {editingIndex !== null ? "Cập nhật giờ" : "Thêm khung giờ"}
              </Button>
            </div>
          </div>
        </div>

        {/* Step 2: Day-grouped added intervals */}
        <div className="border-t border-[#dce4eb] pt-3">
          {groupedByDay.length === 0 ? (
            <p className="flex items-center gap-2 text-xs text-[#52677d]">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#52677d]" aria-hidden="true" />
              Chưa có khung giờ nào. Chọn thứ và bấm Thêm khung giờ (có thể thêm nhiều ca trong cùng một ngày).
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {groupedByDay.map(([thu, entries]) => (
                <div
                  key={thu}
                  className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3"
                >
                  <span className="w-20 shrink-0 text-xs font-semibold text-[#172b4d]">
                    {THU_LABEL[thu]}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {entries.map(({ slot, index }) => {
                      const isEditing = editingIndex === index;
                      return (
                        <div
                          key={`${slot.thu}-${slot.gioBatDau}-${slot.gioKetThuc}`}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-[6px] border px-2.5 py-1 text-xs font-medium tabular-nums transition-colors",
                            isEditing
                              ? "border-[#116f7c] bg-[#ddf2f4] text-[#172b4d]"
                              : "border-[#dce4eb] bg-white text-[#172b4d]",
                          )}
                        >
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => startEdit(index)}
                            title="Bấm để chỉnh sửa giờ"
                            className="hover:text-[#116f7c] cursor-pointer"
                          >
                            {slot.gioBatDau} – {slot.gioKetThuc}
                          </button>
                          {!disabled && (
                            <button
                              type="button"
                              onClick={() => removeSlot(index)}
                              aria-label={`Xóa khung giờ ${THU_LABEL[slot.thu]} từ ${slot.gioBatDau} đến ${slot.gioKetThuc}`}
                              className="ml-0.5 rounded p-0.5 text-[#52677d] hover:bg-[#fdeeee] hover:text-[#9f2424] cursor-pointer"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {activeError ? (
        <p role="alert" className="text-xs font-medium leading-[18px] text-[#9f2424]">
          {activeError}
        </p>
      ) : shortSlots.length > 0 && minDurationMinutes ? (
        <p className="flex items-center gap-1.5 text-xs leading-[18px] text-[#7a440a]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#b2730d]" aria-hidden="true" />
          Có khung giờ ngắn hơn thời lượng buổi học đã chọn ({minDurationMinutes} phút).
        </p>
      ) : hint ? (
        <p className="text-xs leading-[18px] text-[#52677d]">{hint}</p>
      ) : null}
    </div>
  );
}
