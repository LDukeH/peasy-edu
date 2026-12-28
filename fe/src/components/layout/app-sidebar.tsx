"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Briefcase,
  CalendarClock,
  CalendarDays,
  ChevronDown,
  CircleDollarSign,
  ClipboardCheck,
  FolderKanban,
  GraduationCap,
  HandCoins,
  Inbox,
  Landmark,
  LayoutDashboard,
  Link2,
  LogOut,
  MessageSquareWarning,
  Receipt,
  Search,
  SlidersHorizontal,
  Star,
  User,
  UserCog,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { VaiTro } from "@/api/generated/model";
import { LogoPeasyEdu } from "@/components/common/logo";
import {
  AppHeader,
  type PortalNotificationItem,
} from "@/components/layout/app-header";
import { useAuthSession, useSignOut } from "@/hooks/use-auth-session";
import { VAI_TRO_LABEL, initials } from "@/lib/auth-labels";
import { cn } from "@/lib/utils";

export type PortalVariant = "coordinator" | "family" | "admin" | "tutor";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  /** Các tiền tố đường dẫn khác cũng làm mục này active (mục gộp nhiều tab). */
  match?: string[];
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

interface PortalNavConfig {
  ariaLabel: string;
  collapsibleGroups?: boolean;
  groups: NavGroup[];
}

