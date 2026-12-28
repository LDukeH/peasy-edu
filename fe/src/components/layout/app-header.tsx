"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Eye, Menu, X } from "lucide-react";
import { VaiTro } from "@/api/generated/model";
import { Badge } from "@/components/ui/badge";
import { useAuthSession } from "@/hooks/use-auth-session";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface PortalNotificationItem {
  id: string;
  title: string;
  description?: string;
  time?: string;
  unread?: boolean;
  href?: string;
}

export interface AppHeaderProps {
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
  unreadCount?: number;
  notifications?: PortalNotificationItem[];
  onMarkAllRead?: () => void;
}

function buildBreadcrumbs(pathname: string): BreadcrumbItem[] {
  // Coordinator portal
  const matchHocThu = pathname.match(/^\/dieu-phoi\/yeu-cau\/([^/]+)\/hoc-thu/);
  if (matchHocThu) {
    const ma = decodeURIComponent(matchHocThu[1]!);
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Yêu cầu tìm gia sư", href: "/dieu-phoi/yeu-cau" },
      { label: ma, href: `/dieu-phoi/yeu-cau/${ma}` },
      { label: "Buổi học thử" },
    ];
  }
  const matchTaoLop = pathname.match(/^\/dieu-phoi\/yeu-cau\/([^/]+)\/tao-lop/);
  if (matchTaoLop) {
    const ma = decodeURIComponent(matchTaoLop[1]!);
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Yêu cầu tìm gia sư", href: "/dieu-phoi/yeu-cau" },
      { label: ma, href: `/dieu-phoi/yeu-cau/${ma}` },
      { label: "Lớp học" },
    ];
  }
  const matchGhep = pathname.match(/^\/dieu-phoi\/yeu-cau\/([^/]+)\/ghep-gia-su$/);
  if (matchGhep) {
    const ma = decodeURIComponent(matchGhep[1]!);
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Yêu cầu tìm gia sư", href: "/dieu-phoi/yeu-cau" },
      { label: ma, href: `/dieu-phoi/yeu-cau/${ma}` },
      { label: "Ghép gia sư" },
    ];
  }
  if (pathname === "/dieu-phoi/yeu-cau/tao") {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Yêu cầu tìm gia sư", href: "/dieu-phoi/yeu-cau" },
      { label: "Tạo yêu cầu hộ phụ huynh" },
    ];
  }
  const matchCoordReq = pathname.match(/^\/dieu-phoi\/yeu-cau\/([^/]+)$/);
  if (matchCoordReq) {
    const ma = decodeURIComponent(matchCoordReq[1]!);
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Yêu cầu tìm gia sư", href: "/dieu-phoi/yeu-cau" },
      { label: ma },
    ];
  }
  if (pathname === "/dieu-phoi/yeu-cau") {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Yêu cầu tìm gia sư" },
    ];
  }
  const matchHoSo = pathname.match(/^\/dieu-phoi\/ho-so\/([^/]+)$/);
  if (matchHoSo) {
    const ma = decodeURIComponent(matchHoSo[1]!);
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Phụ huynh & học viên", href: "/dieu-phoi/ho-so" },
      { label: ma },
    ];
  }
  if (pathname === "/dieu-phoi/ho-so") {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Phụ huynh & học viên" },
    ];
  }
  if (pathname.startsWith("/dieu-phoi/gia-su/")) {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Gia sư", href: "/dieu-phoi/gia-su" },
      { label: "Chi tiết hồ sơ" },
    ];
  }
  if (pathname === "/dieu-phoi/gia-su") {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Gia sư" },
    ];
  }
  if (pathname === "/dieu-phoi/lop/tao") {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Lớp học", href: "/dieu-phoi/lop" },
      { label: "Tạo lớp" },
    ];
  }
  if (/^\/dieu-phoi\/lop\/[^/]+\/doi-gia-su$/.test(pathname)) {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Đổi gia sư" },
    ];
  }
  const matchLop = pathname.match(/^\/dieu-phoi\/lop\/([^/]+)$/);
  if (matchLop) {
    const ma = decodeURIComponent(matchLop[1]!);
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Lớp học", href: "/dieu-phoi/lop" },
      { label: ma },
    ];
  }
  if (pathname === "/dieu-phoi/lop" || pathname.startsWith("/dieu-phoi/lop/")) {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Lớp học" },
    ];
  }
  if (pathname.startsWith("/dieu-phoi/lich-hoc/trung-lich")) {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Lịch học", href: "/dieu-phoi/lich-hoc" },
      { label: "Xử lý trùng lịch" },
    ];
  }
  if (pathname === "/dieu-phoi/lich-hoc" || pathname.startsWith("/dieu-phoi/lich-hoc/")) {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Lịch học" },
    ];
  }
  if (pathname === "/dieu-phoi/diem-danh" || pathname.startsWith("/dieu-phoi/diem-danh/")) {
    return [
      { label: "Điều phối", href: "/dieu-phoi" },
      { label: "Điểm danh" },
    ];
  }
  if (pathname.startsWith("/dieu-phoi")) {
    return [{ label: "Điều phối" }, { label: "Tổng quan" }];
  }

  // Family portal
  if (pathname === "/gia-dinh/ho-so/hoc-vien" || pathname.startsWith("/gia-dinh/ho-so/hoc-vien/")) {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Hồ sơ cá nhân", href: "/gia-dinh/ho-so" },
      { label: "Hồ sơ học viên" },
    ];
  }
  if (pathname === "/gia-dinh/ho-so" || pathname.startsWith("/gia-dinh/ho-so/")) {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Hồ sơ cá nhân" },
    ];
  }
  if (pathname === "/gia-dinh/tim-gia-su" || pathname.startsWith("/gia-dinh/tim-gia-su/")) {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Tìm gia sư trực tiếp" },
    ];
  }
  if (pathname === "/gia-dinh/ket-noi" || pathname.startsWith("/gia-dinh/ket-noi/")) {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Kết nối trực tiếp" },
    ];
  }
  if (/^\/gia-dinh\/hoc-phi\/[^/]+$/.test(pathname)) {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Học phí", href: "/gia-dinh/hoc-phi" },
      { label: "Chi tiết phiếu học phí" },
    ];
  }
  if (pathname === "/gia-dinh/hoc-phi") {
    return [{ label: "Gia đình", href: "/gia-dinh/yeu-cau" }, { label: "Học phí" }];
  }
  if (pathname === "/gia-dinh/bao-nghi" || pathname.startsWith("/gia-dinh/bao-nghi/")) {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Lịch & báo nghỉ" },
    ];
  }
  const matchFamHocThu = pathname.match(/^\/gia-dinh\/yeu-cau\/([^/]+)\/hoc-thu/);
  if (matchFamHocThu) {
    const ma = decodeURIComponent(matchFamHocThu[1]!);
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Yêu cầu tìm gia sư", href: "/gia-dinh/yeu-cau" },
      { label: ma, href: `/gia-dinh/yeu-cau/${ma}` },
      { label: "Lịch học thử" },
    ];
  }
  const matchFamChonGiaSu = pathname.match(/^\/gia-dinh\/yeu-cau\/([^/]+)\/chon-gia-su/);
  if (matchFamChonGiaSu) {
    const ma = decodeURIComponent(matchFamChonGiaSu[1]!);
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Yêu cầu tìm gia sư", href: "/gia-dinh/yeu-cau" },
      { label: ma, href: `/gia-dinh/yeu-cau/${ma}` },
      { label: "Chọn gia sư" },
    ];
  }
  if (pathname === "/gia-dinh/yeu-cau/tao") {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Yêu cầu tìm gia sư", href: "/gia-dinh/yeu-cau" },
      { label: "Tạo yêu cầu" },
    ];
  }
  const matchFamReq = pathname.match(/^\/gia-dinh\/yeu-cau\/([^/]+)$/);
  if (matchFamReq) {
    const ma = decodeURIComponent(matchFamReq[1]!);
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Yêu cầu tìm gia sư", href: "/gia-dinh/yeu-cau" },
      { label: ma },
    ];
  }
  if (pathname === "/gia-dinh/danh-gia" || pathname.startsWith("/gia-dinh/danh-gia/")) {
    return [
      { label: "Gia đình", href: "/gia-dinh/yeu-cau" },
      { label: "Đánh giá gia sư" },
    ];
  }
  if (pathname.startsWith("/gia-dinh")) {
    return [{ label: "Gia đình" }, { label: "Yêu cầu tìm gia sư" }];
  }

  // Admin portal
  if (/^\/admin\/tai-chinh\/phieu-hoc-phi\/[^/]+$/.test(pathname)) {
    return [
      { label: "Tài chính", href: "/admin/tai-chinh/tong-quan" },
      { label: "Phiếu học phí", href: "/admin/tai-chinh/phieu-hoc-phi" },
      { label: "Chi tiết phiếu" },
    ];
  }
  if (pathname.startsWith("/admin/tai-chinh/phieu-hoc-phi")) {
    return [{ label: "Tài chính", href: "/admin/tai-chinh/tong-quan" }, { label: "Phiếu học phí" }];
  }
  if (pathname.startsWith("/admin/tai-chinh/tong-quan")) {
    return [{ label: "Tài chính", href: "/admin/tai-chinh/tong-quan" }, { label: "Tổng quan" }];
  }
  if (pathname.startsWith("/admin/tai-chinh/bao-cao")) {
    return [{ label: "Tài chính", href: "/admin/tai-chinh/tong-quan" }, { label: "Báo cáo trung tâm" }];
  }
  if (pathname.startsWith("/admin/tai-chinh/cong-no")) {
    return [{ label: "Tài chính", href: "/admin/tai-chinh/tong-quan" }, { label: "Công nợ phụ huynh" }];
  }
  if (pathname.startsWith("/admin/tai-chinh/tinh-hoc-phi")) {
    return [{ label: "Tài chính", href: "/admin/tai-chinh/tong-quan" }, { label: "Học phí" }];
  }
  if (/^\/admin\/tai-chinh\/thu-lao\/[^/]+$/.test(pathname)) {
    return [
      { label: "Tài chính", href: "/admin/tai-chinh/tong-quan" },
      { label: "Thù lao gia sư", href: "/admin/tai-chinh/thu-lao" },
      { label: "Chi tiết bảng" },
    ];
  }
  if (pathname.startsWith("/admin/tai-chinh/thu-lao")) {
    return [{ label: "Tài chính", href: "/admin/tai-chinh/tong-quan" }, { label: "Thù lao gia sư" }];
  }
  if (pathname.startsWith("/admin/khieu-nai")) {
    return [
      { label: "Giám sát vận hành", href: "/dieu-phoi/yeu-cau" },
      { label: "Khiếu nại & hỗ trợ" },
    ];
  }
  if (pathname.startsWith("/admin/accounts")) {
    return [{ label: "Quản trị hệ thống" }, { label: "Tài khoản" }];
  }
  if (pathname.startsWith("/admin/categories")) {
    return [
      { label: "Quản trị hệ thống", href: "/admin/accounts" },
      { label: "Danh mục dùng chung" },
    ];
  }
  if (pathname.startsWith("/admin/settings")) {
    return [
      { label: "Quản trị hệ thống", href: "/admin/accounts" },
      { label: "Cài đặt & phân quyền" },
    ];
  }

  // Tutor portal
  if (pathname.startsWith("/gia-su/danh-gia")) {
    return [{ label: "Cổng gia sư", href: "/gia-su" }, { label: "Đánh giá về tôi" }];
  }
  if (pathname.startsWith("/gia-su/nhan-thu-lao")) {
    return [{ label: "Cổng gia sư", href: "/gia-su" }, { label: "Nhận thù lao" }];
  }
  if (/^\/gia-su\/thu-lao\/[^/]+$/.test(pathname)) {
    return [
      { label: "Cổng gia sư", href: "/gia-su" },
      { label: "Thù lao", href: "/gia-su/thu-lao" },
      { label: "Bảng kê thù lao" },
    ];
  }
  if (pathname.startsWith("/gia-su/thu-lao")) {
    return [{ label: "Cổng gia sư", href: "/gia-su" }, { label: "Thù lao" }];
  }
  if (pathname.startsWith("/gia-su/loi-moi/chi-tiet")) {
    return [
      { label: "Cổng gia sư", href: "/gia-su" },
      { label: "Lời mời nhận lớp", href: "/gia-su/loi-moi" },
      { label: "Chi tiết lời mời" },
    ];
  }
  if (pathname.startsWith("/gia-su/loi-moi")) {
    return [
      { label: "Cổng gia sư", href: "/gia-su" },
      { label: "Lời mời nhận lớp" },
    ];
  }
  if (pathname.startsWith("/gia-su/lich-day")) {
    return [
      { label: "Cổng gia sư", href: "/gia-su" },
      { label: "Lịch giảng dạy" },
    ];
  }
  if (pathname.startsWith("/gia-su/buoi-hoc")) {
    return [
      { label: "Cổng gia sư", href: "/gia-su" },
      { label: "Buổi học" },
    ];
  }
  if (pathname.startsWith("/gia-su/bao-nghi")) {
    return [
      { label: "Cổng gia sư", href: "/gia-su" },
      { label: "Báo nghỉ & học bù" },
    ];
  }
  if (pathname.startsWith("/gia-su/ho-so")) {
    return [
      { label: "Cổng gia sư", href: "/gia-su" },
      { label: "Hồ sơ của tôi" },
    ];
  }
  if (pathname.startsWith("/gia-su/danh-gia")) {
    return [{ label: "Cổng gia sư", href: "/gia-su" }, { label: "Đánh giá của tôi" }];
  }
  if (pathname.startsWith("/gia-su")) {
    return [{ label: "Cổng gia sư" }, { label: "Tổng quan" }];
  }

  return [{ label: "PeasyEdu" }];
}

