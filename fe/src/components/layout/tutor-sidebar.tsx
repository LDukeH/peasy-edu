"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  User,
  Briefcase,
  Calendar,
  BookOpen,
  Coins,
  Wallet,
  CalendarOff,
  Star,
} from "lucide-react";
import { LogoPeasyEdu } from "@/components/common/logo";
import { useAuthSession } from "@/hooks/use-auth-session";
import { initials } from "@/lib/auth-labels";
import { cn } from "@/lib/utils";

interface TutorNavItem {
  label: string;
  href: string | null;
  icon: React.ComponentType<{ className?: string }>;
}

const TUTOR_NAV_ITEMS: TutorNavItem[] = [
  { label: "Tổng quan", href: "/gia-su", icon: LayoutGrid },
  { label: "Hồ sơ của tôi", href: "/gia-su/ho-so", icon: User },
  { label: "Lời mời nhận lớp", href: "/gia-su/loi-moi", icon: Briefcase },
  { label: "Lịch dạy & học liệu", href: null, icon: Calendar },
  { label: "Buổi học", href: null, icon: BookOpen },
  { label: "Thù lao của tôi", href: null, icon: Coins },
  { label: "Nhận thù lao", href: null, icon: Wallet },
  { label: "Báo nghỉ & học bù", href: null, icon: CalendarOff },
  { label: "Đánh giá về tôi", href: null, icon: Star },
];

export function TutorSidebar() {
  const pathname = usePathname();
  const { user } = useAuthSession();

  const displayName = user?.hoTen ?? "Nguyễn Minh Anh";
  const displayInitials = initials(displayName);

  return (
    <aside className="sticky top-0 hidden md:flex w-[228px] shrink-0 flex-col bg-[#075568] text-white h-screen select-none">
      {/* Brand header */}
      <div className="flex h-[72px] shrink-0 items-center border-b border-white/[0.18] px-[14px] py-[11px]">
        <Link href="/" className="hover:opacity-95 transition-opacity">
          <LogoPeasyEdu size="md" boxed />
        </Link>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-4 overflow-hidden px-[14px] pt-5 pb-6">
        <nav
          aria-label="Điều hướng cổng gia sư"
          className="flex flex-1 flex-col gap-1.5 overflow-y-auto"
        >
          <p className="px-2 py-0.5 text-[11px] font-bold leading-[18px] tracking-[1.1px] text-[#a8e4ec] uppercase">
            CỔNG GIA SƯ
          </p>

          <div className="flex flex-col gap-1 pt-1">
            {TUTOR_NAV_ITEMS.map((item) => {
              const active = item.href
                ? item.href === "/gia-su"
                  ? pathname === "/gia-su"
                  : pathname.startsWith(item.href)
                : false;
              const Icon = item.icon;
              const cls = cn(
                "flex h-[42px] items-center gap-3 rounded-[8px] pl-[14px] pr-3 text-sm transition-colors",
                active
                  ? "bg-[rgba(119,197,207,0.22)] border border-[rgba(143,217,227,0.35)] font-semibold leading-5 text-white"
                  : "font-normal leading-[22px] text-white/85 hover:bg-white/10 hover:text-white",
              );

              if (!item.href) {
                return (
                  <span
                    key={item.label}
                    aria-disabled="true"
                    title="Sắp có"
                    className={cn(cls, "cursor-not-allowed opacity-75 hover:bg-transparent")}
                  >
                    <Icon className="h-4.5 w-4.5 shrink-0" />
                    <span className="flex-1 truncate">{item.label}</span>
                  </span>
                );
              }

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cls}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Account block */}
        <div className="border-t border-white/[0.18] pt-5 px-2">
          <div className="flex items-start gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.09] text-xs font-semibold text-white">
              {displayInitials}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="truncate text-sm font-semibold leading-5 text-white">
                {displayName}
              </p>
              <p className="text-xs leading-[18px] text-white/70">
                Gia sư · Tài khoản
              </p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