const PORTAL_NAV: Record<PortalVariant, PortalNavConfig> = {
  coordinator: {
    ariaLabel: "Điều hướng điều phối",
    groups: [
      {
        title: "ĐIỀU PHỐI",
        items: [
          { label: "Tổng quan", href: "/dieu-phoi", icon: LayoutDashboard, exact: true },
          { label: "Yêu cầu tìm gia sư", href: "/dieu-phoi/yeu-cau", icon: Inbox },
          { label: "Lớp học", href: "/dieu-phoi/lop", icon: BookOpen },
          { label: "Lịch học", href: "/dieu-phoi/lich-hoc", icon: CalendarDays },
          { label: "Điểm danh", href: "/dieu-phoi/diem-danh", icon: ClipboardCheck },
          { label: "Phụ huynh & học viên", href: "/dieu-phoi/ho-so", icon: Users },
          { label: "Gia sư", href: "/dieu-phoi/gia-su", icon: GraduationCap },
        ],
      },
    ],
  },
  family: {
    ariaLabel: "Điều hướng gia đình",
    groups: [
      {
        title: "GIA ĐÌNH",
        items: [
          { label: "Yêu cầu tìm gia sư", href: "/gia-dinh/yeu-cau", icon: Inbox },
          { label: "Lịch & báo nghỉ", href: "/gia-dinh/bao-nghi", icon: CalendarDays },
          { label: "Học phí", href: "/gia-dinh/hoc-phi", icon: Receipt },
          { label: "Đánh giá gia sư", href: "/gia-dinh/danh-gia", icon: Star },
        ],
      },
      {
        title: "TỰ KẾT NỐI GIA SƯ",
        items: [
          { label: "Tìm gia sư", href: "/gia-dinh/tim-gia-su", icon: Search },
          { label: "Kết nối trực tiếp", href: "/gia-dinh/ket-noi", icon: Link2 },
        ],
      },
      {
        title: "TÀI KHOẢN",
        items: [
          { label: "Hồ sơ cá nhân", href: "/gia-dinh/ho-so", icon: User },
        ],
      },
    ],
  },
  admin: {
    ariaLabel: "Điều hướng quản trị",
    collapsibleGroups: true,
    groups: [
      {
        title: "QUẢN TRỊ HỆ THỐNG",
        items: [
          { label: "Tài khoản", href: "/admin/accounts", icon: UserCog },
          { label: "Danh mục dùng chung", href: "/admin/categories", icon: FolderKanban },
          { label: "Cài đặt & phân quyền", href: "/admin/settings", icon: SlidersHorizontal },
        ],
      },
      {
        title: "TÀI CHÍNH",
        items: [
          { label: "Tổng quan", href: "/admin/tai-chinh/tong-quan", icon: LayoutDashboard },
          { label: "Phiếu học phí", href: "/admin/tai-chinh/phieu-hoc-phi", icon: Receipt },
          { label: "Học phí", href: "/admin/tai-chinh/tinh-hoc-phi", icon: CircleDollarSign },
          { label: "Thù lao gia sư", href: "/admin/tai-chinh/thu-lao", icon: Wallet },
          { label: "Báo cáo", href: "/admin/tai-chinh/bao-cao", icon: BarChart3 },
          { label: "Công nợ", href: "/admin/tai-chinh/cong-no", icon: HandCoins },
        ],
      },
      {
        title: "GIÁM SÁT VẬN HÀNH",
        items: [
          { label: "Yêu cầu tìm gia sư", href: "/dieu-phoi/yeu-cau", icon: Inbox },
          { label: "Lớp học", href: "/dieu-phoi/lop", icon: BookOpen },
          { label: "Lịch học", href: "/dieu-phoi/lich-hoc", icon: CalendarDays },
          { label: "Điểm danh", href: "/dieu-phoi/diem-danh", icon: ClipboardCheck },
          { label: "Phụ huynh & học viên", href: "/dieu-phoi/ho-so", icon: Users },
          { label: "Gia sư", href: "/dieu-phoi/gia-su", icon: GraduationCap },
          { label: "Khiếu nại & hỗ trợ", href: "/admin/khieu-nai", icon: MessageSquareWarning },
        ],
      },
    ],
  },
  tutor: {
    ariaLabel: "Điều hướng cổng gia sư",
    groups: [
      {
        title: "CỔNG GIA SƯ",
        items: [
          { label: "Tổng quan", href: "/gia-su", icon: LayoutDashboard, exact: true },
          { label: "Lời mời nhận lớp", href: "/gia-su/loi-moi", icon: Briefcase },
          { label: "Lịch giảng dạy", href: "/gia-su/lich-day", icon: CalendarDays },
          { label: "Buổi học", href: "/gia-su/buoi-hoc", icon: BookOpen },
          { label: "Báo nghỉ & học bù", href: "/gia-su/bao-nghi", icon: CalendarClock },
          { label: "Thù lao", href: "/gia-su/thu-lao", icon: Wallet },
          { label: "Nhận thù lao", href: "/gia-su/nhan-thu-lao", icon: Landmark },
          { label: "Đánh giá của tôi", href: "/gia-su/danh-gia", icon: Star },
          { label: "Hồ sơ của tôi", href: "/gia-su/ho-so", icon: User },
        ],
      },
    ],
  },
};

function isNavItemActive(item: NavItem, pathname: string): boolean {
  const prefixes = item.match ?? [item.href];
  return item.exact
    ? pathname === item.href
    : prefixes.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
      );
}

