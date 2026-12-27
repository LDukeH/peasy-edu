"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, QrCode, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { THONG_TIN_NHAN_TIEN } from "@/lib/tai-chinh/data";
import { cn, formatVND } from "@/lib/utils";

const BANK_ID_MAP: Array<{ match: RegExp; id: string }> = [
  { match: /vietcombank|\bvcb\b/i, id: "VCB" },
  { match: /techcombank|\btcb\b/i, id: "TCB" },
  { match: /mbbank|\bmb\b/i, id: "MB" },
  { match: /vietinbank|\bicb\b/i, id: "ICB" },
  { match: /\bbidv\b/i, id: "BIDV" },
  { match: /\bacb\b/i, id: "ACB" },
  { match: /vpbank|\bvpb\b/i, id: "VPB" },
  { match: /tpbank|\btpb\b/i, id: "TPB" },
  { match: /sacombank|\bstb\b/i, id: "STB" },
  { match: /agribank|\bvba\b/i, id: "VBA" },
  { match: /vib/i, id: "VIB" },
  { match: /hdbank|\bhdb\b/i, id: "HDB" },
  { match: /ocb/i, id: "OCB" },
  { match: /shb/i, id: "SHB" },
];

export function resolveVietQrBankId(bankNameOrId?: string): string {
  if (!bankNameOrId) return "VCB";
  const trimmed = bankNameOrId.trim();
  for (const entry of BANK_ID_MAP) {
    if (entry.match.test(trimmed)) return entry.id;
  }
  if (/^[A-Za-z0-9]{2,12}$/.test(trimmed)) return trimmed.toUpperCase();
  return "VCB";
}

export function buildVietQrUrl({
  bankId,
  accountNo,
  amount,
  transferContent,
  accountName,
  template = "compact2",
}: {
  bankId: string;
  accountNo: string;
  amount: number;
  transferContent: string;
  accountName: string;
  template?: "compact2" | "compact" | "qr_only" | "print";
}): string {
  const cleanAccount = accountNo.replace(/\s+/g, "");
  const cleanAmount = Math.max(0, Math.floor(amount));
  const params = new URLSearchParams();
  if (cleanAmount > 0) params.set("amount", String(cleanAmount));
  if (transferContent.trim()) params.set("addInfo", transferContent.trim());
  if (accountName.trim()) params.set("accountName", accountName.trim());
  return `https://img.vietqr.io/image/${encodeURIComponent(bankId)}-${encodeURIComponent(cleanAccount)}-${template}.png?${params.toString()}`;
}

export interface PaymentQRBoxProps {
  bankId?: string;
  bankName?: string;
  accountNo?: string;
  accountName?: string;
  amount: number;
  transferContent: string;
  template?: "compact2" | "compact" | "qr_only" | "print";
  title?: string;
  note?: React.ReactNode;
  className?: string;
}

type CopyFieldKey = "stk" | "amount" | "content";

