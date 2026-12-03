import React from "react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Khối thông tin nhãn 12px + giá trị 14px đậm (cùng kiểu với màn Chi tiết yêu cầu). */
export function Fact({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <dt className="text-xs text-[#52677d]">{label}</dt>
      <dd className="text-sm font-semibold leading-5 text-[#172b4d]">{value}</dd>
    </div>
  );
}

/** Thẻ trắng viền #dce4eb bo 12px, tiêu đề 16px (theo Figma). */
export function Card({
  title,
  children,
  className,
  actions,
}: {
  title?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  actions?: React.ReactNode;
}) {
  return (
    <section className={cn("flex flex-col gap-[18px] rounded-[12px] border border-[#dce4eb] bg-white p-6", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="text-base font-semibold leading-6 text-[#172b4d]">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Chip({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "info" | "warning" | "success" | "danger" }) {
  const tones = {
    neutral: "bg-[#eaf0f5] text-[#3d5266]",
    info: "bg-[#ddf2f4] text-[#116f7c]",
    warning: "bg-[#fff7de] text-[#7a440a]",
    success: "bg-[#ecfdf3] text-[#166534]",
    danger: "bg-[#fdeeee] text-[#9f2424]",
  } as const;
  return <span className={cn("inline-flex whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold leading-[18px]", tones[tone])}>{children}</span>;
}

export function KhongTimThay({ tieuDe, moTa, href, nhanLienKet }: { tieuDe: string; moTa?: string; href: string; nhanLienKet: string }) {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-3 rounded-[12px] border border-[#dce4eb] bg-white p-8 text-center">
      <h1 className="text-xl font-semibold text-[#172b4d]">{tieuDe}</h1>
      {moTa && <p className="text-sm text-[#52677d]">{moTa}</p>}
      <Link href={href} className={cn(buttonClasses("default"), "self-center")}>
        {nhanLienKet}
      </Link>
    </div>
  );
}

/** Dòng "nhãn + giá trị" trong khối thông tin tóm tắt (cột phải). */
export function Dong({ nhan, giaTri }: { nhan: string; giaTri: React.ReactNode }) {
  return (
    <div className="text-sm leading-[22px] text-[#33465c]">
      <p className="text-xs leading-[18px] text-[#52677d]">{nhan}</p>
      <p>{giaTri}</p>
    </div>
  );
}

/** Nút disabled có `pointer-events-none` nên tooltip phải đặt ở phần tử bao ngoài để vẫn hiện khi rê chuột. */
export function ChuThich({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <span title={title} className="inline-flex">
      {children}
    </span>
  );
}
