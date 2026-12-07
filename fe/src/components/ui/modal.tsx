"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { TextareaField } from "./field";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({
  title,
  onClose,
  children,
  maxWidth = "max-w-[560px]",
  disableClose = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
  disableClose?: boolean;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const disableCloseRef = useRef(disableClose);

  useEffect(() => {
    closeRef.current = onClose;
    disableCloseRef.current = disableClose;
  });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>(
      "input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button[data-autofocus]",
    );
    (first ?? panel)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (!disableCloseRef.current) closeRef.current();
        return;
      }
      if (e.key === "Tab" && panel) {
        const focusables = Array.from(
          panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const firstEl = focusables[0]!;
        const lastEl = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };

    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#172b4d]/45 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !disableClose) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "flex w-full flex-col gap-5 rounded-[12px] bg-white p-6 shadow-xl focus:outline-none",
          maxWidth,
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            id={titleId}
            className="text-lg font-semibold leading-7 text-[#172b4d]"
          >
            {title}
          </h2>
          <button
            type="button"
            disabled={disableClose}
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-[#52677d] hover:bg-[#eaf0f5] hover:text-[#172b4d] disabled:opacity-50 cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export interface ConfirmDialogProps {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "destructive" | "primary";
  isLoading?: boolean;
  errorMessage?: string;
  reasonField?: {
    label: string;
    placeholder?: string;
    value: string;
    onChange: (v: string) => void;
    error?: string;
    maxLength?: number;
  };
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = "Quay lại",
  tone = "destructive",
  isLoading = false,
  errorMessage,
  reasonField,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const maxLen = reasonField?.maxLength ?? 500;

  return (
    <Modal title={title} onClose={onClose} disableClose={isLoading} maxWidth="max-w-[520px]">
      <div className="flex flex-col gap-4">
        <div className="text-sm leading-6 text-[#33465c]">{description}</div>

        {reasonField && (
          <div className="flex flex-col gap-1">
            <TextareaField
              variant="dialog"
              label={reasonField.label}
              placeholder={reasonField.placeholder}
              rows={3}
              maxLength={maxLen}
              value={reasonField.value}
              onChange={(e) => reasonField.onChange(e.target.value)}
              error={reasonField.error}
              disabled={isLoading}
            />
            <p className="self-end text-xs tabular-nums text-[#52677d]">
              {reasonField.value.length}/{maxLen} ký tự
            </p>
          </div>
        )}

        {errorMessage && (
          <p
            role="alert"
            className="rounded-[8px] border border-[#c93b3b]/30 bg-[#fdeeee] px-3 py-2 text-xs font-medium text-[#9f2424]"
          >
            {errorMessage}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2.5 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={isLoading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === "destructive" ? "destructive" : "default"}
            onClick={onConfirm}
            isLoading={isLoading}
            data-autofocus={!reasonField ? true : undefined}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
