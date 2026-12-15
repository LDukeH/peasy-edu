"use client";

import { useState } from "react";
import { Check, CheckCircle2, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export interface UnlockedContactInfo {
  hoTen?: string;
  soDienThoai: string | null;
  zalo: string | null;
  email: string | null;
}

type ChannelKey = "soDienThoai" | "zalo" | "email";

const CHANNELS: { key: ChannelKey; label: string }[] = [
  { key: "soDienThoai", label: "Số điện thoại" },
  { key: "zalo", label: "Zalo" },
  { key: "email", label: "Email" },
];

export function UnlockedContactBox({
  contact,
  title = "Thông tin liên hệ đã mở khóa (2 chiều)",
  className,
}: {
  contact: UnlockedContactInfo;
  title?: string;
  className?: string;
}) {
  const [copiedKey, setCopiedKey] = useState<ChannelKey | null>(null);

  const handleCopy = async (key: ChannelKey, value: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = value;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      // Ignore clipboard permission errors silently
    }
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-[8px] border border-[#166534]/35 bg-[#ecfdf3] p-4",
        className,
      )}
    >
      <div className="flex items-center gap-2 text-sm font-semibold leading-5 text-[#166534]">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{title}</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {CHANNELS.map(({ key, label }) => {
          const rawValue = contact[key];
          const value = rawValue?.trim() ? rawValue.trim() : null;
          const isCopied = copiedKey === key;

          return (
            <div key={key} className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[11px] font-medium leading-4 text-[#52677d]">
                {label}
              </span>
              {value ? (
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="truncate text-sm font-semibold leading-5 text-[#172b4d] tabular-nums">
                    {value}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy(key, value)}
                    aria-label={isCopied ? `Đã sao chép ${label}` : `Sao chép ${label}`}
                    title={isCopied ? "Đã sao chép" : `Sao chép ${label}`}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[#116f7c] hover:bg-[#ddf2f4] transition-colors cursor-pointer"
                  >
                    {isCopied ? (
                      <Check className="h-3.5 w-3.5 text-[#166534]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                  {isCopied && (
                    <span
                      role="status"
                      className="text-[11px] font-medium text-[#166534] whitespace-nowrap"
                    >
                      Đã sao chép
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-sm leading-5 text-[#52677d]">Chưa cập nhật</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