export function PaymentQRBox({
  bankId,
  bankName = THONG_TIN_NHAN_TIEN.nganHang,
  accountNo = THONG_TIN_NHAN_TIEN.soTaiKhoan,
  accountName = THONG_TIN_NHAN_TIEN.chuTaiKhoan,
  amount,
  transferContent,
  template = "compact2",
  title = "Thông tin chuyển khoản VietQR",
  note,
  className,
}: PaymentQRBoxProps) {
  const resolvedBankId = bankId ?? resolveVietQrBankId(bankName);
  const qrUrl = buildVietQrUrl({
    bankId: resolvedBankId,
    accountNo,
    amount,
    transferContent,
    accountName,
    template,
  });

  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<CopyFieldKey | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const imgSrc = retryCount > 0 ? `${qrUrl}&_r=${retryCount}` : qrUrl;
  const imgFailed = failedUrl === imgSrc;
  const cleanAccountNo = accountNo.replace(/\s+/g, "");
  const cleanAmount = Math.max(0, Math.floor(amount));

  const copyValue = async (key: CopyFieldKey, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard API unavailable (insecure context or permission denied)
    }
  };

  const handleDownloadQr = async () => {
    if (imgFailed) return;
    setIsDownloading(true);
    try {
      const response = await fetch(imgSrc);
      if (!response.ok) throw new Error("download failed");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `vietqr-${transferContent.replace(/[^a-zA-Z0-9-_]+/g, "-") || "peasyedu"}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      window.open(imgSrc, "_blank", "noopener,noreferrer");
    } finally {
      setIsDownloading(false);
    }
  };

  const copyRows: Array<{
    key: CopyFieldKey;
    label: string;
    display: string;
    copyText: string;
    highlight?: boolean;
  }> = [
    {
      key: "stk",
      label: "Số tài khoản",
      display: accountNo,
      copyText: cleanAccountNo,
    },
    {
      key: "amount",
      label: "Số tiền",
      display: formatVND(cleanAmount),
      copyText: String(cleanAmount),
      highlight: true,
    },
    {
      key: "content",
      label: "Nội dung CK",
      display: transferContent,
      copyText: transferContent,
    },
  ];

  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-[12px] border border-[#dce4eb] bg-white p-5",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <QrCode className="h-4.5 w-4.5 text-[#116f7c]" aria-hidden="true" />
          <h3 className="text-base font-semibold leading-6 text-[#172b4d]">
            {title}
          </h3>
        </div>
        <span className="rounded-[6px] bg-[#eaf7fa] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#155e75]">
          VietQR
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-[200px_1fr]">
        {/* QR preview + download */}
        <div className="flex flex-col items-center gap-3">
          <div className="flex aspect-square w-full max-w-[200px] items-center justify-center overflow-hidden rounded-[12px] border border-[#dce4eb] bg-[#f5f8fa] p-2.5">
            {imgFailed ? (
              <div className="flex flex-col items-center justify-center gap-2 px-2 text-center">
                <svg
                  viewBox="0 0 80 80"
                  width="64"
                  height="64"
                  aria-hidden="true"
                  className="text-[#8594a8]"
                  fill="none"
                >
                  <rect
                    x="6"
                    y="6"
                    width="24"
                    height="24"
                    rx="4"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <rect x="14" y="14" width="8" height="8" fill="currentColor" />
                  <rect
                    x="50"
                    y="6"
                    width="24"
                    height="24"
                    rx="4"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <rect x="58" y="14" width="8" height="8" fill="currentColor" />
                  <rect
                    x="6"
                    y="50"
                    width="24"
                    height="24"
                    rx="4"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <rect x="14" y="58" width="8" height="8" fill="currentColor" />
                  <rect x="40" y="40" width="8" height="8" fill="currentColor" />
                  <rect x="54" y="40" width="8" height="8" fill="currentColor" />
                  <rect x="40" y="54" width="8" height="8" fill="currentColor" />
                  <rect x="54" y="54" width="20" height="8" fill="currentColor" />
                  <rect x="66" y="66" width="8" height="8" fill="currentColor" />
                </svg>
                <p className="text-[11px] leading-4 text-[#52677d]">
                  Không tải được mã QR. Vui lòng sao chép thông tin chuyển khoản.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setFailedUrl(null);
                    setRetryCount((c) => c + 1);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Tải lại QR
                </Button>
              </div>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element -- Dynamic VietQR Quick Link with onError fallback and blob download */
              <img
                src={imgSrc}
                alt={`Mã VietQR chuyển khoản ${formatVND(cleanAmount)} với nội dung ${transferContent}`}
                className="h-full w-full rounded-[8px] object-contain"
                onError={() => setFailedUrl(imgSrc)}
              />
            )}
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleDownloadQr}
            disabled={imgFailed}
            isLoading={isDownloading}
            className="w-full max-w-[200px]"
          >
            {!isDownloading && (
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Tải mã QR
          </Button>
        </div>

        {/* Transfer details + 3 Copy buttons */}
        <div className="flex min-w-0 flex-col justify-between gap-3">
          <dl className="flex flex-col divide-y divide-[#e3e8f0] rounded-[10px] border border-[#dce4eb] bg-[#f8fafc]">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
              <dt className="text-xs font-medium text-[#52677d]">Ngân hàng</dt>
              <dd className="text-right text-sm font-semibold text-[#172b4d]">
                {bankName}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
              <dt className="text-xs font-medium text-[#52677d]">
                Chủ tài khoản
              </dt>
              <dd className="text-right text-sm font-semibold text-[#172b4d]">
                {accountName}
              </dd>
            </div>

            {copyRows.map((row) => {
              const isCopied = copiedKey === row.key;
              return (
                <div
                  key={row.key}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <dt className="text-xs font-medium text-[#52677d]">
                      {row.label}
                    </dt>
                    <dd
                      className={cn(
                        "mt-0.5 break-all font-mono text-[13px] font-semibold leading-5 tabular-nums",
                        row.highlight ? "text-[#116f7c]" : "text-[#172b4d]",
                      )}
                    >
                      {row.display}
                    </dd>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => copyValue(row.key, row.copyText)}
                    aria-label={`Sao chép ${row.label}`}
                    className="shrink-0"
                  >
                    {isCopied ? (
                      <>
                        <Check
                          className="h-3.5 w-3.5 text-[#166534]"
                          aria-hidden="true"
                        />
                        <span className="text-[#166534]">Đã chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sao chép</span>
                      </>
                    )}
                  </Button>
                </div>
              );
            })}
          </dl>

          {note && (
            <div className="rounded-[8px] border border-[#dce4eb] bg-[#eef8f9] px-3.5 py-2.5 text-xs leading-[18px] text-[#1e4b56]">
              {note}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