function SidebarContent({
  portal,
  onNavigate,
  onCloseDrawer,
}: {
  portal: PortalVariant;
  onNavigate?: () => void;
  onCloseDrawer?: () => void;
}) {
  const pathname = usePathname();
  const groupIdPrefix = useId();
  const { user } = useAuthSession();
  const { signOut, isPending } = useSignOut();

  const config = PORTAL_NAV[portal];
  const displayName = user?.hoTen ?? "Người dùng";
  const displayRole = user ? VAI_TRO_LABEL[user.vaiTro] : "";
  const isManagerViewingCoordinator =
    portal === "coordinator" && user?.vaiTro === VaiTro.QUAN_LY;

  const activeGroupTitle =
    config.groups.find((group) =>
      group.items.some((item) => isNavItemActive(item, pathname)),
    )?.title ?? config.groups[0]?.title;

  const [accordionState, setAccordionState] = useState<{
    path: string;
    overrides: Record<string, boolean>;
  }>({ path: pathname, overrides: {} });

  const currentOverrides =
    accordionState.path === pathname ? accordionState.overrides : {};

  const isGroupExpanded = (groupTitle: string): boolean => {
    if (!config.collapsibleGroups) return true;
    return currentOverrides[groupTitle] ?? groupTitle === activeGroupTitle;
  };

  const toggleGroup = (groupTitle: string) => {
    setAccordionState((prev) => {
      const base = prev.path === pathname ? prev.overrides : {};
      const wasOpen = base[groupTitle] ?? groupTitle === activeGroupTitle;
      return {
        path: pathname,
        overrides: { ...base, [groupTitle]: !wasOpen },
      };
    });
  };

  const accountProfileHref =
    portal === "family"
      ? "/gia-dinh/ho-so"
      : portal === "tutor"
        ? "/gia-su/ho-so"
        : undefined;
  const isAccountProfileActive =
    accountProfileHref !== undefined &&
    (pathname === accountProfileHref ||
      pathname.startsWith(`${accountProfileHref}/`));

  const accountSummary = (
    <div className="flex items-center gap-2.5">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.12] text-xs font-semibold text-white">
        {initials(displayName)}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate text-sm font-semibold leading-5 text-white">
          {displayName}
        </p>
        <p className="truncate text-xs leading-[18px] text-white/82">
          {displayRole}
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex h-full w-full flex-col bg-[#075568] text-white select-none">
      {/* Brand header */}
      <div className="flex h-[64px] shrink-0 items-center justify-between border-b border-white/[0.18] px-[14px] py-[11px]">
        <Link
          href="/"
          onClick={onNavigate}
          className="hover:opacity-95 transition-opacity"
        >
          <LogoPeasyEdu size="md" boxed />
        </Link>
        {onCloseDrawer && (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Đóng menu điều hướng"
            className="flex h-9 w-9 items-center justify-center rounded-[8px] text-white/85 hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation body */}
      <div className="flex flex-1 flex-col gap-3 overflow-hidden px-[14px] pt-4 pb-4">
        <nav
          aria-label={config.ariaLabel}
          style={{ scrollbarWidth: "none" }}
          className="no-scrollbar flex flex-1 flex-col gap-3 overflow-y-auto"
        >
          {isManagerViewingCoordinator && (
            <Link
              href="/admin/accounts"
              onClick={onNavigate}
              className="flex h-10 items-center gap-2.5 rounded-[8px] border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/15 transition-colors"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              Về Quản trị hệ thống
            </Link>
          )}

          {config.groups.map((group, groupIdx) => {
            const expanded = isGroupExpanded(group.title);
            const panelId = `${groupIdPrefix}-group-${groupIdx}`;

            return (
              <React.Fragment key={group.title}>
                {groupIdx > 0 && (
                  <div className="h-px w-full shrink-0 bg-white/[0.18]" />
                )}
                <div className="flex flex-col gap-1.5">
                  {config.collapsibleGroups ? (
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={panelId}
                      onClick={() => toggleGroup(group.title)}
                      className="flex w-full items-center justify-between gap-2 rounded-[6px] px-2 py-1 text-left text-[11px] font-bold uppercase leading-[18px] tracking-[1.1px] text-[#a8e4ec] hover:bg-white/[0.08] cursor-pointer transition-colors"
                    >
                      <span className="truncate">{group.title}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 transition-transform duration-150",
                          expanded ? "rotate-0" : "-rotate-90",
                        )}
                      />
                    </button>
                  ) : (
                    <p className="px-2 py-0.5 text-[11px] font-bold uppercase leading-[18px] tracking-[1.1px] text-[#a8e4ec]">
                      {group.title}
                    </p>
                  )}

                  {expanded && (
                    <div id={panelId} className="flex flex-col gap-1">
                      {group.items.map((item) => {
                        const active = isNavItemActive(item, pathname);
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={onNavigate}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex h-[38px] items-center gap-3 rounded-[8px] pl-[14px] pr-3 text-sm transition-colors",
                              active
                                ? "border border-[#8fd9e3]/35 bg-[#77c5cf]/22 font-semibold leading-5 text-white"
                                : "font-normal leading-[22px] text-white/85 hover:bg-white/10 hover:text-white",
                            )}
                          >
                            <Icon
                              className="h-4.5 w-4.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="flex-1 truncate">{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </React.Fragment>
            );
          })}
        </nav>

        {/* Account block + Sign Out */}
        <div className="flex flex-col gap-3 border-t border-white/[0.18] px-2 pt-4">
          {accountProfileHref ? (
            <Link
              href={accountProfileHref}
              onClick={onNavigate}
              aria-current={isAccountProfileActive ? "page" : undefined}
              className={cn(
                "-mx-1.5 rounded-[8px] px-1.5 py-1.5 transition-colors",
                isAccountProfileActive
                  ? "bg-[#77c5cf]/22 ring-1 ring-[#8fd9e3]/35"
                  : "hover:bg-white/10",
              )}
            >
              {accountSummary}
            </Link>
          ) : (
            accountSummary
          )}

          <button
            type="button"
            disabled={isPending}
            onClick={signOut}
            className="flex h-9 w-full items-center gap-2 rounded-[8px] border border-white/25 px-3 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-60 cursor-pointer transition-colors"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isPending ? "Đang đăng xuất…" : "Đăng xuất"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function AppSidebar({ portal }: { portal: PortalVariant }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-[228px] shrink-0 lg:flex print:hidden">
      <SidebarContent portal={portal} />
    </aside>
  );
}

export interface PortalShellProps {
  portal: PortalVariant;
  children: React.ReactNode;
  unreadCount?: number;
  notifications?: PortalNotificationItem[];
  onMarkAllRead?: () => void;
}

export function PortalShell({
  portal,
  children,
  unreadCount,
  notifications,
  onMarkAllRead,
}: PortalShellProps) {
  const pathname = usePathname();
  const [mobileOpenForPath, setMobileOpenForPath] = useState<string | null>(
    null,
  );
  const mobileOpen = mobileOpenForPath === pathname;
  const closeMobileMenu = () => setMobileOpenForPath(null);
  const toggleMobileMenu = () =>
    setMobileOpenForPath((prev) => (prev === pathname ? null : pathname));
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousActiveElement = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusables = () =>
      Array.from(
        drawerRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );
    const firstFocusable = focusables()[0];
    (firstFocusable ?? drawerRef.current)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpenForPath(null);
        return;
      }
      if (e.key === "Tab" && drawerRef.current) {
        const drawerFocusables = focusables();
        if (drawerFocusables.length === 0) {
          e.preventDefault();
          drawerRef.current.focus();
          return;
        }
        const first = drawerFocusables[0]!;
        const last = drawerFocusables[drawerFocusables.length - 1]!;
        if (!drawerRef.current.contains(document.activeElement)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
          return;
        }
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      if (previousActiveElement?.isConnected) previousActiveElement.focus();
    };
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen w-full bg-[#f5f8fa]">
      <AppSidebar portal={portal} />

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeMobileMenu();
          }}
        >
          <div className="fixed inset-0 bg-[#172b4d]/45" aria-hidden="true" />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu điều hướng"
            tabIndex={-1}
            className="relative z-10 flex h-full w-[264px] max-w-[calc(100vw-48px)] shadow-xl"
          >
            <SidebarContent
              portal={portal}
              onNavigate={closeMobileMenu}
              onCloseDrawer={closeMobileMenu}
            />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          mobileMenuOpen={mobileOpen}
          onToggleMobileMenu={toggleMobileMenu}
          unreadCount={unreadCount}
          notifications={notifications}
          onMarkAllRead={onMarkAllRead}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
