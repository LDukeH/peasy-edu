"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  CalendarOff,
  Inbox,
  Users,
  Receipt,
  Wallet,
  Star,
  MessageCircle,
} from "lucide-react";
import { LogoPeasyEdu } from "@/components/common/logo";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string | null;
  icon: React.ComponentType<{ className?: string }>;
}

const FAMILY_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "HỌC TẬP",
    items: [
      { label: "Tổng quan", href: null, icon: LayoutDashboard },
      { label: "Lịch học & học liệu", href: null, icon: CalendarDays },
      { label: "Báo nghỉ", href: null, icon: CalendarOff },
    ],
  },
  {
    title: "TÌM GIA SƯ",
    items: [
      { label: "Yêu cầu gia sư", href: "/gia-dinh/yeu-cau", icon: Inbox },
      { label: "Chọn gia sư", href: "/gia-dinh/chon-gia-su", icon: Users },
    ],
  },
  {
    title: "TÀI CHÍNH & HỖ TRỢ",
    items: [
      { label: "Phiếu học phí", href: null, icon: Receipt },
      { label: "Công nợ & lịch sử", href: null, icon: Wallet },
      { label: "Đánh giá gia sư", href: null, icon: Star },
      { label: "Yêu cầu hỗ trợ", href: null, icon: MessageCircle },
    ],
  },
];

export function FamilySidebar() {
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 flex h-screen w-[228px] shrink-0 select-none flex-col bg-[#075568] text-white">
      <div className="flex h-[72px] shrink-0 items-center border-b border-white/[0.18] px-[14px] py-[11px]">
        <Link href="/" className="transition-opacity hover:opacity-95">
          <LogoPeasyEdu size="md" boxed />
        </Link>
      </div>
      <div className="flex flex-1 flex-col gap-4 overflow-hidden px-[14px] pb-6 pt-5">
        <nav aria-label="Điều hướng gia đình" className="flex flex-1 flex-col gap-[14px] overflow-y-auto">
          {FAMILY_GROUPS.map((group, gi) => (
            <React.Fragment key={group.title}>
              {gi > 0 && <div className="h-px w-full shrink-0 bg-white/[0.18]" />}
              <div className="flex flex-col gap-1.5">
                <p className="px-2 py-0.5 text-[11px] font-bold uppercase leading-[18px] tracking-[1.1px] text-[#a8e4ec]">{group.title}</p>
                <div className="flex flex-col gap-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = !!item.href && pathname.startsWith(item.href);
                    const cls = cn(
                      "flex h-[44px] items-center gap-3 rounded-[8px] pl-[14px] pr-3 text-sm transition-colors",
                      active
                        ? "border border-[rgba(143,217,227,0.35)] bg-[rgba(119,197,207,0.22)] font-semibold text-white"
                        : "text-white/85 hover:bg-white/10 hover:text-white",
                    );
                    return item.href ? (
                      <Link key={item.label} href={item.href} aria-current={active ? "page" : undefined} className={cls}>
                        <Icon className="h-5 w-5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    ) : (
                      <span key={item.label} aria-disabled="true" title="Sắp có" className={cn(cls, "cursor-not-allowed opacity-75 hover:bg-transparent")}>
                        <Icon className="h-5 w-5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            </React.Fragment>
          ))}
        </nav>
        <div className="border-t border-white/[0.18] px-2 pt-5">
          <div className="flex items-start gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.09] text-xs font-semibold">TH</div>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="truncate text-sm font-semibold leading-5">Trần Thu Hà</p>
              <p className="text-xs leading-[18px] text-white/70">Phụ huynh · Tài khoản</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