export function AppHeader({
  mobileMenuOpen,
  onToggleMobileMenu,
  unreadCount,
  notifications = [],
  onMarkAllRead,
}: AppHeaderProps) {
  const pathname = usePathname();
  const { user } = useAuthSession();
  const [notifOpen, setNotifOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const crumbs = buildBreadcrumbs(pathname);
  const isManagerReadOnlyOnOps =
    user?.vaiTro === VaiTro.QUAN_LY && pathname.startsWith("/dieu-phoi");

  const resolvedUnreadCount =
    unreadCount ?? notifications.filter((item) => item.unread).length;
  const badgeText = resolvedUnreadCount > 99 ? "99+" : String(resolvedUnreadCount);

  useEffect(() => {
    if (!notifOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!popoverRef.current?.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [notifOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-[64px] shrink-0 items-center justify-between gap-3 border-b border-[#dce4eb] bg-white px-4 sm:px-6 lg:px-8 print:hidden">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[#dce4eb] bg-white text-[#172b4d] hover:bg-[#f5f8fa] lg:hidden cursor-pointer transition-colors"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>

        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex flex-wrap items-center gap-2 text-sm leading-[22px]">
            {crumbs.map((item, idx) => {
              const isLast = idx === crumbs.length - 1;
              return (
                <li
                  key={`${item.label}-${idx}`}
                  className="flex min-w-0 items-center gap-2"
                >
                  {idx > 0 && (
                    <span
                      aria-hidden="true"
                      className="text-[#bac7d6] select-none"
                    >
                      /
                    </span>
                  )}
                  {isLast || !item.href ? (
                    <span
                      aria-current={isLast ? "page" : undefined}
                      className={
                        isLast
                          ? "truncate font-semibold leading-5 text-[#172b4d]"
                          : "truncate font-normal text-[#52677d]"
                      }
                    >
                      {item.label}
                    </span>
                  ) : (
                    <Link
                      href={item.href}
                      className="truncate font-normal text-[#52677d] hover:text-[#116f7c] hover:underline underline-offset-4 transition-colors"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {isManagerReadOnlyOnOps && (
          <Badge variant="info" className="hidden sm:inline-flex">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Chế độ chỉ đọc (Quản lý)
          </Badge>
        )}

        <div ref={popoverRef} className="relative">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={notifOpen}
            aria-label={
              resolvedUnreadCount > 0
                ? `Thông báo (${resolvedUnreadCount} chưa đọc)`
                : "Thông báo"
            }
            onClick={() => setNotifOpen((v) => !v)}
            className="relative flex size-10 items-center justify-center rounded-[8px] border border-[#dce4eb] bg-[#f5f8fa] text-[#33465c] hover:bg-[#eaf0f5] cursor-pointer transition-colors"
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
            {resolvedUnreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-[#c93b3b] px-1 text-[10px] font-bold leading-none text-white tabular-nums"
              >
                {badgeText}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              role="dialog"
              aria-label="Thông báo"
              className="absolute right-0 z-50 mt-2 flex w-[340px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-[12px] border border-[#dce4eb] bg-white shadow-lg"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#dce4eb] px-4 py-3">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-[#172b4d]">
                    Thông báo
                  </p>
                  {resolvedUnreadCount > 0 && (
                    <span className="rounded-full bg-[#fdeeee] px-2 py-0.5 text-[11px] font-semibold text-[#9f2424] tabular-nums">
                      {resolvedUnreadCount} mới
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {resolvedUnreadCount > 0 && onMarkAllRead && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="text-xs font-semibold text-[#116f7c] hover:underline cursor-pointer"
                    >
                      Đánh dấu đã đọc
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label="Đóng thông báo"
                    className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#52677d] hover:bg-[#f5f8fa] hover:text-[#172b4d] cursor-pointer transition-colors"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {notifications.length > 0 ? (
                <ul className="max-h-[320px] divide-y divide-[#e3e8f0] overflow-y-auto">
                  {notifications.map((item) => {
                    const body = (
                      <div
                        className={cn(
                          "flex items-start gap-2.5 px-4 py-3 transition-colors hover:bg-[#f5f8fa]",
                          item.unread && "bg-[#eef8f9]/60",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                            item.unread ? "bg-[#116f7c]" : "bg-transparent",
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-semibold leading-[18px] text-[#172b4d]">
                            {item.title}
                          </p>
                          {item.description && (
                            <p className="mt-0.5 text-xs leading-[18px] text-[#52677d]">
                              {item.description}
                            </p>
                          )}
                          {item.time && (
                            <p className="mt-1 text-[11px] text-[#52677d] tabular-nums">
                              {item.time}
                            </p>
                          )}
                        </div>
                      </div>
                    );

                    return (
                      <li key={item.id}>
                        {item.href ? (
                          <Link
                            href={item.href}
                            onClick={() => setNotifOpen(false)}
                            className="block"
                          >
                            {body}
                          </Link>
                        ) : (
                          body
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 px-5 py-8 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eaf0f5] text-[#52677d]">
                    <Bell className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="text-xs font-medium leading-[18px] text-[#52677d]">
                    Chưa có thông báo mới.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export const PortalTopbar = AppHeader;
