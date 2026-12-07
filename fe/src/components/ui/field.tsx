"use client";

import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { Eye, EyeOff, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "auth" | "dialog";

export interface ShellProps {
  label: string;
  error?: string;
  hint?: string;
  variant?: Variant;
  className?: string;
}

const labelCls: Record<Variant, string> = {
  auth: "text-[13px] font-medium leading-[18px] text-[#33465c]",
  dialog: "text-[13px] font-semibold leading-5 text-[#172b4d]",
};

export function controlCls(variant: Variant = "auth", hasError = false) {
  const base =
    "w-full rounded-[8px] bg-white text-sm leading-[22px] text-[#172b4d] placeholder:text-[#8594a8] transition-colors focus:outline-none focus:border-[#116f7c] focus:ring-2 focus:ring-[#116f7c]/20 disabled:bg-[#eaf0f5] disabled:text-[#52677d] disabled:cursor-not-allowed read-only:bg-[#f5f8fa] read-only:text-[#52677d]";
  const pad = variant === "auth" ? "px-3 py-2.5 min-h-[42px]" : "px-3.5 py-2.5 min-h-[42px]";
  const border = hasError
    ? "border-[1.5px] border-[#b81c1c] focus:border-[#b81c1c] focus:ring-[#b81c1c]/20"
    : "border border-[#bac7d6]";
  return `${base} ${pad} ${border}`;
}

function Shell({
  id,
  label,
  error,
  hint,
  variant = "auth",
  className = "",
  children,
}: ShellProps & { id: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col",
        variant === "auth" ? "gap-1.5" : "gap-1.5",
        className,
      )}
    >
      <label htmlFor={id} className={labelCls[variant]}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} role="alert" className="text-xs leading-[18px] text-[#b81c1c]">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-msg`} className="text-xs leading-[18px] text-[#52677d]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Field({
  label,
  error,
  hint,
  variant = "auth",
  className,
  ...rest
}: ShellProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Shell id={id} {...{ label, error, hint, variant, className }}>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className={controlCls(variant, !!error)}
        {...rest}
      />
    </Shell>
  );
}

export function SelectField({
  label,
  error,
  hint,
  variant = "dialog",
  className,
  children,
  ...rest
}: ShellProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Shell id={id} {...{ label, error, hint, variant, className }}>
      <select
        id={id}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className={controlCls(variant, !!error)}
        {...rest}
      >
        {children}
      </select>
    </Shell>
  );
}

export function TextareaField({
  label,
  error,
  hint,
  variant = "dialog",
  className,
  rows = 3,
  ...rest
}: ShellProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Shell id={id} {...{ label, error, hint, variant, className }}>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className={cn(controlCls(variant, !!error), "min-h-[84px] py-2.5 resize-y")}
        {...rest}
      />
    </Shell>
  );
}

export function DateField({
  label,
  error,
  hint,
  variant = "auth",
  className,
  ...rest
}: ShellProps & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const id = useId();
  return (
    <Shell id={id} {...{ label, error, hint, variant, className }}>
      <input
        id={id}
        type="date"
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className={cn(controlCls(variant, !!error), "tabular-nums")}
        {...rest}
      />
    </Shell>
  );
}

export function PasswordField({
  label,
  error,
  hint,
  variant = "auth",
  className,
  ...rest
}: ShellProps & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <Shell id={id} {...{ label, error, hint, variant, className }}>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          aria-invalid={!!error}
          aria-describedby={error || hint ? `${id}-msg` : undefined}
          className={cn(controlCls(variant, !!error), "pr-10")}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-[8px] text-[#52677d] hover:text-[#172b4d] cursor-pointer"
        >
          {visible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
    </Shell>
  );
}

export function NumberStepperField({
  label,
  value,
  onChange,
  min = 1,
  max = 7,
  step = 1,
  suffix,
  error,
  hint,
  variant = "auth",
  disabled = false,
  className,
}: ShellProps & {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  return (
    <Shell id={id} {...{ label, error, hint, variant, className }}>
      <div
        className={cn(
          "flex min-h-[42px] items-center rounded-[8px] bg-white transition-colors focus-within:border-[#116f7c] focus-within:ring-2 focus-within:ring-[#116f7c]/20",
          error ? "border-[1.5px] border-[#b81c1c]" : "border border-[#bac7d6]",
          disabled && "bg-[#eaf0f5] opacity-60",
        )}
      >
        <button
          type="button"
          disabled={disabled || value <= min}
          onClick={() => onChange(clamp(value - step))}
          aria-label={`Giảm ${label}`}
          className="flex h-[40px] w-10 shrink-0 items-center justify-center text-[#33465c] hover:bg-[#f5f8fa] disabled:opacity-40 disabled:pointer-events-none cursor-pointer rounded-l-[7px]"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          value={value}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            if (!Number.isNaN(parsed)) onChange(clamp(parsed));
          }}
          aria-invalid={!!error}
          aria-describedby={error || hint ? `${id}-msg` : undefined}
          className="w-full min-w-0 bg-transparent text-center text-sm font-semibold tabular-nums text-[#172b4d] focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        {suffix && (
          <span className="pr-2 text-xs text-[#52677d] whitespace-nowrap select-none">
            {suffix}
          </span>
        )}
        <button
          type="button"
          disabled={disabled || value >= max}
          onClick={() => onChange(clamp(value + step))}
          aria-label={`Tăng ${label}`}
          className="flex h-[40px] w-10 shrink-0 items-center justify-center text-[#33465c] hover:bg-[#f5f8fa] disabled:opacity-40 disabled:pointer-events-none cursor-pointer rounded-r-[7px]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </Shell>
  );
}

export function CurrencyField({
  label,
  value,
  onChange,
  suffix = "₫ / buổi",
  placeholder = "Ví dụ: 250.000",
  error,
  hint,
  variant = "auth",
  disabled = false,
  className,
}: ShellProps & {
  value: number | null;
  onChange: (next: number | null) => void;
  suffix?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const formatted = value !== null && value > 0 ? value.toLocaleString("vi-VN") : "";

  return (
    <Shell id={id} {...{ label, error, hint, variant, className }}>
      <div
        className={cn(
          "flex min-h-[42px] items-center rounded-[8px] bg-white px-3 transition-colors focus-within:border-[#116f7c] focus-within:ring-2 focus-within:ring-[#116f7c]/20",
          error ? "border-[1.5px] border-[#b81c1c]" : "border border-[#bac7d6]",
          disabled && "bg-[#eaf0f5] opacity-60",
        )}
      >
        <input
          id={id}
          type="text"
          inputMode="numeric"
          disabled={disabled}
          placeholder={placeholder}
          value={formatted}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "");
            if (!digits) {
              onChange(null);
              return;
            }
            const num = Number(digits);
            if (!Number.isNaN(num)) onChange(num);
          }}
          aria-invalid={!!error}
          aria-describedby={error || hint ? `${id}-msg` : undefined}
          className="w-full min-w-0 bg-transparent py-2.5 text-sm tabular-nums text-[#172b4d] placeholder:text-[#8594a8] focus:outline-none"
        />
        {suffix && (
          <span className="ml-2 shrink-0 text-xs font-medium text-[#52677d] select-none">
            {suffix}
          </span>
        )}
      </div>
    </Shell>
  );
}
